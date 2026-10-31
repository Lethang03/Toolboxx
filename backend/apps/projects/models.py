import uuid
import hashlib
import json
from django.db import models
from django.conf import settings
from django.utils import timezone
from apps.organizations.models import Organization

def generate_project_id():
    return f"prj-{uuid.uuid4().hex[:12]}"

def generate_collab_id():
    return f"col-{uuid.uuid4().hex[:12]}"

def generate_transfer_id():
    return f"trf-{uuid.uuid4().hex[:12]}"

def generate_form_id():
    return f"frm-{uuid.uuid4().hex[:12]}"

def generate_version_id():
    return f"ver-{uuid.uuid4().hex[:12]}"

class Project(models.Model):
    SECTOR_CHOICES = (
        ('agriculture', 'Nông nghiệp & Phát triển Nông thôn'),
        ('forestry', 'Lâm nghiệp & Sinh thái rừng'),
        ('environment', 'Môi trường & Biến đổi Khí hậu'),
        ('public_health', 'Y tế & Sức khỏe Cộng đồng'),
        ('socio_economic', 'Điều tra Xã hội & Dân số'),
        ('education', 'Giáo dục & Đào tạo'),
        ('other', 'Khác'),
    )

    STATUS_CHOICES = (
        ('draft', 'Bản thảo (Draft)'),
        ('deployed', 'Đang thu thập (Deployed)'),
        ('archived', 'Lưu trữ (Archived)'),
        ('closed', 'Đã kết thúc (Closed)'),
    )

    id = models.CharField(max_length=64, primary_key=True, default=generate_project_id)
    title = models.CharField(max_length=255)
    description = models.TextField(blank=True, default='')
    sector = models.CharField(max_length=64, choices=SECTOR_CHOICES, default='agriculture')
    status = models.CharField(max_length=32, choices=STATUS_CHOICES, default='draft')
    organization = models.ForeignKey(
        Organization, 
        on_delete=models.CASCADE, 
        related_name='projects'
    )
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL, 
        on_delete=models.CASCADE, 
        related_name='owned_projects'
    )
    is_trashed = models.BooleanField(default=False)
    trashed_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'munashi_projects'
        ordering = ['-updated_at']

    def __str__(self):
        return f"{self.title} ({self.id})"

class ProjectCollaborator(models.Model):
    ROLE_CHOICES = (
        ('admin', 'Quản trị viên (Admin)'),
        ('editor', 'Biên tập viên (Editor)'),
        ('enumerator', 'Điều tra viên (Enumerator)'),
        ('viewer', 'Người xem (Viewer)'),
    )

    id = models.CharField(max_length=64, primary_key=True, default=generate_collab_id)
    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name='collaborators')
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='project_collaborations')
    role = models.CharField(max_length=32, choices=ROLE_CHOICES, default='editor')
    row_level = models.BooleanField(default=False)
    added_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'munashi_project_collaborators'
        unique_together = ('project', 'user')
        ordering = ['-added_at']

    def __str__(self):
        return f"{self.user.email} on {self.project.title} as {self.role}"

class OwnershipTransferRecord(models.Model):
    id = models.CharField(max_length=64, primary_key=True, default=generate_transfer_id)
    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name='ownership_history')
    previous_owner = models.ForeignKey(
        settings.AUTH_USER_MODEL, 
        on_delete=models.SET_NULL, 
        null=True, 
        related_name='transferred_from_projects'
    )
    new_owner = models.ForeignKey(
        settings.AUTH_USER_MODEL, 
        on_delete=models.CASCADE, 
        related_name='transferred_to_projects'
    )
    reason = models.TextField(blank=True, default='')
    transferred_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'munashi_ownership_transfers'
        ordering = ['-transferred_at']

    def __str__(self):
        return f"Transfer of {self.project.title} to {self.new_owner.email}"

class FormAsset(models.Model):
    id = models.CharField(max_length=64, primary_key=True, default=generate_form_id)
    project = models.OneToOneField(Project, on_delete=models.CASCADE, related_name='form_asset')
    title = models.CharField(max_length=255)
    schema_data = models.JSONField(default=dict)
    version = models.CharField(max_length=32, default='v1.0')
    is_deployed = models.BooleanField(default=False)
    deployed_at = models.DateTimeField(null=True, blank=True)
    deployed_version = models.CharField(max_length=32, blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'munashi_form_assets'
        ordering = ['-updated_at']

    def __str__(self):
        return f"Form for {self.project.title} ({self.version})"

class FormAssetVersion(models.Model):
    id = models.CharField(max_length=64, primary_key=True, default=generate_version_id)
    form_asset = models.ForeignKey(FormAsset, on_delete=models.CASCADE, related_name='versions')
    version_tag = models.CharField(max_length=32)
    schema_snapshot = models.JSONField(default=dict)
    schema_checksum = models.CharField(max_length=64, db_index=True, editable=False, default='')
    notes = models.TextField(blank=True, default='')
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'munashi_form_asset_versions'
        ordering = ['-created_at']
        constraints = [
            models.UniqueConstraint(fields=['form_asset', 'version_tag'], name='unique_form_version_tag')
        ]

    def save(self, *args, **kwargs):
        canonical = json.dumps(self.schema_snapshot, sort_keys=True, separators=(',', ':'), ensure_ascii=False)
        self.schema_checksum = hashlib.sha256(canonical.encode('utf-8')).hexdigest()
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.form_asset.title} - {self.version_tag}"

