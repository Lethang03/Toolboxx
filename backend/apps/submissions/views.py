import hashlib
import json
import uuid
from django.conf import settings
from django.db import IntegrityError, transaction
from django.db.models import Q
from django.db.models import TextField
from django.db.models.functions import Cast
from django.http import FileResponse
from django.shortcuts import get_object_or_404
from rest_framework import parsers, permissions, serializers, status, views
from rest_framework.pagination import PageNumberPagination
from rest_framework.response import Response
from drf_spectacular.utils import extend_schema
from apps.audit.models import AuditEvent
from apps.projects.models import Project, FormAsset, FormAssetVersion
from apps.projects.permissions import require_project_access, projects_visible_to
from .models import Submission, SubmissionAttachment, SubmissionRevision
from .serializers import AttachmentSerializer, RevisionSerializer, SubmissionSerializer
from .validation import validate_answers, validate_location


class OperationSerializer(serializers.Serializer):
    pass


class SubmissionPagination(PageNumberPagination):
    page_size = 20
    page_size_query_param = 'pageSize'
    max_page_size = 100


def visible_submissions(user):
    if user.is_superuser:
        access = Q()
    else:
        access = (Q(project__owner=user) |
                  Q(project__organization__members__user=user,
                    project__organization__members__role__in=['owner', 'admin']) |
                  Q(project__collaborators__user=user,
                    project__collaborators__role__in=['admin', 'editor', 'viewer']) |
                  Q(submitted_by=user))
    return Submission.objects.filter(access, status='active').distinct().select_related(
        'project', 'form_asset', 'form_version', 'submitted_by'
    ).prefetch_related('attachments')


def editable_submission(user, pk):
    submission = get_object_or_404(Submission.objects.select_related('project'), pk=pk, status='active')
    require_project_access(user, submission.project, 'edit')
    return submission


def payload_hash(project_id, form_id, version_id, answers, location):
    canonical = json.dumps({'project': project_id, 'form': form_id, 'version': version_id,
                            'data': answers, 'location': location}, sort_keys=True,
                           separators=(',', ':'), ensure_ascii=False)
    return hashlib.sha256(canonical.encode()).hexdigest()


