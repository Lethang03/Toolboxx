from rest_framework import serializers
from .models import Plan, OrganizationSubscription, Invoice, BillingAlertConfig


class PlanSerializer(serializers.ModelSerializer):
    class Meta:
        model = Plan
        fields = [
            'id',
            'name',
            'tier',
            'price_monthly',
            'price_yearly',
            'max_projects',
            'max_submissions_per_month',
            'max_storage_bytes',
            'max_members',
            'features',
            'is_active',
        ]


class InvoiceSerializer(serializers.ModelSerializer):
    class Meta:
        model = Invoice
        fields = [
            'id',
            'organization_id',
            'amount',
            'currency',
            'status',
            'description',
            'invoice_pdf_url',
            'created_at',
        ]


class BillingAlertConfigSerializer(serializers.ModelSerializer):
    class Meta:
        model = BillingAlertConfig
        fields = [
            'threshold_percent',
            'alert_email',
            'is_enabled',
            'last_alert_sent_at',
        ]


class OrganizationBillingOverviewSerializer(serializers.Serializer):
    plan = PlanSerializer()
    current_tier = serializers.CharField()
    billing_cycle = serializers.CharField()
    status = serializers.CharField()
    
    submissions_used = serializers.IntegerField()
    submissions_limit = serializers.IntegerField()
    storage_used_mb = serializers.FloatField()
    storage_limit_mb = serializers.FloatField()
    projects_used = serializers.IntegerField()
    projects_limit = serializers.IntegerField()
    members_used = serializers.IntegerField()
    members_limit = serializers.IntegerField()
    
    quota_alert_threshold = serializers.IntegerField()
    alert_config = BillingAlertConfigSerializer(allow_null=True)


class UpgradePlanRequestSerializer(serializers.Serializer):
    tier = serializers.ChoiceField(choices=['free', 'pro', 'enterprise'])
    billing_cycle = serializers.ChoiceField(choices=['monthly', 'yearly'], default='monthly')

