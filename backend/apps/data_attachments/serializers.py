from rest_framework import serializers
from .models import DataAttachment, StaticMediaAttachment


class DataAttachmentSerializer(serializers.ModelSerializer):
    projectId = serializers.CharField(source='project_id', read_only=True)
    sourceType = serializers.CharField(source='source_type', required=False)
    sourceProjectId = serializers.CharField(source='source_project_id', required=False, allow_null=True)
    sourceProjectTitle = serializers.SerializerMethodField()
    exportFormat = serializers.CharField(source='export_format', default='csv')
    selectedFields = serializers.ListField(source='selected_fields', required=False, default=list)
    keyField = serializers.CharField(source='key_field', default='id')
    autoSync = serializers.BooleanField(source='auto_sync', default=True)
    recordCount = serializers.IntegerField(source='record_count', read_only=True)
    datasetVersion = serializers.CharField(source='dataset_version', read_only=True)
    syncStatus = serializers.CharField(source='sync_status', read_only=True)
    lastSyncedAt = serializers.DateTimeField(source='last_synced_at', read_only=True)
    syncError = serializers.CharField(source='sync_error', read_only=True)
    columns = serializers.SerializerMethodField()

    class Meta:
        model = DataAttachment
        fields = [
            'id', 'projectId', 'name', 'sourceType', 'sourceProjectId',
            'sourceProjectTitle', 'exportFormat', 'selectedFields', 'keyField',
            'autoSync', 'recordCount', 'columns', 'datasetVersion', 'checksum',
            'syncStatus', 'lastSyncedAt', 'syncError', 'created_at', 'updated_at'
        ]

    def get_columns(self, obj) -> list:
        if not obj.file:
            return obj.selected_fields or []
        try:
            import csv
            with open(obj.file.path, 'r', encoding='utf-8-sig') as f:
                reader = csv.reader(f)
                return [h.strip() for h in next(reader) if h.strip()]
        except Exception:
            return obj.selected_fields or []

    def get_sourceProjectTitle(self, obj) -> str | None:
        return obj.source_project.title if obj.source_project else None


class StaticMediaAttachmentSerializer(serializers.ModelSerializer):
    projectId = serializers.CharField(source='project_id', read_only=True)
    fileName = serializers.CharField(source='file_name', read_only=True)
    fileType = serializers.CharField(source='file_type', read_only=True)
    fileSize = serializers.IntegerField(source='file_size', read_only=True)
    uploadedAt = serializers.DateTimeField(source='created_at', read_only=True)
    uploadedBy = serializers.SerializerMethodField()
    url = serializers.SerializerMethodField()

    class Meta:
        model = StaticMediaAttachment
        fields = ['id', 'projectId', 'fileName', 'fileType', 'fileSize', 'uploadedAt', 'uploadedBy', 'url']

    def get_uploadedBy(self, obj) -> str:
        return obj.uploaded_by.email if obj.uploaded_by else 'Admin'

    def get_url(self, obj) -> str:
        request = self.context.get('request')
        if obj.file:
            return request.build_absolute_uri(obj.file.url) if request else obj.file.url
        return ''

