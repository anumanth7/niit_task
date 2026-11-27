const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const OUTPUT_DIR = path.resolve(__dirname, 'raw_scenes');
if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

async function smoothMove(page, selector, steps = 12) {
  try {
    const el = await page.$(selector);
    if (!el) return;
    const box = await el.boundingBox();
    if (!box) return;
    const targetX = box.x + box.width / 2;
    const targetY = box.y + box.height / 2;
    await page.mouse.move(targetX, targetY, { steps });
    await page.waitForTimeout(200);
  } catch (e) {
    // ignore
  }
}

async function smoothClick(page, selector) {
  try {
    const el = await page.waitForSelector(selector, { state: 'visible', timeout: 7000 });
    if (!el) return;
    const box = await el.boundingBox();
    if (box) {
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 10 });
      await page.waitForTimeout(150);
    }
    await el.click();
    await page.waitForTimeout(300);
  } catch (e) {
    console.warn(`[smoothClick warning] could not click ${selector}: ${e.message}`);
  }
}

async function smoothScroll(page, yDelta, stepSize = 40) {
  const steps = Math.abs(yDelta) / stepSize;
  const direction = yDelta > 0 ? stepSize : -stepSize;
  for (let i = 0; i < steps; i++) {
    await page.mouse.wheel(0, direction);
    await page.waitForTimeout(35);
  }
}

