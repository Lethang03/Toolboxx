from django.urls import path
from .views import (
    OrganizationListCreateView, OrganizationDetailView, 
    OrganizationMembersView, OrganizationInviteView, 
    OrganizationAcceptInviteView, OrganizationMemberDetailView,
    OrganizationUsageView, OrganizationPlanUpgradeView, OrganizationInvitationDetailView
)

urlpatterns = [
    path('', OrganizationListCreateView.as_view(), name='org-list-create'),
    path('invitations/accept/', OrganizationAcceptInviteView.as_view(), name='org-accept-invite'),
    path('<str:pk>/', OrganizationDetailView.as_view(), name='org-detail'),
    path('<str:pk>/members/', OrganizationMembersView.as_view(), name='org-members'),
    path('<str:pk>/members/invite/', OrganizationInviteView.as_view(), name='org-invite'),
    path('<str:pk>/invitations/<str:invite_id>/', OrganizationInvitationDetailView.as_view(), name='org-invite-detail'),
    path('<str:pk>/members/<str:member_id>/', OrganizationMemberDetailView.as_view(), name='org-member-detail'),
    path('<str:pk>/usage/', OrganizationUsageView.as_view(), name='org-usage'),
    path('<str:pk>/plan/', OrganizationPlanUpgradeView.as_view(), name='org-plan-upgrade'),
]

