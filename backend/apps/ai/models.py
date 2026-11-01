import uuid
from decimal import Decimal
from django.conf import settings
from django.db import models
from apps.organizations.models import Organization
from apps.projects.models import Project
from apps.submissions.models import Submission, SubmissionAttachment


def generate_ai_job_id():
    return f"ai-{uuid.uuid4().hex[:14]}"


def generate_ai_review_id():
    return f"airev-{uuid.uuid4().hex[:14]}"


class AIJob(models.Model):
    JOB_TYPES = (
        ('transcription', 'Speech to Text Transcription'),
        ('translation', 'Language Translation'),
        ('qualitative_analysis', 'Qualitative Sentiment & Theme Analysis'),
    )

    STATUS_CHOICES = (
        ('queued', 'Queued'),
        ('processing', 'Processing'),
        ('completed', 'Completed'),
        ('failed', 'Failed'),
    )

    id = models.CharField(max_length=64, primary_key=True, default=generate_ai_job_id)
    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name='ai_jobs')
    organization = models.ForeignKey(Organization, on_delete=models.CASCADE, related_name='ai_jobs')
    submission = models.ForeignKey(Submission, on_delete=models.SET_NULL, null=True, blank=True, related_name='ai_jobs')
    attachment = models.ForeignKey(SubmissionAttachment, on_delete=models.SET_NULL, null=True, blank=True, related_name='ai_jobs')

    job_type = models.CharField(max_length=32, choices=JOB_TYPES, default='transcription')
    status = models.CharField(max_length=16, choices=STATUS_CHOICES, default='completed')

    input_snippet = models.CharField(max_length=255, blank=True, default='')
    input_text = models.TextField(blank=True, default='')
    result_text = models.TextField(blank=True, default='')
    confidence_score = models.FloatField(default=0.98)

    provider_name = models.CharField(max_length=64, default='whisper-large-v3')
    tokens_used = models.PositiveIntegerField(default=0)
    audio_seconds = models.FloatField(default=0.0)
    estimated_cost = models.DecimalField(max_digits=10, decimal_places=4, default=Decimal('0.0000'))

    metadata = models.JSONField(default=dict, blank=True)
    error_message = models.TextField(blank=True, default='')

    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='created_ai_jobs'
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'munashi_ai_jobs'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['project', 'status', '-created_at']),
            models.Index(fields=['organization', '-created_at']),
        ]

    def __str__(self):
        return f"AIJob({self.id}, {self.job_type}, {self.status})"


class AIJobReview(models.Model):
    id = models.CharField(max_length=64, primary_key=True, default=generate_ai_review_id)
    job = models.ForeignKey(AIJob, on_delete=models.CASCADE, related_name='reviews')
    reviewed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name='ai_reviews'
    )
    accepted = models.BooleanField(default=True)
    target_field = models.CharField(max_length=128, blank=True, default='phong_van_chi_tiet')
    feedback = models.TextField(blank=True, default='')
    applied_to_submission = models.BooleanField(default=False)
    applied_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'munashi_ai_job_reviews'
        ordering = ['-created_at']

    def __str__(self):
        return f"AIJobReview({self.job_id}, accepted={self.accepted})"

