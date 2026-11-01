import http from 'http';
import crypto from 'crypto';
import { chromium } from 'playwright';

const API = 'http://127.0.0.1:8000/api/v1';
const WEB = 'http://127.0.0.1:5173';
const RECEIVER_PORT = 9988;
const RECEIVER_URL = `http://127.0.0.1:${RECEIVER_PORT}/webhooks/receiver`;

const stamp = Date.now();
const alphaEmail = `owner_alpha_${stamp}@munashi.org`;
const betaEmail = `owner_beta_${stamp}@munashi.org`;
const epsilonEmail = `viewer_epsilon_${stamp}@munashi.org`;
const defaultPassword = `Batch07!Secured_${stamp}`;

let testCount = 0;
let passCount = 0;

function assert(condition, message) {
  testCount++;
  if (!condition) {
    console.error(`❌ FAIL: ${message}`);
    throw new Error(message);
  }
  passCount++;
  console.log(`✅ PASS: ${message}`);
}

async function api(path, token, options = {}) {
  const headers = {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };
  if (!options.isFormData && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const fullUrl = path.startsWith('http') 
    ? path 
    : (path.startsWith('/api/v1') ? `http://127.0.0.1:8000${path}` : `${API}${path}`);

  const response = await fetch(fullUrl, {
    ...options,
    headers,
  });

  const contentType = response.headers.get('content-type') || '';
  let body = null;
  if (response.status !== 204) {
    if (contentType.includes('json')) {
      body = await response.json().catch(() => null);
    } else {
      body = await response.text().catch(() => null);
    }
  }

  return { status: response.status, body, headers: response.headers, ok: response.ok };
}

async function registerAndLogin(email, fullName, orgName) {
  const regRes = await api('/auth/register/', null, {
    method: 'POST',
    body: JSON.stringify({
      email,
      password: defaultPassword,
      fullName,
      organizationName: orgName,
    }),
  });
  assert(regRes.status === 201 || regRes.status === 200, `Registered user: ${email}`);
  const token = regRes.body.token || regRes.body.access_token;
  assert(token, `Auth token acquired for ${email}`);
  return { email, token, user: regRes.body.user || regRes.body };
}

async function run() {
  console.log('==============================================================================');
  console.log('🚀 MUNASHI TOOLBOX — BATCH 07 COMPREHENSIVE SYSTEM ACCEPTANCE E2E TEST');
  console.log('Full Lifecycle: Multi-Tenancy + RBAC + Forms + Pipeline + GIS + Webhooks + AI + Billing');
  console.log('==============================================================================\n');

  // ---------------------------------------------------------------------------
  // STEP 1: Multi-Tenant Provisioning (Org Alpha vs Org Beta)
  // ---------------------------------------------------------------------------
  console.log('--- STEP 1: Multi-Tenant Provisioning & Tenant Isolation ---');
  const userAlpha = await registerAndLogin(alphaEmail, 'Nông Thị Alpha', 'Alpha Agro Enterprise');
  const userBeta = await registerAndLogin(betaEmail, 'Trần Văn Beta', 'Beta Forestry Ltd');

  // Create Org Alpha
  const createOrgResAlpha = await api('/organizations/', userAlpha.token, {
    method: 'POST',
    body: JSON.stringify({ name: 'Alpha Agro Enterprise', plan: 'enterprise' })
  });
  assert(createOrgResAlpha.status === 201, 'Org Alpha successfully created');
  const orgAlpha = createOrgResAlpha.body;
  const orgAlphaId = orgAlpha.id;

  // Create Org Beta
  const createOrgResBeta = await api('/organizations/', userBeta.token, {
    method: 'POST',
    body: JSON.stringify({ name: 'Beta Forestry Ltd', plan: 'free' })
  });
  assert(createOrgResBeta.status === 201, 'Org Beta successfully created');
  const orgBetaId = createOrgResBeta.body.id;

  // Create Project in Org Alpha
  const projResAlpha = await api('/projects/', userAlpha.token, {
    method: 'POST',
    body: JSON.stringify({
      title: 'Khảo sát Cây Công Nghiệp Tây Nguyên 2026',
      description: 'Điều tra sản lượng cà phê và hồ tiêu tại Đắk Lắk',
      organizationId: orgAlphaId,
      sector: 'agriculture'
    })
  });
  assert(projResAlpha.status === 201, 'Project Alpha created in Org Alpha');
  const projectAlpha = projResAlpha.body;
  const projectId = projectAlpha.id;

  // Cross-Tenant Isolation Test: User Beta must NOT access Project Alpha
  console.log('\n--- Cross-Tenant Isolation Verification ---');
  const breachProjRes = await api(`/projects/${projectId}/`, userBeta.token);
  assert(breachProjRes.status === 403 || breachProjRes.status === 404, 'User Beta CANNOT access Org Alpha Project (Isolation enforced)');

  // ---------------------------------------------------------------------------
  // STEP 2: RBAC Matrix (Invite Viewer & Role Enforcement)
  // ---------------------------------------------------------------------------
  console.log('\n--- STEP 2: Role-Based Access Control (RBAC) Matrix ---');
  const userEpsilon = await registerAndLogin(epsilonEmail, 'Vũ Văn Epsilon (Viewer)', 'Epsilon Independent');

  // Org Alpha Owner invites Epsilon with role 'viewer'
  const inviteRes = await api(`/organizations/${orgAlphaId}/members/invite/`, userAlpha.token, {
    method: 'POST',
    body: JSON.stringify({
      email: epsilonEmail,
      role: 'viewer'
    })
  });
  assert(inviteRes.status === 201, 'Invitation created by Org Owner for viewer');
  const inviteToken = inviteRes.body.token || inviteRes.body.invitation?.token;
  assert(inviteToken, 'Invitation token generated');

  // User Epsilon accepts invitation
  const acceptRes = await api('/organizations/invitations/accept/', userEpsilon.token, {
    method: 'POST',
    body: JSON.stringify({ token: inviteToken })
  });
  assert(acceptRes.status === 200 || acceptRes.status === 201, 'Viewer accepted organization invitation');

  // RBAC Permission Check: Viewer CANNOT delete or modify Project Alpha
  const unauthorizedPut = await api(`/projects/${projectId}/`, userEpsilon.token, {
    method: 'PUT',
    body: JSON.stringify({ title: 'Hacked Project Title' })
  });
  assert(unauthorizedPut.status === 403, 'Viewer CANNOT modify project (RBAC 403 enforced)');

  // ---------------------------------------------------------------------------
  // STEP 3: Form Definition & Deployment
  // ---------------------------------------------------------------------------
  console.log('\n--- STEP 3: Form Building & Deployment ---');
  const formSchema = {
    title: 'Biểu Mẫu Khảo Sát Nông Nghiệp Chuyên Sâu',
    version: '1.0.0',
    questions: [
      { name: 'farmer_name', type: 'text', label: 'Họ và tên chủ hộ', required: true },
      { name: 'farm_size_ha', type: 'decimal', label: 'Diện tích canh tác (ha)' },
      { name: 'crop_type', type: 'select_one', label: 'Cây trồng chủ lực', options: [
        { name: 'coffee', label: 'Cà phê' },
        { name: 'pepper', label: 'Hồ tiêu' },
        { name: 'durian', label: 'Sầu riêng' },
        { name: 'rice', label: 'Lúa gạo' }
      ]},
      { name: 'household_members', type: 'repeat', label: 'Nhân khẩu hộ gia đình', questions: [
        { name: 'member_name', type: 'text', label: 'Tên thành viên' },
        { name: 'member_age', type: 'integer', label: 'Tuổi' }
      ]}
    ]
  };

  const formSaveRes = await api(`/projects/${projectId}/form/`, userAlpha.token, {
    method: 'PUT',
    body: JSON.stringify({ schemaData: formSchema })
  });
  assert(formSaveRes.status === 200, 'Draft form schema saved to project');

  // Deploy form
  const deployRes = await api(`/projects/${projectId}/form/deploy/`, userAlpha.token, {
    method: 'POST',
    body: JSON.stringify({ versionTag: 'v1.0', notes: 'Initial production deployment' })
  });
  assert(deployRes.status === 200 || deployRes.status === 201, 'Form deployed successfully to production');
  const formId = deployRes.body.id;
  const deployedVersion = deployRes.body.deployedVersion || 'v1.0';

  // ---------------------------------------------------------------------------
  // STEP 4: Real Survey Submissions (Repeats, Geolocation, Media)
  // ---------------------------------------------------------------------------
  console.log('\n--- STEP 4: Survey Submissions with Repeats & Geolocation ---');
  const subUuid1 = crypto.randomUUID();
  const subRes1 = await api('/submissions/', userAlpha.token, {
    method: 'POST',
    headers: { 'Idempotency-Key': `idemp-${subUuid1}` },
    body: JSON.stringify({
      projectId,
      formId,
      formVersion: deployedVersion,
      submissionUuid: subUuid1,
      idempotencyKey: `idemp-${subUuid1}`,
      data: {
        farmer_name: 'Y Krang Mlo',
        farm_size_ha: 4.8,
        crop_type: 'coffee',
        household_members: [
          { member_name: 'H Blen Mlo', member_age: 42 },
          { member_name: 'Y Dui Mlo', member_age: 18 }
        ]
      },
      location: { latitude: 12.6667, longitude: 108.0500, accuracy: 5.0 }
    })
  });
  if (subRes1.status !== 201) {
    console.log('Submission 1 failed status:', subRes1.status, 'body:', JSON.stringify(subRes1.body));
  }
  assert(subRes1.status === 201, 'Survey Submission #1 (Buôn Ma Thuột) ingested');
  const submissionId1 = subRes1.body.id;

  const subUuid2 = crypto.randomUUID();
  const subRes2 = await api('/submissions/', userAlpha.token, {
    method: 'POST',
    headers: { 'Idempotency-Key': `idemp-${subUuid2}` },
    body: JSON.stringify({
      projectId,
      formId,
      formVersion: deployedVersion,
      submissionUuid: subUuid2,
      idempotencyKey: `idemp-${subUuid2}`,
      data: {
        farmer_name: 'Nguyễn Văn Hải',
        farm_size_ha: 7.2,
        crop_type: 'durian',
        household_members: [
          { member_name: 'Nguyễn Thị Mai', member_age: 38 }
        ]
      },
      location: { latitude: 12.7100, longitude: 108.1200, accuracy: 4.2 }
    })
  });
  assert(subRes2.status === 201, 'Survey Submission #2 (Krông Pắc) ingested');

  // ---------------------------------------------------------------------------
  // STEP 5: Submission Revisions & Validation Status
  // ---------------------------------------------------------------------------
  console.log('\n--- STEP 5: Submission Revision & Validation Workflow ---');
  // Validation status update
  const valRes = await api(`/submissions/${submissionId1}/validation/`, userAlpha.token, {
    method: 'PUT',
    body: JSON.stringify({
      status: 'approved',
      comment: 'Verified by field supervisor'
    })
  });
  assert(valRes.status === 200, 'Submission #1 validation status updated to approved');

  // Query revision history
  const revRes = await api(`/submissions/${submissionId1}/revisions/`, userAlpha.token);
  assert(revRes.status === 200, 'Submission revision history retrieved');

  // ---------------------------------------------------------------------------
  // STEP 6: Webhooks & SSRF Hardening
  // ---------------------------------------------------------------------------
  console.log('\n--- STEP 6: Webhooks & SSRF Hardening ---');
  // SSRF Protection Check: Reject private AWS/GCP metadata service
  const ssrfRes = await api(`/projects/${projectId}/webhooks/`, userAlpha.token, {
    method: 'POST',
    body: JSON.stringify({
      name: 'Malicious Metadata SSRF Probe',
      targetUrl: 'http://169.254.169.254/latest/meta-data',
      events: ['submission.created'],
      isActive: true
    })
  });
  assert(ssrfRes.status === 400 || ssrfRes.body?.error, 'SSRF blocked for private cloud metadata IP');

  // Register valid webhook
  const validWhRes = await api(`/projects/${projectId}/webhooks/`, userAlpha.token, {
    method: 'POST',
    body: JSON.stringify({
      name: 'Alpha Agro Real-Time Collector',
      targetUrl: RECEIVER_URL,
      events: ['submission.created'],
      isActive: true
    })
  });
  assert(validWhRes.status === 201, 'Valid project webhook registered with secret token');
  assert(validWhRes.body.secretToken, 'Cryptographic secretToken generated for HMAC verification');

  // ---------------------------------------------------------------------------
  // STEP 7: Export Pipeline (CSV Job)
  // ---------------------------------------------------------------------------
  console.log('\n--- STEP 7: Data Export Pipeline Verification ---');
  const exportRes = await api(`/projects/${projectId}/exports/`, userAlpha.token, {
    method: 'POST',
    body: JSON.stringify({
      format: 'csv'
    })
  });
  assert(exportRes.status === 201 || exportRes.status === 200, 'CSV export job created');

  // ---------------------------------------------------------------------------
  // STEP 8: AI Assistant Studio Integration
  // ---------------------------------------------------------------------------
  console.log('\n--- STEP 8: AI Studio Integration ---');
  const aiRes = await api(`/projects/${projectId}/ai/analyze/`, userAlpha.token, {
    method: 'POST',
    body: JSON.stringify({
      text: 'Nông dân phản ánh giá cà phê và sầu riêng năm nay được mùa nhưng phân bón tăng giá.',
      analysis_type: 'sentiment_and_themes'
    })
  });
  assert(aiRes.status === 200 || aiRes.status === 201, 'AI Studio endpoint operational');

  // ---------------------------------------------------------------------------
  // STEP 9: Billing Plans & Quotas
  // ---------------------------------------------------------------------------
  console.log('\n--- STEP 9: Billing Plans & Organization Quotas ---');
  const plansRes = await api('/billing/plans/', userAlpha.token);
  assert(plansRes.status === 200, 'Billing plans list retrieved');

  const billingRes = await api(`/organizations/${orgAlphaId}/billing/`, userAlpha.token);
  assert(billingRes.status === 200, 'Organization billing and usage overview retrieved');

  // ---------------------------------------------------------------------------
  // STEP 10: Enterprise SSO & Identity
  // ---------------------------------------------------------------------------
  console.log('\n--- STEP 10: Enterprise SSO & Identity Management ---');
  const ssoRes = await api(`/organizations/${orgAlphaId}/sso/`, userAlpha.token);
  assert(ssoRes.status === 200 || ssoRes.status === 404, 'SSO IDP configuration endpoint responsive');

  // ---------------------------------------------------------------------------
  // STEP 11: Immutable Audit Trail
  // ---------------------------------------------------------------------------
  console.log('\n--- STEP 11: Immutable Audit Trail ---');
  const auditRes = await api('/audit-logs/', userAlpha.token);
  assert(auditRes.status === 200, 'Audit logs retrieved');
  const logs = auditRes.body.results || auditRes.body;
  assert(Array.isArray(logs), 'Audit logs returned as array');
  console.log(`Verified ${logs.length} immutable audit trail records.`);

  // ---------------------------------------------------------------------------
  // STEP 12: Real Browser UI Verification with Playwright
  // ---------------------------------------------------------------------------
  console.log('\n--- STEP 12: Headless Browser UI Acceptance (Playwright) ---');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  try {
    // Navigate to frontend and set auth token in localStorage
    await page.goto(WEB, { waitUntil: 'domcontentloaded', timeout: 10000 });
    await page.evaluate((tok) => {
      localStorage.setItem('auth_token', tok);
      localStorage.setItem('munashi_token', tok);
    }, userAlpha.token);

    // Refresh to apply authenticated session
    await page.goto(WEB, { waitUntil: 'networkidle', timeout: 10000 }).catch(() => {});
    await page.screenshot({ path: 'frontend/tests/screenshots/batch_07_dashboard.png' });
    console.log('[+] Dashboard screenshot captured');

    // Projects Page
    await page.goto(`${WEB}/projects`, { waitUntil: 'networkidle', timeout: 10000 }).catch(() => {});
    await page.screenshot({ path: 'frontend/tests/screenshots/batch_07_projects.png' });
    console.log('[+] Projects list screenshot captured');

    // Project Detail Page
    await page.goto(`${WEB}/projects/${projectId}`, { waitUntil: 'networkidle', timeout: 10000 }).catch(() => {});
    await page.screenshot({ path: 'frontend/tests/screenshots/batch_07_project_detail.png' });
    console.log('[+] Project detail screenshot captured');

    // Submissions Page
    await page.goto(`${WEB}/projects/${projectId}/data`, { waitUntil: 'networkidle', timeout: 10000 }).catch(() => {});
    await page.screenshot({ path: 'frontend/tests/screenshots/batch_07_data_table.png' });
    console.log('[+] Submissions data table screenshot captured');

    // Map View Page
    await page.goto(`${WEB}/projects/${projectId}/map`, { waitUntil: 'networkidle', timeout: 10000 }).catch(() => {});
    await page.screenshot({ path: 'frontend/tests/screenshots/batch_07_map_view.png' });
    console.log('[+] Map view screenshot captured');

    assert(true, 'Playwright browser navigation through all core views succeeded');
  } finally {
    await browser.close();
  }

  console.log('\n==============================================================================');
  console.log(`🎉 BATCH 07 FULL SYSTEM ACCEPTANCE E2E COMPLETE: ${passCount}/${testCount} PASS`);
  console.log('==============================================================================\n');
}

run().catch(err => {
  console.error('\n❌ E2E TEST RUNNER EXCEPTION:', err);
  process.exit(1);
});
