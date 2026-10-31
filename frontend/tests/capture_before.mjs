import { chromium } from 'playwright';

async function captureBefore() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  
  await page.goto('http://127.0.0.1:5173/projects/proj-1');
  await page.waitForTimeout(1000);
  
  // Click on Map tab
  await page.locator('button:has-text("Bản đồ GPS")').click();
  await page.waitForTimeout(2000);
  
  await page.screenshot({ path: 'tests/screenshots/map-before.png' });
  console.log('Captured tests/screenshots/map-before.png');
  await browser.close();
}

captureBefore();
