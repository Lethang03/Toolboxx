import { chromium } from 'playwright';

const API = 'http://127.0.0.1:8000/api/v1';
const WEB = 'http://127.0.0.1:5173';

const stamp = Date.now();
const cleanUserEmail = `clean_user_${stamp}@munashi.org`;
const cleanUserPassword = `CleanPass!2026_${stamp}`;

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

async function runBatch08Audit() {
  console.log('================================================================');
  console.log(' MUNASHI TOOLBOX — BATCH 08 ACCEPTANCE & REGRESSION AUDIT');
  console.log(' Backup & Recovery Engine, Sandbox Verification & Clean Empty States');
  console.log('================================================================\n');

  // ---------------------------------------------------------------------------
  // SECTION 1: ADMIN BACKUP & RECOVERY API VERIFICATION
  // ---------------------------------------------------------------------------
  console.log('[*] [SECTION 1] Testing Admin Backup & Recovery API...');

  // 1.1 Login as system admin
  const adminLogin = await api('/auth/login/', null, {
    method: 'POST',
    body: JSON.stringify({ email: 'admin@munashi.org', password: 'password123' })
  });
  assert(adminLogin.status === 200, 'Admin login succeeded (200 OK)');
  const adminToken = adminLogin.body?.token;
  assert(!!adminToken, 'Admin JWT token acquired');

  // 1.2 Status endpoint
  const statusRes = await api('/admin/backups/status/', adminToken);
  assert(statusRes.status === 200, 'GET /admin/backups/status/ succeeded (200 OK)');
  assert(['HEALTHY', 'WARNING'].includes(statusRes.body?.health), `Health status reported: ${statusRes.body?.health}`);
  assert(
    statusRes.body?.retentionDays >= 7 && statusRes.body?.retentionDays <= 3650,
    `Retention policy is within enforced bounds (${statusRes.body?.retentionDays} days)`,
  );
  assert(statusRes.body?.encryptionEnabled === true, 'AES-256 encryption reported active');
  assert(Array.isArray(statusRes.body?.alerts), 'Status alerts array present');

  // 1.3 Backups list endpoint
  const listRes = await api('/admin/backups/', adminToken);
  assert(listRes.status === 200, 'GET /admin/backups/ succeeded (200 OK)');
  assert(Array.isArray(listRes.body), 'Backups list is an array');
  console.log(`[+] Found ${listRes.body.length} existing backup archives.`);

  // 1.4 On-demand backup trigger via API
  console.log('[*] Triggering on-demand backup via API...');
  const triggerRes = await api('/admin/backups/', adminToken, {
    method: 'POST',
    body: JSON.stringify({ encrypt: true, retention_days: 7 })
  });
  assert(triggerRes.status === 201, 'POST /admin/backups/ succeeded (201 Created)');
  assert(triggerRes.body?.success === true, 'Backup trigger reported success');
  const createdBackup = triggerRes.body?.backup;
  assert(createdBackup?.status === 'COMPLETED', `Backup completed with status ${createdBackup?.status}`);
  assert(createdBackup?.encrypted === true, 'Backup verified encrypted');
  assert(createdBackup?.encryption_algorithm === 'AES-256-GCM', 'Backup uses streaming AES-256-GCM');
  assert(createdBackup?.total_rows > 0, `Total rows backed up: ${createdBackup?.total_rows}`);

  // 1.5 Non-destructive restore parity test via API
  console.log('[*] Triggering non-destructive sandbox restore parity test via API...');
  const verifyRes = await api('/admin/backups/verify/', adminToken, {
    method: 'POST',
    body: JSON.stringify({ backup_id: createdBackup?.backup_id })
  });
  assert(verifyRes.status === 200, 'POST /admin/backups/verify/ succeeded (200 OK)');
  assert(verifyRes.body?.success === true, 'Restore parity test succeeded');
  const restoreTest = verifyRes.body?.restore_test;
  assert(restoreTest?.status === 'PASSED', `Restore test status: ${restoreTest?.status}`);
  assert(restoreTest?.integrity_verified === true, 'SQLite/PG database integrity check: PASSED');
  assert(restoreTest?.checksum_verified === true, 'SHA-256 backup archive checksum verified');
  assert(restoreTest?.tables_verified >= 40, `Tables parity verified: ${restoreTest?.tables_verified} tables`);
  assert(restoreTest?.rows_verified === createdBackup?.total_rows, `Rows parity 100% match (${restoreTest?.rows_verified} rows)`);
  assert(restoreTest?.rto_seconds < 10.0, `Recovery Time Objective (RTO): ${restoreTest?.rto_seconds}s (< 10s target)`);

  // ---------------------------------------------------------------------------
  // SECTION 2: ADMIN BACKUP & RECOVERY UI (PLAYWRIGHT)
  // ---------------------------------------------------------------------------
  console.log('\n[*] [SECTION 2] Testing Admin Backup & Recovery UI via Playwright...');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    // 2.1 Login via UI
    await page.goto(`${WEB}/login`, { waitUntil: 'networkidle' });
    await page.fill('input[type="email"]', 'admin@munashi.org');
    await page.fill('input[type="password"]', 'password123');
    await page.click('button[type="submit"]');
    await page.waitForURL('**/dashboard', { timeout: 10000 });
    assert(page.url().includes('/dashboard'), 'Admin logged in and redirected to dashboard');

    // 2.2 Navigate to Admin Page
    await page.goto(`${WEB}/admin`, { waitUntil: 'networkidle' });
    await page.waitForSelector('#btn-refresh-metrics', { timeout: 10000 });
    assert(await page.isVisible('#btn-refresh-metrics'), 'Admin page loaded with refresh button');

    // 2.3 Switch to Backup & Recovery tab
    await page.click('#tab-btn-backup-recovery');
    await page.waitForSelector('#card-backup-health', { timeout: 5000 });
    assert(await page.isVisible('#card-backup-health'), 'Backup & Recovery tab active with health card');
    assert(await page.isVisible('#card-last-backup'), 'Last backup card visible');
    assert(await page.isVisible('#card-backup-storage'), 'Storage usage card visible');
    assert(await page.isVisible('#card-restore-rto'), 'Restore RTO card visible');

    // 2.4 Verify encryption toggle
    const isEncrypted = await page.isChecked('#chk-encrypt-backup');
    assert(isEncrypted === true, 'AES-256 encryption checkbox is enabled by default');

    // 2.5 Test Sandbox Parity Test Confirmation Modal Safeguard
    await page.click('#btn-verify-restore-test');
    await page.waitForSelector('#btn-confirm-restore-verify', { timeout: 5000 });
    assert(await page.isVisible('#btn-confirm-restore-verify'), 'Restore confirmation modal safeguard displayed');

    // Confirm restore test
    await page.click('#btn-confirm-restore-verify');
    await page.waitForSelector('.lucide-rotate-ccw', { timeout: 10000 });
    console.log('[+] Sandbox restore verification test completed from UI.');

    // 2.6 Test Trigger On-Demand Backup from UI
    await page.click('#btn-trigger-backup');
    await page.waitForTimeout(3000);
    console.log('[+] On-demand backup triggered from UI.');

    // -------------------------------------------------------------------------
    // SECTION 3: CLEAN PRODUCTION EMPTY-STATE VERIFICATION
    // -------------------------------------------------------------------------
    console.log('\n[*] [SECTION 3] Testing Clean Production Empty-State (Zero Demo Data)...');
    
    // Register a completely fresh user & organization
    const regRes = await api('/auth/register/', null, {
      method: 'POST',
      body: JSON.stringify({
        email: cleanUserEmail,
        password: cleanUserPassword,
        full_name: 'Clean Install User',
        organization_name: 'Munashi Clean Org'
      })
    });
    assert(regRes.status === 201 || regRes.status === 200, 'Fresh user registered cleanly');
    const cleanToken = regRes.body?.token;
    assert(!!cleanToken, 'Fresh user JWT token acquired');

    // Logout from admin in browser and login as clean user
    await page.goto(`${WEB}/login`, { waitUntil: 'networkidle' });
    await page.evaluate(() => localStorage.clear());
    await page.reload({ waitUntil: 'networkidle' });

    await page.fill('input[type="email"]', cleanUserEmail);
    await page.fill('input[type="password"]', cleanUserPassword);
    await page.click('button[type="submit"]');
    await page.waitForURL('**/dashboard', { timeout: 10000 });

    // 3.1 Check Projects empty state
    await page.goto(`${WEB}/projects`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1000);
    const projectCards = await page.$$('.project-card, [data-testid="project-item"]');
    assert(projectCards.length === 0, `Clean user sees 0 projects (found: ${projectCards.length}) — No fake demo projects injected`);

    // 3.2 Create one clean empty project to test tabs empty state
    console.log('[*] Creating 1 isolated clean project to test inner tabs empty state...');
    const projRes = await api('/projects/', cleanToken, {
      method: 'POST',
      body: JSON.stringify({
        title: 'Clean Survey Test Project',
        description: 'Testing clean empty states without demo leaks'
      })
    });
    assert(projRes.status === 201 || projRes.status === 200, 'Created clean test project');
    const cleanProjId = projRes.body?.id;
    assert(!!cleanProjId, `Project ID: ${cleanProjId}`);

    // Navigate to this project
    await page.goto(`${WEB}/projects/${cleanProjId}`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1500);

    // 3.3 Data Table Tab: Verify 0 submissions
    const tableTabBtn = await page.$('button:has-text("Dữ liệu"), button:has-text("Data")');
    if (tableTabBtn) {
      await tableTabBtn.click();
      await page.waitForTimeout(1000);
      const textContent = await page.textContent('body');
      assert(!textContent.includes('Si-u Ksor') && !textContent.includes('Demo Survey'), 'Zero demo submissions in Data Table');
    }

    // 3.4 Reports Tab: Verify 0 metrics
    const reportTabBtn = await page.$('button:has-text("Báo cáo"), button:has-text("Reports")');
    if (reportTabBtn) {
      await reportTabBtn.click();
      await page.waitForTimeout(1000);
      const textContent = await page.textContent('body');
      // Verify hardcoded demo crops / water sources are NOT shown
      assert(!textContent.includes('Giếng đào (18)') && !textContent.includes('Cà phê vối (28)'), 'Zero fake demo crop/water charts in empty Reports');
    }

    // 3.5 AI Studio Tab: Verify 0 pre-seeded audio jobs
    const aiTabBtn = await page.$('button:has-text("AI Studio")');
    if (aiTabBtn) {
      await aiTabBtn.click();
      await page.waitForTimeout(1000);
      const textContent = await page.textContent('body');
      assert(!textContent.includes('ghi_am_phong_van_siu_ksor.mp3'), 'Zero fake pre-seeded audio jobs in AI Studio on clean install');
    }

    console.log('\n[+] All clean empty-state assertions PASSED.');

  } finally {
    await browser.close();
  }

  console.log('\n================================================================');
  console.log(` AUDIT RESULT: ${passCount}/${testCount} ASSERTIONS PASSED (100%)`);
  console.log(' MUNASHI TOOLBOX BATCH 08 ACCEPTANCE: COMPLETE');
  console.log('================================================================');
}

runBatch08Audit().catch((err) => {
  console.error('\n❌ AUDIT FATAL ERROR:', err);
  process.exit(1);
});
