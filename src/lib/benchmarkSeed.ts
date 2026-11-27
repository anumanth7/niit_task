import {
  Customer,
  Supplier,
  RawMaterial,
  PackagingMaterial,
  FinishedProduct,
  BOMHeader,
  UserProfile,
  StockLedgerEntry,
} from '../types';

export const BENCHMARK_USERS: UserProfile[] = [
  { id: 'u-admin', email: 'admin@factoryflow.in', fullName: 'Suresh Kumar (Admin)', role: 'ADMIN', phone: '+91 94431 11001' },
  { id: 'u-sales-a', email: 'salesman.a@factoryflow.in', fullName: 'Muthu Vel (Salesman TN)', role: 'SALESMAN', phone: '+91 94431 11002' },
  { id: 'u-sales-b', email: 'salesman.b@factoryflow.in', fullName: 'Karthik Raja (Salesman KA)', role: 'SALESMAN', phone: '+91 94431 11003' },
  { id: 'u-prod', email: 'production@factoryflow.in', fullName: 'Shanmugam (Production Supervisor)', role: 'PRODUCTION', phone: '+91 94431 11004' },
  { id: 'u-auditor', email: 'auditor@factoryflow.in', fullName: 'Rajaraman CA (Internal Auditor)', role: 'AUDITOR', phone: '+91 94431 11005' },
  { id: 'u-owner', email: 'owner@factoryflow.in', fullName: 'Annamalai Chettiar (Managing Partner)', role: 'OWNER', phone: '+91 94431 11000' },
];

export const DEMO_USER_PASSWORDS: Record<string, string> = {
  'admin@factoryflow.in': 'Anumanth@2026',
  'salesman.a@factoryflow.in': 'Anumanth@2026',
  'salesman.b@factoryflow.in': 'Anumanth@2026',
  'production@factoryflow.in': 'Anumanth@2026',
  'auditor@factoryflow.in': 'Anumanth@2026',
  'owner@factoryflow.in': 'Anumanth@2026',
};

export const BENCHMARK_CUSTOMERS: Customer[] = [
  {
    id: 'cust-ret-a',
    code: 'CUST-001',
    name: 'Sri Krishna Sweets & Retailer A',
    contactPerson: 'Srinivasan',
    phone: '+91 98421 22334',
    email: 'retailer.a@krishnasweets.com',
    address: '42 NSB Road, Main Bazaar, Tiruchirappalli, Tamil Nadu',
    state: 'Tamil Nadu',
    gstin: '33AAAAA1234A1Z5',
    creditLimit: 100000,
    outstandingBalance: 0,
    assignedSalesmanId: 'u-sales-a',
  },
  {
    id: 'cust-dist-b',
    code: 'CUST-002',
    name: 'Cauvery Food Distributors B',
    contactPerson: 'Venkatesh Rao',
    phone: '+91 98860 77889',
    email: 'orders@cauverydistributors.in',
    address: '15/2 BVK Iyengar Road, Bengaluru, Karnataka',
    state: 'Karnataka',
    gstin: '29BBBBB5678B1Z2',
    creditLimit: 150000,
    outstandingBalance: 0,
    assignedSalesmanId: 'u-sales-b',
  },
];

export const BENCHMARK_SUPPLIERS: Supplier[] = [
  {
    id: 'supp-01',
    code: 'SUPP-001',
    name: 'Sri Meenakshi Agro Traders',
    contactPerson: 'Sundaravadivel',
    phone: '+91 94422 33445',
    email: 'sales@meenakshiagro.com',
    address: 'East Masi Street, Madurai, Tamil Nadu',
    state: 'Tamil Nadu',
    gstin: '33CCCCM9988C1Z8',
  },
];

