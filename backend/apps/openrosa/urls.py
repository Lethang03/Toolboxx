from django.urls import path
from .views import (
    OpenRosaFormListView,
    ProjectOpenRosaFormListView,
    OpenRosaFormDownloadView,
    OpenRosaFormManifestView,
    OpenRosaSubmissionView,
    ProjectOpenRosaSubmissionView,
)

urlpatterns = [
    # OpenRosa Discovery & Form List
    path('formList', OpenRosaFormListView.as_view(), name='openrosa_form_list'),
    path('<str:project_id>/formList', ProjectOpenRosaFormListView.as_view(), name='openrosa_project_form_list'),

    # Canonical XForm Download & Manifest
    path('forms/<str:form_id>/form.xml', OpenRosaFormDownloadView.as_view(), name='openrosa_form_download'),
    path('forms/<str:form_id>/manifest.xml', OpenRosaFormManifestView.as_view(), name='openrosa_form_manifest'),

    # Submission endpoint (ODK Collect / KoboCollect POST & HEAD)
    path('submission', OpenRosaSubmissionView.as_view(), name='openrosa_submission'),
    path('<str:project_id>/submission', ProjectOpenRosaSubmissionView.as_view(), name='openrosa_project_submission'),
]
