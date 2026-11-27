const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  const logs = [];
  page.on('console', msg => logs.push('CONSOLE: ' + msg.type() + ' ' + msg.text()));
  page.on('pageerror', err => logs.push('PAGE_ERROR: ' + err.message + ' ' + err.stack));

  console.log('Navigating to http://localhost:4173/ ...');
  await page.goto('http://localhost:4173/', { waitUntil: 'networkidle' });
  
  await page.fill('input[type="email"]', 'admin@factoryflow.in');
  await page.fill('input[type="password"]', 'Anumanth@2026');
  await page.click('button[type="submit"]');
  await page.waitForTimeout(2000);

  const text = await page.innerText('body');
  console.log('Body text length:', text.length);
  console.log('Body text sample:', text.slice(0, 150).replace(/\n/g, ' '));

  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(2000);
  const text2 = await page.innerText('body');
  console.log('Body after reload length:', text2.length);
  console.log('Body after reload sample:', text2.slice(0, 150).replace(/\n/g, ' '));
  console.log('Errors logged:', logs.filter(l => l.includes('PAGE_ERROR')));

  await browser.close();
})();
