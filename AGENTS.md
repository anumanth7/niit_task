# FactoryFlow – Order-to-Audit Management System
## Agent Operating Guidelines & Skill Consultation Workflow

> **Project**: FactoryFlow  
> **Domain**: Integrated Order-to-Production-to-Audit ERP for Small-Scale South Indian Food Manufacturers (e.g., Idli/Dosa Batter, Masalas & Spices, Sweets & Savories, Pickles, Ready-to-Cook products).  
> **Institution**: National Institute of Technology Tiruchirappalli (NITT) Internship Assignment  
> **Stack**: React (Vite), TypeScript, Tailwind CSS, shadcn/ui, Supabase (PostgreSQL, Supabase Auth, PostgreSQL Functions/Triggers, RLS), Recharts, jsPDF, ExcelJS.

---

## 1. Core Modules & Domain Requirements

1. **Salesman Order Management**: Mobile-responsive offline-resilient order intake, daily routes, customer store catalogs, credit limits.
2. **Admin Order Verification**: Order approval workflow, price adjustments, credit checks, priority dispatch queues.
3. **GST Invoicing**: Dual CGST + SGST (intra-state) or IGST (inter-state), HSN/SAC code mapping, PDF generation via `jsPDF`, sequential invoice numbering.
4. **Production Management**: Batch planning, batch scheduling, production stages (Mixing, Cooking/Roasting, Grinding, Packing, QC).
5. **Bill of Materials (BOM)**: Standard recipe formulas per finished good unit (e.g., 100 kg Idli Batter = 60 kg Rice + 25 kg Urad Dal + 15 kg Water + Salt; yield variance allowance).
6. **Raw Material Inventory**: Lot-tracked procurement, unit of measurement (kg, grams, liters), reorder alerts, supplier details.
7. **Finished Goods Inventory**: Batch-coded, expiry-tracked packaged goods ready for dispatch.
8. **Stock Ledger**: Immutable double-entry inventory ledger (every inward/outward movement recorded via database trigger/function).
9. **Production Variance**: Actual vs. Standard BOM consumption analysis (wastage, yield losses, process deviations).
10. **Product Costing**: Direct materials + direct labor + overhead allocation = batch unit cost, gross margin calculation.
11. **Payments & Receivables**: Customer outstanding ledger, payment receipts, aging reports (30/60/90 days).
12. **Auditor Reports**: Tax audit readiness, stock valuation (FIFO / Weighted Average), transaction audit trail, Excel exports via `ExcelJS`.

---

## 2. Integrated Skills Matrix

The following agent skills are linked from the user's workspace (`.agents/skills`) and global configuration (`~/.gemini/config/skills`):

| Skill | Category | Specific Role in FactoryFlow |
| :--- | :--- | :--- |
| **`ui-styling`** | Frontend & UI/UX | Clean, dense ERP styling using **shadcn/ui** and **Tailwind CSS**. Responsive tables, modals, badges, data inputs. |
| **`ui-ux-pro-max`** | UI/UX & Data Vis | Enterprise ERP UX: high-density table views, South Indian industrial palettes, Recharts chart styling, keyboard navigation. |
| **`frontend-design`** | Frontend Aesthetic | Custom, non-generic ERP aesthetic avoiding AI cliches; legible typography scales suitable for shop floor & office. |
| **`design-taste-frontend`** | Frontend Quality Gate | Layout discipline, responsive breakpoints (390 mobile to 1440 desktop), micro-interactions, clean cards. |
| **`design-system`** | Design Tokens | Color tokens for status (Draft, Approved, In Production, Completed, Dispatched, Cancelled), spacing, typography. |
| **`gsap-react` & `gsap-core`** | Animations | Smooth page transitions, batch stage timeline progression, modal reveals (used conservatively for ERP performance). |
| **`gsap-timeline` & `gsap-plugins`**| Animations | Multi-step production process visualizer and interactive workflow indicators. |
| **`gsap-performance`** | Performance | Ensure zero layout thrashing or animation overhead on low-spec tablets and salesman mobile devices. |
| **`brand` & `design`** | Brand Identity | Cohesive branding for FactoryFlow, exportable logos, and document headers for invoices and audit reports. |
| **`modern-web-guidance`** | Web Best Practices | Proper HTML5 tables, dialogs/popovers, accessible form validation, performance, Core Web Vitals. |

