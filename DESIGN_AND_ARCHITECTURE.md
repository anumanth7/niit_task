# FactoryFlow – System Design & Architecture Specification
**Author**: Individual Internship Assignment Candidate  
**Institution**: Centre for Digital Infrastructure, National Institute of Technology Tiruchirappalli (NITT)  
**Project**: FactoryFlow – Order-to-Production-to-Audit Management System  
**Target Domain**: Small-Scale South Indian Food Manufacturing (Murukku, Mixture, Chips, Sweets)  

---

## 1. System Architecture Overview

FactoryFlow is built as an integrated, responsive enterprise web application with progressive web app (PWA) capabilities. It eliminates data silos between shop floor production, field sales, inventory storekeeping, and tax auditing by enforcing that **every physical or commercial event is entered once and transactionally updates all related business ledgers**.

```mermaid
flowchart TD
    subgraph Client ["Client Presentation Tier (React 18 + Vite + Tailwind CSS)"]
        UI_Sales["Salesman Mobile PWA (Order Intake)"]
        UI_Admin["Admin Verification & Dispatch Portal"]
        UI_Prod["Production Supervisor Tablet / Desktop"]
        UI_Audit["Auditor & Owner Financial Dashboard"]
    end

    subgraph StateTier ["State & Business Calculation Tier"]
        Calc_WAC["Weighted-Average Costing Engine"]
        Calc_BOM["BOM Yield & Consumption Variance Engine"]
        Calc_GST["Dual GST / IGST Tax Computation Engine"]
        Calc_AR["Accounts Receivable & Aging Engine"]
    end

    subgraph StorageTier ["Data Persistence & Security Tier (Supabase / PostgreSQL)"]
        Table_Stock["Immutable Double-Entry stock_ledger"]
        Table_Orders["sales_orders & sales_order_items"]
        Table_Invoices["invoices & invoice_items (GST Compliant)"]
        Table_Production["production_runs & material_issues"]
        Table_BOM["bom_headers & bom_items"]
        Table_Audit["audit_logs (Transactional Trail)"]
        RLS["Row-Level Security Policies (5 Roles)"]
    end

    UI_Sales --> Calc_GST
    UI_Admin --> Calc_AR
    UI_Prod --> Calc_BOM
    UI_Audit --> Calc_WAC

    Calc_GST --> Table_Orders
    Calc_AR --> Table_Invoices
    Calc_BOM --> Table_Production
    Calc_WAC --> Table_Stock
    Table_Production -.-> Table_Stock
    Table_Invoices -.-> Table_Stock
    RLS --- StorageTier
```

---

## 2. Relational Entity-Relationship (ER) Model

```mermaid
erDiagram
    CUSTOMERS ||--o{ SALES_ORDERS : places
    SALES_ORDERS ||--|{ SALES_ORDER_ITEMS : contains
    SALES_ORDERS ||--o| INVOICES : generates
    INVOICES ||--|{ INVOICE_ITEMS : contains
    CUSTOMERS ||--o{ PAYMENTS : remits
    PAYMENTS ||--o{ PAYMENT_ALLOCATIONS : allocates
    INVOICES ||--o{ PAYMENT_ALLOCATIONS : receives

    SUPPLIERS ||--o{ PURCHASES : supplies
    PURCHASES ||--|{ PURCHASE_ITEMS : contains

    PRODUCTS ||--|| BOM_HEADERS : defines_recipe
    BOM_HEADERS ||--|{ BOM_ITEMS : requires
    RAW_MATERIALS ||--o{ BOM_ITEMS : acts_as_rm
    PACKAGING_MATERIALS ||--o{ BOM_ITEMS : acts_as_pkg

    PRODUCTS ||--o{ PRODUCTION_RUNS : produces
    PRODUCTION_RUNS ||--|{ PRODUCTION_MATERIAL_ISSUES : consumes

    RAW_MATERIALS ||--o{ STOCK_LEDGER : records_movement
    PACKAGING_MATERIALS ||--o{ STOCK_LEDGER : records_movement
    PRODUCTS ||--o{ STOCK_LEDGER : records_movement
```

---

## 3. Stock Ledger Architecture (Double-Entry Inventory Principle)

In FactoryFlow, current stock quantities are **never directly overwritten by client-side commands**. Stock balances are either computed from, or reconciled against, immutable records in `stock_ledger`:

$$\text{Closing Stock} = \text{Opening Stock} + \sum \text{Qty In} - \sum \text{Qty Out}$$

