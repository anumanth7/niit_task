# FactoryFlow – Evaluator Demonstration Voice-Over Script

> **Assignment**: Centre for Digital Infrastructure, National Institute of Technology Tiruchirappalli (NITT)  
> **System**: FactoryFlow – Order-to-Production-to-Audit Management System  
> **Synchronized Video**: `FactoryFlow_Demo.mp4` (Duration: 04:12 | 1920×1080 Full HD @ 30fps)  
> **Audio Instructions**: Read the text inside the quotation marks at a calm, natural, professional pace. Timestamps align directly with the on-screen interactions.

---

## SCENE 1: Introduction, Role Security & Executive Dashboard
**[Timestamp: 0:00 – 0:38]**  
*Tone: Confident, crisp, introductory*

- **[0:00 – 0:10]**  
  **[Screen Action]**: *FactoryFlow login screen is visible showing application branding and quick-login role cards.*  
  **Narration**:  
  > "Hello. Welcome to the technical demonstration of **FactoryFlow**, an integrated Order-to-Production-to-Audit ERP engineered specifically for small-scale South Indian food manufacturers. This system was developed for the Centre for Digital Infrastructure at NIT Tiruchirappalli."

- **[0:10 – 0:24]**  
  **[Screen Action]**: *Cursor hovers over the role cards (Admin, Salesman TN, Salesman KA, Production, Auditor), selects Suresh Kumar (Admin), and submits login.*  
  **Narration**:  
  > "FactoryFlow enforces strict role-based access control with discrete roles: Admin, Salesman, Production Supervisor, and Auditor. I will now authenticate as **Suresh Kumar**, our Admin and Factory Manager."

- **[0:24 – 0:38]**  
  **[Screen Action]**: *Executive Dashboard loads. Cursor highlights Total Invoiced Revenue (₹7,500), Outstanding (₹3,875), Gross Margin (37.71%), and scrolls through performance charts.*  
  **Narration**:  
  > "Upon logging in, the Executive Dashboard provides a real-time command center. We see live financial KPIs, gross margin metrics, yield deviation warnings, and production trends powered by Recharts."

---

## SCENE 2: Purchase & Double-Entry Stock Ledger
**[Timestamp: 0:38 – 1:15]**  
*Tone: Analytical, emphasizing inventory accounting rigor*

- **[0:38 – 0:52]**  
  **[Screen Action]**: *Navigates to 'Inventory & Stock Ledger'. Opens Raw Materials tab, highlighting Raw Flour Mix.*  
  **Narration**:  
  > "Moving to Inventory, we manage raw materials, packaging, and finished goods with complete double-entry traceability. In our benchmark, our opening raw flour mix is 100 kilograms at ₹42 per kilogram."

- **[0:52 – 1:04]**  
  **[Screen Action]**: *Highlights closing stock of 160 kg and the weighted average cost of ₹43.125 / kg.*  
  **Narration**:  
  > "When purchase order **PO-2026-001** is recorded for 60 kilograms at ₹45 from Sri Meenakshi Agro Traders, the system automatically recalculates the moving Weighted Average Cost to exactly **₹43.125 per kilogram**, bringing total flour stock to 160 kilograms."

- **[1:04 – 1:15]**  
  **[Screen Action]**: *Inspects Packaging Materials, then opens the inward purchase modal showing real-time ledger preview.*  
  **Narration**:  
  > "Every single inward receipt, issue, or adjustment writes an immutable record to the double-entry stock ledger. No direct client-side overwrites of inventory quantities are permitted."

---

## SCENE 3: Recipe Bill of Materials & Production Variance
**[Timestamp: 1:15 – 1:45]**  
*Tone: Focused on manufacturing precision and cost accounting*

- **[1:15 – 1:26]**  
  **[Screen Action]**: *Navigates to 'Production & BOM'. Displays the standard recipe formula for Murukku 200g.*  
  **Narration**:  
  > "In the Production module, we configure standard recipe Bills of Materials. For our standard 200-packet batch of 200-gram Murukku, the BOM specifies 40 kilograms of flour, 10 liters of groundnut oil, and 1.2 kilograms of spice blend."

- **[1:26 – 1:36]**  
  **[Screen Action]**: *Scrolls down to batch PR-2026-001. Cursor points to the red -6.0% Yield Variance badge and +5.0% Oil Variance badge.*  
  **Narration**:  
  > "Here is our actual production run, **PR-2026-001**. The actual good output was 188 packets. Because standard output is 200, the system automatically flags a **-6.0% yield variance** exceeding the 2% tolerance. Additionally, oil consumption of 10.5 liters triggers a **+5.0% overconsumption alert**."

- **[1:36 – 1:45]**  
  **[Screen Action]**: *Highlights batch absorption cost card showing ₹31.14 / packet.*  
  **Narration**:  
  > "Our absorption costing engine combines raw materials with direct labor of ₹1,200 and power of ₹600, yielding a precise batch cost of ₹5,855, or **₹31.14 per packet**, securing a 37.7% gross margin."

---

## SCENE 4: Salesman Mobile Order Intake & Admin Dispatch
**[Timestamp: 1:45 – 2:38]**  
*Tone: Dynamic, highlighting mobile responsiveness and business loop integration*

