import { pool } from './db.mjs';

const num = (v, fallback = 0) => (v === null || v === undefined ? fallback : Number(v));
const isoDate = (v) => {
  if (!v) return '';
  if (typeof v === 'string') return v.slice(0, 10);
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  return String(v).slice(0, 10);
};
const isoTs = (v) => {
  if (!v) return new Date().toISOString();
  if (v instanceof Date) return v.toISOString();
  return String(v);
};

export async function fetchAppState(user, db = pool) {
  const isSalesman = user?.role === 'SALESMAN';

  const [
    profilesRes,
    customersRes,
    suppliersRes,
    rawMaterialsRes,
    packagingRes,
    productsRes,
    bomHeadersRes,
    bomItemsRes,
    purchasesRes,
    purchaseItemsRes,
    prodRunsRes,
    prodIssuesRes,
    ordersRes,
    orderItemsRes,
    invoicesRes,
    invoiceItemsRes,
    creditNotesRes,
    dispatchesRes,
    ledgerRes,
    paymentsRes,
    paymentAllocsRes,
    auditLogsRes,
    benchmarkLogsRes,
  ] = await Promise.all([
    db.query('SELECT id, email, full_name, role, phone FROM profiles ORDER BY created_at ASC'),
    isSalesman
      ? db.query('SELECT * FROM customers WHERE assigned_salesman_id = $1 ORDER BY code ASC', [user.id])
      : db.query('SELECT * FROM customers ORDER BY code ASC'),
    db.query('SELECT * FROM suppliers ORDER BY code ASC'),
    db.query('SELECT * FROM raw_materials ORDER BY code ASC'),
    db.query('SELECT * FROM packaging_materials ORDER BY code ASC'),
    db.query('SELECT * FROM products ORDER BY code ASC'),
    db.query('SELECT * FROM bom_headers WHERE is_active = TRUE ORDER BY created_at DESC LIMIT 1'),
    db.query('SELECT * FROM bom_items ORDER BY created_at ASC'),
    db.query('SELECT * FROM purchases ORDER BY created_at DESC'),
    db.query('SELECT * FROM purchase_items'),
    db.query('SELECT * FROM production_runs ORDER BY created_at DESC'),
    db.query('SELECT * FROM production_material_issues'),
    isSalesman
      ? db.query('SELECT * FROM sales_orders WHERE salesman_id = $1 ORDER BY created_at DESC', [user.id])
      : db.query('SELECT * FROM sales_orders ORDER BY created_at DESC'),
    db.query('SELECT * FROM sales_order_items'),
    db.query('SELECT * FROM invoices ORDER BY created_at DESC'),
    db.query('SELECT * FROM invoice_items'),
    db.query('SELECT * FROM credit_notes ORDER BY created_at DESC'),
    db.query('SELECT * FROM dispatches ORDER BY created_at DESC'),
    db.query('SELECT * FROM stock_ledger ORDER BY created_at DESC, item_type ASC, id DESC'),
    db.query('SELECT * FROM payments ORDER BY created_at DESC'),
    db.query('SELECT * FROM payment_allocations'),
    db.query('SELECT * FROM audit_logs ORDER BY timestamp DESC, id DESC LIMIT 100'),
    db.query('SELECT message FROM benchmark_logs ORDER BY step_order ASC, id ASC'),
  ]);

  const profileMap = new Map(profilesRes.rows.map((p) => [p.id, p]));
  const customerMap = new Map(customersRes.rows.map((c) => [c.id, c]));
  const supplierMap = new Map(suppliersRes.rows.map((s) => [s.id, s]));
  const rmMap = new Map(rawMaterialsRes.rows.map((r) => [r.id, r]));
  const pkgMap = new Map(packagingRes.rows.map((p) => [p.id, p]));
  const productMap = new Map(productsRes.rows.map((p) => [p.id, p]));

  const allUsers = profilesRes.rows.map((p) => ({
    id: p.id,
    email: p.email,
    fullName: p.full_name,
    role: p.role,
    phone: p.phone || undefined,
  }));

  const customers = customersRes.rows.map((c) => ({
    id: c.id,
    code: c.code,
    name: c.name,
    contactPerson: c.contact_person || '',
    phone: c.phone,
    email: c.email || '',
    address: c.address,
    state: c.state,
    gstin: c.gstin || undefined,
    creditLimit: num(c.credit_limit),
    outstandingBalance: num(c.outstanding_balance),
    assignedSalesmanId: c.assigned_salesman_id || undefined,
  }));

  const suppliers = suppliersRes.rows.map((s) => ({
    id: s.id,
    code: s.code,
    name: s.name,
    contactPerson: s.contact_person || '',
    phone: s.phone,
    email: s.email || '',
    address: s.address,
    state: s.state,
    gstin: s.gstin || undefined,
  }));

  const rawMaterials = rawMaterialsRes.rows.map((r) => ({
    id: r.id,
    code: r.code,
    name: r.name,
    category: r.category,
    unit: r.unit,
    reorderLevel: num(r.reorder_level),
    currentStock: num(r.current_stock),
    weightedAvgCost: num(r.weighted_avg_cost),
  }));

  const packagingMaterials = packagingRes.rows.map((p) => ({
    id: p.id,
    code: p.code,
    name: p.name,
    type: p.type,
    unit: p.unit,
    capacityPackets: num(p.capacity_packets, 1),
    reorderLevel: num(p.reorder_level),
    currentStock: num(p.current_stock),
    standardCost: num(p.standard_cost),
  }));

  const products = productsRes.rows.map((p) => ({
    id: p.id,
    code: p.code,
    name: p.name,
    hsnCode: p.hsn_code,
    packSize: p.pack_size,
    unit: p.unit,
    sellingPrice: num(p.selling_price),
    standardCost: p.standard_cost !== null && p.standard_cost !== undefined ? num(p.standard_cost) : undefined,
    gstRate: num(p.gst_rate),
    currentStock: num(p.current_stock),
    reorderLevel: num(p.reorder_level),
    shelfLifeDays: p.shelf_life_days || 90,
  }));

  const bomRow = bomHeadersRes.rows[0];
  const bomProduct = bomRow ? productMap.get(bomRow.product_id) : undefined;
  const bom = {
    id: bomRow?.id || 'bom-default',
    productId: bomRow?.product_id || products[0]?.id || '',
    productName: bomProduct?.name || 'Traditional Murukku 200 g',
    version: bomRow?.version || 'v1.0',
    batchSizePackets: bomRow?.batch_size_packets || 200,
    expectedOutputPackets: bomRow?.expected_output_packets || 200,
    tolerancePct: num(bomRow?.tolerance_pct, 3),
    items: bomItemsRes.rows
      .filter((bi) => !bomRow || bi.bom_header_id === bomRow.id)
      .map((bi) => {
        const material =
          bi.item_type === 'RAW_MATERIAL' ? rmMap.get(bi.raw_material_id) : pkgMap.get(bi.packaging_material_id);
        return {
          id: bi.id,
          itemType: bi.item_type,
          materialId: bi.raw_material_id || bi.packaging_material_id,
          materialName: material?.name || 'Material',
          standardQty: num(bi.standard_qty),
          unit: bi.unit,
        };
      }),
  };

  const purchaseItemsByPurchase = new Map();
  for (const pi of purchaseItemsRes.rows) {
    const arr = purchaseItemsByPurchase.get(pi.purchase_id) || [];
    const mat = pi.item_type === 'RAW_MATERIAL' ? rmMap.get(pi.raw_material_id) : pkgMap.get(pi.packaging_material_id);
    arr.push({
      id: pi.id,
      itemType: pi.item_type,
      itemId: pi.raw_material_id || pi.packaging_material_id,
      itemName: mat?.name || 'Material',
      quantity: num(pi.quantity),
      unit: pi.unit,
      unitRate: num(pi.unit_rate),
      taxableAmount: num(pi.taxable_amount),
      gstRate: num(pi.gst_rate),
      totalAmount: num(pi.total_amount),
    });
    purchaseItemsByPurchase.set(pi.purchase_id, arr);
  }

  const purchases = purchasesRes.rows.map((p) => ({
    id: p.id,
    purchaseNumber: p.purchase_number,
    supplierId: p.supplier_id,
    supplierName: supplierMap.get(p.supplier_id)?.name || 'Supplier',
    purchaseDate: isoDate(p.purchase_date),
    taxableAmount: num(p.taxable_amount),
    gstAmount: num(p.gst_amount),
    grandTotal: num(p.grand_total),
    status: p.status,
    createdBy: profileMap.get(p.created_by)?.full_name || 'System',
    items: purchaseItemsByPurchase.get(p.id) || [],
  }));

  const issuesByRun = new Map();
  for (const iss of prodIssuesRes.rows) {
    const arr = issuesByRun.get(iss.production_run_id) || [];
    const mat = iss.item_type === 'RAW_MATERIAL' ? rmMap.get(iss.raw_material_id) : pkgMap.get(iss.packaging_material_id);
    arr.push({
      id: iss.id,
      itemType: iss.item_type,
      itemId: iss.raw_material_id || iss.packaging_material_id,
      itemName: mat?.name || 'Material',
      plannedQty: num(iss.planned_qty),
      actualQty: num(iss.actual_qty),
      unit: iss.unit,
      unitCost: num(iss.unit_cost),
      totalCost: num(iss.total_cost),
      varianceQty: num(iss.variance_qty),
      variancePct: num(iss.variance_pct),
      isFlagged: Boolean(iss.is_flagged),
    });
    issuesByRun.set(iss.production_run_id, arr);
  }

  const productionRuns = prodRunsRes.rows.map((r) => ({
    id: r.id,
    runNumber: r.run_number,
    batchNumber: r.batch_number || `BN-${r.run_number}`,
    productId: r.product_id,
    productName: productMap.get(r.product_id)?.name || 'Traditional Murukku 200 g',
    productionDate: isoDate(r.production_date),
    expiryDate: isoDate(r.expiry_date) || isoDate(r.production_date),
    batchSize: r.batch_size,
    expectedOutput: r.expected_output,
    actualGoodOutput: r.actual_good_output,
    damagedPouches: r.damaged_pouches || 0,
    cartonsUsed: r.cartons_used || 0,
    yieldVariancePct: num(r.yield_variance_pct),
    isYieldFlagged: Boolean(r.is_yield_flagged),
    labourCost: num(r.labour_cost),
    powerGasCost: num(r.power_gas_cost),
    rawMaterialCost: num(r.raw_material_cost),
    packagingCost: num(r.packaging_cost),
    totalProductionCost: num(r.total_production_cost),
    costPerPacket: num(r.cost_per_packet),
    supervisorName: profileMap.get(r.supervisor_id)?.full_name || 'Production Supervisor',
    status: r.status,
    materialIssues: issuesByRun.get(r.id) || [],
  }));

  const invByOrder = new Map(invoicesRes.rows.map((i) => [i.order_id, i]));
  const dspByOrder = new Map(dispatchesRes.rows.map((d) => [d.order_id, d]));

  const orderItemsByOrder = new Map();
  for (const oi of orderItemsRes.rows) {
    const arr = orderItemsByOrder.get(oi.order_id) || [];
    arr.push({
      id: oi.id,
      productId: oi.product_id,
      productName: productMap.get(oi.product_id)?.name || 'Product',
      quantity: oi.quantity,
      unitPrice: num(oi.unit_price),
      gstRate: num(oi.gst_rate),
      taxableAmount: num(oi.taxable_amount),
      cgstAmount: num(oi.cgst_amount),
      sgstAmount: num(oi.sgst_amount),
      igstAmount: num(oi.igst_amount),
      totalAmount: num(oi.total_amount),
      fulfilledQty: oi.fulfilled_qty || 0,
    });
    orderItemsByOrder.set(oi.order_id, arr);
  }

  const salesOrders = ordersRes.rows.map((o) => {
    const cust = customerMap.get(o.customer_id);
    const inv = invByOrder.get(o.id);
    const dsp = dspByOrder.get(o.id);
    const state = cust?.state || 'Tamil Nadu';
    return {
      id: o.id,
      orderNumber: o.order_number,
      customerId: o.customer_id,
      customerName: cust?.name || 'Customer',
      customerState: state,
      customerGstin: cust?.gstin || undefined,
      salesmanId: o.salesman_id,
      salesmanName: profileMap.get(o.salesman_id)?.full_name || 'Salesman',
      orderDate: isoDate(o.order_date),
      status: o.status,
      taxableAmount: num(o.taxable_amount),
      cgstAmount: num(o.cgst_amount),
      sgstAmount: num(o.sgst_amount),
      igstAmount: num(o.igst_amount),
      totalAmount: num(o.total_amount),
      isInterstate: state.trim().toLowerCase() !== 'tamil nadu',
      notes: o.notes || undefined,
      items: orderItemsByOrder.get(o.id) || [],
      invoiceId: inv?.id,
      invoiceNumber: inv?.invoice_number,
      dispatchId: dsp?.id,
      dispatchNumber: dsp?.dispatch_number,
      rejectionReason: o.rejection_reason || undefined,
    };
  });

  const orderMap = new Map(ordersRes.rows.map((o) => [o.id, o]));
  const invItemsByInv = new Map();
  for (const ii of invoiceItemsRes.rows) {
    const arr = invItemsByInv.get(ii.invoice_id) || [];
    arr.push({
      id: ii.id,
      productId: ii.product_id,
      productName: productMap.get(ii.product_id)?.name || 'Product',
      hsnCode: ii.hsn_code,
      quantity: ii.quantity,
      unitPrice: num(ii.unit_price),
      taxableAmount: num(ii.taxable_amount),
      gstRate: num(ii.gst_rate),
      cgstRate: num(ii.cgst_rate),
      cgstAmount: num(ii.cgst_amount),
      sgstRate: num(ii.sgst_rate),
      sgstAmount: num(ii.sgst_amount),
      igstRate: num(ii.igst_rate),
      igstAmount: num(ii.igst_amount),
      totalAmount: num(ii.total_amount),
      batchNumber: ii.batch_number || undefined,
      expiryDate: ii.expiry_date ? isoDate(ii.expiry_date) : undefined,
    });
    invItemsByInv.set(ii.invoice_id, arr);
  }

  const invoices = invoicesRes.rows
    .filter((inv) => !isSalesman || customerMap.has(inv.customer_id))
    .map((inv) => {
      const cust = customerMap.get(inv.customer_id);
      const ord = orderMap.get(inv.order_id);
      return {
        id: inv.id,
        invoiceNumber: inv.invoice_number,
        orderId: inv.order_id || undefined,
        orderNumber: ord?.order_number,
        customerId: inv.customer_id,
        customerName: cust?.name || 'Customer',
        customerAddress: cust?.address || '',
        customerGstin: cust?.gstin || undefined,
        customerState: cust?.state || inv.place_of_supply,
        financialYear: inv.financial_year,
        invoiceDate: isoDate(inv.invoice_date),
        placeOfSupply: inv.place_of_supply,
        isInterstate: Boolean(inv.is_interstate),
        taxableAmount: num(inv.taxable_amount),
        cgstAmount: num(inv.cgst_amount),
        sgstAmount: num(inv.sgst_amount),
        igstAmount: num(inv.igst_amount),
        grandTotal: num(inv.grand_total),
        paidAmount: num(inv.paid_amount),
        balanceAmount: num(inv.balance_amount),
        status: inv.status,
        creditNoteId: inv.credit_note_id || undefined,
        creditNoteNumber: inv.credit_note_number || undefined,
        cancellationReason: inv.cancellation_reason || undefined,
        items: invItemsByInv.get(inv.id) || [],
      };
    });

  const creditNotes = creditNotesRes.rows.map((cn) => ({
    id: cn.id,
    creditNoteNumber: cn.credit_note_number,
    invoiceId: cn.invoice_id,
    invoiceNumber: cn.invoice_number,
    customerId: cn.customer_id,
    customerName: cn.customer_name,
    creditNoteDate: isoDate(cn.credit_note_date),
    taxableAmount: num(cn.taxable_amount),
    cgstAmount: num(cn.cgst_amount),
    sgstAmount: num(cn.sgst_amount),
    igstAmount: num(cn.igst_amount),
    grandTotal: num(cn.grand_total),
    reason: cn.reason,
    createdByName: profileMap.get(cn.created_by)?.full_name || 'Admin',
    stockRestored: Boolean(cn.stock_restored),
  }));

  const invById = new Map(invoicesRes.rows.map((i) => [i.id, i]));
  const dispatchRecords = dispatchesRes.rows.map((d) => {
    const ord = orderMap.get(d.order_id);
    const inv = invById.get(d.invoice_id);
    const cust = ord ? customerMap.get(ord.customer_id) : undefined;
    const qty = (orderItemsByOrder.get(d.order_id) || []).reduce((acc, it) => acc + it.quantity, 0);
    return {
      id: d.id,
      dispatchNumber: d.dispatch_number,
      orderId: d.order_id,
      orderNumber: ord?.order_number || '',
      invoiceId: d.invoice_id,
      invoiceNumber: inv?.invoice_number || '',
      customerId: ord?.customer_id || '',
      customerName: cust?.name || '',
      dispatchDate: isoDate(d.dispatch_date),
      quantityDispatched: qty,
      vehicleNumber: d.vehicle_number || undefined,
      driverName: d.driver_name || undefined,
      transporterName: d.transporter_name || undefined,
      batchNumber: d.batch_number || undefined,
      status: d.status === 'DELIVERED' ? 'Delivered' : d.status === 'RETURNED' ? 'Returned' : 'Dispatched',
    };
  });

  const stockLedger = ledgerRes.rows.map((l) => ({
    id: l.id,
    transactionId: l.transaction_id,
    transactionType: l.transaction_type,
    itemType: l.item_type,
    itemId: l.item_id,
    itemName: l.item_name,
    batchNumber: l.batch_number || undefined,
    qtyIn: num(l.quantity_in),
    qtyOut: num(l.quantity_out),
    unit: l.unit,
    unitRate: num(l.unit_rate),
    totalValue: num(l.total_value),
    resultingBalance: num(l.resulting_balance),
    referenceDocument: l.reference_document,
    createdByName: profileMap.get(l.created_by)?.full_name || 'System Initializer',
    createdAt: isoTs(l.created_at),
  }));

  const allocsByPay = new Map();
  for (const a of paymentAllocsRes.rows) {
    const arr = allocsByPay.get(a.payment_id) || [];
    arr.push({
      id: a.id,
      paymentId: a.payment_id,
      invoiceId: a.invoice_id,
      invoiceNumber: invById.get(a.invoice_id)?.invoice_number || '',
      allocatedAmount: num(a.allocated_amount),
    });
    allocsByPay.set(a.payment_id, arr);
  }

  const payments = paymentsRes.rows.map((p) => ({
    id: p.id,
    paymentNumber: p.payment_number,
    customerId: p.customer_id,
    customerName: customerMap.get(p.customer_id)?.name || 'Customer',
    paymentDate: isoDate(p.payment_date),
    amount: num(p.amount),
    paymentMode: p.payment_mode,
    referenceNumber: p.reference_number || '',
    notes: p.notes || undefined,
    createdByName: profileMap.get(p.created_by)?.full_name || 'Admin',
    allocations: allocsByPay.get(p.id) || [],
  }));

  const auditLogs = auditLogsRes.rows.map((log) => ({
    id: log.id,
    entityName: log.entity_name,
    entityId: log.entity_id,
    action: log.action,
    description: log.new_values?.description || JSON.stringify(log.new_values || {}),
    performedByName: profileMap.get(log.performed_by)?.full_name || 'System Initializer',
    timestamp: isoTs(log.timestamp),
  }));

  const benchmarkLogs = benchmarkLogsRes.rows.map((r) => r.message);

  return {
    allUsers,
    customers,
    suppliers,
    rawMaterials,
    packagingMaterials,
    products,
    bom,
    purchases,
    productionRuns,
    salesOrders,
    invoices,
    creditNotes,
    dispatchRecords,
    stockLedger,
    payments,
    auditLogs,
    benchmarkLogs,
  };
}
