import uuid
from django.conf import settings
from django.db import models
from apps.organizations.models import Organization
from apps.projects.models import Project, FormAsset, FormAssetVersion


def submission_id():
    return f'sub-{uuid.uuid4().hex[:16]}'


def revision_id():
    return f'rev-{uuid.uuid4().hex[:16]}'


def attachment_id():
    return f'att-{uuid.uuid4().hex[:16]}'


def attachment_path(instance, filename):
    safe_name = filename.replace('..', '').replace('/', '_').replace('\\', '_')
    return f'submissions/{instance.submission.organization_id}/{instance.submission_id}/{instance.id}/{safe_name}'


class Submission(models.Model):
    VALIDATION = [('submitted', 'Submitted'), ('approved', 'Approved'),
                  ('rejected', 'Rejected'), ('flagged', 'Flagged')]
    STATUS = [('active', 'Active'), ('deleted', 'Deleted')]

    id = models.CharField(max_length=64, primary_key=True, default=submission_id)
    submission_uuid = models.UUIDField(default=uuid.uuid4, unique=True, db_index=True)
    idempotency_key = models.CharField(max_length=128)
    request_hash = models.CharField(max_length=64)
    organization = models.ForeignKey(Organization, on_delete=models.PROTECT, related_name='submissions')
    project = models.ForeignKey(Project, on_delete=models.PROTECT, related_name='submissions')
    form_asset = models.ForeignKey(FormAsset, on_delete=models.PROTECT, related_name='submissions')
    form_version = models.ForeignKey(FormAssetVersion, on_delete=models.PROTECT, related_name='submissions')
    submitted_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True,
                                     related_name='submissions')
    answers = models.JSONField(default=dict)
    location = models.JSONField(null=True, blank=True)
    metadata = models.JSONField(default=dict, blank=True)
    validation_status = models.CharField(max_length=16, choices=VALIDATION, default='submitted', db_index=True)
    status = models.CharField(max_length=16, choices=STATUS, default='active', db_index=True)
    revision_number = models.PositiveIntegerField(default=1)
    submitted_at = models.DateTimeField(auto_now_add=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'munashi_submissions'
        ordering = ['-submitted_at']
        constraints = [
            models.UniqueConstraint(fields=['submitted_by', 'idempotency_key'],
                                    name='unique_submitter_idempotency_key'),
        ]
        indexes = [models.Index(fields=['project', 'status', '-submitted_at'])]


class SubmissionRevision(models.Model):
    id = models.CharField(max_length=64, primary_key=True, default=revision_id)
    submission = models.ForeignKey(Submission, on_delete=models.CASCADE, related_name='revisions')
    revision_number = models.PositiveIntegerField()
    answers_snapshot = models.JSONField(default=dict)
    location_snapshot = models.JSONField(null=True, blank=True)
    changed_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True)
    changes = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'munashi_submission_revisions'
        ordering = ['revision_number']
        constraints = [models.UniqueConstraint(fields=['submission', 'revision_number'],
                                                name='unique_submission_revision')]


class SubmissionAttachment(models.Model):
    TYPES = [('image', 'Image'), ('audio', 'Audio'), ('video', 'Video'), ('file', 'File')]
    id = models.CharField(max_length=64, primary_key=True, default=attachment_id)
    submission = models.ForeignKey(Submission, on_delete=models.CASCADE, related_name='attachments')
    question_name = models.CharField(max_length=255, blank=True, default='')
    file = models.FileField(upload_to=attachment_path)
    original_name = models.CharField(max_length=255)
    file_type = models.CharField(max_length=16, choices=TYPES)
    mime_type = models.CharField(max_length=128)
    file_size = models.PositiveBigIntegerField()
    sha256 = models.CharField(max_length=64, db_index=True)
    uploaded_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True)
    is_deleted = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'munashi_submission_attachments'
        constraints = [models.UniqueConstraint(fields=['submission', 'sha256', 'question_name'],
                                                name='unique_submission_attachment')]
