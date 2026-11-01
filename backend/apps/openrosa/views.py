import base64
import hashlib
import re
import uuid
from datetime import datetime, timezone
import defusedxml.ElementTree as ET
from django.conf import settings
from django.contrib.auth import authenticate
from django.db import transaction
from django.http import HttpResponse
from django.shortcuts import get_object_or_404
from rest_framework import parsers, permissions, serializers, status, views
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import AccessToken
from drf_spectacular.utils import extend_schema
from apps.authentication.models import User, ApiToken
from apps.projects.models import Project, FormAsset, FormAssetVersion
from apps.projects.permissions import projects_visible_to, require_project_access
from apps.submissions.models import Submission, SubmissionAttachment, SubmissionRevision
from apps.submissions.views import detect_file_type, payload_hash
from .xform_builder import generate_canonical_xform, calculate_xform_hash


class OpenRosaXmlSerializer(serializers.Serializer):
    pass


def authenticate_openrosa_request(request):
    """
    Authenticate OpenRosa / KoboCollect requests via:
    1. Standard Django request.user (if already authenticated via session/JWT)
    2. HTTP Basic Auth ('Authorization: Basic base64(email:password)')
    3. Bearer token ('Authorization: Bearer <token>')
    4. API Token ('Authorization: Token msh_tok_...' or '?token=...')
    """
    if request.user and request.user.is_authenticated:
        return request.user

    auth_header = request.headers.get('Authorization', '')
    if auth_header.startswith('Basic '):
        try:
            raw = base64.b64decode(auth_header[6:]).decode('utf-8')
            email, password = raw.split(':', 1)
            user = authenticate(request, username=email, password=password)
            if user and user.is_active:
                return user
        except Exception:
            pass
    elif auth_header.startswith('Bearer '):
        token_str = auth_header[7:].strip()
        try:
            validated = AccessToken(token_str)
            user = User.objects.filter(pk=validated['user_id'], is_active=True).first()
            if user:
                return user
        except Exception:
            pass
    elif auth_header.startswith('Token '):
        token_str = auth_header[6:].strip()
        tok = ApiToken.objects.filter(token=token_str, is_revoked=False).select_related('user').first()
        if tok and tok.user.is_active:
            tok.last_used_at = datetime.now(timezone.utc)
            tok.save(update_fields=['last_used_at'])
            return tok.user

    query_tok = request.query_params.get('token')
    if query_tok:
        tok = ApiToken.objects.filter(token=query_tok, is_revoked=False).select_related('user').first()
        if tok and tok.user.is_active:
            tok.last_used_at = datetime.now(timezone.utc)
            tok.save(update_fields=['last_used_at'])
            return tok.user

    return None


def add_openrosa_headers(response: HttpResponse) -> HttpResponse:
    response['X-OpenRosa-Version'] = '1.0'
    response['Date'] = datetime.now(timezone.utc).strftime('%a, %d %b %Y %H:%M:%S GMT')
    return response


class OpenRosaFormListView(views.APIView):
    """
    OpenRosa Form List API (ODK Collect / KoboCollect compatible).
    Responds to HEAD and GET at /api/v1/openrosa/formList.
    """
    permission_classes = [permissions.AllowAny]
    serializer_class = OpenRosaXmlSerializer

    @extend_schema(operation_id='openrosa_form_list_head')
    def head(self, request, project_id=None):
        response = HttpResponse(status=status.HTTP_200_OK)
        add_openrosa_headers(response)
        response['Content-Type'] = 'text/xml; charset=utf-8'
        return response

    @extend_schema(operation_id='openrosa_form_list_get')
    def get(self, request, project_id=None):
        user = authenticate_openrosa_request(request)
        if not user:
            resp = HttpResponse(status=status.HTTP_401_UNAUTHORIZED)
            resp['WWW-Authenticate'] = 'Basic realm="Munashi OpenRosa API"'
            return add_openrosa_headers(resp)

        if project_id:
            project = get_object_or_404(Project, pk=project_id, is_trashed=False)
            require_project_access(user, project, 'read')
            projects = [project]
        else:
            projects = list(projects_visible_to(user).filter(status='deployed', is_trashed=False))

        forms = FormAsset.objects.filter(
            project__in=projects, is_deployed=True
        ).exclude(deployed_version='').select_related('project')

        base_url = request.build_absolute_uri('/api/v1/openrosa/').rstrip('/')
        xml_lines = [
            '<?xml version="1.0" encoding="UTF-8"?>',
            '<xforms xmlns="http://openrosa.org/xforms">',
        ]

        for form in forms:
            form_id = form.id
            version_str = form.deployed_version or form.version
            dl_url = f"{base_url}/forms/{form_id}/form.xml"
            manifest_url = f"{base_url}/forms/{form_id}/manifest.xml"
            name = (form.schema_data.get('title') if isinstance(form.schema_data, dict) else None) or form.title or form.project.title
            
            # Form hash from version schema
            version_row = form.versions.filter(version_tag=version_str).first()
            if version_row and version_row.schema_checksum:
                form_hash = f"md5:{version_row.schema_checksum[:32]}"
            else:
                form_hash = f"md5:{hashlib.md5((form.title + version_str).encode()).hexdigest()}"

            xml_lines.extend([
                '  <xform>',
                f'    <formID>{form_id}</formID>',
                f'    <name>{name}</name>',
                f'    <version>{version_str}</version>',
                f'    <hash>{form_hash}</hash>',
                f'    <downloadUrl>{dl_url}</downloadUrl>',
                f'    <manifestUrl>{manifest_url}</manifestUrl>',
                '  </xform>',
            ])

        xml_lines.append('</xforms>')
        content = '\n'.join(xml_lines)
        response = HttpResponse(content, content_type='text/xml; charset=utf-8')
        return add_openrosa_headers(response)


