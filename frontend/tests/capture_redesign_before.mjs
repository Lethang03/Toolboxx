import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const WEB = 'http://localhost';
const outDir = path.join(process.cwd(), 'frontend', 'tests', 'screenshots', 'redesign_before');
if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

async function run() {
  console.log('[*] Capturing BEFORE screenshots for Redesign Audit...');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  // 1. Login Page
  await page.goto(`${WEB}/login`, { waitUntil: 'networkidle' });
  await page.screenshot({ path: path.join(outDir, '01_login_before.png'), fullPage: true });
  console.log('✅ Captured 01_login_before.png');

  // Login
  await page.fill('input[type="email"]', 'admin@munashi.org');
  await page.fill('input[type="password"]', 'MunashiAdmin2026!');
  await page.click('button[type="submit"]');
  await page.waitForURL('**/dashboard', { timeout: 10000 });

  // 2. Dashboard
  await page.screenshot({ path: path.join(outDir, '02_dashboard_before.png'), fullPage: true });
  console.log('✅ Captured 02_dashboard_before.png');

  // 3. Projects List
  await page.goto(`${WEB}/projects`, { waitUntil: 'networkidle' });
  await page.screenshot({ path: path.join(outDir, '03_projects_before.png'), fullPage: true });
  console.log('✅ Captured 03_projects_before.png');

  // 4. Project Detail
  const projId = 'prj-67eccd5d1ce9';
  await page.goto(`${WEB}/projects/${projId}`, { waitUntil: 'networkidle' });
  await page.screenshot({ path: path.join(outDir, '04_project_detail_before.png'), fullPage: true });
  console.log('✅ Captured 04_project_detail_before.png');

  // 5. Data Table
  await page.click('button:has-text("Dữ liệu")');
  await page.waitForSelector('#table-submissions', { timeout: 6000 }).catch(() => {});
  await page.screenshot({ path: path.join(outDir, '05_data_table_before.png'), fullPage: true });
  console.log('✅ Captured 05_data_table_before.png');

  // 6. Downloads Tab
  await page.click('button:has-text("Tải về & Xuất")');
  await page.waitForSelector('#format-card-xlsx, #format-card-csv', { timeout: 6000 }).catch(() => {});
  await page.screenshot({ path: path.join(outDir, '06_downloads_before.png'), fullPage: true });
  console.log('✅ Captured 06_downloads_before.png');

  // 7. Public Survey Form
  await page.goto(`${WEB}/survey/${projId}`, { waitUntil: 'networkidle' });
  await page.screenshot({ path: path.join(outDir, '07_survey_before.png'), fullPage: true });
  console.log('✅ Captured 07_survey_before.png');

  await browser.close();
  console.log('🎉 All BEFORE screenshots saved to:', outDir);
}

run().catch(err => {
  console.error('Error capturing before screenshots:', err);
  process.exit(1);
});
