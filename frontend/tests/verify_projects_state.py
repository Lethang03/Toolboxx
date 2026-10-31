import os
import sys
import django

sys.path.insert(0, 'F:/Toolbox/backend')
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from apps.projects.models import Project, FormAsset, FormAssetVersion, ProjectCollaborator

p_count = Project.objects.count()
f_count = FormAsset.objects.count()
v_count = FormAssetVersion.objects.count()
c_count = ProjectCollaborator.objects.count()

print(f"{p_count},{f_count},{v_count},{c_count}")

