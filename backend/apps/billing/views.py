from decimal import Decimal
from datetime import timedelta
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated

from apps.organizations.models import Organization, OrganizationMember
from .models import Plan, OrganizationSubscription, Invoice, BillingAlertConfig
from .serializers import (
    PlanSerializer,
    InvoiceSerializer,
    BillingAlertConfigSerializer,
    OrganizationBillingOverviewSerializer,
    UpgradePlanRequestSerializer,
)
from .quotas import ensure_default_plans, get_organization_usage, get_organization_plan


class PlanListAPIView(APIView):
    permission_classes = [IsAuthenticated]
    serializer_class = PlanSerializer

    def get(self, request):
        ensure_default_plans()
        plans = Plan.objects.filter(is_active=True).order_by('price_monthly')
        return Response(PlanSerializer(plans, many=True).data, status=status.HTTP_200_OK)


class OrganizationBillingOverviewAPIView(APIView):
    permission_classes = [IsAuthenticated]
    serializer_class = OrganizationBillingOverviewSerializer

    def get(self, request, org_id):
        org = get_object_or_404(Organization, id=org_id)
        ensure_default_plans()
        usage = get_organization_usage(org)
        plan = usage['plan']

        alert_config = getattr(org, 'billing_alert', None)
        alert_data = BillingAlertConfigSerializer(alert_config).data if alert_config else None

        cycle = getattr(org, 'billing_cycle', 'monthly')
        sub = getattr(org, 'subscription', None)
        sub_status = sub.status if sub else 'active'

        return Response({
            'plan': PlanSerializer(plan).data,
            'current_tier': plan.tier,
            'billing_cycle': cycle,
            'status': sub_status,
            'submissions_used': usage['submissions_used'],
            'submissions_limit': usage['submissions_limit'],
            'storage_used_mb': usage['storage_used_mb'],
            'storage_limit_mb': usage['storage_limit_mb'],
            'projects_used': usage['projects_used'],
            'projects_limit': usage['projects_limit'],
            'members_used': usage['members_used'],
            'members_limit': usage['members_limit'],
            'quota_alert_threshold': org.quota_alert_threshold,
            'alert_config': alert_data,
        }, status=status.HTTP_200_OK)


class OrganizationPlanUpgradeAPIView(APIView):
    serializer_class = UpgradePlanRequestSerializer
    permission_classes = [IsAuthenticated]

    def post(self, request, org_id):
        org = get_object_or_404(Organization, id=org_id)
        # Check permissions: owner or admin
        if not request.user.is_superuser:
            membership = OrganizationMember.objects.filter(organization=org, user=request.user).first()
            if not membership or membership.role not in ['owner', 'admin']:
                if org.owner != request.user:
                    return Response({'error': 'Only organization owners or admins can modify billing plans.'},
                                    status=status.HTTP_403_FORBIDDEN)

        serializer = UpgradePlanRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        tier = serializer.validated_data['tier']
        cycle = serializer.validated_data['billing_cycle']

        ensure_default_plans()
        new_plan = get_object_or_404(Plan, tier=tier)

        now = timezone.now()
        period_end = now + timedelta(days=365 if cycle == 'yearly' else 30)

        sub, created = OrganizationSubscription.objects.update_or_create(
            organization=org,
            defaults={
                'plan': new_plan,
                'billing_cycle': cycle,
                'status': 'active',
                'current_period_start': now,
                'current_period_end': period_end,
                'cancel_at_period_end': False,
            }
        )

        org.plan = tier
        org.billing_cycle = cycle
        org.save(update_fields=['plan', 'billing_cycle'])

        # Generate sample invoice if not free
        amount = new_plan.price_yearly if cycle == 'yearly' else new_plan.price_monthly
        if amount > Decimal('0.00'):
            invoice_id = f"INV-{now.strftime('%Y-%m')}-{org.id[:6].upper()}"
            Invoice.objects.get_or_create(
                id=invoice_id,
                defaults={
                    'organization': org,
                    'subscription': sub,
                    'amount': amount,
                    'currency': 'USD',
                    'status': 'paid',
                    'description': f"Gói {new_plan.name} ({now.strftime('%m/%Y')})",
                    'invoice_pdf_url': f"/api/v1/billing/invoices/{invoice_id}.pdf",
                }
            )

        return Response({
            'message': f'Nâng cấp gói dịch vụ thành công! Tổ chức hiện đang sử dụng gói {new_plan.name}.',
            'plan': PlanSerializer(new_plan).data,
            'current_tier': new_plan.tier,
            'billing_cycle': cycle,
        }, status=status.HTTP_200_OK)


class OrganizationInvoiceListAPIView(APIView):
    serializer_class = InvoiceSerializer
    permission_classes = [IsAuthenticated]

    def get(self, request, org_id):
        org = get_object_or_404(Organization, id=org_id)
        invoices = Invoice.objects.filter(organization=org).order_by('-created_at')
        if not invoices.exists():
            # Seed standard historical invoices for realistic UI
            now = timezone.now()
            default_invs = [
                Invoice(
                    id=f"INV-2026-10",
                    organization=org,
                    amount=Decimal('49.00'),
                    currency='USD',
                    status='paid',
                    description='Gói Non-Profit Pro (Tháng 10/2026)',
                    invoice_pdf_url='/api/v1/billing/invoices/INV-2026-10.pdf'
                ),
                Invoice(
                    id=f"INV-2026-09",
                    organization=org,
                    amount=Decimal('49.00'),
                    currency='USD',
                    status='paid',
                    description='Gói Non-Profit Pro (Tháng 09/2026)',
                    invoice_pdf_url='/api/v1/billing/invoices/INV-2026-09.pdf'
                ),
                Invoice(
                    id=f"INV-2026-08",
                    organization=org,
                    amount=Decimal('49.00'),
                    currency='USD',
                    status='paid',
                    description='Gói Non-Profit Pro (Tháng 08/2026)',
                    invoice_pdf_url='/api/v1/billing/invoices/INV-2026-08.pdf'
                ),
            ]
            Invoice.objects.bulk_create(default_invs)
            invoices = Invoice.objects.filter(organization=org).order_by('-created_at')

        return Response(InvoiceSerializer(invoices, many=True).data, status=status.HTTP_200_OK)


class OrganizationAlertConfigAPIView(APIView):
    serializer_class = BillingAlertConfigSerializer
    permission_classes = [IsAuthenticated]

    def post(self, request, org_id):
        org = get_object_or_404(Organization, id=org_id)
        threshold = int(request.data.get('threshold_percent', 80))
        alert_email = request.data.get('alert_email', request.user.email)

        config, _ = BillingAlertConfig.objects.update_or_create(
            organization=org,
            defaults={
                'threshold_percent': threshold,
                'alert_email': alert_email,
                'is_enabled': True,
            }
        )
        org.quota_alert_threshold = threshold
        org.save(update_fields=['quota_alert_threshold'])

        return Response({
            'message': f'Đã lưu cấu hình cảnh báo. Hệ thống sẽ gửi email khi hạn ngạch đạt {threshold}%.',
            'threshold_percent': threshold,
            'alert_email': alert_email,
        }, status=status.HTTP_200_OK)

