export type UserRole = 'SALESMAN' | 'ADMIN' | 'PRODUCTION' | 'AUDITOR' | 'OWNER';

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  phone?: string;
}

export interface Customer {
  id: string;
  code: string;
  name: string;
  contactPerson: string;
  phone: string;
  email: string;
  address: string;
  state: string; // e.g., 'Tamil Nadu', 'Karnataka'
  gstin?: string;
  creditLimit: number;
  outstandingBalance: number;
  assignedSalesmanId?: string;
}

export interface Supplier {
  id: string;
  code: string;
  name: string;
  contactPerson: string;
  phone: string;
  email: string;
  address: string;
  state: string;
  gstin?: string;
}

export interface RawMaterial {
  id: string;
  code: string;
  name: string;
  category: 'FLOUR' | 'OIL' | 'SPICE_MIX' | 'PULSES' | 'SALT' | 'OTHER';
  unit: 'kg' | 'litres' | 'g' | 'ml';
  reorderLevel: number;
  currentStock: number;
  weightedAvgCost: number;
}

export interface PackagingMaterial {
  id: string;
  code: string;
  name: string;
  type: 'POUCH' | 'CARTON' | 'LABEL' | 'TAPE';
  unit: 'pieces' | 'cartons' | 'rolls';
  capacityPackets: number; // e.g. 20 packets per carton
  reorderLevel: number;
  currentStock: number;
  standardCost: number;
}

export interface FinishedProduct {
  id: string;
  code: string;
  name: string;
  hsnCode: string;
  packSize: string;
  unit: string;
  sellingPrice: number;
  standardCost?: number; // Standard batch unit cost (e.g. ₹31.14/pkt)
  gstRate: number;
  currentStock: number;
  reorderLevel: number;
  shelfLifeDays?: number; // e.g. 90 days for fried snacks
}

export interface BOMItem {
  id: string;
  itemType: 'RAW_MATERIAL' | 'PACKAGING';
  materialId: string;
  materialName: string;
  standardQty: number;
  unit: string;
}

export interface BOMHeader {
  id: string;
  productId: string;
  productName: string;
  version: string;
  batchSizePackets: number;
  expectedOutputPackets: number;
  tolerancePct: number;
  items: BOMItem[];
}

export interface PurchaseItem {
  id: string;
  itemType: 'RAW_MATERIAL' | 'PACKAGING';
  itemId: string;
  itemName: string;
  quantity: number;
  unit: string;
  unitRate: number;
  taxableAmount: number;
  gstRate: number;
  totalAmount: number;
}

export interface Purchase {
  id: string;
  purchaseNumber: string;
  supplierId: string;
  supplierName: string;
  purchaseDate: string;
  taxableAmount: number;
  gstAmount: number;
  grandTotal: number;
  status: 'COMPLETED' | 'CANCELLED';
  createdBy: string;
  items: PurchaseItem[];
}

export interface ProductionMaterialIssue {
  id: string;
  itemType: 'RAW_MATERIAL' | 'PACKAGING';
  itemId: string;
  itemName: string;
  plannedQty: number;
  actualQty: number;
  unit: string;
  unitCost: number;
  totalCost: number;
  varianceQty: number;
  variancePct: number;
  isFlagged: boolean;
}

export interface ProductionRun {
  id: string;
  runNumber: string;
  batchNumber: string; // e.g. BATCH-202611-001
  productId: string;
  productName: string;
  productionDate: string;
  expiryDate: string; // Shelf-life tracking
  batchSize: number;
  expectedOutput: number;
  actualGoodOutput: number;
  damagedPouches: number;
  cartonsUsed: number;
  yieldVariancePct: number;
  isYieldFlagged: boolean;
  labourCost: number;
  powerGasCost: number;
  rawMaterialCost: number;
  packagingCost: number;
  totalProductionCost: number;
  costPerPacket: number;
  supervisorName: string;
  status: 'POSTED' | 'CANCELLED';
  materialIssues: ProductionMaterialIssue[];
}

export interface SalesOrderItem {
  id: string;
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  gstRate: number;
  taxableAmount: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  totalAmount: number;
  fulfilledQty: number;
}

export type OrderStatus = 'Submitted' | 'Under Review' | 'Approved' | 'Rejected' | 'Invoiced' | 'Dispatched' | 'Cancelled';

