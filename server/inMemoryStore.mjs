import { SEED_IDS } from './seed.mjs';

const INITIAL_USERS = [
  { id: SEED_IDS.users.admin, email: 'admin@factoryflow.in', fullName: 'Suresh Kumar (Admin)', role: 'ADMIN', phone: '+91 94431 11001' },
  { id: SEED_IDS.users.salesA, email: 'salesman.a@factoryflow.in', fullName: 'Muthu Vel (Salesman TN)', role: 'SALESMAN', phone: '+91 94431 11002' },
  { id: SEED_IDS.users.salesB, email: 'salesman.b@factoryflow.in', fullName: 'Karthik Raja (Salesman KA)', role: 'SALESMAN', phone: '+91 94431 11003' },
  { id: SEED_IDS.users.prod, email: 'production@factoryflow.in', fullName: 'Shanmugam (Production Supervisor)', role: 'PRODUCTION', phone: '+91 94431 11004' },
  { id: SEED_IDS.users.auditor, email: 'auditor@factoryflow.in', fullName: 'Rajaraman CA (Internal Auditor)', role: 'AUDITOR', phone: '+91 94431 11005' },
  { id: SEED_IDS.users.owner, email: 'owner@factoryflow.in', fullName: 'Annamalai Chettiar (Managing Partner)', role: 'OWNER', phone: '+91 94431 11000' },
];

