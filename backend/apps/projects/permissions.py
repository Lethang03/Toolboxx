from django.db.models import Q
from rest_framework.exceptions import PermissionDenied
from .models import Project, ProjectCollaborator
from apps.organizations.models import OrganizationMember

READ_ROLES = {'admin', 'editor', 'enumerator', 'viewer'}
EDIT_ROLES = {'admin', 'editor'}
MANAGE_ROLES = {'admin'}

def project_role(user, project):
    if user.is_superuser or project.owner_id == user.id:
        return 'owner'
    collaborator = ProjectCollaborator.objects.filter(project=project, user=user).first()
    if collaborator:
        return collaborator.role
    membership = OrganizationMember.objects.filter(organization=project.organization, user=user).first()
    if membership and membership.role in {'owner', 'admin'}:
        return 'org_admin'
    return None

def require_project_access(user, project, action='read'):
    role = project_role(user, project)
    allowed = {
        'read': READ_ROLES | {'owner', 'org_admin'},
        'edit': EDIT_ROLES | {'owner', 'org_admin'},
        'manage': MANAGE_ROLES | {'owner', 'org_admin'},
        'owner': {'owner'},
    }[action]
    if role not in allowed:
        raise PermissionDenied('You do not have permission for this project operation.')
    return project

def projects_visible_to(user):
    if user.is_superuser:
        return Project.objects.all()
    return Project.objects.filter(
        Q(owner=user) | Q(collaborators__user=user) | Q(organization__members__user=user)
    ).distinct()
