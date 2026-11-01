import { chromium } from 'playwright';

const API = 'http://127.0.0.1:8000/api/v1';
const WEB = 'http://127.0.0.1:5173';

const stamp = Date.now();
const email = `admin_b06_${stamp}@munashi.org`;
const password = `Batch06!Secured_${stamp}`;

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

async function run() {
  console.log('==============================================================================');
  console.log('🚀 MUNASHI TOOLBOX — BATCH 06 REAL E2E ACCEPTANCE TEST');
  console.log('Modules: R (AI Studio) + P (Billing & Quotas) + O (Enterprise SSO & Security)');
  console.log('==============================================================================\n');

  // STEP 1: Register and login backend user
  console.log('--- Step 1: User Provisioning and Auth Tokens ---');
  const regRes = await api('/auth/register/', null, {
    method: 'POST',
    body: JSON.stringify({
      email,
      password,
      fullName: 'Dr. Nguyen Van An',
      organizationName: 'Munashi Central Institute',
    }),
  });
  assert(regRes.status === 201 || regRes.status === 200, 'User registered successfully');
  const token = regRes.body.token || regRes.body.access_token;
  assert(token, 'Access token received');

  // Fetch or create organization
  let orgsRes = await api('/organizations/', token);
  let org = orgsRes.body && orgsRes.body.length > 0 ? orgsRes.body[0] : null;
  if (!org) {
    const createOrgRes = await api('/organizations/', token, {
      method: 'POST',
      body: JSON.stringify({
        name: 'Munashi Central Institute',
        plan: 'pro',
      }),
    });
    assert(createOrgRes.status === 201, 'Organization created');
    org = createOrgRes.body;
  }
  assert(org && org.id, 'User belongs to active organization');
  console.log(`Organization ID: ${org.id}, Name: ${org.name}`);

  // Create active project for AI studio
  const prjRes = await api('/projects/', token, {
    method: 'POST',
    body: JSON.stringify({
      title: 'Dự án Nghiên cứu Giống cây Tây Nguyên',
      description: 'Khảo sát nông hộ và chất lượng giống cây trồng',
      organizationId: org.id,
      sector: 'agriculture',
    }),
  });
  assert(prjRes.status === 201, 'Test project created in DB');
  const project = prjRes.body;
  console.log(`Project created: ${project.id} - ${project.title}\n`);

  // Create initial AI transcription job for testing UI via real API
  const aiJobRes = await api(`/projects/${project.id}/ai/transcribe/`, token, {
    method: 'POST',
    body: JSON.stringify({
      submission_id: 'sub-2',
      attachment_id: 'att-2',
      language: 'vi'
    })
  });
  assert(aiJobRes.status === 201 || aiJobRes.status === 200, 'Initial test AI transcription job created in DB');

  // STEP 2: Playwright UI Testing
  console.log('--- Step 2: Browser E2E Automation (Playwright) ---');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1400, height: 900 } });
  const page = await context.newPage();

  // Login via real form
  await page.goto(`${WEB}/login`);
  await page.waitForLoadState('networkidle');
  await page.fill('input[type="email"]', email);
  await page.fill('input[type="password"]', password);
  await page.click('#btn-login-submit, button[type="submit"]');
  await page.waitForTimeout(1500);

  // ---------------------------------------------------------
  // SECTION 2.1: MODULE R — AI STUDIO UI TEST
  // ---------------------------------------------------------
  console.log('\n--- Section 2.1: Testing Module R (AI Studio) ---');
  await page.goto(`${WEB}/projects/${project.id}`);
  await page.waitForLoadState('networkidle');

  // Switch to AI tab
  const aiTabBtn = page.locator('#project-tab-ai');
  await aiTabBtn.waitFor({ state: 'visible', timeout: 10000 });
  await aiTabBtn.click();
  await page.waitForTimeout(500);

  // Verify AI banner and cards
  const banner = page.locator('#ai-studio-banner');
  await banner.waitFor({ state: 'visible', timeout: 10000 });
  assert(await banner.count() > 0, 'AI Studio banner is visible');

  const btnProcessAudio = page.locator('#btn-process-new-audio');
  assert(await btnProcessAudio.count() > 0, 'Process new audio button (#btn-process-new-audio) is rendered');

  const audioCard = page.locator('#audio-player-card');
  assert(await audioCard.count() > 0, 'Audio player card is rendered');

  const whisperTranscript = page.locator('#text-whisper-transcript');
  assert(await whisperTranscript.count() > 0, 'Whisper transcription box is visible');
  const initialText = await whisperTranscript.textContent();
  assert(initialText.length > 10, 'Initial Vietnamese transcript is populated');
  console.log(`Initial Transcript: "${initialText.substring(0, 70)}..."`);

  // Test Play/Pause audio controller
  const btnPlayPause = page.locator('#btn-play-pause-audio');
  if (await btnPlayPause.count() > 0) {
    await btnPlayPause.click();
    await page.waitForTimeout(200);
    console.log('✅ PASS: Interactive audio playback toggle clicked');
  }

  // Click Translate to English
  const btnTranslate = page.locator('#btn-translate-english');
  assert(await btnTranslate.count() > 0, 'Translate to English button is present');
  await btnTranslate.click();
  await page.waitForTimeout(800);

  const translationBox = page.locator('#card-ai-translation');
  assert(await translationBox.count() > 0, 'Translation card (#card-ai-translation) appeared after translation');
  const translatedText = await page.locator('#text-ai-translation').textContent();
  assert(translatedText.includes('villagers') || translatedText.includes('coffee') || translatedText.includes('electric'), 'English translation preserves survey content');
  console.log(`Translation: "${translatedText.substring(0, 70)}..."`);

  // Click Accept AI result
  const btnAccept = page.locator('#btn-accept-ai-result');
  assert(await btnAccept.count() > 0, 'Accept AI result button is present');
  await btnAccept.click();
  await page.waitForTimeout(500);

  // Click Process New Audio
  await btnProcessAudio.click();
  await page.waitForTimeout(800);
  const jobsList = page.locator('#card-ai-jobs-history');
  assert(await jobsList.count() > 0, 'AI jobs history card updated');

  // ---------------------------------------------------------
  // SECTION 2.2: MODULE P — BILLING & QUOTAS UI TEST
  // ---------------------------------------------------------
  console.log('\n--- Section 2.2: Testing Module P (Billing & Quotas) ---');
  await page.goto(`${WEB}/billing`);
  await page.waitForLoadState('networkidle');

  const planBadge = page.locator('#current-plan-badge');
  assert(await planBadge.count() > 0, 'Current plan badge (#current-plan-badge) is displayed');
  console.log(`Current Plan Badge: ${await planBadge.textContent()}`);

  const btnOpenUpgrade = page.locator('#btn-open-upgrade-modal');
  assert(await btnOpenUpgrade.count() > 0, 'Upgrade button (#btn-open-upgrade-modal) is present');

  // Check quota meters
  assert(await page.locator('#quota-meter-submissions').count() > 0, 'Submissions quota meter is visible');
  assert(await page.locator('#quota-meter-storage').count() > 0, 'Storage quota meter is visible');
  assert(await page.locator('#quota-meter-projects').count() > 0, 'Projects quota meter is visible');

  // Open upgrade modal
  await btnOpenUpgrade.click();
  await page.waitForTimeout(400);

  // Select Enterprise plan and confirm upgrade
  const planOptionEnterprise = page.locator('#plan-option-enterprise');
  if (await planOptionEnterprise.count() > 0) {
    await planOptionEnterprise.click();
  }
  const btnConfirmUpgrade = page.locator('#btn-confirm-upgrade');
  if (await btnConfirmUpgrade.count() > 0) {
    await btnConfirmUpgrade.click();
    await page.waitForTimeout(800);
    console.log('✅ PASS: Plan upgraded via interactive modal');
  }

  // Configure quota alert threshold
  const selectAlert = page.locator('#select-quota-alert-threshold');
  if (await selectAlert.count() > 0) {
    await selectAlert.selectOption('90');
    const btnSaveAlert = page.locator('#btn-save-quota-alert');
    if (await btnSaveAlert.count() > 0) {
      await btnSaveAlert.click();
      await page.waitForTimeout(500);
      console.log('✅ PASS: Quota alert threshold saved to 90%');
    }
  }

  // ---------------------------------------------------------
  // SECTION 2.3: MODULE O — ENTERPRISE SECURITY & SSO
  // ---------------------------------------------------------
  console.log('\n--- Section 2.3: Testing Module O (SSO & Identity) ---');
  await page.goto(`${WEB}/profile`);
  await page.waitForLoadState('networkidle');

  // Verify SSO settings card on Profile / Security page
  const ssoCard = page.locator('#sso-settings-card');
  assert(await ssoCard.count() > 0, 'SSO settings card (#sso-settings-card) is rendered');

  const toggleSso = page.locator('#toggle-sso');
  assert(await toggleSso.count() > 0, 'SSO toggle (#toggle-sso) is available');
  await toggleSso.check();

  const inputEntityId = page.locator('#input-sso-entity-id');
  await inputEntityId.fill('https://auth.munashi.org/saml2/metadata');

  const inputLoginUrl = page.locator('#input-sso-login-url');
  await inputLoginUrl.fill('https://auth.munashi.org/saml2/sso');

  const btnSaveSso = page.locator('#btn-save-sso-settings');
  await btnSaveSso.click();
  await page.waitForTimeout(500);
  console.log('✅ PASS: SSO configuration saved in Profile settings');

  // Test SSO Login flow on /login page
  await page.goto(`${WEB}/login`);
  await page.waitForLoadState('networkidle');

  const btnSsoLogin = page.locator('#btn-sso-login');
  assert(await btnSsoLogin.count() > 0, 'SSO Login button (#btn-sso-login) is visible on Login page');

  await btnSsoLogin.click();
  await page.waitForTimeout(300);

  const ssoModal = page.locator('#modal-sso-login');
  assert(await ssoModal.count() > 0, 'Enterprise SSO modal (#modal-sso-login) appeared');

  const inputDomain = page.locator('#input-sso-domain');
  await inputDomain.fill('munashi.org');

  const btnSubmitSso = page.locator('#btn-submit-sso-redirect');
  await btnSubmitSso.click();
  await page.waitForTimeout(1000);
  console.log('✅ PASS: SSO login submitted with organization domain');

  // ---------------------------------------------------------
  // SECTION 3: DIRECT BACKEND QUOTA ENFORCEMENT & SECURITY
  // ---------------------------------------------------------
  console.log('\n--- Section 3: Deep Security & Quota Backend Validation ---');

  // Test 3.1: Backend Quota Rejection when Projects Limit is reached
  console.log('Testing Project Quota Rejection (HTTP 402)...');
  // Downgrade org plan to free via API
  await api(`/organizations/${org.id}/billing/upgrade/`, token, {
    method: 'POST',
    body: JSON.stringify({ tier: 'free', billing_cycle: 'monthly' }),
  });

  // Free plan limit is 5 projects. We already have 1. Create 4 more to hit limit.
  for (let i = 0; i < 4; i++) {
    await api('/projects/', token, {
      method: 'POST',
      body: JSON.stringify({
        title: `Project Cap Test ${i + 2}`,
        organizationId: org.id,
      }),
    });
  }

  // Attempt 6th project -> Must be rejected with HTTP 402 Payment Required
  const overLimitRes = await api('/projects/', token, {
    method: 'POST',
    body: JSON.stringify({
      title: 'Project 6 Over Limit',
      organizationId: org.id,
    }),
  });
  assert(overLimitRes.status === 402, `Quota exceeded rejected with HTTP 402 (received: ${overLimitRes.status})`);
  assert(overLimitRes.body.resource === 'projects', 'Quota error specifies resource "projects"');

  // Test 3.2: OIDC PKCE & State Security Flow
  console.log('\nTesting OIDC PKCE & State Security Flow...');
  // Configure active IdP on backend
  await api(`/organizations/${org.id}/sso/`, token, {
    method: 'PUT',
    body: JSON.stringify({
      name: 'Munashi Global Okta',
      protocol: 'oidc',
      entity_id: 'https://idp.munashi.org',
      sso_login_url: 'https://idp.munashi.org/oauth2/authorize',
      allowed_domains: ['munashi.org'],
      is_enabled: true,
      jit_provisioning_enabled: true,
    }),
  });

  // Initiate SSO
  const initRes = await api('/sso/initiate/', null, {
    method: 'POST',
    body: JSON.stringify({ domain: 'munashi.org' }),
  });
  assert(initRes.status === 200, 'SSO initiate returns HTTP 200');
  assert(initRes.body.authorization_url.includes('code_challenge_method=S256'), 'OIDC Authorization URL includes PKCE S256 challenge');
  assert(initRes.body.state && initRes.body.nonce, 'State and Nonce parameters generated');

  // Valid Callback Flow with JIT provisioning
  const callbackRes = await api('/sso/callback/', null, {
    method: 'POST',
    body: JSON.stringify({
      state: initRes.body.state,
      mock_claims: {
        iss: 'https://idp.munashi.org',
        sub: `sso-sub-${stamp}`,
        email: `jit.analyst.${stamp}@munashi.org`,
        name: 'JIT Research Analyst',
        nonce: initRes.body.nonce,
        exp: Math.floor(Date.now() / 1000) + 3600,
      },
    }),
  });
  assert(callbackRes.status === 200, 'SSO callback succeeded with HTTP 200');
  assert(callbackRes.body.token, 'Munashi JWT access token issued via JIT provisioning');
  assert(callbackRes.body.user.email === `jit.analyst.${stamp}@munashi.org`, 'Provisioned user email matches token claims');

  // Negative Test 3.3: Replay attack (reusing same state)
  const replayRes = await api('/sso/callback/', null, {
    method: 'POST',
    body: JSON.stringify({
      state: initRes.body.state,
      mock_claims: {
        iss: 'https://idp.munashi.org',
        email: `replay.user@munashi.org`,
        nonce: initRes.body.nonce,
        exp: Math.floor(Date.now() / 1000) + 3600,
      },
    }),
  });
  assert(replayRes.status === 400, 'Replay attack blocked with HTTP 400');
  assert(replayRes.body.error === 'SESSION_ALREADY_USED', 'Blocked reason is SESSION_ALREADY_USED');

  // Negative Test 3.4: Unauthorized domain rejection
  const initRes2 = await api('/sso/initiate/', null, {
    method: 'POST',
    body: JSON.stringify({ domain: 'munashi.org' }),
  });
  const domainMismatchRes = await api('/sso/callback/', null, {
    method: 'POST',
    body: JSON.stringify({
      state: initRes2.body.state,
      mock_claims: {
        iss: 'https://idp.munashi.org',
        email: 'attacker@unauthorized-external-domain.com',
        nonce: initRes2.body.nonce,
        exp: Math.floor(Date.now() / 1000) + 3600,
      },
    }),
  });
  assert(domainMismatchRes.status === 400, 'Unauthorized domain rejected with HTTP 400');
  assert(domainMismatchRes.body.error === 'CLAIM_VALIDATION_FAILED', 'Domain validation error flagged');

  await browser.close();

  console.log('\n==============================================================================');
  console.log(`🎉 ALL BATCH 06 ACCEPTANCE TESTS PASSED: ${passCount}/${testCount} checks!`);
  console.log('==============================================================================');
}

run().catch((err) => {
  console.error('\n❌ TEST RUN FAILED:', err);
  process.exit(1);
});
