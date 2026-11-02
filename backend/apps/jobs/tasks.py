import os
import csv
import json
import io
import time
from datetime import datetime
from pathlib import Path
from celery import shared_task
from django.conf import settings
from django.utils import timezone as dj_timezone

from .models import BackgroundJob
from apps.submissions.models import Submission
from apps.audit.models import AuditEvent
from apps.projects.models import FormAsset, FormAssetVersion


SYSTEM_FIELD_LABELS_VI = {
    '_id': 'Mã bản ghi (ID)',
    '_uuid': 'Mã UUID phiếu',
    '_submitted_at': 'Thời gian gửi phiếu',
    '_validation_status': 'Trạng thái phiếu',
    '_latitude': 'Vĩ độ',
    '_longitude': 'Kinh độ',
    '_altitude': 'Độ cao (m)',
    '_accuracy': 'Độ chính xác (m)',
    'deviceid': 'Thiết bị khảo sát',
    'start': 'Thời gian bắt đầu',
    'end': 'Thời gian kết thúc',
    'today': 'Ngày khảo sát',
    'username': 'Tên tài khoản gửi',
    'email': 'Email người gửi',
    'phonenumber': 'Số điện thoại',
    'simserial': 'Số serial SIM',
    'subscriberid': 'Mã thuê bao',
    'audit': 'Nhật ký kiểm toán',
}

VALIDATION_STATUS_LABELS_VI = {
    'submitted': 'Chờ duyệt',
    'approved': 'Đã duyệt',
    'rejected': 'Từ chối',
    'flagged': 'Đánh dấu kiểm tra',
}


def resolve_localized_string(val, lang='vi', default=''):
    """
    Extract localized string prioritizing requested language, then Vietnamese, then English.
    """
    if isinstance(val, dict):
        if lang in val and val[lang]:
            return str(val[lang]).strip()
        if 'vi' in val and val['vi']:
            return str(val['vi']).strip()
        if 'en' in val and val['en']:
            return str(val['en']).strip()
        for k, v in val.items():
            if v:
                return str(v).strip()
        return default
    elif val is not None:
        return str(val).strip()
    return default