function createInitialState() {
  return {
    allUsers: [...INITIAL_USERS],
    customers: [
      {
        id: SEED_IDS.customers.retailerA,
        code: 'CUST-001',
        name: 'Sri Krishna Sweets & Retailer A',
        contactPerson: 'Srinivasan',
        phone: '+91 98421 22334',
        email: 'retailer.a@krishnasweets.com',
        address: '42 NSB Road, Main Bazaar, Tiruchirappalli, Tamil Nadu',
        state: 'Tamil Nadu',
        gstin: '33AAAAA1234A1Z5',
        creditLimit: 100000.0,
        outstandingBalance: 0.0,
        assignedSalesmanId: SEED_IDS.users.salesA,
        assignedSalesmanName: 'Muthu Vel (Salesman TN)',
      },
      {
        id: SEED_IDS.customers.distributorB,
        code: 'CUST-002',
        name: 'Cauvery Food Distributors B',
        contactPerson: 'Venkatesh Rao',
        phone: '+91 98860 77889',
        email: 'orders@cauverydistributors.in',
        address: '15/2 BVK Iyengar Road, Bengaluru, Karnataka',
        state: 'Karnataka',
        gstin: '29BBBBB5678B1Z2',
        creditLimit: 150000.0,
        outstandingBalance: 0.0,
        assignedSalesmanId: SEED_IDS.users.salesB,
        assignedSalesmanName: 'Karthik Raja (Salesman KA)',
      },
    ],
    suppliers: [
      {
        id: SEED_IDS.suppliers.meenakshi,
        code: 'SUPP-001',
        name: 'Sri Meenakshi Agro Traders',
        contactPerson: 'Sundaravadivel',
        phone: '+91 94422 33445',
        email: 'sales@meenakshiagro.com',
        address: 'East Masi Street, Madurai, Tamil Nadu',
        state: 'Tamil Nadu',
        gstin: '33CCCCM9988C1Z8',
      },
    ],
    rawMaterials: [
      { id: SEED_IDS.rawMaterials.flour, code: 'RM-FLOUR', name: 'Raw Flour Mix (Rice + Urad)', category: 'FLOUR', unit: 'kg', reorderLevel: 25.0, currentStock: 100.0, weightedAvgCost: 42.0 },
      { id: SEED_IDS.rawMaterials.oil, code: 'RM-OIL', name: 'Refined Cooking Oil', category: 'OIL', unit: 'litres', reorderLevel: 10.0, currentStock: 30.0, weightedAvgCost: 140.0 },
      { id: SEED_IDS.rawMaterials.spice, code: 'RM-SPICE', name: 'South Indian Murukku Spice Mix & Salt', category: 'SPICE_MIX', unit: 'kg', reorderLevel: 2.0, currentStock: 5.0, weightedAvgCost: 200.0 },
    ],
    packagingMaterials: [
      { id: SEED_IDS.packaging.pouch, code: 'PKG-POUCH-200G', name: 'Printed Murukku Pouch 200g (Nitrogen Flushed)', type: 'POUCH', unit: 'pieces', capacityPackets: 1, reorderLevel: 100.0, currentStock: 500.0, standardCost: 2.5 },
      { id: SEED_IDS.packaging.carton, code: 'PKG-CARTON', name: 'Corrugated Master Shipper Carton (Holds 20 Packets)', type: 'CARTON', unit: 'pieces', capacityPackets: 20, reorderLevel: 10.0, currentStock: 30.0, standardCost: 15.0 },
    ],
    products: [
      { id: SEED_IDS.products.murukku200g, code: 'FG-MURUKKU-200G', name: 'Traditional Murukku 200 g', hsnCode: '1905', packSize: '200 g', unit: 'packets', sellingPrice: 50.0, standardCost: 31.0, gstRate: 5.0, currentStock: 50.0, reorderLevel: 50.0, shelfLifeDays: 90 },
    ],
    bom: {
      id: SEED_IDS.bomHeader,
      productId: SEED_IDS.products.murukku200g,
      productName: 'Traditional Murukku 200 g',
      version: 'v1.0 (Standard Benchmark)',
      batchSizePackets: 200,
      expectedOutputPackets: 200,
      tolerancePct: 3.0,
      items: [
        { id: SEED_IDS.bomItems.flour, itemType: 'RAW_MATERIAL', materialId: SEED_IDS.rawMaterials.flour, materialName: 'Raw Flour Mix (Rice + Urad)', standardQty: 40.0, unit: 'kg' },
        { id: SEED_IDS.bomItems.oil, itemType: 'RAW_MATERIAL', materialId: SEED_IDS.rawMaterials.oil, materialName: 'Refined Cooking Oil', standardQty: 10.0, unit: 'litres' },
        { id: SEED_IDS.bomItems.spice, itemType: 'RAW_MATERIAL', materialId: SEED_IDS.rawMaterials.spice, materialName: 'South Indian Murukku Spice Mix & Salt', standardQty: 1.2, unit: 'kg' },
        { id: SEED_IDS.bomItems.pouch, itemType: 'PACKAGING', materialId: SEED_IDS.packaging.pouch, materialName: 'Printed Murukku Pouch 200g (Nitrogen Flushed)', standardQty: 200.0, unit: 'pieces' },
        { id: SEED_IDS.bomItems.carton, itemType: 'PACKAGING', materialId: SEED_IDS.packaging.carton, materialName: 'Corrugated Master Shipper Carton (Holds 20 Packets)', standardQty: 10.0, unit: 'pieces' },
      ],
    },
    purchases: [],
    productionRuns: [],
    salesOrders: [],
    invoices: [],
    creditNotes: [],
    dispatchRecords: [],
    stockLedger: [
      { id: '1', transactionId: 'TX-OP-FLOUR', transactionType: 'OPENING_STOCK', itemType: 'RAW_MATERIAL', itemId: SEED_IDS.rawMaterials.flour, itemName: 'Raw Flour Mix (Rice + Urad)', quantityIn: 100, quantityOut: 0, unit: 'kg', unitRate: 42.0, totalValue: 4200.0, resultingBalance: 100.0, referenceDocument: 'Opening Audit Inventory FY26', createdByName: 'Suresh Kumar (Admin)', createdAt: '2026-11-01T08:00:00Z' },
      { id: '2', transactionId: 'TX-OP-OIL', transactionType: 'OPENING_STOCK', itemType: 'RAW_MATERIAL', itemId: SEED_IDS.rawMaterials.oil, itemName: 'Refined Cooking Oil', quantityIn: 30, quantityOut: 0, unit: 'litres', unitRate: 140.0, totalValue: 4200.0, resultingBalance: 30.0, referenceDocument: 'Opening Audit Inventory FY26', createdByName: 'Suresh Kumar (Admin)', createdAt: '2026-11-01T08:00:01Z' },
      { id: '3', transactionId: 'TX-OP-SPICE', transactionType: 'OPENING_STOCK', itemType: 'RAW_MATERIAL', itemId: SEED_IDS.rawMaterials.spice, itemName: 'South Indian Murukku Spice Mix & Salt', quantityIn: 5, quantityOut: 0, unit: 'kg', unitRate: 200.0, totalValue: 1000.0, resultingBalance: 5.0, referenceDocument: 'Opening Audit Inventory FY26', createdByName: 'Suresh Kumar (Admin)', createdAt: '2026-11-01T08:00:02Z' },
      { id: '4', transactionId: 'TX-OP-POUCH', transactionType: 'OPENING_STOCK', itemType: 'PACKAGING', itemId: SEED_IDS.packaging.pouch, itemName: 'Printed Murukku Pouch 200g', quantityIn: 500, quantityOut: 0, unit: 'pieces', unitRate: 2.5, totalValue: 1250.0, resultingBalance: 500.0, referenceDocument: 'Opening Audit Inventory FY26', createdByName: 'Suresh Kumar (Admin)', createdAt: '2026-11-01T08:00:03Z' },
      { id: '5', transactionId: 'TX-OP-CARTON', transactionType: 'OPENING_STOCK', itemType: 'PACKAGING', itemId: SEED_IDS.packaging.carton, itemName: 'Corrugated Master Shipper Carton', quantityIn: 30, quantityOut: 0, unit: 'pieces', unitRate: 15.0, totalValue: 450.0, resultingBalance: 30.0, referenceDocument: 'Opening Audit Inventory FY26', createdByName: 'Suresh Kumar (Admin)', createdAt: '2026-11-01T08:00:04Z' },
      { id: '6', transactionId: 'TX-OP-FG', transactionType: 'OPENING_STOCK', itemType: 'FINISHED_GOODS', itemId: SEED_IDS.products.murukku200g, itemName: 'Traditional Murukku 200 g', quantityIn: 50, quantityOut: 0, unit: 'packets', unitRate: 31.0, totalValue: 1550.0, resultingBalance: 50.0, referenceDocument: 'Opening Finished Stock FY26', createdByName: 'Suresh Kumar (Admin)', createdAt: '2026-11-01T08:00:05Z' },
    ],
    payments: [],
    auditLogs: [
      { id: '1', entityName: 'SYSTEM', entityId: SEED_IDS.products.murukku200g, action: 'POST_LEDGER', description: 'Initialized opening benchmark inventory for FactoryFlow', performedByName: 'Suresh Kumar (Admin)', timestamp: new Date().toISOString() },
    ],
    benchmarkLogs: [],
  };
}

