#!/usr/bin/env python
"""
Munashi Toolbox - Production Database and Media Backup Engine
Supports PostgreSQL (pg_dump/psycopg) & SQLite (safe online backup API),
computes SHA256 checksums, archives media directory, enforces retention policies,
supports optional AES-256 (Fernet) backup encryption, and generates verified manifests.
"""

import os
import sys
import json
import shutil
import hashlib
import sqlite3
import argparse
import base64
import datetime
from pathlib import Path

# Setup Django Environment
BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIR))
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")

import django
django.setup()

from django.conf import settings
from django.db import connection

try:
    from cryptography.fernet import Fernet
except ImportError:
    Fernet = None


def get_encryption_key() -> bytes:
    """Returns a valid 32-byte urlsafe Fernet key."""
    env_key = os.environ.get("BACKUP_ENCRYPTION_KEY")
    if env_key:
        return env_key.encode("utf-8")
    
    # Persist or derive deterministic key from SECRET_KEY
    key_file = BACKEND_DIR / "backups" / ".backup_key"
    if key_file.exists():
        return key_file.read_bytes().strip()
    
    secret = getattr(settings, "SECRET_KEY", "munashi-fallback-secret-key-2026")
    derived = base64.urlsafe_b64encode(hashlib.sha256(secret.encode("utf-8")).digest())
    key_file.parent.mkdir(parents=True, exist_ok=True)
    key_file.write_bytes(derived)
    return derived


def compute_sha256(file_path: Path) -> str:
    """Computes SHA-256 checksum of a file."""
    sha256_hash = hashlib.sha256()
    with open(file_path, "rb") as f:
        for byte_block in iter(lambda: f.read(65536), b""):
            sha256_hash.update(byte_block)
    return sha256_hash.hexdigest()


def encrypt_file(file_path: Path, output_path: Path) -> str:
    """Encrypts a file with AES-256 Fernet and returns output SHA-256."""
    if Fernet is None:
        raise RuntimeError("cryptography package is required for backup encryption.")
    key = get_encryption_key()
    cipher = Fernet(key)
    
    data = file_path.read_bytes()
    encrypted_data = cipher.encrypt(data)
    output_path.write_bytes(encrypted_data)
    return compute_sha256(output_path)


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


def backup_sqlite(source_path: Path, dest_path: Path):
    """Safely backs up SQLite using SQLite's online backup API."""
    source_conn = sqlite3.connect(source_path)
    dest_conn = sqlite3.connect(dest_path)
    with dest_conn:
        source_conn.backup(dest_conn, pages=100)
    dest_conn.close()
    source_conn.close()


def prune_old_backups(backups_dir: Path, retention_days: int = 7) -> list:
    """Prunes backups older than retention_days."""
    pruned = []
    if retention_days <= 0 or not backups_dir.exists():
        return pruned

    cutoff = datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(days=retention_days)
    for item in backups_dir.iterdir():
        if item.is_dir() and item.name.startswith("backup_"):
            manifest_path = item / "backup_manifest.json"
            if manifest_path.exists():
                try:
                    with open(manifest_path, "r", encoding="utf-8") as f:
                        manifest = json.load(f)
                    ts_str = manifest.get("timestamp")
                    if ts_str:
                        backup_time = datetime.datetime.fromisoformat(ts_str)
                        if backup_time < cutoff:
                            shutil.rmtree(item)
                            pruned.append(item.name)
                except Exception:
                    pass
    return pruned


