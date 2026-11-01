from rest_framework import serializers
from apps.authentication.serializers import UserSerializer
from .models import Submission, SubmissionRevision, SubmissionAttachment


class AttachmentSerializer(serializers.ModelSerializer):
    submissionId = serializers.CharField(source='submission_id', read_only=True)
    fileName = serializers.CharField(source='original_name', read_only=True)
    fileType = serializers.CharField(source='file_type', read_only=True)
    mimeType = serializers.CharField(source='mime_type', read_only=True)
    fileSize = serializers.IntegerField(source='file_size', read_only=True)
    createdAt = serializers.DateTimeField(source='created_at', read_only=True)
    url = serializers.SerializerMethodField()

    class Meta:
        model = SubmissionAttachment
        fields = ['id', 'submissionId', 'fileName', 'fileType', 'mimeType', 'fileSize', 'url', 'createdAt']

    def get_url(self, obj) -> str:
        request = self.context.get('request')
        path = f'/api/v1/submissions/attachments/{obj.id}/download/'
        return request.build_absolute_uri(path) if request else path


class RevisionSerializer(serializers.ModelSerializer):
    revisionNumber = serializers.IntegerField(source='revision_number', read_only=True)
    answers = serializers.JSONField(source='answers_snapshot', read_only=True)
    location = serializers.JSONField(source='location_snapshot', read_only=True)
    changedBy = UserSerializer(source='changed_by', read_only=True)
    createdAt = serializers.DateTimeField(source='created_at', read_only=True)

    class Meta:
        model = SubmissionRevision
        fields = ['id', 'revisionNumber', 'answers', 'location', 'changes', 'changedBy', 'createdAt']


class SubmissionSerializer(serializers.ModelSerializer):
    submissionUuid = serializers.UUIDField(source='submission_uuid', read_only=True)
    projectId = serializers.CharField(source='project_id', read_only=True)
    formId = serializers.CharField(source='form_asset_id', read_only=True)
    formVersion = serializers.CharField(source='form_version.version_tag', read_only=True)
    submittedBy = UserSerializer(source='submitted_by', read_only=True)
    validationStatus = serializers.CharField(source='validation_status', read_only=True)
    data = serializers.JSONField(source='answers', read_only=True)
    revisionNumber = serializers.IntegerField(source='revision_number', read_only=True)
    submittedAt = serializers.DateTimeField(source='submitted_at', read_only=True)
    updatedAt = serializers.DateTimeField(source='updated_at', read_only=True)
    attachments = AttachmentSerializer(many=True, read_only=True)

    class Meta:
        model = Submission
        fields = ['id', 'submissionUuid', 'projectId', 'formId', 'formVersion', 'submittedBy',
                  'validationStatus', 'status', 'data', 'location', 'metadata', 'revisionNumber',
                  'attachments', 'submittedAt', 'updatedAt']
