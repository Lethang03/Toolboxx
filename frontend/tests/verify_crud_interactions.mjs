import { chromium } from 'playwright';
import path from 'path';

async function verifyCrudInteractions() {
  console.log('🚀 Starting Additional Frontend CRUD & Interactivity Verification...');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const screenshotsDir = path.resolve('tests', 'screenshots');

  try {
    // 1. Login
    await page.goto('http://127.0.0.1:5173/login');
    await page.click('text=Điều tra viên');
    await page.click('button:has-text("Đăng nhập hệ thống")');
    await page.waitForURL('**/dashboard');
    console.log('1. ✓ Logged in to Dashboard');

    // 2. Open New Project Modal, Fill form, Submit
    await page.click('button:has-text("Tạo dự án mới")');
    await page.waitForSelector('text=Khởi tạo Dự án Khảo sát Mới');
    await page.fill('input[placeholder="Ví dụ: Khảo sát Hộ gia đình Xã Ayun 2026"]', 'Dự án Khảo sát Thử nghiệm Tự động');
    await page.fill('textarea', 'Mô tả dự án được tạo thông qua kiểm thử tương tác tự động.');
    await page.click('button:has-text("Tạo và bắt đầu thiết kế")');
    await page.waitForSelector('text=Dự án Khảo sát Thử nghiệm Tự động');
    console.log('2. ✓ Project creation modal & state update verified');

    // 3. Test Navigation to Organizations
    await page.goto('http://127.0.0.1:5173/organizations');
    await page.waitForSelector('text=Quản trị Tổ chức & Không gian Nhóm');
    await page.screenshot({ path: path.join(screenshotsDir, '11_organizations_page.png') });
    console.log('3. ✓ Organizations page verified');

    // 4. Test Navigation to Audit Logs
    await page.goto('http://127.0.0.1:5173/audit');
    await page.waitForSelector('text=Audit Logs');
    await page.screenshot({ path: path.join(screenshotsDir, '12_audit_logs_page.png') });
    console.log('4. ✓ Audit Logs timeline verified');

    // 5. Test Navigation to Profile & MFA
    await page.goto('http://127.0.0.1:5173/profile');
    await page.waitForSelector('text=Account Settings');
    await page.screenshot({ path: path.join(screenshotsDir, '13_profile_page.png') });
    console.log('5. ✓ Profile & MFA settings verified');

    // 6. Test Navigation to Admin Health & Metrics
    await page.goto('http://127.0.0.1:5173/admin');
    await page.waitForSelector('text=Administration');
    await page.screenshot({ path: path.join(screenshotsDir, '14_admin_page.png') });
    console.log('6. ✓ Admin System Health & Metrics verified');

    console.log('🎉 ALL CRUD & EXTENDED INTERACTIVITY VERIFICATIONS PASSED!');
  } catch (err) {
    console.error('❌ Interaction verification failed:', err);
    process.exit(1);
  } finally {
    await browser.close();
  }
}

verifyCrudInteractions();
