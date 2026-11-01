#!/usr/bin/env python
"""
Munashi Toolbox - Standalone Automated Backup Scheduler
Runs independently of Celery workers. Can execute as a persistent daemon
or via Windows Task Scheduler / Cron to trigger verified encrypted backups.
"""

import os
import sys
import time
import json
import argparse
import datetime
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIR))

from scripts.backup_database import run_backup

STATE_FILE = BACKEND_DIR / "backups" / "scheduler_state.json"
LOCK_FILE = BACKEND_DIR / "backups" / "scheduler.lock"


def load_state() -> dict:
    if STATE_FILE.exists():
        try:
            with open(STATE_FILE, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception:
            pass
    return {
        "status": "ACTIVE",
        "interval_hours": 24,
        "last_run": None,
        "next_run": None,
        "last_backup_id": None,
        "last_status": "PENDING",
        "retention_days": 7,
        "encryption_enabled": True
    }


def save_state(state: dict):
    STATE_FILE.parent.mkdir(parents=True, exist_ok=True)
    with open(STATE_FILE, "w", encoding="utf-8") as f:
        json.dump(state, f, indent=2)


def execute_scheduled_backup(encrypt: bool = True, retention_days: int = 7) -> dict:
    now = datetime.datetime.now(datetime.timezone.utc)
    print(f"[{now.isoformat()}] Triggering scheduled backup (Encrypt={encrypt}, Retention={retention_days}d)...")
    state = load_state()
    lock_fd = None
    try:
        LOCK_FILE.parent.mkdir(parents=True, exist_ok=True)
        lock_fd = os.open(str(LOCK_FILE), os.O_CREAT | os.O_EXCL | os.O_WRONLY)
        os.write(lock_fd, str(os.getpid()).encode("ascii"))
        manifest = run_backup(encrypt=encrypt, retention_days=retention_days)
        state["last_run"] = now.isoformat()
        state["last_backup_id"] = manifest.get("backup_id")
        state["last_status"] = manifest.get("status", "SUCCESS")
        state["encryption_enabled"] = encrypt
        state["retention_days"] = retention_days
        
        # Calculate next scheduled run (24 hours after current)
        next_run = now + datetime.timedelta(hours=state.get("interval_hours", 24))
        state["next_run"] = next_run.isoformat()
        save_state(state)
        return {"success": True, "manifest": manifest, "state": state}
    except Exception as e:
        print(f"[-] Scheduled backup failed: {str(e)}")
        state["last_status"] = f"ERROR: {str(e)}"
        state["last_failure"] = now.isoformat()
        save_state(state)
        return {"success": False, "error": str(e), "state": state}
    finally:
        if lock_fd is not None:
            os.close(lock_fd)
            LOCK_FILE.unlink(missing_ok=True)


def run_daemon(interval_hours: int = 24, encrypt: bool = True, retention_days: int = 7):
    print(f"[*] Munashi Backup Scheduler Daemon running (Interval: {interval_hours}h)...")
    state = load_state()
    state["interval_hours"] = interval_hours
    state["status"] = "ACTIVE"
    state["encryption_enabled"] = encrypt
    state["retention_days"] = retention_days
    save_state(state)

    while True:
        execute_scheduled_backup(encrypt=encrypt, retention_days=retention_days)
        sleep_secs = interval_hours * 3600
        print(f"[*] Sleeping for {interval_hours} hours until next scheduled backup...")
        time.sleep(sleep_secs)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Munashi Toolbox Automated Backup Scheduler")
    parser.add_argument("--run-once", action="store_true", help="Execute one backup now and update scheduler state")
    parser.add_argument("--daemon", action="store_true", help="Run continuously in background daemon loop")
    parser.add_argument("--interval-hours", type=int, default=24, help="Interval between backups in hours")
    parser.add_argument("--no-encrypt", action="store_true", help="Disable AES-256 backup encryption")
    parser.add_argument("--retention-days", type=int, default=7, help="Days to retain backup archives")
    args = parser.parse_args()

    encrypt_opt = not args.no_encrypt

    if args.daemon:
        run_daemon(interval_hours=args.interval_hours, encrypt=encrypt_opt, retention_days=args.retention_days)
    else:
        result = execute_scheduled_backup(encrypt=encrypt_opt, retention_days=args.retention_days)
        if not result["success"]:
            sys.exit(1)

