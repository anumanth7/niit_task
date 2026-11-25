-- ============================================================================
-- FACTORYFLOW DATABASE SCHEMA MIGRATION
-- Integrated Order-to-Production-to-Audit Management System
-- Database: PostgreSQL (Supabase Compatible)
-- ============================================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. PROFILES & ROLES
CREATE TABLE IF NOT EXISTS profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email TEXT UNIQUE NOT NULL,
    full_name TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('SALESMAN', 'ADMIN', 'PRODUCTION', 'AUDITOR', 'OWNER')),
    phone TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. CUSTOMERS
CREATE TABLE IF NOT EXISTS customers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    code TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    contact_person TEXT,
    phone TEXT NOT NULL,
    email TEXT,
    address TEXT NOT NULL,
    state TEXT NOT NULL DEFAULT 'Tamil Nadu',
    gstin TEXT,
    credit_limit NUMERIC(14, 2) DEFAULT 50000.00,
    outstanding_balance NUMERIC(14, 2) DEFAULT 0.00,
    assigned_salesman_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. SUPPLIERS
CREATE TABLE IF NOT EXISTS suppliers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    code TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    contact_person TEXT,
    phone TEXT NOT NULL,
    email TEXT,
    address TEXT NOT NULL,
    state TEXT NOT NULL DEFAULT 'Tamil Nadu',
    gstin TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. RAW MATERIALS
