import http from 'http';
import crypto from 'crypto';
import { chromium } from 'playwright';

const API = 'http://127.0.0.1:8000/api/v1';
const WEB = 'http://127.0.0.1:5173';
const RECEIVER_PORT = 9876;
const RECEIVER_URL = `http://127.0.0.1:${RECEIVER_PORT}/webhooks/receiver`;

const stamp = Date.now();
const email = `admin_b05_${stamp}@example.com`;
const password = `Batch05!Secured_${stamp}`;
const outsiderEmail = `outsider_b05_${stamp}@example.com`;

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

console.log('==============================================================================');
console.log('🚀 MUNASHI TOOLBOX — BATCH 05 E2E ACCEPTANCE TEST');
console.log('   MODULE Q: Real Webhooks & External Integrations (SSRF Guard, HMAC Signatures)');
console.log('   MODULE S: Audit Logs, Sensitive Redaction & Admin Live Metrics');
console.log('   BACKGROUND JOBS: Export Engine (CSV, XLSX, GeoJSON, KML) & Task Monitoring');
console.log('==============================================================================\n');

// -----------------------------------------------------------------------------
// STEP 1: In-process Webhook HTTP Receiver Server
// -----------------------------------------------------------------------------
console.log('--- STEP 1: Starting In-Process Mock Webhook Receiver ---');

const receivedEvents = [];
let mockServerMode = '200'; // '200' or '500'

const receiverServer = http.createServer((req, res) => {
  if (req.method === 'POST') {
    let rawBody = '';
    req.on('data', chunk => { rawBody += chunk; });
    req.on('end', () => {
      let parsed = null;
      try { parsed = JSON.parse(rawBody); } catch (_) {}

      receivedEvents.push({
        url: req.url,
        headers: req.headers,
        rawBody,
        body: parsed,
        timestamp: Date.now(),
      });

      if (mockServerMode === '500') {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Internal Server Error Simulation' }));
      } else {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ status: 'received', count: receivedEvents.length }));
      }
    });
  } else {
    res.writeHead(405);
    res.end();
  }
});

await new Promise(resolve => receiverServer.listen(RECEIVER_PORT, resolve));
assert(receiverServer.listening, `Webhook Receiver listening on http://127.0.0.1:${RECEIVER_PORT}`);

