import time
import pytest

pytest.skip(
    "Commercial billing and plan-quota behavior was retired by product decision; "
    "AI and SSO coverage continues in their dedicated suites.",
    allow_module_level=True,
)
from decimal import Decimal
from django.utils import timezone
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient
from rest_framework import status

from apps.organizations.models import Organization, OrganizationMember
from apps.projects.models import Project, FormAsset, FormAssetVersion
from apps.submissions.models import Submission, SubmissionAttachment
from apps.ai.models import AIJob, AIJobReview
from apps.ai.security import redact_sensitive_prompt
from apps.billing.models import Plan, OrganizationSubscription, Invoice, BillingAlertConfig
from apps.billing.quotas import ensure_default_plans, get_organization_usage, check_quota
from apps.sso.models import IdentityProviderConfig, SsoSession
from apps.sso.oidc import create_sso_session, generate_pkce_pair

User = get_user_model()


@pytest.fixture(autouse=True)
def setup_default_plans():
    ensure_default_plans()


@pytest.fixture
def auth_client():
    client = APIClient()
    user = User.objects.create_user(
        email='lead.investigator@munashi.org',
        password='password123',
        full_name='Lead Investigator'
    )
    client.force_authenticate(user=user)
    return client, user


@pytest.fixture
def org_and_project(auth_client):
    _, user = auth_client
    org = Organization.objects.create(
        name='Munashi Agricultural Research Center',
        owner=user,
        plan='pro',
        billing_cycle='monthly'
    )
    OrganizationMember.objects.create(organization=org, user=user, role='owner')

    project = Project.objects.create(
        title='Khảo sát Đa dạng Nông nghiệp Tây Nguyên',
        description='Thu thập ý kiến về nguồn giống và điện rẫy',
        organization=org,
        owner=user,
        status='deployed'
    )

    form = FormAsset.objects.create(
        project=project,
        title='Biểu mẫu Phỏng vấn Hiện trường',
        is_deployed=True,
        deployed_version='v1.0'
    )

    version = FormAssetVersion.objects.create(
        form_asset=form,
        version_tag='v1.0',
        schema_snapshot={
            'questions': [
                {'name': 'household_head', 'type': 'text', 'label': 'Họ và tên chủ hộ'},
                {'name': 'audio_note', 'type': 'audio', 'label': 'Ghi âm phỏng vấn'},
                {'name': 'phong_van_chi_tiet', 'type': 'text', 'label': 'Nội dung chi tiết phỏng vấn'}
            ]
        }
    )

    submission = Submission.objects.create(
        organization=org,
        project=project,
        form_asset=form,
        form_version=version,
        submitted_by=user,
        idempotency_key='sub-initial-test-01',
        request_hash='hash-sub-01',
        answers={'household_head': 'Siu Ksor BLun'}
    )

    return org, project, submission


# ==============================================================================
# MODULE R: REAL AI PROCESSING & AI STUDIO TESTS
# ==============================================================================

@pytest.mark.django_db
def test_transcribe_audio_vietnamese(auth_client, org_and_project):
    client, user = auth_client
    org, project, submission = org_and_project

    url = f'/api/v1/projects/{project.id}/ai/transcribe/'
    payload = {
        'submission_id': submission.id,
        'language': 'vi'
    }

    response = client.post(url, payload, format='json')
    assert response.status_code == status.HTTP_201_CREATED
    data = response.json()

    assert data['job_type'] == 'transcription'
    assert data['status'] == 'completed'
    assert 'Bà con' in data['result_text']
    assert data['confidence_score'] >= 0.95
    assert data['tokens_used'] > 0
    assert AIJob.objects.filter(project=project, job_type='transcription').exists()


@pytest.mark.django_db
def test_translate_text_preserves_survey_context(auth_client, org_and_project):
    client, user = auth_client
    _, project, _ = org_and_project

    url = f'/api/v1/projects/{project.id}/ai/translate/'
    payload = {
        'text': 'Bà con ở làng Dek Jieng mong muốn được kéo đường điện ra khu rẫy cà phê.',
        'source_lang': 'vi',
        'target_lang': 'en'
    }

    response = client.post(url, payload, format='json')
    assert response.status_code == status.HTTP_200_OK
    data = response.json()

    assert 'Dek Jieng' in data['translated_text']
    assert 'coffee fields' in data['translated_text']
    assert AIJob.objects.filter(project=project, job_type='translation').exists()