CREATE TABLE IF NOT EXISTS raw_materials (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    code TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    category TEXT NOT NULL CHECK (category IN ('FLOUR', 'OIL', 'SPICE_MIX', 'PULSES', 'SALT', 'OTHER')),
    unit TEXT NOT NULL CHECK (unit IN ('kg', 'litres', 'g', 'ml')),
    reorder_level NUMERIC(14, 4) DEFAULT 10.0000,
    current_stock NUMERIC(14, 4) DEFAULT 0.0000 CHECK (current_stock >= 0),
    weighted_avg_cost NUMERIC(14, 4) DEFAULT 0.0000 CHECK (weighted_avg_cost >= 0),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. PACKAGING MATERIALS
CREATE TABLE IF NOT EXISTS packaging_materials (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    code TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('POUCH', 'CARTON', 'LABEL', 'TAPE')),
    unit TEXT NOT NULL CHECK (unit IN ('pieces', 'cartons', 'rolls')),
    capacity_packets INT DEFAULT 1, -- e.g. 1 carton holds 20 packets
    reorder_level NUMERIC(14, 4) DEFAULT 50.0000,
    current_stock NUMERIC(14, 4) DEFAULT 0.0000 CHECK (current_stock >= 0),
    standard_cost NUMERIC(14, 4) DEFAULT 0.0000 CHECK (standard_cost >= 0),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. FINISHED GOODS / PRODUCTS
CREATE TABLE IF NOT EXISTS products (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    code TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    hsn_code TEXT NOT NULL DEFAULT '1905',
    pack_size TEXT NOT NULL DEFAULT '200 g',
    unit TEXT NOT NULL DEFAULT 'packets',
    selling_price NUMERIC(14, 2) NOT NULL CHECK (selling_price >= 0),
    gst_rate NUMERIC(5, 2) NOT NULL DEFAULT 5.00,
    current_stock NUMERIC(14, 4) DEFAULT 0.0000 CHECK (current_stock >= 0),
    reorder_level NUMERIC(14, 4) DEFAULT 50.0000,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. BILL OF MATERIALS (BOM) HEADERS
CREATE TABLE IF NOT EXISTS bom_headers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    version TEXT NOT NULL DEFAULT 'v1.0',
    batch_size_packets INT NOT NULL DEFAULT 200,
    expected_output_packets INT NOT NULL DEFAULT 200,
    tolerance_pct NUMERIC(5, 2) DEFAULT 3.00,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. BOM ITEMS (RECIPE COMPONENTS)
CREATE TABLE IF NOT EXISTS bom_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    bom_header_id UUID NOT NULL REFERENCES bom_headers(id) ON DELETE CASCADE,
    item_type TEXT NOT NULL CHECK (item_type IN ('RAW_MATERIAL', 'PACKAGING')),
    raw_material_id UUID REFERENCES raw_materials(id) ON DELETE RESTRICT,
    packaging_material_id UUID REFERENCES packaging_materials(id) ON DELETE RESTRICT,
    standard_qty NUMERIC(14, 4) NOT NULL CHECK (standard_qty > 0),
    unit TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 9. PURCHASES
CREATE TABLE IF NOT EXISTS purchases (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    purchase_number TEXT UNIQUE NOT NULL,
    supplier_id UUID REFERENCES suppliers(id) ON DELETE RESTRICT,
    purchase_date DATE NOT NULL DEFAULT CURRENT_DATE,
    taxable_amount NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    gst_amount NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    grand_total NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    status TEXT NOT NULL DEFAULT 'COMPLETED' CHECK (status IN ('COMPLETED', 'CANCELLED')),
    created_by UUID REFERENCES profiles(id),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS purchase_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    purchase_id UUID NOT NULL REFERENCES purchases(id) ON DELETE CASCADE,
    item_type TEXT NOT NULL CHECK (item_type IN ('RAW_MATERIAL', 'PACKAGING')),
    raw_material_id UUID REFERENCES raw_materials(id),
    packaging_material_id UUID REFERENCES packaging_materials(id),
    quantity NUMERIC(14, 4) NOT NULL CHECK (quantity > 0),
    unit TEXT NOT NULL,
    unit_rate NUMERIC(14, 4) NOT NULL CHECK (unit_rate >= 0),
    taxable_amount NUMERIC(14, 2) NOT NULL,
    gst_rate NUMERIC(5, 2) DEFAULT 5.00,
    total_amount NUMERIC(14, 2) NOT NULL
);

-- 10. PRODUCTION RUNS
CREATE TABLE IF NOT EXISTS production_runs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    run_number TEXT UNIQUE NOT NULL,
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
    bom_header_id UUID NOT NULL REFERENCES bom_headers(id) ON DELETE RESTRICT,
    production_date DATE NOT NULL DEFAULT CURRENT_DATE,
    batch_size INT NOT NULL DEFAULT 200,
    expected_output INT NOT NULL DEFAULT 200,
    actual_good_output INT NOT NULL CHECK (actual_good_output >= 0),
    damaged_pouches INT DEFAULT 0,
    cartons_used INT DEFAULT 0,
    yield_variance_pct NUMERIC(8, 2) NOT NULL, -- ((actual_good - expected)/expected)*100
    is_yield_flagged BOOLEAN DEFAULT FALSE,
    labour_cost NUMERIC(14, 2) DEFAULT 0.00,
    power_gas_cost NUMERIC(14, 2) DEFAULT 0.00,
    raw_material_cost NUMERIC(14, 2) DEFAULT 0.00,
    packaging_cost NUMERIC(14, 2) DEFAULT 0.00,
    total_production_cost NUMERIC(14, 2) DEFAULT 0.00,
    cost_per_packet NUMERIC(14, 4) DEFAULT 0.0000,
    supervisor_id UUID REFERENCES profiles(id),
    status TEXT NOT NULL DEFAULT 'POSTED' CHECK (status IN ('POSTED', 'CANCELLED')),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS production_material_issues (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    production_run_id UUID NOT NULL REFERENCES production_runs(id) ON DELETE CASCADE,
    item_type TEXT NOT NULL CHECK (item_type IN ('RAW_MATERIAL', 'PACKAGING')),
    raw_material_id UUID REFERENCES raw_materials(id),
    packaging_material_id UUID REFERENCES packaging_materials(id),
    planned_qty NUMERIC(14, 4) NOT NULL,
    actual_qty NUMERIC(14, 4) NOT NULL,
    unit TEXT NOT NULL,
    unit_cost NUMERIC(14, 4) NOT NULL,
    total_cost NUMERIC(14, 2) NOT NULL,
    variance_qty NUMERIC(14, 4) NOT NULL,
    variance_pct NUMERIC(8, 2) NOT NULL,
    is_flagged BOOLEAN DEFAULT FALSE
);

-- 11. SALES ORDERS
CREATE TABLE IF NOT EXISTS sales_orders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_number TEXT UNIQUE NOT NULL,
    customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
    salesman_id UUID NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
    order_date DATE NOT NULL DEFAULT CURRENT_DATE,
    status TEXT NOT NULL DEFAULT 'Submitted' CHECK (status IN ('Submitted', 'Under Review', 'Approved', 'Rejected', 'Invoiced', 'Dispatched', 'Cancelled')),
    taxable_amount NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    cgst_amount NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    sgst_amount NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    igst_amount NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    total_amount NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sales_order_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID NOT NULL REFERENCES sales_orders(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
    quantity INT NOT NULL CHECK (quantity > 0),
    unit_price NUMERIC(14, 2) NOT NULL CHECK (unit_price >= 0),
    gst_rate NUMERIC(5, 2) NOT NULL DEFAULT 5.00,
    taxable_amount NUMERIC(14, 2) NOT NULL,
    cgst_amount NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    sgst_amount NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    igst_amount NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    total_amount NUMERIC(14, 2) NOT NULL,
    fulfilled_qty INT DEFAULT 0
);

-- 12. INVOICES (GST COMPLIANT)
CREATE TABLE IF NOT EXISTS invoices (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    invoice_number TEXT UNIQUE NOT NULL,
    order_id UUID REFERENCES sales_orders(id) ON DELETE RESTRICT,
    customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
    financial_year TEXT NOT NULL DEFAULT '2026-27',
    invoice_date DATE NOT NULL DEFAULT CURRENT_DATE,
    place_of_supply TEXT NOT NULL,
    is_interstate BOOLEAN NOT NULL DEFAULT FALSE,
    taxable_amount NUMERIC(14, 2) NOT NULL,
    cgst_amount NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    sgst_amount NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    igst_amount NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    grand_total NUMERIC(14, 2) NOT NULL,
    paid_amount NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    balance_amount NUMERIC(14, 2) NOT NULL,
    status TEXT NOT NULL DEFAULT 'Posted' CHECK (status IN ('Posted', 'Paid', 'Partially Paid', 'Cancelled')),
    created_by UUID REFERENCES profiles(id),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS invoice_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    invoice_id UUID NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
    hsn_code TEXT NOT NULL DEFAULT '1905',
    quantity INT NOT NULL CHECK (quantity > 0),
    unit_price NUMERIC(14, 2) NOT NULL,
    taxable_amount NUMERIC(14, 2) NOT NULL,
    gst_rate NUMERIC(5, 2) NOT NULL DEFAULT 5.00,
    cgst_rate NUMERIC(5, 2) DEFAULT 0.00,
    cgst_amount NUMERIC(14, 2) DEFAULT 0.00,
    sgst_rate NUMERIC(5, 2) DEFAULT 0.00,
    sgst_amount NUMERIC(14, 2) DEFAULT 0.00,
    igst_rate NUMERIC(5, 2) DEFAULT 0.00,
    igst_amount NUMERIC(14, 2) DEFAULT 0.00,
    total_amount NUMERIC(14, 2) NOT NULL
);

-- 13. DISPATCHES
CREATE TABLE IF NOT EXISTS dispatches (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    dispatch_number TEXT UNIQUE NOT NULL,
    invoice_id UUID NOT NULL REFERENCES invoices(id) ON DELETE RESTRICT,
    order_id UUID NOT NULL REFERENCES sales_orders(id) ON DELETE RESTRICT,
    dispatch_date DATE NOT NULL DEFAULT CURRENT_DATE,
    vehicle_number TEXT,
    driver_name TEXT,
    status TEXT NOT NULL DEFAULT 'DISPATCHED' CHECK (status IN ('DISPATCHED', 'DELIVERED', 'RETURNED')),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 13B. CREDIT NOTES (GST Section 34 / Audit requirement: posted invoices cancelled with Credit Note)
CREATE TABLE IF NOT EXISTS credit_notes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    credit_note_number TEXT UNIQUE NOT NULL,
    invoice_id UUID NOT NULL REFERENCES invoices(id) ON DELETE RESTRICT,
    invoice_number TEXT NOT NULL,
    customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
    customer_name TEXT NOT NULL,
    credit_note_date DATE NOT NULL DEFAULT CURRENT_DATE,
    taxable_amount NUMERIC(14, 2) NOT NULL,
    cgst_amount NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    sgst_amount NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    igst_amount NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    grand_total NUMERIC(14, 2) NOT NULL,
    reason TEXT NOT NULL,
    stock_restored BOOLEAN NOT NULL DEFAULT true,
    created_by UUID REFERENCES profiles(id),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 14. IMMUTABLE STOCK LEDGER
CREATE TABLE IF NOT EXISTS stock_ledger (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    transaction_id TEXT NOT NULL,
    transaction_type TEXT NOT NULL CHECK (transaction_type IN (
        'OPENING_STOCK', 
        'PURCHASE_RECEIPT', 
        'PRODUCTION_ISSUE', 
        'PRODUCTION_RECEIPT', 
        'SALES_DISPATCH', 
        'DAMAGE_WRITE_OFF', 
        'ADJUSTMENT'
    )),
    item_type TEXT NOT NULL CHECK (item_type IN ('RAW_MATERIAL', 'PACKAGING', 'FINISHED_GOODS')),
    item_id UUID NOT NULL,
    item_name TEXT NOT NULL,
    quantity_in NUMERIC(14, 4) DEFAULT 0.0000 CHECK (quantity_in >= 0),
    quantity_out NUMERIC(14, 4) DEFAULT 0.0000 CHECK (quantity_out >= 0),
    unit TEXT NOT NULL,
    unit_rate NUMERIC(14, 4) DEFAULT 0.0000,
    total_value NUMERIC(14, 2) DEFAULT 0.00,
    resulting_balance NUMERIC(14, 4) NOT NULL,
    reference_document TEXT NOT NULL,
    created_by UUID REFERENCES profiles(id),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 15. PAYMENTS & ALLOCATIONS
CREATE TABLE IF NOT EXISTS payments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    payment_number TEXT UNIQUE NOT NULL,
    customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
    payment_date DATE NOT NULL DEFAULT CURRENT_DATE,
    amount NUMERIC(14, 2) NOT NULL CHECK (amount > 0),
    payment_mode TEXT NOT NULL CHECK (payment_mode IN ('NEFT', 'UPI', 'Cheque', 'Cash', 'RTGS')),
    reference_number TEXT,
    notes TEXT,
    created_by UUID REFERENCES profiles(id),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS payment_allocations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    payment_id UUID NOT NULL REFERENCES payments(id) ON DELETE CASCADE,
    invoice_id UUID NOT NULL REFERENCES invoices(id) ON DELETE RESTRICT,
    allocated_amount NUMERIC(14, 2) NOT NULL CHECK (allocated_amount > 0),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 16. AUDIT LOGS
CREATE TABLE IF NOT EXISTS audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    entity_name TEXT NOT NULL,
    entity_id UUID NOT NULL,
    action TEXT NOT NULL CHECK (action IN ('CREATE', 'UPDATE', 'DELETE', 'APPROVE', 'DISPATCH', 'POST_LEDGER')),
    old_values JSONB,
    new_values JSONB,
    performed_by UUID REFERENCES profiles(id),
    timestamp TIMESTAMPTZ DEFAULT NOW()
);

-- INDEXES FOR AUDIT SPEED & QUERY PERFORMANCE
CREATE INDEX IF NOT EXISTS idx_stock_ledger_item ON stock_ledger (item_type, item_id, created_at);
CREATE INDEX IF NOT EXISTS idx_stock_ledger_tx ON stock_ledger (transaction_id);
CREATE INDEX IF NOT EXISTS idx_invoices_customer ON invoices (customer_id, invoice_date);
CREATE INDEX IF NOT EXISTS idx_credit_notes_invoice ON credit_notes (invoice_id, credit_note_date);
CREATE INDEX IF NOT EXISTS idx_dispatches_order ON dispatches (order_id, dispatch_date);
CREATE INDEX IF NOT EXISTS idx_sales_orders_status ON sales_orders (status, order_date);
CREATE INDEX IF NOT EXISTS idx_production_runs_date ON production_runs (production_date);
CREATE INDEX IF NOT EXISTS idx_payment_allocations_inv ON payment_allocations (invoice_id);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES & AUTHORIZATION CONTROLS
-- ============================================================================

-- Enable RLS across all 22 system tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE raw_materials ENABLE ROW LEVEL SECURITY;
ALTER TABLE packaging_materials ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE bom_headers ENABLE ROW LEVEL SECURITY;
ALTER TABLE bom_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchase_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE production_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE production_material_issues ENABLE ROW LEVEL SECURITY;
ALTER TABLE sales_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE sales_order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoice_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE dispatches ENABLE ROW LEVEL SECURITY;
ALTER TABLE credit_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_allocations ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- Security Helper Functions (Never trust client-supplied roles)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION current_user_role() RETURNS TEXT AS $$
    SELECT role FROM profiles WHERE id = auth.uid();
$$ LANGUAGE sql STABLE SECURITY DEFINER;

CREATE OR REPLACE FUNCTION is_admin_or_owner() RETURNS BOOLEAN AS $$
    SELECT COALESCE((SELECT role IN ('ADMIN', 'OWNER') FROM profiles WHERE id = auth.uid()), false);
$$ LANGUAGE sql STABLE SECURITY DEFINER;

CREATE OR REPLACE FUNCTION is_production_staff() RETURNS BOOLEAN AS $$
    SELECT COALESCE((SELECT role IN ('ADMIN', 'OWNER', 'PRODUCTION') FROM profiles WHERE id = auth.uid()), false);
$$ LANGUAGE sql STABLE SECURITY DEFINER;

CREATE OR REPLACE FUNCTION is_auditor() RETURNS BOOLEAN AS $$
    SELECT COALESCE((SELECT role = 'AUDITOR' FROM profiles WHERE id = auth.uid()), false);
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- Trigger: Prevent users from escalating or modifying their own database roles
CREATE OR REPLACE FUNCTION check_profile_role_update() RETURNS TRIGGER AS $$
BEGIN
    IF NEW.role IS DISTINCT FROM OLD.role THEN
        IF NOT is_admin_or_owner() THEN
            RAISE EXCEPTION 'Security Policy Violation: Only an Admin or Owner may alter user roles.';
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_prevent_role_tampering ON profiles;
CREATE TRIGGER trg_prevent_role_tampering
BEFORE UPDATE ON profiles
FOR EACH ROW EXECUTE FUNCTION check_profile_role_update();

-- ----------------------------------------------------------------------------
-- 1. Profiles Table Policies
-- ----------------------------------------------------------------------------
CREATE POLICY "profiles_read_all_authenticated" ON profiles
    FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "profiles_update_self_or_admin" ON profiles
    FOR UPDATE USING (auth.uid() = id OR is_admin_or_owner())
    WITH CHECK (auth.uid() = id OR is_admin_or_owner());

CREATE POLICY "profiles_insert_admin_only" ON profiles
    FOR INSERT WITH CHECK (is_admin_or_owner() OR auth.uid() = id);

-- ----------------------------------------------------------------------------
-- 2. Customers Table Policies (Salesman assigned-customer isolation)
-- ----------------------------------------------------------------------------
CREATE POLICY "customers_read_policy" ON customers
    FOR SELECT USING (
        is_admin_or_owner() OR 
        is_auditor() OR 
        is_production_staff() OR 
        (current_user_role() = 'SALESMAN' AND assigned_salesman_id = auth.uid())
    );

CREATE POLICY "customers_insert_admin" ON customers
    FOR INSERT WITH CHECK (is_admin_or_owner());

CREATE POLICY "customers_update_policy" ON customers
    FOR UPDATE USING (
        is_admin_or_owner() OR 
        (current_user_role() = 'SALESMAN' AND assigned_salesman_id = auth.uid())
    );

CREATE POLICY "customers_delete_admin" ON customers
    FOR DELETE USING (is_admin_or_owner());

-- ----------------------------------------------------------------------------
-- 3. Sales Orders & Items Policies (Salesman ownership enforcement)
-- ----------------------------------------------------------------------------
CREATE POLICY "sales_orders_read_policy" ON sales_orders
    FOR SELECT USING (
        is_admin_or_owner() OR 
        is_auditor() OR 
        is_production_staff() OR 
        (current_user_role() = 'SALESMAN' AND salesman_id = auth.uid())
    );

CREATE POLICY "sales_orders_insert_policy" ON sales_orders
    FOR INSERT WITH CHECK (
        is_admin_or_owner() OR 
        (
            current_user_role() = 'SALESMAN' AND 
            salesman_id = auth.uid() AND 
            EXISTS (SELECT 1 FROM customers c WHERE c.id = customer_id AND c.assigned_salesman_id = auth.uid())
        )
    );

CREATE POLICY "sales_orders_update_policy" ON sales_orders
    FOR UPDATE USING (
        is_admin_or_owner() OR 
        (current_user_role() = 'SALESMAN' AND salesman_id = auth.uid() AND status = 'Submitted')
    );

CREATE POLICY "sales_order_items_read_policy" ON sales_order_items
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM sales_orders so 
            WHERE so.id = order_id AND (
                is_admin_or_owner() OR 
                is_auditor() OR 
                is_production_staff() OR 
                (current_user_role() = 'SALESMAN' AND so.salesman_id = auth.uid())
            )
        )
    );

CREATE POLICY "sales_order_items_insert_policy" ON sales_order_items
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM sales_orders so 
            WHERE so.id = order_id AND (
                is_admin_or_owner() OR 
                (current_user_role() = 'SALESMAN' AND so.salesman_id = auth.uid())
            )
        )
    );