class ProjectOpenRosaFormListView(OpenRosaFormListView):
    @extend_schema(operation_id='openrosa_project_form_list_head')
    def head(self, request, project_id=None):
        return super().head(request, project_id=project_id)

    @extend_schema(operation_id='openrosa_project_form_list_get')
    def get(self, request, project_id=None):
        return super().get(request, project_id=project_id)


class OpenRosaFormDownloadView(views.APIView):
    """
    Download canonical ODK XForm XML for a specific deployed form.
    """
    permission_classes = [permissions.AllowAny]
    serializer_class = OpenRosaXmlSerializer

    @extend_schema(operation_id='openrosa_form_download')
    def get(self, request, form_id):
        user = authenticate_openrosa_request(request)
        if not user:
            resp = HttpResponse(status=status.HTTP_401_UNAUTHORIZED)
            resp['WWW-Authenticate'] = 'Basic realm="Munashi OpenRosa API"'
            return add_openrosa_headers(resp)

        form = get_object_or_404(FormAsset.objects.select_related('project'), pk=form_id)
        require_project_access(user, form.project, 'read')

        version_tag = form.deployed_version or form.version
        version_row = form.versions.filter(version_tag=version_tag).first()
        schema = version_row.schema_snapshot if version_row else form.schema_data

        xml_content = generate_canonical_xform(form.id, form.title, version_tag, schema)
        response = HttpResponse(xml_content, content_type='text/xml; charset=utf-8')
        response['Content-Disposition'] = f'attachment; filename="{form.id}.xml"'
        return add_openrosa_headers(response)


class OpenRosaFormManifestView(views.APIView):
    """
    OpenRosa Form Manifest endpoint: returns media and external CSV dataset files.
    """
    permission_classes = [permissions.AllowAny]
    serializer_class = OpenRosaXmlSerializer

    @extend_schema(operation_id='openrosa_form_manifest')
    def get(self, request, form_id):
        user = authenticate_openrosa_request(request)
        if not user:
            resp = HttpResponse(status=status.HTTP_401_UNAUTHORIZED)
            resp['WWW-Authenticate'] = 'Basic realm="Munashi OpenRosa API"'
            return add_openrosa_headers(resp)

        form = get_object_or_404(FormAsset.objects.select_related('project'), pk=form_id)
        require_project_access(user, form.project, 'read')

        # Check for linked data attachments
        from apps.data_attachments.models import DataAttachment, StaticMediaAttachment
        data_attachments = DataAttachment.objects.filter(project=form.project, sync_status='synced')
        static_media = StaticMediaAttachment.objects.filter(project=form.project)

        xml_lines = [
            '<?xml version="1.0" encoding="UTF-8"?>',
            '<manifest xmlns="http://openrosa.org/xforms/xforms-manifest">',
        ]

        base_url = request.build_absolute_uri('/api/v1/projects/').rstrip('/')
        for da in data_attachments:
            dl_url = f"{base_url}/{form.project_id}/attachments/{da.id}/download/"
            file_hash = f"md5:{da.checksum[:32]}" if da.checksum else "md5:00000000000000000000000000000000"
            xml_lines.extend([
                '  <mediaFile>',
                f'    <filename>{da.name}</filename>',
                f'    <hash>{file_hash}</hash>',
                f'    <downloadUrl>{dl_url}</downloadUrl>',
                '  </mediaFile>',
            ])

        for sm in static_media:
            dl_url = request.build_absolute_uri(sm.file.url) if sm.file else ''
            xml_lines.extend([
                '  <mediaFile>',
                f'    <filename>{sm.file_name}</filename>',
                f'    <hash>md5:{hashlib.md5(sm.file_name.encode()).hexdigest()}</hash>',
                f'    <downloadUrl>{dl_url}</downloadUrl>',
                '  </mediaFile>',
            ])

        xml_lines.append('</manifest>')
        content = '\n'.join(xml_lines)
        response = HttpResponse(content, content_type='text/xml; charset=utf-8')
        return add_openrosa_headers(response)