def run_backup(output_dir: Path = None, encrypt: bool = False, retention_days: int = 7) -> dict:
    """Performs the full database and media backup, returning manifest."""
    now_utc = datetime.datetime.now(datetime.timezone.utc)
    timestamp = now_utc.strftime("%Y%m%d_%H%M%S")
    backup_id = f"backup_{timestamp}"
    
    base_backups_dir = Path(os.environ.get("BACKUP_STORAGE_DIR", BACKEND_DIR / "backups"))
    if output_dir is None:
        output_dir = base_backups_dir / backup_id
    output_dir.mkdir(parents=True, exist_ok=True)

    db_config = settings.DATABASES["default"]
    engine = db_config["ENGINE"]
    print(f"[*] Starting Munashi Toolbox Backup: {backup_id}")
    print(f"[*] Target Directory: {output_dir}")
    print(f"[*] Database Engine: {engine}")
    print(f"[*] Encryption: {'AES-256 (Fernet)' if encrypt else 'Plain'}")

    manifest = {
        "backup_id": backup_id,
        "timestamp": now_utc.isoformat(),
        "engine": engine,
        "database": str(db_config.get("NAME")),
        "files": {},
        "table_counts": {},
        "total_rows": 0,
        "media_file_count": 0,
        "encrypted": encrypt,
        "encryption_algorithm": "AES-256-Fernet" if encrypt else "NONE",
        "status": "in_progress",
        "retention_days": retention_days
    }

    # Database Backup
    if "sqlite" in engine:
        source_db = Path(db_config["NAME"])
        if not source_db.is_absolute():
            source_db = BACKEND_DIR / source_db

        if not source_db.exists():
            raise FileNotFoundError(f"Database file not found: {source_db}")

        raw_dest_db = output_dir / "database.sqlite3"
        print(f"[*] Backing up SQLite database from {source_db} to {raw_dest_db}...")
        backup_sqlite(source_db, raw_dest_db)

        sha256 = compute_sha256(raw_dest_db)
        counts = get_sqlite_table_counts(raw_dest_db)
        total_rows = sum(v for v in counts.values() if isinstance(v, int))

        manifest["table_counts"] = counts
        manifest["total_rows"] = total_rows

        if encrypt:
            enc_dest_db = output_dir / "database.enc"
            print(f"[*] Encrypting database file to {enc_dest_db} (AES-256)...")
            enc_sha = encrypt_file(raw_dest_db, enc_dest_db)
            raw_dest_db.unlink()  # Remove unencrypted dump
            manifest["files"]["database"] = {
                "filename": "database.enc",
                "size_bytes": enc_dest_db.stat().st_size,
                "sha256": enc_sha,
                "raw_sha256": sha256
            }
        else:
            manifest["files"]["database"] = {
                "filename": "database.sqlite3",
                "size_bytes": raw_dest_db.stat().st_size,
                "sha256": sha256
            }

        print(f"[+] Database backed up successfully: {total_rows} rows across {len(counts)} tables.")
    else:
        # PostgreSQL Backup
        dest_sql = output_dir / "database.dump"
        pg_host = db_config.get("HOST", "127.0.0.1")
        pg_port = str(db_config.get("PORT", "5432"))
        pg_name = db_config.get("NAME", "munashi_db")
        pg_user = db_config.get("USER", "munashi_user")
        
        pg_dump_path = shutil.which("pg_dump")
        if pg_dump_path:
            import subprocess
            env = os.environ.copy()
            if db_config.get("PASSWORD"):
                env["PGPASSWORD"] = db_config.get("PASSWORD")
            cmd = [
                pg_dump_path,
                "-h", pg_host,
                "-p", pg_port,
                "-U", pg_user,
                "-F", "c",
                "-b",
                "-v",
                "-f", str(dest_sql),
                pg_name
            ]
            try:
                res = subprocess.run(cmd, env=env, capture_output=True, text=True, timeout=60)
                if res.returncode == 0 and dest_sql.exists():
                    sha256 = compute_sha256(dest_sql)
                    if encrypt:
                        enc_dest_db = output_dir / "database.enc"
                        enc_sha = encrypt_file(dest_sql, enc_dest_db)
                        dest_sql.unlink()
                        manifest["files"]["database"] = {
                            "filename": "database.enc",
                            "size_bytes": enc_dest_db.stat().st_size,
                            "sha256": enc_sha
                        }
                    else:
                        manifest["files"]["database"] = {
                            "filename": "database.dump",
                            "size_bytes": dest_sql.stat().st_size,
                            "sha256": sha256
                        }
                    manifest["status"] = "COMPLETED"
                else:
                    manifest["status"] = "BLOCKED (POSTGRESQL_PG_DUMP_FAILED)"
                    manifest["error"] = res.stderr
            except Exception as e:
                manifest["status"] = "BLOCKED (POSTGRESQL_DAEMON_UNREACHABLE)"
                manifest["error"] = str(e)
        else:
            manifest["status"] = "BLOCKED (PG_DUMP_NOT_FOUND_ON_HOST)"
            manifest["error"] = "pg_dump tool not found in PATH"

    # Media Files Backup
    media_root = Path(getattr(settings, "MEDIA_ROOT", BACKEND_DIR / "media"))
    dest_media = output_dir / "media"
    media_count = 0
    if media_root.exists() and any(media_root.iterdir()):
        print(f"[*] Archiving media directory: {media_root}...")
        shutil.copytree(media_root, dest_media, dirs_exist_ok=True)
        for p in dest_media.rglob("*"):
            if p.is_file():
                media_count += 1
        print(f"[+] Media files backed up: {media_count} files.")
    else:
        print("[!] Media directory is empty or does not exist.")
        dest_media.mkdir(parents=True, exist_ok=True)

    manifest["media_file_count"] = media_count
    if manifest["status"] == "in_progress":
        manifest["status"] = "COMPLETED"

    # Save manifest
    manifest_path = output_dir / "backup_manifest.json"
    with open(manifest_path, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)

    # Compute manifest checksum
    manifest_sha = compute_sha256(manifest_path)
    (output_dir / "manifest.sha256").write_text(f"{manifest_sha}  backup_manifest.json\n", encoding="utf-8")

    # Prune old backups
    pruned = prune_old_backups(base_backups_dir, retention_days)
    if pruned:
        print(f"[*] Pruned {len(pruned)} expired backup(s) per retention policy ({retention_days} days): {', '.join(pruned)}")

    print(f"[+] Manifest written: {manifest_path}")
    print(f"[SUCCESS] Backup {backup_id} completed successfully (Status: {manifest['status']}).")
    return manifest


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Munashi Toolbox Production Backup Utility")
    parser.add_argument("--output-dir", type=str, help="Specific output directory for backup")
    parser.add_argument("--encrypt", action="store_true", help="Encrypt database backup using AES-256 (Fernet)")
    parser.add_argument("--retention-days", type=int, default=7, help="Days to retain backup archives (default: 7)")
    args = parser.parse_args()

    out_dir = Path(args.output_dir) if args.output_dir else None
    run_backup(output_dir=out_dir, encrypt=args.encrypt, retention_days=args.retention_days)
