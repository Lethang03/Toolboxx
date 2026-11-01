from django.test import override_settings
from rest_framework.test import APIClient

from apps.authentication.models import User


def test_organization_admin_cannot_access_system_backups(db):
    user = User.objects.create_user(
        email="org-admin-batch08b@example.com",
        password="StrongPassword123!",
        full_name="Organization Admin",
        role="admin",
    )
    client = APIClient()
    client.force_authenticate(user)
    assert client.get("/api/v1/admin/backups/").status_code == 403
    assert client.get("/api/v1/admin/backups/status/").status_code == 403
    assert client.post("/api/v1/admin/backups/verify/", {}).status_code == 403


def test_system_superuser_can_list_backups(db, tmp_path, monkeypatch):
    monkeypatch.setenv("BACKUP_STORAGE_DIR", str(tmp_path))
    user = User.objects.create_superuser(
        email="system-admin-batch08b@example.com",
        password="StrongPassword123!",
        full_name="System Administrator",
    )
    client = APIClient()
    client.force_authenticate(user)
    assert client.get("/api/v1/admin/backups/").status_code == 200


@override_settings(DEBUG=False)
def test_production_rejects_unencrypted_backup_request(db):
    user = User.objects.create_superuser(
        email="production-admin-batch08b@example.com",
        password="StrongPassword123!",
        full_name="Production Administrator",
    )
    client = APIClient()
    client.force_authenticate(user)
    response = client.post(
        "/api/v1/admin/backups/",
        {"encrypt": False, "retention_days": 7},
        format="json",
    )
    assert response.status_code == 400


def test_backup_retention_bounds_are_validated(db):
    user = User.objects.create_superuser(
        email="retention-admin-batch08b@example.com",
        password="StrongPassword123!",
        full_name="Retention Administrator",
    )
    client = APIClient()
    client.force_authenticate(user)
    assert client.post("/api/v1/admin/backups/", {"retention_days": 0}, format="json").status_code == 400
    assert client.post("/api/v1/admin/backups/", {"retention_days": 3651}, format="json").status_code == 400
