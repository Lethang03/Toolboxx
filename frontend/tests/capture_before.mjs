import { chromium } from 'playwright';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function captureBefore() {
  const browser = await chromium.launch();
  
  // Desktop
  const desktopContext = await browser.newContext({
    viewport: { width: 1440, height: 900 }
  });
  const desktopPage = await desktopContext.newPage();
  await desktopPage.goto('http://127.0.0.1:5173/forms/proj-1/fill');
  await desktopPage.waitForSelector('text=Phiếu Khảo sát Hộ Dân');
  await desktopPage.waitForTimeout(500);
  await desktopPage.screenshot({
    path: path.join(__dirname, 'screenshots', 'survey-before-desktop.png'),
    fullPage: true
  });
  console.log('Successfully captured survey-before-desktop.png');
  await desktopContext.close();

  // Mobile
  const mobileContext = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true
  });
  const mobilePage = await mobileContext.newPage();
  await mobilePage.goto('http://127.0.0.1:5173/forms/proj-1/fill');
  await mobilePage.waitForSelector('text=Phiếu Khảo sát Hộ Dân');
  await mobilePage.waitForTimeout(500);
  await mobilePage.screenshot({
    path: path.join(__dirname, 'screenshots', 'survey-before-mobile.png'),
    fullPage: true
  });
  console.log('Successfully captured survey-before-mobile.png');
  await mobileContext.close();

  await browser.close();
}

captureBefore().catch(err => {
  console.error(err);
  process.exit(1);
});
