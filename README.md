# FactoryFlow – Order-to-Audit Management System

> **Integrated ERP & Audit System for South Indian Food Manufacturers**  
> *Developed for the Centre for Digital Infrastructure, National Institute of Technology Tiruchirappalli (NITT)*  
> *Assignment Submission by Individual Internship Candidate*

---

## 1. Project Overview & Business Purpose

**FactoryFlow** is a responsive, web-based Enterprise Resource Planning (ERP) platform tailored for small-to-medium South Indian packaged food manufacturers (producing Murukku, Mixture, Chips, and Sweets). 

In traditional small-scale factories, disjointed registers lead to inventory leakage, unrecorded wastage, delayed GST compliance, and inaccurate product costing. FactoryFlow solves this through a unified **Double-Entry Stock Ledger** and atomic transaction engine: **every operational event is entered once and immediately synchronizes stock, costing, invoices, and audit registers**.

---

## 2. Technology Stack & Justification

| Layer | Technology | Engineering Justification |
| :--- | :--- | :--- |
| **Frontend Framework** | **React 18 + Vite + TypeScript** | Sub-second hot reloading, strict type safety for financial and yield math, zero compilation overhead. |
| **Styling & Design System** | **Tailwind CSS + shadcn/ui** | Dense, clean enterprise UI without generic AI clichés; WCAG contrast compliance and accessible dialogs. |
| **State & Calculation Engine**| **Reactive Context + Pure Functions** | Client-side resilience with strict decimal precision; instant simulation without server round-trips. |
| **Backend & Database** | **Supabase + PostgreSQL** | Relational integrity, ACID transactions via PL/pgSQL functions, and Row-Level Security (RLS). |
| **Analytics & Data Vis** | **Recharts** | Lightweight SVG rendering for production variance tracking and stock level monitoring. |
| **Document Generation** | **jsPDF + ExcelJS** | Client-side generation of GST Tax Invoices (PDF) and multi-sheet audit workbooks (.xlsx). |
| **Testing Framework** | **Vitest** | Automated regression unit tests validating the mandatory NIT benchmark calculations in milliseconds. |

---

## 3. Core Modules & Features

1. **Role-Based Access Control (5 Discrete Roles)**:
   - **Salesman**: Mobile-optimized field order intake, customer catalogs, state-specific GST auto-split.
   - **Admin**: Order verification, price/quantity adjustments, stock sufficiency validation, dispatch & invoice generation.
   - **Production Supervisor**: Standard Bill of Materials (BOM) management, material issues, output recording, variance alerts.
   - **Auditor**: Read-only access to immutable stock ledgers, GSTR-1 summaries, cost sheets, and Excel exports.
   - **Owner**: Executive KPI oversight, real-time revenue, customer receivables, and gross margin tracking.

2. **Immutable Double-Entry Stock Ledger**:
   - Every movement (`PURCHASE_RECEIPT`, `PRODUCTION_ISSUE`, `PRODUCTION_RECEIPT`, `SALES_DISPATCH`) generates an immutable audit record with previous and resulting balances. No manual overwriting of stock balances.

3. **Bill of Materials (BOM) & Variance Engine**:
   - Reusable recipe formulas per finished good unit.
   - Automatically computes **Yield Variance %** and **Consumption Variance %**, flagging deviations exceeding the &plusmn;3% threshold.

4. **Batch Product Costing**:
   - Weighted-average raw material valuation + packaging + direct shop floor labour + gas/power energy overheads.
   - Computes unit cost per good packet and gross profit margin.

5. **GST Compliant Invoicing**:
   - Dual CGST (2.5%) + SGST (2.5%) for Tamil Nadu intra-state supply vs IGST (5.0%) for inter-state supply (e.g., Karnataka).
   - Instant downloadable PDF invoices with HSN 1905 classification and sequential numbering (`INV-2026-001`).

6. **Accounts Receivable & Collections**:
   - Invoice-wise payment allocation, customer credit limit checks, and real-time outstanding balance tracking.

---

## 4. Mandatory Benchmark Scenario Execution & Verification

FactoryFlow reproduces the exact benchmark figures specified in the assignment without hardcoding:

