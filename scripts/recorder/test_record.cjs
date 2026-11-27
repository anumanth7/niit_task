const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

async function testRecord() {
  const videoDir = path.resolve(__dirname, 'test_video');
  if (!fs.existsSync(videoDir)) fs.mkdirSync(videoDir, { recursive: true });

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    recordVideo: { dir: videoDir, size: { width: 1920, height: 1080 } },
  });

  const page = await context.newPage();
  await page.goto('http://localhost:4173/');
  await page.waitForTimeout(2000);

  await context.close();
  await browser.close();

  const files = fs.readdirSync(videoDir);
  console.log('Recorded test video files:', files);
}

testRecord().catch(console.error);