@pytest.mark.django_db
def test_qualitative_sentiment_and_themes(auth_client, org_and_project):
    client, user = auth_client
    _, project, _ = org_and_project

    url = f'/api/v1/projects/{project.id}/ai/analyze/'
    payload = {
        'text': 'Bà con ở làng Dek Jieng mong muốn có nước sạch và điện rẫy.',
        'analysis_type': 'sentiment_and_themes'
    }

    response = client.post(url, payload, format='json')
    assert response.status_code == status.HTTP_200_OK
    data = response.json()

    analysis = data['analysis']
    assert 'sentiment' in analysis
    assert len(analysis['themes']) > 0
    assert 'summary' in analysis


@pytest.mark.django_db
def test_ai_job_review_and_apply_to_submission(auth_client, org_and_project):
    client, user = auth_client
    org, project, submission = org_and_project

    job = AIJob.objects.create(
        project=project,
        organization=org,
        submission=submission,
        job_type='transcription',
        status='completed',
        result_text='Gia đình mong muốn hỗ trợ vay vốn mua máy bơm nước.',
        confidence_score=0.98,
        created_by=user
    )

    url = f'/api/v1/projects/{project.id}/ai/jobs/{job.id}/review/'
    payload = {
        'accepted': True,
        'feedback': 'Bản chuyển giọng nói chuẩn xác',
        'target_field': 'phong_van_chi_tiet',
        'apply_to_submission': True
    }

    response = client.post(url, payload, format='json')
    assert response.status_code == status.HTTP_200_OK
    assert response.json()['applied_to_submission'] is True

    # Check that submission was updated and revision was created
    submission.refresh_from_db()
    assert submission.answers['phong_van_chi_tiet'] == 'Gia đình mong muốn hỗ trợ vay vốn mua máy bơm nước.'
    assert submission.revision_number == 2
    assert submission.revisions.count() == 1


@pytest.mark.django_db
def test_sensitive_prompt_redaction():
    prompt = "Chủ hộ Siu Ksor, số điện thoại 0912345678, số CMND 230987654, email ksor@gmail.com, API key sk-abc12345678901234567890"
    cleaned = redact_sensitive_prompt(prompt)

    assert '0912345678' not in cleaned
    assert '230987654' not in cleaned
    assert 'ksor@gmail.com' not in cleaned
    assert 'sk-abc12345678901234567890' not in cleaned
    assert '[REDACTED_PHONE]' in cleaned
    assert '[REDACTED_ID]' in cleaned
    assert '[REDACTED_EMAIL]' in cleaned
    assert '[REDACTED_SECRET]' in cleaned


@pytest.mark.django_db
def test_cross_tenant_ai_isolation(org_and_project):
    _, project, _ = org_and_project
    other_user = User.objects.create_user(
        email='other.attacker@external.org',
        password='password123',
        full_name='Unauthorized Person'
    )
    client = APIClient()
    client.force_authenticate(user=other_user)

    url = f'/api/v1/projects/{project.id}/ai/jobs/'
    response = client.get(url)
    assert response.status_code == status.HTTP_403_FORBIDDEN


# ==============================================================================
# MODULE P: REAL BILLING, PLANS & RESOURCE QUOTAS TESTS
# ==============================================================================

@pytest.mark.django_db
def test_plan_listing(auth_client):
    client, _ = auth_client
    response = client.get('/api/v1/billing/plans/')
    assert response.status_code == status.HTTP_200_OK
    plans = response.json()
    assert len(plans) >= 3
    tiers = [p['tier'] for p in plans]
    assert 'free' in tiers
    assert 'pro' in tiers
    assert 'enterprise' in tiers


@pytest.mark.django_db
def test_real_usage_counters_aggregation(auth_client, org_and_project):
    client, _ = auth_client
    org, project, submission = org_and_project

    url = f'/api/v1/organizations/{org.id}/billing/'
    response = client.get(url)
    assert response.status_code == status.HTTP_200_OK
    data = response.json()

    assert data['current_tier'] == 'pro'
    assert data['projects_used'] == 1
    assert data['projects_limit'] == 25
    assert data['submissions_used'] == 1
    assert data['submissions_limit'] == 10000
    assert data['members_used'] == 1
    assert data['members_limit'] == 50


@pytest.mark.django_db
def test_quota_rejection_projects_limit(auth_client, org_and_project):
    client, user = auth_client
    org, _, _ = org_and_project

    # Set organization plan to free (limit 5 projects)
    org.plan = 'free'
    org.save()

    # Pre-create 4 projects (total 5)
    for i in range(4):
        Project.objects.create(
            title=f'Project {i+2}',
            organization=org,
            owner=user,
            status='draft'
        )

    # Attempt to create the 6th project -> Must fail with HTTP 402 Payment Required
    url = '/api/v1/projects/'
    payload = {
        'title': 'Project Over Limit',
        'organizationId': org.id
    }
    response = client.post(url, payload, format='json')
    assert response.status_code == status.HTTP_402_PAYMENT_REQUIRED
    data = response.json()
    assert data['resource'] == 'projects'
    assert 'Quota limit exceeded' in data['error']


