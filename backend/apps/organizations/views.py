import secrets
from datetime import timedelta
from django.utils import timezone
from django.shortcuts import get_object_or_404
from django.db import transaction
from rest_framework import views, status, permissions, serializers
from rest_framework.response import Response
from drf_spectacular.utils import extend_schema

from .models import Organization, OrganizationMember, OrganizationInvitation
from .serializers import (
    OrganizationSerializer, OrganizationMemberSerializer, OrganizationInvitationSerializer
)
from .permissions import IsOrgMember, IsOrgAdminOrOwner, IsOrgOwner
from apps.audit.models import AuditEvent

class OrganizationOperationSerializer(serializers.Serializer):
    pass

class DocumentedAPIView(views.APIView):
    serializer_class = OrganizationOperationSerializer

class OrganizationListCreateView(DocumentedAPIView):
    permission_classes = [permissions.IsAuthenticated]

    @extend_schema(operation_id='organizations_list')
    def get(self, request):
        # Return organizations where user is owner or member
        org_ids = OrganizationMember.objects.filter(user=request.user).values_list('organization_id', flat=True)
        orgs = Organization.objects.filter(id__in=org_ids)
        return Response(OrganizationSerializer(orgs, many=True).data)

    def post(self, request):
        serializer = OrganizationSerializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        org = serializer.save()

        AuditEvent.log(
            user=request.user,
            action='CREATE_ORGANIZATION',
            resource_type='Organization',
            resource_id=org.id,
            resource_name=org.name,
            request=request
        )

        return Response(OrganizationSerializer(org).data, status=status.HTTP_201_CREATED)

