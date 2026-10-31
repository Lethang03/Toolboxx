import hashlib
import json
from django.db import migrations, models

def backfill(apps, schema_editor):
    Version = apps.get_model('projects', 'FormAssetVersion')
    for item in Version.objects.all().iterator():
        canonical = json.dumps(item.schema_snapshot, sort_keys=True, separators=(',', ':'), ensure_ascii=False)
        item.schema_checksum = hashlib.sha256(canonical.encode('utf-8')).hexdigest()
        item.save(update_fields=['schema_checksum'])

class Migration(migrations.Migration):
    dependencies = [('projects', '0001_initial')]
    operations = [
        migrations.AddField(model_name='formassetversion', name='schema_checksum', field=models.CharField(db_index=True, default='', editable=False, max_length=64)),
        migrations.RunPython(backfill, migrations.RunPython.noop),
        migrations.AddConstraint(model_name='formassetversion', constraint=models.UniqueConstraint(fields=('form_asset', 'version_tag'), name='unique_form_version_tag')),
    ]
