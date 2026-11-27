# FactoryFlow – Video Shot List & Visual Storyboard

> **Project**: FactoryFlow (Order-to-Audit ERP for Food Manufacturers)  
> **Target Video Length**: ~7 Minutes (Under 8 Minutes limit)  
> **Resolution**: 1920 × 1080 (Full HD, 30 fps)  
> **Visual Style**: Clean industrial ERP interface, real browser interaction, smooth cursor movements, zero fake elements.

---

## Scene 1: Introduction & System Authentication (0:00 – 0:45)
- **Visuals**:
  - Browser loads `http://localhost:4173` with FactoryFlow sign-in screen.
  - Hover over multi-role quick-login cards: Admin, Salesman TN, Salesman KA, Production, Auditor.
  - Click **Suresh Kumar (Admin)** and submit login.
  - Executive Dashboard renders: Revenue KPI (₹7,500), Outstanding (₹3,875), Gross Margin (37.71%), Low Stock alerts.
  - Smooth scroll down through Recharts trend diagrams and inventory breakdown.
- **Key Concepts Shown**: Role-based access control, PostgreSQL authentication, executive bird’s-eye monitoring.

---

## Scene 2: Purchase & Double-Entry Stock Ledger (0:45 – 1:55)
- **Visuals**:
  - Click **"Inventory & Stock Ledger"** in sidebar.
  - Inspect **Raw Materials** tab: Flour balance showing 160 kg @ ₹43.125/kg Weighted Average Cost (WAC).
  - Inspect **Packaging** tab: Murukku 200g pouches and corrugated cartons.
  - Switch to **Stock Ledger History** tab: Show immutable audit ledger records (`TXN-PUR-PO-2026-001`, production issues).
  - Open **"Record Purchase Receipt"** modal to demonstrate automated WAC calculation preview, then close modal.
- **Key Concepts Shown**: Moving weighted average cost, double-entry inventory ledger, purchase auditability.

---

## Scene 3: Bill of Materials & Production Variance (1:55 – 3:15)
- **Visuals**:
  - Click **"Production & BOM"** in sidebar.
  - Inspect standard recipe for Murukku 200g (Flour 40 kg, Oil 10 L, Spice 1.2 kg per 200-pack batch).
  - Scroll down to actual production run **`PR-2026-001`**.
  - Highlight the **Yield Variance**: 188 actual packets vs 200 standard = **-6.0% (FLAGGED in red)**.
  - Highlight the **Oil Variance**: 10.5 L actual vs 10.0 L standard = **+5.0% (FLAGGED in red)**.
  - Inspect batch absorption costing card: Direct Materials ₹4,055 + Labor ₹1,200 + Power ₹600 = Total ₹5,855.
  - Display unit production cost **₹31.1436 / packet** and gross margin **37.71%**.
- **Key Concepts Shown**: Standard BOM recipes, tolerance limits, actual-vs-standard consumption variance, absorption costing.

---

## Scene 4: Salesman Mobile Order Intake & Admin Dispatch (3:15 – 4:40)
- **Visuals**:
  - Viewport transitions to mobile screen (420px width).
  - Sign in as **Muthu Vel (Salesman Tamil Nadu)**.
  - Demonstrate field order interface: assigned customer **Retailer A (Sri Murugan Stores)**, order intake of 150 pkts Murukku @ ₹50/pkt.
  - Transition viewport back to Desktop (1920x1080) and sign in as **Admin Suresh Kumar**.
  - Open **"Sales & Orders"** to review and approve order **`SO-2026-001`**.
  - Navigate to **"GST Invoices & Payments"** to inspect Tax Invoice **`INV-2026-001`** (Taxable ₹7,500, CGST ₹187.50, SGST ₹187.50, Total ₹7,875).
  - Click **"Download PDF"** to generate statutory GST invoice PDF via `jsPDF`.
  - Confirm physical dispatch **`DSP-2026-001`**, showing finished goods stock immediately reduce from 238 to 88 packets.
- **Key Concepts Shown**: Mobile salesman UX, dual-loop inventory decoupling (stock only drops upon physical dispatch, not invoice generation).

---

## Scene 5: Insufficient Stock Handling & Interstate GST (4:40 – 5:35)
- **Visuals**:
  - In **"Sales & Orders"**, inspect order **`SO-2026-002`** taken by **Karthik Raja** for **Distributor B (Karnataka)** for 120 packets.
  - Show the automated **Stock Shortage Validation**:
    - Available FG stock: 88 packets.
    - Requested quantity: 120 packets.
    - Shortage detected: **32 packets**.
    - System prevents overselling by blocking dispatch until a new production batch is completed.
  - Inspect Interstate GST: Place of supply is Karnataka (Code 29) -> IGST 5% (₹300.00).
- **Key Concepts Shown**: Concurrent overselling protection, stock availability validation, Interstate IGST vs Intra-state CGST/SGST.

---

## Scene 6: Payment Allocation & Accounts Receivable (5:35 – 6:20)
- **Visuals**:
  - In **"GST Invoices & Payments"**, scroll down to Customer Payments Ledger.
  - Inspect payment **`PAY-2026-001`**: Retailer A NEFT payment of ₹4,000 received.
  - Show outstanding balance automatically reduced from ₹7,875 to **₹3,875**.
  - Cross-check customer aging bucket in 0–30 days.
- **Key Concepts Shown**: Partial payment allocation, customer ledger reconciliation, double-entry payment posting.

---

## Scene 7: Statutory Auditor Reports & Benchmark Verification (6:20 – 7:15)
- **Visuals**:
  - Click **"Auditor & Tax Reports"** in sidebar.
  - Sequentially inspect the 5 audit registers:
    1. **Customer Summary**: Turnover, outstanding balance, credit days.
    2. **GSTR-1 Summary**: B2B outward supplies, HSN summary, CGST/SGST/IGST breakdown.
    3. **Purchase Register**: Inward supplier purchases & Input Tax Credit (ITC).
    4. **Stock Movement Summary**: Opening stock, inward purchases, production additions, dispatch reductions, closing valuation.
    5. **Receivables Aging**: 0–30, 31–60, 61–90 day aging schedule.
  - Click **"Export Complete Audit Workbook (.xlsx)"** to download multi-sheet Excel audit file via `ExcelJS`.
  - Navigate to **"Benchmark Scenario (NIT)"** to display all 9 automated benchmark tests passing with 100% green checkmarks.
  - Conclude smoothly on Executive Dashboard.
- **Key Concepts Shown**: Statutory audit readiness, GSTR-1 compliance, multi-sheet Excel export, 100% benchmark satisfaction.