---

## 3. Mandatory Agent Workflow by Phase

Before implementing any code or module, the agent **MUST** activate and consult the designated skills according to this workflow:

```mermaid
flowchart TD
    A["Module Request"] --> B{"Identify Module Type"}
    
    B -->|"Dashboards & UI"| C["Step 1: Consult ui-ux-pro-max + ui-styling + frontend-design"]
    B -->|"Database & Tables"| D["Step 2: Consult Database Architecture Rules (PostgreSQL/Supabase)"]
    B -->|"Auth & Permissions"| E["Step 3: Consult Security Rules (Supabase Auth + RLS)"]
    B -->|"BOM & Costing Engine"| F["Step 4: Consult Backend & Math Verification (PostgreSQL Functions)"]
    B -->|"Invoices & Reports"| G["Step 5: Consult jsPDF & ExcelJS Standards"]
    B -->|"Optimization & Deploy"| H["Step 6: Consult gsap-performance + modern-web-guidance"]
    
    C --> I["Propose Wireframe / Specs"]
    D --> J["Draft Migration & Schema"]
    E --> K["Define Role Policies"]
    F --> L["Write Atomic RPC & Unit Tests"]
    G --> M["Build Compliant Exports"]
    H --> N["Audit & Verify"]
```

### Module-Specific Skill Consultation Checklist:

1. **Before Designing Dashboards & UI Components**:
   - Consult `ui-ux-pro-max` for information architecture, color palettes (e.g., Indian Spice/Industrial earth tones or clean Slate), and Recharts configurations.
   - Consult `ui-styling` to pick matching shadcn/ui components (`Table`, `Dialog`, `Sheet`, `Badge`, `Tabs`, `Form`).
   - Consult `design-taste-frontend` for layout constraints and clean typography.

2. **Before Creating Supabase / PostgreSQL Tables**:
   - Enforce relational integrity: Foreign keys, cascade rules, `CHECK` constraints on quantities/rates (must be >= 0).
   - Use `NUMERIC(12, 2)` or `NUMERIC(14, 4)` for financial amounts, unit costs, and weights. Never use floating-point types for currency or BOM quantities.
   - Every inventory change **must write an entry to `stock_ledger`**. No direct client-side overwrites of stock quantities.

3. **Before Implementing Authentication & Security**:
   - Implement Supabase Auth with Row-Level Security (RLS) on all tables.
   - Enforce 4 discrete application roles:
     - `salesman`: Can only create orders and view assigned customer ledgers.
     - `admin`: Can approve orders, edit prices, oversee all modules.
     - `production_manager`: Can manage BOM, initiate and close production batches, record raw material issues and actual yields.
     - `auditor`: Read-only access to all stock ledgers, cost sheets, tax invoices, and financial summaries.

4. **Before Implementing BOM Calculations & Production Variance**:
   - Write calculations inside PostgreSQL stored functions / RPCs (ACID compliant) to prevent race conditions during concurrent stock deductions.
   - Verify calculation logic:
     $$\text{Variance \%} = \frac{\text{Actual Consumption} - \text{Standard Consumption}}{\text{Standard Consumption}} \times 100$$
   - Write automated unit tests for calculation edge cases (e.g., fractional batch sizes, zero scrap, negative input rejection).

5. **Before Implementing GST Invoicing & Auditor Reports**:
   - GST validation: Intra-state (CGST 2.5% + SGST 2.5% or 9% + 9%) vs. Inter-state (IGST 5% or 18%).
   - Verify proper tabular formatting for `jsPDF` print layouts and `ExcelJS` multi-sheet workbooks (Summary, Stock Movement, Tax Audit Trail).

6. **Before Deployment & Review**:
   - Consult `gsap-performance` to eliminate unnecessary re-renders.
   - Consult `modern-web-guidance` to ensure responsive behavior down to 360px for salesmen's mobile screens.

---

## 4. Operational Boundaries

- **Zero Data Loss**: Always use database transactions (`BEGIN ... COMMIT`) or stored procedures for multi-table updates (e.g., Order Approval -> Invoice Creation -> Ledger Entry).
- **No Mock Secrets**: Store Supabase URL and keys in `.env` (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`). Never hardcode or commit keys.
- **Traceability**: Every record must include `created_at`, `updated_at`, and `created_by` (UUID).
