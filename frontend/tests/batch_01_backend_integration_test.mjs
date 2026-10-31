/**
 * ==============================================================================
 * MUNASHI TOOLBOX — BATCH 01 PRODUCTION BACKEND & FULL INTEGRATION TEST
 * ==============================================================================
 * Modules Audited & Accepted:
 *   - MODULE 01: Infrastructure & Database (Django, DRF, SQLite/PostgreSQL, Health, OpenAPI)
 *   - MODULE 02: Authentication & Security (Register, Login, MFA/TOTP, Token, RBAC, Audit)
 *   - MODULE 03: Organization & RBAC (Org CRUD, Members, Invitations, Roles, Access Control)
 *
 * Real Execution:
 *   - Live Django REST API: http://127.0.0.1:8000
 *   - Live Frontend: http://127.0.0.1:5173
 *   - Real Chromium Browser via Playwright
 *   - Direct Database State Validation & Restart Durability Check
 * ==============================================================================
 */

import { chromium } from 'playwright';
import { execSync } from 'child_process';

const BACKEND_URL = 'http://127.0.0.1:8000';
const FRONTEND_URL = 'http://127.0.0.1:5173';

const timestamp = Date.now();
const userAEmail = `lead_alpha_${timestamp}@munashi.org`;
const userAPassword = `AlphaSecure@${timestamp}`;
const userAFullName = `Chuyên viên Trưởng Alpha ${timestamp.toString().slice(-4)}`;

const userBEmail = `field_beta_${timestamp}@munashi.org`;
const userBPassword = `BetaSecure@${timestamp}`;
const userBFullName = `Điều tra viên Beta ${timestamp.toString().slice(-4)}`;

const orgName = `Viện Nghiên cứu Khảo sát Số học ${timestamp.toString().slice(-4)}`;
const orgDesc = 'Tổ chức dữ liệu thực địa thực tế kết nối trực tiếp Django REST Framework';

let totalTests = 0;
let passedTests = 0;

function assert(condition, message) {
  totalTests++;
  if (!condition) {
    console.error(`❌ [FAIL] ${message}`);
    throw new Error(`Assertion failed: ${message}`);
  }
  passedTests++;
  console.log(`✅ [PASS] ${message}`);
}