(async () => {
  console.log('[Recorder] Launching Chromium 1920x1080 recorder...');
  const browser = await chromium.launch({
    headless: true,
    args: ['--window-size=1920,1080', '--no-sandbox'],
  });

  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    recordVideo: {
      dir: OUTPUT_DIR,
      size: { width: 1920, height: 1080 },
    },
    acceptDownloads: true,
  });

  const page = await context.newPage();

  // Clear any existing session
  await page.goto('http://localhost:4173/', { waitUntil: 'networkidle' });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(1500);

  // =========================================================================
  // SCENE 1: INTRODUCTION & AUTHENTICATION (0:00 - 0:45)
  // =========================================================================
  console.log('[Recorder] Scene 1: Introduction & Login...');
  await page.waitForSelector('text=FactoryFlow', { timeout: 10000 });
  await page.waitForTimeout(2000);

  // Move over role demo cards
  await smoothMove(page, 'text=Suresh Kumar (Admin)');
  await page.waitForTimeout(1500);
  await smoothMove(page, 'text=Muthu Vel (Salesman TN)');
  await page.waitForTimeout(1500);
  await smoothMove(page, 'text=Gopal Krishnan (Auditor)');
  await page.waitForTimeout(1500);

  // Click Suresh Kumar (Admin) quick login
  await smoothClick(page, 'text=Suresh Kumar (Admin)');
  await page.waitForTimeout(1200);

  // Click Sign In
  await smoothClick(page, 'button[type="submit"]');
  await page.waitForTimeout(3000);

  // First, run benchmark to guarantee complete NIT dataset is loaded
  await smoothClick(page, 'button:has-text("Run Benchmark")');
  await page.waitForTimeout(3500);

  // Navigate to Dashboard
  await smoothClick(page, 'button:has-text("Executive Dashboard")');
  await page.waitForTimeout(2500);

  // Walk through Dashboard KPIs
  await smoothMove(page, 'text=Total Invoiced Revenue');
  await page.waitForTimeout(2000);
  await smoothMove(page, 'text=Customer Outstanding');
  await page.waitForTimeout(2000);
  await smoothMove(page, 'text=Gross Margin');
  await page.waitForTimeout(2000);
  await smoothMove(page, 'text=Yield Deviation Alert');
  await page.waitForTimeout(2500);

  // Smooth scroll through dashboard charts
  await smoothScroll(page, 450);
  await page.waitForTimeout(3500);
  await smoothScroll(page, -450);
  await page.waitForTimeout(2000);

  // =========================================================================
  // SCENE 2: PURCHASE AND INVENTORY (0:45 - 1:55)
  // =========================================================================
  console.log('[Recorder] Scene 2: Purchase & Inventory...');
  await smoothClick(page, 'button:has-text("Inventory & Stock Ledger")');
  await page.waitForTimeout(3000);

  // Inspect Raw Materials Tab
  await smoothClick(page, 'button:has-text("Raw Materials")');
  await page.waitForTimeout(2500);
  await smoothMove(page, 'text=Raw Flour Mix');
  await page.waitForTimeout(2000);
  // Hover over WAC 43.13 / 43.125
  await smoothMove(page, 'text=160 kg');
  await page.waitForTimeout(2500);

  // Inspect Packaging Materials Tab
  await smoothClick(page, 'button:has-text("Packaging")');
  await page.waitForTimeout(2500);
  await smoothMove(page, 'text=Murukku 200g Printed Pouches');
  await page.waitForTimeout(2500);

  // Inspect Double-Entry Stock Ledger Tab
  await smoothClick(page, 'button:has-text("Stock Ledger History")');
  await page.waitForTimeout(2500);
  await smoothMove(page, 'text=PO-2026-001');
  await page.waitForTimeout(2500);
  await smoothScroll(page, 300);
  await page.waitForTimeout(2500);
  await smoothScroll(page, -300);
  await page.waitForTimeout(2000);

  // Demonstrate "Record Purchase Receipt" modal
  await smoothClick(page, 'button:has-text("Record Purchase Receipt")');
  await page.waitForTimeout(3000);
  await smoothClick(page, 'button:has-text("Cancel")');
  await page.waitForTimeout(1500);

  // =========================================================================
  // SCENE 3: BOM AND PRODUCTION (1:55 - 3:15)
  // =========================================================================
  console.log('[Recorder] Scene 3: BOM & Production...');
  await smoothClick(page, 'button:has-text("Production & BOM")');
  await page.waitForTimeout(3000);

  // Inspect Recipe BOM
  await smoothMove(page, 'text=Standard Bill of Materials');
  await page.waitForTimeout(2500);
  await smoothMove(page, 'text=Raw Flour Mix');
  await page.waitForTimeout(1500);
  await smoothMove(page, 'text=Refined Groundnut Oil');
  await page.waitForTimeout(1500);

  // Scroll to Actual Batch Runs
  await smoothScroll(page, 400);
  await page.waitForTimeout(2500);

  // Highlight PR-2026-001 batch variances
  await smoothMove(page, 'text=PR-2026-001');
  await page.waitForTimeout(2000);
  await smoothMove(page, 'text=-6.0%');
  await page.waitForTimeout(2500);
  await smoothMove(page, 'text=+5.0%');
  await page.waitForTimeout(2500);

  // Cost breakdown
  await smoothMove(page, 'text=₹31.14');
  await page.waitForTimeout(3000);
  await smoothScroll(page, -400);
  await page.waitForTimeout(1500);

  // =========================================================================
  // SCENE 4: SALESMAN ORDER & ADMIN APPROVAL (3:15 - 4:40)
  // =========================================================================
  console.log('[Recorder] Scene 4: Salesman Intake & Admin Dispatch...');

  // Switch to mobile viewport to demonstrate Salesman field interface
  await page.setViewportSize({ width: 420, height: 880 });
  await page.waitForTimeout(2000);

  // Switch user to Muthu Vel (Salesman)
  await smoothClick(page, 'button[title="Sign out and return to Login page"]');
  await page.waitForTimeout(2000);
  await smoothClick(page, 'text=Muthu Vel (Salesman TN)');
  await page.waitForTimeout(1000);
  await smoothClick(page, 'button[type="submit"]');
  await page.waitForTimeout(3000);

  // Show salesman mobile view
  await smoothClick(page, 'nav button:has-text("Orders")');
  await page.waitForTimeout(2500);
  await smoothMove(page, 'text=Retailer A');
  await page.waitForTimeout(2500);

  // Restore Desktop Viewport & Login as Admin
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.waitForTimeout(1500);
  await smoothClick(page, 'button[title="Sign out and return to Login page"]');
  await page.waitForTimeout(2000);
  await smoothClick(page, 'text=Suresh Kumar (Admin)');
  await page.waitForTimeout(1000);
  await smoothClick(page, 'button[type="submit"]');
  await page.waitForTimeout(3000);

  // Navigate to Sales & Orders
  await smoothClick(page, 'button:has-text("Sales & Orders")');
  await page.waitForTimeout(3000);
  await smoothMove(page, 'text=SO-2026-001');
  await page.waitForTimeout(2500);

  // Navigate to Invoices
  await smoothClick(page, 'button:has-text("GST Invoices & Payments")');
  await page.waitForTimeout(3000);

  // Inspect INV-2026-001 details: Taxable ₹7,500, CGST ₹187.50, SGST ₹187.50, Total ₹7,875
  await smoothMove(page, 'text=INV-2026-001');
  await page.waitForTimeout(2000);
  await smoothMove(page, 'text=₹7,875.00');
  await page.waitForTimeout(2500);

  // Trigger PDF Invoice Download
  const [download] = await Promise.all([
    page.waitForEvent('download', { timeout: 10000 }).catch(() => null),
    smoothClick(page, 'button:has-text("Download PDF"), button:has-text("Print")'),
  ]);
  if (download) {
    const pdfPath = path.resolve(__dirname, '../../FactoryFlow_Demo', download.suggestedFilename());
    await download.saveAs(pdfPath);
    console.log('[Recorder] Saved Invoice PDF to:', pdfPath);
  }
  await page.waitForTimeout(2500);

  // =========================================================================
  // SCENE 5: INSUFFICIENT STOCK HANDLING (4:40 - 5:35)
  // =========================================================================
  console.log('[Recorder] Scene 5: Insufficient Stock Handling...');
  await smoothClick(page, 'button:has-text("Sales & Orders")');
  await page.waitForTimeout(3000);

  // Inspect SO-2026-002 for Distributor B (Karnataka, 120 packets)
  await smoothMove(page, 'text=SO-2026-002');
  await page.waitForTimeout(2500);
  await smoothMove(page, 'text=Distributor B');
  await page.waitForTimeout(2500);

  // Highlight shortage validation message
  await smoothScroll(page, 300);
  await page.waitForTimeout(3000);
  await smoothMove(page, 'text=Shortage');
  await page.waitForTimeout(3000);
  await smoothScroll(page, -300);
  await page.waitForTimeout(1500);

  // =========================================================================
  // SCENE 6: PAYMENT & COSTING (5:35 - 6:20)
  // =========================================================================
  console.log('[Recorder] Scene 6: Payment & Costing...');
  await smoothClick(page, 'button:has-text("GST Invoices & Payments")');
  await page.waitForTimeout(3000);

  // Scroll to Payments Ledger
  await smoothScroll(page, 450);
  await page.waitForTimeout(2500);
  await smoothMove(page, 'text=PAY-2026-001');
  await page.waitForTimeout(2000);
  await smoothMove(page, 'text=₹4,000.00');
  await page.waitForTimeout(2500);
  await smoothMove(page, 'text=₹3,875.00');
  await page.waitForTimeout(3000);
  await smoothScroll(page, -450);
  await page.waitForTimeout(1500);

  // =========================================================================
  // SCENE 7: MONTHLY AUDIT REPORTS & BENCHMARK AUDIT (6:20 - 7:15)
  // =========================================================================
  console.log('[Recorder] Scene 7: Monthly Audit Reports...');
  await smoothClick(page, 'button:has-text("Auditor & Tax Reports")');
  await page.waitForTimeout(3000);

  // Tab 1: Customer Summary
  await smoothClick(page, 'button:has-text("Customer Summary")');
  await page.waitForTimeout(2500);

  // Tab 2: GSTR-1 Summary
  await smoothClick(page, 'button:has-text("GSTR-1 Summary")');
  await page.waitForTimeout(2500);

  // Tab 3: Purchase Register
  await smoothClick(page, 'button:has-text("Purchase Register")');
  await page.waitForTimeout(2500);

  // Tab 4: Stock Movement Summary
  await smoothClick(page, 'button:has-text("Stock Summary")');
  await page.waitForTimeout(2500);

  // Tab 5: Receivables Aging (0-30, 31-60, 61-90)
  await smoothClick(page, 'button:has-text("Receivables Aging")');
  await page.waitForTimeout(3000);

  // Download Excel Workbook
  console.log('[Recorder] Triggering Excel Export...');
  const [excelDownload] = await Promise.all([
    page.waitForEvent('download', { timeout: 10000 }).catch(() => null),
    smoothClick(page, 'button:has-text("Export Complete Audit Workbook (.xlsx)")'),
  ]);
  if (excelDownload) {
    const xlsxPath = path.resolve(__dirname, '../../FactoryFlow_Demo', excelDownload.suggestedFilename());
    await excelDownload.saveAs(xlsxPath);
    console.log('[Recorder] Saved Excel workbook to:', xlsxPath);
  }
  await page.waitForTimeout(3000);

  // Conclude on Benchmark verification page
  await smoothClick(page, 'button:has-text("Benchmark Scenario (NIT)")');
  await page.waitForTimeout(3500);
  await smoothMove(page, 'text=9 of 9 Steps Verified');
  await page.waitForTimeout(3000);

  // Final return to Executive Dashboard
  await smoothClick(page, 'button:has-text("Executive Dashboard")');
  await page.waitForTimeout(4000);

  console.log('[Recorder] Closing recorder and finalizing video file...');
  await context.close();
  await browser.close();
  console.log('[Recorder] Recording session completed successfully.');
})();
