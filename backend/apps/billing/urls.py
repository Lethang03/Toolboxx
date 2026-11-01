from django.urls import path
from .views import (
    PlanListAPIView,
    OrganizationBillingOverviewAPIView,
    OrganizationPlanUpgradeAPIView,
    OrganizationInvoiceListAPIView,
    OrganizationAlertConfigAPIView,
)

urlpatterns = [
    path('billing/plans/', PlanListAPIView.as_view(), name='billing-plans'),
    path('organizations/<str:org_id>/billing/', OrganizationBillingOverviewAPIView.as_view(), name='org-billing-overview'),
    path('organizations/<str:org_id>/billing/upgrade/', OrganizationPlanUpgradeAPIView.as_view(), name='org-billing-upgrade'),
    path('organizations/<str:org_id>/billing/invoices/', OrganizationInvoiceListAPIView.as_view(), name='org-billing-invoices'),
    path('organizations/<str:org_id>/billing/alert-config/', OrganizationAlertConfigAPIView.as_view(), name='org-billing-alert-config'),
]