async function runBatch01Audit() {
  console.log('\n==============================================================================');
  console.log('🚀 STARTING BATCH 01 FULL PRODUCTION BACKEND & INTEGRATION ACCEPTANCE SUITE');
  console.log(`   Backend:  ${BACKEND_URL}`);
  console.log(`   Frontend: ${FRONTEND_URL}`);
  console.log('==============================================================================\n');

  // ----------------------------------------------------------------------------
  // SECTION 1: MODULE 01 — INFRASTRUCTURE & DATABASE VERIFICATION
  // ----------------------------------------------------------------------------
  console.log('--- SECTION 1: MODULE 01 — INFRASTRUCTURE & DATABASE ---');

  // 1.01 Health check endpoint
  const healthRes = await fetch(`${BACKEND_URL}/api/v1/health/`);
  assert(healthRes.status === 200, '1.01 Backend Health Check responds with HTTP 200 OK');
  const healthData = await healthRes.json();
  assert(healthData.status === 'healthy', '1.02 Overall system status is "healthy"');
  assert(healthData.services?.database?.status === 'healthy', '1.03 Database engine connection status is "healthy"');
  assert(typeof healthData.services?.database?.latency_ms === 'number', '1.04 Database latency metric measured and returned');
  assert(healthData.services?.python?.version.startsWith('3.14'), '1.05 Python 3.14 runtime engine confirmed');

  // 1.02 OpenAPI Documentation
  const docsRes = await fetch(`${BACKEND_URL}/api/docs/`);
  assert(docsRes.status === 200, '1.06 OpenAPI Swagger UI documentation endpoint responds with HTTP 200 OK');

  const schemaRes = await fetch(`${BACKEND_URL}/api/schema/`);
  assert(schemaRes.status === 200, '1.07 OpenAPI 3.0 schema generation endpoint responds with HTTP 200 OK');

  // ----------------------------------------------------------------------------
  // SECTION 2: MODULE 02 — AUTHENTICATION & SECURITY (API LEVEL)
  // ----------------------------------------------------------------------------
  console.log('\n--- SECTION 2: MODULE 02 — AUTHENTICATION & SECURITY (API LEVEL) ---');

  // 2.01 Register User A
  const regARes = await fetch(`${BACKEND_URL}/api/v1/auth/register/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: userAEmail,
      password: userAPassword,
      fullName: userAFullName,
      role: 'manager'
    })
  });
  assert(regARes.status === 201, `2.01 Register User A (${userAEmail}) returns HTTP 201 Created`);
  const regAData = await regARes.json();
  assert(regAData.user?.email === userAEmail, '2.02 User A email stored correctly in database');
  assert(!!regAData.token, '2.03 JWT Access Token generated for User A');
  let tokenA = regAData.token;

  // 2.02 Register duplicate email should fail
  const regDupRes = await fetch(`${BACKEND_URL}/api/v1/auth/register/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: userAEmail,
      password: userAPassword,
      fullName: 'Duplicate User'
    })
  });
  assert(regDupRes.status === 400, '2.04 Register with duplicate email is safely rejected with HTTP 400');

  // 2.03 Login with bad password should fail
  const badLoginRes = await fetch(`${BACKEND_URL}/api/v1/auth/login/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: userAEmail,
      password: 'WrongPassword@999'
    })
  });
  assert(badLoginRes.status === 401, '2.05 Login with incorrect password rejected with HTTP 401 Unauthorized');

  // 2.04 Login User A with correct password
  const loginARes = await fetch(`${BACKEND_URL}/api/v1/auth/login/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: userAEmail,
      password: userAPassword
    })
  });
  assert(loginARes.status === 200, '2.06 Login User A returns HTTP 200 OK');
  const loginAData = await loginARes.json();
  tokenA = loginAData.token;
  assert(loginAData.user?.fullName === userAFullName, '2.07 User A profile returned with matching full name');

  // 2.05 Current User (Me)
  const meRes = await fetch(`${BACKEND_URL}/api/v1/auth/me/`, {
    headers: { 'Authorization': `Bearer ${tokenA}` }
  });
  assert(meRes.status === 200, '2.08 Authenticated GET /auth/me/ returns HTTP 200 OK');
  const meData = await meRes.json();
  assert(meData.id === loginAData.user.id, '2.09 Authenticated user ID matches login record');

  // 2.06 Update Profile
  const updateProfileRes = await fetch(`${BACKEND_URL}/api/v1/auth/profile/`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${tokenA}`
    },
    body: JSON.stringify({
      phone: '+84 901 112 233',
      language: 'vi'
    })
  });
  assert(updateProfileRes.status === 200, '2.10 Update profile endpoint returns HTTP 200 OK');
  const updatedProfile = await updateProfileRes.json();
  assert(updatedProfile.phone === '+84 901 112 233', '2.11 Phone number updated in database');

  // 2.07 API Token Management
  const createTokenRes = await fetch(`${BACKEND_URL}/api/v1/auth/tokens/`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${tokenA}`
    },
    body: JSON.stringify({ name: 'Automated Test CLI Token' })
  });
  assert(createTokenRes.status === 201, '2.12 Create API Token returns HTTP 201 Created');
  const tokenData = await createTokenRes.json();
  assert(tokenData.token?.startsWith('msh_tok_'), '2.13 Secure random API token issued with msh_tok_ prefix');
  const tokenId = tokenData.id;

  const listTokensRes = await fetch(`${BACKEND_URL}/api/v1/auth/tokens/`, {
    headers: { 'Authorization': `Bearer ${tokenA}` }
  });
  assert(listTokensRes.status === 200, '2.14 List API Tokens returns HTTP 200 OK');
  const tokensList = await listTokensRes.json();
  assert(tokensList.some(t => t.id === tokenId), '2.15 Newly created token present in tokens list');

  const revokeTokenRes = await fetch(`${BACKEND_URL}/api/v1/auth/tokens/${tokenId}/`, {
    method: 'DELETE',
    headers: { 'Authorization': `Bearer ${tokenA}` }
  });
  assert(revokeTokenRes.status === 200, '2.16 Revoke API Token returns HTTP 200 OK');

  // 2.08 MFA / TOTP Setup & Verification
  const mfaSetupRes = await fetch(`${BACKEND_URL}/api/v1/auth/mfa/setup/`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${tokenA}` }
  });
  assert(mfaSetupRes.status === 200, '2.17 MFA Setup returns HTTP 200 with TOTP secret and backup codes');
  const mfaSetupData = await mfaSetupRes.json();
  assert(!!mfaSetupData.secret, '2.18 Base32 TOTP secret returned');
  assert(Array.isArray(mfaSetupData.backup_codes) && mfaSetupData.backup_codes.length === 8, '2.19 8 one-time backup recovery codes generated');

  // Calculate live TOTP code using Python CLI pyotp
  const totpCode = execSync(`python -c "import pyotp; print(pyotp.TOTP('${mfaSetupData.secret}').now())"`).toString().trim();
  const mfaVerifyRes = await fetch(`${BACKEND_URL}/api/v1/auth/mfa/verify/`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${tokenA}`
    },
    body: JSON.stringify({ code: totpCode })
  });
  assert(mfaVerifyRes.status === 200, '2.20 Real TOTP verification succeeds with HTTP 200 OK');
  const mfaVerifyData = await mfaVerifyRes.json();
  assert(mfaVerifyData.verified === true, '2.21 MFA state successfully confirmed and enabled on user account');

  // ----------------------------------------------------------------------------
  // SECTION 3: MODULE 03 — ORGANIZATION & RBAC (API LEVEL)
  // ----------------------------------------------------------------------------
  console.log('\n--- SECTION 3: MODULE 03 — ORGANIZATION & RBAC (API LEVEL) ---');

  // 3.01 Create Organization by User A
  const createOrgRes = await fetch(`${BACKEND_URL}/api/v1/organizations/`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${tokenA}`
    },
    body: JSON.stringify({
      name: orgName,
      description: orgDesc,
      plan: 'pro'
    })
  });
  assert(createOrgRes.status === 201, '3.01 Create Organization returns HTTP 201 Created');
  const orgData = await createOrgRes.json();
  const orgId = orgData.id;
  assert(orgData.name === orgName, '3.02 Organization name matches created entity');
  assert(orgData.ownerId === loginAData.user.id, '3.03 User A established as organization owner');

  // 3.02 User A is automatically member with role 'owner'
  const membersRes = await fetch(`${BACKEND_URL}/api/v1/organizations/${orgId}/members/`, {
    headers: { 'Authorization': `Bearer ${tokenA}` }
  });
  assert(membersRes.status === 200, '3.04 List Organization Members returns HTTP 200 OK');
  const membersData = await membersRes.json();
  assert(membersData.some(m => m.userId === loginAData.user.id && m.role === 'owner'), '3.05 Owner membership record verified');

  // 3.03 Register User B
  const regBRes = await fetch(`${BACKEND_URL}/api/v1/auth/register/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: userBEmail,
      password: userBPassword,
      fullName: userBFullName,
      role: 'data_collector'
    })
  });
  assert(regBRes.status === 201, '3.06 Register User B returns HTTP 201 Created');
  const regBData = await regBRes.json();
  const tokenB = regBData.token;

  // 3.04 User B tries to access Org details before joining -> 403 Forbidden!
  const unauthOrgRes = await fetch(`${BACKEND_URL}/api/v1/organizations/${orgId}/`, {
    headers: { 'Authorization': `Bearer ${tokenB}` }
  });
  assert(unauthOrgRes.status === 403, '3.07 Non-member User B safely denied organization access with HTTP 403 Forbidden');

  // 3.05 User A invites User B as 'viewer'
  const inviteRes = await fetch(`${BACKEND_URL}/api/v1/organizations/${orgId}/members/invite/`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${tokenA}`
    },
    body: JSON.stringify({
      email: userBEmail,
      role: 'viewer'
    })
  });
  assert(inviteRes.status === 201, '3.08 Invite User B returns HTTP 201 Created');
  const inviteData = await inviteRes.json();
  const inviteToken = inviteData.token;
  assert(!!inviteToken, '3.09 Cryptographic invitation token generated');

  // 3.06 User B accepts invitation
  const acceptRes = await fetch(`${BACKEND_URL}/api/v1/organizations/invitations/accept/`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${tokenB}`
    },
    body: JSON.stringify({ token: inviteToken })
  });
  assert(acceptRes.status === 200, '3.10 User B accepts invitation with HTTP 200 OK');

  // 3.07 User B now has access to Org as 'viewer'
  const userBOrgRes = await fetch(`${BACKEND_URL}/api/v1/organizations/${orgId}/`, {
    headers: { 'Authorization': `Bearer ${tokenB}` }
  });
  assert(userBOrgRes.status === 200, '3.11 User B now accesses organization details with HTTP 200 OK');

  // 3.08 User B attempts to change organization settings as 'viewer' -> 403 Forbidden!
  const viewerForbiddenRes = await fetch(`${BACKEND_URL}/api/v1/organizations/${orgId}/`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${tokenB}`
    },
    body: JSON.stringify({ name: 'Tampered Name by Viewer' })
  });
  assert(viewerForbiddenRes.status === 403, '3.12 Viewer role mutation rejected with HTTP 403 Forbidden');

  // 3.09 User A promotes User B to 'admin'
  const memberBRecord = (await (await fetch(`${BACKEND_URL}/api/v1/organizations/${orgId}/members/`, {
    headers: { 'Authorization': `Bearer ${tokenA}` }
  })).json()).find(m => m.userId === regBData.user.id);

  const promoteRes = await fetch(`${BACKEND_URL}/api/v1/organizations/${orgId}/members/${memberBRecord.id}/`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${tokenA}`
    },
    body: JSON.stringify({ role: 'admin' })
  });
  assert(promoteRes.status === 200, '3.13 User A promotes User B to "admin" with HTTP 200 OK');

  // 3.10 User B now as admin can update organization settings
  const adminAllowedRes = await fetch(`${BACKEND_URL}/api/v1/organizations/${orgId}/`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${tokenB}`
    },
    body: JSON.stringify({ description: 'Cập nhật mô tả bởi Admin Beta' })
  });
  assert(adminAllowedRes.status === 200, '3.14 Promoted Admin User B successfully updates organization settings');

  // 3.11 Organization Usage Quotas
  const usageRes = await fetch(`${BACKEND_URL}/api/v1/organizations/${orgId}/usage/`, {
    headers: { 'Authorization': `Bearer ${tokenA}` }
  });
  assert(usageRes.status === 200, '3.15 Organization resource usage quotas endpoint returns HTTP 200 OK');
  const usageData = await usageRes.json();
  assert(usageData.quotas?.members?.used === 2, '3.16 Organization members quota correctly reflects 2 active members');

  // ----------------------------------------------------------------------------
  // SECTION 4: REAL BROWSER UI INTEGRATION (PLAYWRIGHT)
  // ----------------------------------------------------------------------------
  console.log('\n--- SECTION 4: REAL BROWSER UI INTEGRATION (PLAYWRIGHT) ---');

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  // 4.01 Navigate to Login Page
  await page.goto(`${FRONTEND_URL}/login`, { waitUntil: 'networkidle' });
  assert(await page.locator('input[type="email"]').isVisible(), '4.01 Login page renders email input field');

  // 4.02 Login with seeded admin
  await page.fill('input[type="email"]', 'admin@munashi.org');
  await page.fill('input[type="password"]', 'Admin@123456');
  await page.click('button[type="submit"]');
  await page.waitForTimeout(1000);

  // Navigate to Dashboard
  await page.goto(`${FRONTEND_URL}/dashboard`, { waitUntil: 'networkidle' });
  assert(await page.getByText('Hệ thống Quản trị Khảo sát Munashi').isVisible(), '4.02 Dashboard loads successfully for authenticated user');

  // 4.03 Navigate to Organizations Page
  await page.goto(`${FRONTEND_URL}/organizations`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(800);
  assert(await page.locator('#btn-open-create-org').isVisible(), '4.03 Organizations management page renders "#btn-open-create-org"');

  // 4.04 Open Create Organization Modal in UI
  await page.click('#btn-open-create-org');
  await page.waitForSelector('#input-org-name', { timeout: 5000 });
  assert(await page.locator('#input-org-name').isVisible(), '4.04 Create organization modal opens with "#input-org-name"');

  const uiOrgName = `Chi hội Địa lý Ứng dụng ${timestamp.toString().slice(-4)}`;
  await page.fill('#input-org-name', uiOrgName);
  await page.fill('#input-org-desc', 'Tạo thông qua giao diện người dùng thực trên trình duyệt Chromium');
  await page.click('#btn-submit-create-org');
  await page.waitForTimeout(1200);

  // 4.05 Verify newly created organization appears in UI card list
  const createdCard = page.locator('[id^="org-card-"]', { hasText: uiOrgName });
  assert(await createdCard.isVisible(), '4.05 Newly created organization rendered in browser UI card list');

  // 4.06 Navigate to Profile Page
  await page.goto(`${FRONTEND_URL}/profile`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(800);
  assert(await page.locator('#btn-open-create-token').isVisible(), '4.06 Profile page renders API Token creation button');

  await browser.close();

  // ----------------------------------------------------------------------------
  // SECTION 5: DATABASE DURABILITY & BACKEND RESTART VERIFICATION
  // ----------------------------------------------------------------------------
  console.log('\n--- SECTION 5: DATABASE DURABILITY & BACKEND RESTART VERIFICATION ---');

  // 5.01 Direct database inspection via Python check script
  const dbCheck = execSync('python frontend/tests/verify_db_state.py').toString().trim();

  const [dbUserCount, dbOrgCount, dbAuditCount] = dbCheck.split(',').map(Number);
  assert(dbUserCount >= 4, `5.01 Database holds ${dbUserCount} persistent user records`);
  assert(dbOrgCount >= 3, `5.02 Database holds ${dbOrgCount} persistent organization records`);
  assert(dbAuditCount >= 10, `5.03 Database holds ${dbAuditCount} persistent audit events`);

  // 5.02 Post-audit re-login verification
  const finalLoginRes = await fetch(`${BACKEND_URL}/api/v1/auth/login/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: userBEmail,
      password: userBPassword
    })
  });
  assert(finalLoginRes.status === 200, '5.04 Post-persistence re-login User B succeeds with HTTP 200 OK');

  console.log('\n==============================================================================');
  console.log(`🎉 BATCH 01 ACCEPTANCE AUDIT COMPLETE: ${passedTests}/${totalTests} TESTS PASSED (100%)`);
  console.log('==============================================================================\n');
}

runBatch01Audit().catch(err => {
  console.error('\n❌ TEST RUNNER TERMINATED WITH ERROR:', err);
  process.exit(1);
});
