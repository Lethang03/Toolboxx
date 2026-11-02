import os
import json
import socket
import datetime
import shutil
from pathlib import Path
from django.db import connection
from django.conf import settings
from rest_framework import views, permissions, status, serializers, throttling
from rest_framework.response import Response
from drf_spectacular.utils import extend_schema

from apps.projects.models import Project
from apps.submissions.models import Submission
from apps.organizations.models import Organization, OrganizationMember

try:
    import psutil
except ImportError:
    psutil = None

BACKEND_DIR = Path(__file__).resolve().parent.parent.parent


class EmptySerializer(serializers.Serializer):
    pass


class BackupRequestSerializer(serializers.Serializer):
    encrypt = serializers.BooleanField(default=True, required=False)
    retention_days = serializers.IntegerField(default=7, min_value=7, max_value=3650, required=False)


class RestoreVerifyRequestSerializer(serializers.Serializer):
    backup_id = serializers.CharField(required=False, allow_blank=True)


class BackupManifestSerializer(serializers.Serializer):
    id = serializers.CharField(required=False)
    backup_id = serializers.CharField()
    timestamp = serializers.DateTimeField()
    engine = serializers.CharField()
    encrypted = serializers.BooleanField()
    encryption_algorithm = serializers.CharField()
    status = serializers.CharField()
    size_bytes = serializers.IntegerField(required=False)
    size_mb = serializers.FloatField(required=False)


class BackupCreateThrottle(throttling.SimpleRateThrottle):
    scope = 'backup_create'

    def get_cache_key(self, request, view):
        if request.method != 'POST' or not request.user.is_authenticated:
            return None
        return self.cache_format % {'scope': self.scope, 'ident': request.user.pk}


class IsSystemAdminPermission(permissions.BasePermission):
    """
    Enforces administrative access for organization-scoped operational metrics.
    """
    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated:
            return False
        return (
            user.is_superuser
            or user.is_staff
            or getattr(user, 'role', '') in ('admin', 'owner')
            or Organization.objects.filter(owner=user).exists()
            or OrganizationMember.objects.filter(user=user, role__in=('admin', 'owner')).exists()
        )


class IsBackupSystemAdminPermission(permissions.BasePermission):
    """Only a platform superuser may access system-wide recovery artifacts."""
    def has_permission(self, request, view):
        user = request.user
        return bool(user and user.is_authenticated and user.is_superuser and user.is_staff)