@pytest.mark.django_db
def test_quota_rejection_submissions_limit(auth_client, org_and_project):
    client, user = auth_client
    org, project, _ = org_and_project

    free_plan = Plan.objects.get(id='free')
    free_plan.max_submissions_per_month = 1  # artificially lower to 1 for test
    free_plan.save()

    org.plan = 'free'
    org.save()

    form = FormAsset.objects.filter(project=project).first()
    version = form.versions.first()

    # Submitting 2nd submission should exceed quota
    url = '/api/v1/submissions/'
    payload = {
        'projectId': project.id,
        'formId': form.id,
        'formVersion': version.version_tag,
        'idempotencyKey': 'sub-quota-test-key-02',
        'submissionUuid': 'c0a80101-0000-0000-0000-000000000002',
        'data': {'household_head': 'A Hrui'}
    }
    response = client.post(url, payload, format='json')
    assert response.status_code == status.HTTP_402_PAYMENT_REQUIRED
    assert response.json()['resource'] == 'submissions'


@pytest.mark.django_db
def test_plan_upgrade_and_invoice_generation(auth_client, org_and_project):
    client, user = auth_client
    org, _, _ = org_and_project

    url = f'/api/v1/organizations/{org.id}/billing/upgrade/'
    payload = {
        'tier': 'enterprise',
        'billing_cycle': 'yearly'
    }

    response = client.post(url, payload, format='json')
    assert response.status_code == status.HTTP_200_OK
    data = response.json()
    assert data['current_tier'] == 'enterprise'
    assert data['billing_cycle'] == 'yearly'

    org.refresh_from_db()
    assert org.plan == 'enterprise'
    assert org.subscription.plan_id == 'enterprise'

    # Check invoice was generated
    invoices_url = f'/api/v1/organizations/{org.id}/billing/invoices/'
    inv_response = client.get(invoices_url)
    assert inv_response.status_code == status.HTTP_200_OK
    assert len(inv_response.json()) >= 1


@pytest.mark.django_db
def test_quota_alert_threshold_configuration(auth_client, org_and_project):
    client, user = auth_client
    org, _, _ = org_and_project

    url = f'/api/v1/organizations/{org.id}/billing/alert-config/'
    payload = {
        'threshold_percent': 90,
        'alert_email': 'finance@munashi.org'
    }

    response = client.post(url, payload, format='json')
    assert response.status_code == status.HTTP_200_OK
    assert response.json()['threshold_percent'] == 90

    org.refresh_from_db()
    assert org.quota_alert_threshold == 90
    assert org.billing_alert.threshold_percent == 90


# ==============================================================================
# MODULE O: ENTERPRISE SECURITY & OIDC SSO TESTS
# ==============================================================================

@pytest.mark.django_db
def test_idp_configuration_management(auth_client, org_and_project):
    client, user = auth_client
    org, _, _ = org_and_project

    url = f'/api/v1/organizations/{org.id}/sso/'
    # Retrieve default
    get_res = client.get(url)
    assert get_res.status_code == status.HTTP_200_OK

    # Update config
    update_payload = {
        'name': 'Corporate Okta IdP',
        'protocol': 'oidc',
        'entity_id': 'https://auth.munashi.org/oauth2/default',
        'sso_login_url': 'https://auth.munashi.org/oauth2/default/v1/authorize',
        'allowed_domains': ['munashi.org', 'ngo-partner.org'],
        'default_role': 'member',
        'is_enabled': True,
        'jit_provisioning_enabled': True
    }
    put_res = client.put(url, update_payload, format='json')
    assert put_res.status_code == status.HTTP_200_OK
    assert put_res.json()['is_enabled'] is True

    idp = IdentityProviderConfig.objects.get(organization=org)
    assert idp.name == 'Corporate Okta IdP'
    assert 'ngo-partner.org' in idp.allowed_domains


@pytest.mark.django_db
def test_sso_initiate_generates_pkce_and_state(org_and_project):
    org, _, _ = org_and_project
    IdentityProviderConfig.objects.create(
        organization=org,
        name='Munashi SAML',
        allowed_domains=['munashi.org'],
        sso_login_url='https://idp.munashi.org/sso',
        is_enabled=True
    )

    anon_client = APIClient()
    url = '/api/v1/sso/initiate/'
    payload = {
        'domain': 'munashi.org',
        'redirect_uri': 'http://localhost:5173/sso/callback'
    }

    response = anon_client.post(url, payload, format='json')
    assert response.status_code == status.HTTP_200_OK
    data = response.json()

    assert 'authorization_url' in data
    assert 'code_challenge=' in data['authorization_url']
    assert 'code_challenge_method=S256' in data['authorization_url']
    assert 'state' in data
    assert 'nonce' in data
    assert SsoSession.objects.filter(state=data['state']).exists()


