-- ============================================================================
-- FACTORYFLOW MIGRATION 003: SCHEMA ALIGNMENT, SECURITY HARDENING & SEED HELPERS
-- ============================================================================

-- 1. Extend columns for full frontend parity & batch/expiry traceability
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS password_hash TEXT;
ALTER TABLE products ADD COLUMN IF NOT EXISTS standard_cost NUMERIC(14, 4);
ALTER TABLE products ADD COLUMN IF NOT EXISTS shelf_life_days INT NOT NULL DEFAULT 90;

ALTER TABLE production_runs ADD COLUMN IF NOT EXISTS batch_number TEXT;
ALTER TABLE production_runs ADD COLUMN IF NOT EXISTS expiry_date DATE;

ALTER TABLE sales_orders ADD COLUMN IF NOT EXISTS rejection_reason TEXT;

ALTER TABLE invoices ADD COLUMN IF NOT EXISTS credit_note_id UUID;
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS credit_note_number TEXT;
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS cancellation_reason TEXT;

ALTER TABLE invoice_items ADD COLUMN IF NOT EXISTS batch_number TEXT;
ALTER TABLE invoice_items ADD COLUMN IF NOT EXISTS expiry_date DATE;

ALTER TABLE dispatches ADD COLUMN IF NOT EXISTS transporter_name TEXT;
ALTER TABLE dispatches ADD COLUMN IF NOT EXISTS batch_number TEXT;

ALTER TABLE stock_ledger ADD COLUMN IF NOT EXISTS batch_number TEXT;

-- Expand audit_logs actions to match UI audit actions
DO $$
DECLARE
    v_constraint TEXT;
BEGIN
    SELECT conname INTO v_constraint
    FROM pg_constraint
    WHERE conrelid = 'audit_logs'::regclass AND contype = 'c'
      AND pg_get_constraintdef(oid) LIKE '%POST_LEDGER%';
    IF v_constraint IS NOT NULL THEN
        EXECUTE format('ALTER TABLE audit_logs DROP CONSTRAINT %I', v_constraint);
    END IF;
    ALTER TABLE audit_logs ADD CONSTRAINT audit_logs_action_check
        CHECK (action IN ('CREATE', 'UPDATE', 'DELETE', 'APPROVE', 'REJECT', 'INVOICE', 'DISPATCH', 'POST_LEDGER', 'PAYMENT', 'CREDIT_NOTE'));
END $$;

-- Expand stock_ledger transaction_type to include SALES_RETURN & CREDIT_NOTE_REVERSAL
DO $$
DECLARE
    v_constraint TEXT;
BEGIN
    SELECT conname INTO v_constraint
    FROM pg_constraint
    WHERE conrelid = 'stock_ledger'::regclass AND contype = 'c'
      AND pg_get_constraintdef(oid) LIKE '%PURCHASE_RECEIPT%';
    IF v_constraint IS NOT NULL THEN
        EXECUTE format('ALTER TABLE stock_ledger DROP CONSTRAINT %I', v_constraint);
    END IF;
    ALTER TABLE stock_ledger ADD CONSTRAINT stock_ledger_transaction_type_check
        CHECK (transaction_type IN (
            'OPENING_STOCK',
            'PURCHASE_RECEIPT',
            'PRODUCTION_ISSUE',
            'PRODUCTION_RECEIPT',
            'SALES_DISPATCH',
            'DAMAGE_WRITE_OFF',
            'ADJUSTMENT',
            'SALES_RETURN',
            'CREDIT_NOTE_REVERSAL'
        ));
END $$;

