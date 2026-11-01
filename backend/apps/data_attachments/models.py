import uuid
from django.conf import settings
from django.db import models
from apps.projects.models import Project, FormAsset


def generate_att_id():
    return f'att-{uuid.uuid4().hex[:12]}'


def generate_media_id():
    return f'med-{uuid.uuid4().hex[:12]}'


class DataAttachment(models.Model):
    SYNC_STATUS = (
        ('synced', 'Đã đồng bộ (Synced)'),
        ('pending', 'Đang chờ (Pending)'),
        ('failed', 'Lỗi đồng bộ (Failed)'),
    )
    SOURCE_TYPES = (
        ('cross_project', 'Liên kết Dự án (Cross-Project)'),
        ('csv_upload', 'Tải lên tệp CSV (CSV Upload)'),
    )
    FORMAT_CHOICES = (
        ('csv', 'CSV'),
        ('geojson', 'GeoJSON'),
        ('xml', 'XML'),
    )

    id = models.CharField(max_length=64, primary_key=True, default=generate_att_id)
    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name='data_attachments')
    form_asset = models.ForeignKey(FormAsset, on_delete=models.SET_NULL, null=True, blank=True, related_name='data_attachments')
    name = models.CharField(max_length=255)
    source_type = models.CharField(max_length=32, choices=SOURCE_TYPES, default='cross_project')
    source_project = models.ForeignKey(Project, on_delete=models.SET_NULL, null=True, blank=True, related_name='shared_attachments')
    file = models.FileField(upload_to='data_attachments/%Y/%m/', null=True, blank=True)
    export_format = models.CharField(max_length=16, choices=FORMAT_CHOICES, default='csv')
    selected_fields = models.JSONField(default=list, blank=True)
    key_field = models.CharField(max_length=64, default='id')
    auto_sync = models.BooleanField(default=True)
    record_count = models.PositiveIntegerField(default=0)
    dataset_version = models.CharField(max_length=32, default='v1.0')
    checksum = models.CharField(max_length=64, blank=True, default='')
    sync_status = models.CharField(max_length=16, choices=SYNC_STATUS, default='synced')
    last_synced_at = models.DateTimeField(null=True, blank=True)
    sync_error = models.TextField(blank=True, default='')
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'munashi_data_attachments'
        ordering = ['-updated_at']

    def __str__(self):
        return f"{self.name} for {self.project.title}"


class StaticMediaAttachment(models.Model):
    MEDIA_TYPES = (
        ('csv', 'CSV'),
        ('xml', 'XML'),
        ('geojson', 'GeoJSON'),
        ('image', 'Image'),
        ('audio', 'Audio'),
        ('other', 'Other'),
    )

    id = models.CharField(max_length=64, primary_key=True, default=generate_media_id)
    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name='static_media')
    file_name = models.CharField(max_length=255)
    file = models.FileField(upload_to='static_media/%Y/%m/')
    file_type = models.CharField(max_length=16, choices=MEDIA_TYPES, default='csv')
    file_size = models.PositiveBigIntegerField(default=0)
    uploaded_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'munashi_static_media'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.file_name} ({self.file_type}) - {self.project.title}"

