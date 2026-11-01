import uuid
from django.db import models
from django.conf import settings


def generate_job_id():
    return f"job-{uuid.uuid4().hex[:12]}"


class BackgroundJob(models.Model):
    STATUS_CHOICES = (
        ('queued', 'Queued'),
        ('processing', 'Processing'),
        ('completed', 'Completed'),
        ('failed', 'Failed'),
    )

    JOB_TYPE_CHOICES = (
        ('export_data', 'Export Survey Data'),
        ('webhook_delivery', 'Webhook Delivery'),
        ('media_cleanup', 'Media Cleanup'),
    )

    id = models.CharField(max_length=64, primary_key=True, default=generate_job_id)
    project = models.ForeignKey(
        'projects.Project',
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='background_jobs'
    )
    organization = models.ForeignKey(
        'organizations.Organization',
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='background_jobs'
    )
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='created_jobs'
    )
    job_type = models.CharField(max_length=64, choices=JOB_TYPE_CHOICES, db_index=True)
    status = models.CharField(max_length=32, choices=STATUS_CHOICES, default='queued', db_index=True)
    progress = models.IntegerField(default=0)
    file_format = models.CharField(max_length=16, blank=True, default='')
    file_name = models.CharField(max_length=255, blank=True, default='')
    file_path = models.CharField(max_length=512, blank=True, default='')
    file_size_bytes = models.BigIntegerField(default=0)
    download_url = models.CharField(max_length=512, blank=True, default='')
    error_message = models.TextField(blank=True, default='')
    params = models.JSONField(default=dict, blank=True)
    result_metadata = models.JSONField(default=dict, blank=True)
    queued_at = models.DateTimeField(auto_now_add=True, db_index=True)
    started_at = models.DateTimeField(null=True, blank=True)
    finished_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'munashi_background_jobs'
        ordering = ['-queued_at']

    def __str__(self):
        return f"{self.job_type} [{self.id}]: {self.status} ({self.progress}%)"

