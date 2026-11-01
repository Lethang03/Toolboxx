import uuid
from django.db import models
from django.conf import settings
from .security import generate_webhook_secret


def generate_webhook_id():
    return f"wh-{uuid.uuid4().hex[:12]}"


def generate_delivery_id():
    return f"del-{uuid.uuid4().hex[:12]}"


def generate_attempt_id():
    return f"att-{uuid.uuid4().hex[:12]}"


class Webhook(models.Model):
    id = models.CharField(max_length=64, primary_key=True, default=generate_webhook_id)
    project = models.ForeignKey(
        'projects.Project',
        on_delete=models.CASCADE,
        related_name='webhooks'
    )
    organization = models.ForeignKey(
        'organizations.Organization',
        on_delete=models.CASCADE,
        related_name='webhooks'
    )
    name = models.CharField(max_length=255)
    target_url = models.URLField(max_length=1024)
    secret_token = models.CharField(max_length=128, default=generate_webhook_secret)
    is_active = models.BooleanField(default=True)
    events = models.JSONField(default=list, help_text="List of event names, e.g. ['submission.created']")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'munashi_webhooks'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.name} ({self.target_url})"


class WebhookDelivery(models.Model):
    STATUS_CHOICES = (
        ('pending', 'Pending'),
        ('success', 'Success'),
        ('failed', 'Failed'),
        ('retrying', 'Retrying'),
    )

    id = models.CharField(max_length=64, primary_key=True, default=generate_delivery_id)
    webhook = models.ForeignKey(
        Webhook,
        on_delete=models.CASCADE,
        related_name='deliveries'
    )
    project = models.ForeignKey(
        'projects.Project',
        on_delete=models.CASCADE,
        related_name='webhook_deliveries'
    )
    submission_uuid = models.CharField(max_length=64, blank=True, null=True, db_index=True)
    event_type = models.CharField(max_length=64, db_index=True)
    event_id = models.CharField(max_length=64, db_index=True)
    payload = models.JSONField(default=dict)
    status = models.CharField(max_length=32, choices=STATUS_CHOICES, default='pending', db_index=True)
    response_code = models.IntegerField(null=True, blank=True)
    response_body = models.TextField(blank=True, default='')
    duration_ms = models.IntegerField(default=0)
    error = models.TextField(blank=True, default='')
    retry_count = models.IntegerField(default=0)
    max_retries = models.IntegerField(default=3)
    next_retry_at = models.DateTimeField(null=True, blank=True, db_index=True)
    delivered_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        db_table = 'munashi_webhook_deliveries'
        ordering = ['-created_at']

    def __str__(self):
        return f"Delivery {self.id} for {self.webhook_id} [{self.status}]"


class WebhookAttempt(models.Model):
    id = models.CharField(max_length=64, primary_key=True, default=generate_attempt_id)
    delivery = models.ForeignKey(
        WebhookDelivery,
        on_delete=models.CASCADE,
        related_name='attempts'
    )
    attempt_number = models.IntegerField(default=1)
    response_code = models.IntegerField(null=True, blank=True)
    response_body = models.TextField(blank=True, default='')
    duration_ms = models.IntegerField(default=0)
    error = models.TextField(blank=True, default='')
    timestamp = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'munashi_webhook_attempts'
        ordering = ['attempt_number']

    def __str__(self):
        return f"Attempt #{self.attempt_number} on {self.delivery_id}: {self.response_code or self.error}"

