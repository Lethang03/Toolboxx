from rest_framework import serializers
from .models import Project, ProjectCollaborator, OwnershipTransferRecord, FormAsset, FormAssetVersion
from apps.authentication.serializers import UserSerializer

class ProjectSerializer(serializers.ModelSerializer):
    submissionsCount = serializers.SerializerMethodField()
    lastSubmissionAt = serializers.SerializerMethodField()
    formId = serializers.SerializerMethodField()
    deployedVersion = serializers.CharField(source='deployed_version', read_only=True)
    organizationId = serializers.CharField(source='organization_id', required=False)
    ownerId = serializers.CharField(source='owner_id', read_only=True)
    isTrashed = serializers.BooleanField(source='is_trashed', read_only=True)
    createdAt = serializers.DateTimeField(source='created_at', read_only=True)
    updatedAt = serializers.DateTimeField(source='updated_at', read_only=True)

    class Meta:
        model = Project
        fields = [
            'id', 'title', 'description', 'sector', 'status',
            'submissionsCount', 'lastSubmissionAt', 'formId',
            'deployedVersion', 'organizationId', 'ownerId', 'isTrashed',
            'createdAt', 'updatedAt'
        ]
        read_only_fields = ['id', 'ownerId', 'isTrashed', 'createdAt', 'updatedAt']

    def get_submissionsCount(self, obj):
        if hasattr(obj, 'submissions'):
            return obj.submissions.filter(status='active').count()
        return 0

    def get_lastSubmissionAt(self, obj):
        if hasattr(obj, 'submissions'):
            latest = obj.submissions.filter(status='active').order_by('-submitted_at').first()
            return latest.submitted_at if latest else None
        return None

    def get_formId(self, obj):
        if hasattr(obj, 'form_asset') and obj.form_asset:
            return obj.form_asset.id
        return None

class ProjectCollaboratorSerializer(serializers.ModelSerializer):
    userId = serializers.CharField(source='user_id', read_only=True)
    email = serializers.EmailField(source='user.email', read_only=True)
    fullName = serializers.CharField(source='user.full_name', read_only=True)
    rowLevel = serializers.BooleanField(source='row_level', default=False)
    addedAt = serializers.DateTimeField(source='added_at', read_only=True)

    class Meta:
        model = ProjectCollaborator
        fields = ['id', 'userId', 'email', 'fullName', 'role', 'rowLevel', 'addedAt']
        read_only_fields = ['id', 'userId', 'addedAt']

class OwnershipTransferSerializer(serializers.ModelSerializer):
    projectId = serializers.CharField(source='project_id', read_only=True)
    previousOwnerId = serializers.CharField(source='previous_owner_id', read_only=True)
    previousOwnerEmail = serializers.EmailField(source='previous_owner.email', read_only=True)
    newOwnerId = serializers.CharField(source='new_owner_id', read_only=True)
    newOwnerEmail = serializers.EmailField(source='new_owner.email', read_only=True)
    transferredAt = serializers.DateTimeField(source='transferred_at', read_only=True)

    class Meta:
        model = OwnershipTransferRecord
        fields = [
            'id', 'projectId', 'previousOwnerId', 'previousOwnerEmail',
            'newOwnerId', 'newOwnerEmail', 'transferredAt', 'reason'
        ]
        read_only_fields = ['id', 'projectId', 'previousOwnerId', 'previousOwnerEmail', 'newOwnerId', 'newOwnerEmail', 'transferredAt']

class FormAssetSerializer(serializers.ModelSerializer):
    isDeployed = serializers.BooleanField(source='is_deployed', read_only=True)
    deployedVersion = serializers.CharField(source='deployed_version', read_only=True)
    deployedAt = serializers.DateTimeField(source='deployed_at', read_only=True)
    updatedAt = serializers.DateTimeField(source='updated_at', read_only=True)
    questions = serializers.SerializerMethodField()
    pages = serializers.SerializerMethodField()

    class Meta:
        model = FormAsset
        fields = [
            'id', 'title', 'version', 'isDeployed', 'deployedVersion',
            'deployedAt', 'updatedAt', 'questions', 'pages'
        ]

    def get_questions(self, obj):
        return obj.schema_data.get('questions', [])

    def get_pages(self, obj):
        return obj.schema_data.get('pages', [])

class FormAssetVersionSerializer(serializers.ModelSerializer):
    versionTag = serializers.CharField(source='version_tag', read_only=True)
    createdAt = serializers.DateTimeField(source='created_at', read_only=True)
    createdByName = serializers.CharField(source='created_by.full_name', read_only=True)

    class Meta:
        model = FormAssetVersion
        fields = ['id', 'versionTag', 'notes', 'schema_snapshot', 'schema_checksum', 'createdByName', 'createdAt']