-- Persist benchmark run logs in PostgreSQL
CREATE TABLE IF NOT EXISTS benchmark_logs (
    id SERIAL PRIMARY KEY,
    step_order INT NOT NULL,
    message TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE benchmark_logs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "benchmark_logs_read_all" ON benchmark_logs;
CREATE POLICY "benchmark_logs_read_all" ON benchmark_logs FOR SELECT USING (auth.uid() IS NOT NULL);

-- 2. Missing Foreign Key & Query Indexes (Postgres Best Practices)
CREATE INDEX IF NOT EXISTS idx_customers_salesman ON customers (assigned_salesman_id);
CREATE INDEX IF NOT EXISTS idx_bom_headers_product ON bom_headers (product_id);
CREATE INDEX IF NOT EXISTS idx_bom_items_header ON bom_items (bom_header_id);
CREATE INDEX IF NOT EXISTS idx_purchases_supplier ON purchases (supplier_id);
CREATE INDEX IF NOT EXISTS idx_purchase_items_purchase ON purchase_items (purchase_id);
CREATE INDEX IF NOT EXISTS idx_production_runs_product ON production_runs (product_id);
CREATE INDEX IF NOT EXISTS idx_prod_issues_run ON production_material_issues (production_run_id);
CREATE INDEX IF NOT EXISTS idx_sales_orders_customer ON sales_orders (customer_id);
CREATE INDEX IF NOT EXISTS idx_sales_orders_salesman ON sales_orders (salesman_id);
CREATE INDEX IF NOT EXISTS idx_soi_order ON sales_order_items (order_id);
CREATE INDEX IF NOT EXISTS idx_soi_product ON sales_order_items (product_id);
CREATE INDEX IF NOT EXISTS idx_invoices_order ON invoices (order_id);
CREATE INDEX IF NOT EXISTS idx_invoice_items_inv ON invoice_items (invoice_id);
CREATE INDEX IF NOT EXISTS idx_payments_customer ON payments (customer_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_ts ON audit_logs (timestamp DESC);

-- 3. Harden RLS Policies
DROP POLICY IF EXISTS "profiles_insert_admin_only" ON profiles;
CREATE POLICY "profiles_insert_admin_only" ON profiles
    FOR INSERT WITH CHECK (is_admin_or_owner());

-- 4. New Stored Procedure: Manual Stock Addition (ACID + Double-Entry Ledger)
CREATE OR REPLACE FUNCTION add_stock_manual_atomic(
    p_tx_id TEXT,
    p_item_type TEXT,
    p_item_id UUID,
    p_quantity NUMERIC,
    p_unit_rate NUMERIC,
    p_reason TEXT,
    p_created_by UUID
) RETURNS JSONB AS $$
DECLARE
    v_name TEXT;
    v_unit TEXT;
    v_curr_stock NUMERIC;
    v_curr_rate NUMERIC;
    v_new_stock NUMERIC;
    v_new_rate NUMERIC;
    v_eff_rate NUMERIC;
    v_ref_doc TEXT;
BEGIN
    IF p_quantity <= 0 THEN
        RAISE EXCEPTION 'Quantity to add must be greater than zero';
    END IF;
    IF p_unit_rate IS NOT NULL AND p_unit_rate < 0 THEN
        RAISE EXCEPTION 'Unit rate cannot be negative';
    END IF;

    v_ref_doc := CASE
        WHEN p_reason IS NOT NULL AND LENGTH(TRIM(p_reason)) > 0
            THEN 'Manual Stock Addition: ' || TRIM(p_reason)
        ELSE 'Manual Stock Addition'
    END;

    IF p_item_type = 'RAW_MATERIAL' THEN
        SELECT name, unit, current_stock, weighted_avg_cost
        INTO v_name, v_unit, v_curr_stock, v_curr_rate
        FROM raw_materials WHERE id = p_item_id FOR UPDATE;
        IF NOT FOUND THEN RAISE EXCEPTION 'Raw material not found'; END IF;

        v_eff_rate := COALESCE(p_unit_rate, v_curr_rate);
        v_new_stock := ROUND(v_curr_stock + p_quantity, 4);
        IF v_new_stock > 0 THEN
            v_new_rate := ROUND(((v_curr_stock * v_curr_rate) + (p_quantity * v_eff_rate)) / v_new_stock, 4);
        ELSE
            v_new_rate := v_eff_rate;
        END IF;

        UPDATE raw_materials
        SET current_stock = v_new_stock, weighted_avg_cost = v_new_rate, updated_at = NOW()
        WHERE id = p_item_id;

    ELSIF p_item_type = 'PACKAGING' THEN
        SELECT name, unit, current_stock, standard_cost
        INTO v_name, v_unit, v_curr_stock, v_curr_rate
        FROM packaging_materials WHERE id = p_item_id FOR UPDATE;
        IF NOT FOUND THEN RAISE EXCEPTION 'Packaging material not found'; END IF;

        v_eff_rate := COALESCE(p_unit_rate, v_curr_rate);
        v_new_stock := ROUND(v_curr_stock + p_quantity, 4);
        v_new_rate := v_eff_rate;

        UPDATE packaging_materials
        SET current_stock = v_new_stock, standard_cost = v_eff_rate, updated_at = NOW()
        WHERE id = p_item_id;

    ELSIF p_item_type = 'FINISHED_GOODS' THEN
        SELECT name, unit, current_stock, COALESCE(standard_cost, selling_price)
        INTO v_name, v_unit, v_curr_stock, v_curr_rate
        FROM products WHERE id = p_item_id FOR UPDATE;
        IF NOT FOUND THEN RAISE EXCEPTION 'Finished product not found'; END IF;

        v_eff_rate := COALESCE(p_unit_rate, v_curr_rate);
        v_new_stock := ROUND(v_curr_stock + p_quantity, 4);
        v_new_rate := v_eff_rate;

        UPDATE products
        SET current_stock = v_new_stock, updated_at = NOW()
        WHERE id = p_item_id;
    ELSE
        RAISE EXCEPTION 'Invalid item type: %', p_item_type;
    END IF;

    INSERT INTO stock_ledger (
        transaction_id, transaction_type, item_type, item_id, item_name,
        quantity_in, quantity_out, unit, unit_rate, total_value,
        resulting_balance, reference_document, created_by
    ) VALUES (
        p_tx_id, 'ADJUSTMENT', p_item_type, p_item_id, v_name,
        p_quantity, 0, v_unit, v_eff_rate, ROUND(p_quantity * v_eff_rate, 2),
        v_new_stock, v_ref_doc, p_created_by
    );

    RETURN jsonb_build_object(
        'success', true,
        'item_name', v_name,
        'unit', v_unit,
        'new_stock', v_new_stock,
        'new_rate', v_new_rate
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- 5. Fix post_production_run_atomic (avoid double-deducting packaging in BOM + record batch/expiry)
DROP FUNCTION IF EXISTS post_production_run_atomic(TEXT, UUID, INT, INT, INT, INT, JSONB, NUMERIC, NUMERIC, UUID);
CREATE OR REPLACE FUNCTION post_production_run_atomic(
    p_run_number TEXT,
    p_bom_header_id UUID,
    p_batch_size INT,
    p_actual_good_output INT,
    p_damaged_pouches INT,
    p_cartons_used INT,
    p_material_issues JSONB,
    p_labour_cost NUMERIC,
    p_power_gas_cost NUMERIC,
    p_supervisor_id UUID,
    p_batch_number TEXT DEFAULT NULL
) RETURNS JSONB AS $$
DECLARE
    v_bom bom_headers%ROWTYPE;
    v_product products%ROWTYPE;
    v_run_id UUID;
    v_batch_no TEXT;
    v_expiry DATE;
    v_scale NUMERIC;
    v_expected_output NUMERIC;
    v_yield_var_pct NUMERIC;
    v_is_yield_flagged BOOLEAN;

    v_raw_cost NUMERIC := 0.00;
    v_pkg_cost NUMERIC := 0.00;
    v_total_cost NUMERIC := 0.00;
    v_cost_per_packet NUMERIC := 0.0000;

    v_bom_item RECORD;
    v_issue_item JSONB;
    v_actual_qty NUMERIC;
    v_planned_qty NUMERIC;
    v_unit_cost NUMERIC;
    v_line_cost NUMERIC;
    v_cons_var_qty NUMERIC;
    v_cons_var_pct NUMERIC;
    v_is_cons_flagged BOOLEAN;

    v_curr_rm_stock NUMERIC;
    v_curr_pkg_stock NUMERIC;
    v_curr_fg_stock NUMERIC;
BEGIN
    SELECT * INTO v_bom FROM bom_headers WHERE id = p_bom_header_id AND is_active = TRUE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Active Bill of Materials not found for ID %', p_bom_header_id;
    END IF;

    SELECT * INTO v_product FROM products WHERE id = v_bom.product_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Associated finished product not found for ID %', v_bom.product_id;
    END IF;

    IF p_batch_size <= 0 THEN
        p_batch_size := v_bom.batch_size_packets;
    END IF;

    v_batch_no := COALESCE(p_batch_number, 'BN-' || TO_CHAR(CURRENT_DATE, 'YYYYMM') || '-' || RIGHT(p_run_number, 3));
    v_expiry := CURRENT_DATE + COALESCE(v_product.shelf_life_days, 90);

    v_scale := p_batch_size::NUMERIC / v_bom.batch_size_packets::NUMERIC;
    v_expected_output := v_bom.expected_output_packets::NUMERIC * v_scale;
    v_yield_var_pct := ((p_actual_good_output::NUMERIC - v_expected_output) / v_expected_output) * 100.0;
    v_is_yield_flagged := (ABS(v_yield_var_pct) > v_bom.tolerance_pct);

    INSERT INTO production_runs (
        run_number, batch_number, product_id, bom_header_id, production_date, expiry_date,
        batch_size, expected_output, actual_good_output, damaged_pouches, cartons_used,
        yield_variance_pct, is_yield_flagged, labour_cost, power_gas_cost,
        supervisor_id, status
    ) VALUES (
        p_run_number, v_batch_no, v_product.id, v_bom.id, CURRENT_DATE, v_expiry,
        p_batch_size, ROUND(v_expected_output)::INT, p_actual_good_output, p_damaged_pouches, p_cartons_used,
        ROUND(v_yield_var_pct, 2), v_is_yield_flagged, p_labour_cost, p_power_gas_cost,
        p_supervisor_id, 'POSTED'
    ) RETURNING id INTO v_run_id;

    FOR v_bom_item IN
        SELECT bi.*,
               rm.name AS rm_name, rm.unit AS rm_unit,
               pm.name AS pm_name, pm.unit AS pm_unit, pm.type AS pm_type
        FROM bom_items bi
        LEFT JOIN raw_materials rm ON rm.id = bi.raw_material_id
        LEFT JOIN packaging_materials pm ON pm.id = bi.packaging_material_id
        WHERE bi.bom_header_id = v_bom.id
    LOOP
        v_planned_qty := v_bom_item.standard_qty * v_scale;
        v_actual_qty := NULL;

        FOR v_issue_item IN SELECT * FROM jsonb_array_elements(p_material_issues)
        LOOP
            IF (v_issue_item->>'material_id')::UUID = COALESCE(v_bom_item.raw_material_id, v_bom_item.packaging_material_id) THEN
                v_actual_qty := (v_issue_item->>'actual_qty')::NUMERIC;
                EXIT;
            END IF;
        END LOOP;

        IF v_actual_qty IS NULL THEN
            IF v_bom_item.item_type = 'PACKAGING' AND v_bom_item.pm_type = 'POUCH' THEN
                v_actual_qty := p_actual_good_output + p_damaged_pouches;
            ELSIF v_bom_item.item_type = 'PACKAGING' AND v_bom_item.pm_type = 'CARTON' THEN
                v_actual_qty := p_cartons_used;
            ELSE
                v_actual_qty := v_planned_qty;
            END IF;
        END IF;

        v_cons_var_qty := v_actual_qty - v_planned_qty;
        v_cons_var_pct := CASE WHEN v_planned_qty > 0 THEN (v_cons_var_qty / v_planned_qty) * 100.0 ELSE 0 END;
        v_is_cons_flagged := (ABS(v_cons_var_pct) > v_bom.tolerance_pct);

        IF v_bom_item.item_type = 'RAW_MATERIAL' THEN
            SELECT current_stock, weighted_avg_cost INTO v_curr_rm_stock, v_unit_cost
            FROM raw_materials WHERE id = v_bom_item.raw_material_id FOR UPDATE;

            IF v_curr_rm_stock < v_actual_qty THEN
                RAISE EXCEPTION 'Insufficient %! Need % %, have % %.',
                    v_bom_item.rm_name, v_actual_qty, v_bom_item.rm_unit, v_curr_rm_stock, v_bom_item.rm_unit;
            END IF;

            v_line_cost := ROUND(v_actual_qty * v_unit_cost, 2);
            v_raw_cost := v_raw_cost + v_line_cost;

            UPDATE raw_materials
            SET current_stock = ROUND(current_stock - v_actual_qty, 4), updated_at = NOW()
            WHERE id = v_bom_item.raw_material_id;

            INSERT INTO production_material_issues (
                production_run_id, item_type, raw_material_id, planned_qty, actual_qty,
                unit, unit_cost, total_cost, variance_qty, variance_pct, is_flagged
            ) VALUES (
                v_run_id, 'RAW_MATERIAL', v_bom_item.raw_material_id, v_planned_qty, v_actual_qty,
                v_bom_item.rm_unit, v_unit_cost, v_line_cost, v_cons_var_qty, ROUND(v_cons_var_pct, 2), v_is_cons_flagged
            );

            INSERT INTO stock_ledger (
                transaction_id, transaction_type, item_type, item_id, item_name,
                quantity_in, quantity_out, unit, unit_rate, total_value,
                resulting_balance, reference_document, created_by
            ) VALUES (
                p_run_number, 'PRODUCTION_ISSUE', 'RAW_MATERIAL', v_bom_item.raw_material_id, v_bom_item.rm_name,
                0, v_actual_qty, v_bom_item.rm_unit, v_unit_cost, v_line_cost,
                ROUND(v_curr_rm_stock - v_actual_qty, 4),
                'Production Run ' || p_run_number || ' (' || v_batch_no || ')', p_supervisor_id
            );

        ELSIF v_bom_item.item_type = 'PACKAGING' THEN
            SELECT current_stock, standard_cost INTO v_curr_pkg_stock, v_unit_cost
            FROM packaging_materials WHERE id = v_bom_item.packaging_material_id FOR UPDATE;

            IF v_curr_pkg_stock < v_actual_qty THEN
                RAISE EXCEPTION 'Insufficient %! Need % %, have % %.',
                    v_bom_item.pm_name, v_actual_qty, v_bom_item.pm_unit, v_curr_pkg_stock, v_bom_item.pm_unit;
            END IF;

            v_line_cost := ROUND(v_actual_qty * v_unit_cost, 2);
            v_pkg_cost := v_pkg_cost + v_line_cost;

            UPDATE packaging_materials
            SET current_stock = ROUND(current_stock - v_actual_qty, 4), updated_at = NOW()
            WHERE id = v_bom_item.packaging_material_id;

            INSERT INTO production_material_issues (
                production_run_id, item_type, packaging_material_id, planned_qty, actual_qty,
                unit, unit_cost, total_cost, variance_qty, variance_pct, is_flagged
            ) VALUES (
                v_run_id, 'PACKAGING', v_bom_item.packaging_material_id, v_planned_qty, v_actual_qty,
                v_bom_item.pm_unit, v_unit_cost, v_line_cost, v_cons_var_qty, ROUND(v_cons_var_pct, 2), v_is_cons_flagged
            );

            INSERT INTO stock_ledger (
                transaction_id, transaction_type, item_type, item_id, item_name,
                quantity_in, quantity_out, unit, unit_rate, total_value,
                resulting_balance, reference_document, created_by
            ) VALUES (
                p_run_number, 'PRODUCTION_ISSUE', 'PACKAGING', v_bom_item.packaging_material_id, v_bom_item.pm_name,
                0, v_actual_qty, v_bom_item.pm_unit, v_unit_cost, v_line_cost,
                ROUND(v_curr_pkg_stock - v_actual_qty, 4),
                CASE WHEN v_bom_item.pm_type = 'POUCH' THEN 'Production Run ' || p_run_number || ' (' || p_damaged_pouches || ' damaged)' ELSE 'Production Run ' || p_run_number END,
                p_supervisor_id
            );
        END IF;
    END LOOP;

    v_total_cost := ROUND(v_raw_cost + v_pkg_cost + p_labour_cost + p_power_gas_cost, 2);
    IF p_actual_good_output > 0 THEN
        v_cost_per_packet := ROUND(v_total_cost / p_actual_good_output::NUMERIC, 4);
    END IF;

    UPDATE production_runs SET
        raw_material_cost = v_raw_cost,
        packaging_cost = v_pkg_cost,
        total_production_cost = v_total_cost,
        cost_per_packet = v_cost_per_packet
    WHERE id = v_run_id;

    v_curr_fg_stock := ROUND(v_product.current_stock + p_actual_good_output, 4);
    UPDATE products SET current_stock = v_curr_fg_stock, updated_at = NOW() WHERE id = v_product.id;

    INSERT INTO stock_ledger (
        transaction_id, transaction_type, item_type, item_id, item_name, batch_number,
        quantity_in, quantity_out, unit, unit_rate, total_value,
        resulting_balance, reference_document, created_by
    ) VALUES (
        p_run_number, 'PRODUCTION_RECEIPT', 'FINISHED_GOODS', v_product.id, v_product.name, v_batch_no,
        p_actual_good_output, 0, v_product.unit, v_cost_per_packet, ROUND(p_actual_good_output * v_cost_per_packet, 2),
        v_curr_fg_stock, 'Production Output ' || p_run_number || ' (' || v_batch_no || ')', p_supervisor_id
    );

    RETURN jsonb_build_object(
        'success', true,
        'run_id', v_run_id,
        'run_number', p_run_number,
        'batch_number', v_batch_no,
        'expiry_date', v_expiry,
        'expected_output', ROUND(v_expected_output)::INT,
        'actual_good_output', p_actual_good_output,
        'yield_variance_pct', ROUND(v_yield_var_pct, 2),
        'is_yield_flagged', v_is_yield_flagged,
        'raw_material_cost', v_raw_cost,
        'packaging_cost', v_pkg_cost,
        'total_production_cost', v_total_cost,
        'cost_per_packet', v_cost_per_packet,
        'new_finished_stock', v_curr_fg_stock
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- 6. Fix verify_sales_order_atomic (also store rejection_reason)
CREATE OR REPLACE FUNCTION verify_sales_order_atomic(
    p_order_id UUID,
    p_action TEXT,
    p_reason TEXT,
    p_admin_id UUID
) RETURNS JSONB AS $$
DECLARE
    v_order sales_orders%ROWTYPE;
BEGIN
    IF (SELECT role FROM profiles WHERE id = p_admin_id) NOT IN ('ADMIN', 'OWNER') THEN
        RAISE EXCEPTION 'Unauthorized: Only an Admin or Owner can verify orders';
    END IF;

    SELECT * INTO v_order FROM sales_orders WHERE id = p_order_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Order not found for ID %', p_order_id;
    END IF;

    IF v_order.status != 'Submitted' THEN
        RAISE EXCEPTION 'Order cannot be verified in current status %', v_order.status;
    END IF;

    IF p_action = 'APPROVE' THEN
        UPDATE sales_orders SET status = 'Approved', updated_at = NOW() WHERE id = p_order_id;
    ELSIF p_action = 'REJECT' THEN
        UPDATE sales_orders
        SET status = 'Rejected',
            rejection_reason = p_reason,
            notes = COALESCE(notes, '') || ' [Rejected: ' || p_reason || ']',
            updated_at = NOW()
        WHERE id = p_order_id;
    ELSE
        RAISE EXCEPTION 'Invalid verification action %', p_action;
    END IF;

    RETURN jsonb_build_object(
        'success', true,
        'order_id', p_order_id,
        'order_number', v_order.order_number,
        'new_status', (CASE WHEN p_action = 'APPROVE' THEN 'Approved' ELSE 'Rejected' END)
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- 7. Fix generate_tax_invoice_atomic (update sales_orders.status = 'Invoiced', dynamic GST, batch/expiry)
CREATE OR REPLACE FUNCTION generate_tax_invoice_atomic(
    p_order_id UUID,
    p_invoice_number TEXT,
    p_created_by UUID
) RETURNS JSONB AS $$
DECLARE
    v_order sales_orders%ROWTYPE;
    v_customer customers%ROWTYPE;
    v_invoice_id UUID;
    v_item RECORD;
    v_is_interstate BOOLEAN;
    v_latest_batch TEXT;
    v_latest_expiry DATE;
BEGIN
    SELECT * INTO v_order FROM sales_orders WHERE id = p_order_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Order not found for ID %', p_order_id;
    END IF;

    IF v_order.status NOT IN ('Approved', 'Dispatched') THEN
        RAISE EXCEPTION 'Order must be Approved before invoice generation (Current: %)', v_order.status;
    END IF;

    SELECT id INTO v_invoice_id FROM invoices WHERE order_id = p_order_id;
    IF FOUND THEN
        RETURN jsonb_build_object('success', true, 'invoice_id', v_invoice_id, 'message', 'Invoice already exists for this order');
    END IF;

    SELECT * INTO v_customer FROM customers WHERE id = v_order.customer_id FOR UPDATE;
    v_is_interstate := (LOWER(TRIM(v_customer.state)) != 'tamil nadu');

    INSERT INTO invoices (
        invoice_number, order_id, customer_id, financial_year, invoice_date,
        place_of_supply, is_interstate, taxable_amount, cgst_amount, sgst_amount, igst_amount,
        grand_total, paid_amount, balance_amount, status, created_by
    ) VALUES (
        p_invoice_number, v_order.id, v_customer.id, '2026-27', CURRENT_DATE,
        v_customer.state, v_is_interstate, v_order.taxable_amount, v_order.cgst_amount, v_order.sgst_amount, v_order.igst_amount,
        v_order.total_amount, 0.00, v_order.total_amount, 'Posted', p_created_by
    ) RETURNING id INTO v_invoice_id;

    FOR v_item IN
        SELECT soi.*, p.hsn_code
        FROM sales_order_items soi
        JOIN products p ON p.id = soi.product_id
        WHERE soi.order_id = v_order.id
    LOOP
        SELECT batch_number, expiry_date INTO v_latest_batch, v_latest_expiry
        FROM production_runs
        WHERE product_id = v_item.product_id AND status = 'POSTED'
        ORDER BY created_at DESC LIMIT 1;

        INSERT INTO invoice_items (
            invoice_id, product_id, hsn_code, quantity, unit_price,
            taxable_amount, gst_rate, cgst_rate, cgst_amount, sgst_rate, sgst_amount, igst_rate, igst_amount,
            total_amount, batch_number, expiry_date
        ) VALUES (
            v_invoice_id, v_item.product_id, v_item.hsn_code, v_item.quantity, v_item.unit_price,
            v_item.taxable_amount, v_item.gst_rate,
            (CASE WHEN v_is_interstate THEN 0.00 ELSE v_item.gst_rate / 2.0 END), v_item.cgst_amount,
            (CASE WHEN v_is_interstate THEN 0.00 ELSE v_item.gst_rate / 2.0 END), v_item.sgst_amount,
            (CASE WHEN v_is_interstate THEN v_item.gst_rate ELSE 0.00 END), v_item.igst_amount,
            v_item.total_amount, v_latest_batch, v_latest_expiry
        );
    END LOOP;

    UPDATE customers
    SET outstanding_balance = ROUND(outstanding_balance + v_order.total_amount, 2), updated_at = NOW()
    WHERE id = v_customer.id;

    UPDATE sales_orders
    SET status = 'Invoiced', updated_at = NOW()
    WHERE id = v_order.id AND status = 'Approved';

    RETURN jsonb_build_object(
        'success', true,
        'invoice_id', v_invoice_id,
        'invoice_number', p_invoice_number,
        'grand_total', v_order.total_amount
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- 8. Fix dispatch_order_atomic (save transporter_name, batch_number)
DROP FUNCTION IF EXISTS dispatch_order_atomic(UUID, TEXT, TEXT, TEXT, UUID);
CREATE OR REPLACE FUNCTION dispatch_order_atomic(
    p_order_id UUID,
    p_dispatch_number TEXT,
    p_vehicle_number TEXT,
    p_driver_name TEXT,
    p_created_by UUID,
    p_transporter_name TEXT DEFAULT 'Trichy Direct Fleet'
) RETURNS JSONB AS $$
DECLARE
    v_order sales_orders%ROWTYPE;
    v_invoice invoices%ROWTYPE;
    v_item RECORD;
    v_product products%ROWTYPE;
    v_dispatch_id UUID;
    v_new_stock NUMERIC;
    v_batch_no TEXT;
BEGIN
    SELECT * INTO v_order FROM sales_orders WHERE id = p_order_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Order not found for ID %', p_order_id;
    END IF;

    IF v_order.status = 'Dispatched' THEN
        RAISE EXCEPTION 'Order % is already dispatched', v_order.order_number;
    END IF;

    SELECT * INTO v_invoice FROM invoices WHERE order_id = p_order_id;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Tax Invoice must be generated before physical warehouse dispatch';
    END IF;

    FOR v_item IN SELECT * FROM sales_order_items WHERE order_id = v_order.id
    LOOP
        SELECT * INTO v_product FROM products WHERE id = v_item.product_id FOR UPDATE;
        IF v_product.current_stock < v_item.quantity THEN
            RAISE EXCEPTION 'Insufficient finished goods stock for %! Requested: % packets, Available: % packets. Shortage: % packets.',
                v_product.name, v_item.quantity, v_product.current_stock, (v_item.quantity - v_product.current_stock);
        END IF;
    END LOOP;

    FOR v_item IN
        SELECT soi.*, p.name AS product_name, ii.batch_number
        FROM sales_order_items soi
        JOIN products p ON p.id = soi.product_id
        LEFT JOIN invoice_items ii ON ii.invoice_id = v_invoice.id AND ii.product_id = soi.product_id
        WHERE soi.order_id = v_order.id
    LOOP
        v_batch_no := v_item.batch_number;
        SELECT current_stock INTO v_new_stock FROM products WHERE id = v_item.product_id FOR UPDATE;
        v_new_stock := ROUND(v_new_stock - v_item.quantity, 4);

        UPDATE products
        SET current_stock = v_new_stock, updated_at = NOW()
        WHERE id = v_item.product_id;

        UPDATE sales_order_items
        SET fulfilled_qty = v_item.quantity
        WHERE id = v_item.id;

        INSERT INTO stock_ledger (
            transaction_id, transaction_type, item_type, item_id, item_name, batch_number,
            quantity_in, quantity_out, unit, unit_rate, total_value,
            resulting_balance, reference_document, created_by
        ) VALUES (
            p_dispatch_number, 'SALES_DISPATCH', 'FINISHED_GOODS', v_item.product_id, v_item.product_name, v_item.batch_number,
            0, v_item.quantity, 'packets', v_item.unit_price, ROUND(v_item.quantity * v_item.unit_price, 2),
            v_new_stock, 'Dispatch ' || p_dispatch_number || ' (Order ' || v_order.order_number || ', Inv ' || v_invoice.invoice_number || ')', p_created_by
        );
    END LOOP;

    INSERT INTO dispatches (
        dispatch_number, invoice_id, order_id, dispatch_date,
        vehicle_number, driver_name, transporter_name, batch_number, status
    ) VALUES (
        p_dispatch_number, v_invoice.id, v_order.id, CURRENT_DATE,
        p_vehicle_number, p_driver_name, p_transporter_name, v_batch_no, 'DISPATCHED'
    ) RETURNING id INTO v_dispatch_id;

    UPDATE sales_orders SET status = 'Dispatched', updated_at = NOW() WHERE id = v_order.id;

    RETURN jsonb_build_object(
        'success', true,
        'dispatch_id', v_dispatch_id,
        'dispatch_number', p_dispatch_number,
        'new_stock', v_new_stock,
        'status', 'DISPATCHED'
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- 9. Fix cancel_invoice_credit_note_atomic (guard restock on dispatch + CREDIT_NOTE_REVERSAL)
CREATE OR REPLACE FUNCTION cancel_invoice_credit_note_atomic(
    p_invoice_id UUID,
    p_credit_note_number TEXT,
    p_reason TEXT,
    p_restore_stock BOOLEAN,
    p_created_by UUID
) RETURNS JSONB AS $$
DECLARE
    v_invoice invoices%ROWTYPE;
    v_customer customers%ROWTYPE;
    v_credit_note_id UUID;
    v_item RECORD;
    v_curr_stock NUMERIC;
    v_was_dispatched BOOLEAN := FALSE;
    v_should_restore BOOLEAN := FALSE;
BEGIN
    SELECT * INTO v_invoice FROM invoices WHERE id = p_invoice_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Invoice not found for ID %', p_invoice_id;
    END IF;

    IF v_invoice.status = 'Cancelled' THEN
        RAISE EXCEPTION 'Invoice % is already cancelled', v_invoice.invoice_number;
    END IF;

    SELECT EXISTS (
        SELECT 1 FROM dispatches WHERE invoice_id = v_invoice.id
    ) OR EXISTS (
        SELECT 1 FROM sales_orders WHERE id = v_invoice.order_id AND status = 'Dispatched'
    ) INTO v_was_dispatched;

    v_should_restore := COALESCE(p_restore_stock, FALSE) AND v_was_dispatched;

    SELECT * INTO v_customer FROM customers WHERE id = v_invoice.customer_id FOR UPDATE;

    INSERT INTO credit_notes (
        credit_note_number, invoice_id, invoice_number, customer_id, customer_name,
        credit_note_date, taxable_amount, cgst_amount, sgst_amount, igst_amount,
        grand_total, reason, stock_restored, created_by
    ) VALUES (
        p_credit_note_number, v_invoice.id, v_invoice.invoice_number, v_customer.id, v_customer.name,
        CURRENT_DATE, v_invoice.taxable_amount, v_invoice.cgst_amount, v_invoice.sgst_amount, v_invoice.igst_amount,
        v_invoice.grand_total, p_reason, v_should_restore, p_created_by
    ) RETURNING id INTO v_credit_note_id;

    UPDATE customers SET
        outstanding_balance = GREATEST(0.00, ROUND(outstanding_balance - v_invoice.balance_amount, 2)),
        updated_at = NOW()
    WHERE id = v_customer.id;

    UPDATE invoices SET
        status = 'Cancelled',
        balance_amount = 0.00,
        credit_note_id = v_credit_note_id,
        credit_note_number = p_credit_note_number,
        cancellation_reason = p_reason
    WHERE id = v_invoice.id;

    IF v_should_restore THEN
        FOR v_item IN
            SELECT ii.*, p.name AS product_name
            FROM invoice_items ii
            JOIN products p ON p.id = ii.product_id
            WHERE ii.invoice_id = v_invoice.id
        LOOP
            SELECT current_stock INTO v_curr_stock FROM products WHERE id = v_item.product_id FOR UPDATE;
            v_curr_stock := ROUND(v_curr_stock + v_item.quantity, 4);

            UPDATE products SET current_stock = v_curr_stock, updated_at = NOW() WHERE id = v_item.product_id;

            INSERT INTO stock_ledger (
                transaction_id, transaction_type, item_type, item_id, item_name,
                quantity_in, quantity_out, unit, unit_rate, total_value,
                resulting_balance, reference_document, created_by
            ) VALUES (
                p_credit_note_number, 'CREDIT_NOTE_REVERSAL', 'FINISHED_GOODS', v_item.product_id, v_item.product_name,
                v_item.quantity, 0, 'packets', v_item.unit_price, v_item.taxable_amount,
                v_curr_stock, 'Credit Note ' || p_credit_note_number || ' against ' || v_invoice.invoice_number, p_created_by
            );
        END LOOP;
    END IF;

    RETURN jsonb_build_object(
        'success', true,
        'credit_note_id', v_credit_note_id,
        'credit_note_number', p_credit_note_number,
        'stock_restored', v_should_restore
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;