export interface SalesOrder {
  id: string;
  orderNumber: string;
  customerId: string;
  customerName: string;
  customerState: string;
  customerGstin?: string;
  salesmanId: string;
  salesmanName: string;
  orderDate: string;
  status: OrderStatus;
  taxableAmount: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  totalAmount: number;
  isInterstate: boolean;
  notes?: string;
  items: SalesOrderItem[];
  invoiceId?: string;
  invoiceNumber?: string;
  dispatchId?: string;
  dispatchNumber?: string;
  rejectionReason?: string;
}

export interface InvoiceItem {
  id: string;
  productId: string;
  productName: string;
  hsnCode: string;
  quantity: number;
  unitPrice: number;
  taxableAmount: number;
  gstRate: number;
  cgstRate: number;
  cgstAmount: number;
  sgstRate: number;
  sgstAmount: number;
  igstRate: number;
  igstAmount: number;
  totalAmount: number;
  batchNumber?: string;
  expiryDate?: string;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  orderId?: string;
  orderNumber?: string;
  customerId: string;
  customerName: string;
  customerAddress: string;
  customerGstin?: string;
  customerState: string;
  financialYear: string;
  invoiceDate: string;
  placeOfSupply: string;
  isInterstate: boolean;
  taxableAmount: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  grandTotal: number;
  paidAmount: number;
  balanceAmount: number;
  status: 'Posted' | 'Paid' | 'Partially Paid' | 'Cancelled';
  creditNoteId?: string;
  creditNoteNumber?: string;
  cancellationReason?: string;
  items: InvoiceItem[];
}

export interface CreditNote {
  id: string;
  creditNoteNumber: string; // e.g. CN-2026-001
  invoiceId: string;
  invoiceNumber: string;
  customerId: string;
  customerName: string;
  creditNoteDate: string;
  taxableAmount: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  grandTotal: number;
  reason: string;
  createdByName: string;
  stockRestored: boolean;
}

export interface DispatchRecord {
  id: string;
  dispatchNumber: string; // e.g. DSP-2026-001
  orderId: string;
  orderNumber: string;
  invoiceId: string;
  invoiceNumber: string;
  customerId: string;
  customerName: string;
  dispatchDate: string;
  quantityDispatched: number;
  vehicleNumber?: string;
  driverName?: string;
  transporterName?: string;
  batchNumber?: string;
  status: 'Dispatched' | 'Delivered' | 'Returned';
}

export interface StockLedgerEntry {
  id: string;
  transactionId: string;
  transactionType:
    | 'OPENING_STOCK'
    | 'PURCHASE_RECEIPT'
    | 'PRODUCTION_ISSUE'
    | 'PRODUCTION_RECEIPT'
    | 'SALES_DISPATCH'
    | 'DAMAGE_WRITE_OFF'
    | 'ADJUSTMENT'
    | 'SALES_RETURN'
    | 'CREDIT_NOTE_REVERSAL';
  itemType: 'RAW_MATERIAL' | 'PACKAGING' | 'FINISHED_GOODS';
  itemId: string;
  itemName: string;
  batchNumber?: string;
  qtyIn: number;
  qtyOut: number;
  unit: string;
  unitRate: number;
  totalValue: number;
  resultingBalance: number;
  referenceDocument: string;
  createdByName: string;
  createdAt: string;
}

export interface PaymentAllocation {
  id: string;
  paymentId: string;
  invoiceId: string;
  invoiceNumber: string;
  allocatedAmount: number;
}

export interface Payment {
  id: string;
  paymentNumber: string;
  customerId: string;
  customerName: string;
  paymentDate: string;
  amount: number;
  paymentMode: 'NEFT' | 'UPI' | 'Cheque' | 'Cash' | 'RTGS';
  referenceNumber: string;
  notes?: string;
  createdByName: string;
  allocations: PaymentAllocation[];
}

export interface AuditLog {
  id: string;
  entityName: string;
  entityId: string;
  action: 'CREATE' | 'UPDATE' | 'DELETE' | 'APPROVE' | 'REJECT' | 'INVOICE' | 'DISPATCH' | 'POST_LEDGER' | 'PAYMENT' | 'CREDIT_NOTE';
  description: string;
  performedByName: string;
  timestamp: string;
}