-- ----------------------------------------------------------------------------
-- 4. Invoices & Invoice Items Policies (Auditor read-only, Non-deletion)
-- ----------------------------------------------------------------------------
CREATE POLICY "invoices_read_policy" ON invoices
    FOR SELECT USING (
        is_admin_or_owner() OR 
        is_auditor() OR 
        (current_user_role() = 'SALESMAN' AND EXISTS (SELECT 1 FROM customers c WHERE c.id = customer_id AND c.assigned_salesman_id = auth.uid()))
    );

CREATE POLICY "invoices_insert_admin" ON invoices
    FOR INSERT WITH CHECK (is_admin_or_owner());

CREATE POLICY "invoices_update_admin" ON invoices
    FOR UPDATE USING (is_admin_or_owner());

-- Invoices cannot be deleted under GST Section 35(5) and audit compliance
CREATE POLICY "invoices_delete_prohibited" ON invoices
    FOR DELETE USING (false);

CREATE POLICY "invoice_items_read_policy" ON invoice_items
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM invoices inv 
            WHERE inv.id = invoice_id AND (
                is_admin_or_owner() OR 
                is_auditor() OR 
                (current_user_role() = 'SALESMAN' AND EXISTS (SELECT 1 FROM customers c WHERE c.id = inv.customer_id AND c.assigned_salesman_id = auth.uid()))
            )
        )
    );

