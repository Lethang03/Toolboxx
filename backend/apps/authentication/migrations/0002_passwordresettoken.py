from django.db import migrations, models
import django.db.models.deletion
import apps.authentication.models

class Migration(migrations.Migration):
    dependencies = [('authentication', '0001_initial')]
    operations = [migrations.CreateModel(
        name='PasswordResetToken',
        fields=[
            ('id', models.CharField(default=apps.authentication.models.generate_reset_id, max_length=64, primary_key=True, serialize=False)),
            ('token_hash', models.CharField(db_index=True, max_length=64, unique=True)),
            ('expires_at', models.DateTimeField(db_index=True)),
            ('consumed_at', models.DateTimeField(blank=True, null=True)),
            ('created_at', models.DateTimeField(auto_now_add=True)),
            ('user', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='password_reset_tokens', to='authentication.user')),
        ],
        options={'db_table': 'munashi_password_reset_tokens', 'ordering': ['-created_at']},
    )]
