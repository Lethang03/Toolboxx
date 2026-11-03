import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();
const result = {};
const web = process.env.MUNASHI_WEB_URL || 'http://127.0.0.1:5173';
const api = process.env.MUNASHI_API_URL || 'http://127.0.0.1:8000';
const screenshotDir = new URL('../test-results/billing-decommission/', import.meta.url);
await mkdir(screenshotDir, { recursive: true });
const consoleErrors = [];
page.on('console', (message) => {
  if (message.type() === 'error') consoleErrors.push(message.text());
});

try {
  if (!process.env.MUNASHI_E2E_TOKEN) throw new Error('MUNASHI_E2E_TOKEN is required');
  await page.addInitScript((token) => localStorage.setItem('munashi_access_token', token), process.env.MUNASHI_E2E_TOKEN);
  await page.goto(`${web}/dashboard`, { waitUntil: 'networkidle' });
  await page.waitForURL(/dashboard/, { timeout: 15_000 });
  result.login = page.url();
  result.billingLinks = await page.locator('a[href="/billing"]').count();
  result.commercialText = await page.getByText(/Gói cước|Nâng cấp|Billing|Pricing|Subscription|Invoice|Payment/i).count();
  await page.screenshot({ path: fileURLToPath(new URL('dashboard.png', screenshotDir)), fullPage: true });

  await page.goto(`${web}/organizations`, { waitUntil: 'networkidle' });
  result.organizationCommercialText = await page.getByText(/Gói cước|Nâng cấp|Billing|Pricing|Subscription|Invoice|Payment/i).count();
  await page.screenshot({ path: fileURLToPath(new URL('organizations.png', screenshotDir)), fullPage: true });

  await page.goto(`${web}/billing`, { waitUntil: 'networkidle' });
  result.billingRedirect = page.url();
  result.dashboardLinkVisible = await page.locator('a[href="/dashboard"]').count();
  result.consoleErrors = consoleErrors;

  for (const path of [
    '/api/v1/billing/plans/',
    '/api/v1/organizations/example/billing/',
    '/api/v1/organizations/example/plan/',
  ]) {
    result[path] = (await page.request.get(`${api}${path}`)).status();
  }

  if (result.billingLinks !== 0 || result.commercialText !== 0 || result.organizationCommercialText !== 0) throw new Error('Commercial UI remains visible');
  if (!result.billingRedirect.endsWith('/dashboard')) throw new Error('/billing did not redirect safely');
  if (Object.entries(result).some(([key, value]) => key.startsWith('/api/') && value !== 404)) {
    throw new Error('A retired commercial API is still reachable');
  }
  if (consoleErrors.length) throw new Error(`Browser console errors: ${consoleErrors.join(' | ')}`);
  console.log(JSON.stringify(result, null, 2));
} finally {
  await browser.close();
}
