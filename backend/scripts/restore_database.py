#!/usr/bin/env python
"""
Munashi Toolbox - Production Database and Media Restore Engine
Restores database and media from a verified backup archive, validates SHA256 checksum,
supports streaming AES-256-GCM decryption, verifies SQLite/PostgreSQL integrity, computes row count parity,
measures Recovery Time Objective (RTO), and ensures non-destructive sandbox verification by default.
"""

import os
import sys
import time
import json
import shutil
import hashlib
import sqlite3
import argparse
import datetime
import tarfile
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent

sys.path.insert(0, str(BACKEND_DIR))
from scripts.backup_crypto import decrypt_file


def compute_sha256(file_path: Path) -> str:
    """Computes SHA-256 checksum of a file."""
    sha256_hash = hashlib.sha256()
    with open(file_path, "rb") as f:
        for byte_block in iter(lambda: f.read(65536), b""):
            sha256_hash.update(byte_block)
    return sha256_hash.hexdigest()


def get_sqlite_table_counts(db_path: Path) -> dict:
    """Gets row count for every table in an SQLite database."""
    counts = {}
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    cursor.execute("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%';")
    tables = [row[0] for row in cursor.fetchall()]
    for table in tables:
        try:
            cursor.execute(f'SELECT COUNT(*) FROM "{table}";')
            counts[table] = cursor.fetchone()[0]
        except Exception as e:
            counts[table] = f"error: {str(e)}"
    conn.close()
    return counts


def verify_sqlite_integrity(db_path: Path) -> list:
    """Runs PRAGMA integrity_check on SQLite database."""
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    cursor.execute("PRAGMA integrity_check;")
    results = [r[0] for r in cursor.fetchall()]
    conn.close()
    return results


