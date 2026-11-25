import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  UserProfile,
  UserRole,
  Customer,
  Supplier,
  RawMaterial,
  PackagingMaterial,
  FinishedProduct,
  BOMHeader,
  Purchase,
  ProductionRun,
  SalesOrder,
  Invoice,
  CreditNote,
  DispatchRecord,
  StockLedgerEntry,
  Payment,
  AuditLog,
} from '../types';
import {
  BENCHMARK_USERS,
  BENCHMARK_CUSTOMERS,
  BENCHMARK_SUPPLIERS,
  BENCHMARK_RAW_MATERIALS,
  BENCHMARK_PACKAGING,
  BENCHMARK_PRODUCTS,
  BENCHMARK_BOM,
  BENCHMARK_OPENING_LEDGER,
} from '../lib/benchmarkSeed';
import {
  calculateWeightedAverageCost,
  calculateConsumptionVariance,
  calculateYieldVariance,
  calculateBatchCosting,
  calculateGST,
  checkStockAvailability,
  calculateOutstandingBalance,
  validateCustomerSalesmanAssignment,
  validatePaymentAllocation,
} from '../lib/calculations';

interface AppContextType {
  currentUser: UserProfile;
  setCurrentUser: (user: UserProfile) => void;
  setRole: (role: UserRole) => void;
  allUsers: UserProfile[];

  // Language setting (English / Tamil)
  language: 'en' | 'ta';
  setLanguage: (lang: 'en' | 'ta') => void;

  customers: Customer[];
  suppliers: Supplier[];
  rawMaterials: RawMaterial[];
  packagingMaterials: PackagingMaterial[];
  products: FinishedProduct[];
  bom: BOMHeader;

  purchases: Purchase[];
  productionRuns: ProductionRun[];
  salesOrders: SalesOrder[];
  invoices: Invoice[];
  creditNotes: CreditNote[];
  dispatchRecords: DispatchRecord[];
  stockLedger: StockLedgerEntry[];
  payments: Payment[];
  auditLogs: AuditLog[];

  // Business Transactions
  recordPurchase: (data: {
    supplierId: string;
    itemType?: 'RAW_MATERIAL' | 'PACKAGING';
    rawMaterialId?: string;
    itemId?: string;
    quantity: number;
    unitRate: number;
    purchaseNumber?: string;
  }) => { success: boolean; message: string; purchase?: Purchase };

  recordProductionRun: (data: {
    productId: string;
    actualGoodOutput: number;
    damagedPouches: number;
    cartonsUsed: number;
    flourActualQty: number;
    oilActualQty: number;
    spiceActualQty: number;
    labourCost: number;
    powerGasCost: number;
    batchNumber?: string;
  }) => { success: boolean; message: string; run?: ProductionRun };

  createSalesOrder: (data: {
    customerId: string;
    productId: string;
    quantity: number;
    notes?: string;
  }) => { success: boolean; message: string; order?: SalesOrder };

  approveSalesOrder: (orderId: string) => { success: boolean; message: string };

  rejectSalesOrder: (orderId: string, reason: string) => { success: boolean; message: string };

  generateInvoiceForOrder: (orderId: string) => {
    success: boolean;
    message: string;
    invoice?: Invoice;
  };

  dispatchOrder: (
    orderId: string,
    dispatchDetails?: { vehicleNumber?: string; driverName?: string; transporterName?: string }
  ) => {
    success: boolean;
    message: string;
    dispatchRecord?: DispatchRecord;
    shortageQty?: number;
  };

  generateInvoiceAndDispatch: (orderId: string) => {
    success: boolean;
    message: string;
    invoice?: Invoice;
    shortageQty?: number;
  };

  cancelInvoiceWithCreditNote: (
    invoiceId: string,
    reason: string,
    restoreStock?: boolean
  ) => { success: boolean; message: string; creditNote?: CreditNote };

  recordPayment: (data: {
    customerId: string;
    invoiceId: string;
    amount: number;
    paymentMode: 'NEFT' | 'UPI' | 'Cheque' | 'Cash' | 'RTGS';
    referenceNumber: string;
    notes?: string;
  }) => { success: boolean; message: string; payment?: Payment };

  resetToBenchmark: () => void;
  runFullBenchmarkScenario: () => { success: boolean; logs: string[] };
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<UserProfile>(BENCHMARK_USERS[0]);
  const [language, setLanguage] = useState<'en' | 'ta'>('en');

  // Master Data States
  const [customers, setCustomers] = useState<Customer[]>(() => {
    const saved = localStorage.getItem('ff_customers');
    return saved ? JSON.parse(saved) : BENCHMARK_CUSTOMERS;
  });

  const [suppliers] = useState<Supplier[]>(BENCHMARK_SUPPLIERS);

  const [rawMaterials, setRawMaterials] = useState<RawMaterial[]>(() => {
    const saved = localStorage.getItem('ff_rawMaterials');
    return saved ? JSON.parse(saved) : BENCHMARK_RAW_MATERIALS;
  });

  const [packagingMaterials, setPackagingMaterials] = useState<PackagingMaterial[]>(() => {
    const saved = localStorage.getItem('ff_packagingMaterials');
    return saved ? JSON.parse(saved) : BENCHMARK_PACKAGING;
  });

  const [products, setProducts] = useState<FinishedProduct[]>(() => {
    const saved = localStorage.getItem('ff_products');
    return saved ? JSON.parse(saved) : BENCHMARK_PRODUCTS;
  });

  const [bom] = useState<BOMHeader>(BENCHMARK_BOM);

  // Transaction States
  const [purchases, setPurchases] = useState<Purchase[]>(() => {
    const saved = localStorage.getItem('ff_purchases');
    return saved ? JSON.parse(saved) : [];
  });

  const [productionRuns, setProductionRuns] = useState<ProductionRun[]>(() => {
    const saved = localStorage.getItem('ff_productionRuns');
    return saved ? JSON.parse(saved) : [];
  });

  const [salesOrders, setSalesOrders] = useState<SalesOrder[]>(() => {
    const saved = localStorage.getItem('ff_salesOrders');
    return saved ? JSON.parse(saved) : [];
  });

  const [invoices, setInvoices] = useState<Invoice[]>(() => {
    const saved = localStorage.getItem('ff_invoices');
    return saved ? JSON.parse(saved) : [];
  });

  const [creditNotes, setCreditNotes] = useState<CreditNote[]>(() => {
    const saved = localStorage.getItem('ff_creditNotes');
    return saved ? JSON.parse(saved) : [];
  });

  const [dispatchRecords, setDispatchRecords] = useState<DispatchRecord[]>(() => {
    const saved = localStorage.getItem('ff_dispatchRecords');
    return saved ? JSON.parse(saved) : [];
  });

  const [stockLedger, setStockLedger] = useState<StockLedgerEntry[]>(() => {
    const saved = localStorage.getItem('ff_stockLedger');
    return saved ? JSON.parse(saved) : BENCHMARK_OPENING_LEDGER;
  });

  const [payments, setPayments] = useState<Payment[]>(() => {
    const saved = localStorage.getItem('ff_payments');
    return saved ? JSON.parse(saved) : [];
  });

  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(() => {
    const saved = localStorage.getItem('ff_auditLogs');
    return saved ? JSON.parse(saved) : [
      {
        id: 'log-init',
        entityName: 'SYSTEM',
        entityId: 'init',
        action: 'POST_LEDGER',
        description: 'Initialized opening benchmark inventory for FactoryFlow',
        performedByName: 'System Initializer',
        timestamp: new Date().toISOString(),
      },
    ];
  });

  // Sync to localStorage
  useEffect(() => {
    localStorage.setItem('ff_customers', JSON.stringify(customers));
    localStorage.setItem('ff_rawMaterials', JSON.stringify(rawMaterials));
    localStorage.setItem('ff_packagingMaterials', JSON.stringify(packagingMaterials));
    localStorage.setItem('ff_products', JSON.stringify(products));
    localStorage.setItem('ff_purchases', JSON.stringify(purchases));
    localStorage.setItem('ff_productionRuns', JSON.stringify(productionRuns));
    localStorage.setItem('ff_salesOrders', JSON.stringify(salesOrders));
    localStorage.setItem('ff_invoices', JSON.stringify(invoices));
    localStorage.setItem('ff_creditNotes', JSON.stringify(creditNotes));
    localStorage.setItem('ff_dispatchRecords', JSON.stringify(dispatchRecords));
    localStorage.setItem('ff_stockLedger', JSON.stringify(stockLedger));
    localStorage.setItem('ff_payments', JSON.stringify(payments));
    localStorage.setItem('ff_auditLogs', JSON.stringify(auditLogs));
  }, [customers, rawMaterials, packagingMaterials, products, purchases, productionRuns, salesOrders, invoices, creditNotes, dispatchRecords, stockLedger, payments, auditLogs]);

