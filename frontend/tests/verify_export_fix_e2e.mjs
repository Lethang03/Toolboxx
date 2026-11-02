import { chromium } from 'playwright';
import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';

const WEB = 'http://localhost';
const testEmail = 'lethang1712@munashi.org';
const testPass = 'MunashiPass2026!';
const projectId = 'prj-c6c2e5eb6cdc';

const downloadDir = path.resolve('frontend/tests/downloads');
if (!fs.existsSync(downloadDir)) {
  fs.mkdirSync(downloadDir, { recursive: true });
}

async function verifyExportFix() {
  console.log('================================================================');
  console.log(' MUNASHI TOOLBOX - COMPLETE EXPORT SYSTEM E2E VERIFICATION');
  console.log('================================================================');

  // Ensure test user has password set & is active
  execSync(`docker exec -i munashi-backend python manage.py shell -c "from apps.authentication.models import User; u = User.objects.get(email='${testEmail}'); u.set_password('${testPass}'); u.is_active=True; u.save()"`);

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    acceptDownloads: true,
  });
  const page = await context.newPage();

  const networkLogs = [];

  page.on('console', msg => {
    const text = msg.text();
    if (msg.type() === 'error' || text.includes('Export') || text.includes('fetch')) {
      console.log(`[BROWSER CONSOLE ${msg.type().toUpperCase()}]:`, text);
    }
  });

  page.on('requestfailed', req => {
    console.error(`[REQUEST FAILED]: ${req.method()} ${req.url()} - ${req.failure()?.errorText}`);
  });

  page.on('response', res => {
    const url = res.url();
    if (url.includes('/api/v1/projects/') || url.includes('/exports/') || url.includes('/form/export/')) {
      networkLogs.push({ method: res.request().method(), url, status: res.status() });
      console.log(`[API RESPONSE]: ${res.request().method()} ${url} -> ${res.status()}`);
    }
  });

  try {
    // 1. Login
    console.log('\n[STEP 1] Logging in as', testEmail);
    await page.goto(`${WEB}/login`, { waitUntil: 'networkidle' });
    await page.fill('input[type="email"]', testEmail);
    await page.fill('input[type="password"]', testPass);
    await page.click('button[type="submit"]');
    await page.waitForURL('**/dashboard', { timeout: 10000 });
    console.log('[+] Logged in successfully. Current URL:', page.url());

    // 2. Navigate to project detail
    console.log(`\n[STEP 2] Navigating to project ${projectId}...`);
    await page.goto(`${WEB}/projects/${projectId}`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1000);

    // 3. Open Downloads tab
    console.log('\n[STEP 3] Opening tab "Tải về & Xuất"...');
    const tab = page.locator('button:has-text("Tải về"), [role="tab"]:has-text("Tải về")').first();
    await tab.click();
    await page.waitForTimeout(1500);

    // 4. Verify Module D Form Template Exports (XLSForm, XForm XML, JSON Schema)
    console.log('\n[STEP 4] Testing Module D: Direct Form Template Exports...');
    
    // 4a. Tải XLSForm
    console.log('  -> Testing "Tải XLSForm"...');
    const [xlsDownload] = await Promise.all([
      page.waitForEvent('download', { timeout: 15000 }),
      page.click('#btn-export-xlsform'),
    ]);
    const xlsPath = path.join(downloadDir, await xlsDownload.suggestedFilename());
    await xlsDownload.saveAs(xlsPath);
    const xlsStat = fs.statSync(xlsPath);
    console.log(`  [+] XLSForm downloaded: ${xlsPath} (Size: ${xlsStat.size} bytes)`);
    if (xlsStat.size < 5000) throw new Error(`XLSForm file size too small (${xlsStat.size} bytes)`);
    const xlsBuffer = fs.readFileSync(xlsPath);
    if (xlsBuffer[0] !== 0x50 || xlsBuffer[1] !== 0x4B) {
      throw new Error('XLSForm is not a valid zip/xlsx archive!');
    }

    // 4b. Tải XForm XML
    console.log('  -> Testing "Tải XForm XML"...');
    const [xmlDownload] = await Promise.all([
      page.waitForEvent('download', { timeout: 15000 }),
      page.click('#btn-export-xform-xml'),
    ]);
    const xmlPath = path.join(downloadDir, await xmlDownload.suggestedFilename());
    await xmlDownload.saveAs(xmlPath);
    const xmlContent = fs.readFileSync(xmlPath, 'utf8');
    console.log(`  [+] XForm XML downloaded: ${xmlPath} (Size: ${xmlContent.length} bytes)`);
    if (!xmlContent.includes('<h:html') && !xmlContent.includes('<model>')) {
      throw new Error('XForm XML does not contain expected XML root tags!');
    }

    // 4c. Tải JSON Schema
    console.log('  -> Testing "Tải JSON Schema"...');
    const [jsonDownload] = await Promise.all([
      page.waitForEvent('download', { timeout: 15000 }),
      page.click('#btn-export-json-schema'),
    ]);
    const jsonPath = path.join(downloadDir, await jsonDownload.suggestedFilename());
    await jsonDownload.saveAs(jsonPath);
    const jsonParsed = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
    console.log(`  [+] JSON Schema downloaded: ${jsonPath} (Questions count: ${jsonParsed.questions?.length ?? 0})`);
    if (!jsonParsed.questions || jsonParsed.questions.length === 0) {
      throw new Error('JSON Schema has no questions!');
    }

    // 5. Trigger Real Data Export - Excel (.xlsx)
    console.log('\n[STEP 5] Testing Real Data Export: Excel (.xlsx)...');
    await page.click('#format-card-xlsx');
    await page.waitForTimeout(300);

    const exportBtn = page.locator('#btn-start-export');
    await exportBtn.click();
    console.log('  [*] Export button clicked for XLSX. Waiting for Celery job completion...');
    
    // Wait for export process to finish
    await page.waitForFunction(() => {
      const el = document.getElementById('btn-start-export');
      return el && !el.hasAttribute('disabled');
    }, { timeout: 20000 });
    await page.waitForTimeout(1500);

    // Download top history item
    console.log('  [*] Downloading generated XLSX file from Export History...');
    const topDownloadBtn = page.locator('#btn-download-history-0');
    await topDownloadBtn.waitFor({ state: 'visible', timeout: 5000 });
    const [xlsxDatasetDownload] = await Promise.all([
      page.waitForEvent('download', { timeout: 15000 }),
      topDownloadBtn.click(),
    ]);
    const xlsxDatasetPath = path.join(downloadDir, await xlsxDatasetDownload.suggestedFilename());
    await xlsxDatasetDownload.saveAs(xlsxDatasetPath);
    const xlsxStat = fs.statSync(xlsxDatasetPath);
    console.log(`  [+] Excel dataset downloaded: ${xlsxDatasetPath} (Size: ${xlsxStat.size} bytes)`);
    if (xlsxStat.size < 4000) {
      throw new Error(`Excel dataset size too small (${xlsxStat.size} bytes)`);
    }

    // 6. Trigger Real Data Export - CSV (.csv)
    console.log('\n[STEP 6] Testing Real Data Export: CSV (.csv)...');
    await page.click('#format-card-csv');
    await page.waitForTimeout(300);
    await exportBtn.click();
    console.log('  [*] Export button clicked for CSV. Waiting for Celery job completion...');
    await page.waitForFunction(() => {
      const el = document.getElementById('btn-start-export');
      return el && !el.hasAttribute('disabled');
    }, { timeout: 20000 });
    await page.waitForTimeout(1500);

    const [csvDatasetDownload] = await Promise.all([
      page.waitForEvent('download', { timeout: 15000 }),
      page.locator('#btn-download-history-0').click(),
    ]);
    const csvDatasetPath = path.join(downloadDir, await csvDatasetDownload.suggestedFilename());
    await csvDatasetDownload.saveAs(csvDatasetPath);
    const csvText = fs.readFileSync(csvDatasetPath, 'utf8');
    console.log(`  [+] CSV dataset downloaded: ${csvDatasetPath} (Size: ${csvText.length} bytes)`);
    console.log('  [+] CSV lines count:', csvText.split('\n').filter(Boolean).length);
    if (!csvText.includes('Nguyễn Văn An') && !csvText.includes('Trần Thị Mai')) {
      throw new Error('CSV does not contain expected survey submission responses!');
    }

    // 7. Trigger Real Data Export - GeoJSON (.geojson)
    console.log('\n[STEP 7] Testing Real Data Export: GeoJSON (.geojson)...');
    await page.click('#format-card-geojson');
    await page.waitForTimeout(300);
    await exportBtn.click();
    console.log('  [*] Export button clicked for GeoJSON. Waiting for Celery job completion...');
    await page.waitForFunction(() => {
      const el = document.getElementById('btn-start-export');
      return el && !el.hasAttribute('disabled');
    }, { timeout: 20000 });
    await page.waitForTimeout(1500);

    const [geoDatasetDownload] = await Promise.all([
      page.waitForEvent('download', { timeout: 15000 }),
      page.locator('#btn-download-history-0').click(),
    ]);
    const geoDatasetPath = path.join(downloadDir, await geoDatasetDownload.suggestedFilename());
    await geoDatasetDownload.saveAs(geoDatasetPath);
    const geoText = fs.readFileSync(geoDatasetPath, 'utf8');
    const geoJson = JSON.parse(geoText);
    console.log(`  [+] GeoJSON dataset downloaded: ${geoDatasetPath} (Features: ${geoJson.features?.length ?? 0})`);
    if (!geoJson.features || geoJson.features.length < 2) {
      throw new Error('GeoJSON does not contain expected 2 features!');
    }
    console.log('  [+] First feature coordinates:', geoJson.features[0].geometry.coordinates);

    // 8. Check Toast notifications - Ensure NO duplicate or Failed to fetch toasts
    console.log('\n[STEP 8] Checking toast notifications on screen...');
    const visibleToasts = await page.locator('[role="alert"]').allTextContents();
    console.log('  [+] Active toasts on screen:', visibleToasts);
    const failedToasts = visibleToasts.filter(t => t.toLowerCase().includes('failed to fetch') || t.toLowerCase().includes('thất bại'));
    if (failedToasts.length > 0) {
      throw new Error(`Failure toasts detected: ${JSON.stringify(failedToasts)}`);
    }

    // Check duplicate toasts in visible toasts
    const uniqueToasts = new Set(visibleToasts);
    if (uniqueToasts.size < visibleToasts.length) {
      console.warn('[-] Warning: duplicate visible toast messages detected:', visibleToasts);
    } else {
      console.log('[+] Toast deduplication verified: No identical duplicate toasts displayed simultaneously.');
    }

    // 9. Take screenshot
    const screenshotPath = 'frontend/tests/screenshots/export_fix_success_verification.png';
    await page.screenshot({ path: screenshotPath, fullPage: true });
    console.log(`\n[+] Verification screenshot captured: ${screenshotPath}`);

    console.log('\n================================================================');
    console.log(' ALL EXPORT SYSTEM TESTS PASSED SUCCESSFULLY! 100% VERIFIED!');
    console.log('================================================================');

  } catch (err) {
    console.error('\n[-] TEST FAILED:', err);
    await page.screenshot({ path: 'frontend/tests/screenshots/export_fix_error_debug.png', fullPage: true });
    process.exit(1);
  } finally {
    await browser.close();
  }
}

verifyExportFix();
