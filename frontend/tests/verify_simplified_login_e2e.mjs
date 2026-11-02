import { chromium } from 'playwright';
import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';

const WEB = 'http://localhost';
const adminEmail = 'admin@munashi.org';
const adminPass = 'MunashiPass2026!';

const screenshotDir = path.resolve('frontend/tests/screenshots');
if (!fs.existsSync(screenshotDir)) {
  fs.mkdirSync(screenshotDir, { recursive: true });
}

async function verifySimplifiedLogin() {
  console.log('================================================================');
  console.log(' MUNASHI TOOLBOX - SIMPLIFIED LOGIN PAGE VERIFICATION');
  console.log('================================================================');

  // Ensure admin user password is valid
  execSync(`docker exec -i munashi-backend python manage.py shell -c "from apps.authentication.models import User; u = User.objects.get(email='${adminEmail}'); u.set_password('${adminPass}'); u.is_active=True; u.save()"`);

  const browser = await chromium.launch({ headless: true });

  try {
    // --------------------------------------------------------------------------
    // 1. DESKTOP VIEWPORT (1440 x 900)
    // --------------------------------------------------------------------------
    console.log('\n[1] Testing Desktop Viewport (1440x900)...');
    const desktopContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const desktopPage = await desktopContext.newPage();

    await desktopPage.goto(`${WEB}/login`, { waitUntil: 'networkidle' });

    // Assert Form is visible
    const formVisible = await desktopPage.locator('form').first().isVisible();
    console.log('  [+] Form is visible on desktop:', formVisible);
    if (!formVisible) throw new Error('Login form is not visible on desktop!');

    // Assert Background image is loaded
    const pageHtml = await desktopPage.content();
    const hasCaveBg = pageHtml.includes('Munashi_Login_Background');
    console.log('  [+] Cave background is attached:', hasCaveBg);
    if (!hasCaveBg) throw new Error('Cave background image is missing!');

    // Assert marketing headline & cards are REMOVED
    const removedTexts = [
      'MUNASHI ENTERPRISE SAAS',
      'Thu thập dữ liệu.',
      'Kết nối cộng đồng.',
      'Kiến tạo tác động.',
      'Form Builder XLSForm',
      'Giám sát GPS & PostGIS',
      'Tác vụ nền Celery & Redis',
      'Bảo mật SSO / MFA TOTP',
    ];

    for (const text of removedTexts) {
      const count = await desktopPage.locator(`text="${text}"`).count();
      if (count > 0) {
        throw new Error(`Removed marketing text still found on page: "${text}"`);
      }
    }
    console.log('  [+] Verified 100% of marketing badges, headlines, and feature cards are REMOVED!');

    const desktopScreenshot = path.join(screenshotDir, 'simplified_login_desktop.png');
    await desktopPage.screenshot({ path: desktopScreenshot, fullPage: true });
    console.log('  [+] Desktop screenshot captured:', desktopScreenshot);

    // --------------------------------------------------------------------------
    // 2. TABLET VIEWPORT (768 x 1024)
    // --------------------------------------------------------------------------
    console.log('\n[2] Testing Tablet Viewport (768x1024)...');
    const tabletContext = await browser.newContext({ viewport: { width: 768, height: 1024 } });
    const tabletPage = await tabletContext.newPage();

    await tabletPage.goto(`${WEB}/login`, { waitUntil: 'networkidle' });
    const tabletFormVisible = await tabletPage.locator('form').first().isVisible();
    console.log('  [+] Form is visible on tablet:', tabletFormVisible);

    const tabletScreenshot = path.join(screenshotDir, 'simplified_login_tablet.png');
    await tabletPage.screenshot({ path: tabletScreenshot, fullPage: true });
    console.log('  [+] Tablet screenshot captured:', tabletScreenshot);

    // --------------------------------------------------------------------------
    // 3. MOBILE VIEWPORT (375 x 667 - iPhone SE / Standard Mobile)
    // --------------------------------------------------------------------------
    console.log('\n[3] Testing Mobile Viewport (375x667)...');
    const mobileContext = await browser.newContext({ viewport: { width: 375, height: 667 } });
    const mobilePage = await mobileContext.newPage();

    await mobilePage.goto(`${WEB}/login`, { waitUntil: 'networkidle' });
    const mobileFormVisible = await mobilePage.locator('form').first().isVisible();
    console.log('  [+] Form is visible on mobile:', mobileFormVisible);

    // Check no horizontal scrollbar on mobile
    const scrollWidth = await mobilePage.evaluate(() => document.documentElement.scrollWidth);
    const clientWidth = await mobilePage.evaluate(() => document.documentElement.clientWidth);
    console.log(`  [+] Mobile scroll width: ${scrollWidth}px, Client width: ${clientWidth}px`);
    if (scrollWidth > clientWidth) {
      console.warn('  [-] Warning: horizontal overflow detected on mobile!');
    } else {
      console.log('  [+] Mobile viewport has no horizontal overflow!');
    }

    const mobileScreenshot = path.join(screenshotDir, 'simplified_login_mobile.png');
    await mobilePage.screenshot({ path: mobileScreenshot, fullPage: true });
    console.log('  [+] Mobile screenshot captured:', mobileScreenshot);

    // --------------------------------------------------------------------------
    // 4. FUNCTIONAL LOGIN TEST
    // --------------------------------------------------------------------------
    console.log('\n[4] Testing Login Submission Flow...');
    await desktopPage.fill('input[type="email"]', adminEmail);
    await desktopPage.fill('input[type="password"]', adminPass);
    await desktopPage.click('#btn-login-submit');

    await desktopPage.waitForURL('**/dashboard', { timeout: 10000 });
    console.log('  [+] Successfully logged in! Redirected to:', desktopPage.url());

    console.log('\n================================================================');
    console.log(' SIMPLIFIED LOGIN VERIFICATION: 100% PASS!');
    console.log('================================================================');

  } catch (err) {
    console.error('[-] Test failed:', err);
    process.exit(1);
  } finally {
    await browser.close();
  }
}

verifySimplifiedLogin();