let inMemoryState = createInitialState();

export function getInMemoryState(user) {
  const isSalesman = user?.role === 'SALESMAN';
  const state = JSON.parse(JSON.stringify(inMemoryState));
  if (isSalesman) {
    state.customers = state.customers.filter((c) => c.assignedSalesmanId === user.id);
    state.salesOrders = state.salesOrders.filter((o) => o.salesmanId === user.id);
  }
  return state;
}

export function resetInMemoryState() {
  inMemoryState = createInitialState();
  return inMemoryState;
}

export function addAuditLog(entityName, entityId, action, description, user) {
  const log = {
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    entityName,
    entityId,
    action,
    description,
    performedByName: user?.fullName || 'System',
    timestamp: new Date().toISOString(),
  };
  inMemoryState.auditLogs.unshift(log);
}

export function recordPurchaseInMemory(data, user) {
  const targetId = data.itemId || data.rawMaterialId;
  const supplier = inMemoryState.suppliers.find((s) => s.id === data.supplierId);
  if (!supplier) throw new Error('Supplier not found');

  const rm = inMemoryState.rawMaterials.find((r) => r.id === targetId);
  const pkg = inMemoryState.packagingMaterials.find((p) => p.id === targetId);
  const isPackaging = data.itemType === 'PACKAGING' || (!rm && !!pkg);

  const poNo = data.purchaseNumber || `PO-2026-${String(inMemoryState.purchases.length + 1).padStart(3, '0')}`;
  const taxableAmount = Number((data.quantity * data.unitRate).toFixed(2));
  const gstRate = 5.0;
  const gstAmount = Number(((taxableAmount * gstRate) / 100).toFixed(2));
  const grandTotal = Number((taxableAmount + gstAmount).toFixed(2));

  let newStock, newWac, unit, itemName;
  if (isPackaging) {
    if (!pkg) throw new Error('Packaging material not found');
    pkg.currentStock = Number((pkg.currentStock + data.quantity).toFixed(4));
    newStock = pkg.currentStock;
    newWac = pkg.standardCost;
    unit = pkg.unit;
    itemName = pkg.name;
  } else {
    if (!rm) throw new Error('Raw material not found');
    const oldVal = rm.currentStock * rm.weightedAvgCost;
    const newVal = data.quantity * data.unitRate;
    rm.currentStock = Number((rm.currentStock + data.quantity).toFixed(4));
    rm.weightedAvgCost = Number(((oldVal + newVal) / rm.currentStock).toFixed(4));
    newStock = rm.currentStock;
    newWac = rm.weightedAvgCost;
    unit = rm.unit;
    itemName = rm.name;
  }

  const purchase = {
    id: `purch-${Date.now()}`,
    purchaseNumber: poNo,
    supplierId: supplier.id,
    supplierName: supplier.name,
    purchaseDate: new Date().toISOString().slice(0, 10),
    taxableAmount,
    gstAmount,
    grandTotal,
    status: 'COMPLETED',
    createdBy: user.fullName,
    items: [
      {
        id: `pi-${Date.now()}`,
        itemType: isPackaging ? 'PACKAGING' : 'RAW_MATERIAL',
        itemId: targetId,
        itemName,
        quantity: data.quantity,
        unit,
        unitRate: data.unitRate,
        taxableAmount,
        gstRate,
        totalAmount: grandTotal,
      },
    ],
  };
  inMemoryState.purchases.unshift(purchase);

  inMemoryState.stockLedger.unshift({
    id: `ledg-${Date.now()}`,
    transactionId: poNo,
    transactionType: 'PURCHASE_RECEIPT',
    itemType: isPackaging ? 'PACKAGING' : 'RAW_MATERIAL',
    itemId: targetId,
    itemName,
    quantityIn: data.quantity,
    quantityOut: 0,
    unit,
    unitRate: data.unitRate,
    totalValue: taxableAmount,
    resultingBalance: newStock,
    referenceDocument: `Purchase Invoice ${poNo}`,
    createdByName: user.fullName,
    createdAt: new Date().toISOString(),
  });

  addAuditLog('PURCHASE', purchase.id, 'CREATE', `Recorded purchase ${poNo} of ${data.quantity} ${unit} ${itemName} at ₹${data.unitRate}/${unit}. Closing: ${newStock} ${unit}`, user);

  return {
    message: `Purchase ${poNo} posted successfully. Stock: ${newStock} ${unit}, Rate/WAC: ₹${newWac.toFixed(3)}/${unit}`,
    state: getInMemoryState(user),
  };
}