CREATE POLICY "invoice_items_insert_admin" ON invoice_items
    FOR INSERT WITH CHECK (is_admin_or_owner());

CREATE POLICY "invoice_items_delete_prohibited" ON invoice_items
    FOR DELETE USING (false);

-- ----------------------------------------------------------------------------
-- 5. Dispatches & Credit Notes Policies
-- ----------------------------------------------------------------------------
CREATE POLICY "dispatches_read_policy" ON dispatches
    FOR SELECT USING (
        is_admin_or_owner() OR 
        is_auditor() OR 
        is_production_staff() OR 
        (current_user_role() = 'SALESMAN' AND EXISTS (SELECT 1 FROM sales_orders so WHERE so.id = order_id AND so.salesman_id = auth.uid()))
    );

CREATE POLICY "dispatches_write_staff" ON dispatches
    FOR ALL USING (is_admin_or_owner() OR is_production_staff());

CREATE POLICY "credit_notes_read_policy" ON credit_notes
    FOR SELECT USING (
        is_admin_or_owner() OR 
        is_auditor() OR 
        (current_user_role() = 'SALESMAN' AND EXISTS (SELECT 1 FROM customers c WHERE c.id = customer_id AND c.assigned_salesman_id = auth.uid()))
    );

CREATE POLICY "credit_notes_insert_admin" ON credit_notes
    FOR INSERT WITH CHECK (is_admin_or_owner());