class SubmissionListCreateView(views.APIView):
    serializer_class = SubmissionSerializer

    def get_permissions(self):
        if self.request.method in ('POST', 'OPTIONS'):
            return [permissions.AllowAny()]
        return [permissions.IsAuthenticated()]

    @extend_schema(operation_id='submissions_list', responses=SubmissionSerializer(many=True))
    def get(self, request):
        queryset = visible_submissions(request.user)
        project_id = request.query_params.get('projectId')
        if project_id:
            queryset = queryset.filter(project_id=project_id)
        validation_status = request.query_params.get('status')
        if validation_status and validation_status != 'all':
            queryset = queryset.filter(validation_status=validation_status)
        gps = request.query_params.get('gps')
        if gps == 'has_gps':
            queryset = queryset.exclude(location__isnull=True)
        elif gps == 'no_gps':
            queryset = queryset.filter(location__isnull=True)
        search = request.query_params.get('search', '').strip()
        if search:
            escaped = json.dumps(search)[1:-1]
            search_filter = (
                Q(submission_uuid__icontains=search) |
                Q(answers_text__icontains=search)
            )
            if escaped != search:
                search_filter |= Q(answers_text__icontains=escaped)
            queryset = queryset.annotate(answers_text=Cast('answers', TextField())).filter(search_filter)
        ordering = request.query_params.get('ordering', '-submitted_at')
        if ordering.lstrip('-') in {'submitted_at', 'updated_at', 'validation_status'}:
            queryset = queryset.order_by(ordering)
        paginator = SubmissionPagination()
        page = paginator.paginate_queryset(queryset, request)
        return paginator.get_paginated_response(SubmissionSerializer(page, many=True, context={'request': request}).data)

    @transaction.atomic
    @extend_schema(operation_id='submissions_create', request=OperationSerializer,
                   responses={201: SubmissionSerializer, 200: SubmissionSerializer})
    def post(self, request):
        project = get_object_or_404(Project.objects.select_for_update(), pk=request.data.get('projectId'), is_trashed=False)
        user = request.user if request.user.is_authenticated else None
        if user:
            require_project_access(user, project, 'read')
        elif project.status != 'deployed':
            return Response({'error': 'Project is not accepting submissions.'}, status=status.HTTP_403_FORBIDDEN)

        form = get_object_or_404(FormAsset, pk=request.data.get('formId'), project=project)
        if not form.is_deployed or not form.deployed_version:
            return Response({'error': 'The form is not deployed.'}, status=status.HTTP_409_CONFLICT)
        requested_version = request.data.get('formVersion') or form.deployed_version
        version = get_object_or_404(FormAssetVersion, form_asset=form, version_tag=requested_version)
        if version.version_tag != form.deployed_version:
            return Response({'error': 'Only the currently deployed form version accepts submissions.'},
                            status=status.HTTP_409_CONFLICT)
        answers = request.data.get('data', {})
        location = request.data.get('location')
        metadata_payload = request.data.get('metadata') or {}
        if isinstance(metadata_payload, dict):
            metadata_payload = dict(metadata_payload)
        else:
            metadata_payload = {}

        if isinstance(answers, dict):
            answers = dict(answers)
            for meta_key in ('start', 'end', 'today', 'deviceid', 'imei', 'phonenumber', 'username', 'email', 'simserial', 'subscriberid', 'audit'):
                if meta_key in answers and meta_key not in metadata_payload:
                    metadata_payload[meta_key] = answers[meta_key]
            for k, v in metadata_payload.items():
                if k not in answers:
                    answers[k] = v
        else:
            answers = {}

        validate_answers(version.schema_snapshot, answers)
        validate_location(location)
        key = request.headers.get('Idempotency-Key') or request.data.get('idempotencyKey')
        submission_uuid = request.data.get('submissionUuid')
        if not key:
            return Response({'error': 'Idempotency-Key is required.'}, status=status.HTTP_400_BAD_REQUEST)
        if len(key) > 128:
            return Response({'error': 'Idempotency-Key is too long.'}, status=status.HTTP_400_BAD_REQUEST)

        digest = payload_hash(project.id, form.id, version.id, answers, location)
        try:
            parsed_uuid = uuid.UUID(str(submission_uuid)) if submission_uuid else uuid.uuid4()
        except ValueError:
            return Response({'error': 'submissionUuid must be a valid UUID.'}, status=status.HTTP_400_BAD_REQUEST)

        if user:
            existing = Submission.objects.filter(submitted_by=user, idempotency_key=key).first()
        else:
            existing = Submission.objects.filter(submission_uuid=parsed_uuid).first() or \
                       Submission.objects.filter(idempotency_key=key, project=project).first()

        if existing:
            if existing.request_hash != digest:
                return Response({'error': 'Idempotency key was already used with another payload.'},
                                status=status.HTTP_409_CONFLICT)
            return Response(SubmissionSerializer(existing, context={'request': request}).data)

        from apps.billing.quotas import check_quota
        allowed, quota_detail = check_quota(project.organization, 'submissions', delta=1)
        if not allowed:
            return Response(quota_detail, status=status.HTTP_402_PAYMENT_REQUIRED)

        try:
            submission = Submission.objects.create(
                submission_uuid=parsed_uuid, idempotency_key=key, request_hash=digest,
                organization=project.organization, project=project, form_asset=form,
                form_version=version, submitted_by=user, answers=answers,
                location=location, metadata=metadata_payload
            )
        except IntegrityError:
            if user:
                existing = Submission.objects.filter(submitted_by=user, idempotency_key=key).first()
            else:
                existing = Submission.objects.filter(submission_uuid=parsed_uuid).first() or \
                           Submission.objects.filter(idempotency_key=key, project=project).first()
            if existing and existing.request_hash == digest:
                return Response(SubmissionSerializer(existing, context={'request': request}).data)
            raise
        SubmissionRevision.objects.create(
            submission=submission, revision_number=1, answers_snapshot=answers,
            location_snapshot=location, changed_by=request.user, changes={'created': True}
        )
        AuditEvent.log(user=request.user, action='CREATE_SUBMISSION', resource_type='Submission',
                       resource_id=submission.id, request=request, project=project, organization=project.organization)
        # Webhook event dispatch post-commit
        try:
            from apps.webhooks.dispatcher import dispatch_event
            sub_uuid_str = str(submission.submission_uuid)
            transaction.on_commit(lambda: dispatch_event(
                project, 'submission.created', answers, sub_uuid_str
            ))
        except Exception:
            pass
        return Response(SubmissionSerializer(submission, context={'request': request}).data,
                        status=status.HTTP_201_CREATED)