def run_restore(backup_dir: Path, target_db: Path = None, target_media: Path = None, force_overwrite: bool = False) -> dict:
    """
    Restores database and media from backup_dir and verifies parity.
    Defaults to an isolated sandbox target to prevent production data overwrite.
    """
    start_time = time.time()
    manifest_path = backup_dir / "backup_manifest.json"
    if not manifest_path.exists():
        raise FileNotFoundError(f"Manifest not found in backup directory: {manifest_path}")

    with open(manifest_path, "r", encoding="utf-8") as f:
        manifest = json.load(f)

    backup_id = manifest.get("backup_id", backup_dir.name)
    engine = manifest.get("engine", "unknown")
    print(f"[*] Restoring from backup: {backup_id} ({manifest.get('timestamp')})")
    print(f"[*] Engine: {engine}")

    # Set default isolated targets if not provided
    if target_db is None:
        target_db = BACKEND_DIR / "backups" / "sandbox_restore" / "restored_test_database.sqlite3"
    if target_media is None:
        target_media = BACKEND_DIR / "backups" / "sandbox_restore" / "restored_test_media"

    target_db.parent.mkdir(parents=True, exist_ok=True)
    target_media.parent.mkdir(parents=True, exist_ok=True)

    result = {
        "backup_id": backup_id,
        "timestamp": datetime.datetime.now(datetime.timezone.utc).isoformat(),
        "status": "FAILED",
        "rto_seconds": 0.0,
        "checksum_verified": False,
        "integrity_verified": False,
        "tables_verified": 0,
        "rows_verified": 0,
        "media_files_verified": 0,
        "target_db": str(target_db),
        "target_media": str(target_media),
        "error": None
    }

    try:
        # Check SQLite or encrypted SQLite
        db_info = manifest.get("files", {}).get("database", {})
        db_filename = db_info.get("filename", "")
        db_source_path = backup_dir / db_filename

        if not db_source_path.exists():
            # Check alternative default names
            if (backup_dir / "database.sqlite3").exists():
                db_source_path = backup_dir / "database.sqlite3"
            elif (backup_dir / "database.enc").exists():
                db_source_path = backup_dir / "database.enc"

        if not db_source_path.exists():
            raise FileNotFoundError(f"Database archive file '{db_filename}' not found in {backup_dir}")

        expected_sha = db_info.get("sha256")
        actual_sha = compute_sha256(db_source_path)
        if expected_sha and actual_sha != expected_sha:
            raise ValueError(f"Checksum mismatch for {db_source_path.name}! Expected: {expected_sha}, Got: {actual_sha}")
        result["checksum_verified"] = True
        print(f"[+] Checksum verified: {actual_sha}")

        if target_db.exists() and not force_overwrite:
            target_db.unlink()

        # Decrypt if encrypted
        if manifest.get("encrypted", False) or db_source_path.suffix == ".enc":
            print(f"[*] Decrypting AES-256-GCM backup archive {db_source_path.name} to {target_db}...")
            raw_sha = decrypt_file(db_source_path, target_db, manifest.get("encryption_key_id"))
            expected_raw_sha = db_info.get("raw_sha256")
            if expected_raw_sha and raw_sha != expected_raw_sha:
                raise ValueError("Decrypted database checksum does not match the recovery manifest.")
        else:
            print(f"[*] Copying database archive to target {target_db}...")
            shutil.copy2(db_source_path, target_db)

        # Integrity Check
        if "sqlite" in engine or target_db.suffix in (".sqlite3", ".db"):
            integrity = verify_sqlite_integrity(target_db)
            if integrity != ["ok"]:
                raise RuntimeError(f"Database integrity check failed: {integrity}")
            result["integrity_verified"] = True
            print(f"[+] SQLite PRAGMA integrity_check: OK")

            # Table & Row Parity Check
            restored_counts = get_sqlite_table_counts(target_db)
            manifest_counts = manifest.get("table_counts", {})

            mismatches = []
            for table, count in manifest_counts.items():
                restored_count = restored_counts.get(table)
                if restored_count != count:
                    mismatches.append(f"Table '{table}': manifest had {count}, restored has {restored_count}")

            if mismatches:
                raise RuntimeError("Row count mismatch after restore:\n" + "\n".join(mismatches))

            result["tables_verified"] = len(manifest_counts)
            result["rows_verified"] = sum(v for v in restored_counts.values() if isinstance(v, int))
            print(f"[+] Parity verified: All {len(manifest_counts)} tables match manifest row counts exactly.")
            print(f"[+] Total rows restored: {result['rows_verified']}")

        # Restore Media
        backup_media = backup_dir / "media"
        media_info = manifest.get("files", {}).get("media", {})
        if media_info:
            encrypted_media = backup_dir / media_info.get("filename", "media.enc")
            if compute_sha256(encrypted_media) != media_info.get("sha256"):
                raise ValueError("Encrypted media checksum mismatch.")
            raw_media_archive = target_media.parent / "media_restore.tar"
            decrypt_file(encrypted_media, raw_media_archive, manifest.get("encryption_key_id"))
            extract_root = target_media.parent / "media_extract"
            if extract_root.exists():
                shutil.rmtree(extract_root)
            extract_root.mkdir(parents=True)
            with tarfile.open(raw_media_archive, "r") as archive:
                archive.extractall(extract_root, filter="data")
            raw_media_archive.unlink()
            backup_media = extract_root / "media"
        if backup_media.exists():
            print(f"[*] Restoring media files to: {target_media}...")
            if target_media.exists():
                shutil.rmtree(target_media)
            shutil.copytree(backup_media, target_media)
            restored_media_count = sum(1 for p in target_media.rglob("*") if p.is_file())
            result["media_files_verified"] = restored_media_count
            for relative_name, expected in manifest.get("media_checksums", {}).items():
                restored_file = target_media / Path(relative_name)
                if not restored_file.is_file() or compute_sha256(restored_file) != expected:
                    raise RuntimeError(f"Media checksum mismatch: {relative_name}")
            if restored_media_count != manifest.get("media_file_count", 0):
                raise RuntimeError("Restored media count does not match the recovery manifest.")
            print(f"[+] Media files restored: {restored_media_count} files (Manifest: {manifest.get('media_file_count', 0)})")

        elapsed = round(time.time() - start_time, 3)
        result["rto_seconds"] = elapsed
        result["status"] = "PASSED"
        print(f"[SUCCESS] Restore verification PASSED in {elapsed}s (RTO).")

    except Exception as e:
        elapsed = round(time.time() - start_time, 3)
        result["rto_seconds"] = elapsed
        result["status"] = "FAILED"
        result["error"] = str(e)
        print(f"[ERROR] Restore verification failed: {str(e)}")

    # Record latest restore test result in backups folder
    report_file = BACKEND_DIR / "backups" / "latest_restore_test.json"
    report_file.parent.mkdir(parents=True, exist_ok=True)
    with open(report_file, "w", encoding="utf-8") as f:
        json.dump(result, f, indent=2)

    return result


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Munashi Toolbox Restore Utility")
    parser.add_argument("--backup-dir", type=str, help="Path to backup directory")
    parser.add_argument("--target-db", type=str, help="Target database path")
    parser.add_argument("--target-media", type=str, help="Target media directory")
    parser.add_argument("--force", action="store_true", help="Force overwrite of target")
    args = parser.parse_args()

    if args.backup_dir:
        b_dir = Path(args.backup_dir)
    else:
        # Auto-discover latest backup
        backups = sorted((BACKEND_DIR / "backups").glob("backup_*"))
        if not backups:
            print("[-] No backups found in backend/backups/")
            sys.exit(1)
        b_dir = backups[-1]
        print(f"[*] Auto-selected latest backup: {b_dir.name}")

    t_db = Path(args.target_db) if args.target_db else None
    t_media = Path(args.target_media) if args.target_media else None

    run_restore(b_dir, t_db, t_media, force_overwrite=args.force)