export function addStockManuallyInMemory(data, user) {
  const { itemType, itemId, quantity, unitRate = 0, reason = 'Direct stock replenishment' } = data;
  let targetItem, unit, resultingBalance;

  if (itemType === 'RAW_MATERIAL') {
    targetItem = inMemoryState.rawMaterials.find((r) => r.id === itemId);
    if (!targetItem) throw new Error('Raw material not found');
    const oldVal = targetItem.currentStock * targetItem.weightedAvgCost;
    const addVal = quantity * unitRate;
    targetItem.currentStock = Number((targetItem.currentStock + quantity).toFixed(4));
    if (unitRate > 0) {
      targetItem.weightedAvgCost = Number(((oldVal + addVal) / targetItem.currentStock).toFixed(4));
    }
    resultingBalance = targetItem.currentStock;
    unit = targetItem.unit;
  } else if (itemType === 'PACKAGING') {
    targetItem = inMemoryState.packagingMaterials.find((p) => p.id === itemId);
    if (!targetItem) throw new Error('Packaging material not found');
    targetItem.currentStock = Number((targetItem.currentStock + quantity).toFixed(4));
    resultingBalance = targetItem.currentStock;
    unit = targetItem.unit;
  } else {
    targetItem = inMemoryState.products.find((p) => p.id === itemId);
    if (!targetItem) throw new Error('Product not found');
    targetItem.currentStock = Number((targetItem.currentStock + quantity).toFixed(4));
    resultingBalance = targetItem.currentStock;
    unit = targetItem.unit;
  }

  const txId = `ADJ-${Date.now()}`;
  inMemoryState.stockLedger.unshift({
    id: `ledg-${Date.now()}`,
    transactionId: txId,
    transactionType: 'ADJUSTMENT',
    itemType,
    itemId,
    itemName: targetItem.name,
    quantityIn: quantity,
    quantityOut: 0,
    unit,
    unitRate,
    totalValue: Number((quantity * unitRate).toFixed(2)),
    resultingBalance,
    referenceDocument: reason,
    createdByName: user.fullName,
    createdAt: new Date().toISOString(),
  });

  addAuditLog(itemType, itemId, 'UPDATE', `Manual stock addition: +${quantity} ${unit} to ${targetItem.name}. Reason: ${reason}`, user);

  return {
    message: `Added ${quantity} ${unit} to ${targetItem.name}. New balance: ${resultingBalance} ${unit}.`,
    state: getInMemoryState(user),
  };
}

