import os
import csv
import json
import io
import time
from datetime import datetime, timezone
from pathlib import Path
from celery import shared_task
from django.conf import settings
from django.utils import timezone as dj_timezone

from .models import BackgroundJob
from apps.submissions.models import Submission
from apps.audit.models import AuditEvent


@shared_task(bind=True, max_retries=2)
def process_export_job(self, job_id: str):
    """
    Background job to export survey submissions to CSV, XLSX, GeoJSON, or KML.
    """
    try:
        job = BackgroundJob.objects.select_related('project', 'created_by').get(pk=job_id)
    except BackgroundJob.DoesNotExist:
        return f"Job {job_id} not found."

    job.status = 'processing'
    job.progress = 15
    job.started_at = dj_timezone.now()
    job.save()

    try:
        project = job.project
        format_type = (job.file_format or 'xlsx').lower()
        params = job.params or {}
        include_labels = params.get('includeLabels', True)
        include_media = params.get('includeMedia', False)

        # 1. Fetch active submissions for the project
        submissions = list(Submission.objects.filter(
            project=project,
            status='active'
        ).order_by('submitted_at'))

        job.progress = 40
        job.save()

        # 2. Extract column headers and rows
        # Discover all keys across submissions (answers + metadata)
        field_set = set()
        for sub in submissions:
            if isinstance(sub.answers, dict):
                field_set.update(sub.answers.keys())
            if isinstance(sub.metadata, dict):
                field_set.update(sub.metadata.keys())

        # Sort fields with standard metadata first
        system_fields = ['_id', '_uuid', '_submitted_at', '_validation_status', '_latitude', '_longitude']
        custom_fields = sorted(list(field_set))
        headers = system_fields + custom_fields

        rows = []
        features = []
        kml_placemarks = []

        for sub in submissions:
            row_dict = {
                '_id': sub.id,
                '_uuid': str(sub.submission_uuid),
                '_submitted_at': sub.submitted_at.isoformat() if sub.submitted_at else '',
                '_validation_status': sub.validation_status,
                '_latitude': sub.location.get('latitude') if sub.location else '',
                '_longitude': sub.location.get('longitude') if sub.location else '',
            }
            if isinstance(sub.metadata, dict):
                for k, v in sub.metadata.items():
                    if isinstance(v, (dict, list)):
                        row_dict[k] = json.dumps(v, ensure_ascii=False)
                    else:
                        row_dict[k] = v
            if isinstance(sub.answers, dict):
                for k, v in sub.answers.items():
                    if isinstance(v, (dict, list)):
                        row_dict[k] = json.dumps(v, ensure_ascii=False)
                    else:
                        row_dict[k] = v

            rows.append([row_dict.get(h, '') for h in headers])

            # For GeoJSON / KML
            if sub.location and sub.location.get('latitude') and sub.location.get('longitude'):
                lat = float(sub.location['latitude'])
                lon = float(sub.location['longitude'])
                features.append({
                    'type': 'Feature',
                    'geometry': {'type': 'Point', 'coordinates': [lon, lat]},
                    'properties': {h: row_dict.get(h, '') for h in headers}
                })
                kml_placemarks.append(
                    f"    <Placemark>\n"
                    f"      <name>{sub.submission_uuid}</name>\n"
                    f"      <description>Status: {sub.validation_status}</description>\n"
                    f"      <Point><coordinates>{lon},{lat},0</coordinates></Point>\n"
                    f"    </Placemark>"
                )

        job.progress = 70
        job.save()

        # 3. Create target directory
        exports_dir = Path(settings.MEDIA_ROOT) / 'exports'
        exports_dir.mkdir(parents=True, exist_ok=True)

        stamp = dj_timezone.now().strftime('%Y%m%d_%H%M%S')
        project_slug = getattr(project, 'slug', 'project') or f"proj_{project.id}"
        file_name = f"{project_slug}_export_{stamp}.{format_type}"
        file_path = exports_dir / file_name

        # 4. Generate file based on format
        if format_type == 'csv':
            with open(file_path, 'w', encoding='utf-8-sig', newline='') as f:
                writer = csv.writer(f)
                writer.writerow(headers)
                writer.writerows(rows)

        elif format_type == 'xlsx':
            import openpyxl
            from openpyxl.styles import Font, PatternFill, Alignment

            wb = openpyxl.Workbook()
            ws = wb.active
            ws.title = "Survey Submissions"

            # Header row styling
            ws.append(headers)
            header_fill = PatternFill(start_color="2563EB", end_color="2563EB", fill_type="solid")
            header_font = Font(color="FFFFFF", bold=True)

            for col_idx in range(1, len(headers) + 1):
                cell = ws.cell(row=1, column=col_idx)
                cell.fill = header_fill
                cell.font = header_font
                cell.alignment = Alignment(horizontal="center")

            # Data rows
            for row in rows:
                ws.append([str(v) if v is not None else '' for v in row])

            # Auto-adjust column width
            for col in ws.columns:
                max_len = max(len(str(cell.value or '')) for cell in col)
                col_letter = openpyxl.utils.get_column_letter(col[0].column)
                ws.column_dimensions[col_letter].width = min(max(max_len + 2, 10), 40)

            wb.save(file_path)

        elif format_type == 'geojson':
            geojson_data = {
                'type': 'FeatureCollection',
                'name': f"{project.title} - Geodata",
                'crs': {'type': 'name', 'properties': {'name': 'urn:ogc:def:crs:OGC:1.3:CRS84'}},
                'features': features
            }
            with open(file_path, 'w', encoding='utf-8') as f:
                json.dump(geojson_data, f, ensure_ascii=False, indent=2)

        elif format_type == 'kml':
            kml_content = (
                '<?xml version="1.0" encoding="UTF-8"?>\n'
                '<kml xmlns="http://www.opengis.net/kml/2.2">\n'
                '  <Document>\n'
                f'    <name>{project.title}</name>\n'
                + '\n'.join(kml_placemarks) + '\n'
                '  </Document>\n'
                '</kml>'
            )
            with open(file_path, 'w', encoding='utf-8') as f:
                f.write(kml_content)

        file_size = os.path.getsize(file_path)
        download_url = f"/api/v1/projects/{project.id}/exports/{job.id}/download/"

        job.status = 'completed'
        job.progress = 100
        job.file_name = file_name
        job.file_path = str(file_path)
        job.file_size_bytes = file_size
        job.download_url = download_url
        job.finished_at = dj_timezone.now()
        job.result_metadata = {
            'recordsCount': len(submissions),
            'columnsCount': len(headers),
            'format': format_type,
        }
        job.save()

        # Audit event
        AuditEvent.log(
            action='EXPORT_DATA',
            resource_type='Project',
            resource_id=project.id,
            resource_name=project.title,
            changes={
                'jobId': job.id,
                'format': format_type,
                'records': len(submissions),
                'fileName': file_name
            },
            user=job.created_by,
            project=project,
            organization=project.organization
        )

        return f"Export job {job.id} completed: {file_name}"

    except Exception as e:
        job.status = 'failed'
        job.error_message = str(e)
        job.finished_at = dj_timezone.now()
        job.save()
        raise e


@shared_task
def deliver_webhook_job(delivery_id: str):
    """
    Background job to execute webhook delivery.
    """
    from apps.webhooks.dispatcher import execute_delivery
    return execute_delivery(delivery_id)


@shared_task
def cleanup_expired_exports_job(days_to_keep: int = 7):
    """
    Periodic job to cleanup export files older than specified days.
    """
    exports_dir = Path(settings.MEDIA_ROOT) / 'exports'
    if not exports_dir.exists():
        return 0

    cutoff_time = time.time() - (days_to_keep * 86400)
    cleaned_count = 0

    for f in exports_dir.glob('*'):
        if f.is_file() and f.stat().st_mtime < cutoff_time:
            try:
                f.unlink()
                cleaned_count += 1
            except OSError:
                pass

    return cleaned_count

