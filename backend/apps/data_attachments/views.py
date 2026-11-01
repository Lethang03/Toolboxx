import csv
import hashlib
import io
from datetime import datetime, timezone
from django.core.files.base import ContentFile
from django.http import FileResponse, HttpResponse
from django.shortcuts import get_object_or_404
from rest_framework import parsers, permissions, serializers, status, views
from rest_framework.response import Response
from drf_spectacular.utils import extend_schema
from apps.projects.models import Project
from apps.projects.permissions import require_project_access
from apps.submissions.models import Submission
from .models import DataAttachment, StaticMediaAttachment
from .serializers import DataAttachmentSerializer, StaticMediaAttachmentSerializer


class DataAttachmentOperationSerializer(serializers.Serializer):
    pass


def generate_cross_project_csv(source_project: Project, selected_fields: list[str], key_field: str):
    """
    Export active submissions from source_project into a canonical UTF-8 CSV file.
    """
    submissions = Submission.objects.filter(project=source_project, status='active').order_by('submitted_at')
    
    if not selected_fields:
        # Auto-detect field names from first 20 submissions
        keys = set()
        for sub in submissions[:20]:
            keys.update(sub.answers.keys())
        fields = [key_field] + [k for k in sorted(keys) if k != key_field]
    else:
        fields = selected_fields if key_field in selected_fields else [key_field] + selected_fields

    out = io.StringIO()
    writer = csv.writer(out)
    writer.writerow(fields)

    count = 0
    for sub in submissions:
        row = []
        for f in fields:
            if f in ('_id', 'id', 'uuid'):
                row.append(str(sub.submission_uuid))
            else:
                val = sub.answers.get(f, '')
                row.append(str(val) if val is not None else '')
        writer.writerow(row)
        count += 1

    content = out.getvalue().encode('utf-8')
    checksum = hashlib.sha256(content).hexdigest()
    return content, count, checksum


class ProjectAttachmentListCreateView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = DataAttachmentSerializer

    @extend_schema(operation_id='project_attachments_list')
    def get(self, request, project_id):
        project = get_object_or_404(Project, pk=project_id, is_trashed=False)
        require_project_access(request.user, project, 'read')
        attachments = DataAttachment.objects.filter(project=project)
        serializer = DataAttachmentSerializer(attachments, many=True, context={'request': request})
        return Response(serializer.data)

    @extend_schema(operation_id='project_attachments_create_cross_project')
    def post(self, request, project_id):
        project = get_object_or_404(Project, pk=project_id, is_trashed=False)
        require_project_access(request.user, project, 'edit')

        data = request.data
        source_type = data.get('sourceType', 'cross_project')
        name = data.get('name', 'dataset.csv')
        if not name.endswith('.csv'):
            name += '.csv'

        if source_type == 'cross_project':
            source_proj_id = data.get('sourceProjectId')
            if not source_proj_id:
                return Response({'error': 'sourceProjectId is required for cross-project attachment.'},
                                status=status.HTTP_400_BAD_REQUEST)

            source_proj = get_object_or_404(Project, pk=source_proj_id, is_trashed=False)
            require_project_access(request.user, source_proj, 'read')

            key_field = data.get('keyField', 'id')
            selected_fields = data.get('selectedFields', [])
            auto_sync = bool(data.get('autoSync', True))

            csv_bytes, count, checksum = generate_cross_project_csv(source_proj, selected_fields, key_field)

            att = DataAttachment.objects.create(
                project=project,
                name=name,
                source_type='cross_project',
                source_project=source_proj,
                export_format=data.get('exportFormat', 'csv'),
                selected_fields=selected_fields,
                key_field=key_field,
                auto_sync=auto_sync,
                record_count=count,
                checksum=checksum,
                sync_status='synced',
                last_synced_at=datetime.now(timezone.utc),
                created_by=request.user,
            )
            att.file.save(name, ContentFile(csv_bytes), save=True)
            return Response(DataAttachmentSerializer(att, context={'request': request}).data, status=status.HTTP_201_CREATED)

        return Response({'error': 'For CSV upload, use the upload-csv endpoint.'}, status=status.HTTP_400_BAD_REQUEST)


