# FactoryFlow – Technical Demonstration Script (< 8 Minutes)
**Demonstration Sequence for NIT Tiruchirappalli Internship Evaluation**

---

### Segment 1: System Overview & Architecture (1:00)
- **Action**: Open FactoryFlow at `http://localhost:4173`.
- **Narration**: 
  > "FactoryFlow is an integrated Order-to-Production-to-Audit ERP engineered for South Indian food manufacturing facilities producing Murukku, Mixture, Chips, and Sweets. Our design philosophy is that every physical or commercial event is recorded once and atomically propagates across inventory, production, invoicing, and double-entry audit ledgers."
- **Visuals**: Show top navigation, active role selector (`Admin`, `Salesman`, `Production`, `Auditor`, `Owner`), and audit-ready status indicator.

---

### Segment 2: Raw Material Procurement & Weighted-Average Costing (Step 1) (1:00)
- **Action**: Navigate to **Inventory & Stock Ledger** -> Click **"Record Purchase Receipt"**.
- **Action**: Select Supplier: *Sri Meenakshi Agro Traders*, Material: *Raw Flour Mix*, Qty: `60 kg`, Rate: `₹45.00/kg`. Click **"Post Purchase Receipt"**.
- **Narration**:
  > "Before this purchase, we held 100 kg of opening flour at ₹42.00/kg. Our purchase of 60 kg at ₹45.00/kg immediately updates the closing stock to 160 kg and recalculates the weighted-average cost to exactly ₹43.125 per kg. This lot movement is immediately written into our immutable double-entry stock ledger."

---

### Segment 3: Batch Production Run, Variance & Costing (Steps 2, 3 & 8) (1:45)
- **Action**: Navigate to **Production & BOM** -> Show standard recipe formula (200 packets standard batch = 40 kg flour, 10 L oil, 1.2 kg spices, 200 pouches, 10 cartons).
- **Action**: Click **"Record Production Run"**. Enter:
  - Good output: `188 packets`
  - Damaged pouches: `6`
  - Cartons used: `9`
  - Actual Oil issue: `10.5 litres`
  - Labour overheads: `₹1,200.00`
  - Gas & Power overheads: `₹600.00`
  - Click **"Post Production Run"**.
- **Narration**:
  > "Upon posting this batch:
  > 1. Raw materials and packaging are deducted atomically: Flour closing stock is now 120 kg, Oil is 19.5 litres, and Pouches are 306 pieces.
  > 2. Finished Murukku increases by 188 packets to 238 packets.
  > 3. Yield variance is computed at -6.0%, and oil consumption variance is +5.0%. Because deviations exceed our 3% tolerance threshold, the system automatically flags an audit warning.
  > 4. Product costing aggregates direct materials (₹3,435.00), packaging (₹620.00), labour (₹1,200.00), and energy (₹600.00) to arrive at a total batch cost of ₹5,855.00, yielding a precise cost of ₹31.1436 per good packet and an attractive 37.71% gross margin against our ₹50.00 selling price."

---

### Segment 4: Salesman Order Intake & GST Calculation (Step 4) (1:00)
- **Action**: Switch Role to **Salesman (Muthu Vel - TN)** -> Go to **Sales & Orders** -> Click **"New Sales Order"**.
- **Action**: Select Customer: *Sri Krishna Sweets (Retailer A in Tamil Nadu)*, Product: *Murukku 200g*, Quantity: `150 packets`.
- **Narration**:
  > "Salesmen on mobile field routes select their assigned retailer. The system detects Tamil Nadu intra-state supply, calculating taxable turnover of ₹7,500.00, CGST 2.5% of ₹187.50, and SGST 2.5% of ₹187.50, totaling ₹7,875.00. The order is submitted into the factory approval queue."

---

### Segment 5: Admin Verification, GST Invoice & Stock Dispatch (Step 5) (1:00)
- **Action**: Switch Role to **Admin** -> Click **"Approve"** on Retailer A's order.
- **Action**: Click **"Dispatch & Invoice"**.
- **Narration**:
  > "Admin verifies stock availability. Upon dispatch, the system assigns sequential Tax Invoice `INV-2026-001`, reduces finished goods from 238 to 88 packets, posts an outward movement to the stock ledger, and creates an accounts receivable entry."
- **Action**: Click **"PDF"** to open the GST Tax Invoice generated via `jsPDF`.

---

### Segment 6: Stock Shortage Detection on Interstate Order (Step 6) (0:45)
- **Action**: Create an order for *Cauvery Food Distributors (Karnataka)* for `120 packets`.
- **Action**: Approve order -> Click **"Dispatch & Invoice"**.
- **Narration**:
  > "Our system performs strict server-side stock verification before allowing dispatch. Since only 88 packets remain, the system refuses dispatch and flags the exact shortage of 32 packets, preventing negative stock or ghost dispatches."

---

### Segment 7: Payment Recording & Receivables Aging (Step 7) (0:45)
- **Action**: Navigate to **GST Invoices & Payments** -> Click **"Record Customer Payment"**.
- **Action**: Select Invoice `INV-2026-001`, Enter Amount: `₹4,000.00`, Mode: `NEFT`, Reference: `NEFT/NITT/2026/00918`. Click **"Post Payment"**.
- **Narration**:
  > "A part-payment of ₹4,000.00 is applied to the invoice, updating its status to 'Partially Paid' with a remaining balance of ₹3,875.00. Retailer A's ledger reflects this instant reduction."

---

### Segment 8: Auditor Review & Excel Report Export (Step 9) (0:45)
- **Action**: Switch Role to **Auditor** -> Navigate to **Auditor & Tax Reports**.
- **Action**: Review GSTR-1 outward supplies summary, Costing sheet, and click **"Export Complete Audit Report (.xlsx)"**.
- **Narration**:
  > "Auditors have read-only visibility into sales registers, double-entry stock movement ledgers, and unit cost sheets. In one click, ExcelJS generates an audit-grade, multi-sheet workbook containing all reconciled ledgers."
