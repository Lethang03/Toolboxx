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

async function runExportLocalizationE2E() {
  console.log('================================================================');
  console.log(' MUNASHI TOOLBOX - EXPORT LOCALIZATION (LABELS & CHOICES) E2E');
  console.log('================================================================');

  // Ensure test user has password set & is active
  execSync(`docker exec -i munashi-backend python manage.py shell -c "from apps.authentication.models import User; u = User.objects.get(email='${testEmail}'); u.set_password('${testPass}'); u.is_active=True; u.save()"`);

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    acceptDownloads: true,
  });
  const page = await context.newPage();

  page.on('console', msg => {
    const text = msg.text();
    if (msg.type() === 'error' || text.includes('Export') || text.includes('Download')) {
      console.log(`[BROWSER CONSOLE ${msg.type().toUpperCase()}]:`, text);
    }
  });

  try {
    // 1. Login
    console.log('\n[STEP 1] Logging in as', testEmail);
    await page.goto(`${WEB}/login`, { waitUntil: 'networkidle' });
    await page.fill('input[type="email"]', testEmail);
    await page.fill('input[type="password"]', testPass);
    await page.click('#btn-login-submit');
    await page.waitForURL('**/dashboard', { timeout: 10000 });
    console.log('[+] Logged in. URL:', page.url());

    // 2. Navigate to Project Downloads Tab
    console.log(`\n[STEP 2] Navigating to project ${projectId}...`);
    await page.goto(`${WEB}/projects/${projectId}`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1000);

    const tab = page.locator('button:has-text("Tải về"), [role="tab"]:has-text("Tải về")').first();
    await tab.click();
    await page.waitForTimeout(1500);

    // --------------------------------------------------------------------------
    // TEST A: EXPORT EASY-READ — VIETNAMESE LABELS & CHOICES (.xlsx)
    // --------------------------------------------------------------------------
    console.log('\n[STEP 3] Testing Export Mode A: Xuất dễ đọc — Tiếng Việt (.xlsx)...');
    
    // Select Mode Card "Xuất dễ đọc — Tiếng Việt"
    const labelsModeCard = page.locator('#mode-card-labels');
    await labelsModeCard.click();
    await page.waitForTimeout(300);

    // Select Format XLSX
    await page.click('#format-card-xlsx');
    await page.waitForTimeout(300);

    // Click Export Button
    const exportBtn = page.locator('#btn-start-export');
    await exportBtn.click();
    console.log('  [*] Export button clicked for Vietnamese XLSX. Waiting for Celery job completion...');

    await page.waitForFunction(() => {
      const el = document.getElementById('btn-start-export');
      return el && !el.hasAttribute('disabled');
    }, { timeout: 25000 });
    await page.waitForTimeout(1500);

    // Download generated file from top of Export History
    console.log('  [*] Downloading generated Vietnamese XLSX from Export History...');
    const topDownloadBtn = page.locator('#btn-download-history-0');
    await topDownloadBtn.waitFor({ state: 'visible', timeout: 5000 });
    
    const [xlsxViDownload] = await Promise.all([
      page.waitForEvent('download', { timeout: 1500 }),
      topDownloadBtn.click(),
    ]);

    const xlsxViPath = path.join(downloadDir, await xlsxViDownload.suggestedFilename());
    await xlsxViDownload.saveAs(xlsxViPath);
    console.log(`  [+] Downloaded: ${xlsxViPath} (Size: ${fs.statSync(xlsxViPath).size} bytes)`);

    // Verify XLSX content using Python helper
    console.log('  [*] Verifying Vietnamese XLSX content via Python openpyxl...');
    const pyOutputVi = execSync(`python frontend/tests/verify_exported_file.py "${xlsxViPath}" labels`).toString();
    console.log('  [+] Python verification output:\n', pyOutputVi.trim());

    // --------------------------------------------------------------------------
    // TEST B: EXPORT RAW DATA — TECHNICAL XML NAMES & CODES (.xlsx)
    // --------------------------------------------------------------------------
    console.log('\n[STEP 4] Testing Export Mode B: Xuất dữ liệu gốc (Raw XML Names)...');
    
    // Select Mode Card "Xuất dữ liệu gốc (XML Names)"
    await page.click('#mode-card-raw');
    await page.waitForTimeout(300);

    // Click Export Button
    await exportBtn.click();
    console.log('  [*] Export button clicked for Raw XLSX. Waiting for Celery job completion...');

    await page.waitForFunction(() => {
      const el = document.getElementById('btn-start-export');
      return el && !el.hasAttribute('disabled');
    }, { timeout: 25000 });
    await page.waitForTimeout(1500);

    // Download generated Raw file
    console.log('  [*] Downloading generated Raw XLSX from Export History...');
    const [xlsxRawDownload] = await Promise.all([
      page.waitForEvent('download', { timeout: 15000 }),
      page.locator('#btn-download-history-0').click(),
    ]);

    const xlsxRawPath = path.join(downloadDir, await xlsxRawDownload.suggestedFilename());
    await xlsxRawDownload.saveAs(xlsxRawPath);
    console.log(`  [+] Downloaded: ${xlsxRawPath} (Size: ${fs.statSync(xlsxRawPath).size} bytes)`);

    // Verify Raw XLSX content using Python
    console.log('  [*] Verifying Raw XLSX content via Python openpyxl...');
    const pyOutputRaw = execSync(`python frontend/tests/verify_exported_file.py "${xlsxRawPath}" raw`).toString();
    console.log('  [+] Python verification output:\n', pyOutputRaw.trim());

    // --------------------------------------------------------------------------
    // TEST C: CSV EXPORT WITH UTF-8 BOM
    // --------------------------------------------------------------------------
    console.log('\n[STEP 5] Testing CSV Export with Vietnamese Labels & UTF-8 BOM...');
    await page.click('#mode-card-labels');
    await page.waitForTimeout(300);
    await page.click('#format-card-csv');
    await page.waitForTimeout(300);

    await exportBtn.click();
    console.log('  [*] Export button clicked for CSV. Waiting for Celery job completion...');

    await page.waitForFunction(() => {
      const el = document.getElementById('btn-start-export');
      return el && !el.hasAttribute('disabled');
    }, { timeout: 25000 });
    await page.waitForTimeout(1500);

    const [csvDownload] = await Promise.all([
      page.waitForEvent('download', { timeout: 15000 }),
      page.locator('#btn-download-history-0').click(),
    ]);

    const csvPath = path.join(downloadDir, await csvDownload.suggestedFilename());
    await csvDownload.saveAs(csvPath);
    console.log(`  [+] Downloaded CSV: ${csvPath} (Size: ${fs.statSync(csvPath).size} bytes)`);

    // Verify BOM and UTF-8 content
    const csvBuffer = fs.readFileSync(csvPath);
    const hasBom = csvBuffer[0] === 0xEF && csvBuffer[1] === 0xBB && csvBuffer[2] === 0xBF;
    console.log('  [+] UTF-8 BOM Header present:', hasBom);
    if (!hasBom) throw new Error('CSV is missing UTF-8 BOM header required for Excel compatibility!');

    const csvText = fs.readFileSync(csvPath, 'utf8');
    if (!csvText.includes('Mã bản ghi (ID)') || !csvText.includes('Tên người khảo sát') || !csvText.includes('Đồng ý') || !csvText.includes('Miền Trung')) {
      throw new Error('CSV content does not contain expected Vietnamese labels and choice translations!');
    }
    console.log('  [+] Verified 100%: CSV contains UTF-8 BOM and correct Vietnamese accented strings!');

    // --------------------------------------------------------------------------
    // TEST D: SCREENSHOT & FINISH
    // --------------------------------------------------------------------------
    const screenshotPath = 'frontend/tests/screenshots/export_localization_success.png';
    await page.screenshot({ path: screenshotPath, fullPage: true });
    console.log(`\n[+] Verification screenshot captured: ${screenshotPath}`);

    console.log('\n================================================================');
    console.log(' ALL EXPORT LOCALIZATION TESTS COMPLETED SUCCESSFULLY! 100% PASS');
    console.log('================================================================');

  } catch (err) {
    console.error('\n[-] TEST FAILED:', err);
    process.exit(1);
  } finally {
    await browser.close();
  }
}

runExportLocalizationE2E();
