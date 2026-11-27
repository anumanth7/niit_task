const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const RAW_DIR = path.resolve(__dirname, 'raw_scenes');
if (!fs.existsSync(RAW_DIR)) fs.mkdirSync(RAW_DIR, { recursive: true });

async function smoothMove(page, selector, steps = 15) {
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
  await smoothMove(page, selector);
  await page.click(selector);
  await page.waitForTimeout(400);
}

async function smoothType(page, selector, text, delay = 40) {
  await smoothMove(page, selector);
  await page.click(selector);
  await page.fill(selector, '');
  await page.type(selector, text, { delay });
  await page.waitForTimeout(300);
}

// Visual highlight badge helper for key metrics
async function showHighlightBadge(page, selector, text, color = '#2563eb') {
  try {
    await page.evaluate(({ sel, txt, col }) => {
      const el = document.querySelector(sel);
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const badge = document.createElement('div');
      badge.className = 'ff-demo-badge';
      badge.style.position = 'fixed';
      badge.style.left = `${rect.left + rect.width / 2}px`;
      badge.style.top = `${rect.top - 32}px`;
      badge.style.transform = 'translateX(-50%)';
      badge.style.backgroundColor = col;
      badge.style.color = '#ffffff';
      badge.style.padding = '4px 10px';
      badge.style.borderRadius = '6px';
      badge.style.fontSize = '12px';
      badge.style.fontWeight = 'bold';
      badge.style.boxShadow = '0 4px 12px rgba(0,0,0,0.15)';
      badge.style.zIndex = '99999';
      badge.style.pointerEvents = 'none';
      badge.style.transition = 'all 0.3s ease';
      badge.innerText = txt;
      document.body.appendChild(badge);
    }, { sel: selector, txt: text, col: color });
    await page.waitForTimeout(2500);
    await page.evaluate(() => {
      document.querySelectorAll('.ff-demo-badge').forEach((b) => b.remove());
    });
  } catch (e) {
    // ignore
  }
}