| Step # | Business Operation | Expected Benchmark Value | FactoryFlow Verified Output | Status |
| :---: | :--- | :--- | :--- | :---: |
| **1** | Purchase 60 kg Flour @ ₹45/kg | Closing: 160 kg, WAC: ₹43.125/kg | Closing: 160 kg, WAC: ₹43.125/kg | **PASS** |
| **2 & 3** | Production Batch Run (Murukku 200g) | Good Output: 188 pkts, Damaged: 6 | Good Output: 188 pkts, Damaged: 6 | **PASS** |
| **2 & 3** | Yield & Consumption Variances | Yield: **-6.0%** (Flagged), Oil: **+5.0%** (Flagged) | Yield: **-6.0%**, Oil: **+5.0%** | **PASS** |
| **3** | Packaging Deductions | Pouches: 500 - 188 - 6 = **306 pcs** | Pouches Closing Stock: **306 pcs** | **PASS** |
| **3 & 8** | Product Costing Engine | Total: **₹5,855.00**, Unit: **₹31.1436 / pkt** | Total: **₹5,855.00**, Unit: **₹31.1436 / pkt** | **PASS** |
| **4 & 5** | Retailer A Order & GST Invoice | Taxable: ₹7,500, CGST: ₹187.50, SGST: ₹187.50 | Total: **₹7,875.00** | **PASS** |
| **5** | Finished Goods After Dispatch | 50 + 188 - 150 = **88 packets** | Murukku Stock: **88 packets** | **PASS** |
| **6** | Distributor B Interstate Shortage | Need 120 pkts, Have 88 -> Shortage: **32 pkts** | Shortage: **32 pkts** (IGST 5% mapped) | **PASS** |
| **7** | Payment from Retailer A | Received: ₹4,000 -> Outstanding: **₹3,875.00** | Outstanding: **₹3,875.00** | **PASS** |
| **8** | Overheads Allocation | Labour ₹1,200 + Power ₹600 absorbed | Absorbed into Batch Costing | **PASS** |
| **9** | Monthly Tax & Audit Export | Reconciled GSTR-1, Stock Ledger & Costing | Generated via ExcelJS & jsPDF | **PASS** |

---

## 5. Installation & Setup Instructions

### Prerequisites
- Node.js `v18+` (Tested on `v20.20.2`)
- npm `v9+`

### Step 1: Clone or Navigate to Project
```bash
cd D:\NITT
```

### Step 2: Install Dependencies
```bash
npm install
```

### Step 3: Run Unit Tests
```bash
npm test
```
*All 23 automated calculation, RBAC security, dynamic BOM, and benchmark tests will execute and pass via Vitest.*

### Step 4: Start Development Server
```bash
npm run dev
```
Open [http://localhost:5173](http://localhost:5173) in your browser.

### Step 5: (Optional) Production Build & Preview
```bash
npm run build
npm run preview
```

---

## 6. Database Migrations (Supabase / PostgreSQL)

The full relational schema, tables, constraints, indexes, RLS policies, and atomic stored procedures are located in:
1. `supabase/migrations/001_factoryflow_schema.sql` (Tables & RLS)
2. `supabase/migrations/002_stored_procedures.sql` (Atomic PL/pgSQL RPCs)

To apply to your live Supabase project:
1. Go to your Supabase Project Dashboard -> **SQL Editor**.
2. Paste and run `001_factoryflow_schema.sql`.
3. Paste and run `002_stored_procedures.sql`.
4. Copy your project URL and anonymous key into `.env` (refer to `.env.example`).

---

## 7. Demo Credentials for Evaluation

You can switch between any role instantly using the **Role Switcher** in the top navigation bar:
- **Admin**: `admin@factoryflow.in` – Full operational & verification rights.
- **Salesman (Tamil Nadu)**: `salesman.a@factoryflow.in` – Retailer A assigned territory.
- **Salesman (Karnataka)**: `salesman.b@factoryflow.in` – Distributor B assigned territory.
- **Production Supervisor**: `production@factoryflow.in` – Shop floor BOM and batch runs.
- **Auditor**: `auditor@factoryflow.in` – Statutory tax & stock ledger read-only views.
- **Owner**: `owner@factoryflow.in` – High-level executive KPI overview.

---

## 8. Assumptions & Valuation Method Documentation

1. **Raw Material Valuation**: Calculated using the **Periodic Weighted-Average Cost (WAC)** formula upon every receipt:
   $$\text{WAC}_{\text{new}} = \frac{(S_{\text{old}} \times R_{\text{old}}) + (Q_{\text{new}} \times R_{\text{new}})}{S_{\text{old}} + Q_{\text{new}}}$$
2. **Packaging Capacity**: 1 Master Carton holds exactly 20 packets of 200g Murukku.
3. **Damaged Pouches**: Absorbed into batch production cost as process shrinkage.
4. **Tolerance Policy**: Flagged when absolute yield or material consumption deviation exceeds 3.0%.