CREATE POLICY "credit_notes_immutable" ON credit_notes
    FOR UPDATE USING (false);

CREATE POLICY "credit_notes_delete_prohibited" ON credit_notes
    FOR DELETE USING (false);

-- ----------------------------------------------------------------------------
-- 6. Stock Ledger: Immutable Double-Entry Ledger
-- Direct client insertions/mutations are strictly forbidden.
-- Only SECURITY DEFINER functions can write to stock_ledger.
-- ----------------------------------------------------------------------------
CREATE POLICY "stock_ledger_read_authorized" ON stock_ledger
    FOR SELECT USING (
        is_admin_or_owner() OR is_auditor() OR is_production_staff()
    );

CREATE POLICY "stock_ledger_client_insert_forbidden" ON stock_ledger
    FOR INSERT WITH CHECK (false);

CREATE POLICY "stock_ledger_immutable_update" ON stock_ledger
    FOR UPDATE USING (false);

CREATE POLICY "stock_ledger_immutable_delete" ON stock_ledger
    FOR DELETE USING (false);

-- ----------------------------------------------------------------------------
-- 7. Purchases & Purchase Items Policies
-- ----------------------------------------------------------------------------
CREATE POLICY "purchases_read_policy" ON purchases
    FOR SELECT USING (is_admin_or_owner() OR is_auditor() OR is_production_staff());

