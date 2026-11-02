from rest_framework import serializers
from drf_spectacular.utils import extend_schema_field
from .models import BackgroundJob


class BackgroundJobSerializer(serializers.ModelSerializer):
    projectId = serializers.CharField(source='project_id', read_only=True)
    jobType = serializers.CharField(source='job_type', read_only=True)
    fileFormat = serializers.CharField(source='file_format', read_only=True)
    fileName = serializers.CharField(source='file_name', read_only=True)
    fileSize = serializers.SerializerMethodField()
    downloadUrl = serializers.CharField(source='download_url', read_only=True)
    queuedAt = serializers.DateTimeField(source='queued_at', read_only=True)
    finishedAt = serializers.DateTimeField(source='finished_at', read_only=True)
    records = serializers.SerializerMethodField()
    exportMode = serializers.SerializerMethodField()

    class Meta:
        model = BackgroundJob
        fields = [
            'id', 'projectId', 'jobType', 'status', 'progress',
            'fileFormat', 'fileName', 'fileSize', 'downloadUrl',
            'queuedAt', 'finishedAt', 'records', 'exportMode', 'error_message'
        ]

    @extend_schema_field(serializers.CharField())
    def get_fileSize(self, obj) -> str:
        if not obj.file_size_bytes:
            return '0 B'
        bytes_val = obj.file_size_bytes
        if bytes_val < 1024:
            return f"{bytes_val} B"
        elif bytes_val < 1024 * 1024:
            return f"{(bytes_val / 1024):.1f} KB"
        else:
            return f"{(bytes_val / (1024 * 1024)):.1f} MB"

    @extend_schema_field(serializers.IntegerField())
    def get_records(self, obj) -> int:
        if isinstance(obj.result_metadata, dict):
            return obj.result_metadata.get('recordsCount', 0)
        return 0

    @extend_schema_field(serializers.CharField())
    def get_exportMode(self, obj) -> str:
        if isinstance(obj.params, dict):
            return obj.params.get('exportMode', 'labels')
        return 'labels'
