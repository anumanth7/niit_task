-- ============================================================================
-- FACTORYFLOW SECURE STORED PROCEDURES & BUSINESS LOGIC ENGINE
-- Transactional Invariants, Row Locking, Dynamic BOM Math & Audit Compliance
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Atomic Purchase Receipt (Raw Materials & Packaging Materials)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION post_purchase_receipt_atomic(
    p_purchase_number TEXT,
    p_supplier_id UUID,
    p_item_type TEXT,
    p_item_id UUID,
    p_item_name TEXT,
    p_quantity NUMERIC,
    p_unit TEXT,
    p_unit_rate NUMERIC,
    p_taxable_amount NUMERIC,
    p_gst_rate NUMERIC,
    p_total_amount NUMERIC,
    p_created_by UUID
) RETURNS JSONB AS $$
DECLARE
    v_purchase_id UUID;
    v_current_stock NUMERIC;
    v_current_wac NUMERIC;
    v_new_stock NUMERIC;
    v_new_wac NUMERIC;
    v_target_name TEXT;
BEGIN
    -- Validate item type
    IF p_item_type NOT IN ('RAW_MATERIAL', 'PACKAGING') THEN
        RAISE EXCEPTION 'Invalid purchase item type: %. Must be RAW_MATERIAL or PACKAGING', p_item_type;
    END IF;

    IF p_quantity <= 0 OR p_unit_rate < 0 THEN
        RAISE EXCEPTION 'Quantity and rate must be positive values';
    END IF;

    -- 1. Insert Purchase Header
    INSERT INTO purchases (
        purchase_number, supplier_id, purchase_date,
        taxable_amount, gst_amount, grand_total, status, created_by
    ) VALUES (
        p_purchase_number, p_supplier_id, CURRENT_DATE,
        p_taxable_amount, (p_total_amount - p_taxable_amount), p_total_amount, 'COMPLETED', p_created_by
    ) RETURNING id INTO v_purchase_id;

    -- 2. Insert Purchase Item
    IF p_item_type = 'RAW_MATERIAL' THEN
        INSERT INTO purchase_items (
            purchase_id, item_type, raw_material_id, quantity, unit,
            unit_rate, taxable_amount, gst_rate, total_amount
        ) VALUES (
            v_purchase_id, 'RAW_MATERIAL', p_item_id, p_quantity, p_unit,
            p_unit_rate, p_taxable_amount, p_gst_rate, p_total_amount
        );

        -- Lock & Update Raw Material Stock and Weighted-Average Cost
        SELECT name, current_stock, weighted_avg_cost 
        INTO v_target_name, v_current_stock, v_current_wac
        FROM raw_materials WHERE id = p_item_id FOR UPDATE;

        IF NOT FOUND THEN
            RAISE EXCEPTION 'Raw material not found for ID %', p_item_id;
        END IF;

        v_new_stock := v_current_stock + p_quantity;
        IF v_new_stock > 0 THEN
            v_new_wac := ((v_current_stock * v_current_wac) + (p_quantity * p_unit_rate)) / v_new_stock;
        ELSE
            v_new_wac := p_unit_rate;
        END IF;

        UPDATE raw_materials
        SET current_stock = v_new_stock, weighted_avg_cost = v_new_wac, updated_at = NOW()
        WHERE id = p_item_id;

        -- Immutable Double-Entry Stock Ledger
        INSERT INTO stock_ledger (
            transaction_id, transaction_type, item_type, item_id, item_name,
            quantity_in, quantity_out, unit, unit_rate, total_value,
            resulting_balance, reference_document, created_by
        ) VALUES (
            p_purchase_number, 'PURCHASE_RECEIPT', 'RAW_MATERIAL', p_item_id, v_target_name,
            p_quantity, 0, p_unit, p_unit_rate, (p_quantity * p_unit_rate),
            v_new_stock, 'Purchase Invoice ' || p_purchase_number, p_created_by
        );

    ELSIF p_item_type = 'PACKAGING' THEN
        INSERT INTO purchase_items (
            purchase_id, item_type, packaging_material_id, quantity, unit,
            unit_rate, taxable_amount, gst_rate, total_amount
        ) VALUES (
            v_purchase_id, 'PACKAGING', p_item_id, p_quantity, p_unit,
            p_unit_rate, p_taxable_amount, p_gst_rate, p_total_amount
        );

        -- Lock & Update Packaging Material Stock
        SELECT name, current_stock, standard_cost 
        INTO v_target_name, v_current_stock, v_current_wac
        FROM packaging_materials WHERE id = p_item_id FOR UPDATE;

        IF NOT FOUND THEN
            RAISE EXCEPTION 'Packaging material not found for ID %', p_item_id;
        END IF;

        v_new_stock := v_current_stock + p_quantity;
        v_new_wac := p_unit_rate; -- latest standard procurement rate

        UPDATE packaging_materials
        SET current_stock = v_new_stock, standard_cost = v_new_wac, updated_at = NOW()
        WHERE id = p_item_id;

        -- Immutable Double-Entry Stock Ledger
        INSERT INTO stock_ledger (
            transaction_id, transaction_type, item_type, item_id, item_name,
            quantity_in, quantity_out, unit, unit_rate, total_value,
            resulting_balance, reference_document, created_by
        ) VALUES (
            p_purchase_number, 'PURCHASE_RECEIPT', 'PACKAGING', p_item_id, v_target_name,
            p_quantity, 0, p_unit, p_unit_rate, (p_quantity * p_unit_rate),
            v_new_stock, 'Purchase Invoice ' || p_purchase_number, p_created_by
        );
    END IF;

    RETURN jsonb_build_object(
        'success', true,
        'purchase_id', v_purchase_id,
        'item_type', p_item_type,
        'new_stock', v_new_stock,
        'new_wac', v_new_wac
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- ----------------------------------------------------------------------------
-- 2. Dynamic BOM-Driven Production Run Posting (No Hardcoding)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION post_production_run_atomic(
    p_run_number TEXT,
    p_bom_header_id UUID,
    p_batch_size INT,
    p_actual_good_output INT,
    p_damaged_pouches INT,
    p_cartons_used INT,
    p_material_issues JSONB, -- Array of: { "material_id": UUID, "item_type": "RAW_MATERIAL"|"PACKAGING", "actual_qty": NUMERIC }
    p_labour_cost NUMERIC,
    p_power_gas_cost NUMERIC,
    p_supervisor_id UUID
) RETURNS JSONB AS $$
DECLARE
    v_bom bom_headers%ROWTYPE;
    v_product products%ROWTYPE;
    v_run_id UUID;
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
    v_material_name TEXT;
    v_material_unit TEXT;

    v_pouch RECORD;
    v_carton RECORD;
BEGIN
    -- 1. Fetch & Lock BOM Header
    SELECT * INTO v_bom FROM bom_headers WHERE id = p_bom_header_id AND is_active = TRUE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Active Bill of Materials not found for ID %', p_bom_header_id;
    END IF;

    -- 2. Fetch & Lock Finished Good Product
    SELECT * INTO v_product FROM products WHERE id = v_bom.product_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Associated finished product not found for ID %', v_bom.product_id;
    END IF;

    -- 3. Calculate Batch Scaling & Expected Yield
    IF p_batch_size <= 0 THEN
        p_batch_size := v_bom.batch_size_packets;
    END IF;

    v_scale := p_batch_size::NUMERIC / v_bom.batch_size_packets::NUMERIC;
    v_expected_output := v_bom.expected_output_packets::NUMERIC * v_scale;

    -- Yield Variance: ((Actual - Expected) / Expected) * 100
    v_yield_var_pct := ((p_actual_good_output::NUMERIC - v_expected_output) / v_expected_output) * 100.0;
    v_is_yield_flagged := (ABS(v_yield_var_pct) > v_bom.tolerance_pct);

    -- 4. Insert Production Run Header
    INSERT INTO production_runs (
        run_number, product_id, bom_header_id, production_date,
        batch_size, expected_output, actual_good_output, damaged_pouches, cartons_used,
        yield_variance_pct, is_yield_flagged, labour_cost, power_gas_cost,
        supervisor_id, status
    ) VALUES (
        p_run_number, v_product.id, v_bom.id, CURRENT_DATE,
        p_batch_size, ROUND(v_expected_output)::INT, p_actual_good_output, p_damaged_pouches, p_cartons_used,
        ROUND(v_yield_var_pct, 2), v_is_yield_flagged, p_labour_cost, p_power_gas_cost,
        p_supervisor_id, 'POSTED'
    ) RETURNING id INTO v_run_id;

    -- 5. Process Each BOM Component Dynamically
    FOR v_bom_item IN 
        SELECT bi.*, 
               rm.name as rm_name, rm.unit as rm_unit, rm.weighted_avg_cost as rm_wac, rm.current_stock as rm_stock,
               pm.name as pm_name, pm.unit as pm_unit, pm.standard_cost as pm_cost, pm.current_stock as pm_stock
        FROM bom_items bi
        LEFT JOIN raw_materials rm ON rm.id = bi.raw_material_id
        LEFT JOIN packaging_materials pm ON pm.id = bi.packaging_material_id
        WHERE bi.bom_header_id = v_bom.id
    LOOP
        v_planned_qty := v_bom_item.standard_qty * v_scale;

        -- Extract actual issued quantity from JSON payload
        v_actual_qty := NULL;
        FOR v_issue_item IN SELECT * FROM jsonb_array_elements(p_material_issues)
        LOOP
            IF (v_issue_item->>'material_id')::UUID = COALESCE(v_bom_item.raw_material_id, v_bom_item.packaging_material_id) THEN
                v_actual_qty := (v_issue_item->>'actual_qty')::NUMERIC;
                EXIT;
            END IF;
        END LOOP;

        -- Fallback to planned if not explicitly provided in issue payload
        IF v_actual_qty IS NULL THEN
            v_actual_qty := v_planned_qty;
        END IF;

        -- Consumption Variance: ((Actual - Planned) / Planned) * 100
        v_cons_var_qty := v_actual_qty - v_planned_qty;
        v_cons_var_pct := (v_cons_var_qty / v_planned_qty) * 100.0;
        v_is_cons_flagged := (ABS(v_cons_var_pct) > v_bom.tolerance_pct);

        IF v_bom_item.item_type = 'RAW_MATERIAL' THEN
            -- Lock & Check RM Stock
            SELECT current_stock, weighted_avg_cost INTO v_curr_rm_stock, v_unit_cost
            FROM raw_materials WHERE id = v_bom_item.raw_material_id FOR UPDATE;

            IF v_curr_rm_stock < v_actual_qty THEN
                RAISE EXCEPTION 'Insufficient stock for % (Available: %, Required: %)', 
                    v_bom_item.rm_name, v_curr_rm_stock, v_actual_qty;
            END IF;

            v_line_cost := v_actual_qty * v_unit_cost;
            v_raw_cost := v_raw_cost + v_line_cost;

            -- Deduct RM Stock
            UPDATE raw_materials 
            SET current_stock = current_stock - v_actual_qty, updated_at = NOW()
            WHERE id = v_bom_item.raw_material_id;

            -- Record Material Issue
            INSERT INTO production_material_issues (
                production_run_id, item_type, raw_material_id, planned_qty, actual_qty,
                unit, unit_cost, total_cost, variance_qty, variance_pct, is_flagged
            ) VALUES (
                v_run_id, 'RAW_MATERIAL', v_bom_item.raw_material_id, v_planned_qty, v_actual_qty,
                v_bom_item.rm_unit, v_unit_cost, v_line_cost, v_cons_var_qty, ROUND(v_cons_var_pct, 2), v_is_cons_flagged
            );

            -- Outward Stock Ledger Entry
            INSERT INTO stock_ledger (
                transaction_id, transaction_type, item_type, item_id, item_name,
                quantity_in, quantity_out, unit, unit_rate, total_value,
                resulting_balance, reference_document, created_by
            ) VALUES (
                p_run_number, 'PRODUCTION_ISSUE', 'RAW_MATERIAL', v_bom_item.raw_material_id, v_bom_item.rm_name,
                0, v_actual_qty, v_bom_item.rm_unit, v_unit_cost, v_line_cost,
                (v_curr_rm_stock - v_actual_qty), 'Production Run ' || p_run_number, p_supervisor_id
            );

        ELSIF v_bom_item.item_type = 'PACKAGING' THEN
            -- Lock & Check Packaging Stock
            SELECT current_stock, standard_cost INTO v_curr_pkg_stock, v_unit_cost
            FROM packaging_materials WHERE id = v_bom_item.packaging_material_id FOR UPDATE;

            IF v_curr_pkg_stock < v_actual_qty THEN
                RAISE EXCEPTION 'Insufficient stock for % (Available: %, Required: %)', 
                    v_bom_item.pm_name, v_curr_pkg_stock, v_actual_qty;
            END IF;

            v_line_cost := v_actual_qty * v_unit_cost;
            v_pkg_cost := v_pkg_cost + v_line_cost;

            UPDATE packaging_materials
            SET current_stock = current_stock - v_actual_qty, updated_at = NOW()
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
                (v_curr_pkg_stock - v_actual_qty), 'Production Run ' || p_run_number, p_supervisor_id
            );
        END IF;
    END LOOP;

    -- 6. Absorb Damaged Pouches & Master Cartons
    IF p_damaged_pouches > 0 THEN
        SELECT id, name, current_stock, standard_cost INTO v_pouch
        FROM packaging_materials WHERE type = 'POUCH' LIMIT 1 FOR UPDATE;

        IF FOUND THEN
            IF v_pouch.current_stock < p_damaged_pouches THEN
                RAISE EXCEPTION 'Insufficient pouch stock for damaged write-off';
            END IF;

            v_line_cost := p_damaged_pouches * v_pouch.standard_cost;
            v_pkg_cost := v_pkg_cost + v_line_cost;

            UPDATE packaging_materials 
            SET current_stock = current_stock - p_damaged_pouches 
            WHERE id = v_pouch.id;

            INSERT INTO stock_ledger (
                transaction_id, transaction_type, item_type, item_id, item_name,
                quantity_in, quantity_out, unit, unit_rate, total_value,
                resulting_balance, reference_document, created_by
            ) VALUES (
                p_run_number, 'DAMAGE_WRITE_OFF', 'PACKAGING', v_pouch.id, v_pouch.name,
                0, p_damaged_pouches, 'pieces', v_pouch.standard_cost, v_line_cost,
                (v_pouch.current_stock - p_damaged_pouches), 'Damaged Pouches in ' || p_run_number, p_supervisor_id
            );
        END IF;
    END IF;

    IF p_cartons_used > 0 THEN
        SELECT id, name, current_stock, standard_cost INTO v_carton
        FROM packaging_materials WHERE type = 'CARTON' LIMIT 1 FOR UPDATE;

        IF FOUND THEN
            IF v_carton.current_stock < p_cartons_used THEN
                RAISE EXCEPTION 'Insufficient carton stock for production packaging';
            END IF;

            v_line_cost := p_cartons_used * v_carton.standard_cost;
            v_pkg_cost := v_pkg_cost + v_line_cost;

            UPDATE packaging_materials 
            SET current_stock = current_stock - p_cartons_used 
            WHERE id = v_carton.id;

            INSERT INTO stock_ledger (
                transaction_id, transaction_type, item_type, item_id, item_name,
                quantity_in, quantity_out, unit, unit_rate, total_value,
                resulting_balance, reference_document, created_by
            ) VALUES (
                p_run_number, 'PRODUCTION_ISSUE', 'PACKAGING', v_carton.id, v_carton.name,
                0, p_cartons_used, 'pieces', v_carton.standard_cost, v_line_cost,
                (v_carton.current_stock - p_cartons_used), 'Master Cartons for ' || p_run_number, p_supervisor_id
            );
        END IF;
    END IF;

    -- 7. Calculate Batch Costing & Output Unit Cost
    v_total_cost := v_raw_cost + v_pkg_cost + p_labour_cost + p_power_gas_cost;
    IF p_actual_good_output > 0 THEN
        v_cost_per_packet := v_total_cost / p_actual_good_output::NUMERIC;
    END IF;

    -- Update Production Run with Financed Totals
    UPDATE production_runs SET
        raw_material_cost = v_raw_cost,
        packaging_cost = v_pkg_cost,
        total_production_cost = v_total_cost,
        cost_per_packet = ROUND(v_cost_per_packet, 4)
    WHERE id = v_run_id;

    -- 8. Finished Goods Stock Increase & Inward Ledger
    v_curr_fg_stock := v_product.current_stock + p_actual_good_output;
    UPDATE products SET current_stock = v_curr_fg_stock, updated_at = NOW() WHERE id = v_product.id;

    INSERT INTO stock_ledger (
        transaction_id, transaction_type, item_type, item_id, item_name,
        quantity_in, quantity_out, unit, unit_rate, total_value,
        resulting_balance, reference_document, created_by
    ) VALUES (
        p_run_number, 'PRODUCTION_RECEIPT', 'FINISHED_GOODS', v_product.id, v_product.name,
        p_actual_good_output, 0, v_product.unit, v_cost_per_packet, (p_actual_good_output * v_cost_per_packet),
        v_curr_fg_stock, 'Production Output ' || p_run_number, p_supervisor_id
    );

    RETURN jsonb_build_object(
        'success', true,
        'run_id', v_run_id,
        'bom_version', v_bom.version,
        'expected_output', v_expected_output,
        'actual_good_output', p_actual_good_output,
        'yield_variance_pct', ROUND(v_yield_var_pct, 2),
        'is_yield_flagged', v_is_yield_flagged,
        'raw_material_cost', v_raw_cost,
        'packaging_cost', v_pkg_cost,
        'total_production_cost', v_total_cost,
        'cost_per_packet', ROUND(v_cost_per_packet, 4),
        'new_finished_stock', v_curr_fg_stock
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- ----------------------------------------------------------------------------
-- 3. Atomic Sales Order Creation (Ownership & Credit Verification)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION create_sales_order_atomic(
    p_order_number TEXT,
    p_customer_id UUID,
    p_salesman_id UUID,
    p_items JSONB, -- Array of: { "product_id": UUID, "quantity": INT, "unit_price": NUMERIC }
    p_notes TEXT
) RETURNS JSONB AS $$
DECLARE
    v_customer customers%ROWTYPE;
    v_order_id UUID;
    v_item JSONB;
    v_product products%ROWTYPE;
    v_taxable_total NUMERIC := 0.00;
    v_cgst_total NUMERIC := 0.00;
    v_sgst_total NUMERIC := 0.00;
    v_igst_total NUMERIC := 0.00;
    v_grand_total NUMERIC := 0.00;
    v_is_interstate BOOLEAN;
    v_item_taxable NUMERIC;
    v_item_cgst NUMERIC;
    v_item_sgst NUMERIC;
    v_item_igst NUMERIC;
    v_item_total NUMERIC;
BEGIN
    -- 1. Fetch & Lock Customer
    SELECT * INTO v_customer FROM customers WHERE id = p_customer_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Customer not found for ID %', p_customer_id;
    END IF;

    -- 2. Verify Salesman Assignment if creator is a Salesman
    IF (SELECT role FROM profiles WHERE id = p_salesman_id) = 'SALESMAN' THEN
        IF v_customer.assigned_salesman_id IS DISTINCT FROM p_salesman_id THEN
            RAISE EXCEPTION 'Access Denied: Customer % is not assigned to salesman %', v_customer.name, p_salesman_id;
        END IF;
    END IF;

    -- 3. Determine Interstate vs Intra-State (Factory Origin: Tamil Nadu)
    v_is_interstate := (v_customer.state != 'Tamil Nadu');

    -- 4. Calculate Financials
    FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
    LOOP
        SELECT * INTO v_product FROM products WHERE id = (v_item->>'product_id')::UUID;
        IF NOT FOUND THEN
            RAISE EXCEPTION 'Product not found for ID %', v_item->>'product_id';
        END IF;

        v_item_taxable := (v_item->>'quantity')::INT * (v_item->>'unit_price')::NUMERIC;
        IF v_is_interstate THEN
            v_item_cgst := 0.00;
            v_item_sgst := 0.00;
            v_item_igst := ROUND(v_item_taxable * (v_product.gst_rate / 100.0), 2);
        ELSE
            v_item_cgst := ROUND(v_item_taxable * (v_product.gst_rate / 200.0), 2);
            v_item_sgst := ROUND(v_item_taxable * (v_product.gst_rate / 200.0), 2);
            v_item_igst := 0.00;
        END IF;
        v_item_total := v_item_taxable + v_item_cgst + v_item_sgst + v_item_igst;

        v_taxable_total := v_taxable_total + v_item_taxable;
        v_cgst_total := v_cgst_total + v_item_cgst;
        v_sgst_total := v_sgst_total + v_item_sgst;
        v_igst_total := v_igst_total + v_item_igst;
        v_grand_total := v_grand_total + v_item_total;
    END LOOP;

    -- 5. Insert Sales Order Header
    INSERT INTO sales_orders (
        order_number, customer_id, salesman_id, order_date, status,
        taxable_amount, cgst_amount, sgst_amount, igst_amount, total_amount, notes
    ) VALUES (
        p_order_number, p_customer_id, p_salesman_id, CURRENT_DATE, 'Submitted',
        v_taxable_total, v_cgst_total, v_sgst_total, v_igst_total, v_grand_total, p_notes
    ) RETURNING id INTO v_order_id;

    -- 6. Insert Order Items
    FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
    LOOP
        SELECT * INTO v_product FROM products WHERE id = (v_item->>'product_id')::UUID;
        v_item_taxable := (v_item->>'quantity')::INT * (v_item->>'unit_price')::NUMERIC;
        IF v_is_interstate THEN
            v_item_cgst := 0.00;
            v_item_sgst := 0.00;
            v_item_igst := ROUND(v_item_taxable * (v_product.gst_rate / 100.0), 2);
        ELSE
            v_item_cgst := ROUND(v_item_taxable * (v_product.gst_rate / 200.0), 2);
            v_item_sgst := ROUND(v_item_taxable * (v_product.gst_rate / 200.0), 2);
            v_item_igst := 0.00;
        END IF;
        v_item_total := v_item_taxable + v_item_cgst + v_item_sgst + v_item_igst;

        INSERT INTO sales_order_items (
            order_id, product_id, quantity, unit_price, gst_rate,
            taxable_amount, cgst_amount, sgst_amount, igst_amount, total_amount
        ) VALUES (
            v_order_id, v_product.id, (v_item->>'quantity')::INT, (v_item->>'unit_price')::NUMERIC, v_product.gst_rate,
            v_item_taxable, v_item_cgst, v_item_sgst, v_item_igst, v_item_total
        );
    END LOOP;

    -- Note: Finished goods stock is NOT reduced here. Only physical dispatch reduces stock.
    RETURN jsonb_build_object(
        'success', true,
        'order_id', v_order_id,
        'order_number', p_order_number,
        'total_amount', v_grand_total
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- ----------------------------------------------------------------------------
-- 4. Atomic Order Verification (Admin Approval / Rejection)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION verify_sales_order_atomic(
    p_order_id UUID,
    p_action TEXT, -- 'APPROVE' or 'REJECT'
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
        UPDATE sales_orders SET status = 'Rejected', notes = COALESCE(notes, '') || ' [Rejected: ' || p_reason || ']', updated_at = NOW() WHERE id = p_order_id;
    ELSE
        RAISE EXCEPTION 'Invalid verification action %', p_action;
    END IF;

    RETURN jsonb_build_object('success', true, 'order_id', p_order_id, 'new_status', (CASE WHEN p_action = 'APPROVE' THEN 'Approved' ELSE 'Rejected' END));
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- ----------------------------------------------------------------------------
-- 5. Atomic GST Tax Invoice Generation (Accounts Receivable Recognized)
-- ----------------------------------------------------------------------------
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
BEGIN
    -- 1. Lock Sales Order
    SELECT * INTO v_order FROM sales_orders WHERE id = p_order_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Order not found for ID %', p_order_id;
    END IF;

    IF v_order.status NOT IN ('Approved', 'Dispatched') THEN
        RAISE EXCEPTION 'Order must be Approved before invoice generation (Current: %)', v_order.status;
    END IF;

    -- Check if invoice already exists (Idempotent)
    SELECT id INTO v_invoice_id FROM invoices WHERE order_id = p_order_id;
    IF FOUND THEN
        RETURN jsonb_build_object('success', true, 'invoice_id', v_invoice_id, 'message', 'Invoice already exists for this order');
    END IF;

    -- 2. Lock Customer
    SELECT * INTO v_customer FROM customers WHERE id = v_order.customer_id FOR UPDATE;
    v_is_interstate := (v_customer.state != 'Tamil Nadu');

    -- 3. Insert Invoice Header
    INSERT INTO invoices (
        invoice_number, order_id, customer_id, financial_year, invoice_date,
        place_of_supply, is_interstate, taxable_amount, cgst_amount, sgst_amount, igst_amount,
        grand_total, paid_amount, balance_amount, status, created_by
    ) VALUES (
        p_invoice_number, v_order.id, v_customer.id, '2026-27', CURRENT_DATE,
        v_customer.state, v_is_interstate, v_order.taxable_amount, v_order.cgst_amount, v_order.sgst_amount, v_order.igst_amount,
        v_order.total_amount, 0.00, v_order.total_amount, 'Posted', p_created_by
    ) RETURNING id INTO v_invoice_id;

    -- 4. Copy Order Items to Invoice Items
    FOR v_item IN SELECT soi.*, p.hsn_code FROM sales_order_items soi JOIN products p ON p.id = soi.product_id WHERE soi.order_id = v_order.id
    LOOP
        INSERT INTO invoice_items (
            invoice_id, product_id, hsn_code, quantity, unit_price,
            taxable_amount, gst_rate, cgst_rate, cgst_amount, sgst_rate, sgst_amount, igst_rate, igst_amount, total_amount
        ) VALUES (
            v_invoice_id, v_item.product_id, v_item.hsn_code, v_item.quantity, v_item.unit_price,
            v_item.taxable_amount, v_item.gst_rate, 
            (CASE WHEN v_is_interstate THEN 0.00 ELSE 2.50 END), v_item.cgst_amount,
            (CASE WHEN v_is_interstate THEN 0.00 ELSE 2.50 END), v_item.sgst_amount,
            (CASE WHEN v_is_interstate THEN 5.00 ELSE 0.00 END), v_item.igst_amount,
            v_item.total_amount
        );
    END LOOP;

    -- 5. Update Customer Outstanding Balance (Debit Accounts Receivable)
    UPDATE customers 
    SET outstanding_balance = outstanding_balance + v_order.total_amount, updated_at = NOW()
    WHERE id = v_customer.id;

    -- Note: Commercial billing recognizes receivable, but physical stock is NOT deducted here.
    RETURN jsonb_build_object(
        'success', true,
        'invoice_id', v_invoice_id,
        'invoice_number', p_invoice_number,
        'grand_total', v_order.total_amount
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- ----------------------------------------------------------------------------
-- 6. Atomic Physical Warehouse Dispatch (Stock Locking & Deduction)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION dispatch_order_atomic(
    p_order_id UUID,
    p_dispatch_number TEXT,
    p_vehicle_number TEXT,
    p_driver_name TEXT,
    p_created_by UUID
) RETURNS JSONB AS $$
DECLARE
    v_order sales_orders%ROWTYPE;
    v_invoice invoices%ROWTYPE;
    v_item RECORD;
    v_product products%ROWTYPE;
    v_dispatch_id UUID;
    v_new_stock NUMERIC;
BEGIN
    -- 1. Lock Sales Order
    SELECT * INTO v_order FROM sales_orders WHERE id = p_order_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Order not found for ID %', p_order_id;
    END IF;

    IF v_order.status = 'Dispatched' THEN
        RAISE EXCEPTION 'Order % is already dispatched', v_order.order_number;
    END IF;

    -- 2. Verify Invoice Exists
    SELECT * INTO v_invoice FROM invoices WHERE order_id = p_order_id;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Tax Invoice must be generated before physical warehouse dispatch';
    END IF;

    -- 3. Verify Stock Sufficiency with Row-Level Locks FOR UPDATE
    FOR v_item IN SELECT * FROM sales_order_items WHERE order_id = v_order.id
    LOOP
        SELECT * INTO v_product FROM products WHERE id = v_item.product_id FOR UPDATE;
        IF v_product.current_stock < v_item.quantity THEN
            RAISE EXCEPTION 'Insufficient stock for % (Available: %, Requested: %, Shortage: %)',
                v_product.name, v_product.current_stock, v_item.quantity, (v_item.quantity - v_product.current_stock);
        END IF;
    END LOOP;

    -- 4. Deduct Finished Goods Stock & Write Outward Stock Ledger Entries
    FOR v_item IN SELECT soi.*, p.name as product_name FROM sales_order_items soi JOIN products p ON p.id = soi.product_id WHERE soi.order_id = v_order.id
    LOOP
        SELECT current_stock INTO v_new_stock FROM products WHERE id = v_item.product_id FOR UPDATE;
        v_new_stock := v_new_stock - v_item.quantity;

        UPDATE products 
        SET current_stock = v_new_stock, updated_at = NOW() 
        WHERE id = v_item.product_id;

        INSERT INTO stock_ledger (
            transaction_id, transaction_type, item_type, item_id, item_name,
            quantity_in, quantity_out, unit, unit_rate, total_value,
            resulting_balance, reference_document, created_by
        ) VALUES (
            p_dispatch_number, 'SALES_DISPATCH', 'FINISHED_GOODS', v_item.product_id, v_item.product_name,
            0, v_item.quantity, 'packets', v_item.unit_price, (v_item.quantity * v_item.unit_price),
            v_new_stock, 'Dispatch ' || p_dispatch_number || ' (Inv ' || v_invoice.invoice_number || ')', p_created_by
        );
    END LOOP;

    -- 5. Record Dispatch
    INSERT INTO dispatches (
        dispatch_number, invoice_id, order_id, dispatch_date,
        vehicle_number, driver_name, status
    ) VALUES (
        p_dispatch_number, v_invoice.id, v_order.id, CURRENT_DATE,
        p_vehicle_number, p_driver_name, 'DISPATCHED'
    ) RETURNING id INTO v_dispatch_id;

    -- 6. Update Order Status
    UPDATE sales_orders SET status = 'Dispatched', updated_at = NOW() WHERE id = v_order.id;

    RETURN jsonb_build_object(
        'success', true,
        'dispatch_id', v_dispatch_id,
        'dispatch_number', p_dispatch_number,
        'status', 'DISPATCHED'
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- ----------------------------------------------------------------------------
-- 7. Atomic Customer Payment Receipt & Invoice Allocation
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION record_payment_atomic(
    p_payment_number TEXT,
    p_customer_id UUID,
    p_invoice_id UUID,
    p_amount NUMERIC,
    p_payment_mode TEXT,
    p_reference_number TEXT,
    p_notes TEXT,
    p_created_by UUID
) RETURNS JSONB AS $$
DECLARE
    v_invoice invoices%ROWTYPE;
    v_customer customers%ROWTYPE;
    v_payment_id UUID;
    v_new_balance NUMERIC;
    v_new_status TEXT;
BEGIN
    IF p_amount <= 0 THEN
        RAISE EXCEPTION 'Payment amount must be greater than zero';
    END IF;

    -- 1. Lock Invoice & Customer
    SELECT * INTO v_invoice FROM invoices WHERE id = p_invoice_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Invoice not found for ID %', p_invoice_id;
    END IF;

    IF v_invoice.status = 'Cancelled' THEN
        RAISE EXCEPTION 'Cannot apply payment to a cancelled invoice';
    END IF;

    IF p_amount > v_invoice.balance_amount THEN
        RAISE EXCEPTION 'Payment of ₹% exceeds remaining invoice balance of ₹%', p_amount, v_invoice.balance_amount;
    END IF;

    SELECT * INTO v_customer FROM customers WHERE id = p_customer_id FOR UPDATE;

    -- 2. Insert Payment
    INSERT INTO payments (
        payment_number, customer_id, payment_date, amount,
        payment_mode, reference_number, notes, created_by
    ) VALUES (
        p_payment_number, p_customer_id, CURRENT_DATE, p_amount,
        p_payment_mode, p_reference_number, p_notes, p_created_by
    ) RETURNING id INTO v_payment_id;

    -- 3. Insert Payment Allocation
    INSERT INTO payment_allocations (payment_id, invoice_id, allocated_amount)
    VALUES (v_payment_id, v_invoice.id, p_amount);

    -- 4. Update Invoice Balance & Status
    v_new_balance := v_invoice.balance_amount - p_amount;
    IF v_new_balance = 0 THEN
        v_new_status := 'Paid';
    ELSE
        v_new_status := 'Partially Paid';
    END IF;

    UPDATE invoices SET
        paid_amount = paid_amount + p_amount,
        balance_amount = v_new_balance,
        status = v_new_status
    WHERE id = v_invoice.id;

    -- 5. Credit Customer Accounts Receivable Balance
    UPDATE customers SET
        outstanding_balance = GREATEST(0.00, outstanding_balance - p_amount),
        updated_at = NOW()
    WHERE id = v_customer.id;

    RETURN jsonb_build_object(
        'success', true,
        'payment_id', v_payment_id,
        'allocated_amount', p_amount,
        'remaining_invoice_balance', v_new_balance,
        'invoice_status', v_new_status
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- ----------------------------------------------------------------------------
-- 8. Atomic Invoice Cancellation via Credit Note (Section 34 CGST Act)
-- ----------------------------------------------------------------------------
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
BEGIN
    -- 1. Lock Invoice & Customer
    SELECT * INTO v_invoice FROM invoices WHERE id = p_invoice_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Invoice not found for ID %', p_invoice_id;
    END IF;

    IF v_invoice.status = 'Cancelled' THEN
        RAISE EXCEPTION 'Invoice % is already cancelled', v_invoice.invoice_number;
    END IF;

    SELECT * INTO v_customer FROM customers WHERE id = v_invoice.customer_id FOR UPDATE;

    -- 2. Issue Official Credit Note
    INSERT INTO credit_notes (
        credit_note_number, invoice_id, invoice_number, customer_id, customer_name,
        credit_note_date, taxable_amount, cgst_amount, sgst_amount, igst_amount,
        grand_total, reason, stock_restored, created_by
    ) VALUES (
        p_credit_note_number, v_invoice.id, v_invoice.invoice_number, v_customer.id, v_customer.name,
        CURRENT_DATE, v_invoice.taxable_amount, v_invoice.cgst_amount, v_invoice.sgst_amount, v_invoice.igst_amount,
        v_invoice.grand_total, p_reason, p_restore_stock, p_created_by
    ) RETURNING id INTO v_credit_note_id;

    -- 3. Reverse Customer Outstanding Balance
    UPDATE customers SET
        outstanding_balance = GREATEST(0.00, outstanding_balance - v_invoice.balance_amount),
        updated_at = NOW()
    WHERE id = v_customer.id;

    -- 4. Mark Invoice Cancelled (Never delete)
    UPDATE invoices SET status = 'Cancelled' WHERE id = v_invoice.id;

    -- 5. Restock Finished Goods if goods were physically dispatched
    IF p_restore_stock THEN
        FOR v_item IN SELECT ii.*, p.name as product_name FROM invoice_items ii JOIN products p ON p.id = ii.product_id WHERE ii.invoice_id = v_invoice.id
        LOOP
            SELECT current_stock INTO v_curr_stock FROM products WHERE id = v_item.product_id FOR UPDATE;
            v_curr_stock := v_curr_stock + v_item.quantity;

            UPDATE products SET current_stock = v_curr_stock, updated_at = NOW() WHERE id = v_item.product_id;

            INSERT INTO stock_ledger (
                transaction_id, transaction_type, item_type, item_id, item_name,
                quantity_in, quantity_out, unit, unit_rate, total_value,
                resulting_balance, reference_document, created_by
            ) VALUES (
                p_credit_note_number, 'ADJUSTMENT', 'FINISHED_GOODS', v_item.product_id, v_item.product_name,
                v_item.quantity, 0, 'packets', v_item.unit_price, (v_item.quantity * v_item.unit_price),
                v_curr_stock, 'Credit Note Restock ' || p_credit_note_number, p_created_by
            );
        END LOOP;
    END IF;

    RETURN jsonb_build_object(
        'success', true,
        'credit_note_id', v_credit_note_id,
        'credit_note_number', p_credit_note_number,
        'stock_restored', p_restore_stock
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
