import uuid
from django.db import models
from django.conf import settings
from django.utils import timezone

def generate_org_id():
    return f"org-{uuid.uuid4().hex[:12]}"

def generate_member_id():
    return f"mem-{uuid.uuid4().hex[:12]}"

def generate_invite_id():
    return f"inv-{uuid.uuid4().hex[:12]}"

class Organization(models.Model):
    PLAN_CHOICES = (
        ('free', 'Community Free'),
        ('pro', 'Professional Team'),
        ('enterprise', 'Enterprise Custom'),
    )

    BILLING_CYCLE_CHOICES = (
        ('monthly', 'Monthly'),
        ('yearly', 'Yearly (20% Discount)'),
    )

    id = models.CharField(max_length=64, primary_key=True, default=generate_org_id)
    name = models.CharField(max_length=255)
    description = models.TextField(blank=True, default='')
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='owned_organizations'
    )
    plan = models.CharField(max_length=32, choices=PLAN_CHOICES, default='pro')
    billing_cycle = models.CharField(max_length=16, choices=BILLING_CYCLE_CHOICES, default='monthly')
    quota_alert_threshold = models.IntegerField(default=80)
    settings = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'munashi_organizations'
        ordering = ['-created_at']

    def __str__(self):
        return self.name

class OrganizationMember(models.Model):
    ROLE_CHOICES = (
        ('owner', 'Chủ sở hữu (Owner)'),
        ('admin', 'Quản trị viên (Admin)'),
        ('member', 'Thành viên (Member)'),
        ('viewer', 'Người xem (Viewer)'),
    )

    id = models.CharField(max_length=64, primary_key=True, default=generate_member_id)
    organization = models.ForeignKey(
        Organization,
        on_delete=models.CASCADE,
        related_name='members'
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='org_memberships'
    )
    role = models.CharField(max_length=32, choices=ROLE_CHOICES, default='member')
    joined_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'munashi_org_members'
        unique_together = ('organization', 'user')
        ordering = ['role', '-joined_at']

    def __str__(self):
        return f"{self.user.email} in {self.organization.name} as {self.role}"

class OrganizationInvitation(models.Model):
    STATUS_CHOICES = (
        ('pending', 'Chờ chấp nhận'),
        ('accepted', 'Đã chấp nhận'),
        ('revoked', 'Đã hủy'),
    )

    id = models.CharField(max_length=64, primary_key=True, default=generate_invite_id)
    organization = models.ForeignKey(
        Organization,
        on_delete=models.CASCADE,
        related_name='invitations'
    )
    email = models.EmailField()
    role = models.CharField(max_length=32, choices=OrganizationMember.ROLE_CHOICES, default='member')
    token = models.CharField(max_length=64, unique=True)
    invited_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name='sent_invitations'
    )
    status = models.CharField(max_length=16, choices=STATUS_CHOICES, default='pending')
    expires_at = models.DateTimeField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'munashi_org_invitations'
        ordering = ['-created_at']

    def __str__(self):
        return f"Invite to {self.email} for {self.organization.name}"

