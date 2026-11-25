-- ============================================================================
-- FACTORYFLOW STORED PROCEDURES & BUSINESS LOGIC
-- Atomic Transactional Updates for Production, Inventory & Ledger
-- ============================================================================

-- Function 1: Post a Purchase & Update Weighted Average Cost
CREATE OR REPLACE FUNCTION post_purchase_receipt(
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
BEGIN
    -- 1. Create Purchase record
    INSERT INTO purchases (purchase_number, supplier_id, taxable_amount, gst_amount, grand_total, created_by)
    VALUES (p_purchase_number, p_supplier_id, p_taxable_amount, (p_total_amount - p_taxable_amount), p_total_amount, p_created_by)
    RETURNING id INTO v_purchase_id;

    -- 2. Insert Item
    INSERT INTO purchase_items (purchase_id, item_type, raw_material_id, quantity, unit, unit_rate, taxable_amount, gst_rate, total_amount)
    VALUES (v_purchase_id, p_item_type, p_item_id, p_quantity, p_unit, p_unit_rate, p_taxable_amount, p_gst_rate, p_total_amount);

    -- 3. Update Raw Material Stock and Weighted Average Cost
    IF p_item_type = 'RAW_MATERIAL' THEN
        SELECT current_stock, weighted_avg_cost INTO v_current_stock, v_current_wac
        FROM raw_materials WHERE id = p_item_id FOR UPDATE;

        v_new_stock := v_current_stock + p_quantity;
        IF v_new_stock > 0 THEN
            v_new_wac := ((v_current_stock * v_current_wac) + (p_quantity * p_unit_rate)) / v_new_stock;
        ELSE
            v_new_wac := p_unit_rate;
        END IF;

        UPDATE raw_materials 
        SET current_stock = v_new_stock, weighted_avg_cost = v_new_wac, updated_at = NOW()
        WHERE id = p_item_id;

        -- 4. Record in Stock Ledger
        INSERT INTO stock_ledger (
            transaction_id, transaction_type, item_type, item_id, item_name,
            quantity_in, quantity_out, unit, unit_rate, total_value,
            resulting_balance, reference_document, created_by
        ) VALUES (
            p_purchase_number, 'PURCHASE_RECEIPT', 'RAW_MATERIAL', p_item_id, p_item_name,
            p_quantity, 0, p_unit, p_unit_rate, (p_quantity * p_unit_rate),
            v_new_stock, 'Purchase Invoice ' || p_purchase_number, p_created_by
        );
    END IF;

    RETURN jsonb_build_object(
        'success', true,
        'purchase_id', v_purchase_id,
        'new_stock', v_new_stock,
        'new_wac', v_new_wac
    );
END;
$$ LANGUAGE plpgsql;

-- Function 2: Complete Atomic Production Run Posting
CREATE OR REPLACE FUNCTION post_production_run_atomic(
    p_run_number TEXT,
    p_product_id UUID,
    p_bom_header_id UUID,
    p_actual_good_output INT,
    p_damaged_pouches INT,
    p_cartons_used INT,
    p_flour_actual_qty NUMERIC,
    p_oil_actual_qty NUMERIC,
    p_spice_actual_qty NUMERIC,
    p_labour_cost NUMERIC,
    p_power_gas_cost NUMERIC,
    p_supervisor_id UUID
) RETURNS JSONB AS $$
DECLARE
    v_run_id UUID;
    v_flour_id UUID;
    v_oil_id UUID;
    v_spice_id UUID;
    v_pouch_id UUID;
    v_carton_id UUID;

    v_flour_wac NUMERIC;
    v_oil_wac NUMERIC;
    v_spice_wac NUMERIC;
    v_pouch_rate NUMERIC;
    v_carton_rate NUMERIC;

    v_flour_stock NUMERIC;
    v_oil_stock NUMERIC;
    v_spice_stock NUMERIC;
    v_pouch_stock NUMERIC;
    v_carton_stock NUMERIC;
    v_finished_stock NUMERIC;

    v_raw_cost NUMERIC := 0;
    v_pkg_cost NUMERIC := 0;
    v_total_cost NUMERIC := 0;
    v_cost_per_packet NUMERIC := 0;
    v_yield_var_pct NUMERIC := 0;
    v_flour_var_pct NUMERIC := 0;
    v_oil_var_pct NUMERIC := 0;
    v_spice_var_pct NUMERIC := 0;
BEGIN
    -- 1. Fetch item references
    SELECT id, current_stock, weighted_avg_cost INTO v_flour_id, v_flour_stock, v_flour_wac FROM raw_materials WHERE code = 'RM-FLOUR' FOR UPDATE;
    SELECT id, current_stock, weighted_avg_cost INTO v_oil_id, v_oil_stock, v_oil_wac FROM raw_materials WHERE code = 'RM-OIL' FOR UPDATE;
    SELECT id, current_stock, weighted_avg_cost INTO v_spice_id, v_spice_stock, v_spice_wac FROM raw_materials WHERE code = 'RM-SPICE' FOR UPDATE;
    SELECT id, current_stock, standard_cost INTO v_pouch_id, v_pouch_stock, v_pouch_rate FROM packaging_materials WHERE code = 'PKG-POUCH-200G' FOR UPDATE;
    SELECT id, current_stock, standard_cost INTO v_carton_id, v_carton_stock, v_carton_rate FROM packaging_materials WHERE code = 'PKG-CARTON' FOR UPDATE;
    SELECT current_stock INTO v_finished_stock FROM products WHERE id = p_product_id FOR UPDATE;

    -- 2. Verify stock sufficiency
    IF v_flour_stock < p_flour_actual_qty THEN RAISE EXCEPTION 'Insufficient Flour stock'; END IF;
    IF v_oil_stock < p_oil_actual_qty THEN RAISE EXCEPTION 'Insufficient Oil stock'; END IF;
    IF v_spice_stock < p_spice_actual_qty THEN RAISE EXCEPTION 'Insufficient Spice stock'; END IF;
    IF v_pouch_stock < (p_actual_good_output + p_damaged_pouches) THEN RAISE EXCEPTION 'Insufficient Pouches stock'; END IF;
    IF v_carton_stock < p_cartons_used THEN RAISE EXCEPTION 'Insufficient Cartons stock'; END IF;

    -- 3. Calculate Variances
    -- Yield: ((Actual - 200) / 200) * 100
    v_yield_var_pct := ((p_actual_good_output - 200.0) / 200.0) * 100.0;
    v_flour_var_pct := ((p_flour_actual_qty - 40.0) / 40.0) * 100.0;
    v_oil_var_pct := ((p_oil_actual_qty - 10.0) / 10.0) * 100.0;
    v_spice_var_pct := ((p_spice_actual_qty - 1.2) / 1.2) * 100.0;

    -- 4. Calculate Costs
    v_raw_cost := (p_flour_actual_qty * v_flour_wac) + (p_oil_actual_qty * v_oil_wac) + (p_spice_actual_qty * v_spice_wac);
    v_pkg_cost := ((p_actual_good_output + p_damaged_pouches) * v_pouch_rate) + (p_cartons_used * v_carton_rate);
    v_total_cost := v_raw_cost + v_pkg_cost + p_labour_cost + p_power_gas_cost;
    IF p_actual_good_output > 0 THEN
        v_cost_per_packet := v_total_cost / p_actual_good_output;
    END IF;

    -- 5. Insert Production Run
    INSERT INTO production_runs (
        run_number, product_id, bom_header_id, batch_size, expected_output,
        actual_good_output, damaged_pouches, cartons_used, yield_variance_pct, is_yield_flagged,
        labour_cost, power_gas_cost, raw_material_cost, packaging_cost,
        total_production_cost, cost_per_packet, supervisor_id
    ) VALUES (
        p_run_number, p_product_id, p_bom_header_id, 200, 200,
        p_actual_good_output, p_damaged_pouches, p_cartons_used, v_yield_var_pct, (ABS(v_yield_var_pct) > 3.0),
        p_labour_cost, p_power_gas_cost, v_raw_cost, v_pkg_cost,
        v_total_cost, v_cost_per_packet, p_supervisor_id
    ) RETURNING id INTO v_run_id;

    -- 6. Insert Material Issues & Update Stocks
    -- Flour
    UPDATE raw_materials SET current_stock = current_stock - p_flour_actual_qty WHERE id = v_flour_id;
    INSERT INTO stock_ledger (transaction_id, transaction_type, item_type, item_id, item_name, quantity_in, quantity_out, unit, unit_rate, total_value, resulting_balance, reference_document, created_by)
    VALUES (p_run_number, 'PRODUCTION_ISSUE', 'RAW_MATERIAL', v_flour_id, 'Flour', 0, p_flour_actual_qty, 'kg', v_flour_wac, (p_flour_actual_qty * v_flour_wac), (v_flour_stock - p_flour_actual_qty), 'Prod Run ' || p_run_number, p_supervisor_id);

    -- Oil
    UPDATE raw_materials SET current_stock = current_stock - p_oil_actual_qty WHERE id = v_oil_id;
    INSERT INTO stock_ledger (transaction_id, transaction_type, item_type, item_id, item_name, quantity_in, quantity_out, unit, unit_rate, total_value, resulting_balance, reference_document, created_by)
    VALUES (p_run_number, 'PRODUCTION_ISSUE', 'RAW_MATERIAL', v_oil_id, 'Cooking Oil', 0, p_oil_actual_qty, 'litres', v_oil_wac, (p_oil_actual_qty * v_oil_wac), (v_oil_stock - p_oil_actual_qty), 'Prod Run ' || p_run_number, p_supervisor_id);

    -- Spice Mix
    UPDATE raw_materials SET current_stock = current_stock - p_spice_actual_qty WHERE id = v_spice_id;
    INSERT INTO stock_ledger (transaction_id, transaction_type, item_type, item_id, item_name, quantity_in, quantity_out, unit, unit_rate, total_value, resulting_balance, reference_document, created_by)
    VALUES (p_run_number, 'PRODUCTION_ISSUE', 'RAW_MATERIAL', v_spice_id, 'Salt & Spice Mix', 0, p_spice_actual_qty, 'kg', v_spice_wac, (p_spice_actual_qty * v_spice_wac), (v_spice_stock - p_spice_actual_qty), 'Prod Run ' || p_run_number, p_supervisor_id);

    -- Pouches (Good + Damaged)
    UPDATE packaging_materials SET current_stock = current_stock - (p_actual_good_output + p_damaged_pouches) WHERE id = v_pouch_id;
    INSERT INTO stock_ledger (transaction_id, transaction_type, item_type, item_id, item_name, quantity_in, quantity_out, unit, unit_rate, total_value, resulting_balance, reference_document, created_by)
    VALUES (p_run_number, 'PRODUCTION_ISSUE', 'PACKAGING', v_pouch_id, '200g Pouch', 0, (p_actual_good_output + p_damaged_pouches), 'pieces', v_pouch_rate, ((p_actual_good_output + p_damaged_pouches) * v_pouch_rate), (v_pouch_stock - (p_actual_good_output + p_damaged_pouches)), 'Prod Run ' || p_run_number, p_supervisor_id);

    -- Cartons
    UPDATE packaging_materials SET current_stock = current_stock - p_cartons_used WHERE id = v_carton_id;
    INSERT INTO stock_ledger (transaction_id, transaction_type, item_type, item_id, item_name, quantity_in, quantity_out, unit, unit_rate, total_value, resulting_balance, reference_document, created_by)
    VALUES (p_run_number, 'PRODUCTION_ISSUE', 'PACKAGING', v_carton_id, 'Carton', 0, p_cartons_used, 'pieces', v_carton_rate, (p_cartons_used * v_carton_rate), (v_carton_stock - p_cartons_used), 'Prod Run ' || p_run_number, p_supervisor_id);

    -- Finished Goods Receipt
    UPDATE products SET current_stock = current_stock + p_actual_good_output WHERE id = p_product_id;
    INSERT INTO stock_ledger (transaction_id, transaction_type, item_type, item_id, item_name, quantity_in, quantity_out, unit, unit_rate, total_value, resulting_balance, reference_document, created_by)
    VALUES (p_run_number, 'PRODUCTION_RECEIPT', 'FINISHED_GOODS', p_product_id, 'Murukku 200 g', p_actual_good_output, 0, 'packets', v_cost_per_packet, (p_actual_good_output * v_cost_per_packet), (v_finished_stock + p_actual_good_output), 'Prod Run ' || p_run_number, p_supervisor_id);

    RETURN jsonb_build_object(
        'success', true,
        'run_id', v_run_id,
        'yield_variance_pct', v_yield_var_pct,
        'oil_variance_pct', v_oil_var_pct,
        'cost_per_packet', v_cost_per_packet,
        'new_finished_stock', (v_finished_stock + p_actual_good_output)
    );
END;
$$ LANGUAGE plpgsql;
