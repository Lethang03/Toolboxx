import uuid
from django.shortcuts import get_object_or_404
from django.http import HttpResponse
from django.utils import timezone
from django.db import transaction, IntegrityError
from rest_framework import views, status, permissions, serializers
from rest_framework.response import Response
from drf_spectacular.utils import extend_schema

from .models import (
    Project, ProjectCollaborator, OwnershipTransferRecord, 
    FormAsset, FormAssetVersion
)
from .serializers import (
    ProjectSerializer, ProjectCollaboratorSerializer, 
    OwnershipTransferSerializer, FormAssetSerializer, FormAssetVersionSerializer
)
from apps.organizations.models import Organization, OrganizationMember
from apps.authentication.models import User
from apps.audit.models import AuditEvent
from .permissions import require_project_access, projects_visible_to
from .xlsform import parse_xlsform, sanitize_schema_metadata

class ProjectOperationSerializer(serializers.Serializer):
    pass

class DocumentedAPIView(views.APIView):
    serializer_class = ProjectOperationSerializer

class ProjectListCreateView(DocumentedAPIView):
    permission_classes = [permissions.IsAuthenticated]

    @extend_schema(operation_id='projects_list')
    def get(self, request):
        queryset = projects_visible_to(request.user).filter(is_trashed=False)

        org_id = request.query_params.get('orgId') or request.query_params.get('organization_id')
        if org_id:
            queryset = queryset.filter(organization_id=org_id)
        else:
            # Show projects from orgs user belongs to
            user_org_ids = OrganizationMember.objects.filter(user=request.user).values_list('organization_id', flat=True)
            queryset = queryset.filter(organization_id__in=user_org_ids)

        search = request.query_params.get('search')
        if search:
            queryset = queryset.filter(title__icontains=search)

        status_param = request.query_params.get('status')
        if status_param and status_param != 'all':
            queryset = queryset.filter(status=status_param)

        return Response(ProjectSerializer(queryset, many=True).data)

    def post(self, request):
        title = request.data.get('title', '').strip()
        description = request.data.get('description', '')
        sector = request.data.get('sector', 'agriculture')
        org_id = request.data.get('organizationId') or request.data.get('orgId')

        if not title:
            return Response({'error': 'Tiêu đề dự án không được để trống.'}, status=status.HTTP_400_BAD_REQUEST)

        # Fallback to user's first organization if none provided or invalid
        org = None
        if org_id:
            org = Organization.objects.filter(id=org_id, members__user=request.user).first()
        if not org:
            first_member = OrganizationMember.objects.filter(user=request.user).first()
            if first_member:
                org = first_member.organization
            else:
                org = Organization.objects.create(name=f"Tổ chức của {request.user.full_name}", owner=request.user)
                OrganizationMember.objects.create(organization=org, user=request.user, role='owner')

        from apps.billing.quotas import check_quota
        allowed, quota_detail = check_quota(org, 'projects', delta=1)
        if not allowed:
            return Response(quota_detail, status=status.HTTP_402_PAYMENT_REQUIRED)

        project = Project.objects.create(
            title=title,
            description=description,
            sector=sector,
            organization=org,
            owner=request.user,
            status='draft'
        )

        # Initialize default FormAsset
        initial_schema = {
            'questions': [
                {
                    'id': f'q-{uuid.uuid4().hex[:8]}',
                    'name': 'household_head',
                    'type': 'text',
                    'label': 'Họ và tên chủ hộ',
                    'required': True,
                    'order': 1
                },
                {
                    'id': f'q-{uuid.uuid4().hex[:8]}',
                    'name': 'gps_location',
                    'type': 'geopoint',
                    'label': 'Tọa độ GPS điểm khảo sát',
                    'required': True,
                    'order': 2
                }
            ],
            'pages': []
        }

        FormAsset.objects.create(
            project=project,
            title=f"Biểu mẫu {title}",
            schema_data=initial_schema,
            version='v1.0'
        )

        AuditEvent.log(
            user=request.user,
            action='CREATE_PROJECT',
            resource_type='Project',
            resource_id=project.id,
            resource_name=project.title,
            request=request
        )

        return Response(ProjectSerializer(project).data, status=status.HTTP_201_CREATED)

