from django.urls import path
from .views import (
    ProjectAttachmentListCreateView,
    UploadCsvAttachmentView,
    AttachmentDetailDeleteView,
    AttachmentSyncView,
    AttachmentLookupView,
    AttachmentDownloadView,
    StaticMediaListCreateView,
    StaticMediaDeleteView,
)

urlpatterns = [
    # Dynamic Data Attachments
    path('projects/<str:project_id>/attachments/', ProjectAttachmentListCreateView.as_view(), name='project_attachments_list_create'),
    path('projects/<str:project_id>/attachments/upload-csv/', UploadCsvAttachmentView.as_view(), name='project_attachment_upload_csv'),
    path('projects/<str:project_id>/attachments/<str:pk>/', AttachmentDetailDeleteView.as_view(), name='project_attachment_detail_delete'),
    path('projects/<str:project_id>/attachments/<str:pk>/sync/', AttachmentSyncView.as_view(), name='project_attachment_sync'),
    path('projects/<str:project_id>/attachments/<str:pk>/lookup/', AttachmentLookupView.as_view(), name='project_attachment_lookup'),
    path('projects/<str:project_id>/attachments/<str:pk>/download/', AttachmentDownloadView.as_view(), name='project_attachment_download'),

    # Static Media Attachments
    path('projects/<str:project_id>/static-media/', StaticMediaListCreateView.as_view(), name='project_static_media_list_create'),
    path('projects/<str:project_id>/static-media/<str:pk>/', StaticMediaDeleteView.as_view(), name='project_static_media_delete'),
]