@shared_task(bind=True, max_retries=2)
def process_export_job(self, job_id: str):
    """
    Background job to export survey submissions to CSV, XLSX, GeoJSON, or KML.
    Supports Question Labels, Choice Labels, localized system metadata, and raw modes.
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

        export_mode = params.get('exportMode', 'labels')  # 'labels' | 'raw'
        if export_mode == 'raw':
            include_labels = params.get('includeLabels', False)
            include_choices = params.get('includeChoices', False)
            is_human_readable = False
        else:
            include_labels = params.get('includeLabels', True)
            include_choices = params.get('includeChoices', True)
            is_human_readable = True

        include_media = params.get('includeMedia', False)
        language = params.get('language', 'vi')

        # 1. Fetch active submissions for the project
        submissions = list(Submission.objects.filter(
            project=project,
            status='active'
        ).order_by('submitted_at'))

        job.progress = 35
        job.save()

        # 2. Extract schemas and choices across active schema and all versions
        all_questions = {}
        all_choice_lists = {}
        question_order_list = []

        form_asset = getattr(project, 'form_asset', None)
        if form_asset:
            # 2a. Gather past version snapshots first
            for fv in form_asset.versions.order_by('created_at'):
                snap = fv.schema_snapshot or {}
                if isinstance(snap, dict):
                    for q in snap.get('questions', []):
                        if isinstance(q, dict) and q.get('name'):
                            all_questions[q['name']] = q
                    for c_name, c_items in snap.get('choiceLists', {}).items():
                        all_choice_lists[c_name] = c_items

            # 2b. Active schema takes precedence for labels and ordering
            active_schema = form_asset.schema_data or {}
            if isinstance(active_schema, dict):
                for q in active_schema.get('questions', []):
                    if isinstance(q, dict) and q.get('name'):
                        q_name = q['name']
                        all_questions[q_name] = q
                        if q_name not in question_order_list:
                            question_order_list.append(q_name)
                for c_name, c_items in active_schema.get('choiceLists', {}).items():
                    all_choice_lists[c_name] = c_items

        # Helper to get choices mapping for a question
        def get_choice_label_map(field_name):
            q = all_questions.get(field_name)
            if not q and '/' in field_name:
                q = all_questions.get(field_name.split('/')[-1])
            if not q:
                return {}

            c_items = []
            if q.get('choices') and isinstance(q['choices'], list):
                c_items = q['choices']
            elif q.get('choiceListName') and q['choiceListName'] in all_choice_lists:
                c_items = all_choice_lists[q['choiceListName']]

            if not c_items:
                return {}

            c_map = {}
            for c in c_items:
                if isinstance(c, dict):
                    c_name = str(c.get('name', ''))
                    c_label = resolve_localized_string(c.get('label'), lang=language, default=c_name)
                    c_map[c_name] = c_label
            return c_map

        # Helper to translate cell values
        def format_val(field_name, raw_val):
            if raw_val is None or raw_val == '':
                return ''

            # Status translation in human-readable mode
            if field_name == '_validation_status' and is_human_readable:
                return VALIDATION_STATUS_LABELS_VI.get(str(raw_val).lower(), str(raw_val))

            # Choice translation if enabled
            if include_choices:
                c_map = get_choice_label_map(field_name)
                if c_map:
                    if isinstance(raw_val, list):
                        return ', '.join([c_map.get(str(item), str(item)) for item in raw_val])

                    s_val = str(raw_val).strip()
                    if s_val in c_map:
                        return c_map[s_val]

                    # Multiple select string variants (space or comma separated)
                    if ' ' in s_val:
                        parts = s_val.split()
                        if all(p in c_map for p in parts):
                            return ', '.join([c_map.get(p, p) for p in parts])
                    if ',' in s_val:
                        parts = [p.strip() for p in s_val.split(',')]
                        if any(p in c_map for p in parts):
                            return ', '.join([c_map.get(p, p) for p in parts])

            if isinstance(raw_val, (dict, list)):
                return json.dumps(raw_val, ensure_ascii=False)

            return raw_val

        # 3. Discover all fields in survey answers + metadata
        field_set = set()
        for sub in submissions:
            if isinstance(sub.answers, dict):
                field_set.update(sub.answers.keys())
            if isinstance(sub.metadata, dict):
                field_set.update(sub.metadata.keys())

        # Construct raw column keys:
        # First: standard system fields
        system_fields = ['_id', '_uuid', '_submitted_at', '_validation_status', '_latitude', '_longitude']

        # Second: survey questions in their defined schema order
        ordered_survey_fields = [f for f in question_order_list if f in field_set]

        # Third: remaining fields found in submissions (sorted)
        remaining_fields = sorted([
            f for f in field_set
            if f not in ordered_survey_fields and f not in system_fields
        ])

        raw_keys = system_fields + ordered_survey_fields + remaining_fields

        # 4. Compute display headers with duplicate disambiguation
        display_headers = []
        seen_header_counts = {}

        for k in raw_keys:
            if not include_labels:
                display_label = k
            else:
                if k in SYSTEM_FIELD_LABELS_VI and is_human_readable:
                    base_label = SYSTEM_FIELD_LABELS_VI[k]
                elif k in all_questions:
                    base_label = resolve_localized_string(
                        all_questions[k].get('label'),
                        lang=language,
                        default=k
                    )
                else:
                    short_k = k.split('/')[-1] if '/' in k else k
                    if short_k in all_questions:
                        base_label = resolve_localized_string(
                            all_questions[short_k].get('label'),
                            lang=language,
                            default=k
                        )
                    elif short_k in SYSTEM_FIELD_LABELS_VI and is_human_readable:
                        base_label = SYSTEM_FIELD_LABELS_VI[short_k]
                    else:
                        base_label = k

                # Disambiguate duplicate labels (e.g. multiple questions with same label)
                if base_label in seen_header_counts:
                    seen_header_counts[base_label] += 1
                    display_label = f"{base_label} ({k})"
                else:
                    seen_header_counts[base_label] = 1
                    display_label = base_label

            display_headers.append(display_label)

        job.progress = 55
        job.save()

        # 5. Extract rows & spatial geometries
        rows = []
        features = []
        kml_placemarks = []

        for sub in submissions:
            # Submitted at formatting
            if is_human_readable and sub.submitted_at:
                try:
                    import zoneinfo
                    tz = zoneinfo.ZoneInfo('Asia/Ho_Chi_Minh')
                    sub_at_val = sub.submitted_at.astimezone(tz).strftime('%d/%m/%Y %H:%M:%S')
                except Exception:
                    sub_at_val = sub.submitted_at.strftime('%d/%m/%Y %H:%M:%S')
            else:
                sub_at_val = sub.submitted_at.isoformat() if sub.submitted_at else ''

            row_dict = {
                '_id': sub.id,
                '_uuid': str(sub.submission_uuid),
                '_submitted_at': sub_at_val,
                '_validation_status': format_val('_validation_status', sub.validation_status),
                '_latitude': sub.location.get('latitude') if sub.location else '',
                '_longitude': sub.location.get('longitude') if sub.location else '',
            }

            if isinstance(sub.metadata, dict):
                for k, v in sub.metadata.items():
                    row_dict[k] = format_val(k, v)
            if isinstance(sub.answers, dict):
                for k, v in sub.answers.items():
                    row_dict[k] = format_val(k, v)

            row_data = [row_dict.get(k, '') for k in raw_keys]
            rows.append(row_data)

            # For GeoJSON / KML
            if sub.location and sub.location.get('latitude') and sub.location.get('longitude'):
                lat = float(sub.location['latitude'])
                lon = float(sub.location['longitude'])
                prop_dict = {display_headers[i]: row_data[i] for i in range(len(raw_keys))}
                features.append({
                    'type': 'Feature',
                    'geometry': {'type': 'Point', 'coordinates': [lon, lat]},
                    'properties': prop_dict
                })
                kml_placemarks.append(
                    f"    <Placemark>\n"
                    f"      <name>{sub.submission_uuid}</name>\n"
                    f"      <description>Status: {row_dict.get('_validation_status', sub.validation_status)}</description>\n"
                    f"      <Point><coordinates>{lon},{lat},0</coordinates></Point>\n"
                    f"    </Placemark>"
                )

        job.progress = 75
        job.save()

        # 6. Create target directory
        exports_dir = Path(settings.MEDIA_ROOT) / 'exports'
        exports_dir.mkdir(parents=True, exist_ok=True)

        stamp = dj_timezone.now().strftime('%Y%m%d_%H%M%S')
        project_slug = getattr(project, 'slug', 'project') or f"proj_{project.id}"
        mode_suffix = "tieng_viet" if is_human_readable else "du_lieu_goc"
        file_name = f"{project_slug}_{mode_suffix}_{stamp}.{format_type}"
        file_path = exports_dir / file_name

        # 7. Generate file based on format
        if format_type == 'csv':
            # UTF-8 with BOM for 100% Microsoft Excel compatibility on Windows
            with open(file_path, 'w', encoding='utf-8-sig', newline='') as f:
                writer = csv.writer(f)
                writer.writerow(display_headers)
                writer.writerows(rows)

        elif format_type == 'xlsx':
            import openpyxl
            from openpyxl.styles import Font, PatternFill, Alignment, Border, Side

            wb = openpyxl.Workbook()
            ws = wb.active
            ws.title = "Dữ liệu khảo sát" if is_human_readable else "Survey Submissions"

            # Header row styling (Munashi Theme: Teal header with bold white text)
            ws.append(display_headers)
            header_fill = PatternFill(start_color="0D9488", end_color="0D9488", fill_type="solid")
            header_font = Font(name="Calibri", size=11, color="FFFFFF", bold=True)
            thin_border = Border(
                left=Side(style='thin', color='E2E8F0'),
                right=Side(style='thin', color='E2E8F0'),
                top=Side(style='thin', color='0F766E'),
                bottom=Side(style='medium', color='0F766E')
            )

            for col_idx in range(1, len(display_headers) + 1):
                cell = ws.cell(row=1, column=col_idx)
                cell.fill = header_fill
                cell.font = header_font
                cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
                cell.border = thin_border

            # Data rows
            cell_font = Font(name="Calibri", size=10)
            cell_border = Border(
                left=Side(style='thin', color='E2E8F0'),
                right=Side(style='thin', color='E2E8F0'),
                top=Side(style='thin', color='E2E8F0'),
                bottom=Side(style='thin', color='E2E8F0')
            )

            for r_idx, row in enumerate(rows, start=2):
                ws.append([str(v) if v is not None else '' for v in row])
                # Alternate subtle row background
                row_fill = PatternFill(start_color="F8FAFC", end_color="F8FAFC", fill_type="solid") if r_idx % 2 == 0 else None
                for c_idx in range(1, len(raw_keys) + 1):
                    cell = ws.cell(row=r_idx, column=c_idx)
                    cell.font = cell_font
                    cell.border = cell_border
                    if row_fill:
                        cell.fill = row_fill
                    # Center align status and coordinates
                    if col_idx in (1, 2, 4, 5, 6):
                        cell.alignment = Alignment(vertical="center")

            # Freeze top header row so it stays pinned on scroll
            ws.freeze_panes = 'A2'

            # Auto-adjust column width based on content and header
            for col in ws.columns:
                max_len = 0
                for cell in col:
                    val_str = str(cell.value or '')
                    if '\n' in val_str:
                        val_str = max(val_str.split('\n'), key=len)
                    max_len = max(max_len, len(val_str))
                col_letter = openpyxl.utils.get_column_letter(col[0].column)
                ws.column_dimensions[col_letter].width = min(max(max_len + 3, 12), 48)

            # Auto-filter on header
            if ws.max_row > 1 and ws.max_column > 0:
                ws.auto_filter.ref = ws.dimensions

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
            'columnsCount': len(display_headers),
            'format': format_type,
            'exportMode': export_mode,
            'includeLabels': include_labels,
            'includeChoices': include_choices,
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
                'exportMode': export_mode,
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
