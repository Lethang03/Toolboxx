import uuid
from django.db import models
from django.conf import settings

def generate_audit_id():
    return f"aud-{uuid.uuid4().hex[:12]}"

SENSITIVE_KEYS = {
    'password', 'token', 'secret', 'secrettoken', 'secret_token',
    'jwt', 'totp', 'backup_codes', 'key', 'refreshtoken', 'refresh_token',
    'idempotencykey', 'idempotency_key'
}

def redact_sensitive_data(data):
    if not isinstance(data, dict):
        return data
    cleaned = {}
    for k, v in data.items():
        if any(s in str(k).lower() for s in SENSITIVE_KEYS):
            cleaned[k] = '[REDACTED]'
        elif isinstance(v, dict):
            cleaned[k] = redact_sensitive_data(v)
        else:
            cleaned[k] = v
    return cleaned


class AuditEvent(models.Model):
    id = models.CharField(max_length=64, primary_key=True, default=generate_audit_id)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='audit_events'
    )
    organization = models.ForeignKey(
        'organizations.Organization',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='audit_events'
    )
    project = models.ForeignKey(
        'projects.Project',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='audit_events'
    )
    user_name = models.CharField(max_length=255, default='Hệ thống')
    action = models.CharField(max_length=64, db_index=True)
    resource_type = models.CharField(max_length=64, db_index=True)
    resource_id = models.CharField(max_length=64, blank=True, default='')
    resource_name = models.CharField(max_length=255, blank=True, default='')
    status = models.CharField(max_length=32, default='SUCCESS', db_index=True)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    user_agent = models.TextField(blank=True, default='')
    changes = models.JSONField(default=dict, blank=True)
    timestamp = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        db_table = 'munashi_audit_events'
        ordering = ['-timestamp']

    def __str__(self):
        return f"[{self.timestamp}] {self.user_name} -> {self.action} on {self.resource_type}:{self.resource_id}"

    def delete(self, *args, **kwargs):
        raise PermissionError("Sự kiện kiểm toán (Audit Events) là bất biến (immutable) và không được phép xóa.")

    def save(self, *args, **kwargs):
        if self.pk and AuditEvent.objects.filter(pk=self.pk).exists():
            raise PermissionError("Sự kiện kiểm toán (Audit Events) là bất biến (immutable) và không được phép chỉnh sửa.")
        super().save(*args, **kwargs)

    @classmethod
    def log(cls, action, resource_type, resource_id='', resource_name='', changes=None, user=None, request=None, organization=None, project=None, status='SUCCESS'):
        user_name = 'Hệ thống'
        ip_address = None
        user_agent = ''

        if request:
            if not user and hasattr(request, 'user') and request.user.is_authenticated:
                user = request.user
            
            # Extract client IP
            x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
            if x_forwarded_for:
                ip_address = x_forwarded_for.split(',')[0].strip()
            else:
                ip_address = request.META.get('REMOTE_ADDR')
            
            user_agent = request.META.get('HTTP_USER_AGENT', '')[:500]

        if user and getattr(user, 'is_authenticated', False):
            user_name = getattr(user, 'full_name', '') or getattr(user, 'email', str(user))
            if not organization and hasattr(user, 'organization_id'):
                organization = getattr(user, 'organization', None)

        redacted_changes = redact_sensitive_data(changes or {})

        return cls.objects.create(
            user=user if (user and getattr(user, 'is_authenticated', False)) else None,
            organization=organization,
            project=project,
            user_name=user_name,
            action=action,
            resource_type=resource_type,
            resource_id=str(resource_id),
            resource_name=resource_name,
            status=status,
            ip_address=ip_address,
            user_agent=user_agent,
            changes=redacted_changes
        )
