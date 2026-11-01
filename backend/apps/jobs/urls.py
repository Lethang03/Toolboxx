from django.urls import path
from .views import (
    ProjectExportListCreateView,
    ExportJobDetailView,
    ExportJobDownloadView
)

urlpatterns = [
    path('projects/<str:project_id>/exports/', ProjectExportListCreateView.as_view(), name='project_exports_list_create'),
    path('projects/<str:project_id>/exports/<str:pk>/download/', ExportJobDownloadView.as_view(), name='project_export_download'),
    path('exports/<str:pk>/', ExportJobDetailView.as_view(), name='export_job_detail'),
]

