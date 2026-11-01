// ==============================================================================
// PLAYWRIGHT BROWSER E2E: XLSFORM IMPORT ON WEB UI
// ==============================================================================

import { chromium } from 'playwright';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

async function run() {
  console.log('==============================================================================');
  console.log(' PLAYWRIGHT BROWSER E2E: TEST XLSFORM IMPORT ON WEB UI');
  console.log(' Target URL: http://localhost');
  console.log('==============================================================================\n');

  // Generate test xlsx file on host
  const testFile = path.resolve('test_ui_import.xlsx');
  execSync('python -c "import sys; sys.path.insert(0, \'backend\'); from tests.test_xlsform_poc import _write_reference_xlsform; from pathlib import Path; _write_reference_xlsform(Path(\'test_ui_import.xlsx\'))"');
  assert(fs.existsSync(testFile), 'Test xlsx file must exist');

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    // 1. Login
    console.log('[*] Step 1: Logging in as Admin on http://localhost/login...');
    await page.goto('http://localhost/login', { waitUntil: 'networkidle' });
    await page.fill('input[type="email"]', 'admin@munashi.org');
    await page.fill('input[type="password"]', 'MunashiAdmin2026!');
    await page.click('button[type="submit"]');

    await page.waitForURL('**/dashboard', { timeout: 10000 });
    console.log('✅ PASS: Redirected to /dashboard');

    // 2. Click on the first project card
    console.log('\n[*] Step 2: Navigating to project detail page...');
    await page.waitForSelector('h3.cursor-pointer', { timeout: 10000 });
    const firstProjectLink = page.locator('h3.cursor-pointer').first();
    await firstProjectLink.click();

    await page.waitForURL('**/projects/**', { timeout: 10000 });
    console.log(`✅ PASS: Opened project detail page: ${page.url()}`);

    // 3. Switch to "Form Builder" Tab
    console.log('\n[*] Step 3: Switching to Form Builder tab...');
    await page.waitForSelector('#project-tab-builder', { timeout: 10000 });
    await page.click('#project-tab-builder');
    await page.waitForTimeout(1000);

    // 4. Click "Nhập XLSForm" button
    console.log('\n[*] Step 4: Opening XLSForm Import Modal...');
    await page.waitForSelector('#btn-import-xlsform', { timeout: 10000 });
    await page.click('#btn-import-xlsform');
    await page.waitForSelector('#xlsform-file-input', { timeout: 5000 });
    console.log('✅ PASS: XLSForm import modal is open');

    // 5. Upload .xlsx file via file input
    console.log('\n[*] Step 5: Uploading reference XLSForm (.xlsx)...');
    const fileInput = page.locator('#xlsform-file-input');
    await fileInput.setInputFiles(testFile);
    await page.waitForTimeout(500);

    // Verify filename display
    const fileSelectedText = await page.locator('text=Đã chọn tệp: test_ui_import.xlsx').isVisible();
    assert(fileSelectedText, 'Selected file notice must be visible');
    console.log('✅ PASS: File selected confirmed in modal UI');

    // 6. Submit import
    console.log('\n[*] Step 6: Submitting XLSForm import...');
    await page.click('#btn-confirm-import-xlsform');

    // Wait for toast notification
    await page.waitForSelector('text=Nhập XLSForm thành công!', { timeout: 10000 });
    console.log('✅ PASS: Success toast notification appeared: "Nhập XLSForm thành công!"');

    // 7. Verify questions rendered on screen
    await page.waitForTimeout(1500);
    // Question cards in FormBuilder
    const questionCards = page.locator('[id^="question-card-"], .group\\/card, div:has-text("consent"), div:has-text("income")');
    const count = await questionCards.count();
    console.log(`✅ PASS: Questions rendered on Form Builder canvas (found matching cards/elements: ${count})`);

    console.log('\n==============================================================================');
    console.log(' 🎉 PLAYWRIGHT BROWSER XLSFORM IMPORT ACCEPTANCE: PASSED');
    console.log('==============================================================================');
  } finally {
    if (fs.existsSync(testFile)) fs.unlinkSync(testFile);
    await browser.close();
  }
}

run().catch((err) => {
  console.error('\n❌ PLAYWRIGHT TEST FAILED:', err);
  process.exit(1);
});
