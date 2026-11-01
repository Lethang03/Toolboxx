from django.urls import path
from .views import AuditEventListView
from .admin_views import SystemMetricsView, HealthCheckDetailView

urlpatterns = [
    path('audit-logs/', AuditEventListView.as_view(), name='audit_event_list'),
    path('admin/metrics/', SystemMetricsView.as_view(), name='admin_system_metrics'),
    path('admin/health-check/', HealthCheckDetailView.as_view(), name='admin_health_check'),
]
