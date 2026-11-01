from django.urls import path
from .views import (
    SubmissionListCreateView, SubmissionDetailView, SubmissionRevisionListView,
    SubmissionDuplicateView, SubmissionValidationView, SubmissionBulkView,
    AttachmentUploadView, AttachmentDownloadView,
)

urlpatterns = [
    path('', SubmissionListCreateView.as_view(), name='submission-list-create'),
    path('bulk/', SubmissionBulkView.as_view(), name='submission-bulk'),
    path('attachments/<str:pk>/download/', AttachmentDownloadView.as_view(), name='attachment-download'),
    path('<str:pk>/', SubmissionDetailView.as_view(), name='submission-detail'),
    path('<str:pk>/revisions/', SubmissionRevisionListView.as_view(), name='submission-revisions'),
    path('<str:pk>/duplicate/', SubmissionDuplicateView.as_view(), name='submission-duplicate'),
    path('<str:pk>/validation/', SubmissionValidationView.as_view(), name='submission-validation'),
    path('<str:pk>/attachments/', AttachmentUploadView.as_view(), name='attachment-upload'),
]