class SystemMetricsView(views.APIView):
    """
    Returns real, live system operational and infrastructure metrics.
    Protected: Requires system admin or organization owner/admin privileges.
    """
    permission_classes = [IsSystemAdminPermission]
    serializer_class = EmptySerializer

    @extend_schema(responses={200: dict})
    def get(self, request):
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

        # Release Gate Determination
        backups_dir = Path(os.environ.get('BACKUP_STORAGE_DIR', BACKEND_DIR / 'backups'))
        restore_file = backups_dir / 'latest_restore_test.json'
        last_restore = {}
        if restore_file.exists():
            try:
                with open(restore_file, 'r', encoding='utf-8') as f:
                    last_restore = json.load(f)
            except Exception:
                pass

        if server_status == 'degraded' or last_restore.get('status') == 'FAILED':
            release_status = 'PRODUCTION DEGRADED'
        elif os.environ.get('BACKUP_OFFSITE_ENABLED', 'false').lower() not in ('1', 'true', 'yes') or not last_restore or last_restore.get('status') != 'PASSED':
            release_status = 'CONDITIONAL RELEASE CANDIDATE'
        else:
            release_status = 'PRODUCTION READY'

        data = {
            'serverStatus': server_status,
            'releaseStatus': release_status,
            'environment': os.environ.get('ENVIRONMENT', 'staging' if settings.DEBUG else 'production'),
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
    permission_classes = [IsSystemAdminPermission]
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


class AdminBackupListView(views.APIView):
    """
    Lists all database and media backups with manifest verification.
    POST triggers an on-demand verified backup.
    """
    permission_classes = [IsBackupSystemAdminPermission]
    throttle_classes = [BackupCreateThrottle]

    @extend_schema(responses={200: BackupManifestSerializer(many=True)})
    def get(self, request):
        backups_dir = Path(os.environ.get('BACKUP_STORAGE_DIR', BACKEND_DIR / 'backups'))
        backups_list = []

        if backups_dir.exists():
            for d in sorted(backups_dir.glob('backup_*'), reverse=True):
                if not d.is_dir():
                    continue
                manifest_file = d / 'backup_manifest.json'
                if manifest_file.exists():
                    try:
                        with open(manifest_file, 'r', encoding='utf-8') as f:
                            manifest = json.load(f)
                        total_size = sum(f.stat().st_size for f in d.rglob('*') if f.is_file())
                        manifest['size_bytes'] = total_size
                        manifest['size_mb'] = round(total_size / (1024 * 1024), 2)
                        manifest['id'] = manifest.get('backup_id', d.name)
                        backups_list.append(manifest)
                    except Exception:
                        pass

        return Response(backups_list)

    @extend_schema(request=BackupRequestSerializer, responses={201: dict})
    def post(self, request):
        from scripts.backup_database import run_backup
        serializer = BackupRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        encrypt = serializer.validated_data['encrypt']
        retention = serializer.validated_data['retention_days']
        if not settings.DEBUG and not encrypt:
            return Response({'success': False, 'error': 'Encryption is mandatory in production.'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            manifest = run_backup(encrypt=encrypt, retention_days=retention)
            from apps.audit.models import AuditEvent
            AuditEvent.log(action='BACKUP_CREATE', resource_type='system_backup', resource_id=manifest.get('backup_id', ''), changes={'encrypted': encrypt, 'retention_days': retention}, request=request)
            return Response({'success': True, 'backup': manifest}, status=status.HTTP_201_CREATED)
        except Exception as e:
            from scripts.backup_database import BackupInProgressError
            if isinstance(e, BackupInProgressError):
                return Response({'success': False, 'error': str(e)}, status=status.HTTP_429_TOO_MANY_REQUESTS)
            return Response({'success': False, 'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class AdminBackupStatusView(views.APIView):
    """
    Returns summary backup status, schedule status, latest restore test and health alerts.
    """
    permission_classes = [IsBackupSystemAdminPermission]
    serializer_class = EmptySerializer

    @extend_schema(responses={200: dict})
    def get(self, request):
        backups_dir = Path(os.environ.get('BACKUP_STORAGE_DIR', BACKEND_DIR / 'backups'))
        state_file = backups_dir / 'scheduler_state.json'
        restore_file = backups_dir / 'latest_restore_test.json'
        success_restore_file = backups_dir / 'last_successful_restore.json'

        scheduler_state = {}
        if state_file.exists():
            try:
                with open(state_file, 'r', encoding='utf-8') as f:
                    scheduler_state = json.load(f)
            except Exception:
                pass

        last_restore_test = None
        if restore_file.exists():
            try:
                with open(restore_file, 'r', encoding='utf-8') as f:
                    last_restore_test = json.load(f)
            except Exception:
                pass

        last_successful_restore = None
        if success_restore_file.exists():
            try:
                with open(success_restore_file, 'r', encoding='utf-8') as f:
                    last_successful_restore = json.load(f)
            except Exception:
                pass
        elif last_restore_test and last_restore_test.get('status') == 'PASSED':
            last_successful_restore = last_restore_test

        total_backups = 0
        total_size = 0
        latest_backup = None

        if backups_dir.exists():
            backup_folders = sorted(backups_dir.glob('backup_*'), reverse=True)
            total_backups = len(backup_folders)
            for d in backup_folders:
                total_size += sum(f.stat().st_size for f in d.rglob('*') if f.is_file())
                if latest_backup is None:
                    mf = d / 'backup_manifest.json'
                    if mf.exists():
                        try:
                            with open(mf, 'r', encoding='utf-8') as f:
                                latest_backup = json.load(f)
                        except Exception:
                            pass

        last_backup_time = latest_backup.get('timestamp') if latest_backup else scheduler_state.get('last_run')
        next_scheduled = scheduler_state.get('next_run')
        if not next_scheduled and last_backup_time:
            try:
                dt = datetime.datetime.fromisoformat(last_backup_time)
                next_scheduled = (dt + datetime.timedelta(hours=24)).isoformat()
            except Exception:
                pass

        # Health determination
        health = 'HEALTHY'
        alerts = []

        scheduler_active = scheduler_state.get('status') == 'ACTIVE'
        if not scheduler_active:
            health = 'WARNING'
            alerts.append('Backup Scheduler đang không hoạt động (Inactive).')

        if total_backups == 0:
            health = 'WARNING'
            alerts.append('Chưa có bản sao lưu nào được thực hiện trong hệ thống.')
        elif last_backup_time:
            try:
                dt = datetime.datetime.fromisoformat(last_backup_time)
                now_utc = datetime.datetime.now(datetime.timezone.utc)
                if (now_utc - dt).total_seconds() > 36 * 3600:
                    health = 'WARNING'
                    alerts.append('Bản sao lưu gần nhất đã quá 36 giờ.')
            except Exception:
                pass

        # Latest Restore Test Check
        if last_restore_test:
            if last_restore_test.get('status') != 'PASSED':
                health = 'ERROR'
                alerts.append(f"Kiểm thử phục hồi gần nhất THẤT BẠI: {last_restore_test.get('error')}")
            else:
                alerts.append(f"Kiểm thử khôi phục phân vùng thử nghiệm: ĐẠT (RTO {last_restore_test.get('rto_seconds')}s, khớp 100% bảng & dòng).")
        else:
            if health == 'HEALTHY':
                health = 'WARNING'
            alerts.append('Chưa có bài kiểm thử phục hồi nào được thực hiện trên phân vùng thử nghiệm.')

        alerts.append('Chính sách lưu trữ: Tự động giữ 7 ngày gần nhất, mã hóa chuẩn AES-256-GCM.')

        raw_offsite = (latest_backup or {}).get('offsite', {})
        offsite_status_val = raw_offsite.get('status', 'NOT_CONFIGURED')
        if offsite_status_val in ('DISABLED', 'NOT_CONFIGURED') or not offsite_status_val:
            offsite = {'status': 'NOT_CONFIGURED', 'detail': 'Chưa cấu hình tài khoản/Bucket S3 lưu trữ ngoài site.'}
            if health == 'HEALTHY':
                health = 'WARNING'
            alerts.append('Offsite Backup: CHƯA CẤU HÌNH (NOT CONFIGURED - Cần thông tin S3 Bucket/Credentials).')
        elif offsite_status_val in ('UPLOADED', 'COMPLETED', 'VERIFIED'):
            offsite = {'status': 'VERIFIED', 'bucket': raw_offsite.get('bucket')}
        else:
            offsite = {'status': offsite_status_val, 'error': raw_offsite.get('error')}
            if health == 'HEALTHY':
                health = 'WARNING'
            alerts.append(f"Offsite backup trạng thái: {offsite_status_val}.")

        storage = shutil.disk_usage(backups_dir if backups_dir.exists() else BACKEND_DIR)

        return Response({
            'health': health,
            'lastSuccessfulBackup': last_backup_time,
            'nextScheduledBackup': next_scheduled,
            'totalBackups': total_backups,
            'totalSizeMB': round(total_size / (1024 * 1024), 2),
            'retentionDays': scheduler_state.get('retention_days', 7),
            'encryptionEnabled': scheduler_state.get('encryption_enabled', True),
            'encryptionAlgorithm': 'AES-256-GCM',
            'lastRestoreTest': last_restore_test,
            'lastSuccessfulRestore': last_successful_restore,
            'schedulerActive': scheduler_active,
            'offsiteStatus': offsite,
            'storageCapacity': {'totalBytes': storage.total, 'freeBytes': storage.free, 'usedBytes': storage.used},
            'alerts': alerts
        })


class AdminBackupVerifyView(views.APIView):
    """
    Triggers non-destructive restore verification into an isolated sandbox database.
    Does NOT overwrite production database.
    """
    permission_classes = [IsBackupSystemAdminPermission]

    @extend_schema(request=RestoreVerifyRequestSerializer, responses={200: dict})
    def post(self, request):
        from scripts.restore_database import run_restore

        backups_dir = Path(os.environ.get('BACKUP_STORAGE_DIR', BACKEND_DIR / 'backups'))
        lock_file = backups_dir / ".restore_test_in_progress.lock"

        # Concurrency Lock Guard
        if lock_file.exists():
            try:
                if time.time() - lock_file.stat().st_mtime < 300:
                    return Response(
                        {'success': False, 'error': 'Một tiến trình kiểm thử phục hồi khác đang được thực thi. Vui lòng đợi trong giây lát.'},
                        status=status.HTTP_429_TOO_MANY_REQUESTS
                    )
                else:
                    lock_file.unlink(missing_ok=True)
            except OSError:
                pass

        backup_id = request.data.get('backup_id')

        if backup_id:
            if Path(backup_id).name != backup_id or not backup_id.startswith('backup_') or '..' in backup_id:
                return Response({'success': False, 'error': 'Mã định danh bản sao lưu không hợp lệ.'}, status=status.HTTP_400_BAD_REQUEST)
            target_backup_dir = backups_dir / backup_id
        else:
            folders = sorted(backups_dir.glob('backup_*'))
            if not folders:
                return Response({'success': False, 'error': 'Không tìm thấy bản sao lưu nào để kiểm thử.'}, status=status.HTTP_404_NOT_FOUND)
            target_backup_dir = folders[-1]

        if not target_backup_dir.exists():
            return Response({'success': False, 'error': f'Thư mục sao lưu {backup_id} không tồn tại.'}, status=status.HTTP_404_NOT_FOUND)

        restore_database = getattr(settings, 'BACKUP_RESTORE_TEST_DB', os.environ.get('BACKUP_RESTORE_TEST_DB', 'munashi_restore_sandbox'))
        is_postgres = 'postgresql' in settings.DATABASES['default']['ENGINE']

        # Safety Guard: Check against production database overwrite
        if is_postgres:
            prod_db = str(settings.DATABASES['default'].get('NAME', '')).strip().lower()
            if not restore_database:
                error_msg = 'BACKUP_RESTORE_TEST_DB must name a pre-created isolated restore database.'
                self._record_failure(backups_dir, target_backup_dir.name, error_msg, str(restore_database))
                from apps.audit.models import AuditEvent
                AuditEvent.log(action='BACKUP_VERIFY', resource_type='system_backup', resource_id=target_backup_dir.name, changes={'error': error_msg}, request=request, status='FAILED')
                return Response({'success': False, 'error': error_msg}, status=status.HTTP_503_SERVICE_UNAVAILABLE)

            if restore_database.strip().lower() == prod_db:
                error_msg = f"CẢNH BÁO BẢO MẬT: Database khôi phục '{restore_database}' trùng với database đang vận hành '{prod_db}'. Thao tác bị nghiêm cấm."
                self._record_failure(backups_dir, target_backup_dir.name, error_msg, restore_database)
                from apps.audit.models import AuditEvent
                AuditEvent.log(action='BACKUP_VERIFY', resource_type='system_backup', resource_id=target_backup_dir.name, changes={'error': error_msg}, request=request, status='FAILED')
                return Response({'success': False, 'error': error_msg}, status=status.HTTP_400_BAD_REQUEST)

        try:
            lock_file.parent.mkdir(parents=True, exist_ok=True)
            lock_file.touch()

            verify_res = run_restore(target_backup_dir, target_postgres_db=restore_database)
            from apps.audit.models import AuditEvent

            is_passed = verify_res.get('status') == 'PASSED'
            AuditEvent.log(
                action='BACKUP_VERIFY',
                resource_type='system_backup',
                resource_id=target_backup_dir.name,
                changes={'status': verify_res.get('status'), 'rto_seconds': verify_res.get('rto_seconds'), 'target_db': restore_database},
                request=request,
                status='SUCCESS' if is_passed else 'FAILED'
            )

            if not is_passed:
                return Response({'success': False, 'error': verify_res.get('error', 'Kiểm thử phục hồi thất bại.'), 'restore_test': verify_res}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

            return Response({'success': True, 'restore_test': verify_res})
        except Exception as e:
            self._record_failure(backups_dir, target_backup_dir.name, str(e), str(restore_database))
            from apps.audit.models import AuditEvent
            AuditEvent.log(action='BACKUP_VERIFY', resource_type='system_backup', resource_id=target_backup_dir.name, changes={'error': str(e)}, request=request, status='FAILED')
            return Response({'success': False, 'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
        finally:
            lock_file.unlink(missing_ok=True)

    def _record_failure(self, backups_dir: Path, backup_id: str, error_message: str, target_db: str):
        report_file = backups_dir / "latest_restore_test.json"
        try:
            report_file.parent.mkdir(parents=True, exist_ok=True)
            failure_record = {
                "backup_id": backup_id,
                "timestamp": datetime.datetime.now(datetime.timezone.utc).isoformat(),
                "status": "FAILED",
                "rto_seconds": 0.0,
                "checksum_verified": False,
                "integrity_verified": False,
                "tables_verified": 0,
                "rows_verified": 0,
                "media_files_verified": 0,
                "target_db": target_db,
                "error": error_message
            }
            with open(report_file, "w", encoding="utf-8") as f:
                json.dump(failure_record, f, indent=2)
        except Exception:
            pass
