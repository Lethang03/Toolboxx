import os
import sys
import django

sys.path.insert(0, 'F:/Toolbox/backend')
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from apps.authentication.models import User
from apps.organizations.models import Organization
from apps.audit.models import AuditEvent

user_count = User.objects.count()
org_count = Organization.objects.count()
audit_count = AuditEvent.objects.count()

print(f"{user_count},{org_count},{audit_count}")