class UploadCsvAttachmentView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [parsers.MultiPartParser]
    serializer_class = DataAttachmentSerializer

    @extend_schema(operation_id='project_attachment_upload_csv')
    def post(self, request, project_id):
        project = get_object_or_404(Project, pk=project_id, is_trashed=False)
        require_project_access(request.user, project, 'edit')

        upload = request.FILES.get('file')
        if not upload:
            return Response({'error': 'CSV file is required.'}, status=status.HTTP_400_BAD_REQUEST)

        content = upload.read()
        try:
            # Decode UTF-8 (supporting BOM)
            text = content.decode('utf-8-sig')
        except UnicodeDecodeError:
            return Response({'error': 'Tệp CSV không đúng định dạng UTF-8.'}, status=status.HTTP_400_BAD_REQUEST)

        reader = csv.reader(io.StringIO(text))
        try:
            headers = next(reader)
        except StopIteration:
            return Response({'error': 'Tệp CSV rỗng.'}, status=status.HTTP_400_BAD_REQUEST)

        clean_headers = [h.strip() for h in headers if h.strip()]
        if not clean_headers:
            return Response({'error': 'Không tìm thấy tiêu đề cột hợp lệ trong tệp CSV.'},
                            status=status.HTTP_400_BAD_REQUEST)

        rows = list(reader)
        record_count = len(rows)
        checksum = hashlib.sha256(content).hexdigest()
        key_field = request.data.get('keyField') or clean_headers[0]

        att_name = request.data.get('name') or upload.name
        if not att_name.endswith('.csv'):
            att_name += '.csv'

        att = DataAttachment.objects.create(
            project=project,
            name=att_name,
            source_type='csv_upload',
            export_format='csv',
            selected_fields=clean_headers,
            key_field=key_field,
            record_count=record_count,
            checksum=checksum,
            sync_status='synced',
            last_synced_at=datetime.now(timezone.utc),
            created_by=request.user,
        )
        upload.seek(0)
        att.file.save(att_name, upload, save=True)
        return Response(DataAttachmentSerializer(att, context={'request': request}).data, status=status.HTTP_201_CREATED)


class AttachmentDetailDeleteView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = DataAttachmentSerializer

    @extend_schema(operation_id='project_attachment_detail')
    def get(self, request, project_id, pk):
        att = get_object_or_404(DataAttachment.objects.select_related('project', 'source_project'),
                                pk=pk, project_id=project_id)
        require_project_access(request.user, att.project, 'read')
        return Response(DataAttachmentSerializer(att, context={'request': request}).data)

    @extend_schema(operation_id='project_attachment_delete')
    def delete(self, request, project_id, pk):
        att = get_object_or_404(DataAttachment, pk=pk, project_id=project_id)
        require_project_access(request.user, att.project, 'edit')
        if att.file:
            att.file.delete(save=False)
        att.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class AttachmentSyncView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = DataAttachmentSerializer

    @extend_schema(operation_id='project_attachment_sync')
    def post(self, request, project_id, pk):
        """Sync / Refresh dataset snapshot."""
        att = get_object_or_404(DataAttachment.objects.select_related('project', 'source_project'),
                                pk=pk, project_id=project_id)
        require_project_access(request.user, att.project, 'edit')

        if att.source_type == 'cross_project' and att.source_project:
            require_project_access(request.user, att.source_project, 'read')
            csv_bytes, count, checksum = generate_cross_project_csv(
                att.source_project, att.selected_fields, att.key_field
            )
            att.record_count = count
            att.checksum = checksum
            att.sync_status = 'synced'
            att.last_synced_at = datetime.now(timezone.utc)
            att.sync_error = ''
            if att.file:
                att.file.delete(save=False)
            att.file.save(att.name, ContentFile(csv_bytes), save=False)
            att.save()
            return Response(DataAttachmentSerializer(att, context={'request': request}).data)

        # For static CSV, update timestamp
        att.last_synced_at = datetime.now(timezone.utc)
        att.sync_status = 'synced'
        att.save(update_fields=['last_synced_at', 'sync_status'])
        return Response(DataAttachmentSerializer(att, context={'request': request}).data)