### Transaction Matrix:
| Transaction Type | Ledger Impact | Stock Affected | Reference Document |
| :--- | :--- | :--- | :--- |
| `PURCHASE_RECEIPT` | $\text{Qty In} > 0$ | Raw Material (Flour, Oil, etc.) | Supplier Purchase Invoice |
| `PRODUCTION_ISSUE` | $\text{Qty Out} > 0$ | Raw Material & Packaging | Batch Production Run |
| `PRODUCTION_RECEIPT` | $\text{Qty In} > 0$ | Finished Goods (Murukku) | Batch Production Run |
| `SALES_DISPATCH` | $\text{Qty Out} > 0$ | Finished Goods | GST Tax Invoice |
| `DAMAGE_WRITE_OFF` | $\text{Qty Out} > 0$ | Packaging / Finished Goods | QC Damage Slip |

---

## 4. Mathematical Formulations & Valuation Logic

### 4.1. Raw Material Weighted-Average Costing (WAC)
When new inventory lots arrive at varying supplier rates (e.g., 100 kg Flour @ ₹42/kg + 60 kg @ ₹45/kg):

$$\text{New WAC} = \frac{(\text{Current Stock} \times \text{Current WAC}) + (\text{Purchase Qty} \times \text{Purchase Rate})}{\text{Current Stock} + \text{Purchase Qty}}$$

$$\text{Flour Benchmark WAC} = \frac{(100 \times 42) + (60 \times 45)}{160} = \frac{4200 + 2700}{160} = \mathbf{₹43.125 / kg}$$

### 4.2. Bill of Materials (BOM) Variance Analysis
- **Consumption Variance**:
  $$\text{Consumption Var \%} = \left( \frac{\text{Actual Quantity Consumed} - \text{Standard Planned Quantity}}{\text{Standard Planned Quantity}} \right) \times 100$$
  *Cooking Oil Benchmark*: $\frac{10.5 - 10.0}{10.0} \times 100 = \mathbf{+5.0\%}$ *(Flags audit alert as $|+5\%| > 3\%$ tolerance)*.

- **Yield Variance**:
  $$\text{Yield Var \%} = \left( \frac{\text{Actual Good Output} - \text{Expected Standard Output}}{\text{Expected Standard Output}} \right) \times 100$$
  *Benchmark*: $\frac{188 - 200}{200} \times 100 = \mathbf{-6.0\%}$ *(Flags audit alert as $|-6\%| > 3\%$ tolerance)*.

### 4.3. Comprehensive Product Costing
$$\text{Total Production Cost} = \text{Raw Material Cost} + \text{Packaging Material Cost} + \text{Direct Labour} + \text{Power \& Gas Overheads}$$

$$\text{Unit Cost per Good Packet} = \frac{\text{Total Production Cost}}{\text{Actual Good Packets Produced}}$$

- **Benchmark Breakdown**:
  - Raw Materials: $(40 \times 43.125) + (10.5 \times 140) + (1.2 \times 200) = 1725 + 1470 + 240 = \mathbf{₹3,435.00}$
  - Packaging: $(194 \text{ pouches} \times 2.50) + (9 \text{ cartons} \times 15.00) = 485 + 135 = \mathbf{₹620.00}$
  - Direct Overheads: $\text{Labour ₹1,200.00} + \text{Power ₹600.00} = \mathbf{₹1,800.00}$
  - Total Cost: $3435 + 620 + 1800 = \mathbf{₹5,855.00}$
  - **Unit Cost**: $\frac{₹5855.00}{188} = \mathbf{₹31.1436 / packet}$
  - **Gross Margin**: Selling Price ₹50.00 - Unit Cost ₹31.1436 = $\mathbf{₹18.8564 / packet}$ ($37.71\%$ gross margin).

---

## 5. Security Architecture & Row-Level Security (RLS) Implementation

The database implements zero-trust authorization enforced directly at the PostgreSQL layer through Row-Level Security (RLS) on all 22 tables. Client-side role claims are never trusted for authorization decisions.

### 5.1. Authentication & Role Resolution Functions
- `current_user_role()`: Looks up `auth.uid()` against `public.profiles` to retrieve the user's authentic database role (`salesman`, `admin`, `production_manager`, `auditor`, `owner`).
- Role checking helpers: `is_admin_or_owner()`, `is_production_staff()`, `is_auditor()`.

### 5.2. Role Tampering Protection Trigger
A `BEFORE UPDATE` trigger on `public.profiles` (`trg_prevent_role_tampering`) explicitly rejects non-admin attempts to modify the `role` column, preventing privilege self-escalation:
```sql
CREATE TRIGGER trg_prevent_role_tampering
BEFORE UPDATE ON profiles
FOR EACH ROW EXECUTE FUNCTION prevent_role_escalation();
```