class ProjectDetailView(DocumentedAPIView):
    def get_permissions(self):
        if self.request.method in ('GET', 'HEAD', 'OPTIONS'):
            return [permissions.AllowAny()]
        return [permissions.IsAuthenticated()]

    @extend_schema(operation_id='projects_retrieve')
    def get(self, request, pk):
        project = get_object_or_404(Project, id=pk, is_trashed=False)
        if request.user.is_authenticated:
            require_project_access(request.user, project, 'read')
        elif project.status != 'deployed':
            return Response({'detail': 'Dự án chưa được xuất bản.'}, status=status.HTTP_404_NOT_FOUND)
        return Response(ProjectSerializer(project).data)

    def put(self, request, pk):
        project = require_project_access(request.user, get_object_or_404(Project, id=pk), 'edit')
        serializer = ProjectSerializer(project, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()

        AuditEvent.log(
            user=request.user,
            action='UPDATE_PROJECT',
            resource_type='Project',
            resource_id=project.id,
            resource_name=project.title,
            changes=serializer.validated_data,
            request=request
        )

        return Response(serializer.data)

    def delete(self, request, pk):
        project = require_project_access(request.user, get_object_or_404(Project, id=pk), 'manage')
        permanent = request.query_params.get('permanent') == 'true'

        if permanent:
            project_title = project.title
            project.delete()
            action = 'DELETE_PROJECT_PERMANENT'
        else:
            project.is_trashed = True
            project.trashed_at = timezone.now()
            project.save(update_fields=['is_trashed', 'trashed_at'])
            action = 'SOFT_DELETE_PROJECT'

        AuditEvent.log(
            user=request.user,
            action=action,
            resource_type='Project',
            resource_id=pk,
            resource_name=project.title,
            request=request
        )

        return Response({'message': 'Thao tác xóa dự án hoàn tất.'}, status=status.HTTP_200_OK)

class ProjectCloneView(DocumentedAPIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        original = require_project_access(request.user, get_object_or_404(Project, id=pk), 'read')
        new_title = request.data.get('newTitle') or f"{original.title} (Bản sao)"

        cloned_project = Project.objects.create(
            title=new_title,
            description=original.description,
            sector=original.sector,
            organization=original.organization,
            owner=request.user,
            status='draft'
        )

        # Clone FormAsset
        if hasattr(original, 'form_asset'):
            FormAsset.objects.create(
                project=cloned_project,
                title=f"Biểu mẫu {new_title}",
                schema_data=original.form_asset.schema_data,
                version='v1.0'
            )

        AuditEvent.log(
            user=request.user,
            action='CLONE_PROJECT',
            resource_type='Project',
            resource_id=cloned_project.id,
            resource_name=cloned_project.title,
            request=request
        )

        return Response(ProjectSerializer(cloned_project).data, status=status.HTTP_201_CREATED)

class ProjectTrashListView(DocumentedAPIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        trashed = projects_visible_to(request.user).filter(is_trashed=True)
        return Response(ProjectSerializer(trashed, many=True).data)

    def post(self, request, pk):
        project = require_project_access(request.user, get_object_or_404(Project, id=pk), 'manage')
        action = request.data.get('action') # 'restore' | 'delete'

        if action == 'restore':
            project.is_trashed = False
            project.trashed_at = None
            project.save(update_fields=['is_trashed', 'trashed_at'])
            msg = 'Đã khôi phục dự án khỏi thùng rác.'
            log_action = 'RESTORE_PROJECT'
        else:
            project.delete()
            msg = 'Đã xóa vĩnh viễn dự án.'
            log_action = 'PERMANENT_DELETE_PROJECT'

        AuditEvent.log(
            user=request.user,
            action=log_action,
            resource_type='Project',
            resource_id=pk,
            resource_name=project.title,
            request=request
        )

        return Response({'message': msg})


class ProjectTrashCollectionView(ProjectTrashListView):
    http_method_names = ['get', 'head', 'options']


class ProjectTrashActionView(ProjectTrashListView):
    http_method_names = ['post', 'head', 'options']

class ProjectCollaboratorsView(DocumentedAPIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, pk):
        project = require_project_access(request.user, get_object_or_404(Project, id=pk), 'read')
        collabs = ProjectCollaborator.objects.filter(project=project).select_related('user')
        return Response(ProjectCollaboratorSerializer(collabs, many=True).data)

    def post(self, request, pk):
        project = require_project_access(request.user, get_object_or_404(Project, id=pk), 'manage')
        email = request.data.get('email', '').strip().lower()
        role = request.data.get('role', 'editor')
        row_level = request.data.get('rowLevel', False)

        user = get_object_or_404(User, email=email)
        collab, created = ProjectCollaborator.objects.get_or_create(
            project=project,
            user=user,
            defaults={'role': role, 'row_level': row_level}
        )
        if not created:
            collab.role = role
            collab.row_level = row_level
            collab.save()

        AuditEvent.log(
            user=request.user,
            action='ADD_COLLABORATOR',
            resource_type='ProjectCollaborator',
            resource_id=collab.id,
            resource_name=f"{email} ({role}) on {project.title}",
            request=request
        )

        return Response(ProjectCollaboratorSerializer(collab).data, status=status.HTTP_201_CREATED)

class ProjectCollaboratorDetailView(DocumentedAPIView):
    permission_classes = [permissions.IsAuthenticated]

    def put(self, request, pk, collab_id):
        project = require_project_access(request.user, get_object_or_404(Project, id=pk), 'manage')
        collab = get_object_or_404(ProjectCollaborator, id=collab_id, project=project)
        if 'role' in request.data:
            collab.role = request.data['role']
        if 'rowLevel' in request.data:
            collab.row_level = request.data['rowLevel']
        collab.save()
        return Response(ProjectCollaboratorSerializer(collab).data)

    def delete(self, request, pk, collab_id):
        project = require_project_access(request.user, get_object_or_404(Project, id=pk), 'manage')
        collab = get_object_or_404(ProjectCollaborator, id=collab_id, project=project)
        collab_name = collab.user.email
        collab.delete()

        AuditEvent.log(
            user=request.user,
            action='REMOVE_COLLABORATOR',
            resource_type='ProjectCollaborator',
            resource_id=collab_id,
            resource_name=f"{collab_name} removed from {pk}",
            request=request
        )

        return Response({'message': 'Đã xóa cộng tác viên.'})

class ProjectOwnershipTransferView(DocumentedAPIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, pk):
        project = require_project_access(request.user, get_object_or_404(Project, id=pk), 'read')
        records = OwnershipTransferRecord.objects.filter(project=project).select_related('previous_owner', 'new_owner')
        return Response(OwnershipTransferSerializer(records, many=True).data)

    def post(self, request, pk):
        with transaction.atomic():
            project = require_project_access(
                request.user, get_object_or_404(Project.objects.select_for_update(), id=pk), 'owner'
            )
            if project.is_trashed or project.status == 'archived':
                return Response({'error': 'Archived or trashed projects cannot be transferred.'},
                                status=status.HTTP_409_CONFLICT)
            expected_owner_id = request.data.get('expectedOwnerId')
            if expected_owner_id and str(project.owner_id) != str(expected_owner_id):
                return Response({'error': 'Project ownership changed; reload before retrying.'},
                                status=status.HTTP_409_CONFLICT)
            new_owner_id = request.data.get('newOwnerId')
            reason = request.data.get('reason', '')

            new_owner = get_object_or_404(User, id=new_owner_id)
            if not OrganizationMember.objects.filter(
                organization=project.organization, user=new_owner
            ).exists():
                return Response({'error': 'The new owner must belong to the project organization.'},
                                status=status.HTTP_400_BAD_REQUEST)
            prev_owner = project.owner

            project.owner = new_owner
            project.save(update_fields=['owner'])

            transfer = OwnershipTransferRecord.objects.create(
                project=project, previous_owner=prev_owner, new_owner=new_owner, reason=reason
            )

            AuditEvent.log(
                user=request.user, action='TRANSFER_PROJECT_OWNERSHIP', resource_type='Project',
                resource_id=project.id,
                resource_name=f"{project.title}: {prev_owner.email} -> {new_owner.email}", request=request
            )

        return Response(OwnershipTransferSerializer(transfer).data, status=status.HTTP_201_CREATED)

class FormSchemaView(DocumentedAPIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, pk):
        project = require_project_access(request.user, get_object_or_404(Project, id=pk), 'read')
        form_asset, _ = FormAsset.objects.get_or_create(
            project=project,
            defaults={'title': f"Biểu mẫu {project.title}", 'schema_data': {'questions': [], 'pages': [], 'metadata': []}}
        )
        schema = sanitize_schema_metadata(form_asset.schema_data or {})
        return Response({
            'id': form_asset.id,
            'title': form_asset.title,
            'version': form_asset.version,
            'isDeployed': form_asset.is_deployed,
            'deployedVersion': form_asset.deployed_version,
            'deployedAt': form_asset.deployed_at,
            'updatedAt': form_asset.updated_at,
            'questions': schema.get('questions', []),
            'pages': schema.get('pages', []),
            'choiceLists': schema.get('choiceLists', {}),
            'metadata': schema.get('metadata', []),
        })


class PublishedFormSchemaView(DocumentedAPIView):
    def get_permissions(self):
        if self.request.method in ('GET', 'HEAD', 'OPTIONS'):
            return [permissions.AllowAny()]
        return [permissions.IsAuthenticated()]

    def get(self, request, pk):
        project = get_object_or_404(Project, id=pk, is_trashed=False)
        form = get_object_or_404(FormAsset, project=project, is_deployed=True)
        version = get_object_or_404(FormAssetVersion, form_asset=form, version_tag=form.deployed_version)
        schema = sanitize_schema_metadata(version.schema_snapshot or {})
        return Response({
            'id': form.id, 'title': form.title, 'version': version.version_tag,
            'isDeployed': True, 'deployedVersion': version.version_tag,
            'deployedAt': form.deployed_at, 'updatedAt': version.created_at,
            'questions': schema.get('questions', []), 'pages': schema.get('pages', []),
            'choiceLists': schema.get('choiceLists', {}),
            'metadata': schema.get('metadata', []),
        })

    def put(self, request, pk):
        project = require_project_access(request.user, get_object_or_404(Project, id=pk), 'edit')
        form_asset, _ = FormAsset.objects.get_or_create(project=project)

        schema = request.data.get('schemaData') or request.data
        questions = schema.get('questions', form_asset.schema_data.get('questions', []))
        pages = schema.get('pages', form_asset.schema_data.get('pages', []))
        metadata = schema.get('metadata', form_asset.schema_data.get('metadata', []))

        form_asset.schema_data = {
            'title': schema.get('title', form_asset.title),
            'questions': questions,
            'pages': pages,
            'choiceLists': schema.get('choiceLists', form_asset.schema_data.get('choiceLists', {})),
            'metadata': metadata,
        }
        if 'title' in schema:
            form_asset.title = schema['title']
        form_asset.save()

        AuditEvent.log(
            user=request.user,
            action='SAVE_FORM_SCHEMA',
            resource_type='FormAsset',
            resource_id=form_asset.id,
            resource_name=f"Schema updated with {len(questions)} questions",
            request=request
        )

        return Response({
            'id': form_asset.id,
            'title': form_asset.title,
            'version': form_asset.version,
            'isDeployed': form_asset.is_deployed,
            'deployedVersion': form_asset.deployed_version,
            'deployedAt': form_asset.deployed_at,
            'updatedAt': form_asset.updated_at,
            'questions': form_asset.schema_data.get('questions', []),
            'pages': form_asset.schema_data.get('pages', []),
            'choiceLists': form_asset.schema_data.get('choiceLists', {}),
            'metadata': form_asset.schema_data.get('metadata', []),
        })

# Preserve the draft endpoint's update handler while the published endpoint remains read-only.
FormSchemaView.put = PublishedFormSchemaView.put
PublishedFormSchemaView.http_method_names = ['get', 'head', 'options']


class FormDeployView(DocumentedAPIView):
    permission_classes = [permissions.IsAuthenticated]

    @transaction.atomic
    def post(self, request, pk):
        project = require_project_access(request.user, get_object_or_404(Project, id=pk), 'edit')
        form_asset, _ = FormAsset.objects.get_or_create(project=project)

        version_tag = request.data.get('versionTag') or f"v{float(form_asset.version.replace('v', '') or 1.0) + 0.1:.1f}"
        notes = request.data.get('notes', 'Triển khai biểu mẫu khảo sát thực địa')

        if FormAssetVersion.objects.filter(form_asset=form_asset, version_tag=version_tag).exists():
            return Response({'error': 'Version tag already exists.'}, status=status.HTTP_409_CONFLICT)
        form_asset.is_deployed = True
        form_asset.deployed_at = timezone.now()
        form_asset.deployed_version = version_tag
        form_asset.version = version_tag
        form_asset.save()

        # Update project status to deployed
        project.status = 'deployed'
        project.save(update_fields=['status'])

        # Save snapshot
        FormAssetVersion.objects.create(
            form_asset=form_asset,
            version_tag=version_tag,
            schema_snapshot=form_asset.schema_data,
            notes=notes,
            created_by=request.user
        )

        AuditEvent.log(
            user=request.user,
            action='DEPLOY_FORM',
            resource_type='FormAsset',
            resource_id=form_asset.id,
            resource_name=f"Deployed {project.title} version {version_tag}",
            project=project,
            organization=project.organization,
            request=request
        )

        # Dispatch Webhook Event
        try:
            from apps.webhooks.dispatcher import dispatch_event
            dispatch_event(
                project, 'form.deployed',
                {'formId': form_asset.id, 'version': version_tag, 'title': form_asset.title}
            )
        except Exception:
            pass

        return Response({
            'id': form_asset.id,
            'title': form_asset.title,
            'version': form_asset.version,
            'isDeployed': True,
            'deployedVersion': version_tag,
            'deployedAt': form_asset.deployed_at,
            'updatedAt': form_asset.updated_at,
            'questions': form_asset.schema_data.get('questions', []),
            'pages': form_asset.schema_data.get('pages', []),
            'metadata': form_asset.schema_data.get('metadata', [])
        })

class FormVersionListView(DocumentedAPIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, pk):
        project = require_project_access(request.user, get_object_or_404(Project, id=pk), 'read')
        form_asset = get_object_or_404(FormAsset, project=project)
        return Response(FormAssetVersionSerializer(form_asset.versions.all(), many=True).data)


class ProjectFormExportView(DocumentedAPIView):
    """
    Exports project form structure as XLSForm (.xlsx), ODK XForm XML (.xml), or JSON Schema (.json).
    """
    permission_classes = [permissions.IsAuthenticated]

    def perform_content_negotiation(self, request, force=False):
        from rest_framework.renderers import JSONRenderer
        return (JSONRenderer(), 'application/json')

    @extend_schema(operation_id='project_form_export')
    def get(self, request, pk):
        import io, json
        from django.core.serializers.json import DjangoJSONEncoder
        project = require_project_access(request.user, get_object_or_404(Project, id=pk, is_trashed=False), 'read')
        form_asset, _ = FormAsset.objects.get_or_create(
            project=project,
            defaults={'title': f"Biểu mẫu {project.title}", 'schema_data': {'questions': [], 'pages': [], 'metadata': []}}
        )

        export_format = request.query_params.get('format', 'xlsx').lower()
        clean_title = (project.title or 'form').replace(' ', '_')

        if export_format == 'json':
            schema = sanitize_schema_metadata(form_asset.schema_data or {})
            payload = {
                'id': form_asset.id,
                'title': form_asset.title,
                'version': form_asset.version,
                'isDeployed': form_asset.is_deployed,
                'deployedVersion': form_asset.deployed_version,
                'deployedAt': form_asset.deployed_at.isoformat() if form_asset.deployed_at else None,
                'updatedAt': form_asset.updated_at.isoformat() if form_asset.updated_at else None,
                'questions': schema.get('questions', []),
                'pages': schema.get('pages', []),
                'choiceLists': schema.get('choiceLists', {}),
                'metadata': schema.get('metadata', [])
            }
            resp = HttpResponse(json.dumps(payload, cls=DjangoJSONEncoder, ensure_ascii=False, indent=2), content_type='application/json; charset=utf-8')
            resp['Content-Disposition'] = f'attachment; filename="{clean_title}_schema.json"'
            return resp

        elif export_format == 'xml':
            from apps.openrosa.views import generate_canonical_xform
            version_tag = form_asset.deployed_version or form_asset.version or '1.0'
            version_row = form_asset.versions.filter(version_tag=version_tag).first()
            schema = version_row.schema_snapshot if version_row else form_asset.schema_data
            xml_content = generate_canonical_xform(form_asset.id, form_asset.title, version_tag, schema)
            resp = HttpResponse(xml_content, content_type='application/xml; charset=utf-8')
            resp['Content-Disposition'] = f'attachment; filename="{clean_title}_xform.xml"'
            return resp

        elif export_format == 'xlsx':
            import openpyxl
            from openpyxl.styles import Font, PatternFill, Alignment

            wb = openpyxl.Workbook()
            # Sheet 1: survey
            ws_survey = wb.active
            ws_survey.title = "survey"
            survey_headers = ['type', 'name', 'label::Vietnamese (vi)', 'label::English (en)', 'required', 'relevant', 'constraint', 'hint']
            ws_survey.append(survey_headers)
            header_fill = PatternFill(start_color="10B981", end_color="10B981", fill_type="solid")
            header_font = Font(color="FFFFFF", bold=True)
            for col_idx in range(1, len(survey_headers) + 1):
                cell = ws_survey.cell(row=1, column=col_idx)
                cell.fill = header_fill
                cell.font = header_font
                cell.alignment = Alignment(horizontal="center")

            def to_str(v):
                if isinstance(v, dict):
                    return v.get('vi') or v.get('en') or json.dumps(v, ensure_ascii=False)
                elif isinstance(v, (list, tuple)):
                    return json.dumps(v, ensure_ascii=False)
                return '' if v is None else str(v)

            schema = form_asset.schema_data or {}
            questions = schema.get('questions', [])
            for q in questions:
                q_type = q.get('type', 'text')
                q_name = q.get('name', '')
                lbl = q.get('label', {})
                if isinstance(lbl, dict):
                    lbl_vi = lbl.get('vi', '')
                    lbl_en = lbl.get('en', '')
                else:
                    lbl_vi = str(lbl or '')
                    lbl_en = str(lbl or '')

                choice_list = q.get('choiceList') or q.get('choice_list')
                if choice_list and not q_type.startswith('select_one') and not q_type.startswith('select_multiple'):
                    q_type = f"select_one {choice_list}"

                req = 'yes' if q.get('required') else 'no'
                rel = to_str(q.get('relevant'))
                cons = to_str(q.get('constraint'))
                hint = to_str(q.get('hint'))
                ws_survey.append([q_type, q_name, lbl_vi, lbl_en, req, rel, cons, hint])

            # Sheet 2: choices
            ws_choices = wb.create_sheet(title="choices")
            choices_headers = ['list_name', 'name', 'label::Vietnamese (vi)', 'label::English (en)']
            ws_choices.append(choices_headers)
            choices_fill = PatternFill(start_color="0284C7", end_color="0284C7", fill_type="solid")
            for col_idx in range(1, len(choices_headers) + 1):
                cell = ws_choices.cell(row=1, column=col_idx)
                cell.fill = choices_fill
                cell.font = header_font
                cell.alignment = Alignment(horizontal="center")

            choice_lists = schema.get('choiceLists', {})
            if isinstance(choice_lists, dict):
                for list_name, items in choice_lists.items():
                    if isinstance(items, list):
                        for item in items:
                            if isinstance(item, dict):
                                i_name = item.get('name') or item.get('value', '')
                                i_lbl = item.get('label', {})
                                if isinstance(i_lbl, dict):
                                    i_lbl_vi = i_lbl.get('vi', '')
                                    i_lbl_en = i_lbl.get('en', '')
                                else:
                                    i_lbl_vi = str(i_lbl or '')
                                    i_lbl_en = str(i_lbl or '')
                                ws_choices.append([list_name, i_name, i_lbl_vi, i_lbl_en])

            # Sheet 3: settings
            ws_settings = wb.create_sheet(title="settings")
            settings_headers = ['form_title', 'form_id', 'version', 'default_language']
            ws_settings.append(settings_headers)
            settings_fill = PatternFill(start_color="6366F1", end_color="6366F1", fill_type="solid")
            for col_idx in range(1, len(settings_headers) + 1):
                cell = ws_settings.cell(row=1, column=col_idx)
                cell.fill = settings_fill
                cell.font = header_font
                cell.alignment = Alignment(horizontal="center")

            ws_settings.append([
                form_asset.title or project.title,
                form_asset.id,
                form_asset.version or "1.0",
                "Vietnamese (vi)"
            ])

            out = io.BytesIO()
            wb.save(out)
            out.seek(0)

            resp = HttpResponse(
                out.getvalue(),
                content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
            )
            resp['Content-Disposition'] = f'attachment; filename="{clean_title}_xlsform.xlsx"'
            resp['Content-Length'] = len(out.getvalue())
            return resp
        else:
            return Response(
                {'error': f"Định dạng '{export_format}' không được hỗ trợ. Chỉ hỗ trợ xlsx, xml, json."},
                status=status.HTTP_400_BAD_REQUEST
            )


class XlsformImportView(DocumentedAPIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        project = require_project_access(request.user, get_object_or_404(Project, id=pk), 'edit')
        mode = request.data.get('mode', 'replace')
        if mode not in ('replace', 'append'):
            mode = 'replace'

        uploaded_file = request.FILES.get('file')
        raw_content = request.data.get('content') or request.data.get('data') or request.data.get('file')

        if uploaded_file:
            file_data = uploaded_file.read()
            filename = uploaded_file.name
        elif isinstance(raw_content, str) and raw_content.strip():
            file_data = raw_content
            filename = request.data.get('filename', 'upload.csv')
        else:
            return Response(
                {'error': 'Vui lòng chọn tệp XLSForm (.xlsx, .xls, .csv) hoặc nhập dữ liệu bảng tính hợp lệ.', 'valid': False},
                status=status.HTTP_400_BAD_REQUEST
            )

        parsed = parse_xlsform(file_data, filename)
        if not parsed.get('valid'):
            return Response(parsed, status=status.HTTP_400_BAD_REQUEST)

        with transaction.atomic():
            form_asset, _ = FormAsset.objects.get_or_create(project=project)
            current_schema = form_asset.schema_data or {}
            current_questions = list(current_schema.get('questions', []))
            current_choices = dict(current_schema.get('choiceLists', {}))

            new_questions = parsed.get('questions', [])
            new_choices = parsed.get('choiceLists', {})
            new_metadata = parsed.get('metadata', [])
            current_metadata = list(current_schema.get('metadata', []))

            if mode == 'append':
                base_order = len(current_questions) + 1
                for idx, q in enumerate(new_questions):
                    q['order'] = base_order + idx
                current_questions.extend(new_questions)
                current_choices.update(new_choices)
                existing_meta_names = {m.get('name') for m in current_metadata if isinstance(m, dict)}
                for m in new_metadata:
                    if isinstance(m, dict) and m.get('name') not in existing_meta_names:
                        current_metadata.append(m)
            else:
                current_questions = new_questions
                current_choices = new_choices
                current_metadata = new_metadata
                if parsed.get('surveyTitle') and parsed['surveyTitle'] not in ('Nhập từ XLSForm', 'Nhập từ CSV XLSForm', 'Nhập từ JSON'):
                    form_asset.title = parsed['surveyTitle']

            form_asset.schema_data = {
                **current_schema,
                'title': form_asset.title,
                'questions': current_questions,
                'choiceLists': current_choices,
                'metadata': current_metadata,
            }
            form_asset.save()

            AuditEvent.log(
                user=request.user,
                action='IMPORT_XLSFORM',
                resource_type='FormAsset',
                resource_id=form_asset.id,
                resource_name=f"Imported {len(new_questions)} questions ({mode}) from {filename}",
                request=request
            )

        return Response(parsed, status=status.HTTP_200_OK)