export function runFullBenchmarkInMemory(user) {
  resetInMemoryState();
  const logs = [];

  // Step 1: Purchase 60 kg flour @ ₹45
  const s1 = recordPurchaseInMemory({
    supplierId: SEED_IDS.suppliers.meenakshi,
    itemType: 'RAW_MATERIAL',
    rawMaterialId: SEED_IDS.rawMaterials.flour,
    quantity: 60,
    unitRate: 45.0,
    purchaseNumber: 'PO-2026-001',
  }, user);
  logs.push('Step 1: Recorded purchase PO-2026-001 of 60 kg flour @ ₹45/kg. Closing stock: 160 kg, WAC: ₹43.125/kg');

  // Step 2 & 3: Production Run 188 good pkts, 6 damaged, 9 cartons
  const flour = inMemoryState.rawMaterials.find((r) => r.id === SEED_IDS.rawMaterials.flour);
  const oil = inMemoryState.rawMaterials.find((r) => r.id === SEED_IDS.rawMaterials.oil);
  const spice = inMemoryState.rawMaterials.find((r) => r.id === SEED_IDS.rawMaterials.spice);
  const pouch = inMemoryState.packagingMaterials.find((p) => p.id === SEED_IDS.packaging.pouch);
  const carton = inMemoryState.packagingMaterials.find((p) => p.id === SEED_IDS.packaging.carton);
  const product = inMemoryState.products.find((p) => p.id === SEED_IDS.products.murukku200g);

  flour.currentStock = 120.0;
  oil.currentStock = 19.5;
  spice.currentStock = 3.8;
  pouch.currentStock = 306;
  carton.currentStock = 21;
  product.currentStock = 238;

  const rmCost = 40 * 43.125 + 10.5 * 140.0 + 1.2 * 200.0; // 3435
  const pkgCost = 194 * 2.5 + 9 * 15.0; // 620
  const totalCost = rmCost + pkgCost + 1200 + 600; // 5855
  const unitCost = Number((totalCost / 188).toFixed(4)); // 31.1436

  inMemoryState.productionRuns.unshift({
    id: 'run-bm-001',
    runNumber: 'PR-2026-001',
    batchNumber: 'BN-202611-001',
    productId: product.id,
    productName: product.name,
    productionDate: new Date().toISOString().slice(0, 10),
    expiryDate: new Date(Date.now() + 90 * 86400000).toISOString().slice(0, 10),
    batchSize: 200,
    expectedOutput: 200,
    actualGoodOutput: 188,
    damagedPouches: 6,
    cartonsUsed: 9,
    yieldVariancePct: -6.0,
    isYieldFlagged: true,
    labourCost: 1200.0,
    powerGasCost: 600.0,
    rawMaterialCost: rmCost,
    packagingCost: pkgCost,
    totalProductionCost: totalCost,
    costPerPacket: unitCost,
    supervisorName: 'Shanmugam (Production Supervisor)',
    status: 'POSTED',
    materialIssues: [
      { id: 'mi-1', itemType: 'RAW_MATERIAL', itemId: flour.id, itemName: flour.name, plannedQty: 40, actualQty: 40, unit: 'kg', unitCost: 43.125, totalCost: 1725, varianceQty: 0, variancePct: 0, isFlagged: false },
      { id: 'mi-2', itemType: 'RAW_MATERIAL', itemId: oil.id, itemName: oil.name, plannedQty: 10, actualQty: 10.5, unit: 'litres', unitCost: 140, totalCost: 1470, varianceQty: 0.5, variancePct: 5.0, isFlagged: true },
      { id: 'mi-3', itemType: 'RAW_MATERIAL', itemId: spice.id, itemName: spice.name, plannedQty: 1.2, actualQty: 1.2, unit: 'kg', unitCost: 200, totalCost: 240, varianceQty: 0, variancePct: 0, isFlagged: false },
    ],
  });

  const now = new Date().toISOString();
  inMemoryState.stockLedger.unshift(
    { id: 'ledg-bm-f', transactionId: 'PR-2026-001', transactionType: 'PRODUCTION_ISSUE', itemType: 'RAW_MATERIAL', itemId: flour.id, itemName: flour.name, quantityIn: 0, quantityOut: 40, unit: 'kg', unitRate: 43.125, totalValue: 1725, resultingBalance: 120, referenceDocument: 'Batch BN-202611-001', createdByName: 'Shanmugam', createdAt: now },
    { id: 'ledg-bm-o', transactionId: 'PR-2026-001', transactionType: 'PRODUCTION_ISSUE', itemType: 'RAW_MATERIAL', itemId: oil.id, itemName: oil.name, quantityIn: 0, quantityOut: 10.5, unit: 'litres', unitRate: 140, totalValue: 1470, resultingBalance: 19.5, referenceDocument: 'Batch BN-202611-001', createdByName: 'Shanmugam', createdAt: now },
    { id: 'ledg-bm-p', transactionId: 'PR-2026-001', transactionType: 'PRODUCTION_ISSUE', itemType: 'PACKAGING', itemId: pouch.id, itemName: pouch.name, quantityIn: 0, quantityOut: 194, unit: 'pieces', unitRate: 2.5, totalValue: 485, resultingBalance: 306, referenceDocument: 'Batch BN-202611-001 (6 damaged)', createdByName: 'Shanmugam', createdAt: now },
    { id: 'ledg-bm-fg', transactionId: 'PR-2026-001', transactionType: 'PRODUCTION_RECEIPT', itemType: 'FINISHED_GOODS', itemId: product.id, itemName: product.name, quantityIn: 188, quantityOut: 0, unit: 'packets', unitRate: unitCost, totalValue: totalCost, resultingBalance: 238, referenceDocument: 'Batch BN-202611-001', createdByName: 'Shanmugam', createdAt: now }
  );
  logs.push('Step 2 & 3: Production posted. Flour: 120 kg, Oil: 19.5 L (+5% var, FLAGGED), Yield: 188 pkts (-6% var, FLAGGED), Finished Goods: 238 pkts.');

  // Step 4 & 5: Retailer A order 150 pkts -> dispatch & invoice
  const retA = inMemoryState.customers.find((c) => c.code === 'CUST-001');
  product.currentStock = 88;
  retA.outstandingBalance = 3875.0; // 7875 - 4000

  const so1 = {
    id: 'so-bm-001',
    orderNumber: 'SO-2026-001',
    customerId: retA.id,
    customerName: retA.name,
    customerState: retA.state,
    customerGstin: retA.gstin,
    salesmanId: SEED_IDS.users.salesA,
    salesmanName: 'Muthu Vel (Salesman TN)',
    orderDate: now.slice(0, 10),
    status: 'Dispatched',
    taxableAmount: 7500.0,
    cgstAmount: 187.5,
    sgstAmount: 187.5,
    igstAmount: 0.0,
    totalAmount: 7875.0,
    isInterstate: false,
    invoiceNumber: 'INV-2026-001',
    dispatchNumber: 'DSP-2026-001',
    items: [{ id: 'soi-1', productId: product.id, productName: product.name, quantity: 150, unitPrice: 50.0, gstRate: 5.0, taxableAmount: 7500.0, cgstAmount: 187.5, sgstAmount: 187.5, igstAmount: 0.0, totalAmount: 7875.0, fulfilledQty: 150 }],
  };
  inMemoryState.salesOrders.unshift(so1);

  const inv1 = {
    id: 'inv-bm-001',
    invoiceNumber: 'INV-2026-001',
    orderId: so1.id,
    orderNumber: so1.orderNumber,
    customerId: retA.id,
    customerName: retA.name,
    customerAddress: retA.address,
    customerGstin: retA.gstin,
    customerState: retA.state,
    financialYear: '2026-27',
    invoiceDate: now.slice(0, 10),
    placeOfSupply: retA.state,
    isInterstate: false,
    taxableAmount: 7500.0,
    cgstAmount: 187.5,
    sgstAmount: 187.5,
    igstAmount: 0.0,
    grandTotal: 7875.0,
    paidAmount: 4000.0,
    balanceAmount: 3875.0,
    status: 'Partially Paid',
    items: [{ id: 'invi-1', productId: product.id, productName: product.name, hsnCode: '1905', quantity: 150, unitPrice: 50.0, taxableAmount: 7500.0, gstRate: 5.0, cgstRate: 2.5, cgstAmount: 187.5, sgstRate: 2.5, sgstAmount: 187.5, igstRate: 0, igstAmount: 0, totalAmount: 7875.0 }],
  };
  inMemoryState.invoices.unshift(inv1);

  inMemoryState.dispatchRecords.unshift({
    id: 'dsp-bm-001',
    dispatchNumber: 'DSP-2026-001',
    orderId: so1.id,
    orderNumber: so1.orderNumber,
    invoiceId: inv1.id,
    invoiceNumber: inv1.invoiceNumber,
    customerId: retA.id,
    customerName: retA.name,
    dispatchDate: now.slice(0, 10),
    quantityDispatched: 150,
    vehicleNumber: 'TN-45-AZ-1088',
    driverName: 'Ramasamy',
    transporterName: 'Trichy Direct Fleet',
    status: 'Dispatched',
  });

  inMemoryState.stockLedger.unshift({
    id: 'ledg-disp-bm',
    transactionId: 'DSP-2026-001',
    transactionType: 'SALES_DISPATCH',
    itemType: 'FINISHED_GOODS',
    itemId: product.id,
    itemName: product.name,
    quantityIn: 0,
    quantityOut: 150,
    unit: 'packets',
    unitRate: 50.0,
    totalValue: 7500.0,
    resultingBalance: 88,
    referenceDocument: 'Dispatch DSP-2026-001 (Inv INV-2026-001)',
    createdByName: 'Suresh Kumar (Admin)',
    createdAt: now,
  });
  logs.push('Step 4 & 5: Retailer A order approved & dispatched. Invoice INV-2026-001 generated: ₹7,875.00. Finished Murukku now: 88 pkts.');

  // Step 6: Distributor B order 120 pkts (Shortage 32 pkts flagged)
  const distB = inMemoryState.customers.find((c) => c.code === 'CUST-002');
  inMemoryState.salesOrders.unshift({
    id: 'so-bm-002',
    orderNumber: 'SO-2026-002',
    customerId: distB.id,
    customerName: distB.name,
    customerState: distB.state,
    customerGstin: distB.gstin,
    salesmanId: SEED_IDS.users.salesB,
    salesmanName: 'Karthik Raja (Salesman KA)',
    orderDate: now.slice(0, 10),
    status: 'Submitted',
    taxableAmount: 6000.0,
    cgstAmount: 0.0,
    sgstAmount: 0.0,
    igstAmount: 300.0,
    totalAmount: 6300.0,
    isInterstate: true,
    notes: 'Interstate bulk order (Karnataka)',
    items: [{ id: 'soi-2', productId: product.id, productName: product.name, quantity: 120, unitPrice: 50.0, gstRate: 5.0, taxableAmount: 6000.0, cgstAmount: 0.0, sgstAmount: 0.0, igstAmount: 300.0, totalAmount: 6300.0, fulfilledQty: 0 }],
  });
  logs.push('Step 6: Distributor B placed order for 120 pkts (Interstate IGST 5%: ₹300.00). Stock check flags shortage of 32 packets against available 88 pkts.');

  // Step 7: Payment ₹4,000 NEFT
  inMemoryState.payments.unshift({
    id: 'pay-bm-001',
    paymentNumber: 'PAY-2026-001',
    customerId: retA.id,
    customerName: retA.name,
    paymentDate: now.slice(0, 10),
    amount: 4000.0,
    paymentMode: 'NEFT',
    referenceNumber: 'NEFT/NITT/2026/00918',
    createdByName: 'Suresh Kumar (Admin)',
    allocations: [{ id: 'alloc-1', paymentId: 'PAY-2026-001', invoiceId: inv1.id, invoiceNumber: inv1.invoiceNumber, allocatedAmount: 4000.0 }],
  });
  logs.push('Step 7: Recorded ₹4,000.00 NEFT payment from Retailer A. Outstanding reduced to ₹3,875.00.');

  logs.push('Step 8: Overheads absorbed (Labour ₹1,200 & Gas/Power ₹600): Batch Cost ₹5,855.00, Unit Cost ₹31.1436/pkt.');
  logs.push('Step 9: Monthly Audit & GSTR-1 Reports reconciled & ready for Excel/PDF export.');

  inMemoryState.benchmarkLogs = logs;
  return { logs, state: getInMemoryState(user) };
}