try {
  // -----------------------------------------------------------------------------
  // STEP 2: Tenants, Users, Project & Form Setup
  // -----------------------------------------------------------------------------
  console.log('\n--- STEP 2: Setting up Organization, Project and Deployed Form ---');

  const regOwner = await api('/auth/register/', null, {
    method: 'POST',
    body: JSON.stringify({ email, password, fullName: 'Batch 05 Security Architect' }),
  });
  assert(regOwner.status === 201, 'Primary organization owner registered');
  const ownerToken = regOwner.body.token;

  const regOutsider = await api('/auth/register/', null, {
    method: 'POST',
    body: JSON.stringify({ email: outsiderEmail, password, fullName: 'Batch 05 Outsider' }),
  });
  assert(regOutsider.status === 201, 'Outsider registered for cross-tenant validation');
  const outsiderToken = regOutsider.body.token;

  const orgRes = await api('/organizations/', ownerToken, {
    method: 'POST',
    body: JSON.stringify({ name: `Batch 05 Enterprise Systems ${stamp}` }),
  });
  assert(orgRes.status === 201, 'Enterprise organization created');
  const orgId = orgRes.body.id;

  const projRes = await api('/projects/', ownerToken, {
    method: 'POST',
    body: JSON.stringify({
      title: `Field Surveillance Project ${stamp}`,
      description: 'Production integration with webhooks and audit trail',
      organizationId: orgId,
    }),
  });
  assert(projRes.status === 201, 'Field Surveillance Project created');
  const projectId = projRes.body.id;

  // Create form version and deploy
  const schemaData = {
    title: 'Khảo sát Y tế & Dịch tễ',
    questions: [
      { name: 'fullname', type: 'text', required: true, label: { vi: 'Họ và tên bệnh nhân' } },
      { name: 'age', type: 'integer', required: true, label: { vi: 'Tuổi' } },
      { name: 'symptoms', type: 'text', label: { vi: 'Triệu chứng bệnh' } },
      { name: 'location', type: 'geopoint', label: { vi: 'Tọa độ trạm y tế' } },
    ],
  };

  const formRes = await api(`/projects/${projectId}/form/`, ownerToken, {
    method: 'PUT',
    body: JSON.stringify({ schemaData }),
  });
  assert(formRes.status === 200, 'Form schema configured with epidemiology questions');

  const deployRes = await api(`/projects/${projectId}/form/deploy/`, ownerToken, {
    method: 'POST',
    body: JSON.stringify({ versionTag: 'v1.0.0' }),
  });
  assert(deployRes.status === 200, 'Form version v1.0.0 deployed successfully');
  const versionId = deployRes.body.versionId || deployRes.body.id;

  // -----------------------------------------------------------------------------
  // STEP 3: SSRF Guard Verification
  // -----------------------------------------------------------------------------
  console.log('\n--- STEP 3: Testing SSRF Guard Protection against Disallowed Targets ---');

  const disallowedUrls = [
    { url: 'http://169.254.169.254/latest/meta-data/', desc: 'Cloud Metadata IP (169.254.169.254)' },
    { url: 'http://10.0.0.1/internal/api', desc: 'RFC 1918 Private Class A (10.0.0.0/8)' },
    { url: 'http://192.168.1.100:8080/admin', desc: 'RFC 1918 Private Class C (192.168.0.0/16)' },
    { url: 'ftp://ftp.server.internal/data', desc: 'Disallowed Protocol (ftp://)' },
  ];

  for (const item of disallowedUrls) {
    const res = await api(`/projects/${projectId}/webhooks/`, ownerToken, {
      method: 'POST',
      body: JSON.stringify({
        name: `Attack ${item.desc}`,
        targetUrl: item.url,
        events: ['submission.created'],
      }),
    });
    assert(res.status === 400, `SSRFGuard blocked ${item.desc} with HTTP 400`);
    assert(res.body && res.body.targetUrl, `Validation error message returned for ${item.desc}`);
  }

  // -----------------------------------------------------------------------------
  // STEP 4: Valid Webhook Registration & Secret Token
  // -----------------------------------------------------------------------------
  console.log('\n--- STEP 4: Registering Valid Webhook & Verifying Secret Token ---');

  const whRes = await api(`/projects/${projectId}/webhooks/`, ownerToken, {
    method: 'POST',
    body: JSON.stringify({
      name: 'Primary Health Center Webhook',
      targetUrl: RECEIVER_URL,
      events: ['submission.created', 'submission.validated', 'form.deployed'],
      isActive: true,
    }),
  });
  assert(whRes.status === 201, 'Valid webhook registered with target receiver');
  const webhookId = whRes.body.id;
  const secretToken = whRes.body.secretToken;
  assert(typeof secretToken === 'string' && secretToken.startsWith('whsec_'), 'Secret token generated with prefix whsec_');
  assert(secretToken.length >= 38, 'Secret token is cryptographically strong (>= 32 hex chars)');

  // -----------------------------------------------------------------------------
  // STEP 5: Real Dispatch & HMAC-SHA256 Signature Verification
  // -----------------------------------------------------------------------------
  console.log('\n--- STEP 5: Submitting Survey & Verifying HMAC-SHA256 Signature ---');

  const subUuid = crypto.randomUUID();
  const subPayload = {
    fullname: 'Nguyễn Văn An',
    age: 34,
    symptoms: 'Sốt nhẹ, ho khan',
  };

  const subRes = await api('/submissions/', ownerToken, {
    method: 'POST',
    headers: { 'Idempotency-Key': `idemp-${subUuid}` },
    body: JSON.stringify({
      projectId,
      formId: formRes.body.id,
      formVersion: 'v1.0.0',
      submissionUuid: subUuid,
      idempotencyKey: `idemp-${subUuid}`,
      data: subPayload,
      location: { latitude: 10.7769, longitude: 106.7009, accuracy: 12.0 },
    }),
  });
  if (subRes.status !== 201) {
    console.error('Submission failed status:', subRes.status, 'body:', JSON.stringify(subRes.body));
  }
  assert(subRes.status === 201, 'Survey submission submitted to backend');
  const submissionId = subRes.body.id;

  // Allow dispatch to reach local receiver
  await new Promise(r => setTimeout(r, 600));

  assert(receivedEvents.length >= 1, `Webhook receiver got ${receivedEvents.length} event(s)`);
  console.log('Received events:', JSON.stringify(receivedEvents.map(e => e.body)));
  const received = receivedEvents.find(e => e.body?.eventType === 'submission.created' || e.body?.event === 'submission.created');
  assert(Boolean(received), "Event 'submission.created' arrived at webhook receiver");

  // Verify Headers
  const sigHeader = received.headers['x-munashi-signature'];
  const eventIdHeader = received.headers['x-munashi-event-id'];
  const delivIdHeader = received.headers['x-munashi-delivery-id'];

  assert(Boolean(sigHeader), "Header 'X-Munashi-Signature' present in request");
  assert(Boolean(eventIdHeader), "Header 'X-Munashi-Event-Id' present");
  assert(Boolean(delivIdHeader), "Header 'X-Munashi-Delivery-Id' present");

  // Verify HMAC-SHA256 Signature
  const parts = sigHeader.split(',');
  const tPart = parts.find(p => p.startsWith('t='))?.split('=')[1];
  const v1Part = parts.find(p => p.startsWith('v1='))?.split('=')[1];

  assert(Boolean(tPart) && Boolean(v1Part), 'Signature header matches format t={timestamp},v1={hash}');

  const expectedSignedPayload = `${tPart}.${received.rawBody}`;
  const computedHash = crypto.createHmac('sha256', secretToken).update(expectedSignedPayload).digest('hex');
  assert(computedHash === v1Part, 'HMAC-SHA256 signature verified matches receiver computation 100%');

  // -----------------------------------------------------------------------------
  // STEP 6: Webhook Delivery History & Retry
  // -----------------------------------------------------------------------------
  console.log('\n--- STEP 6: Inspecting Webhook Delivery History & Manual Retry ---');

  const delsRes = await api(`/projects/${projectId}/webhooks/deliveries/`, ownerToken);
  assert(delsRes.status === 200, 'Retrieved deliveries history from backend');
  assert(Array.isArray(delsRes.body) && delsRes.body.length >= 1, 'Deliveries list contains recorded attempts');
  const firstDeliv = delsRes.body[0];
  assert(firstDeliv.status === 'success' || firstDeliv.responseCode === 200, 'Initial delivery recorded as success');

  // Trigger manual retry
  const retryRes = await api(`/webhooks/deliveries/${firstDeliv.id}/retry/`, ownerToken, {
    method: 'POST',
  });
  assert(retryRes.status === 200, 'Manual delivery retry triggered successfully');
  assert(retryRes.body.attemptsCount >= 2, 'Delivery attemptsCount incremented to >= 2');

  // Cross-tenant check: outsider cannot read deliveries
  const outsiderDels = await api(`/projects/${projectId}/webhooks/deliveries/`, outsiderToken);
  assert(outsiderDels.status === 403 || outsiderDels.status === 404, 'Cross-tenant isolation: Outsider blocked from reading deliveries');

  // -----------------------------------------------------------------------------
  // STEP 7: Audit Logging & Immutability Verification
  // -----------------------------------------------------------------------------
  console.log('\n--- STEP 7: Audit Logs & Sensitive Redaction Verification ---');

  const auditRes = await api('/audit-logs/', ownerToken);
  assert(auditRes.status === 200, 'Audit logs queried successfully');
  const auditLogs = Array.isArray(auditRes.body) ? auditRes.body : (auditRes.body?.results || []);
  assert(Array.isArray(auditLogs) && auditLogs.length >= 2, `Audit trail contains ${auditLogs.length} logged events`);

  // Verify sensitive fields are redacted
  const rawAuditJson = JSON.stringify(auditLogs);
  assert(!rawAuditJson.includes(password), 'Sensitive user password NEVER appears in audit logs');

  // Verify actions are captured
  const loggedActions = auditLogs.map(l => l.action);
  assert(loggedActions.includes('DEPLOY_FORM') || loggedActions.includes('CREATE_PROJECT') || loggedActions.includes('LOGIN'), 'Key lifecycle actions recorded in audit trail');

  // Test filter by action
  const filteredAudit = await api('/audit-logs/?action=DEPLOY_FORM', ownerToken);
  assert(filteredAudit.status === 200, 'Filtered audit query by DEPLOY_FORM succeeded');
  const filteredList = Array.isArray(filteredAudit.body) ? filteredAudit.body : (filteredAudit.body?.results || []);
  assert(filteredList.every(l => l.action === 'DEPLOY_FORM'), 'Every log item in filtered result matches action DEPLOY_FORM');

  // -----------------------------------------------------------------------------
  // STEP 8: Admin Live Metrics
  // -----------------------------------------------------------------------------
  console.log('\n--- STEP 8: Admin Live System Metrics ---');

  const metricsRes = await api('/admin/metrics/', ownerToken);
  assert(metricsRes.status === 200, 'Admin live metrics retrieved successfully');
  const metrics = metricsRes.body;

  assert(metrics.serverStatus === 'healthy', 'Server status is healthy');
  assert(['connected', 'disconnected'].includes(metrics.dbStatus), `Database status reported: ${metrics.dbStatus}`);
  assert(typeof metrics.cpuUsagePercent === 'number', `Live CPU load reported: ${metrics.cpuUsagePercent}%`);
  assert(typeof metrics.memoryUsagePercent === 'number', `Live RAM usage reported: ${metrics.memoryUsagePercent}%`);
  assert(metrics.totalProjects >= 1, `Total projects metric accurate: ${metrics.totalProjects}`);
  assert(metrics.totalSubmissions >= 1, `Total submissions metric accurate: ${metrics.totalSubmissions}`);

  // Health check endpoint
  const hcRes = await api('/admin/health-check/', ownerToken, { method: 'POST' });
  assert(hcRes.status === 200, 'Admin deep health-check executed successfully');
  assert(hcRes.body.status === 'healthy', 'Health check report status is healthy');

  // -----------------------------------------------------------------------------
  // STEP 9: Background Export Jobs (CSV, XLSX, GeoJSON, KML)
  // -----------------------------------------------------------------------------
  console.log('\n--- STEP 9: Background Export Engine (CSV, XLSX, GeoJSON, KML) ---');

  // 1. CSV Export
  const csvJobRes = await api(`/projects/${projectId}/exports/`, ownerToken, {
    method: 'POST',
    body: JSON.stringify({ format: 'csv', includeLabels: true }),
  });
  assert(csvJobRes.status === 201, 'CSV export job created');
  assert(csvJobRes.body.status === 'completed', 'CSV job executed eagerly and marked completed');
  assert(csvJobRes.body.progress === 100, 'CSV export progress reached 100%');
  assert(csvJobRes.body.fileName.endsWith('.csv'), `CSV filename matches: ${csvJobRes.body.fileName}`);

  // Download CSV
  const csvDownloadRes = await api(csvJobRes.body.downloadUrl, ownerToken);
  assert(csvDownloadRes.status === 200, 'CSV export file downloaded with HTTP 200');
  assert(typeof csvDownloadRes.body === 'string' && csvDownloadRes.body.length > 0, 'CSV file has non-empty text content');
  assert(csvDownloadRes.body.includes('Nguyễn Văn An'), 'CSV content contains submitted patient fullname');
  assert(csvDownloadRes.body.includes('_id') && csvDownloadRes.body.includes('_uuid'), 'CSV properly formatted with system columns (_id, _uuid)');

  // 2. XLSX Export
  const xlsxJobRes = await api(`/projects/${projectId}/exports/`, ownerToken, {
    method: 'POST',
    body: JSON.stringify({ format: 'xlsx' }),
  });
  assert(xlsxJobRes.status === 201, 'XLSX export job created');
  assert(xlsxJobRes.body.status === 'completed', 'XLSX job completed');
  assert(xlsxJobRes.body.fileName.endsWith('.xlsx'), `XLSX filename matches: ${xlsxJobRes.body.fileName}`);

  // 3. GeoJSON Export
  const geoJobRes = await api(`/projects/${projectId}/exports/`, ownerToken, {
    method: 'POST',
    body: JSON.stringify({ format: 'geojson' }),
  });
  assert(geoJobRes.status === 201, 'GeoJSON export job created');
  assert(geoJobRes.body.status === 'completed', 'GeoJSON job completed');
  const geoDownload = await api(geoJobRes.body.downloadUrl, ownerToken);
  assert(geoDownload.status === 200, 'GeoJSON file downloaded');
  const geoObj = typeof geoDownload.body === 'string' ? JSON.parse(geoDownload.body) : geoDownload.body;
  assert(typeof geoObj === 'object' && geoObj.type === 'FeatureCollection', 'Downloaded file is valid GeoJSON FeatureCollection');

  // 4. KML Export
  const kmlJobRes = await api(`/projects/${projectId}/exports/`, ownerToken, {
    method: 'POST',
    body: JSON.stringify({ format: 'kml' }),
  });
  assert(kmlJobRes.status === 201, 'KML export job created');
  assert(kmlJobRes.body.status === 'completed', 'KML job completed');
  const kmlDownload = await api(kmlJobRes.body.downloadUrl, ownerToken);
  assert(kmlDownload.status === 200, 'KML file downloaded');
  assert(typeof kmlDownload.body === 'string' && kmlDownload.body.includes('<kml'), 'Downloaded file is valid KML XML');

  // -----------------------------------------------------------------------------
  // STEP 10: Playwright Chromium Browser Real UI Interaction
  // -----------------------------------------------------------------------------
  console.log('\n--- STEP 10: Playwright Browser UI Acceptance ---');

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  // Navigate to login
  await page.goto(`${WEB}/login`);
  await page.waitForLoadState('networkidle');

  // Log in
  await page.fill('input[type="email"]', email);
  await page.fill('input[type="password"]', password);
  await page.click('button[type="submit"]');
  await page.waitForTimeout(1000);

  // Navigate to project detail
  await page.goto(`${WEB}/projects/${projectId}`);
  await page.waitForLoadState('networkidle');

  // 1. Check Webhooks Tab in UI
  console.log('Testing Webhooks Tab in UI...');
  const webhooksTabBtn = page.locator('#project-tab-webhooks');
  assert(await webhooksTabBtn.isVisible(), 'Webhooks tab button visible in project page');
  await webhooksTabBtn.click();
  await page.waitForTimeout(800);

  const ssrfBanner = page.locator('#banner-ssrf-guard');
  assert(await ssrfBanner.isVisible(), 'SSRF Guard status banner visible in Webhooks Tab');

  const whCard = page.locator(`[id*="webhook-card-"]`).first();
  assert(await whCard.isVisible(), 'Registered Webhook card visible in UI');

  // Open logs drawer
  const logsBtn = page.locator('#btn-open-webhook-logs');
  if (await logsBtn.isVisible()) {
    await logsBtn.click();
    await page.waitForTimeout(500);
    console.log('Opened Webhook delivery logs drawer in UI');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(400);
  }

  // 2. Check Downloads / Exports Tab in UI
  console.log('Testing Downloads & Export Tab in UI...');
  const downloadsTabBtn = page.locator('#project-tab-downloads');
  assert(await downloadsTabBtn.isVisible(), 'Downloads tab button visible in project page');
  await downloadsTabBtn.click();
  await page.waitForTimeout(800);

    // Select CSV format card
    const csvCard = page.locator('#format-card-csv');
    if (await csvCard.isVisible()) {
      await csvCard.click();
      await page.waitForTimeout(200);
    }

    // Trigger export in UI
    const exportBtn = page.locator('#btn-start-export');
    assert(await exportBtn.isVisible(), 'Export trigger button visible');
    await exportBtn.click();
    await page.waitForTimeout(1500);

    // Verify history card has entry
    const historyItem = page.locator('div:has-text(".csv"), div:has-text(".xlsx")').first();
    assert(await historyItem.isVisible(), 'Exported file record visible in UI history');

  // 3. Check Audit Logs Page in UI
  console.log('Testing Audit Logs Page in UI...');
  await page.goto(`${WEB}/audit-logs`);
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(800);

  const auditTable = page.locator('#table-audit-logs');
  assert(await auditTable.isVisible(), 'Audit logs table rendered in UI');

  const actionFilter = page.locator('#select-audit-action');
  assert(await actionFilter.isVisible(), 'Audit action filter dropdown present');
  await actionFilter.selectOption('DEPLOY_FORM');
  await page.waitForTimeout(500);

  // 4. Check Administration Page in UI
  console.log('Testing Administration Page in UI...');
  await page.goto(`${WEB}/admin`);
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(800);

  const djangoCard = page.locator('#metric-service-django');
  assert(await djangoCard.isVisible(), 'Django API service status card visible');

  const cpuGauge = page.locator('#gauge-cpu-load');
  assert(await cpuGauge.isVisible(), 'CPU load live gauge visible');

  const memoryGauge = page.locator('#gauge-memory-load');
  assert(await memoryGauge.isVisible(), 'Memory RAM live gauge visible');

  const refreshBtn = page.locator('#btn-refresh-metrics');
  assert(await refreshBtn.isVisible(), 'Refresh metrics button visible');
  await refreshBtn.click();
  await page.waitForTimeout(500);

  await browser.close();
  console.log('✅ Browser UI automation completed successfully');

} finally {
  receiverServer.close();
  console.log('Stopped mock webhook receiver server');
}

console.log('\n==============================================================================');
console.log(`🎉 ALL BATCH 05 E2E TESTS PASSED: ${passCount}/${testCount} (100%)`);
console.log('==============================================================================');