class OpenRosaSubmissionView(views.APIView):
    """
    OpenRosa Form Submission API (ODK Collect / KoboCollect endpoint).
    Responds to HEAD (negotiation) and POST (multipart XML submission).
    """
    permission_classes = [permissions.AllowAny]
    parser_classes = [parsers.MultiPartParser, parsers.FormParser]
    serializer_class = OpenRosaXmlSerializer

    @extend_schema(operation_id='openrosa_submission_head')
    def head(self, request, project_id=None):
        response = HttpResponse(status=status.HTTP_204_NO_CONTENT)
        add_openrosa_headers(response)
        response['X-OpenRosa-Accept-Content-Length'] = '10485760'  # 10MB
        return response

    @transaction.atomic
    @extend_schema(operation_id='openrosa_submission_post')
    def post(self, request, project_id=None):
        user = authenticate_openrosa_request(request)
        if not user:
            resp = HttpResponse(status=status.HTTP_401_UNAUTHORIZED)
            resp['WWW-Authenticate'] = 'Basic realm="Munashi OpenRosa API"'
            return add_openrosa_headers(resp)

        # 1. Extract XML Submission file
        xml_file = request.FILES.get('xml_submission_file')
        if not xml_file:
            for k, f in request.FILES.items():
                if f.name.endswith('.xml'):
                    xml_file = f
                    break

        if not xml_file:
            return add_openrosa_headers(HttpResponse(
                '<OpenRosaResponse xmlns="http://openrosa.org/openrosa/response"><message nature="error">Missing xml_submission_file.</message></OpenRosaResponse>',
                content_type='text/xml; charset=utf-8', status=status.HTTP_400_BAD_REQUEST
            ))

        try:
            xml_content = xml_file.read()
            xml_file.seek(0)
            root = ET.fromstring(xml_content)
        except Exception as e:
            return add_openrosa_headers(HttpResponse(
                f'<OpenRosaResponse xmlns="http://openrosa.org/openrosa/response"><message nature="error">Malformed XML: {str(e)}</message></OpenRosaResponse>',
                content_type='text/xml; charset=utf-8', status=status.HTTP_400_BAD_REQUEST
            ))

        # 2. Extract metadata
        form_id = root.attrib.get('id')
        version_tag = root.attrib.get('version', '')

        # InstanceID
        instance_id_node = root.find('.//meta/instanceID')
        if instance_id_node is None:
            instance_id_node = root.find('.//{http://openrosa.org/xforms}meta/{http://openrosa.org/xforms}instanceID')
        instance_id = instance_id_node.text.strip() if instance_id_node is not None and instance_id_node.text else ''
        if instance_id.startswith('uuid:'):
            instance_id = instance_id[5:]

        try:
            sub_uuid = uuid.UUID(instance_id) if instance_id else uuid.uuid4()
        except ValueError:
            sub_uuid = uuid.uuid4()

        # Find form asset
        form = FormAsset.objects.filter(pk=form_id).select_related('project', 'project__organization').first()
        if not form:
            return add_openrosa_headers(HttpResponse(
                '<OpenRosaResponse xmlns="http://openrosa.org/openrosa/response"><message nature="error">Form not found.</message></OpenRosaResponse>',
                content_type='text/xml; charset=utf-8', status=status.HTTP_404_NOT_FOUND
            ))

        # Check permissions
        require_project_access(user, form.project, 'read')

        # Check deployed version
        if not form.is_deployed or not form.deployed_version:
            return add_openrosa_headers(HttpResponse(
                '<OpenRosaResponse xmlns="http://openrosa.org/openrosa/response"><message nature="error">Form is not deployed.</message></OpenRosaResponse>',
                content_type='text/xml; charset=utf-8', status=status.HTTP_409_CONFLICT
            ))

        version_obj = form.versions.filter(version_tag=version_tag).first() or \
                      form.versions.filter(version_tag=form.deployed_version).first()

        # 3. Check Idempotency (Existing instance submission)
        existing = Submission.objects.filter(submission_uuid=sub_uuid).first()
        if existing:
            # Idempotent response
            success_xml = (
                '<?xml version="1.0" encoding="UTF-8"?>\n'
                '<OpenRosaResponse xmlns="http://openrosa.org/openrosa/response">\n'
                '  <message nature="submit_success">Submission already accepted.</message>\n'
                '</OpenRosaResponse>'
            )
            response = HttpResponse(success_xml, content_type='text/xml; charset=utf-8', status=status.HTTP_201_CREATED)
            return add_openrosa_headers(response)

        # 4. Parse Answers, Repeats & GPS from XML
        answers = {}
        location_data = None

        for child in root:
            # Strip XML namespace from tag
            tag = child.tag.split('}')[-1]
            if tag == 'meta':
                continue

            # Check if repeat group (has multiple children with same tag or children tags)
            child_list = list(child)
            if child_list:
                # Check if this child represents repeat instances
                # Look at tag name
                if tag not in answers:
                    answers[tag] = []
                
                # If child has subchildren
                item_dict = {}
                for sub in child_list:
                    sub_tag = sub.tag.split('}')[-1]
                    item_dict[sub_tag] = sub.text.strip() if sub.text else ''
                answers[tag].append(item_dict)
            else:
                text_val = child.text.strip() if child.text else ''
                # Check for GPS pattern: "lat lng alt acc"
                parts = text_val.split()
                if len(parts) >= 2 and re.match(r'^-?\d+(\.\d+)?$', parts[0]) and re.match(r'^-?\d+(\.\d+)?$', parts[1]):
                    try:
                        lat, lng = float(parts[0]), float(parts[1])
                        if -90 <= lat <= 90 and -180 <= lng <= 180:
                            alt = float(parts[2]) if len(parts) >= 3 else 0.0
                            acc = float(parts[3]) if len(parts) >= 4 else 5.0
                            location_data = {'latitude': lat, 'longitude': lng, 'altitude': alt, 'accuracy': acc}
                            answers[tag] = location_data
                            continue
                    except ValueError:
                        pass

                # Try parse integer or boolean
                if text_val.isdigit():
                    answers[tag] = int(text_val)
                else:
                    answers[tag] = text_val

        # 5. Save Submission
        idempotency_key = str(sub_uuid)
        req_hash = payload_hash(form.project_id, form.id, version_obj.id, answers, location_data)

        submission = Submission.objects.create(
            submission_uuid=sub_uuid,
            idempotency_key=idempotency_key,
            request_hash=req_hash,
            organization=form.project.organization,
            project=form.project,
            form_asset=form,
            form_version=version_obj,
            submitted_by=user,
            answers=answers,
            location=location_data,
            validation_status='submitted',
            status='active',
            revision_number=1,
        )

        SubmissionRevision.objects.create(
            submission=submission,
            revision_number=1,
            answers_snapshot=answers,
            location_snapshot=location_data,
            changed_by=user,
            changes={'source': 'openrosa_collect'},
        )

        # 6. Save Attachments included in multipart request
        for filename, uploaded_file in request.FILES.items():
            if filename == 'xml_submission_file' or uploaded_file == xml_file:
                continue

            content = uploaded_file.read()
            uploaded_file.seek(0)
            mime, kind = detect_file_type(content[:32], uploaded_file.content_type)
            if not mime:
                mime, kind = 'application/octet-stream', 'file'

            digest = hashlib.sha256(content).hexdigest()
            q_name = filename.split('.')[0] if '.' in filename else filename
            SubmissionAttachment.objects.get_or_create(
                submission=submission, sha256=digest, question_name=q_name,
                defaults={
                    'file': uploaded_file, 'original_name': uploaded_file.name,
                    'file_type': kind, 'mime_type': mime, 'file_size': uploaded_file.size,
                    'uploaded_by': user
                }
            )

        success_xml = (
            '<?xml version="1.0" encoding="UTF-8"?>\n'
            '<OpenRosaResponse xmlns="http://openrosa.org/openrosa/response">\n'
            '  <message nature="submit_success">Submission successful.</message>\n'
            '</OpenRosaResponse>'
        )
        response = HttpResponse(success_xml, content_type='text/xml; charset=utf-8', status=status.HTTP_201_CREATED)
        return add_openrosa_headers(response)


class ProjectOpenRosaSubmissionView(OpenRosaSubmissionView):
    @extend_schema(operation_id='openrosa_project_submission_head')
    def head(self, request, project_id=None):
        return super().head(request, project_id=project_id)

    @extend_schema(operation_id='openrosa_project_submission_post')
    def post(self, request, project_id=None):
        return super().post(request, project_id=project_id)
