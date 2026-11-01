from django.urls import path
from .views import AuditEventListView
from .admin_views import (
    SystemMetricsView,
    HealthCheckDetailView,
    AdminBackupListView,
    AdminBackupStatusView,
    AdminBackupVerifyView,
)

urlpatterns = [
    path('audit-logs/', AuditEventListView.as_view(), name='audit_event_list'),
    path('admin/metrics/', SystemMetricsView.as_view(), name='admin_system_metrics'),
    path('admin/health-check/', HealthCheckDetailView.as_view(), name='admin_health_check'),
    path('admin/backups/', AdminBackupListView.as_view(), name='admin_backups'),
    path('admin/backups/status/', AdminBackupStatusView.as_view(), name='admin_backups_status'),
    path('admin/backups/verify/', AdminBackupVerifyView.as_view(), name='admin_backups_verify'),
]