CREATE POLICY "purchases_write_policy" ON purchases
    FOR ALL USING (is_admin_or_owner() OR is_production_staff());

CREATE POLICY "purchase_items_read_policy" ON purchase_items
    FOR SELECT USING (is_admin_or_owner() OR is_auditor() OR is_production_staff());

CREATE POLICY "purchase_items_write_policy" ON purchase_items
    FOR ALL USING (is_admin_or_owner() OR is_production_staff());

-- ----------------------------------------------------------------------------
-- 8. Production Runs & Material Issues Policies
-- ----------------------------------------------------------------------------
CREATE POLICY "production_runs_read_policy" ON production_runs
    FOR SELECT USING (is_admin_or_owner() OR is_auditor() OR is_production_staff());

CREATE POLICY "production_runs_write_policy" ON production_runs
    FOR ALL USING (is_admin_or_owner() OR is_production_staff());

CREATE POLICY "production_material_issues_read_policy" ON production_material_issues
    FOR SELECT USING (is_admin_or_owner() OR is_auditor() OR is_production_staff());

CREATE POLICY "production_material_issues_write_policy" ON production_material_issues
    FOR ALL USING (is_admin_or_owner() OR is_production_staff());

-- ----------------------------------------------------------------------------
-- 9. Payments & Payment Allocations Policies
-- ----------------------------------------------------------------------------
CREATE POLICY "payments_read_policy" ON payments
    FOR SELECT USING (
        is_admin_or_owner() OR 
        is_auditor() OR 
        (current_user_role() = 'SALESMAN' AND EXISTS (SELECT 1 FROM customers c WHERE c.id = customer_id AND c.assigned_salesman_id = auth.uid()))
    );

