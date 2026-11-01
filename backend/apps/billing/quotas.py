from decimal import Decimal
from django.utils import timezone
from django.db.models import Sum
from rest_framework.exceptions import APIException
from rest_framework import status

from apps.projects.models import Project
from apps.submissions.models import Submission, SubmissionAttachment
from apps.organizations.models import OrganizationMember
from .models import Plan, OrganizationSubscription


DEFAULT_PLANS = [
    {
        'id': 'free',
        'tier': 'free',
        'name': 'Community Free',
        'price_monthly': Decimal('0.00'),
        'price_yearly': Decimal('0.00'),
        'max_projects': 5,
        'max_submissions_per_month': 1000,
        'max_storage_bytes': 1024 * 1024 * 1024,  # 1 GB
        'max_members': 3,
        'features': ['1,000 submissions/month', '1 GB media storage', 'Up to 5 active projects', '3 team members', 'Community support']
    },
    {
        'id': 'pro',
        'tier': 'pro',
        'name': 'Non-Profit Pro',
        'price_monthly': Decimal('49.00'),
        'price_yearly': Decimal('470.00'),
        'max_projects': 25,
        'max_submissions_per_month': 10000,
        'max_storage_bytes': 10 * 1024 * 1024 * 1024,  # 10 GB
        'max_members': 50,
        'features': ['10,000 submissions/month', '10 GB media storage', 'Up to 25 active projects', '50 team members', 'AI Studio & Qualitative analysis', 'Priority support']
    },
    {
        'id': 'enterprise',
        'tier': 'enterprise',
        'name': 'Enterprise Dedicated',
        'price_monthly': Decimal('299.00'),
        'price_yearly': Decimal('2870.00'),
        'max_projects': 200,
        'max_submissions_per_month': 100000,
        'max_storage_bytes': 100 * 1024 * 1024 * 1024,  # 100 GB
        'max_members': 500,
        'features': ['100,000 submissions/month', '100 GB media storage', 'Up to 200 active projects', '500 team members', 'Unlimited AI Studio', 'SAML 2.0 / OIDC SSO', 'Dedicated SLA 99.9%']
    }
]


def ensure_default_plans():
    for plan_data in DEFAULT_PLANS:
        Plan.objects.get_or_create(
            id=plan_data['id'],
            defaults=plan_data
        )


class QuotaExceededException(APIException):
    status_code = status.HTTP_402_PAYMENT_REQUIRED
    default_code = 'quota_exceeded'

    def __init__(self, detail=None, code=None):
        if detail is None:
            detail = {
                'error': 'QuotaExceeded',
                'detail': 'Your organization has reached its plan limit for this resource. Please upgrade to continue.'
            }
        super().__init__(detail, code)


def get_organization_plan(org):
    ensure_default_plans()
    sub = getattr(org, 'subscription', None)
    if sub and sub.plan:
        return sub.plan
    # Fallback to org.plan string
    plan_tier = getattr(org, 'plan', 'free')
    plan = Plan.objects.filter(tier=plan_tier).first()
    if not plan:
        plan = Plan.objects.get(id='free')
    return plan


def get_organization_usage(org):
    now = timezone.now()
    start_of_month = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)

    projects_count = Project.objects.filter(organization=org).count()
    submissions_count = Submission.objects.filter(
        organization=org,
        submitted_at__gte=start_of_month
    ).count()
    storage_bytes = SubmissionAttachment.objects.filter(
        submission__organization=org,
        is_deleted=False
    ).aggregate(total=Sum('file_size'))['total'] or 0
    members_count = OrganizationMember.objects.filter(organization=org).count()

    plan = get_organization_plan(org)

    return {
        'plan': plan,
        'projects_used': projects_count,
        'projects_limit': plan.max_projects,
        'submissions_used': submissions_count,
        'submissions_limit': plan.max_submissions_per_month,
        'storage_used_bytes': storage_bytes,
        'storage_used_mb': round(storage_bytes / (1024 * 1024), 2),
        'storage_limit_bytes': plan.max_storage_bytes,
        'storage_limit_mb': round(plan.max_storage_bytes / (1024 * 1024), 2),
        'members_used': members_count,
        'members_limit': plan.max_members,
    }


def check_quota(org, resource_type: str, delta: int = 1):
    usage = get_organization_usage(org)
    plan = usage['plan']

    if resource_type == 'projects':
        current = usage['projects_used']
        limit = plan.max_projects
    elif resource_type == 'submissions':
        current = usage['submissions_used']
        limit = plan.max_submissions_per_month
    elif resource_type == 'storage':
        current = usage['storage_used_bytes']
        limit = plan.max_storage_bytes
    elif resource_type == 'members':
        current = usage['members_used']
        limit = plan.max_members
    else:
        return True, {'resource': resource_type, 'status': 'untracked'}

    if current + delta > limit:
        return False, {
            'resource': resource_type,
            'current': current,
            'limit': limit,
            'requested': current + delta,
            'plan': plan.tier,
            'error': f"Quota limit exceeded for {resource_type}. Current: {current}, Limit: {limit}."
        }

    return True, {
        'resource': resource_type,
        'current': current,
        'limit': limit,
        'remaining': limit - (current + delta),
        'plan': plan.tier
    }
