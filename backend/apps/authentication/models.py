import uuid
import hashlib
import secrets
from django.db import models
from django.contrib.auth.models import AbstractBaseUser, PermissionsMixin, BaseUserManager
from django.utils import timezone

def generate_user_id():
    return f"usr-{uuid.uuid4().hex[:12]}"

def generate_token_id():
    return f"tok-{uuid.uuid4().hex[:12]}"

def generate_reset_id():
    return f"rst-{uuid.uuid4().hex[:12]}"

class UserManager(BaseUserManager):
    def create_user(self, email, password=None, **extra_fields):
        if not email:
            raise ValueError('Email address is required')
        email = self.normalize_email(email).lower()
        user = self.model(email=email, **extra_fields)
        if password:
            user.set_password(password)
        else:
            user.set_unusable_password()
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password=None, **extra_fields):
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        extra_fields.setdefault('role', 'admin')

        if extra_fields.get('is_staff') is not True:
            raise ValueError('Superuser must have is_staff=True.')
        if extra_fields.get('is_superuser') is not True:
            raise ValueError('Superuser must have is_superuser=True.')

        return self.create_user(email, password, **extra_fields)

class User(AbstractBaseUser, PermissionsMixin):
    ROLE_CHOICES = (
        ('admin', 'Administrator'),
        ('manager', 'Project Manager'),
        ('researcher', 'Survey Researcher'),
        ('data_collector', 'Field Enumerator'),
        ('viewer', 'Viewer / Stakeholder'),
    )

    id = models.CharField(max_length=64, primary_key=True, default=generate_user_id)
    email = models.EmailField(unique=True, db_index=True)
    full_name = models.CharField(max_length=255)
    role = models.CharField(max_length=32, choices=ROLE_CHOICES, default='researcher')
    phone = models.CharField(max_length=32, blank=True, default='')
    language = models.CharField(max_length=10, default='vi')
    avatar_url = models.URLField(blank=True, default='')
    organization_id = models.CharField(max_length=64, blank=True, null=True)

    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)
    is_superuser = models.BooleanField(default=False)

    # Multi-Factor Authentication (TOTP RFC 6238)
    is_mfa_enabled = models.BooleanField(default=False)
    mfa_secret = models.CharField(max_length=64, blank=True, default='')
    mfa_backup_codes = models.JSONField(default=list, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    objects = UserManager()

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['full_name']

    class Meta:
        db_table = 'munashi_users'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.email} ({self.full_name})"

class ApiToken(models.Model):
    id = models.CharField(max_length=64, primary_key=True, default=generate_token_id)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='api_tokens')
    name = models.CharField(max_length=128)
    token_hash = models.CharField(max_length=64, db_index=True)
    token_prefix = models.CharField(max_length=16)
    expires_at = models.DateTimeField(null=True, blank=True)
    last_used_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'munashi_api_tokens'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.name} ({self.token_prefix}...)"

class PasswordResetToken(models.Model):
    """One-time reset credential. Only the SHA-256 digest is persisted."""
    id = models.CharField(max_length=64, primary_key=True, default=generate_reset_id)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='password_reset_tokens')
    token_hash = models.CharField(max_length=64, unique=True, db_index=True)
    expires_at = models.DateTimeField(db_index=True)
    consumed_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'munashi_password_reset_tokens'
        ordering = ['-created_at']

    @classmethod
    def issue(cls, user, lifetime_minutes=30):
        raw = secrets.token_urlsafe(32)
        record = cls.objects.create(
            user=user,
            token_hash=hashlib.sha256(raw.encode()).hexdigest(),
            expires_at=timezone.now() + timezone.timedelta(minutes=lifetime_minutes),
        )
        return raw, record

    @classmethod
    def find_valid(cls, raw_token):
        if not raw_token:
            return None
        digest = hashlib.sha256(raw_token.encode()).hexdigest()
        return cls.objects.select_for_update().filter(
            token_hash=digest, consumed_at__isnull=True, expires_at__gt=timezone.now()
        ).first()