export const BENCHMARK_RAW_MATERIALS: RawMaterial[] = [
  {
    id: 'rm-flour',
    code: 'RM-FLOUR',
    name: 'Raw Flour Mix (Rice + Urad)',
    category: 'FLOUR',
    unit: 'kg',
    reorderLevel: 25,
    currentStock: 100, // Opening: 100 kg
    weightedAvgCost: 42.0, // Opening rate: ₹42/kg
  },
  {
    id: 'rm-oil',
    code: 'RM-OIL',
    name: 'Refined Cooking Oil',
    category: 'OIL',
    unit: 'litres',
    reorderLevel: 10,
    currentStock: 30, // Opening: 30 litres
    weightedAvgCost: 140.0, // Opening rate: ₹140/litre
  },
  {
    id: 'rm-spice',
    code: 'RM-SPICE',
    name: 'South Indian Murukku Spice Mix & Salt',
    category: 'SPICE_MIX',
    unit: 'kg',
    reorderLevel: 2,
    currentStock: 5, // Opening: 5 kg
    weightedAvgCost: 200.0, // Opening rate: ₹200/kg
  },
];

export const BENCHMARK_PACKAGING: PackagingMaterial[] = [
  {
    id: 'pkg-pouch',
    code: 'PKG-POUCH-200G',
    name: 'Printed Murukku Pouch 200g (Nitrogen Flushed)',
    type: 'POUCH',
    unit: 'pieces',
    capacityPackets: 1,
    reorderLevel: 100,
    currentStock: 500, // Opening: 500 pieces
    standardCost: 2.5, // Rate: ₹2.50/piece
  },
  {
    id: 'pkg-carton',
    code: 'PKG-CARTON',
    name: 'Corrugated Master Shipper Carton (Holds 20 Packets)',
    type: 'CARTON',
    unit: 'pieces',
    capacityPackets: 20, // 1 carton = 20 packets
    reorderLevel: 10,
    currentStock: 30, // Opening: 30 cartons
    standardCost: 15.0, // Rate: ₹15.00/carton
  },
];

export const BENCHMARK_PRODUCTS: FinishedProduct[] = [
  {
    id: 'prod-murukku-200g',
    code: 'FG-MURUKKU-200G',
    name: 'Traditional Murukku 200 g',
    hsnCode: '1905',
    packSize: '200 g',
    unit: 'packets',
    sellingPrice: 50.0, // Selling price: ₹50/packet
    gstRate: 5.0, // GST: 5%
    currentStock: 50, // Opening stock: 50 packets
    reorderLevel: 50,
  },
];

export const BENCHMARK_BOM: BOMHeader = {
  id: 'bom-murukku-v1',
  productId: 'prod-murukku-200g',
  productName: 'Traditional Murukku 200 g',
  version: 'v1.0 (Standard Benchmark)',
  batchSizePackets: 200,
  expectedOutputPackets: 200,
  tolerancePct: 3.0,
  items: [
    {
      id: 'bi-1',
      itemType: 'RAW_MATERIAL',
      materialId: 'rm-flour',
      materialName: 'Raw Flour Mix (Rice + Urad)',
      standardQty: 40.0, // 40 kg per batch
      unit: 'kg',
    },
    {
      id: 'bi-2',
      itemType: 'RAW_MATERIAL',
      materialId: 'rm-oil',
      materialName: 'Refined Cooking Oil',
      standardQty: 10.0, // 10 litres per batch
      unit: 'litres',
    },
    {
      id: 'bi-3',
      itemType: 'RAW_MATERIAL',
      materialId: 'rm-spice',
      materialName: 'South Indian Murukku Spice Mix & Salt',
      standardQty: 1.2, // 1.2 kg per batch
      unit: 'kg',
    },
    {
      id: 'bi-4',
      itemType: 'PACKAGING',
      materialId: 'pkg-pouch',
      materialName: 'Printed Murukku Pouch 200g',
      standardQty: 200, // 200 pouches per batch
      unit: 'pieces',
    },
    {
      id: 'bi-5',
      itemType: 'PACKAGING',
      materialId: 'pkg-carton',
      materialName: 'Corrugated Master Shipper Carton',
      standardQty: 10, // 10 cartons per batch (200/20)
      unit: 'pieces',
    },
  ],
};