class AttachmentLookupView(views.APIView):
    """
    Simulate pulldata('dataset.csv', 'target_field', 'key_field', 'key_value')
    """
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = DataAttachmentOperationSerializer

    @extend_schema(operation_id='project_attachment_lookup')
    def get(self, request, project_id, pk):
        if project_id == 'all':
            att = get_object_or_404(DataAttachment, pk=pk)
        else:
            att = get_object_or_404(DataAttachment, pk=pk, project_id=project_id)
        require_project_access(request.user, att.project, 'read')

        query_key = request.query_params.get('key', '').strip()
        if not query_key:
            return Response({'error': 'Lookup query key is required.'}, status=status.HTTP_400_BAD_REQUEST)

        if not att.file:
            return Response({'found': False, 'message': 'Dataset file not found.'})

        try:
            with att.file.open('rb') as f:
                raw_bytes = f.read()
                try:
                    text = raw_bytes.decode('utf-8-sig')
                except UnicodeDecodeError:
                    text = raw_bytes.decode('latin-1')

                reader = csv.DictReader(io.StringIO(text))
                key_col = request.query_params.get('key_column') or att.key_field
                found_row = None
                for row in reader:
                    # Case-insensitive key comparison
                    val = row.get(key_col, '')
                    if str(val).strip().lower() == query_key.lower():
                        found_row = row
                        break

            if found_row:
                xpath = f"pulldata('{att.name}', '{att.selected_fields[0] if att.selected_fields else 'name'}', '{att.key_field}', '{query_key}')"
                return Response({'found': True, 'row': found_row, 'rowData': found_row, 'xpathExpression': xpath})
            else:
                return Response({'found': False, 'xpathExpression': f"pulldata('{att.name}', ...)"})
        except Exception as e:
            return Response({'found': False, 'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class AttachmentDownloadView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = DataAttachmentOperationSerializer

    @extend_schema(operation_id='project_attachment_download')
    def get(self, request, project_id, pk):
        att = get_object_or_404(DataAttachment, pk=pk, project_id=project_id)
        require_project_access(request.user, att.project, 'read')
        if not att.file:
            return Response({'error': 'Tệp không tồn tại.'}, status=status.HTTP_404_NOT_FOUND)
        return FileResponse(att.file.open('rb'), content_type='text/csv; charset=utf-8',
                            as_attachment=True, filename=att.name)


class StaticMediaListCreateView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [parsers.MultiPartParser]
    serializer_class = StaticMediaAttachmentSerializer

    @extend_schema(operation_id='project_static_media_list')
    def get(self, request, project_id):
        project = get_object_or_404(Project, pk=project_id, is_trashed=False)
        require_project_access(request.user, project, 'read')
        media = StaticMediaAttachment.objects.filter(project=project)
        return Response(StaticMediaAttachmentSerializer(media, many=True, context={'request': request}).data)

    @extend_schema(operation_id='project_static_media_create')
    def post(self, request, project_id):
        project = get_object_or_404(Project, pk=project_id, is_trashed=False)
        require_project_access(request.user, project, 'edit')

        upload = request.FILES.get('file')
        if not upload:
            return Response({'error': 'File is required.'}, status=status.HTTP_400_BAD_REQUEST)

        file_type = request.data.get('fileType', 'csv')
        sm = StaticMediaAttachment.objects.create(
            project=project,
            file_name=upload.name,
            file=upload,
            file_type=file_type,
            file_size=upload.size,
            uploaded_by=request.user,
        )
        return Response(StaticMediaAttachmentSerializer(sm, context={'request': request}).data,
                        status=status.HTTP_201_CREATED)


class StaticMediaDeleteView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = DataAttachmentOperationSerializer

    @extend_schema(operation_id='project_static_media_delete')
    def delete(self, request, project_id, pk):
        sm = get_object_or_404(StaticMediaAttachment, pk=pk, project_id=project_id)
        require_project_access(request.user, sm.project, 'edit')
        if sm.file:
            sm.file.delete(save=False)
        sm.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
        sm.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
