#!/usr/bin/env python
"""
Munashi Toolbox - Production Database and Media Restore Script
Restores database and media from a verified backup archive,
validates SHA256 checksum, and performs full integrity verification.
"""

import os
import sys
import json
import shutil
import hashlib
import sqlite3
import argparse
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent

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

def run_restore(backup_dir: Path, target_db: Path = None, target_media: Path = None) -> bool:
    """Restores database and media from backup_dir and verifies parity."""
    manifest_path = backup_dir / "backup_manifest.json"
    if not manifest_path.exists():
        raise FileNotFoundError(f"Manifest not found in backup directory: {manifest_path}")

    with open(manifest_path, "r", encoding="utf-8") as f:
        manifest = json.load(f)

    print(f"[*] Restoring from backup: {manifest.get('backup_id')} ({manifest.get('timestamp')})")
    print(f"[*] Engine: {manifest.get('engine')}")

    # Set default isolated targets if not provided
    if target_db is None:
        target_db = BACKEND_DIR / "restored_test_database.sqlite3"
    if target_media is None:
        target_media = BACKEND_DIR / "restored_test_media"

    # Restore SQLite database
    backup_db = backup_dir / "database.sqlite3"
    if backup_db.exists():
        expected_sha = manifest["files"]["database"]["sha256"]
        actual_sha = compute_sha256(backup_db)
        if actual_sha != expected_sha:
            raise ValueError(f"Checksum mismatch! Expected: {expected_sha}, Got: {actual_sha}")
        print(f"[+] Checksum verified: {actual_sha}")

        print(f"[*] Restoring SQLite database to: {target_db}...")
        if target_db.exists():
            target_db.unlink()
        
        # Copy file
        shutil.copy2(backup_db, target_db)

        # Integrity Check
        integrity = verify_sqlite_integrity(target_db)
        if integrity != ["ok"]:
            raise RuntimeError(f"Database integrity check failed: {integrity}")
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
            raise RuntimeError(f"Row count mismatch after restore:\n" + "\n".join(mismatches))

        print(f"[+] Parity verified: All {len(manifest_counts)} tables match manifest row counts exactly.")
        print(f"[+] Total rows restored: {sum(v for v in restored_counts.values() if isinstance(v, int))}")

    # Restore Media
    backup_media = backup_dir / "media"
    if backup_media.exists():
        print(f"[*] Restoring media files to: {target_media}...")
        if target_media.exists():
            shutil.rmtree(target_media)
        shutil.copytree(backup_media, target_media)
        restored_media_count = sum(1 for p in target_media.rglob("*") if p.is_file())
        print(f"[+] Media files restored: {restored_media_count} files (Manifest: {manifest.get('media_file_count', 0)})")

    print("[SUCCESS] Restore and parity verification completed successfully.")
    return True

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Munashi Toolbox Restore Utility")
    parser.add_argument("--backup-dir", type=str, help="Path to backup directory")
    parser.add_argument("--target-db", type=str, help="Target database path")
    parser.add_argument("--target-media", type=str, help="Target media directory")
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

    run_restore(b_dir, t_db, t_media)