export const BENCHMARK_OPENING_LEDGER: StockLedgerEntry[] = [
  {
    id: 'ledg-op-1',
    transactionId: 'TX-OP-FLOUR',
    transactionType: 'OPENING_STOCK',
    itemType: 'RAW_MATERIAL',
    itemId: 'rm-flour',
    itemName: 'Raw Flour Mix (Rice + Urad)',
    qtyIn: 100,
    qtyOut: 0,
    unit: 'kg',
    unitRate: 42.0,
    totalValue: 4200.0,
    resultingBalance: 100,
    referenceDocument: 'Opening Audit Inventory FY26',
    createdByName: 'System Initializer',
    createdAt: '2026-11-01T08:00:00Z',
  },
  {
    id: 'ledg-op-2',
    transactionId: 'TX-OP-OIL',
    transactionType: 'OPENING_STOCK',
    itemType: 'RAW_MATERIAL',
    itemId: 'rm-oil',
    itemName: 'Refined Cooking Oil',
    qtyIn: 30,
    qtyOut: 0,
    unit: 'litres',
    unitRate: 140.0,
    totalValue: 4200.0,
    resultingBalance: 30,
    referenceDocument: 'Opening Audit Inventory FY26',
    createdByName: 'System Initializer',
    createdAt: '2026-11-01T08:00:00Z',
  },
  {
    id: 'ledg-op-3',
    transactionId: 'TX-OP-SPICE',
    transactionType: 'OPENING_STOCK',
    itemType: 'RAW_MATERIAL',
    itemId: 'rm-spice',
    itemName: 'South Indian Murukku Spice Mix & Salt',
    qtyIn: 5,
    qtyOut: 0,
    unit: 'kg',
    unitRate: 200.0,
    totalValue: 1000.0,
    resultingBalance: 5,
    referenceDocument: 'Opening Audit Inventory FY26',
    createdByName: 'System Initializer',
    createdAt: '2026-11-01T08:00:00Z',
  },
  {
    id: 'ledg-op-4',
    transactionId: 'TX-OP-POUCH',
    transactionType: 'OPENING_STOCK',
    itemType: 'PACKAGING',
    itemId: 'pkg-pouch',
    itemName: 'Printed Murukku Pouch 200g',
    qtyIn: 500,
    qtyOut: 0,
    unit: 'pieces',
    unitRate: 2.5,
    totalValue: 1250.0,
    resultingBalance: 500,
    referenceDocument: 'Opening Audit Inventory FY26',
    createdByName: 'System Initializer',
    createdAt: '2026-11-01T08:00:00Z',
  },
  {
    id: 'ledg-op-5',
    transactionId: 'TX-OP-CARTON',
    transactionType: 'OPENING_STOCK',
    itemType: 'PACKAGING',
    itemId: 'pkg-carton',
    itemName: 'Corrugated Master Shipper Carton',
    qtyIn: 30,
    qtyOut: 0,
    unit: 'pieces',
    unitRate: 15.0,
    totalValue: 450.0,
    resultingBalance: 30,
    referenceDocument: 'Opening Audit Inventory FY26',
    createdByName: 'System Initializer',
    createdAt: '2026-11-01T08:00:00Z',
  },
  {
    id: 'ledg-op-6',
    transactionId: 'TX-OP-FG',
    transactionType: 'OPENING_STOCK',
    itemType: 'FINISHED_GOODS',
    itemId: 'prod-murukku-200g',
    itemName: 'Traditional Murukku 200 g',
    qtyIn: 50,
    qtyOut: 0,
    unit: 'packets',
    unitRate: 31.0,
    totalValue: 1550.0,
    resultingBalance: 50,
    referenceDocument: 'Opening Finished Stock FY26',
    createdByName: 'System Initializer',
    createdAt: '2026-11-01T08:00:00Z',
  },
];