- **[1:45 – 1:58]**  
  **[Screen Action]**: *Viewport resizes to mobile layout (420px). Logs in as Muthu Vel (Salesman TN) and navigates to Orders.*  
  **Narration**:  
  > "Now let us see the Sales Loop in action. Field salesmen access a dedicated mobile-responsive interface. Logging in as **Muthu Vel**, our Tamil Nadu salesman, he can only access his assigned customers."

- **[1:58 – 2:08]**  
  **[Screen Action]**: *Shows field order entry for Retailer A (Sri Murugan Stores) for 150 packets of Murukku.*  
  **Narration**:  
  > "Muthu inputs order **SO-2026-001** for Retailer A—150 packets of Murukku at ₹50 per packet, totaling ₹7,500 taxable value."

- **[2:08 – 2:22]**  
  **[Screen Action]**: *Viewport switches back to desktop. Logs in as Admin Suresh Kumar, approves SO-2026-001, and navigates to GST Invoices.*  
  **Narration**:  
  > "Returning to the desktop as Admin Suresh Kumar, the order is verified and approved. We navigate to GST Invoicing, where **INV-2026-001** is generated with dual intra-state CGST of 2.5% and SGST of 2.5%, totaling **₹7,875**."

- **[2:22 – 2:38]**  
  **[Screen Action]**: *Downloads statutory GST Tax Invoice PDF and confirms physical dispatch.*  
  **Narration**:  
  > "A GST-compliant tax invoice PDF is generated on demand via jsPDF. Notice our core architectural principle: finished goods inventory does **not** reduce upon invoice generation. It reduces **only upon physical dispatch DSP-2026-001**, dropping finished stock from 238 to 88 packets."

---

## SCENE 5: Insufficient Stock Handling & Interstate GST
**[Timestamp: 2:38 – 3:08]**  
*Tone: Emphasizing data validation, safety guards, and statutory compliance*

- **[2:38 – 2:54]**  
  **[Screen Action]**: *In 'Sales & Orders', opens order SO-2026-002 for Distributor B (Cauvery Foods, Karnataka) for 120 packets.*  
  **Narration**:  
  > "Next, we examine order **SO-2026-002** submitted by Karnataka salesman Karthik Raja for Distributor B requesting 120 packets. The system performs real-time stock validation: available stock is 88 packets, while 120 were ordered."

- **[2:54 – 3:08]**  
  **[Screen Action]**: *Highlights the 32-packet shortage alert and shows Interstate IGST 5% (₹300) mapping.*  
  **Narration**:  
  > "The system flags a **shortage of 32 packets** and locks physical dispatch, preventing concurrent overselling. Furthermore, because the place of supply is Karnataka, the system correctly applies single **Interstate IGST at 5%**, or ₹300."

---

## SCENE 6: Customer Payment Receipt & Outstanding Ledger
**[Timestamp: 3:08 – 3:35]**  
*Tone: Clear financial reconciliation*

- **[3:08 – 3:20]**  
  **[Screen Action]**: *Navigates to 'GST Invoices & Payments' and scrolls to the Customer Payments ledger.*  
  **Narration**:  
  > "When Retailer A submits a partial payment of ₹4,000 via NEFT, transaction **PAY-2026-001** is recorded against invoice INV-2026-001."

- **[3:20 – 3:35]**  
  **[Screen Action]**: *Highlights Retailer A's updated balance of ₹3,875 and aging bucket (0–30 days).*  
  **Narration**:  
  > "The accounts receivable ledger automatically updates: the invoice balance decreases from ₹7,875 to exactly **₹3,875**, immediately reflected in our aged receivables ledger."

---

## SCENE 7: Statutory Auditor Reports & Benchmark Verification
**[Timestamp: 3:35 – 4:12]**  
*Tone: Authoritative, concluding, summarizing achievements*

- **[3:35 – 3:52]**  
  **[Screen Action]**: *Opens 'Auditor & Tax Reports'. Navigates across registers: Customer Summary, GSTR-1, Purchase Register, Stock Summary, and Aging Schedule.*  
  **Narration**:  
  > "Finally, the Auditor module provides full statutory tax audit readiness. An auditor has read-only access across five comprehensive registers: GSTR-1 outward supplies, purchase ITC registers, double-entry stock movement summaries, and aging schedules."

- **[3:52 – 4:02]**  
  **[Screen Action]**: *Highlights the Excel export button and navigates to 'Benchmark Scenario (NIT)'.*  
  **Narration**:  
  > "The entire audit trail exports directly into a multi-sheet Excel workbook via ExcelJS. In our automated Benchmark Verification tab, all **9 out of 9 benchmark tests** pass with 100% mathematical accuracy."

- **[4:02 – 4:12]**  
  **[Screen Action]**: *Returns to Executive Dashboard, showing clean system state.*  
  **Narration**:  
  > "From raw material procurement and recipe BOM variance to mobile field sales, GST compliance, and audit exports, FactoryFlow connects both business loops reliably. Thank you for your evaluation."

---

## Recording Tips for Your Voice-Over
1. **Pacing**: Aim for ~130 to 140 words per minute. There are built-in buffer pauses between sections.
2. **Key Pronunciations**:
   - *Murukku*: "Moo-roo-koo"
   - *GSTIN*: "G-S-T-I-N" (say letters individually)
   - *WAC*: "Weighted Average Cost" or "W-A-C"
   - *NEFT*: "N-E-F-T" or "Neft"
   - *IGST / CGST / SGST*: Say the individual letters clearly.
