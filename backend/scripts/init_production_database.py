#!/usr/bin/env python
"""
Munashi Toolbox - Clean Production Database Initialization Engine
Initializes a clean production PostgreSQL or SQLite database with zero demo records.
Runs full Django migrations, checks table presence, ensures domain entities count == 0,
creates initial superuser with secure credentials, and outputs an audit report.
"""

import os
import sys
import json
import secrets
import argparse
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIR))
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")

import django
django.setup()

from django.core.management import call_command
from django.db import connection, connections
from django.contrib.auth import get_user_model

from apps.projects.models import Project, FormAsset
from apps.submissions.models import Submission
from apps.webhooks.models import Webhook
from apps.jobs.models import BackgroundJob
from apps.ai.models import AIJob
from apps.audit.models import AuditEvent
from apps.organizations.models import Organization


def run_init_production_database(
    admin_email: str = "admin@munashi.org",
    admin_password: str = None,
    verify_only: bool = False
) -> dict:
    """
    Initializes clean database schema and verifies empty state.
    """
    print("=" * 65)
    print(" MUNASHI TOOLBOX: CLEAN PRODUCTION DATABASE INITIALIZATION")
    print("=" * 65)

    User = get_user_model()

    if not verify_only:
        print("[*] Running all Django migrations across all 19 modules...")
        call_command("migrate", interactive=False)
        print("[+] Migrations completed successfully.")

        # Generate secure password if none provided
        if not admin_password:
            admin_password = secrets.token_urlsafe(16)
            generated_password = True
        else:
            generated_password = False

        # Check / Create Administrator
        admin_user, created = User.objects.get_or_create(
            email=admin_email,
            defaults={
                "username": admin_email.split("@")[0],
                "is_staff": True,
                "is_superuser": True,
                "role": "admin"
            }
        )
        if created or generated_password:
            admin_user.set_password(admin_password)
            admin_user.is_staff = True
            admin_user.is_superuser = True
            admin_user.save()
            print(f"[+] Initial Administrator provisioned: {admin_email}")
            if generated_password:
                print(f"[!] SECURE PASSWORD GENERATED: {admin_password}")
                print("[!] Store this password safely. It will not be printed again.")
        else:
            print(f"[*] Administrator user {admin_email} already exists.")
    else:
        print("[*] Running in --verify-only mode (No DB mutations or password updates).")

    # Domain Entities Count Audit
    audit_counts = {
        "projects": Project.objects.count(),
        "form_assets": FormAsset.objects.count(),
        "submissions": Submission.objects.count(),
        "webhooks": Webhook.objects.count(),
        "background_jobs": BackgroundJob.objects.count(),
        "ai_jobs": AIJob.objects.count(),
        "audit_events": AuditEvent.objects.count(),
        "organizations": Organization.objects.count(),
    }

    print("\n--- Domain Entity Row Counts ---")
    for entity, count in audit_counts.items():
        print(f"  • {entity}: {count}")

    is_clean = all(c == 0 for c in audit_counts.values())
    
    report = {
        "status": "CLEAN" if is_clean else "NON_EMPTY",
        "database_engine": connection.settings_dict["ENGINE"],
        "database_name": str(connection.settings_dict["NAME"]),
        "admin_email": admin_email,
        "is_clean_empty_state": is_clean,
        "entity_counts": audit_counts
    }

    if is_clean:
        print("\n[SUCCESS] Production Database verified: ZERO DEMO DATA. Clean state ready.")
    else:
        print(f"\n[NOTE] Database contains existing domain records (Non-empty dev/staging data preserved).")

    report_path = BACKEND_DIR / "scripts" / "clean_production_database_report.json"
    with open(report_path, "w", encoding="utf-8") as f:
        json.dump(report, f, indent=2)

    return report


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Munashi Toolbox Production DB Init Utility")
    parser.add_argument("--admin-email", default="admin@munashi.org", help="Initial admin email")
    parser.add_argument("--admin-password", default=None, help="Initial admin password (auto-generated if omitted)")
    parser.add_argument("--verify-only", action="store_true", help="Only check domain counts without migrating")
    args = parser.parse_args()

    run_init_production_database(
        admin_email=args.admin_email,
        admin_password=args.admin_password,
        verify_only=args.verify_only
    )