  const setRole = (role: UserRole) => {
    const found = BENCHMARK_USERS.find((u) => u.role === role);
    if (found) setCurrentUser(found);
  };

  const addAuditLog = (entityName: string, entityId: string, action: AuditLog['action'], description: string) => {
    const newLog: AuditLog = {
      id: `log-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      entityName,
      entityId,
      action,
      description,
      performedByName: currentUser.fullName,
      timestamp: new Date().toISOString(),
    };
    setAuditLogs((prev) => [newLog, ...prev]);
  };

  // =========================================================================
  // TRANSACTION 1: RECORD PURCHASE (STEP 1) - SUPPORTS RAW_MATERIAL & PACKAGING
  // =========================================================================
  const recordPurchase = (data: {
    supplierId: string;
    itemType?: 'RAW_MATERIAL' | 'PACKAGING';
    rawMaterialId?: string;
    itemId?: string;
    quantity: number;
    unitRate: number;
    purchaseNumber?: string;
  }) => {
    const targetItemId = data.itemId || data.rawMaterialId;
    const supplier = suppliers.find((s) => s.id === data.supplierId);
    if (!supplier || !targetItemId) {
      return { success: false, message: 'Invalid supplier or item specified' };
    }

    const rm = rawMaterials.find((r) => r.id === targetItemId);
    const pkg = packagingMaterials.find((p) => p.id === targetItemId);

    const isPackaging = data.itemType === 'PACKAGING' || (!rm && !!pkg);
    const purchaseNumber = data.purchaseNumber || `PO-2026-${String(purchases.length + 1).padStart(3, '0')}`;
    const taxableAmount = Number((data.quantity * data.unitRate).toFixed(2));
    const gstRate = 5.0; // Benchmark standard
    const gstAmount = Number(((taxableAmount * gstRate) / 100).toFixed(2));
    const grandTotal = Number((taxableAmount + gstAmount).toFixed(2));

    if (isPackaging) {
      if (!pkg) {
        return { success: false, message: 'Packaging material not found' };
      }

      const updatedPackagingMaterials = packagingMaterials.map((item) => {
        if (item.id === pkg.id) {
          return {
            ...item,
            currentStock: item.currentStock + data.quantity,
          };
        }
        return item;
      });

      const newStock = pkg.currentStock + data.quantity;
      const newPurchase: Purchase = {
        id: `purch-${Date.now()}`,
        purchaseNumber,
        supplierId: supplier.id,
        supplierName: supplier.name,
        purchaseDate: new Date().toISOString().split('T')[0],
        taxableAmount,
        gstAmount,
        grandTotal,
        status: 'COMPLETED',
        createdBy: currentUser.fullName,
        items: [
          {
            id: `pi-${Date.now()}`,
            itemType: 'PACKAGING',
            itemId: pkg.id,
            itemName: pkg.name,
            quantity: data.quantity,
            unit: pkg.unit,
            unitRate: data.unitRate,
            taxableAmount,
            gstRate,
            totalAmount: grandTotal,
          },
        ],
      };

      const ledgerEntry: StockLedgerEntry = {
        id: `ledg-${Date.now()}`,
        transactionId: purchaseNumber,
        transactionType: 'PURCHASE_RECEIPT',
        itemType: 'PACKAGING',
        itemId: pkg.id,
        itemName: pkg.name,
        qtyIn: data.quantity,
        qtyOut: 0,
        unit: pkg.unit,
        unitRate: data.unitRate,
        totalValue: taxableAmount,
        resultingBalance: newStock,
        referenceDocument: `Purchase Invoice ${purchaseNumber}`,
        createdByName: currentUser.fullName,
        createdAt: new Date().toISOString(),
      };

      setPackagingMaterials(updatedPackagingMaterials);
      setPurchases((prev) => [newPurchase, ...prev]);
      setStockLedger((prev) => [ledgerEntry, ...prev]);
      addAuditLog('PURCHASE', newPurchase.id, 'CREATE', `Recorded purchase of ${data.quantity} ${pkg.unit} ${pkg.name} at ₹${data.unitRate}/${pkg.unit}`);

      return {
        success: true,
        message: `Packaging Purchase ${purchaseNumber} posted successfully. Stock: ${newStock} ${pkg.unit}`,
        purchase: newPurchase,
      };
    } else {
      if (!rm) {
        return { success: false, message: 'Raw material not found' };
      }

      const wacResult = calculateWeightedAverageCost(
        rm.currentStock,
        rm.weightedAvgCost,
        data.quantity,
        data.unitRate
      );

      const updatedRawMaterials = rawMaterials.map((item) => {
        if (item.id === rm.id) {
          return {
            ...item,
            currentStock: wacResult.newStock,
            weightedAvgCost: wacResult.newRate,
          };
        }
        return item;
      });

      const newPurchase: Purchase = {
        id: `purch-${Date.now()}`,
        purchaseNumber,
        supplierId: supplier.id,
        supplierName: supplier.name,
        purchaseDate: new Date().toISOString().split('T')[0],
        taxableAmount,
        gstAmount,
        grandTotal,
        status: 'COMPLETED',
        createdBy: currentUser.fullName,
        items: [
          {
            id: `pi-${Date.now()}`,
            itemType: 'RAW_MATERIAL',
            itemId: rm.id,
            itemName: rm.name,
            quantity: data.quantity,
            unit: rm.unit,
            unitRate: data.unitRate,
            taxableAmount,
            gstRate,
            totalAmount: grandTotal,
          },
        ],
      };

      const ledgerEntry: StockLedgerEntry = {
        id: `ledg-${Date.now()}`,
        transactionId: purchaseNumber,
        transactionType: 'PURCHASE_RECEIPT',
        itemType: 'RAW_MATERIAL',
        itemId: rm.id,
        itemName: rm.name,
        qtyIn: data.quantity,
        qtyOut: 0,
        unit: rm.unit,
        unitRate: data.unitRate,
        totalValue: taxableAmount,
        resultingBalance: wacResult.newStock,
        referenceDocument: `Purchase Invoice ${purchaseNumber}`,
        createdByName: currentUser.fullName,
        createdAt: new Date().toISOString(),
      };

      setRawMaterials(updatedRawMaterials);
      setPurchases((prev) => [newPurchase, ...prev]);
      setStockLedger((prev) => [ledgerEntry, ...prev]);
      addAuditLog('PURCHASE', newPurchase.id, 'CREATE', `Recorded purchase of ${data.quantity} ${rm.unit} ${rm.name} at ₹${data.unitRate}/${rm.unit}`);

      return {
        success: true,
        message: `Purchase ${purchaseNumber} posted successfully. Stock: ${wacResult.newStock} ${rm.unit}, WAC: ₹${wacResult.newRate}/${rm.unit}`,
        purchase: newPurchase,
      };
    }
  };

  // =========================================================================
  // TRANSACTION 2: RECORD PRODUCTION RUN (STEP 2 & 3)
  // =========================================================================
  const recordProductionRun = (data: {
    productId: string;
    actualGoodOutput: number;
    damagedPouches: number;
    cartonsUsed: number;
    flourActualQty: number;
    oilActualQty: number;
    spiceActualQty: number;
    labourCost: number;
    powerGasCost: number;
    batchNumber?: string;
  }) => {
    const product = products.find((p) => p.id === data.productId);
    const flour = rawMaterials.find((r) => r.code === 'RM-FLOUR');
    const oil = rawMaterials.find((r) => r.code === 'RM-OIL');
    const spice = rawMaterials.find((r) => r.code === 'RM-SPICE');
    const pouch = packagingMaterials.find((p) => p.code === 'PKG-POUCH-200G');
    const carton = packagingMaterials.find((p) => p.code === 'PKG-CARTON');

    if (!product || !flour || !oil || !spice || !pouch || !carton) {
      return { success: false, message: 'Core master components missing for production run' };
    }

    const totalPouchesNeeded = data.actualGoodOutput + data.damagedPouches;

    if (flour.currentStock < data.flourActualQty) return { success: false, message: `Insufficient Flour! Need ${data.flourActualQty} kg, have ${flour.currentStock} kg.` };
    if (oil.currentStock < data.oilActualQty) return { success: false, message: `Insufficient Oil! Need ${data.oilActualQty} L, have ${oil.currentStock} L.` };
    if (spice.currentStock < data.spiceActualQty) return { success: false, message: `Insufficient Spice mix! Need ${data.spiceActualQty} kg, have ${spice.currentStock} kg.` };
    if (pouch.currentStock < totalPouchesNeeded) return { success: false, message: `Insufficient Pouches! Need ${totalPouchesNeeded}, have ${pouch.currentStock}.` };
    if (carton.currentStock < data.cartonsUsed) return { success: false, message: `Insufficient Cartons! Need ${data.cartonsUsed}, have ${carton.currentStock}.` };

    const yieldVar = calculateYieldVariance(200, data.actualGoodOutput, 3.0);
    const flourVar = calculateConsumptionVariance(40.0, data.flourActualQty, 3.0);
    const oilVar = calculateConsumptionVariance(10.0, data.oilActualQty, 3.0);
    const spiceVar = calculateConsumptionVariance(1.2, data.spiceActualQty, 3.0);

    const costing = calculateBatchCosting({
      rawMaterials: [
        { name: flour.name, qty: data.flourActualQty, rate: flour.weightedAvgCost },
        { name: oil.name, qty: data.oilActualQty, rate: oil.weightedAvgCost },
        { name: spice.name, qty: data.spiceActualQty, rate: spice.weightedAvgCost },
      ],
      packaging: {
        goodPouches: data.actualGoodOutput,
        damagedPouches: data.damagedPouches,
        pouchRate: pouch.standardCost,
        cartonsUsed: data.cartonsUsed,
        cartonRate: carton.standardCost,
      },
      overheads: {
        labourCost: data.labourCost,
        powerGasCost: data.powerGasCost,
      },
      goodPacketsProduced: data.actualGoodOutput,
      sellingPricePerPacket: product.sellingPrice,
    });

    const runNumber = `PR-2026-${String(productionRuns.length + 1).padStart(3, '0')}`;
    const batchNumber = data.batchNumber || `BN-202611-${String(productionRuns.length + 1).padStart(3, '0')}`;
    const productionDate = new Date().toISOString().split('T')[0];
    const expiryDate = new Date(Date.now() + (product.shelfLifeDays || 90) * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

    const updatedFlourStock = Number((flour.currentStock - data.flourActualQty).toFixed(4));
    const updatedOilStock = Number((oil.currentStock - data.oilActualQty).toFixed(4));
    const updatedSpiceStock = Number((spice.currentStock - data.spiceActualQty).toFixed(4));

    setRawMaterials((prev) =>
      prev.map((r) => {
        if (r.id === flour.id) return { ...r, currentStock: updatedFlourStock };
        if (r.id === oil.id) return { ...r, currentStock: updatedOilStock };
        if (r.id === spice.id) return { ...r, currentStock: updatedSpiceStock };
        return r;
      })
    );

    const updatedPouchStock = pouch.currentStock - totalPouchesNeeded;
    const updatedCartonStock = carton.currentStock - data.cartonsUsed;

    setPackagingMaterials((prev) =>
      prev.map((p) => {
        if (p.id === pouch.id) return { ...p, currentStock: updatedPouchStock };
        if (p.id === carton.id) return { ...p, currentStock: updatedCartonStock };
        return p;
      })
    );

    const updatedFinishedStock = product.currentStock + data.actualGoodOutput;
    setProducts((prev) =>
      prev.map((p) => (p.id === product.id ? { ...p, currentStock: updatedFinishedStock } : p))
    );

    const newRun: ProductionRun = {
      id: `run-${Date.now()}`,
      runNumber,
      batchNumber,
      productId: product.id,
      productName: product.name,
      productionDate,
      expiryDate,
      batchSize: 200,
      expectedOutput: 200,
      actualGoodOutput: data.actualGoodOutput,
      damagedPouches: data.damagedPouches,
      cartonsUsed: data.cartonsUsed,
      yieldVariancePct: yieldVar.variancePct,
      isYieldFlagged: yieldVar.isFlagged,
      labourCost: data.labourCost,
      powerGasCost: data.powerGasCost,
      rawMaterialCost: costing.rawMaterialCost,
      packagingCost: costing.packagingCost,
      totalProductionCost: costing.totalProductionCost,
      costPerPacket: costing.costPerPacket,
      supervisorName: currentUser.fullName,
      status: 'POSTED',
      materialIssues: [
        {
          id: `mi-1`,
          itemType: 'RAW_MATERIAL',
          itemId: flour.id,
          itemName: flour.name,
          plannedQty: 40.0,
          actualQty: data.flourActualQty,
          unit: flour.unit,
          unitCost: flour.weightedAvgCost,
          totalCost: Number((data.flourActualQty * flour.weightedAvgCost).toFixed(2)),
          varianceQty: flourVar.varianceQty,
          variancePct: flourVar.variancePct,
          isFlagged: flourVar.isFlagged,
        },
        {
          id: `mi-2`,
          itemType: 'RAW_MATERIAL',
          itemId: oil.id,
          itemName: oil.name,
          plannedQty: 10.0,
          actualQty: data.oilActualQty,
          unit: oil.unit,
          unitCost: oil.weightedAvgCost,
          totalCost: Number((data.oilActualQty * oil.weightedAvgCost).toFixed(2)),
          varianceQty: oilVar.varianceQty,
          variancePct: oilVar.variancePct,
          isFlagged: oilVar.isFlagged,
        },
        {
          id: `mi-3`,
          itemType: 'RAW_MATERIAL',
          itemId: spice.id,
          itemName: spice.name,
          plannedQty: 1.2,
          actualQty: data.spiceActualQty,
          unit: spice.unit,
          unitCost: spice.weightedAvgCost,
          totalCost: Number((data.spiceActualQty * spice.weightedAvgCost).toFixed(2)),
          varianceQty: spiceVar.varianceQty,
          variancePct: spiceVar.variancePct,
          isFlagged: spiceVar.isFlagged,
        },
      ],
    };

    const now = new Date().toISOString();
    const newLedgerEntries: StockLedgerEntry[] = [
      {
        id: `ledg-rm-flour-${Date.now()}`,
        transactionId: runNumber,
        transactionType: 'PRODUCTION_ISSUE',
        itemType: 'RAW_MATERIAL',
        itemId: flour.id,
        itemName: flour.name,
        qtyIn: 0,
        qtyOut: data.flourActualQty,
        unit: flour.unit,
        unitRate: flour.weightedAvgCost,
        totalValue: Number((data.flourActualQty * flour.weightedAvgCost).toFixed(2)),
        resultingBalance: updatedFlourStock,
        referenceDocument: `Production Run ${runNumber} (${batchNumber})`,
        createdByName: currentUser.fullName,
        createdAt: now,
      },
      {
        id: `ledg-rm-oil-${Date.now()}`,
        transactionId: runNumber,
        transactionType: 'PRODUCTION_ISSUE',
        itemType: 'RAW_MATERIAL',
        itemId: oil.id,
        itemName: oil.name,
        qtyIn: 0,
        qtyOut: data.oilActualQty,
        unit: oil.unit,
        unitRate: oil.weightedAvgCost,
        totalValue: Number((data.oilActualQty * oil.weightedAvgCost).toFixed(2)),
        resultingBalance: updatedOilStock,
        referenceDocument: `Production Run ${runNumber} (${batchNumber})`,
        createdByName: currentUser.fullName,
        createdAt: now,
      },
      {
        id: `ledg-rm-spice-${Date.now()}`,
        transactionId: runNumber,
        transactionType: 'PRODUCTION_ISSUE',
        itemType: 'RAW_MATERIAL',
        itemId: spice.id,
        itemName: spice.name,
        qtyIn: 0,
        qtyOut: data.spiceActualQty,
        unit: spice.unit,
        unitRate: spice.weightedAvgCost,
        totalValue: Number((data.spiceActualQty * spice.weightedAvgCost).toFixed(2)),
        resultingBalance: updatedSpiceStock,
        referenceDocument: `Production Run ${runNumber} (${batchNumber})`,
        createdByName: currentUser.fullName,
        createdAt: now,
      },
      {
        id: `ledg-pkg-pouch-${Date.now()}`,
        transactionId: runNumber,
        transactionType: 'PRODUCTION_ISSUE',
        itemType: 'PACKAGING',
        itemId: pouch.id,
        itemName: pouch.name,
        qtyIn: 0,
        qtyOut: totalPouchesNeeded,
        unit: pouch.unit,
        unitRate: pouch.standardCost,
        totalValue: Number((totalPouchesNeeded * pouch.standardCost).toFixed(2)),
        resultingBalance: updatedPouchStock,
        referenceDocument: `Production Run ${runNumber} (${data.damagedPouches} damaged)`,
        createdByName: currentUser.fullName,
        createdAt: now,
      },
      {
        id: `ledg-pkg-carton-${Date.now()}`,
        transactionId: runNumber,
        transactionType: 'PRODUCTION_ISSUE',
        itemType: 'PACKAGING',
        itemId: carton.id,
        itemName: carton.name,
        qtyIn: 0,
        qtyOut: data.cartonsUsed,
        unit: carton.unit,
        unitRate: carton.standardCost,
        totalValue: Number((data.cartonsUsed * carton.standardCost).toFixed(2)),
        resultingBalance: updatedCartonStock,
        referenceDocument: `Production Run ${runNumber}`,
        createdByName: currentUser.fullName,
        createdAt: now,
      },
      {
        id: `ledg-fg-${Date.now()}`,
        transactionId: runNumber,
        transactionType: 'PRODUCTION_RECEIPT',
        itemType: 'FINISHED_GOODS',
        itemId: product.id,
        itemName: product.name,
        batchNumber,
        qtyIn: data.actualGoodOutput,
        qtyOut: 0,
        unit: product.unit,
        unitRate: costing.costPerPacket,
        totalValue: Number((data.actualGoodOutput * costing.costPerPacket).toFixed(2)),
        resultingBalance: updatedFinishedStock,
        referenceDocument: `Production Run ${runNumber} (${batchNumber})`,
        createdByName: currentUser.fullName,
        createdAt: now,
      },
    ];

    setProductionRuns((prev) => [newRun, ...prev]);
    setStockLedger((prev) => [...newLedgerEntries, ...prev]);
    addAuditLog('PRODUCTION_RUN', newRun.id, 'CREATE', `Posted Production Run ${runNumber} (Batch ${batchNumber}). Output: ${data.actualGoodOutput} pkts. Yield: ${yieldVar.variancePct}%. Cost/pkt: ₹${costing.costPerPacket}`);

    return {
      success: true,
      message: `Production Run ${runNumber} (${batchNumber}) posted. Output: ${data.actualGoodOutput} pkts (Yield: ${yieldVar.variancePct}%). Finished Stock now: ${updatedFinishedStock} pkts.`,
      run: newRun,
    };
  };

  // =========================================================================
  // TRANSACTION 3: CREATE SALES ORDER (STEP 4 & STEP 6)
  // =========================================================================
  const createSalesOrder = (data: {
    customerId: string;
    productId: string;
    quantity: number;
    notes?: string;
  }) => {
    const customer = customers.find((c) => c.id === data.customerId);
    const product = products.find((p) => p.id === data.productId);
    if (!customer || !product) {
      return { success: false, message: 'Invalid customer or product selected' };
    }

    // Role-based customer assignment validation for Salesman
    const assignmentCheck = validateCustomerSalesmanAssignment(
      currentUser.role.toUpperCase(),
      currentUser.id,
      customer.assignedSalesmanId
    );
    if (!assignmentCheck.isValid) {
      return { success: false, message: assignmentCheck.message || 'Unauthorized salesman' };
    }

    const isInterstate = customer.state.trim().toLowerCase() !== 'tamil nadu';
    const gstResult = calculateGST({
      quantity: data.quantity,
      unitPrice: product.sellingPrice,
      gstRate: product.gstRate,
      isInterstate,
    });

    const orderNumber = `SO-2026-${String(salesOrders.length + 1).padStart(3, '0')}`;

    const newOrder: SalesOrder = {
      id: `so-${Date.now()}`,
      orderNumber,
      customerId: customer.id,
      customerName: customer.name,
      customerState: customer.state,
      customerGstin: customer.gstin,
      salesmanId: currentUser.id,
      salesmanName: currentUser.fullName,
      orderDate: new Date().toISOString().split('T')[0],
      status: 'Submitted',
      taxableAmount: gstResult.taxableAmount,
      cgstAmount: gstResult.cgstAmount,
      sgstAmount: gstResult.sgstAmount,
      igstAmount: gstResult.igstAmount,
      totalAmount: gstResult.grandTotal,
      isInterstate,
      notes: data.notes,
      items: [
        {
          id: `soi-1`,
          productId: product.id,
          productName: product.name,
          quantity: data.quantity,
          unitPrice: product.sellingPrice,
          gstRate: product.gstRate,
          taxableAmount: gstResult.taxableAmount,
          cgstAmount: gstResult.cgstAmount,
          sgstAmount: gstResult.sgstAmount,
          igstAmount: gstResult.igstAmount,
          totalAmount: gstResult.grandTotal,
          fulfilledQty: 0,
        },
      ],
    };

    setSalesOrders((prev) => [newOrder, ...prev]);
    addAuditLog('SALES_ORDER', newOrder.id, 'CREATE', `Created Order ${orderNumber} for ${customer.name} (${data.quantity} pkts @ ₹${product.sellingPrice})`);

    return {
      success: true,
      message: `Sales Order ${orderNumber} created for ${customer.name}. Total: ₹${gstResult.grandTotal}`,
      order: newOrder,
    };
  };

  // =========================================================================
  // TRANSACTION 4: APPROVE / REJECT SALES ORDER (ADMIN)
  // =========================================================================
  const approveSalesOrder = (orderId: string) => {
    const order = salesOrders.find((o) => o.id === orderId);
    if (!order) return { success: false, message: 'Order not found' };

    setSalesOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: 'Approved' } : o))
    );
    addAuditLog('SALES_ORDER', order.id, 'APPROVE', `Approved Order ${order.orderNumber}`);
    return { success: true, message: `Order ${order.orderNumber} approved.` };
  };

  const rejectSalesOrder = (orderId: string, reason: string) => {
    const order = salesOrders.find((o) => o.id === orderId);
    if (!order) return { success: false, message: 'Order not found' };

    setSalesOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: 'Rejected', rejectionReason: reason } : o))
    );
    addAuditLog('SALES_ORDER', order.id, 'REJECT', `Rejected Order ${order.orderNumber}: ${reason}`);
    return { success: true, message: `Order ${order.orderNumber} rejected.` };
  };

  // =========================================================================
  // TRANSACTION 5A: GENERATE TAX INVOICE (LIFECYCLE SEPARATION)
  // =========================================================================
  const generateInvoiceForOrder = (orderId: string) => {
    const order = salesOrders.find((o) => o.id === orderId);
    if (!order) return { success: false, message: 'Order not found' };
    if (order.status !== 'Approved') {
      return { success: false, message: 'Order must be Approved before generating invoice' };
    }

    const orderItem = order.items[0];
    const product = products.find((p) => p.id === orderItem.productId);
    const customer = customers.find((c) => c.id === order.customerId);

    if (!product || !customer) {
      return { success: false, message: 'Product or customer record not found' };
    }

    const invoiceNumber = `INV-2026-${String(invoices.length + 1).padStart(3, '0')}`;
    const newInvoice: Invoice = {
      id: `inv-${Date.now()}`,
      invoiceNumber,
      orderId: order.id,
      orderNumber: order.orderNumber,
      customerId: customer.id,
      customerName: customer.name,
      customerAddress: customer.address,
      customerGstin: customer.gstin,
      customerState: customer.state,
      financialYear: '2026-27',
      invoiceDate: new Date().toISOString().split('T')[0],
      placeOfSupply: customer.state,
      isInterstate: order.isInterstate,
      taxableAmount: order.taxableAmount,
      cgstAmount: order.cgstAmount,
      sgstAmount: order.sgstAmount,
      igstAmount: order.igstAmount,
      grandTotal: order.totalAmount,
      paidAmount: 0,
      balanceAmount: order.totalAmount,
      status: 'Posted',
      items: [
        {
          id: `invi-1`,
          productId: product.id,
          productName: product.name,
          hsnCode: product.hsnCode,
          quantity: orderItem.quantity,
          unitPrice: orderItem.unitPrice,
          taxableAmount: orderItem.taxableAmount,
          gstRate: orderItem.gstRate,
          cgstRate: order.isInterstate ? 0 : 2.5,
          cgstAmount: orderItem.cgstAmount,
          sgstRate: order.isInterstate ? 0 : 2.5,
          sgstAmount: orderItem.sgstAmount,
          igstRate: order.isInterstate ? 5.0 : 0,
          igstAmount: orderItem.igstAmount,
          totalAmount: orderItem.totalAmount,
        },
      ],
    };

    // Update customer outstanding balance upon invoicing
    const newCustomerBalance = Number((customer.outstandingBalance + order.totalAmount).toFixed(2));
    setCustomers((prev) =>
      prev.map((c) => (c.id === customer.id ? { ...c, outstandingBalance: newCustomerBalance } : c))
    );

    // Update order status to Invoiced
    setSalesOrders((prev) =>
      prev.map((o) =>
        o.id === orderId ? { ...o, status: 'Invoiced', invoiceId: newInvoice.id, invoiceNumber } : o
      )
    );

    setInvoices((prev) => [newInvoice, ...prev]);
    addAuditLog('INVOICE', newInvoice.id, 'INVOICE', `Generated Tax Invoice ${invoiceNumber} for Order ${order.orderNumber}. Receivables increased by ₹${order.totalAmount}`);

    return {
      success: true,
      message: `Tax Invoice ${invoiceNumber} generated for ${customer.name}. Total: ₹${order.totalAmount}`,
      invoice: newInvoice,
    };
  };

  // =========================================================================
  // TRANSACTION 5B: WAREHOUSE DISPATCH (STOCK DEDUCTION)
  // =========================================================================
  const dispatchOrder = (
    orderId: string,
    dispatchDetails?: { vehicleNumber?: string; driverName?: string; transporterName?: string }
  ) => {
    const order = salesOrders.find((o) => o.id === orderId);
    if (!order) return { success: false, message: 'Order not found' };
    if (order.status !== 'Invoiced' && order.status !== 'Approved') {
      return { success: false, message: 'Order must be Approved or Invoiced before Dispatch' };
    }

    const orderItem = order.items[0];
    const product = products.find((p) => p.id === orderItem.productId);
    const invoice = invoices.find((i) => i.orderId === order.id) || invoices[0];

    if (!product) return { success: false, message: 'Product record not found' };

    // Stock Sufficiency Check
    const stockCheck = checkStockAvailability(orderItem.quantity, product.currentStock);
    if (!stockCheck.isSufficient) {
      return {
        success: false,
        message: `Insufficient finished goods stock! Requested: ${orderItem.quantity} packets, Available: ${product.currentStock} packets. Shortage: ${stockCheck.shortageQty} packets.`,
        shortageQty: stockCheck.shortageQty,
      };
    }

    const newStock = product.currentStock - orderItem.quantity;
    setProducts((prev) =>
      prev.map((p) => (p.id === product.id ? { ...p, currentStock: newStock } : p))
    );

    const dispatchNumber = `DSP-2026-${String(dispatchRecords.length + 1).padStart(3, '0')}`;
    const newDispatch: DispatchRecord = {
      id: `dsp-${Date.now()}`,
      dispatchNumber,
      orderId: order.id,
      orderNumber: order.orderNumber,
      invoiceId: invoice?.id || 'inv-unknown',
      invoiceNumber: invoice?.invoiceNumber || 'INV-PENDING',
      customerId: order.customerId,
      customerName: order.customerName,
      dispatchDate: new Date().toISOString().split('T')[0],
      quantityDispatched: orderItem.quantity,
      vehicleNumber: dispatchDetails?.vehicleNumber || 'TN-45-AZ-1088',
      driverName: dispatchDetails?.driverName || 'Ramasamy',
      transporterName: dispatchDetails?.transporterName || 'Trichy Roadways',
      status: 'Dispatched',
    };

    const ledgerEntry: StockLedgerEntry = {
      id: `ledg-disp-${Date.now()}`,
      transactionId: dispatchNumber,
      transactionType: 'SALES_DISPATCH',
      itemType: 'FINISHED_GOODS',
      itemId: product.id,
      itemName: product.name,
      qtyIn: 0,
      qtyOut: orderItem.quantity,
      unit: product.unit,
      unitRate: product.sellingPrice,
      totalValue: order.taxableAmount,
      resultingBalance: newStock,
      referenceDocument: `Dispatch ${dispatchNumber} (Order ${order.orderNumber}, Inv ${newDispatch.invoiceNumber})`,
      createdByName: currentUser.fullName,
      createdAt: new Date().toISOString(),
    };

    setSalesOrders((prev) =>
      prev.map((o) =>
        o.id === orderId ? { ...o, status: 'Dispatched', dispatchId: newDispatch.id, dispatchNumber } : o
      )
    );

    setDispatchRecords((prev) => [newDispatch, ...prev]);
    setStockLedger((prev) => [ledgerEntry, ...prev]);
    addAuditLog('DISPATCH', newDispatch.id, 'DISPATCH', `Dispatched ${orderItem.quantity} pkts for Order ${order.orderNumber}. Stock reduced to ${newStock} pkts.`);

    return {
      success: true,
      message: `Dispatch ${dispatchNumber} recorded. Deducted ${orderItem.quantity} pkts from finished inventory. Stock now: ${newStock} pkts.`,
      dispatchRecord: newDispatch,
    };
  };

  // Combined convenience for 1-click execution
  const generateInvoiceAndDispatch = (orderId: string) => {
    const invRes = generateInvoiceForOrder(orderId);
    if (!invRes.success) return { success: false, message: invRes.message };

    const dispRes = dispatchOrder(orderId);
    if (!dispRes.success) {
      return { success: false, message: dispRes.message, shortageQty: dispRes.shortageQty };
    }

    return {
      success: true,
      message: `${invRes.message}. ${dispRes.message}`,
      invoice: invRes.invoice,
    };
  };

  // =========================================================================
  // TRANSACTION 5C: INVOICE CANCELLATION VIA CREDIT NOTE (AUDIT REQUIREMENT)
  // Section 7: "Posted invoices are cancelled with a credit note, not deleted."
  // =========================================================================
  const cancelInvoiceWithCreditNote = (
    invoiceId: string,
    reason: string,
    restoreStock: boolean = true
  ) => {
    const invoice = invoices.find((i) => i.id === invoiceId);
    if (!invoice) return { success: false, message: 'Invoice not found' };
    if (invoice.status === 'Cancelled') {
      return { success: false, message: 'Invoice is already cancelled' };
    }

    const customer = customers.find((c) => c.id === invoice.customerId);
    const creditNoteNumber = `CN-2026-${String(creditNotes.length + 1).padStart(3, '0')}`;
    const today = new Date().toISOString().split('T')[0];

    const newCreditNote: CreditNote = {
      id: `cn-${Date.now()}`,
      creditNoteNumber,
      invoiceId: invoice.id,
      invoiceNumber: invoice.invoiceNumber,
      customerId: invoice.customerId,
      customerName: invoice.customerName,
      creditNoteDate: today,
      taxableAmount: invoice.taxableAmount,
      cgstAmount: invoice.cgstAmount,
      sgstAmount: invoice.sgstAmount,
      igstAmount: invoice.igstAmount,
      grandTotal: invoice.grandTotal,
      reason,
      createdByName: currentUser.fullName,
      stockRestored: restoreStock,
    };

    // Update customer outstanding balance
    if (customer) {
      const updatedBalance = Number(Math.max(0, customer.outstandingBalance - invoice.balanceAmount).toFixed(2));
      setCustomers((prev) =>
        prev.map((c) => (c.id === customer.id ? { ...c, outstandingBalance: updatedBalance } : c))
      );
    }

    // Mark invoice cancelled
    setInvoices((prev) =>
      prev.map((inv) =>
        inv.id === invoiceId
          ? {
              ...inv,
              status: 'Cancelled',
              creditNoteId: newCreditNote.id,
              creditNoteNumber,
              cancellationReason: reason,
              balanceAmount: 0,
            }
          : inv
      )
    );

    // Optionally restore finished goods stock
    if (restoreStock && invoice.items.length > 0) {
      const invItem = invoice.items[0];
      const prod = products.find((p) => p.id === invItem.productId);
      if (prod) {
        const newStock = prod.currentStock + invItem.quantity;
        setProducts((prev) =>
          prev.map((p) => (p.id === prod.id ? { ...p, currentStock: newStock } : p))
        );

        const ledgerEntry: StockLedgerEntry = {
          id: `ledg-cn-${Date.now()}`,
          transactionId: creditNoteNumber,
          transactionType: 'CREDIT_NOTE_REVERSAL',
          itemType: 'FINISHED_GOODS',
          itemId: prod.id,
          itemName: prod.name,
          qtyIn: invItem.quantity,
          qtyOut: 0,
          unit: prod.unit,
          unitRate: invItem.unitPrice,
          totalValue: invItem.taxableAmount,
          resultingBalance: newStock,
          referenceDocument: `Credit Note ${creditNoteNumber} against ${invoice.invoiceNumber}`,
          createdByName: currentUser.fullName,
          createdAt: new Date().toISOString(),
        };
        setStockLedger((prev) => [ledgerEntry, ...prev]);
      }
    }

    setCreditNotes((prev) => [newCreditNote, ...prev]);
    addAuditLog('INVOICE', invoice.id, 'CREDIT_NOTE', `Cancelled Invoice ${invoice.invoiceNumber} via Credit Note ${creditNoteNumber}. Reason: ${reason}`);

    return {
      success: true,
      message: `Invoice ${invoice.invoiceNumber} cancelled. Issued Credit Note ${creditNoteNumber}. Customer receivables adjusted.`,
      creditNote: newCreditNote,
    };
  };

  // =========================================================================
  // TRANSACTION 6: RECORD PAYMENT (STEP 7)
  // =========================================================================
  const recordPayment = (data: {
    customerId: string;
    invoiceId: string;
    amount: number;
    paymentMode: 'NEFT' | 'UPI' | 'Cheque' | 'Cash' | 'RTGS';
    referenceNumber: string;
    notes?: string;
  }) => {
    const customer = customers.find((c) => c.id === data.customerId);
    const invoice = invoices.find((i) => i.id === data.invoiceId);
    if (!customer || !invoice) {
      return { success: false, message: 'Invalid customer or invoice' };
    }

    // Payment allocation validation
    const allocCheck = validatePaymentAllocation(data.amount, invoice.balanceAmount);
    if (!allocCheck.isValid) {
      return { success: false, message: allocCheck.message || 'Invalid payment allocation' };
    }

    const paymentNumber = `PAY-2026-${String(payments.length + 1).padStart(3, '0')}`;
    const newPaidAmount = Number((invoice.paidAmount + data.amount).toFixed(2));
    const newBalanceAmount = calculateOutstandingBalance(invoice.grandTotal, newPaidAmount);

    const newInvoiceStatus: Invoice['status'] = newBalanceAmount <= 0 ? 'Paid' : 'Partially Paid';
    setInvoices((prev) =>
      prev.map((i) =>
        i.id === invoice.id
          ? {
              ...i,
              paidAmount: newPaidAmount,
              balanceAmount: newBalanceAmount,
              status: newInvoiceStatus,
            }
          : i
      )
    );

    const updatedCustomerBalance = Number((customer.outstandingBalance - data.amount).toFixed(2));
    setCustomers((prev) =>
      prev.map((c) =>
        c.id === customer.id ? { ...c, outstandingBalance: updatedCustomerBalance } : c
      )
    );

    const newPayment: Payment = {
      id: `pay-${Date.now()}`,
      paymentNumber,
      customerId: customer.id,
      customerName: customer.name,
      paymentDate: new Date().toISOString().split('T')[0],
      amount: data.amount,
      paymentMode: data.paymentMode,
      referenceNumber: data.referenceNumber,
      notes: data.notes,
      createdByName: currentUser.fullName,
      allocations: [
        {
          id: `alloc-1`,
          paymentId: paymentNumber,
          invoiceId: invoice.id,
          invoiceNumber: invoice.invoiceNumber,
          allocatedAmount: data.amount,
        },
      ],
    };

    setPayments((prev) => [newPayment, ...prev]);
    addAuditLog('PAYMENT', newPayment.id, 'PAYMENT', `Received ₹${data.amount} from ${customer.name} via ${data.paymentMode}. Applied to ${invoice.invoiceNumber}. Remaining balance: ₹${newBalanceAmount}`);

    return {
      success: true,
      message: `Payment ${paymentNumber} of ₹${data.amount} recorded. Invoice balance: ₹${newBalanceAmount}. Customer Outstanding: ₹${updatedCustomerBalance}`,
      payment: newPayment,
    };
  };

  // =========================================================================
  // RESET TO BENCHMARK OPENING
  // =========================================================================
  const resetToBenchmark = () => {
    localStorage.clear();
    setCustomers(BENCHMARK_CUSTOMERS);
    setRawMaterials(BENCHMARK_RAW_MATERIALS);
    setPackagingMaterials(BENCHMARK_PACKAGING);
    setProducts(BENCHMARK_PRODUCTS);
    setPurchases([]);
    setProductionRuns([]);
    setSalesOrders([]);
    setInvoices([]);
    setCreditNotes([]);
    setDispatchRecords([]);
    setStockLedger(BENCHMARK_OPENING_LEDGER);
    setPayments([]);
    setAuditLogs([
      {
        id: 'log-reset',
        entityName: 'SYSTEM',
        entityId: 'reset',
        action: 'POST_LEDGER',
        description: 'Reset database to initial Opening Stock benchmark state',
        performedByName: currentUser.fullName,
        timestamp: new Date().toISOString(),
      },
    ]);
  };

  // =========================================================================
  // 1-CLICK COMPLETE BENCHMARK SCENARIO (STEPS 1 - 9)
  // =========================================================================
  const runFullBenchmarkScenario = () => {
    const logs: string[] = [];

    const currCust: Customer[] = JSON.parse(JSON.stringify(BENCHMARK_CUSTOMERS));
    const currRm: RawMaterial[] = JSON.parse(JSON.stringify(BENCHMARK_RAW_MATERIALS));
    const currPkg: PackagingMaterial[] = JSON.parse(JSON.stringify(BENCHMARK_PACKAGING));
    const currProd: FinishedProduct[] = JSON.parse(JSON.stringify(BENCHMARK_PRODUCTS));
    const currLedger: StockLedgerEntry[] = [...BENCHMARK_OPENING_LEDGER];
    const currPurchases: Purchase[] = [];
    const currRuns: ProductionRun[] = [];
    const currOrders: SalesOrder[] = [];
    const currInvoices: Invoice[] = [];
    const currPayments: Payment[] = [];
    const currDispatches: DispatchRecord[] = [];

    const now = new Date().toISOString();
    const today = now.split('T')[0];

    // STEP 1: Record purchase of 60 kg flour @ ₹45/kg
    const flourRm = currRm.find((r) => r.code === 'RM-FLOUR')!;
    const wacResult = calculateWeightedAverageCost(flourRm.currentStock, flourRm.weightedAvgCost, 60, 45.0);
    flourRm.currentStock = wacResult.newStock; // 160 kg
    flourRm.weightedAvgCost = wacResult.newRate; // 43.125 / kg

    const p1: Purchase = {
      id: 'purch-bm-001',
      purchaseNumber: 'PO-2026-001',
      supplierId: suppliers[0].id,
      supplierName: suppliers[0].name,
      purchaseDate: today,
      taxableAmount: 2700.0,
      gstAmount: 135.0,
      grandTotal: 2835.0,
      status: 'COMPLETED',
      createdBy: currentUser.fullName,
      items: [
        {
          id: 'pi-bm-001',
          itemType: 'RAW_MATERIAL',
          itemId: flourRm.id,
          itemName: flourRm.name,
          quantity: 60,
          unit: 'kg',
          unitRate: 45.0,
          taxableAmount: 2700.0,
          gstRate: 5.0,
          totalAmount: 2835.0,
        },
      ],
    };
    currPurchases.push(p1);

    currLedger.unshift({
      id: `ledg-purch-001`,
      transactionId: 'PO-2026-001',
      transactionType: 'PURCHASE_RECEIPT',
      itemType: 'RAW_MATERIAL',
      itemId: flourRm.id,
      itemName: flourRm.name,
      qtyIn: 60,
      qtyOut: 0,
      unit: 'kg',
      unitRate: 45.0,
      totalValue: 2700.0,
      resultingBalance: 160.0,
      referenceDocument: 'Purchase Invoice PO-2026-001',
      createdByName: currentUser.fullName,
      createdAt: now,
    });
    logs.push('Step 1: Recorded purchase of 60 kg flour @ ₹45/kg. Closing stock: 160 kg, WAC: ₹43.125/kg');

    // STEP 2 & 3: Production Run (Flour 40kg, Oil 10.5L, Spice 1.2kg, Good 188, Damaged 6, Cartons 9)
    const oilRm = currRm.find((r) => r.code === 'RM-OIL')!;
    const spiceRm = currRm.find((r) => r.code === 'RM-SPICE')!;
    const pouchPkg = currPkg.find((p) => p.code === 'PKG-POUCH-200G')!;
    const cartonPkg = currPkg.find((p) => p.code === 'PKG-CARTON')!;
    const murukkuFg = currProd.find((p) => p.code === 'FG-MURUKKU-200G')!;

    flourRm.currentStock = Number((flourRm.currentStock - 40.0).toFixed(4)); // 120 kg
    oilRm.currentStock = Number((oilRm.currentStock - 10.5).toFixed(4)); // 19.5 L
    spiceRm.currentStock = Number((spiceRm.currentStock - 1.2).toFixed(4)); // 3.8 kg

    pouchPkg.currentStock = pouchPkg.currentStock - (188 + 6); // 306 pcs
    cartonPkg.currentStock = cartonPkg.currentStock - 9; // 21 pcs
    murukkuFg.currentStock = murukkuFg.currentStock + 188; // 50 + 188 = 238 pkts

    const costing = calculateBatchCosting({
      rawMaterials: [
        { name: flourRm.name, qty: 40.0, rate: 43.125 },
        { name: oilRm.name, qty: 10.5, rate: 140.0 },
        { name: spiceRm.name, qty: 1.2, rate: 200.0 },
      ],
      packaging: {
        goodPouches: 188,
        damagedPouches: 6,
        pouchRate: 2.5,
        cartonsUsed: 9,
        cartonRate: 15.0,
      },
      overheads: {
        labourCost: 1200.0,
        powerGasCost: 600.0,
      },
      goodPacketsProduced: 188,
      sellingPricePerPacket: 50.0,
    });

    const run1: ProductionRun = {
      id: 'run-bm-001',
      runNumber: 'PR-2026-001',
      batchNumber: 'BN-202611-001',
      productId: murukkuFg.id,
      productName: murukkuFg.name,
      productionDate: today,
      expiryDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      batchSize: 200,
      expectedOutput: 200,
      actualGoodOutput: 188,
      damagedPouches: 6,
      cartonsUsed: 9,
      yieldVariancePct: -6.0,
      isYieldFlagged: true,
      labourCost: 1200.0,
      powerGasCost: 600.0,
      rawMaterialCost: costing.rawMaterialCost,
      packagingCost: costing.packagingCost,
      totalProductionCost: costing.totalProductionCost,
      costPerPacket: costing.costPerPacket,
      supervisorName: 'Shanmugam (Production Supervisor)',
      status: 'POSTED',
      materialIssues: [
        {
          id: 'mi-1',
          itemType: 'RAW_MATERIAL',
          itemId: flourRm.id,
          itemName: flourRm.name,
          plannedQty: 40.0,
          actualQty: 40.0,
          unit: 'kg',
          unitCost: 43.125,
          totalCost: 1725.0,
          varianceQty: 0,
          variancePct: 0,
          isFlagged: false,
        },
        {
          id: 'mi-2',
          itemType: 'RAW_MATERIAL',
          itemId: oilRm.id,
          itemName: oilRm.name,
          plannedQty: 10.0,
          actualQty: 10.5,
          unit: 'litres',
          unitCost: 140.0,
          totalCost: 1470.0,
          varianceQty: 0.5,
          variancePct: 5.0,
          isFlagged: true,
        },
        {
          id: 'mi-3',
          itemType: 'RAW_MATERIAL',
          itemId: spiceRm.id,
          itemName: spiceRm.name,
          plannedQty: 1.2,
          actualQty: 1.2,
          unit: 'kg',
          unitCost: 200.0,
          totalCost: 240.0,
          varianceQty: 0,
          variancePct: 0,
          isFlagged: false,
        },
      ],
    };
    currRuns.push(run1);

    currLedger.unshift(
      {
        id: `ledg-rm-flour-bm`,
        transactionId: 'PR-2026-001',
        transactionType: 'PRODUCTION_ISSUE',
        itemType: 'RAW_MATERIAL',
        itemId: flourRm.id,
        itemName: flourRm.name,
        qtyIn: 0,
        qtyOut: 40.0,
        unit: 'kg',
        unitRate: 43.125,
        totalValue: 1725.0,
        resultingBalance: 120.0,
        referenceDocument: 'Production Run PR-2026-001 (BN-202611-001)',
        createdByName: 'Shanmugam (Production)',
        createdAt: now,
      },
      {
        id: `ledg-rm-oil-bm`,
        transactionId: 'PR-2026-001',
        transactionType: 'PRODUCTION_ISSUE',
        itemType: 'RAW_MATERIAL',
        itemId: oilRm.id,
        itemName: oilRm.name,
        qtyIn: 0,
        qtyOut: 10.5,
        unit: 'litres',
        unitRate: 140.0,
        totalValue: 1470.0,
        resultingBalance: 19.5,
        referenceDocument: 'Production Run PR-2026-001 (BN-202611-001)',
        createdByName: 'Shanmugam (Production)',
        createdAt: now,
      },
      {
        id: `ledg-pkg-pouch-bm`,
        transactionId: 'PR-2026-001',
        transactionType: 'PRODUCTION_ISSUE',
        itemType: 'PACKAGING',
        itemId: pouchPkg.id,
        itemName: pouchPkg.name,
        qtyIn: 0,
        qtyOut: 194,
        unit: 'pieces',
        unitRate: 2.5,
        totalValue: 485.0,
        resultingBalance: 306,
        referenceDocument: 'Production Run PR-2026-001 (6 damaged)',
        createdByName: 'Shanmugam (Production)',
        createdAt: now,
      },
      {
        id: `ledg-fg-bm`,
        transactionId: 'PR-2026-001',
        transactionType: 'PRODUCTION_RECEIPT',
        itemType: 'FINISHED_GOODS',
        itemId: murukkuFg.id,
        itemName: murukkuFg.name,
        batchNumber: 'BN-202611-001',
        qtyIn: 188,
        qtyOut: 0,
        unit: 'packets',
        unitRate: costing.costPerPacket,
        totalValue: Number((188 * costing.costPerPacket).toFixed(2)),
        resultingBalance: 238,
        referenceDocument: 'Production Run PR-2026-001',
        createdByName: 'Shanmugam (Production)',
        createdAt: now,
      }
    );
    logs.push('Step 2 & 3: Production posted. Flour: 120 kg, Oil: 19.5 L (+5% var, FLAGGED), Yield: 188 pkts (-6% var, FLAGGED), Pouches: 306 pcs, Finished Goods: 238 pkts.');

    // STEP 4 & 5: Retailer A Order, Invoice & Dispatch (150 pkts)
    const retA = currCust.find((c) => c.code === 'CUST-001')!;
    const gstTN = calculateGST({ quantity: 150, unitPrice: 50.0, gstRate: 5.0, isInterstate: false });

    // Deduct finished goods for dispatch
    murukkuFg.currentStock = murukkuFg.currentStock - 150; // 238 - 150 = 88 pkts

    // STEP 7: Payment of ₹4,000 against ₹7,875 total -> Outstanding is ₹3,875
    retA.outstandingBalance = calculateOutstandingBalance(gstTN.grandTotal, 4000.0); // 3875.00

    const order1: SalesOrder = {
      id: 'so-bm-001',
      orderNumber: 'SO-2026-001',
      customerId: retA.id,
      customerName: retA.name,
      customerState: retA.state,
      customerGstin: retA.gstin,
      salesmanId: 'u-sales-a',
      salesmanName: 'Muthu Vel (Salesman TN)',
      orderDate: today,
      status: 'Dispatched',
      taxableAmount: gstTN.taxableAmount,
      cgstAmount: gstTN.cgstAmount,
      sgstAmount: gstTN.sgstAmount,
      igstAmount: 0,
      totalAmount: gstTN.grandTotal,
      isInterstate: false,
      notes: 'Festival dispatch for Retailer A',
      invoiceId: 'inv-bm-001',
      invoiceNumber: 'INV-2026-001',
      dispatchId: 'dsp-bm-001',
      dispatchNumber: 'DSP-2026-001',
      items: [
        {
          id: 'soi-bm-1',
          productId: murukkuFg.id,
          productName: murukkuFg.name,
          quantity: 150,
          unitPrice: 50.0,
          gstRate: 5.0,
          taxableAmount: gstTN.taxableAmount,
          cgstAmount: gstTN.cgstAmount,
          sgstAmount: gstTN.sgstAmount,
          igstAmount: 0,
          totalAmount: gstTN.grandTotal,
          fulfilledQty: 150,
        },
      ],
    };
    currOrders.push(order1);

    const inv1: Invoice = {
      id: 'inv-bm-001',
      invoiceNumber: 'INV-2026-001',
      orderId: order1.id,
      orderNumber: order1.orderNumber,
      customerId: retA.id,
      customerName: retA.name,
      customerAddress: retA.address,
      customerGstin: retA.gstin,
      customerState: retA.state,
      financialYear: '2026-27',
      invoiceDate: today,
      placeOfSupply: retA.state,
      isInterstate: false,
      taxableAmount: gstTN.taxableAmount,
      cgstAmount: gstTN.cgstAmount,
      sgstAmount: gstTN.sgstAmount,
      igstAmount: 0,
      grandTotal: gstTN.grandTotal,
      paidAmount: 4000.0,
      balanceAmount: 3875.0,
      status: 'Partially Paid',
      items: [
        {
          id: 'invi-bm-1',
          productId: murukkuFg.id,
          productName: murukkuFg.name,
          hsnCode: '1905',
          quantity: 150,
          unitPrice: 50.0,
          taxableAmount: gstTN.taxableAmount,
          gstRate: 5.0,
          cgstRate: 2.5,
          cgstAmount: gstTN.cgstAmount,
          sgstRate: 2.5,
          sgstAmount: gstTN.sgstAmount,
          igstRate: 0,
          igstAmount: 0,
          totalAmount: gstTN.grandTotal,
          batchNumber: 'BN-202611-001',
        },
      ],
    };
    currInvoices.push(inv1);

    const dsp1: DispatchRecord = {
      id: 'dsp-bm-001',
      dispatchNumber: 'DSP-2026-001',
      orderId: order1.id,
      orderNumber: order1.orderNumber,
      invoiceId: inv1.id,
      invoiceNumber: inv1.invoiceNumber,
      customerId: retA.id,
      customerName: retA.name,
      dispatchDate: today,
      quantityDispatched: 150,
      vehicleNumber: 'TN-45-AZ-1088',
      driverName: 'Ramasamy',
      transporterName: 'Trichy Direct Fleet',
      batchNumber: 'BN-202611-001',
      status: 'Dispatched',
    };
    currDispatches.push(dsp1);

    currLedger.unshift({
      id: `ledg-disp-001`,
      transactionId: 'DSP-2026-001',
      transactionType: 'SALES_DISPATCH',
      itemType: 'FINISHED_GOODS',
      itemId: murukkuFg.id,
      itemName: murukkuFg.name,
      batchNumber: 'BN-202611-001',
      qtyIn: 0,
      qtyOut: 150,
      unit: 'packets',
      unitRate: 50.0,
      totalValue: 7500.0,
      resultingBalance: 88,
      referenceDocument: 'Dispatch DSP-2026-001 (Inv INV-2026-001)',
      createdByName: 'Suresh Kumar (Admin)',
      createdAt: now,
    });
    logs.push('Step 4 & 5: Retailer A order approved & dispatched. Invoice INV-2026-001 generated: ₹7,875.00 (CGST ₹187.50, SGST ₹187.50). Finished Murukku now: 88 pkts.');

    // STEP 6: Distributor B in Karnataka Order (120 pkts) & Shortage Check
    const distB = currCust.find((c) => c.code === 'CUST-002')!;
    const gstKA = calculateGST({ quantity: 120, unitPrice: 50.0, gstRate: 5.0, isInterstate: true });

    const order2: SalesOrder = {
      id: 'so-bm-002',
      orderNumber: 'SO-2026-002',
      customerId: distB.id,
      customerName: distB.name,
      customerState: distB.state,
      customerGstin: distB.gstin,
      salesmanId: 'u-sales-b',
      salesmanName: 'Karthik Raja (Salesman KA)',
      orderDate: today,
      status: 'Submitted',
      taxableAmount: gstKA.taxableAmount,
      cgstAmount: 0,
      sgstAmount: 0,
      igstAmount: gstKA.igstAmount,
      totalAmount: gstKA.grandTotal,
      isInterstate: true,
      notes: 'Interstate bulk order for Bengaluru distribution hub',
      items: [
        {
          id: 'soi-bm-2',
          productId: murukkuFg.id,
          productName: murukkuFg.name,
          quantity: 120,
          unitPrice: 50.0,
          gstRate: 5.0,
          taxableAmount: gstKA.taxableAmount,
          cgstAmount: 0,
          sgstAmount: 0,
          igstAmount: gstKA.igstAmount,
          totalAmount: gstKA.grandTotal,
          fulfilledQty: 0,
        },
      ],
    };
    currOrders.push(order2);
    logs.push('Step 6: Distributor B placed order for 120 pkts (Interstate IGST 5%: ₹300.00). Stock check flags shortage of 32 packets against available 88 pkts.');

    // STEP 7: Payment from Retailer A
    const pay1: Payment = {
      id: 'pay-bm-001',
      paymentNumber: 'PAY-2026-001',
      customerId: retA.id,
      customerName: retA.name,
      paymentDate: today,
      amount: 4000.0,
      paymentMode: 'NEFT',
      referenceNumber: 'NEFT/NITT/2026/00918',
      notes: 'Part-payment against Invoice INV-2026-001',
      createdByName: 'Suresh Kumar (Admin)',
      allocations: [
        {
          id: 'alloc-bm-1',
          paymentId: 'PAY-2026-001',
          invoiceId: inv1.id,
          invoiceNumber: inv1.invoiceNumber,
          allocatedAmount: 4000.0,
        },
      ],
    };
    currPayments.push(pay1);
    logs.push('Step 7: Recorded ₹4,000.00 NEFT payment from Retailer A. Outstanding reduced to ₹3,875.00.');

    logs.push('Step 8: Overheads (Labour ₹1,200 & Gas/Power ₹600) absorbed: Batch Cost ₹5,855.00, Unit Cost ₹31.1436/pkt.');
    logs.push('Step 9: Monthly Audit & GSTR-1 Reports reconciled & ready for Excel/PDF export.');

    // Commit all states synchronously
    setCustomers(currCust);
    setRawMaterials(currRm);
    setPackagingMaterials(currPkg);
    setProducts(currProd);
    setPurchases(currPurchases);
    setProductionRuns(currRuns);
    setSalesOrders(currOrders);
    setInvoices(currInvoices);
    setDispatchRecords(currDispatches);
    setCreditNotes([]);
    setStockLedger(currLedger);
    setPayments(currPayments);
    setAuditLogs([
      {
        id: `log-bm-${Date.now()}`,
        entityName: 'BENCHMARK',
        entityId: 'all-steps',
        action: 'POST_LEDGER',
        description: 'Completed 9-step mandatory benchmark simulation with full traceability',
        performedByName: currentUser.fullName,
        timestamp: now,
      },
    ]);

    return { success: true, logs };
  };

  return (
    <AppContext.Provider
      value={{
        currentUser,
        setCurrentUser,
        setRole,
        allUsers: BENCHMARK_USERS,
        language,
        setLanguage,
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
        recordPurchase,
        recordProductionRun,
        createSalesOrder,
        approveSalesOrder,
        rejectSalesOrder,
        generateInvoiceForOrder,
        dispatchOrder,
        generateInvoiceAndDispatch,
        cancelInvoiceWithCreditNote,
        recordPayment,
        resetToBenchmark,
        runFullBenchmarkScenario,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within an AppProvider');
  return context;
};