class SubmissionDetailView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = SubmissionSerializer

    def get(self, request, pk):
        submission = get_object_or_404(visible_submissions(request.user), pk=pk)
        return Response(SubmissionSerializer(submission, context={'request': request}).data)

    @transaction.atomic
    def put(self, request, pk):
        submission = editable_submission(request.user, pk)
        submission = Submission.objects.select_for_update().get(pk=submission.pk)
        expected = request.data.get('expectedRevision')
        if expected is None or int(expected) != submission.revision_number:
            return Response({'error': 'Submission revision conflict.'}, status=status.HTTP_409_CONFLICT)
        answers = request.data.get('data', submission.answers)
        location = request.data.get('location', submission.location)
        validate_answers(
            submission.form_version.schema_snapshot, answers,
            submission.attachments.filter(is_deleted=False).values_list('id', flat=True)
        )
        validate_location(location)
        before = submission.answers
        submission.answers = answers
        submission.location = location
        submission.revision_number += 1
        submission.save(update_fields=['answers', 'location', 'revision_number', 'updated_at'])
        SubmissionRevision.objects.create(
            submission=submission, revision_number=submission.revision_number,
            answers_snapshot=answers, location_snapshot=location, changed_by=request.user,
            changes={'before': before, 'after': answers}
        )
        AuditEvent.log(user=request.user, action='EDIT_SUBMISSION', resource_type='Submission',
                       resource_id=submission.id, request=request)
        return Response(SubmissionSerializer(submission, context={'request': request}).data)

    @transaction.atomic
    def delete(self, request, pk):
        submission = editable_submission(request.user, pk)
        submission.status = 'deleted'
        submission.save(update_fields=['status', 'updated_at'])
        AuditEvent.log(user=request.user, action='DELETE_SUBMISSION', resource_type='Submission',
                       resource_id=submission.id, request=request)
        return Response(status=status.HTTP_204_NO_CONTENT)


class SubmissionRevisionListView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = RevisionSerializer

    def get(self, request, pk):
        submission = get_object_or_404(visible_submissions(request.user), pk=pk)
        return Response(RevisionSerializer(submission.revisions.select_related('changed_by'), many=True).data)


class SubmissionDuplicateView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = SubmissionSerializer

    @transaction.atomic
    def post(self, request, pk):
        original = editable_submission(request.user, pk)
        duplicate = Submission.objects.create(
            idempotency_key=f'duplicate:{uuid.uuid4()}', request_hash=original.request_hash,
            organization=original.organization, project=original.project, form_asset=original.form_asset,
            form_version=original.form_version, submitted_by=request.user, answers=original.answers,
            location=original.location, metadata={'duplicatedFrom': original.id}
        )
        SubmissionRevision.objects.create(submission=duplicate, revision_number=1,
                                          answers_snapshot=duplicate.answers,
                                          location_snapshot=duplicate.location, changed_by=request.user,
                                          changes={'duplicatedFrom': original.id})
        return Response(SubmissionSerializer(duplicate, context={'request': request}).data,
                        status=status.HTTP_201_CREATED)


class SubmissionValidationView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = SubmissionSerializer

    def put(self, request, pk):
        submission = editable_submission(request.user, pk)
        value = request.data.get('status')
        if value not in dict(Submission.VALIDATION):
            return Response({'error': 'Invalid validation status.'}, status=status.HTTP_400_BAD_REQUEST)
        submission.validation_status = value
        submission.save(update_fields=['validation_status', 'updated_at'])

        # Audit event
        AuditEvent.log(
            user=request.user, action='VALIDATE_SUBMISSION', resource_type='Submission',
            resource_id=submission.id, changes={'status': value}, request=request,
            project=submission.project, organization=submission.organization
        )

        # Webhook event
        try:
            from apps.webhooks.dispatcher import dispatch_event
            dispatch_event(
                submission.project, 'submission.validated',
                {'submissionId': submission.id, 'status': value, 'answers': submission.answers},
                str(submission.submission_uuid)
            )
        except Exception:
            pass

        return Response(SubmissionSerializer(submission, context={'request': request}).data)


