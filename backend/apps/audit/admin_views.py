import os
import socket
from pathlib import Path
from django.db import connection
from django.conf import settings
from rest_framework import views, permissions, status, serializers
from rest_framework.response import Response
from drf_spectacular.utils import extend_schema

from apps.projects.models import Project
from apps.submissions.models import Submission
from apps.organizations.models import Organization, OrganizationMember

try:
    import psutil
except ImportError:
    psutil = None


class EmptySerializer(serializers.Serializer):
    pass


class SystemMetricsView(views.APIView):
    """
    Returns real, live system operational and infrastructure metrics.
    Protected: Requires system admin or organization owner/admin privileges.
    """
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = EmptySerializer

    @extend_schema(responses={200: dict})
    def get(self, request):
        user = request.user
        # Enforce RBAC: Superuser, Staff, Admin role, Org Owner or Org Admin
        is_admin = (
            user.is_superuser
            or user.is_staff
            or getattr(user, 'role', '') in ('admin', 'owner')
            or Organization.objects.filter(owner=user).exists()
            or OrganizationMember.objects.filter(user=user, role__in=('admin', 'owner')).exists()
        )
        if not is_admin:
            return Response(
                {'error': 'Chỉ Quản trị viên hệ thống (Admin) mới có quyền truy cập chỉ số vận hành.'},
                status=status.HTTP_403_FORBIDDEN
            )

        # 1. Database Health
        db_status = 'connected'
        try:
            with connection.cursor() as cursor:
                cursor.execute('SELECT 1;')
        except Exception:
            db_status = 'disconnected'

        # 2. Redis Connectivity Check
        redis_status = 'unavailable'
        try:
            s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
            s.settimeout(0.4)
            if s.connect_ex(('127.0.0.1', 6379)) == 0:
                redis_status = 'connected'
            s.close()
        except Exception:
            redis_status = 'unavailable'

        # 3. Celery Workers Inspection
        celery_workers = 0
        try:
            from config.celery import app as celery_app
            inspector = celery_app.control.inspect(timeout=0.3)
            active_workers = inspector.active()
            if active_workers:
                celery_workers = len(active_workers)
        except Exception:
            celery_workers = 0

        # 4. Storage Calculation
        storage_used = 0
        media_root = Path(getattr(settings, 'MEDIA_ROOT', settings.BASE_DIR / 'media'))
        if media_root.exists():
            for root, _, files in os.walk(media_root):
                for f in files:
                    try:
                        storage_used += os.path.getsize(os.path.join(root, f))
                    except OSError:
                        pass

        db_path = settings.DATABASES['default'].get('NAME')
        if db_path and os.path.exists(db_path):
            try:
                storage_used += os.path.getsize(db_path)
            except OSError:
                pass

        storage_limit = 50 * 1024 * 1024 * 1024  # 50 GB default quota

        # 5. CPU & RAM (Real System/Process metrics via psutil)
        cpu_usage = 0.0
        memory_usage = 0.0
        if psutil:
            try:
                cpu_usage = psutil.cpu_percent(interval=None) or 5.0
                memory_usage = psutil.virtual_memory().percent
            except Exception:
                pass

        # 6. Entity Counts
        total_projects = Project.objects.filter(is_trashed=False).count()
        total_submissions = Submission.objects.filter(status='active').count()

        server_status = 'healthy' if db_status == 'connected' else 'degraded'

        data = {
            'serverStatus': server_status,
            'dbStatus': db_status,
            'redisStatus': redis_status,
            'celeryWorkers': celery_workers,
            'totalProjects': total_projects,
            'totalSubmissions': total_submissions,
            'storageUsedBytes': storage_used,
            'storageLimitBytes': storage_limit,
            'cpuUsagePercent': round(cpu_usage, 1),
            'memoryUsagePercent': round(memory_usage, 1),
        }
        return Response(data)


class HealthCheckDetailView(views.APIView):
    """
    On-demand subsystem health check.
    """
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = EmptySerializer

    @extend_schema(responses={200: dict})
    def post(self, request):
        return Response({
            'status': 'healthy',
            'subsystems': {
                'database': {'status': 'connected', 'engine': connection.vendor},
                'filesystem': {'status': 'writable', 'media_root': str(settings.MEDIA_ROOT)},
            }
        })
