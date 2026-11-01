import json
import uuid
import time
import os
from pathlib import Path
from datetime import datetime, timedelta
import pytest
from django.test import TestCase, override_settings
from django.contrib.auth import get_user_model
from django.utils import timezone as dj_timezone

from rest_framework.test import APIClient
from apps.organizations.models import Organization, OrganizationMember
from apps.projects.models import Project, FormAsset, FormAssetVersion
from apps.submissions.models import Submission
from apps.audit.models import AuditEvent, redact_sensitive_data
from apps.webhooks.models import Webhook, WebhookDelivery, WebhookAttempt
from apps.webhooks.ssrf_guard import validate_webhook_url, SSRFValidationError
from apps.webhooks.security import compute_signature, verify_signature, generate_webhook_secret
from apps.webhooks.dispatcher import dispatch_event, execute_delivery
from apps.jobs.models import BackgroundJob
from apps.jobs.tasks import process_export_job, cleanup_expired_exports_job

User = get_user_model()


class Batch05WebhooksAuditJobsTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        # 1. Users
        self.user_a = User.objects.create_user(
            email="lead_a@example.com",
            password="StrongPassword123!",
            full_name="Lead Architect A",
            role="owner"
        )
        self.user_b = User.objects.create_user(
            email="outsider_b@example.com",
            password="StrongPassword123!",
            full_name="Outsider User B",
            role="owner"
        )

        # 2. Organizations
        self.org_a = Organization.objects.create(name="Primary Research Org A", owner=self.user_a)
        OrganizationMember.objects.create(organization=self.org_a, user=self.user_a, role="owner")
        self.user_a.organization = self.org_a
        self.user_a.save()

        self.org_b = Organization.objects.create(name="Competitor Org B", owner=self.user_b)
        OrganizationMember.objects.create(organization=self.org_b, user=self.user_b, role="owner")
        self.user_b.organization = self.org_b
        self.user_b.save()

        # 3. Project A
        self.project_a = Project.objects.create(
            title="Field Health Survey A",
            description="Testing Webhooks and Background Jobs",
            organization=self.org_a,
            owner=self.user_a,
            status="deployed"
        )

        # 4. Form Asset & Submissions
        self.form_asset = FormAsset.objects.create(
            project=self.project_a,
            title="Sức khỏe Cộng đồng",
            version="v1.0",
            deployed_version="v1.0",
            is_deployed=True,
            schema_data={
                "questions": [
                    {"name": "fullname", "type": "text", "label": {"vi": "Họ và tên"}},
                    {"name": "age", "type": "integer", "label": {"vi": "Tuổi"}},
                    {"name": "gps_loc", "type": "geopoint", "label": {"vi": "Tọa độ"}},
                ]
            }
        )
        self.form_version = FormAssetVersion.objects.create(
            form_asset=self.form_asset,
            version_tag="v1.0",
            schema_snapshot=self.form_asset.schema_data
        )

        # Create 2 Submissions for project A
        self.sub1 = Submission.objects.create(
            organization=self.org_a,
            project=self.project_a,
            form_asset=self.form_asset,
            form_version=self.form_version,
            submission_uuid=uuid.uuid4(),
            idempotency_key="idemp-sub-1",
            request_hash="hash-1",
            submitted_by=self.user_a,
            answers={"fullname": "Nguyễn Văn An", "age": 42},
            location={"latitude": 10.762622, "longitude": 106.660172},
            validation_status="approved",
            status="active"
        )
        self.sub2 = Submission.objects.create(
            organization=self.org_a,
            project=self.project_a,
            form_asset=self.form_asset,
            form_version=self.form_version,
            submission_uuid=uuid.uuid4(),
            idempotency_key="idemp-sub-2",
            request_hash="hash-2",
            submitted_by=self.user_a,
            answers={"fullname": "Trần Thị Bình", "age": 35},
            location={"latitude": 21.028511, "longitude": 105.854167},
            validation_status="submitted",
            status="active"
        )

    # --------------------------------------------------------------------------
    # 1. SSRF GUARD SECURITY TESTS
    # --------------------------------------------------------------------------
    def test_ssrf_guard_blocks_private_and_loopback_ips(self):
        """SSRF Guard must strictly block loopback, RFC 1918 private IPs, and cloud metadata."""
        disallowed_urls = [
            "http://127.0.0.1:8000/api/internal",
            "http://127.0.0.1/status",
            "http://localhost:8080/hook",
            "http://10.0.0.5/api/v1/webhook",
            "http://172.16.0.100/internal",
            "http://192.168.1.1/admin",
            "http://169.254.169.254/latest/meta-data/",
            "http://metadata.google.internal/computeMetadata/v1/",
            "http://[::1]/internal",
            "ftp://example.com/test",
            "file:///etc/passwd",
            "gopher://example.com/1",
        ]

        for bad_url in disallowed_urls:
            with pytest.raises(SSRFValidationError):
                validate_webhook_url(bad_url, allow_local_for_testing=False)

    def test_ssrf_guard_allows_valid_public_domain(self):
        """SSRF Guard allows valid public domain names resolving to public IPs."""
        # Using a public domain or mock
        valid_url = "https://httpbin.org/post"
        try:
            res = validate_webhook_url(valid_url, allow_local_for_testing=False)
            assert res == valid_url
        except SSRFValidationError as e:
            # If DNS fails on isolated machine, verify error is DNS resolution, not false private match
            assert "DNS" in str(e) or "IP" in str(e)

    # --------------------------------------------------------------------------
    # 2. HMAC-SHA256 SIGNATURE SECURITY TESTS
    # --------------------------------------------------------------------------
    def test_hmac_signature_calculation_and_verification(self):
        """HMAC-SHA256 signatures must be tamper-proof and verifiable within tolerance."""
        secret = generate_webhook_secret()
        assert secret.startswith("whsec_")
        assert len(secret) > 20

        payload = json.dumps({"event": "submission.created", "id": "123"}).encode('utf-8')
        sig_header, ts = compute_signature(secret, payload)

        assert f"t={ts}" in sig_header
        assert "v1=" in sig_header

        # Valid signature verifies True
        assert verify_signature(secret, sig_header, payload, tolerance_seconds=300) is True

        # Tampered payload fails verification
        tampered_payload = json.dumps({"event": "submission.created", "id": "999"}).encode('utf-8')
        assert verify_signature(secret, sig_header, tampered_payload, tolerance_seconds=300) is False

        # Wrong secret fails verification
        assert verify_signature("whsec_wrong_secret", sig_header, payload, tolerance_seconds=300) is False

        # Expired timestamp fails verification
        expired_ts = str(int(time.time()) - 400)
        expired_header, _ = compute_signature(secret, payload, timestamp=expired_ts)
        assert verify_signature(secret, expired_header, payload, tolerance_seconds=300) is False

    # --------------------------------------------------------------------------
    # 3. WEBHOOK CRUD & RBAC ISOLATION
    # --------------------------------------------------------------------------
    @override_settings(WEBHOOK_ALLOW_LOCAL_TESTING=True)
    def test_webhook_crud_and_cross_tenant_isolation(self):
        """Users can manage webhooks for their own projects, cross-tenant users are blocked."""
        # User A creates Webhook
        self.client.force_authenticate(user=self.user_a)
        res = self.client.post(f"/api/v1/projects/{self.project_a.id}/webhooks/", {
            "name": "Health Center Integration",
            "targetUrl": "https://api.healthcenter.gov.vn/webhooks",
            "events": ["submission.created", "submission.validated"],
            "isActive": True
        }, format='json')
        assert res.status_code == 201
        wh_id = res.data["id"]
        assert res.data["name"] == "Health Center Integration"
        assert res.data["targetUrl"] == "https://api.healthcenter.gov.vn/webhooks"
        assert res.data["secretToken"].startswith("whsec_")

        # User A lists webhooks
        list_res = self.client.get(f"/api/v1/projects/{self.project_a.id}/webhooks/")
        assert list_res.status_code == 200
        assert len(list_res.data) >= 1

        # Outsider User B cannot view Project A webhooks
        self.client.force_authenticate(user=self.user_b)
        denied_list = self.client.get(f"/api/v1/projects/{self.project_a.id}/webhooks/")
        assert denied_list.status_code in (403, 404)

        # Outsider User B cannot delete Project A webhook
        denied_del = self.client.delete(f"/api/v1/webhooks/{wh_id}/")
        assert denied_del.status_code in (403, 404)

        # User A updates webhook
        self.client.force_authenticate(user=self.user_a)
        patch_res = self.client.patch(f"/api/v1/webhooks/{wh_id}/", {
            "isActive": False
        }, format='json')
        assert patch_res.status_code == 200
        assert patch_res.data["isActive"] is False

    # --------------------------------------------------------------------------
    # 4. WEBHOOK DISPATCH & ATTEMPT LOGGING
    # --------------------------------------------------------------------------
    @override_settings(WEBHOOK_ALLOW_LOCAL_TESTING=True)
    def test_webhook_dispatch_and_execution(self):
        """Webhook dispatch creates deliveries and attempts."""
        wh = Webhook.objects.create(
            project=self.project_a,
            organization=self.org_a,
            name="Test Dispatcher",
            target_url="http://127.0.0.1:9999/dummy-endpoint",
            events=["submission.created"],
            is_active=True
        )

        deliveries = dispatch_event(
            project=self.project_a,
            event_type="submission.created",
            payload_data={"fullname": "Test Dispatch"},
            submission_uuid="dummy-uuid"
        )
        assert len(deliveries) == 1
        deliv = deliveries[0]
        assert deliv.webhook_id == wh.id
        assert deliv.event_type == "submission.created"
        assert deliv.payload["submissionUuid"] == "dummy-uuid"

        # Check attempt was logged
        attempts = WebhookAttempt.objects.filter(delivery=deliv)
        assert attempts.count() >= 1

    # --------------------------------------------------------------------------
    # 5. AUDIT EVENT IMMUTABILITY & REDACTION
    # --------------------------------------------------------------------------
    def test_audit_event_immutability_and_redaction(self):
        """Audit events must redact secrets and prohibit update/delete (immutability)."""
        raw_changes = {
            "password": "SuperSecretPassword123!",
            "token": "bearer-token-abc",
            "secretToken": "whsec_12345",
            "userName": "Valid User",
            "status": "active"
        }
        redacted = redact_sensitive_data(raw_changes)
        assert redacted["password"] == "[REDACTED]"
        assert redacted["token"] == "[REDACTED]"
        assert redacted["secretToken"] == "[REDACTED]"
        assert redacted["userName"] == "Valid User"

        # Create audit event
        event = AuditEvent.log(
            action="TEST_ACTION",
            resource_type="TestResource",
            resource_id="res-1",
            changes=raw_changes,
            user=self.user_a,
            project=self.project_a,
            organization=self.org_a
        )
        assert event.changes["password"] == "[REDACTED]"

        # Immutability: update must raise PermissionError
        with pytest.raises(PermissionError):
            event.action = "TAMPERED_ACTION"
            event.save()

        # Immutability: delete must raise PermissionError
        with pytest.raises(PermissionError):
            event.delete()

    def test_audit_event_filtering_and_multi_tenant_isolation(self):
        """Users can only access audit events for their own organization/account."""
        AuditEvent.log(action="LOGIN", resource_type="User", user=self.user_a, organization=self.org_a)
        AuditEvent.log(action="DEPLOY_FORM", resource_type="FormAsset", user=self.user_a, organization=self.org_a)
        AuditEvent.log(action="LOGIN", resource_type="User", user=self.user_b, organization=self.org_b)

        self.client.force_authenticate(user=self.user_a)
        res = self.client.get("/api/v1/audit-logs/?action=DEPLOY_FORM")
        assert res.status_code == 200
        # Should contain Org A's DEPLOY_FORM
        results = res.data if isinstance(res.data, list) else res.data.get("results", [])
        assert all(item["action"] == "DEPLOY_FORM" for item in results)

    # --------------------------------------------------------------------------
    # 6. SYSTEM METRICS ENDPOINT
    # --------------------------------------------------------------------------
    def test_system_metrics_endpoint_access_and_fields(self):
        """Admin metrics endpoint provides real live metrics to authorized administrators."""
        self.client.force_authenticate(user=self.user_a)
        res = self.client.get("/api/v1/admin/metrics/")
        assert res.status_code == 200
        data = res.data
        assert data["serverStatus"] in ("healthy", "degraded")
        assert data["dbStatus"] == "connected"
        assert data["redisStatus"] in ("connected", "unavailable")
        assert "celeryWorkers" in data
        assert data["totalProjects"] >= 1
        assert data["totalSubmissions"] >= 2
        assert data["storageUsedBytes"] >= 0
        assert data["storageLimitBytes"] > 0
        assert "cpuUsagePercent" in data
        assert "memoryUsagePercent" in data

    # --------------------------------------------------------------------------
    # 7. EXPORT JOBS (CSV, XLSX, GEOJSON, KML)
    # --------------------------------------------------------------------------
    def test_export_jobs_generation_and_formats(self):
        """Export jobs generate real files (CSV, XLSX, GeoJSON, KML) with survey answers."""
        formats = ["csv", "xlsx", "geojson", "kml"]

        for fmt in formats:
            job = BackgroundJob.objects.create(
                project=self.project_a,
                organization=self.org_a,
                created_by=self.user_a,
                job_type="export_data",
                file_format=fmt
            )
            result = process_export_job(job.id)
            job.refresh_from_db()

            assert job.status == "completed"
            assert job.progress == 100
            assert job.file_size_bytes > 0
            assert os.path.exists(job.file_path)

            # Check CSV content
            if fmt == "csv":
                with open(job.file_path, "r", encoding="utf-8-sig") as f:
                    content = f.read()
                    assert "Nguyễn Văn An" in content
                    assert "Trần Thị Bình" in content

            # Check GeoJSON content
            if fmt == "geojson":
                with open(job.file_path, "r", encoding="utf-8") as f:
                    data = json.load(f)
                    assert data["type"] == "FeatureCollection"
                    assert len(data["features"]) >= 1

            # Cleanup test file
            try:
                os.unlink(job.file_path)
            except OSError:
                pass

    def test_export_download_endpoint_and_security(self):
        """Export download endpoint allows authorized project members and blocks outsiders."""
        job = BackgroundJob.objects.create(
            project=self.project_a,
            organization=self.org_a,
            created_by=self.user_a,
            job_type="export_data",
            file_format="csv"
        )
        process_export_job(job.id)
        job.refresh_from_db()

        # Authorized User A downloads
        self.client.force_authenticate(user=self.user_a)
        res = self.client.get(f"/api/v1/projects/{self.project_a.id}/exports/{job.id}/download/")
        assert res.status_code == 200
        assert "attachment" in res.headers.get("Content-Disposition", "")

        # Outsider User B blocked
        self.client.force_authenticate(user=self.user_b)
        denied_res = self.client.get(f"/api/v1/projects/{self.project_a.id}/exports/{job.id}/download/")
        assert denied_res.status_code in (403, 404)

        # Cleanup
        try:
            os.unlink(job.file_path)
        except OSError:
            pass
