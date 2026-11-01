import uuid
from decimal import Decimal
from django.db import models
from django.conf import settings
from apps.organizations.models import Organization


def generate_subscription_id():
    return f"subsc-{uuid.uuid4().hex[:14]}"


def generate_invoice_id():
    return f"inv-{uuid.uuid4().hex[:14]}"


def generate_alert_config_id():
    return f"blert-{uuid.uuid4().hex[:14]}"


class Plan(models.Model):
    TIER_CHOICES = (
        ('free', 'Community Free'),
        ('pro', 'Non-Profit Pro'),
        ('enterprise', 'Enterprise Dedicated'),
    )

    id = models.CharField(max_length=32, primary_key=True)  # 'free', 'pro', 'enterprise'
    name = models.CharField(max_length=128)
    tier = models.CharField(max_length=32, choices=TIER_CHOICES, unique=True)
    price_monthly = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('0.00'))
    price_yearly = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('0.00'))
    
    max_projects = models.PositiveIntegerField(default=5)
    max_submissions_per_month = models.PositiveIntegerField(default=1000)
    max_storage_bytes = models.PositiveBigIntegerField(default=1073741824)  # 1 GB in bytes
    max_members = models.PositiveIntegerField(default=3)
    
    features = models.JSONField(default=list, blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'munashi_billing_plans'
        ordering = ['price_monthly']

    def __str__(self):
        return f"{self.name} ({self.tier})"


class OrganizationSubscription(models.Model):
    CYCLE_CHOICES = (
        ('monthly', 'Monthly'),
        ('yearly', 'Yearly'),
    )

    STATUS_CHOICES = (
        ('active', 'Active'),
        ('past_due', 'Past Due'),
        ('canceled', 'Canceled'),
    )

    id = models.CharField(max_length=64, primary_key=True, default=generate_subscription_id)
    organization = models.OneToOneField(
        Organization,
        on_delete=models.CASCADE,
        related_name='subscription'
    )
    plan = models.ForeignKey(Plan, on_delete=models.PROTECT, related_name='subscriptions')
    billing_cycle = models.CharField(max_length=16, choices=CYCLE_CHOICES, default='monthly')
    status = models.CharField(max_length=16, choices=STATUS_CHOICES, default='active')
    
    current_period_start = models.DateTimeField()
    current_period_end = models.DateTimeField()
    cancel_at_period_end = models.BooleanField(default=False)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'munashi_billing_subscriptions'

    def __str__(self):
        return f"Subscription({self.organization.name}, plan={self.plan_id}, status={self.status})"


class Invoice(models.Model):
    STATUS_CHOICES = (
        ('paid', 'Paid'),
        ('pending', 'Pending'),
        ('failed', 'Failed'),
    )

    id = models.CharField(max_length=64, primary_key=True, default=generate_invoice_id)
    organization = models.ForeignKey(
        Organization,
        on_delete=models.CASCADE,
        related_name='invoices'
    )
    subscription = models.ForeignKey(
        OrganizationSubscription,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='invoices'
    )
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    currency = models.CharField(max_length=8, default='USD')
    status = models.CharField(max_length=16, choices=STATUS_CHOICES, default='paid')
    description = models.CharField(max_length=255)
    invoice_pdf_url = models.CharField(max_length=512, blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'munashi_billing_invoices'
        ordering = ['-created_at']

    def __str__(self):
        return f"Invoice({self.id}, org={self.organization.name}, amount={self.amount} {self.currency})"


class BillingAlertConfig(models.Model):
    id = models.CharField(max_length=64, primary_key=True, default=generate_alert_config_id)
    organization = models.OneToOneField(
        Organization,
        on_delete=models.CASCADE,
        related_name='billing_alert'
    )
    threshold_percent = models.PositiveIntegerField(default=80)
    alert_email = models.EmailField(blank=True, default='')
    is_enabled = models.BooleanField(default=True)
    last_alert_sent_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'munashi_billing_alert_configs'

    def __str__(self):
        return f"BillingAlertConfig({self.organization.name}, threshold={self.threshold_percent}%)"