### 5.3. Table Access Matrix & Policies:
| Table / Domain | Salesman | Production Manager | Auditor | Admin / Owner |
| :--- | :--- | :--- | :--- | :--- |
| `profiles` | Own profile (Read/Update without role edit) | Own profile | Own profile | All profiles |
| `customers` | Assigned territory (`assigned_salesman_id = auth.uid()`) | Read-only | Read-only | Full access |
| `sales_orders` | Own orders (`salesman_id = auth.uid()`) | Read-only | Read-only | Full access |
| `bom_headers` & `items`| Read-only | Full access (Create/Update BOM) | Read-only | Full access |
| `production_runs` & `issues` | Read-only | Full access (Execute batches) | Read-only | Full access |
| `purchases` & `items` | No access | Material receipt view | Read-only | Full access |
| `stock_ledger` | Read-only | Read-only | Read-only | Read-only (Direct writes prohibited) |
| `invoices` & `credit_notes` | Assigned customer invoices | No access | Read-only | Full access (Deletions prohibited) |

### 5.4. Ledger Integrity & Security Definer Procedures
Direct client-side `INSERT`, `UPDATE`, or `DELETE` on `stock_ledger` is strictly blocked by RLS (`USING (false)` / `WITH CHECK (false)`). Stock movements can only be registered through hardened `SECURITY DEFINER` stored procedures:
- `post_purchase_receipt_atomic()`: Handles both `RAW_MATERIAL` (with WAC revaluation) and `PACKAGING` (standard cost/lot tracking) in validated branches.
- `post_production_run_atomic()`: Dynamically fetches BOM items by `p_bom_header_id`, computes scaling factors, validates stock availability, deducts components, absorbs damaged packaging, and records issues atomically.
- `dispatch_order_atomic()`: Acquires `FOR UPDATE` row lock on `products`, verifies available stock, rejects shortages with exact missing quantity, and registers outward stock movement.

---

## 6. Decoupled Billing vs Physical Warehouse Dispatch Lifecycle

Food manufacturing operations experience distinct separation between commercial tax invoicing and physical warehouse material release:
- **Commercial Billing (`generateInvoiceForOrder`)**: Recognizes accounts receivable, computes statutory CGST/SGST or IGST, creates legal Tax Invoice (`INV-2026-XXX`), and updates customer trade balance. Does **not** deduct warehouse physical inventory.
- **Physical Warehouse Dispatch (`dispatchOrder`)**: Verifies physical batch availability, writes `SALES_DISPATCH` outward entry in `stock_ledger`, issues physical gate-pass `DSP-2026-XXX`, records vehicle/transporter credentials, and reduces finished goods quantity.
- **Shortage Protection**: Prevents dispatch if available stock is insufficient (e.g. Distributor B ordering 120 packets with only 88 packets in stock triggers an automated shortage warning of 32 packets).

---

## 7. Audit Compliance & Credit Note Reversal (Section 34 CGST Act)

Under Section 7 of the problem statement and Indian GST statutory standards, **posted invoices are never deleted or modified in-place**. When goods are returned, damaged in transit, or an order is cancelled:
- An explicit Credit Note (`CN-2026-XXX`) is issued referencing the original invoice.
- Reverses output tax liability (CGST/SGST/IGST).
- Adjusts customer outstanding balance.
- Optionally restocks finished goods via an automated inward entry in `stock_ledger`.
- Maintains an unbroken sequential audit trail in accordance with Section 35(5) of the CGST Act.

---

## 8. Statutory Audit & Reporting Architecture (Section 4.6 Compliance)

The reporting subsystem powers 8 statutory and operational views with one-click multi-sheet ExcelJS export:
1. **Detailed Sales Register**: Transaction-by-transaction outward supplies with tax splits.
2. **Customer-wise Sales Summary**: Aggregated turnover, tax, collections, and net exposure.
3. **Product-wise Sales Breakdown**: Packet volume, master carton volume (20 pkts/ctn), and realized price.
4. **GSTR-1 Outward Summary**: Intra-State (B2B 4A) vs Inter-State (B2B 4B) with HSN 1905 summary.
5. **Purchase Register**: Raw material intake with supplier rates and WAC revaluation history.
6. **Stock Summary & Valuation**: Multi-tier valuation (WAC for RM, Standard for Packaging, Unit Cost for FG).
7. **Batch Costing Sheet**: Deep BOM absorption costing (direct materials, packaging shrinkage, labour, utilities).
8. **Receivables Aging Report**: 0-30, 31-60, 61-90, and 90+ day aging buckets with credit limit breach detection.

