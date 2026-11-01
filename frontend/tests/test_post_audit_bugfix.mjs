import { chromium } from 'playwright';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';

const WEB = 'http://localhost';
const API_URL = `${WEB}/api/v1`;
const ADMIN_EMAIL = 'admin@munashi.org';
const ADMIN_PASS = 'MunashiAdmin2026!';

async function api(endpoint, token, options = {}) {
  const url = `${API_URL}${endpoint}`;
  const headers = { ...(options.headers || {}) };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  if (!options.isFormData && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  const res = await fetch(url, {
    method: options.method || 'GET',
    headers,
    body: options.body,
  });
  let body = null;
  const cType = res.headers.get('content-type') || '';
  if (cType.includes('application/json')) {
    body = await res.json();
  } else {
    body = await res.text();
  }
  return { status: res.status, body };
}

async function runBugfixVerification() {
  console.log('==============================================================================');
  console.log(' MUNASHI TOOLBOX — POST-AUDIT CRITICAL BUGFIX VERIFICATION');
  console.log(' BUG 01: XLSForm Metadata (start, end, etc.) vs Survey Questions');
  console.log(' BUG 02: Active Organization Auto-Initialization Without F5');
  console.log('==============================================================================\n');

  // Authenticate API first
  console.log('[*] Step 0: Super Admin API Authentication...');
  const authRes = await api('/auth/login/', null, {
    method: 'POST',
    body: JSON.stringify({ email: ADMIN_EMAIL, password: ADMIN_PASS }),
  });
  assert.strictEqual(authRes.status, 200, `Login failed: ${JSON.stringify(authRes.body)}`);
  const token = authRes.body.token || authRes.body.access;
  console.log('✅ Super Admin API token retrieved successfully.\n');

  // Launch Playwright Browser for E2E
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    // =========================================================================
    // TEST 1: BUG 02 — ACTIVE ORGANIZATION INITIALIZATION WITHOUT F5
    // =========================================================================
    console.log('------------------------------------------------------------------------------');
    console.log(' TEST 1: VERIFYING BUG 02 — ACTIVE ORGANIZATION INITIALIZATION');
    console.log('------------------------------------------------------------------------------');
    
    console.log('[*] 1.1 Navigating to Login Page in clean browser session...');
    await page.goto(`${WEB}/login`, { waitUntil: 'networkidle' });

    console.log('[*] 1.2 Submitting login form...');
    await page.fill('input[type="email"]', ADMIN_EMAIL);
    await page.fill('input[type="password"]', ADMIN_PASS);
    await page.click('button[type="submit"]');

    console.log('[*] 1.3 Waiting for navigation to /dashboard...');
    await page.waitForURL('**/dashboard', { timeout: 10000 });
    console.log('✅ PASS: Redirected to /dashboard');

    console.log('[*] 1.4 Checking Active Organization Selector in Sidebar IMMEDIATELY without F5...');
    // Wait for the select element to be rendered
    const orgSelect = await page.waitForSelector('#active-org-select', { timeout: 8000 });
    assert(orgSelect, 'Active organization select element (#active-org-select) must exist in Sidebar');

    const selectedOrgId = await orgSelect.inputValue();
    const selectedOrgText = await page.$eval('#active-org-select option:checked', el => el.textContent.trim());
    console.log(`✅ PASS: Active organization displayed immediately without F5: "${selectedOrgText}" (ID: ${selectedOrgId})`);
    assert(selectedOrgId && selectedOrgId.length > 0, 'Active organization ID must not be empty');

    const savedOrgInStorage = await page.evaluate(() => localStorage.getItem('munashi_current_org_id'));
    console.log(`✅ PASS: munashi_current_org_id persisted to localStorage: ${savedOrgInStorage}`);
    assert.strictEqual(savedOrgInStorage, selectedOrgId, 'localStorage org ID must match select element value');

    console.log('[*] 1.5 Testing hard refresh (F5) preserves selected organization...');
    await page.reload({ waitUntil: 'networkidle' });
    const reloadedOrgSelect = await page.waitForSelector('#active-org-select', { timeout: 8000 });
    const reloadedOrgId = await reloadedOrgSelect.inputValue();
    const reloadedOrgText = await page.$eval('#active-org-select option:checked', el => el.textContent.trim());
    console.log(`✅ PASS: Hard refresh (F5) restored active organization: "${reloadedOrgText}" (ID: ${reloadedOrgId})`);
    assert.strictEqual(reloadedOrgId, selectedOrgId, 'Reloaded org ID must match initial org ID');

    // =========================================================================
    // TEST 2: BUG 01 — XLSFORM METADATA PARSING & SEPARATION
    // =========================================================================
    console.log('\n------------------------------------------------------------------------------');
    console.log(' TEST 2: VERIFYING BUG 01 — XLSFORM METADATA SEPARATION (START, END, ETC.)');
    console.log('------------------------------------------------------------------------------');

    console.log('[*] 2.1 Creating dedicated test project via API...');
    const projRes = await api('/projects/', token, {
      method: 'POST',
      body: JSON.stringify({
        title: `Project XLSForm Metadata ${Date.now()}`,
        description: 'Kiểm thử tách biệt siêu dữ liệu start/end/today khỏi câu hỏi điều tra',
        sector: 'agriculture',
      }),
    });
    assert.strictEqual(projRes.status, 201, 'Project creation failed');
    const project = projRes.body;
    const projectId = project.id;
    console.log(`✅ PASS: Project created: ${project.title} (${projectId})`);

    console.log('[*] 2.2 Importing XLSForm CSV containing metadata fields (start, end, today, deviceid)...');
    const sampleCsvWithMetadata = `type,name,label,hint,required,relevant,constraint
start,start,,,no,,
end,end,,,no,,
today,today,,,no,,
deviceid,deviceid,,,no,,
text,respondent_name,Họ và tên người trả lời,Nhập đầy đủ họ và tên,yes,,
integer,age,Tuổi của người trả lời,Nhập số tuổi từ 18 trở lên,yes,,. >= 18
text,notes,Ghi chú khảo sát,Nhập ghi chú hiện trường,no,,`;

    const importRes = await api(`/projects/${projectId}/form/import-xlsform/`, token, {
      method: 'POST',
      body: JSON.stringify({
        content: sampleCsvWithMetadata,
        mode: 'replace',
        filename: 'survey_with_metadata.csv',
      }),
    });
    assert.strictEqual(importRes.status, 200, `Import failed: ${JSON.stringify(importRes.body)}`);
    assert.strictEqual(importRes.body.valid, true, 'Import result must be valid');
    console.log(`✅ PASS: XLSForm imported. Reported questionCount: ${importRes.body.questionCount}`);

    // Verify imported schema in backend
    console.log('[*] 2.3 Verifying schema stored in FormAsset...');
    const formRes = await api(`/projects/${projectId}/form/`, token);
    assert.strictEqual(formRes.status, 200, 'Failed to fetch form schema');
    const schema = formRes.body;

    // Check questions: MUST NOT contain start, end, today, deviceid
    const questionNames = schema.questions.map(q => q.name);
    console.log(`[+] Schema questions list: [${questionNames.join(', ')}]`);
    assert.strictEqual(schema.questions.length, 3, `Expected exactly 3 survey questions, got ${schema.questions.length}`);
    assert(!questionNames.includes('start'), 'questions array MUST NOT contain "start"');
    assert(!questionNames.includes('end'), 'questions array MUST NOT contain "end"');
    assert(!questionNames.includes('today'), 'questions array MUST NOT contain "today"');
    assert(!questionNames.includes('deviceid'), 'questions array MUST NOT contain "deviceid"');
    assert(questionNames.includes('respondent_name'), 'questions array must contain "respondent_name"');
    assert(questionNames.includes('age'), 'questions array must contain "age"');
    assert(questionNames.includes('notes'), 'questions array must contain "notes"');
    console.log('✅ PASS: Real survey questions (3) strictly separated from metadata');

    // Check metadata fields: MUST contain start, end, today, deviceid
    const metaList = schema.metadata || [];
    const metaNames = metaList.map(m => m.name);
    console.log(`[+] Schema metadata list: [${metaNames.join(', ')}]`);
    assert(metaNames.includes('start'), 'metadata array must contain "start"');
    assert(metaNames.includes('end'), 'metadata array must contain "end"');
    assert(metaNames.includes('today'), 'metadata array must contain "today"');
    assert(metaNames.includes('deviceid'), 'metadata array must contain "deviceid"');
    console.log('✅ PASS: Metadata array contains 4 registered XLSForm metadata fields');

    // =========================================================================
    // TEST 3: FORM BUILDER UI & PREVIEW VERIFICATION
    // =========================================================================
    console.log('\n------------------------------------------------------------------------------');
    console.log(' TEST 3: FORM BUILDER UI & PREVIEW MODAL VERIFICATION');
    console.log('------------------------------------------------------------------------------');
    
    console.log(`[*] 3.1 Navigating to Project Detail in browser: ${WEB}/projects/${projectId}...`);
    await page.goto(`${WEB}/projects/${projectId}`, { waitUntil: 'networkidle' });

    console.log('[*] 3.2 Clicking Form Builder Tab (#project-tab-builder)...');
    await page.click('#project-tab-builder');
    await page.waitForTimeout(500);

    console.log('[*] 3.3 Checking Form Builder Tab contents...');
    // Verify Metadata notice banner is rendered
    const metaBanner = await page.waitForSelector('#xlsform-metadata-banner', { timeout: 8000 });
    assert(metaBanner, 'Metadata notice banner must be visible in Form Builder');
    const bannerText = await metaBanner.textContent();
    console.log(`✅ PASS: Metadata banner is visible: "${bannerText.replace(/\s+/g, ' ').trim()}"`);
    assert(bannerText.includes('start') && bannerText.includes('end'), 'Banner must mention start and end');

    // Verify question cards: exactly 3 questions
    const questionCards = await page.$$('[id^="q-card-"]');
    console.log(`[+] Number of question cards in Form Builder canvas: ${questionCards.length}`);
    assert.strictEqual(questionCards.length, 3, 'Form Builder must render exactly 3 question cards');

    // Verify no question card exists with label "Câu hỏi start" or "Câu hỏi end"
    const pageText = await page.textContent('body');
    assert(!pageText.includes('Câu hỏi start'), 'Form Builder MUST NOT contain "Câu hỏi start"');
    assert(!pageText.includes('Câu hỏi end'), 'Form Builder MUST NOT contain "Câu hỏi end"');
    console.log('✅ PASS: Form Builder does NOT contain dummy question cards for metadata');

    // Test Preview Modal
    console.log('[*] 3.3 Opening Preview (Xem trước) modal...');
    await page.click('button:has-text("Xem trước (Preview)")');
    await page.waitForTimeout(1000);

    // Verify no input fields for start or end
    const startInputs = await page.$$('input[name="start"], textarea[name="start"]');
    const endInputs = await page.$$('input[name="end"], textarea[name="end"]');
    assert.strictEqual(startInputs.length, 0, 'Preview must NOT render input for "start"');
    assert.strictEqual(endInputs.length, 0, 'Preview must NOT render input for "end"');
    console.log('✅ PASS: Preview Modal renders clean questions without start/end text fields');

    // Close Preview drawer with Escape key
    await page.keyboard.press('Escape');
    await page.waitForTimeout(500);

    // =========================================================================
    // TEST 4: DEPLOY & PUBLIC SURVEY RUNTIME VERIFICATION
    // =========================================================================
    console.log('\n------------------------------------------------------------------------------');
    console.log(' TEST 4: DEPLOYMENT & PUBLIC SURVEY RUNTIME SUBMISSION');
    console.log('------------------------------------------------------------------------------');

    console.log('[*] 4.1 Deploying form to field via API...');
    const deployRes = await api(`/projects/${projectId}/form/deploy/`, token, {
      method: 'POST',
      body: JSON.stringify({ versionTag: 'v1.0.0', notes: 'Deploying metadata test form' }),
    });
    assert.strictEqual(deployRes.status, 200, `Deploy failed: ${JSON.stringify(deployRes.body)}`);
    console.log('✅ PASS: Form deployed as v1.0.0');

    console.log(`[*] 4.2 Navigating to Public Survey Page: ${WEB}/forms/${projectId}/fill...`);
    await page.goto(`${WEB}/forms/${projectId}/fill`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1000);

    // Verify survey page does NOT contain questions for start or end
    const surveyPageText = await page.textContent('body');
    assert(!surveyPageText.includes('Câu hỏi start'), 'Survey page MUST NOT display "Câu hỏi start"');
    assert(!surveyPageText.includes('Câu hỏi end'), 'Survey page MUST NOT display "Câu hỏi end"');

    // Verify inputs for respondent_name and age exist
    const nameInput = await page.waitForSelector('input[placeholder*="nhập"], input[type="text"]', { timeout: 5000 });
    assert(nameInput, 'Respondent name input must exist');
    await nameInput.fill('Nguyen Van Testing');
    console.log('[+] Filled respondent_name: Nguyen Van Testing');

    const ageInput = await page.$('input[type="number"]');
    if (ageInput) {
      await ageInput.fill('30');
      console.log('[+] Filled age: 30');
    }

    const textInputs = await page.$$('input[type="text"]');
    if (textInputs.length > 1) {
      await textInputs[1].fill('Khảo sát thực địa hoàn tất');
      console.log('[+] Filled notes: Khảo sát thực địa hoàn tất');
    }

    // Submit survey
    console.log('[*] 4.3 Submitting survey response...');
    const reviewBtn = await page.$('button:has-text("Rà soát thông tin"), button:has-text("Tiếp tục")');
    if (reviewBtn) {
      await reviewBtn.click();
      await page.waitForTimeout(500);
    }
    const submitBtn = await page.waitForSelector('button:has-text("Xác nhận & Gửi Phiếu"), button:has-text("Gửi phiếu")', { timeout: 5000 });
    await submitBtn.click();

    // Wait for success screen
    await page.waitForSelector(':has-text("thành công"), :has-text("Mã số phiếu")', { timeout: 10000 });
    console.log('✅ PASS: Survey submitted successfully via web runtime!');

    // =========================================================================
    // TEST 5: VERIFY DATABASE PERSISTENCE & TIMESTAMPS
    // =========================================================================
    console.log('\n------------------------------------------------------------------------------');
    console.log(' TEST 5: POSTGRESQL SUBMISSION PERSISTENCE & TIMESTAMPS AUDIT');
    console.log('------------------------------------------------------------------------------');

    console.log('[*] 5.1 Fetching submission from PostgreSQL API...');
    const subListRes = await api(`/submissions/?projectId=${projectId}`, token);
    assert.strictEqual(subListRes.status, 200, 'Failed to fetch submissions list');
    const submissions = subListRes.body.results || subListRes.body;
    assert(submissions.length >= 1, 'At least 1 submission must be recorded');
    const submission = submissions[0];
    console.log(`[+] Submission UUID: ${submission.submissionUuid}`);
    console.log(`[+] Submission answers:`, JSON.stringify(submission.answers || submission.data));

    const subAnswers = submission.answers || submission.data || {};
    assert(subAnswers.start, 'Submission MUST automatically record "start" timestamp');
    assert(subAnswers.end, 'Submission MUST automatically record "end" timestamp');
    assert(subAnswers.today, 'Submission MUST automatically record "today" date');
    assert(subAnswers.deviceid, 'Submission MUST automatically record "deviceid" identifier');

    const startDate = new Date(subAnswers.start);
    const endDate = new Date(subAnswers.end);
    assert(!isNaN(startDate.getTime()), '"start" must be a valid ISO datetime');
    assert(!isNaN(endDate.getTime()), '"end" must be a valid ISO datetime');
    assert(endDate.getTime() >= startDate.getTime(), '"end" must be greater than or equal to "start"');
    console.log(`✅ PASS: Valid start timestamp: ${subAnswers.start}`);
    console.log(`✅ PASS: Valid end timestamp:   ${subAnswers.end}`);
    console.log(`✅ PASS: Valid today date:      ${subAnswers.today}`);
    console.log(`✅ PASS: Valid deviceid:        ${subAnswers.deviceid}`);

    // =========================================================================
    // TEST 6: EXPORT PIPELINE AUDIT (CSV & XLSX WITH METADATA)
    // =========================================================================
    console.log('\n------------------------------------------------------------------------------');
    console.log(' TEST 6: EXPORT PIPELINE AUDIT (CSV & XLSX)');
    console.log('------------------------------------------------------------------------------');

    console.log('[*] 6.1 Triggering CSV Export Job...');
    const csvJobRes = await api(`/projects/${projectId}/exports/`, token, {
      method: 'POST',
      body: JSON.stringify({ format: 'csv', includeLabels: true }),
    });
    assert.strictEqual(csvJobRes.status, 201, `Failed to create CSV export job: ${JSON.stringify(csvJobRes.body)}`);
    const csvJobId = csvJobRes.body.id;
    console.log(`[+] CSV Export Job queued: ${csvJobId}. Waiting for Celery worker...`);

    // Poll for job completion (up to 15 seconds)
    let csvJob = null;
    for (let i = 0; i < 15; i++) {
      await new Promise(r => setTimeout(r, 1000));
      const pollRes = await api(`/exports/${csvJobId}/`, token);
      if (pollRes.body.status === 'completed' || pollRes.body.status === 'failed') {
        csvJob = pollRes.body;
        break;
      }
    }
    assert(csvJob, 'CSV export job polling timed out');
    assert.strictEqual(csvJob.status, 'completed', `CSV export job failed: ${JSON.stringify(csvJob)}`);
    console.log(`✅ PASS: CSV Export Job completed. Result file: ${csvJob.fileName}`);

    // Download CSV and verify headers and values
    const downloadRes = await fetch(`${API_URL}/projects/${projectId}/exports/${csvJobId}/download/`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const csvText = await downloadRes.text();
    const csvLines = csvText.trim().split('\n');
    const headerLine = csvLines[0];
    console.log(`[+] CSV Headers: ${headerLine}`);
    assert(headerLine.includes('start'), 'CSV export headers MUST include "start" column');
    assert(headerLine.includes('end'), 'CSV export headers MUST include "end" column');
    assert(headerLine.includes('respondent_name'), 'CSV export headers MUST include "respondent_name"');
    assert(csvLines.length >= 2, 'CSV export MUST include at least one data row');
    console.log(`[+] CSV Data row: ${csvLines[1]}`);
    console.log('✅ PASS: Exported CSV file contains all metadata columns (start, end) and values');

    console.log('\n==============================================================================');
    console.log(' 🎉 ALL POST-AUDIT CRITICAL BUGFIX VERIFICATIONS PASSED (100%)');
    console.log(' - BUG 01: XLSForm Metadata strictly isolated from questions & preserved in exports');
    console.log(' - BUG 02: Active Organization reactive initialization confirmed without F5');
    console.log('==============================================================================');
  } finally {
    await browser.close();
  }
}

runBugfixVerification().catch(err => {
  console.error('\n❌ VERIFICATION FAILED:', err);
  process.exit(1);
});

