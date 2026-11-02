import os
from django.shortcuts import get_object_or_404
from django.http import FileResponse, Http404
from rest_framework import views, permissions, status
from rest_framework.response import Response
from drf_spectacular.utils import extend_schema

from apps.projects.models import Project
from apps.projects.permissions import require_project_access
from .models import BackgroundJob
from .serializers import BackgroundJobSerializer
from .tasks import process_export_job


MIME_TYPES = {
    'xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'csv': 'text/csv; charset=utf-8',
    'geojson': 'application/geo+json; charset=utf-8',
    'kml': 'application/vnd.google-earth.kml+xml',
}


class ProjectExportListCreateView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = BackgroundJobSerializer

    @extend_schema(responses={200: BackgroundJobSerializer(many=True)})
    def get(self, request, project_id):
        project = get_object_or_404(Project, pk=project_id, is_trashed=False)
        require_project_access(request.user, project, 'read')

        jobs = BackgroundJob.objects.filter(
            project=project,
            job_type='export_data'
        ).order_by('-queued_at')[:50]
        return Response(BackgroundJobSerializer(jobs, many=True).data)

    @extend_schema(responses={201: BackgroundJobSerializer})
    def post(self, request, project_id):
        project = get_object_or_404(Project, pk=project_id, is_trashed=False)
        require_project_access(request.user, project, 'read')

        fmt = request.data.get('format', 'xlsx').lower()
        if fmt not in ('xlsx', 'csv', 'geojson', 'kml'):
            return Response(
                {'error': f"Định dạng '{fmt}' không được hỗ trợ. Chỉ hỗ trợ xlsx, csv, geojson, kml."},
                status=status.HTTP_400_BAD_REQUEST
            )

        export_mode = request.data.get('exportMode', 'labels')
        if export_mode == 'raw':
            include_labels = request.data.get('includeLabels', False)
            include_choices = request.data.get('includeChoices', False)
        else:
            include_labels = request.data.get('includeLabels', True)
            include_choices = request.data.get('includeChoices', True)

        job = BackgroundJob.objects.create(
            project=project,
            organization=project.organization,
            created_by=request.user,
            job_type='export_data',
            file_format=fmt,
            params={
                'exportMode': export_mode,
                'includeLabels': bool(include_labels),
                'includeChoices': bool(include_choices),
                'includeMedia': bool(request.data.get('includeMedia', False)),
                'language': request.data.get('language', 'vi'),
            }
        )

        # Trigger task via Celery (runs eagerly in development if worker is off)
        process_export_job.delay(job.id)

        # Refresh from db to get latest status
        job.refresh_from_db()
        return Response(BackgroundJobSerializer(job).data, status=status.HTTP_201_CREATED)


class ExportJobDetailView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    @extend_schema(responses={200: BackgroundJobSerializer})
    def get(self, request, pk):
        job = get_object_or_404(BackgroundJob.objects.select_related('project'), pk=pk)
        require_project_access(request.user, job.project, 'read')
        return Response(BackgroundJobSerializer(job).data)


class ExportJobDownloadView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    @extend_schema(responses={200: None})
    def get(self, request, project_id, pk):
        job = get_object_or_404(BackgroundJob.objects.select_related('project'), pk=pk, project_id=project_id)
        require_project_access(request.user, job.project, 'read')

        if job.status != 'completed' or not job.file_path or not os.path.exists(job.file_path):
            raise Http404("Tệp xuất dữ liệu chưa sẵn sàng hoặc đã hết hạn.")

        content_type = MIME_TYPES.get(job.file_format, 'application/octet-stream')
        response = FileResponse(open(job.file_path, 'rb'), content_type=content_type)
        response['Content-Disposition'] = f'attachment; filename="{job.file_name}"'
        response['Content-Length'] = job.file_size_bytes
        return response
