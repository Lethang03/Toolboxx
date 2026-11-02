import { chromium } from 'playwright';
import { execSync } from 'child_process';

const WEB = 'http://localhost';
const testEmail = 'lethang1712@munashi.org';
const testPass = 'MunashiPass2026!';
const projectId = 'prj-c6c2e5eb6cdc';

async function reproduce() {
  console.log('================================================================');
  console.log(' REPRODUCING EXPORT BUG');
  console.log('================================================================');

  // Set password
  execSync(`docker exec -i munashi-backend python manage.py shell -c "from apps.authentication.models import User; u = User.objects.get(email='${testEmail}'); u.set_password('${testPass}'); u.is_active=True; u.save()"`);

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  page.on('console', msg => console.log(`[BROWSER CONSOLE ${msg.type().toUpperCase()}]:`, msg.text()));
  page.on('pageerror', err => console.log(`[BROWSER PAGE ERROR]:`, err.message));
  page.on('requestfailed', req => console.log(`[REQUEST FAILED]: ${req.method()} ${req.url()} - ${req.failure()?.errorText}`));
  page.on('response', res => {
    if (res.url().includes('export')) {
      console.log(`[RESPONSE]: ${res.request().method()} ${res.url()} -> ${res.status()}`);
    }
  });

  try {
    // 1. Login
    console.log('[*] Logging in...');
    await page.goto(`${WEB}/login`, { waitUntil: 'networkidle' });
    await page.fill('input[type="email"]', testEmail);
    await page.fill('input[type="password"]', testPass);
    await page.click('button[type="submit"]');
    await page.waitForURL('**/dashboard', { timeout: 10000 });
    console.log('[+] Logged in. URL:', page.url());

    // 2. Navigate to project
    console.log(`[*] Navigating to project ${projectId}...`);
    await page.goto(`${WEB}/projects/${projectId}`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1000);

    // 3. Click Downloads tab
    console.log('[*] Clicking tab "Tải về & Xuất"...');
    const tab = page.locator('button:has-text("Tải về"), [role="tab"]:has-text("Tải về")').first();
    await tab.click();
    await page.waitForTimeout(1000);

    // 4. Click Start Export
    console.log('[*] Clicking "Xuất dữ liệu ngay"...');
    const exportBtn = page.locator('#btn-start-export, button:has-text("Xuất dữ liệu")').first();
    await exportBtn.click();

    // 5. Wait for toasts and network
    console.log('[*] Waiting for result / toasts...');
    await page.waitForTimeout(4000);

    // Capture toasts
    const toasts = await page.locator('[role="alert"], .toast, div:has-text("thất bại"), div:has-text("Failed")').allTextContents();
    console.log('[+] Captured toast texts:', toasts);

    await page.screenshot({ path: 'frontend/tests/screenshots/reproduce_export_failure.png' });

  } catch (err) {
    console.error('[-] Error during reproduction:', err);
  } finally {
    await browser.close();
  }
}

reproduce();