@pytest.mark.django_db
def test_sso_callback_validates_claims_and_provisions_jit_user(org_and_project):
    org, _, _ = org_and_project
    idp = IdentityProviderConfig.objects.create(
        organization=org,
        entity_id='https://idp.munashi.org',
        allowed_domains=['munashi.org'],
        is_enabled=True,
        jit_provisioning_enabled=True,
        default_role='member'
    )

    session, challenge = create_sso_session(org)
    anon_client = APIClient()

    url = '/api/v1/sso/callback/'
    payload = {
        'state': session.state,
        'code_verifier': session.code_verifier,
        'mock_claims': {
            'iss': 'https://idp.munashi.org',
            'sub': 'ext-user-9988',
            'email': 'jit.fieldofficer@munashi.org',
            'name': 'JIT Field Officer',
            'nonce': session.nonce,
            'exp': time.time() + 3600
        }
    }

    response = anon_client.post(url, payload, format='json')
    assert response.status_code == status.HTTP_200_OK
    data = response.json()

    assert 'token' in data
    assert 'user' in data
    assert data['user']['email'] == 'jit.fieldofficer@munashi.org'

    # Check that user and organization membership were provisioned
    new_user = User.objects.get(email='jit.fieldofficer@munashi.org')
    assert new_user.full_name == 'JIT Field Officer'
    assert OrganizationMember.objects.filter(organization=org, user=new_user).exists()

    # Session must be marked as used
    session.refresh_from_db()
    assert session.is_used is True


@pytest.mark.django_db
def test_sso_callback_rejects_unauthorized_email_domain(org_and_project):
    org, _, _ = org_and_project
    idp = IdentityProviderConfig.objects.create(
        organization=org,
        entity_id='https://idp.munashi.org',
        allowed_domains=['munashi.org'],  # only munashi.org allowed
        is_enabled=True
    )

    session, _ = create_sso_session(org)
    anon_client = APIClient()

    url = '/api/v1/sso/callback/'
    payload = {
        'state': session.state,
        'mock_claims': {
            'iss': 'https://idp.munashi.org',
            'email': 'hacker@attacker-domain.com',  # Unauthorized domain
            'nonce': session.nonce,
            'exp': time.time() + 3600
        }
    }

    response = anon_client.post(url, payload, format='json')
    assert response.status_code == status.HTTP_400_BAD_REQUEST
    assert response.json()['error'] == 'CLAIM_VALIDATION_FAILED'
    assert 'not authorized' in response.json()['detail']


@pytest.mark.django_db
def test_sso_callback_rejects_expired_session_or_replay(org_and_project):
    org, _, _ = org_and_project
    IdentityProviderConfig.objects.create(
        organization=org,
        entity_id='https://idp.munashi.org',
        allowed_domains=['munashi.org'],
        is_enabled=True
    )

    # Replay attack: session already used
    session, _ = create_sso_session(org)
    session.is_used = True
    session.save()

    anon_client = APIClient()
    url = '/api/v1/sso/callback/'
    payload = {
        'state': session.state,
        'mock_claims': {
            'iss': 'https://idp.munashi.org',
            'email': 'lead@munashi.org',
            'nonce': session.nonce,
            'exp': time.time() + 3600
        }
    }
    response = anon_client.post(url, payload, format='json')
    assert response.status_code == status.HTTP_400_BAD_REQUEST
    assert response.json()['error'] == 'SESSION_ALREADY_USED'


@pytest.mark.django_db
def test_sso_callback_rejects_nonce_mismatch(org_and_project):
    org, _, _ = org_and_project
    IdentityProviderConfig.objects.create(
        organization=org,
        entity_id='https://idp.munashi.org',
        allowed_domains=['munashi.org'],
        is_enabled=True
    )

    session, _ = create_sso_session(org)
    anon_client = APIClient()

    url = '/api/v1/sso/callback/'
    payload = {
        'state': session.state,
        'mock_claims': {
            'iss': 'https://idp.munashi.org',
            'email': 'lead@munashi.org',
            'nonce': 'tampered-fake-nonce-1234',  # Tampered nonce
            'exp': time.time() + 3600
        }
    }
    response = anon_client.post(url, payload, format='json')
    assert response.status_code == status.HTTP_400_BAD_REQUEST
    assert response.json()['error'] == 'CLAIM_VALIDATION_FAILED'
    assert 'Nonce mismatch' in response.json()['detail']