async function recordFullDemonstration() {
  console.log('[Recorder] Launching Playwright 1920x1080 recorder...');
  const browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    recordVideo: {
      dir: RAW_DIR,
      size: { width: 1920, height: 1080 },
    },
  });

  const page = await context.newPage();

  // =========================================================================
  // SCENE 1: INTRODUCTION & AUTHENTICATION (0:00 - 0:35)
  // =========================================================================
  console.log('[Recorder] Scene 1: Introduction & Login...');
  await page.goto('http://localhost:4173/');
  await page.waitForSelector('text=Sign in to your account', { timeout: 10000 });
  await page.waitForTimeout(3000);

  // Smooth hover over role cards
  await smoothMove(page, 'text=Suresh Kumar (Admin)');
  await page.waitForTimeout(1500);
  await smoothClick(page, 'text=Suresh Kumar (Admin)');
  await page.waitForTimeout(1500);

  // Click Sign In
  await smoothClick(page, 'button:has-text("Sign In")');
  await page.waitForSelector('text=Factory Management & Verification', { timeout: 10000 });
  await page.waitForTimeout(3000);

  // Reset to clean opening state before starting demonstration
  await page.evaluate(() => fetch('/api/benchmark/reset', { method: 'POST', headers: { Authorization: `Bearer ${localStorage.getItem('ff_auth_token')}` } }));
  await page.reload();
  await page.waitForSelector('text=Factory Management & Verification');
  await page.waitForTimeout(3500);

  // Hover over initial KPI cards
  await smoothMove(page, 'text=Finished Murukku Stock');
  await page.waitForTimeout(1500);
  await smoothMove(page, 'text=Total Invoiced Revenue');
  await page.waitForTimeout(1500);
  await smoothMove(page, 'text=Customer Outstanding');
  await page.waitForTimeout(2000);

  // =========================================================================
  // SCENE 2: PURCHASE AND INVENTORY (0:35 - 1:50)
  // =========================================================================
  console.log('[Recorder] Scene 2: Purchase & Inventory...');
  await smoothClick(page, 'button:has-text("Inventory & Stock Ledger")');
  await page.waitForSelector('text=Inventory & Double-Entry Stock Ledger', { timeout: 10000 });
  await page.waitForTimeout(3000);

  // Inspect Raw Materials Opening Table: Flour 100 kg @ ₹42/kg
  await smoothMove(page, 'text=RM-FLOUR');
  await page.waitForTimeout(2500);

  // Open "Record Supplier Purchase" modal
  await smoothClick(page, 'button:has-text("Record Supplier Purchase")');
  await page.waitForSelector('text=Record Inward Purchase Receipt', { timeout: 5000 });
  await page.waitForTimeout(2000);

  // Select Supplier: Sri Meenakshi Agro Traders
  await smoothClick(page, '#purch-supplier');
  await page.selectOption('#purch-supplier', { label: 'Sri Meenakshi Agro Traders (Madurai, Tamil Nadu)' });
  await page.waitForTimeout(1500);

  // Material already selected as Raw Flour Mix (RM-FLOUR)
  // Enter Quantity: 60 kg
  await smoothType(page, '#purch-qty', '60');
  await page.waitForTimeout(1000);

  // Enter Unit Rate: ₹45/kg
  await smoothType(page, '#purch-rate', '45');
  await page.waitForTimeout(2000);

  // Submit Purchase
  await smoothClick(page, 'button:has-text("Post Purchase Receipt")');
  await page.waitForSelector('text=Purchase PO-2026-001 posted successfully', { timeout: 10000 });
  await page.waitForTimeout(3500);

  // Highlight updated Flour Stock (160 kg) and WAC (₹43.125 / kg)
  await smoothMove(page, 'text=160 kg');
  await page.waitForTimeout(2000);

  // Scroll down to view the immutable double-entry stock ledger
  await page.evaluate(() => window.scrollBy({ top: 500, behavior: 'smooth' }));
  await page.waitForTimeout(3500);
  await smoothMove(page, 'text=PO-2026-001');
  await page.waitForTimeout(3000);

  // Scroll back up
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
  await page.waitForTimeout(2000);

  // =========================================================================
  // SCENE 3: BOM AND PRODUCTION (1:50 - 3:20)
  // =========================================================================
  console.log('[Recorder] Scene 3: BOM & Production...');
  await smoothClick(page, 'button:has-text("Production & BOM")');
  await page.waitForSelector('text=Production & Recipe BOM Engine', { timeout: 10000 });
  await page.waitForTimeout(3000);

  // Inspect Standard BOM Recipe: 200 packets batch
  await smoothMove(page, 'text=Standard Bill of Materials (BOM)');
  await page.waitForTimeout(2500);

  // Click "Record Production Run"
  await smoothClick(page, 'button:has-text("Record Production Run")');
  await page.waitForSelector('text=Post Batch Production Run', { timeout: 5000 });
  await page.waitForTimeout(2000);

  // Enter Actual Good Output: 188 packets
  await smoothType(page, '#actualOutput', '188');
  await page.waitForTimeout(1000);

  // Enter Damaged Pouches: 6
  await smoothType(page, '#damagedPouches', '6');
  await page.waitForTimeout(1000);

  // Enter Cartons Used: 9
  await smoothType(page, '#cartonsUsed', '9');
  await page.waitForTimeout(1000);

  // Enter Flour Actual: 40 kg (standard)
  await smoothType(page, '#flourActual', '40');
  await page.waitForTimeout(1000);

  // Enter Oil Actual: 10.5 L (excess 0.5 L, +5% variance)
  await smoothType(page, '#oilActual', '10.5');
  await page.waitForTimeout(1000);

  // Enter Spice Actual: 1.2 kg
  await smoothType(page, '#spiceActual', '1.2');
  await page.waitForTimeout(1000);

  // Enter Direct Labour: ₹1200
  await smoothType(page, '#labourCost', '1200');
  await page.waitForTimeout(1000);

  // Enter Power/Gas Cost: ₹600
  await smoothType(page, '#powerCost', '600');
  await page.waitForTimeout(2500);

  // Submit Production Run
  await smoothClick(page, 'button:has-text("Post Production Run")');
  await page.waitForSelector('text=Production Run PR-2026-001', { timeout: 10000 });
  await page.waitForTimeout(4000);

  // Inspect the Production Variance Alert Card
  await smoothMove(page, 'text=Yield Variance: -6%');
  await page.waitForTimeout(2500);

  await smoothMove(page, 'text=Oil: +5% Variance');
  await page.waitForTimeout(2500);

  // Scroll to view batch cost breakdown and production history
  await page.evaluate(() => window.scrollBy({ top: 400, behavior: 'smooth' }));
  await page.waitForTimeout(3500);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
  await page.waitForTimeout(2000);

  // =========================================================================
  // SCENE 4: SALESMAN ORDER AND ADMIN APPROVAL (3:20 - 4:50)
  // =========================================================================
  console.log('[Recorder] Scene 4: Salesman Order Intake & Admin Dispatch...');

  // Step 4A: Mobile Salesman A Intake
  // Switch to mobile viewport (390 x 844, iPhone 14 aspect)
  await page.setViewportSize({ width: 420, height: 880 });
  await page.waitForTimeout(1500);

  // Logout from Admin
  await smoothClick(page, 'button[title="Sign out and return to Login page"]');
  await page.waitForSelector('text=Sign in to your account', { timeout: 10000 });
  await page.waitForTimeout(2000);

  // Quick fill Salesman A (Muthu Vel - TN)
  await smoothClick(page, 'text=Muthu Vel (Salesman TN)');
  await page.waitForTimeout(1500);
  await smoothClick(page, 'button:has-text("Sign In")');
  await page.waitForSelector('text=Order Intake', { timeout: 10000 });
  await page.waitForTimeout(2500);

  // Navigate to Orders module on mobile
  await smoothClick(page, 'button:has-text("Orders")');
  await page.waitForTimeout(2000);

  // Click Take Field Order
  await smoothClick(page, 'button:has-text("New Sales Order"), button:has-text("Take Field Order")');
  await page.waitForTimeout(2000);

  // Customer is Retailer A (Tamil Nadu)
  // Enter Quantity: 150 packets
  await smoothType(page, '#so-qty', '150');
  await page.waitForTimeout(1500);

  // Submit Order
  await smoothClick(page, 'button[type="submit"]:has-text("Submit Sales Order")');
  await page.waitForSelector('text=Sales Order SO-2026-001', { timeout: 10000 });
  await page.waitForTimeout(3500);

  // Step 4B: Desktop Admin Approval & Dispatch
  // Restore full 1920x1080 desktop resolution
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.waitForTimeout(1500);

  // Logout Salesman
  await smoothClick(page, 'button[title="Sign out and return to Login page"]');
  await page.waitForSelector('text=Sign in to your account', { timeout: 10000 });
  await page.waitForTimeout(1500);

  // Login Admin
  await smoothClick(page, 'text=Suresh Kumar (Admin)');
  await page.waitForTimeout(1000);
  await smoothClick(page, 'button:has-text("Sign In")');
  await page.waitForSelector('text=Factory Management & Verification', { timeout: 10000 });
  await page.waitForTimeout(2500);

  // Open Sales & Orders
  await smoothClick(page, 'button:has-text("Sales & Orders")');
  await page.waitForSelector('text=Sales Order Verification & Lifecycle', { timeout: 10000 });
  await page.waitForTimeout(2500);

  // View incoming order SO-2026-001 (Submitted)
  await smoothMove(page, 'text=SO-2026-001');
  await page.waitForTimeout(2000);

  // Approve Order
  await smoothClick(page, 'button:has-text("Approve Order")');
  await page.waitForSelector('text=approved', { timeout: 10000 });
  await page.waitForTimeout(2500);

  // Generate Tax Invoice
  await smoothClick(page, 'button:has-text("Generate Tax Invoice")');
  await page.waitForSelector('text=Tax Invoice INV-2026-001', { timeout: 10000 });
  await page.waitForTimeout(3500);

  // Open Invoices view to view PDF Tax Invoice
  await smoothClick(page, 'button:has-text("GST Invoices & Payments")');
  await page.waitForSelector('text=GST Tax Invoicing', { timeout: 10000 });
  await page.waitForTimeout(2500);

  // Click Download / View PDF button
  const [download] = await Promise.all([
    page.waitForEvent('download', { timeout: 5000 }).catch(() => null),
    smoothClick(page, 'button:has-text("Print / Download PDF"), button:has-text("Download PDF")'),
  ]);
  await page.waitForTimeout(3000);

  // Return to Sales Orders to perform physical warehouse dispatch
  await smoothClick(page, 'button:has-text("Sales & Orders")');
  await page.waitForTimeout(2000);

  // Click Dispatch Order
  await smoothClick(page, 'button:has-text("Dispatch Order")');
  await page.waitForSelector('text=Confirm Physical Dispatch', { timeout: 5000 });
  await page.waitForTimeout(2000);

  await smoothClick(page, 'button[type="submit"]:has-text("Confirm Physical Dispatch")');
  await page.waitForSelector('text=Dispatch DSP-2026-001 recorded', { timeout: 10000 });
  await page.waitForTimeout(3500);

  // Highlight stock reduction: Murukku now 88 pkts
  await smoothMove(page, 'text=88 pkts');
  await page.waitForTimeout(3000);

  // =========================================================================
  // SCENE 5: INSUFFICIENT STOCK HANDLING (4:50 - 5:35)
  // =========================================================================
  console.log('[Recorder] Scene 5: Stock Shortage Validation...');

  // Logout Admin
  await smoothClick(page, 'button[title="Sign out and return to Login page"]');
  await page.waitForSelector('text=Sign in to your account', { timeout: 10000 });
  await page.waitForTimeout(1500);

  // Login Salesman B (Karthik Raja - Karnataka)
  await smoothClick(page, 'text=Karthik Raja (Salesman KA)');
  await page.waitForTimeout(1000);
  await smoothClick(page, 'button:has-text("Sign In")');
  await page.waitForSelector('text=Order Intake', { timeout: 10000 });
  await page.waitForTimeout(2500);

  // Navigate to Sales & Orders
  await smoothClick(page, 'button:has-text("Sales & Orders")');
  await page.waitForTimeout(2000);

  // Open New Sales Order modal
  await smoothClick(page, 'button:has-text("New Sales Order"), button:has-text("Take Field Order")');
  await page.waitForSelector('text=Create Sales Order', { timeout: 5000 });
  await page.waitForTimeout(2000);

  // Customer is Cauvery Food Distributors B (Karnataka - IGST 5%)
  // Enter Quantity: 120 packets
  await smoothType(page, '#so-qty', '120');
  await page.waitForTimeout(2000);

  // Notice IGST ₹300 preview and submit
  await smoothClick(page, 'button[type="submit"]:has-text("Submit Sales Order")');
  await page.waitForSelector('text=Sales Order SO-2026-002', { timeout: 10000 });
  await page.waitForTimeout(3000);

  // Switch back to Admin to inspect the shortage check
  await smoothClick(page, 'button[title="Sign out and return to Login page"]');
  await page.waitForSelector('text=Sign in to your account', { timeout: 10000 });
  await page.waitForTimeout(1500);

  await smoothClick(page, 'text=Suresh Kumar (Admin)');
  await page.waitForTimeout(1000);
  await smoothClick(page, 'button:has-text("Sign In")');
  await page.waitForTimeout(2000);

  // Go to Sales & Orders and see Order SO-2026-002 Shortage warning badge
  await smoothClick(page, 'button:has-text("Sales & Orders")');
  await page.waitForTimeout(2500);

  // Highlight shortage badge: "Shortage: 32 pkts (Available 88 pkts)"
  await smoothMove(page, 'text=Shortage: 32 pkts, text=32 pkts shortage, text=Available 88');
  await page.waitForTimeout(4000);

  // =========================================================================
  // SCENE 6: PAYMENT AND COSTING (5:35 - 6:10)
  // =========================================================================
  console.log('[Recorder] Scene 6: Payment Receipt & Costing...');
  await smoothClick(page, 'button:has-text("GST Invoices & Payments")');
  await page.waitForSelector('text=GST Tax Invoicing', { timeout: 10000 });
  await page.waitForTimeout(2500);

  // Click "Record Customer Payment"
  await smoothClick(page, 'button:has-text("Record Customer Payment")');
  await page.waitForSelector('text=Record Customer Payment Receipt', { timeout: 5000 });
  await page.waitForTimeout(2000);

  // Select Invoice INV-2026-001 (Retailer A)
  // Amount is ₹4,000 NEFT
  await smoothType(page, '#payment-amount', '4000');
  await page.waitForTimeout(1000);
  await smoothType(page, '#payment-ref', 'NEFT/NITT/2026/00918');
  await page.waitForTimeout(1500);

  // Submit payment
  await smoothClick(page, 'button:has-text("Post Payment Receipt")');
  await page.waitForSelector('text=Payment PAY-2026-001', { timeout: 10000 });
  await page.waitForTimeout(3000);

  // Highlight updated balance: ₹3,875.00
  await smoothMove(page, 'text=₹3,875.00');
  await page.waitForTimeout(3000);

  // Navigate to Production view to inspect Product Costing details
  await smoothClick(page, 'button:has-text("Production & BOM")');
  await page.waitForTimeout(2500);
  await page.evaluate(() => window.scrollBy({ top: 350, behavior: 'smooth' }));
  await page.waitForTimeout(3500);
  // Highlight unit cost ₹31.1436 and gross margin 37.71%
  await smoothMove(page, 'text=₹31.1436');
  await page.waitForTimeout(3000);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }));

  // =========================================================================
  // SCENE 7: MONTHLY REPORTS AND CONCLUSION (6:10 - 7:00)
  // =========================================================================
  console.log('[Recorder] Scene 7: Monthly Reports & Conclusion...');
  await smoothClick(page, 'button:has-text("Auditor & Tax Reports")');
  await page.waitForSelector('text=Auditor & Statutory Tax Reports', { timeout: 10000 });
  await page.waitForTimeout(3000);

  // Walk through the statutory register tabs
  // Tab 1: Detailed Sales Register
  await smoothMove(page, 'button:has-text("Detailed Sales Register")');
  await page.waitForTimeout(2000);

  // Tab 2: Customer Sales Summary
  await smoothClick(page, 'button:has-text("Customer Summary")');
  await page.waitForTimeout(2500);

  // Tab 3: GSTR-1 Outward Supply
  await smoothClick(page, 'button:has-text("GSTR-1 Summary")');
  await page.waitForTimeout(2500);

  // Tab 4: Purchase Register
  await smoothClick(page, 'button:has-text("Purchase Register")');
  await page.waitForTimeout(2500);

  // Tab 5: Stock Summary & Valuation
  await smoothClick(page, 'button:has-text("Stock Summary")');
  await page.waitForTimeout(2500);

  // Tab 6: Receivables Aging Report
  await smoothClick(page, 'button:has-text("Receivables Aging")');
  await page.waitForTimeout(3000);

  // Click Export Complete Audit Workbook (.xlsx)
  const [excelDownload] = await Promise.all([
    page.waitForEvent('download', { timeout: 5000 }).catch(() => null),
    smoothClick(page, 'button:has-text("Export Complete Audit Workbook (.xlsx)")'),
  ]);
  await page.waitForTimeout(4000);

  // Navigate to Executive Dashboard for clean closing
  await smoothClick(page, 'button:has-text("Executive Dashboard")');
  await page.waitForTimeout(3000);

  console.log('[Recorder] Full demonstration recording completed successfully.');

  await context.close();
  await browser.close();
}

recordFullDemonstration().catch((err) => {
  console.error('[Recorder Error]', err);
  process.exit(1);
});