class SubmissionBulkView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = OperationSerializer

    @transaction.atomic
    def post(self, request):
        ids = request.data.get('ids', [])
        action = request.data.get('action')
        rows = list(Submission.objects.select_for_update().filter(pk__in=ids, status='active'))
        for row in rows:
            require_project_access(request.user, row.project, 'edit')
        if len(rows) != len(set(ids)):
            return Response({'error': 'One or more submissions were not found.'}, status=status.HTTP_404_NOT_FOUND)
        if action == 'delete':
            Submission.objects.filter(pk__in=ids).update(status='deleted')
        elif action == 'validate' and request.data.get('status') in dict(Submission.VALIDATION):
            Submission.objects.filter(pk__in=ids).update(validation_status=request.data['status'])
        else:
            return Response({'error': 'Invalid bulk operation.'}, status=status.HTTP_400_BAD_REQUEST)
        return Response({'updated': len(rows)})


def detect_file_type(content, declared):
    signatures = [(b'\xff\xd8\xff', 'image/jpeg', 'image'), (b'\x89PNG\r\n\x1a\n', 'image/png', 'image'),
                  (b'RIFF', 'audio/wav', 'audio'), (b'ID3', 'audio/mpeg', 'audio'),
                  (b'%PDF', 'application/pdf', 'file')]
    for prefix, mime, kind in signatures:
        if content.startswith(prefix):
            return mime, kind
    if declared in {'video/mp4', 'audio/mp4'} and len(content) > 12 and content[4:8] == b'ftyp':
        return declared, 'video' if declared == 'video/mp4' else 'audio'
    return None, None


class AttachmentUploadView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [parsers.MultiPartParser]
    serializer_class = AttachmentSerializer

    def post(self, request, pk):
        submission = editable_submission(request.user, pk)
        question_name = request.data.get('questionName', '')
        media_questions = {
            q.get('name') or q.get('id') for q in submission.form_version.schema_snapshot.get('questions', [])
            if str(q.get('type', '')).lower() in {'image', 'audio', 'video', 'file'}
        }
        if question_name and question_name not in media_questions:
            return Response({'error': 'Attachment question is not part of the published form.'},
                            status=status.HTTP_400_BAD_REQUEST)
        upload = request.FILES.get('file')
        if not upload:
            return Response({'error': 'A file is required.'}, status=status.HTTP_400_BAD_REQUEST)
        if upload.size > settings.SUBMISSION_MAX_FILE_SIZE:
            return Response({'error': 'File exceeds the configured size limit.'}, status=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE)
        content = upload.read()
        upload.seek(0)
        mime, kind = detect_file_type(content[:32], upload.content_type)
        if not mime:
            return Response({'error': 'File content type is not allowed or does not match.'},
                            status=status.HTTP_400_BAD_REQUEST)
        digest = hashlib.sha256(content).hexdigest()
        from apps.billing.quotas import check_quota
        allowed, quota_detail = check_quota(submission.organization, 'storage', delta=upload.size)
        if not allowed:
            return Response(quota_detail, status=status.HTTP_402_PAYMENT_REQUIRED)

        attachment, created = SubmissionAttachment.objects.get_or_create(
            submission=submission, sha256=digest, question_name=question_name,
            defaults={'file': upload, 'original_name': upload.name, 'file_type': kind,
                      'mime_type': mime, 'file_size': upload.size, 'uploaded_by': request.user}
        )
        code = status.HTTP_201_CREATED if created else status.HTTP_200_OK
        return Response(AttachmentSerializer(attachment, context={'request': request}).data, status=code)


class AttachmentDownloadView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = AttachmentSerializer

    def get(self, request, pk):
        attachment = get_object_or_404(SubmissionAttachment.objects.select_related('submission__project'),
                                       pk=pk, is_deleted=False)
        require_project_access(request.user, attachment.submission.project, 'read')
        return FileResponse(attachment.file.open('rb'), content_type=attachment.mime_type,
                            as_attachment=True, filename=attachment.original_name)

    def delete(self, request, pk):
        attachment = get_object_or_404(SubmissionAttachment.objects.select_related('submission__project'),
                                       pk=pk, is_deleted=False)
        require_project_access(request.user, attachment.submission.project, 'edit')
        attachment.is_deleted = True
        attachment.save(update_fields=['is_deleted'])
        return Response(status=status.HTTP_204_NO_CONTENT)
