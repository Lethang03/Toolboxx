import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const WEB = 'http://localhost';
const outDir = path.join(process.cwd(), 'frontend', 'tests', 'screenshots', 'redesign_after');
if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

async function run() {
  console.log('[*] Capturing AFTER screenshots for Redesign Acceptance...');
  const browser = await chromium.launch({ headless: true });

  // 1. Desktop Context
  const desktopCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await desktopCtx.newPage();

  // 1a. Login Page Desktop
  await page.goto(`${WEB}/login`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(outDir, '01_login_after_desktop.png'), fullPage: true });
  console.log('✅ Captured 01_login_after_desktop.png');

  // 1b. Login Page Mobile Viewport
  const mobileCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true });
  const mobilePage = await mobileCtx.newPage();
  await mobilePage.goto(`${WEB}/login`, { waitUntil: 'networkidle' });
  await mobilePage.waitForTimeout(500);
  await mobilePage.screenshot({ path: path.join(outDir, '01_login_after_mobile.png'), fullPage: true });
  console.log('✅ Captured 01_login_after_mobile.png');
  await mobileCtx.close();

  // 2. Perform Login on Desktop
  await page.fill('input[type="email"]', 'admin@munashi.org');
  await page.fill('input[type="password"]', 'MunashiAdmin2026!');
  await page.click('button[type="submit"]');
  await page.waitForURL('**/dashboard', { timeout: 10000 });
  await page.waitForTimeout(600);

  // 2. Dashboard
  await page.screenshot({ path: path.join(outDir, '02_dashboard_after.png'), fullPage: true });
  console.log('✅ Captured 02_dashboard_after.png');

  // 3. Projects List
  await page.goto(`${WEB}/projects`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(outDir, '03_projects_after.png'), fullPage: true });
  console.log('✅ Captured 03_projects_after.png');

  // 4. Project Detail (Overview Tab)
  const projId = 'prj-67eccd5d1ce9';
  await page.goto(`${WEB}/projects/${projId}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(outDir, '04_project_detail_after.png'), fullPage: true });
  console.log('✅ Captured 04_project_detail_after.png');

  // 5. Form Builder Tab
  await page.click('#project-tab-builder');
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(outDir, '05_form_builder_after.png'), fullPage: true });
  console.log('✅ Captured 05_form_builder_after.png');

  // 6. Data Submissions Table
  await page.click('#project-tab-data');
  await page.waitForTimeout(600);
  await page.screenshot({ path: path.join(outDir, '06_data_table_after.png'), fullPage: true });
  console.log('✅ Captured 06_data_table_after.png');

  // 7. Downloads Tab
  await page.click('#project-tab-downloads');
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(outDir, '07_downloads_after.png'), fullPage: true });
  console.log('✅ Captured 07_downloads_after.png');

  // 8. Organizations Page
  await page.goto(`${WEB}/organizations`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(outDir, '08_organizations_after.png'), fullPage: true });
  console.log('✅ Captured 08_organizations_after.png');

  // 9. Public Survey Form
  await page.goto(`${WEB}/survey/${projId}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(600);
  await page.screenshot({ path: path.join(outDir, '09_survey_after.png'), fullPage: true });
  console.log('✅ Captured 09_survey_after.png');

  await browser.close();
  console.log('🎉 All AFTER screenshots saved successfully to:', outDir);
}

run().catch(err => {
  console.error('Error capturing after screenshots:', err);
  process.exit(1);
});

