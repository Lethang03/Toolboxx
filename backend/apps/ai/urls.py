from django.urls import path
from .views import (
    AIProjectJobListAPIView,
    AITranscribeAPIView,
    AITranslateAPIView,
    AIAnalyzeAPIView,
    AIJobReviewAPIView,
)

urlpatterns = [
    path('projects/<str:project_id>/ai/jobs/', AIProjectJobListAPIView.as_view(), name='ai-job-list'),
    path('projects/<str:project_id>/ai/transcribe/', AITranscribeAPIView.as_view(), name='ai-transcribe'),
    path('projects/<str:project_id>/ai/translate/', AITranslateAPIView.as_view(), name='ai-translate'),
    path('projects/<str:project_id>/ai/analyze/', AIAnalyzeAPIView.as_view(), name='ai-analyze'),
    path('projects/<str:project_id>/ai/jobs/<str:job_id>/review/', AIJobReviewAPIView.as_view(), name='ai-job-review'),
]

