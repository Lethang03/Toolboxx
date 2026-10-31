from rest_framework import permissions
from .models import OrganizationMember, Organization

class IsOrgMember(permissions.BasePermission):
    """Allows access only to authenticated members of the organization."""
    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        org_id = view.kwargs.get('org_id') or view.kwargs.get('pk')
        if not org_id:
            return True
        return OrganizationMember.objects.filter(organization_id=org_id, user=request.user).exists()

class IsOrgAdminOrOwner(permissions.BasePermission):
    """Allows access only to admins or owners of the organization."""
    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        org_id = view.kwargs.get('org_id') or view.kwargs.get('pk')
        if not org_id:
            return True
        member = OrganizationMember.objects.filter(organization_id=org_id, user=request.user).first()
        return member is not None and member.role in ('owner', 'admin')

class IsOrgOwner(permissions.BasePermission):
    """Allows access only to the organization owner."""
    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        org_id = view.kwargs.get('org_id') or view.kwargs.get('pk')
        if not org_id:
            return True
        org = Organization.objects.filter(id=org_id).first()
        return org is not None and org.owner_id == request.user.id