CREATE POLICY "payments_write_admin" ON payments
    FOR ALL USING (is_admin_or_owner());

CREATE POLICY "payment_allocations_read_policy" ON payment_allocations
    FOR SELECT USING (
        is_admin_or_owner() OR 
        is_auditor() OR 
        (current_user_role() = 'SALESMAN' AND EXISTS (SELECT 1 FROM invoices inv JOIN customers c ON c.id = inv.customer_id WHERE inv.id = invoice_id AND c.assigned_salesman_id = auth.uid()))
    );

CREATE POLICY "payment_allocations_write_admin" ON payment_allocations
    FOR ALL USING (is_admin_or_owner());

-- ----------------------------------------------------------------------------
-- 10. Master Data Catalogs (Products, BOM, Raw & Packaging Materials, Suppliers)
-- ----------------------------------------------------------------------------
CREATE POLICY "suppliers_read" ON suppliers FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "suppliers_write" ON suppliers FOR ALL USING (is_admin_or_owner());

CREATE POLICY "raw_materials_read" ON raw_materials FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "raw_materials_write" ON raw_materials FOR ALL USING (is_admin_or_owner() OR is_production_staff());

CREATE POLICY "packaging_materials_read" ON packaging_materials FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "packaging_materials_write" ON packaging_materials FOR ALL USING (is_admin_or_owner() OR is_production_staff());

CREATE POLICY "products_read" ON products FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "products_write" ON products FOR ALL USING (is_admin_or_owner() OR is_production_staff());

CREATE POLICY "bom_headers_read" ON bom_headers FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "bom_headers_write" ON bom_headers FOR ALL USING (is_admin_or_owner() OR is_production_staff());

CREATE POLICY "bom_items_read" ON bom_items FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "bom_items_write" ON bom_items FOR ALL USING (is_admin_or_owner() OR is_production_staff());

-- ----------------------------------------------------------------------------
-- 11. Audit Logs (Append-only trail)
-- ----------------------------------------------------------------------------
CREATE POLICY "audit_logs_read" ON audit_logs
    FOR SELECT USING (is_admin_or_owner() OR is_auditor());

CREATE POLICY "audit_logs_insert" ON audit_logs
    FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "audit_logs_no_update" ON audit_logs FOR UPDATE USING (false);
CREATE POLICY "audit_logs_no_delete" ON audit_logs FOR DELETE USING (false);