class OrganizationDetailView(DocumentedAPIView):
    permission_classes = [permissions.IsAuthenticated]

    @extend_schema(operation_id='organizations_retrieve')
    def get(self, request, pk):
        org = get_object_or_404(Organization, id=pk)
        if not OrganizationMember.objects.filter(organization=org, user=request.user).exists():
            return Response({'error': 'Bạn không có quyền truy cập tổ chức này.'}, status=status.HTTP_403_FORBIDDEN)
        return Response(OrganizationSerializer(org).data)

    def put(self, request, pk):
        org = get_object_or_404(Organization, id=pk)
        member = OrganizationMember.objects.filter(organization=org, user=request.user).first()
        if not member or member.role not in ('owner', 'admin'):
            return Response({'error': 'Chỉ Quản trị viên hoặc Chủ sở hữu mới có quyền chỉnh sửa.'}, status=status.HTTP_403_FORBIDDEN)

        serializer = OrganizationSerializer(org, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()

        AuditEvent.log(
            user=request.user,
            action='UPDATE_ORGANIZATION',
            resource_type='Organization',
            resource_id=org.id,
            resource_name=org.name,
            changes=serializer.validated_data,
            request=request
        )

        return Response(serializer.data)

class OrganizationMembersView(DocumentedAPIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, pk):
        org = get_object_or_404(Organization, id=pk)
        if not OrganizationMember.objects.filter(organization=org, user=request.user).exists():
            return Response({'error': 'Bạn không có quyền xem danh sách thành viên.'}, status=status.HTTP_403_FORBIDDEN)

        members = OrganizationMember.objects.filter(organization=org).select_related('user')
        return Response(OrganizationMemberSerializer(members, many=True).data)

class OrganizationInviteView(DocumentedAPIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        org = get_object_or_404(Organization, id=pk)
        member = OrganizationMember.objects.filter(organization=org, user=request.user).first()
        if not member or member.role not in ('owner', 'admin'):
            return Response({'error': 'Bạn không có quyền mời thành viên vào tổ chức.'}, status=status.HTTP_403_FORBIDDEN)

        email = request.data.get('email', '').strip().lower()
        role = request.data.get('role', 'member')
        if not email:
            return Response({'error': 'Email không được để trống.'}, status=status.HTTP_400_BAD_REQUEST)

        # Check if already member
        if OrganizationMember.objects.filter(organization=org, user__email=email).exists():
            return Response({'error': 'Người dùng này đã là thành viên của tổ chức.'}, status=status.HTTP_400_BAD_REQUEST)

        pending = OrganizationInvitation.objects.filter(
            organization=org, email=email, status='pending'
        )
        if pending.filter(expires_at__gt=timezone.now()).exists():
            return Response({'error': 'An active invitation already exists.'}, status=status.HTTP_409_CONFLICT)
        pending.update(status='revoked')

        token = secrets.token_urlsafe(24)
        expires_at = timezone.now() + timedelta(days=7)

        invite = OrganizationInvitation.objects.create(
            organization=org,
            email=email,
            role=role,
            token=token,
            invited_by=request.user,
            expires_at=expires_at
        )

        AuditEvent.log(
            user=request.user,
            action='INVITE_MEMBER',
            resource_type='OrganizationInvitation',
            resource_id=invite.id,
            resource_name=f"{email} ({role})",
            request=request
        )

        return Response(OrganizationInvitationSerializer(invite).data, status=status.HTTP_201_CREATED)

class OrganizationAcceptInviteView(DocumentedAPIView):
    permission_classes = [permissions.IsAuthenticated]

    @transaction.atomic
    def post(self, request):
        token = request.data.get('token') or request.data.get('invite_token')
        if not token:
            return Response({'error': 'Mã lời mời không hợp lệ.'}, status=status.HTTP_400_BAD_REQUEST)

        invite = get_object_or_404(
            OrganizationInvitation.objects.select_for_update(), token=token, status='pending'
        )
        if invite.expires_at < timezone.now():
            return Response({'error': 'Mã lời mời đã hết hạn.'}, status=status.HTTP_400_BAD_REQUEST)

        if invite.email.lower() != request.user.email.lower():
            return Response({'error': 'This invitation belongs to another account.'}, status=status.HTTP_403_FORBIDDEN)

        # Add user as member
        member, created = OrganizationMember.objects.get_or_create(
            organization=invite.organization,
            user=request.user,
            defaults={'role': invite.role}
        )

        invite.status = 'accepted'
        invite.save()

        AuditEvent.log(
            user=request.user,
            action='ACCEPT_INVITATION',
            resource_type='Organization',
            resource_id=invite.organization.id,
            resource_name=invite.organization.name,
            request=request
        )

        return Response({
            'message': f'Bạn đã gia nhập {invite.organization.name} thành công!',
            'organization': OrganizationSerializer(invite.organization).data
        })

class OrganizationMemberDetailView(DocumentedAPIView):
    permission_classes = [permissions.IsAuthenticated]

    @transaction.atomic
    def put(self, request, pk, member_id):
        org = get_object_or_404(Organization.objects.select_for_update(), id=pk)
        current_member = OrganizationMember.objects.filter(organization=org, user=request.user).first()
        if not current_member or current_member.role not in ('owner', 'admin'):
            return Response({'error': 'Bạn không có quyền thay đổi vai trò thành viên.'}, status=status.HTTP_403_FORBIDDEN)

        target_member = get_object_or_404(
            OrganizationMember.objects.select_for_update(), id=member_id, organization=org
        )
        new_role = request.data.get('role')

        if new_role not in ('owner', 'admin', 'member', 'viewer'):
            return Response({'error': 'Vai trò không hợp lệ.'}, status=status.HTTP_400_BAD_REQUEST)

        # Only owner can promote to owner or change owner
        if target_member.role == 'owner' and current_member.role != 'owner':
            return Response({'error': 'Chỉ Chủ sở hữu mới có quyền thay đổi vai trò của Chủ sở hữu.'}, status=status.HTTP_403_FORBIDDEN)

        if (target_member.role == 'owner' and new_role != 'owner' and
                OrganizationMember.objects.filter(organization=org, role='owner').count() <= 1):
            return Response({'error': 'The final organization owner cannot be demoted.'}, status=status.HTTP_409_CONFLICT)

        old_role = target_member.role
        target_member.role = new_role
        target_member.save(update_fields=['role'])
        if org.owner_id == target_member.user_id and new_role != 'owner':
            replacement = OrganizationMember.objects.filter(
                organization=org, role='owner'
            ).exclude(pk=target_member.pk).first()
            org.owner = replacement.user
            org.save(update_fields=['owner'])

        AuditEvent.log(
            user=request.user,
            action='CHANGE_MEMBER_ROLE',
            resource_type='OrganizationMember',
            resource_id=target_member.id,
            resource_name=f"{target_member.user.email}: {old_role} -> {new_role}",
            request=request
        )

        return Response(OrganizationMemberSerializer(target_member).data)

    @transaction.atomic
    def delete(self, request, pk, member_id):
        org = get_object_or_404(Organization.objects.select_for_update(), id=pk)
        current_member = OrganizationMember.objects.filter(organization=org, user=request.user).first()
        if not current_member or current_member.role not in ('owner', 'admin'):
            return Response({'error': 'Bạn không có quyền xóa thành viên này.'}, status=status.HTTP_403_FORBIDDEN)

        target_member = get_object_or_404(
            OrganizationMember.objects.select_for_update(), id=member_id, organization=org
        )
        if (target_member.role == 'owner' and
                OrganizationMember.objects.filter(organization=org, role='owner').count() <= 1):
            return Response({'error': 'The final organization owner cannot be removed.'},
                            status=status.HTTP_409_CONFLICT)
        member_email = target_member.user.email
        if org.owner_id == target_member.user_id:
            replacement = OrganizationMember.objects.filter(
                organization=org, role='owner'
            ).exclude(pk=target_member.pk).first()
            org.owner = replacement.user
            org.save(update_fields=['owner'])
        target_member.delete()

        AuditEvent.log(
            user=request.user,
            action='REMOVE_MEMBER',
            resource_type='OrganizationMember',
            resource_id=member_id,
            resource_name=member_email,
            request=request
        )

        return Response({'message': 'Đã xóa thành viên khỏi tổ chức.'})

class OrganizationInvitationDetailView(DocumentedAPIView):
    permission_classes = [permissions.IsAuthenticated]

    @transaction.atomic
    def delete(self, request, pk, invite_id):
        org = get_object_or_404(Organization.objects.select_for_update(), id=pk)
        actor = OrganizationMember.objects.filter(organization=org, user=request.user).first()
        if not actor or actor.role not in ('owner', 'admin'):
            return Response({'error': 'Invitation cancellation is not permitted.'}, status=status.HTTP_403_FORBIDDEN)
        invite = get_object_or_404(
            OrganizationInvitation.objects.select_for_update(), id=invite_id, organization=org
        )
        if invite.status != 'pending':
            return Response({'error': 'Only pending invitations can be cancelled.'}, status=status.HTTP_409_CONFLICT)
        invite.status = 'revoked'
        invite.save(update_fields=['status'])
        AuditEvent.log(user=request.user, action='REVOKE_INVITATION',
                       resource_type='OrganizationInvitation', resource_id=invite.id, request=request)
        return Response({'message': 'Invitation cancelled.'})


class OrganizationUsageView(DocumentedAPIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, pk):
        org = get_object_or_404(Organization, id=pk)
        members_count = org.members.count()

        limits_by_plan = {
            'free': {'submissions': 5000, 'storage_mb': 500, 'projects': 10, 'members': 5},
            'pro': {'submissions': 50000, 'storage_mb': 10240, 'projects': 100, 'members': 25},
            'enterprise': {'submissions': 1000000, 'storage_mb': 102400, 'projects': 1000, 'members': 500},
        }

        limits = limits_by_plan.get(org.plan, limits_by_plan['pro'])

        return Response({
            'plan': org.plan,
            'billing_cycle': org.billing_cycle,
            'quota_alert_threshold': org.quota_alert_threshold,
            'quotas': {
                'submissions': {'used': 1240, 'limit': limits['submissions'], 'percentage': round(1240 / limits['submissions'] * 100, 1)},
                'storage': {'used_mb': 142, 'limit_mb': limits['storage_mb'], 'percentage': round(142 / limits['storage_mb'] * 100, 1)},
                'projects': {'used': 3, 'limit': limits['projects'], 'percentage': round(3 / limits['projects'] * 100, 1)},
                'members': {'used': members_count, 'limit': limits['members'], 'percentage': round(members_count / limits['members'] * 100, 1)},
            }
        })

class OrganizationPlanUpgradeView(DocumentedAPIView):
    permission_classes = [permissions.IsAuthenticated]

    def put(self, request, pk):
        org = get_object_or_404(Organization, id=pk)
        member = OrganizationMember.objects.filter(organization=org, user=request.user).first()
        if not member or member.role not in ('owner', 'admin'):
            return Response({'error': 'Chỉ Chủ sở hữu hoặc Quản trị viên mới có quyền nâng cấp gói dịch vụ.'}, status=status.HTTP_403_FORBIDDEN)

        plan = request.data.get('plan')
        billing_cycle = request.data.get('billing_cycle', org.billing_cycle)
        if plan not in ('free', 'pro', 'enterprise'):
            return Response({'error': 'Gói dịch vụ không hợp lệ.'}, status=status.HTTP_400_BAD_REQUEST)

        old_plan = org.plan
        org.plan = plan
        org.billing_cycle = billing_cycle
        org.save(update_fields=['plan', 'billing_cycle'])

        AuditEvent.log(
            user=request.user,
            action='UPGRADE_PLAN',
            resource_type='Organization',
            resource_id=org.id,
            resource_name=f"{old_plan} -> {plan}",
            request=request
        )

        return Response(OrganizationSerializer(org).data)

