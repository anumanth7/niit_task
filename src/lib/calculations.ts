/**
 * FactoryFlow Core Calculation Engine
 * 
 * Strict decimal precision for:
 * 1. Stock ledger reconciliation
 * 2. Weighted-average raw material valuation
 * 3. Bill of Materials consumption & variance analysis
 * 4. Yield variance & tolerance flagging
 * 5. GST calculations (CGST/SGST intra-state vs IGST inter-state)
 * 6. Product costing & gross margin analysis
 * 7. Accounts receivable & outstanding aging
 * 8. Unit conversions (kg <-> g, L <-> ml, carton <-> packets)
 * 9. Credit note and invoice cancellation math
 */

export interface StockMovement {
  id?: string;
  item_id: string;
  item_name: string;
  item_type: 'RAW_MATERIAL' | 'PACKAGING' | 'FINISHED_GOODS';
  type: 'OPENING_STOCK' | 'PURCHASE_RECEIPT' | 'PRODUCTION_ISSUE' | 'PRODUCTION_RECEIPT' | 'SALES_DISPATCH' | 'DAMAGE_WRITE_OFF' | 'ADJUSTMENT' | 'SALES_RETURN' | 'CREDIT_NOTE_REVERSAL';
  qty_in: number;
  qty_out: number;
  unit: string;
  unit_rate: number;
  date: string;
  ref_doc: string;
}

// =========================================================================
// UNIT CONVERSION ENGINE (Section 4.3 of Problem Statement)
// 1 carton = 20 packets, 1 kg = 1000 g, 1 L = 1000 ml
// =========================================================================

export function convertCartonsToPackets(cartons: number, packetsPerCarton: number = 20): number {
  return Number((cartons * packetsPerCarton).toFixed(4));
}

export function convertPacketsToCartons(packets: number, packetsPerCarton: number = 20): number {
  return Number((packets / packetsPerCarton).toFixed(4));
}

export function convertKgToGrams(kg: number): number {
  return Number((kg * 1000).toFixed(4));
}

export function convertGramsToKg(g: number): number {
  return Number((g / 1000).toFixed(4));
}

export function convertLitresToMl(l: number): number {
  return Number((l * 1000).toFixed(4));
}

export function convertMlToLitres(ml: number): number {
  return Number((ml / 1000).toFixed(4));
}

/**
 * Standardize any compatible unit to its base representation
 */
export function convertUnit(
  quantity: number,
  fromUnit: string,
  toUnit: string,
  packetsPerCarton: number = 20
): number {
  if (fromUnit === toUnit) return quantity;

  // Weight
  if (fromUnit === 'kg' && toUnit === 'g') return convertKgToGrams(quantity);
  if (fromUnit === 'g' && toUnit === 'kg') return convertGramsToKg(quantity);

  // Volume
  if (fromUnit === 'litres' && toUnit === 'ml') return convertLitresToMl(quantity);
  if (fromUnit === 'ml' && toUnit === 'litres') return convertMlToLitres(quantity);

  // Cartons / Packets
  if (fromUnit === 'cartons' && toUnit === 'packets') return convertCartonsToPackets(quantity, packetsPerCarton);
  if (fromUnit === 'packets' && toUnit === 'cartons') return convertPacketsToCartons(quantity, packetsPerCarton);

  throw new Error(`Incompatible unit conversion from ${fromUnit} to ${toUnit}`);
}

export interface WeightedAvgCostResult {
  newStock: number;
  newRate: number;
  totalValue: number;
}

/**
 * Calculate Weighted Average Cost (WAC) when receiving new inventory lots.
 */
export function calculateWeightedAverageCost(
  currentStock: number,
  currentRate: number,
  purchaseQty: number,
  purchaseRate: number
): WeightedAvgCostResult {
  const currentTotalVal = currentStock * currentRate;
  const purchaseTotalVal = purchaseQty * purchaseRate;
  const newStock = Number((currentStock + purchaseQty).toFixed(4));

  if (newStock <= 0) {
    return { newStock: 0, newRate: purchaseRate, totalValue: 0 };
  }

  const newRate = Number(((currentTotalVal + purchaseTotalVal) / newStock).toFixed(4));
  const totalValue = Number((newStock * newRate).toFixed(2));

  return { newStock, newRate, totalValue };
}

/**
 * Reconcile stock balance from an array of immutable ledger movements.
 */
export function reconcileStockBalance(movements: StockMovement[]): number {
  const balance = movements.reduce((acc, mov) => {
    return acc + (mov.qty_in || 0) - (mov.qty_out || 0);
  }, 0);
  return Number(balance.toFixed(4));
}

export interface VarianceResult {
  varianceQty: number;
  variancePct: number;
  isFlagged: boolean;
}

/**
 * Consumption Variance:
 * ((Actual Consumption - Planned Consumption) / Planned Consumption) * 100
 */
export function calculateConsumptionVariance(
  plannedQty: number,
  actualQty: number,
  tolerancePct: number = 3.0
): VarianceResult {
  if (plannedQty <= 0) {
    return { varianceQty: 0, variancePct: 0, isFlagged: false };
  }
  const varianceQty = Number((actualQty - plannedQty).toFixed(4));
  const variancePct = Number(((varianceQty / plannedQty) * 100).toFixed(2));
  const isFlagged = Math.abs(variancePct) > tolerancePct;

  return { varianceQty, variancePct, isFlagged };
}

/**
 * Yield Variance:
 * ((Actual Good Output - Expected Output) / Expected Output) * 100
 */
export function calculateYieldVariance(
  expectedOutput: number,
  actualOutput: number,
  tolerancePct: number = 3.0
): VarianceResult {
  if (expectedOutput <= 0) {
    return { varianceQty: 0, variancePct: 0, isFlagged: false };
  }
  const varianceQty = Number((actualOutput - expectedOutput).toFixed(4));
  const variancePct = Number(((varianceQty / expectedOutput) * 100).toFixed(2));
  const isFlagged = Math.abs(variancePct) > tolerancePct;

  return { varianceQty, variancePct, isFlagged };
}

export interface ProductionCostingParams {
  rawMaterials: { name: string; qty: number; rate: number }[];
  packaging: {
    goodPouches: number;
    damagedPouches: number;
    pouchRate: number;
    cartonsUsed: number;
    cartonRate: number;
  };
  overheads: {
    labourCost: number;
    powerGasCost: number;
  };
  goodPacketsProduced: number;
  sellingPricePerPacket: number;
}

export interface ProductionCostingResult {
  rawMaterialCost: number;
  packagingCost: number;
  overheadsCost: number;
  totalProductionCost: number;
  costPerPacket: number;
  sellingPrice: number;
  grossMarginPerPacket: number;
  grossMarginPct: number;
}

/**
 * Complete Product Costing Engine for Food Manufacturing Batches
 */
export function calculateBatchCosting(params: ProductionCostingParams): ProductionCostingResult {
  const rawMaterialCost = Number(
    params.rawMaterials.reduce((acc, rm) => acc + rm.qty * rm.rate, 0).toFixed(2)
  );

  const pouchesTotal = params.packaging.goodPouches + params.packaging.damagedPouches;
  const packagingCost = Number(
    (pouchesTotal * params.packaging.pouchRate + params.packaging.cartonsUsed * params.packaging.cartonRate).toFixed(2)
  );

  const overheadsCost = Number(
    (params.overheads.labourCost + params.overheads.powerGasCost).toFixed(2)
  );

  const totalProductionCost = Number(
    (rawMaterialCost + packagingCost + overheadsCost).toFixed(2)
  );

  const costPerPacket = params.goodPacketsProduced > 0
    ? Number((totalProductionCost / params.goodPacketsProduced).toFixed(4))
    : 0;

  const sellingPrice = params.sellingPricePerPacket;
  const grossMarginPerPacket = Number((sellingPrice - costPerPacket).toFixed(4));
  const grossMarginPct = sellingPrice > 0
    ? Number(((grossMarginPerPacket / sellingPrice) * 100).toFixed(2))
    : 0;

  return {
    rawMaterialCost,
    packagingCost,
    overheadsCost,
    totalProductionCost,
    costPerPacket,
    sellingPrice,
    grossMarginPerPacket,
    grossMarginPct,
  };
}

export interface GSTCalculationParams {
  quantity: number;
  unitPrice: number;
  gstRate: number; // e.g. 5 for 5%
  isInterstate: boolean; // true = IGST, false = CGST + SGST
}

export interface GSTCalculationResult {
  taxableAmount: number;
  cgstRate: number;
  cgstAmount: number;
  sgstRate: number;
  sgstAmount: number;
  igstRate: number;
  igstAmount: number;
  totalGst: number;
  grandTotal: number;
}

/**
 * GST Calculation (Tamil Nadu intra-state vs Interstate IGST)
 */
export function calculateGST(params: GSTCalculationParams): GSTCalculationResult {
  const taxableAmount = Number((params.quantity * params.unitPrice).toFixed(2));
  
  if (params.isInterstate) {
    const igstRate = params.gstRate;
    const igstAmount = Number(((taxableAmount * igstRate) / 100).toFixed(2));
    const totalGst = igstAmount;
    const grandTotal = Number((taxableAmount + totalGst).toFixed(2));
    return {
      taxableAmount,
      cgstRate: 0,
      cgstAmount: 0,
      sgstRate: 0,
      sgstAmount: 0,
      igstRate,
      igstAmount,
      totalGst,
      grandTotal,
    };
  } else {
    const halfRate = params.gstRate / 2;
    const cgstRate = halfRate;
    const sgstRate = halfRate;
    const cgstAmount = Number(((taxableAmount * cgstRate) / 100).toFixed(2));
    const sgstAmount = Number(((taxableAmount * sgstRate) / 100).toFixed(2));
    const totalGst = Number((cgstAmount + sgstAmount).toFixed(2));
    const grandTotal = Number((taxableAmount + totalGst).toFixed(2));
    return {
      taxableAmount,
      cgstRate,
      cgstAmount,
      sgstRate,
      sgstAmount,
      igstRate: 0,
      igstAmount: 0,
      totalGst,
      grandTotal,
    };
  }
}

/**
 * Check stock sufficiency for dispatch
 */
export function checkStockAvailability(requestedQty: number, availableQty: number) {
  const isSufficient = availableQty >= requestedQty;
  const shortageQty = isSufficient ? 0 : Number((requestedQty - availableQty).toFixed(4));
  return {
    isSufficient,
    availableQty,
    requestedQty,
    shortageQty,
    message: isSufficient
      ? `Stock sufficient (${availableQty} available)`
      : `Insufficient stock: Shortage of ${shortageQty} units (Requested: ${requestedQty}, Available: ${availableQty})`,
  };
}

/**
 * Calculate Accounts Receivable Outstanding Balance
 */
export function calculateOutstandingBalance(
  invoiceTotal: number,
  allocatedPayments: number,
  creditNotes: number = 0
): number {
  return Number((invoiceTotal - allocatedPayments - creditNotes).toFixed(2));
}

/**
 * Aging Buckets: 0-30, 31-60, 61-90, 90+ days
 */
export function getAgingBucket(invoiceDateStr: string, asOfDateStr?: string): '0-30' | '31-60' | '61-90' | '90+' {
  const invoiceDate = new Date(invoiceDateStr).getTime();
  const asOfDate = asOfDateStr ? new Date(asOfDateStr).getTime() : new Date().getTime();
  const diffDays = Math.floor((asOfDate - invoiceDate) / (1000 * 60 * 60 * 24));

  if (diffDays <= 30) return '0-30';
  if (diffDays <= 60) return '31-60';
  if (diffDays <= 90) return '61-90';
  return '90+';
}

// =========================================================================
// DYNAMIC BILL OF MATERIALS (BOM) ENGINE (Section 4.4 of Problem Statement)
// Dynamic component variance, batch scaling, and multi-product calculation
// =========================================================================

export interface DynamicBOMItem {
  id: string;
  name: string;
  type: 'RAW_MATERIAL' | 'PACKAGING';
  standardQty: number; // per standard batch
  unit: string;
  unitCost: number; // current WAC or standard cost
}

export interface DynamicBOMParams {
  bomVersion: string;
  standardBatchSize: number;
  expectedOutput: number;
  tolerancePct: number;
  requestedBatchSize: number;
  actualGoodOutput: number;
  items: DynamicBOMItem[];
  actualIssues: { [itemId: string]: number };
  damagedPackagingCost?: number;
  cartonsCost?: number;
  labourCost: number;
  powerGasCost: number;
  sellingPrice: number;
}

export interface DynamicBOMResult {
  scalingFactor: number;
  expectedOutputScaled: number;
  yieldVariancePct: number;
  isYieldFlagged: boolean;
  componentVariances: {
    itemId: string;
    name: string;
    plannedQty: number;
    actualQty: number;
    unit: string;
    varianceQty: number;
    variancePct: number;
    isFlagged: boolean;
    totalCost: number;
  }[];
  rawMaterialCost: number;
  packagingCost: number;
  overheadsCost: number;
  totalProductionCost: number;
  costPerPacket: number;
  grossMarginPerPacket: number;
  grossMarginPct: number;
}

export function calculateDynamicBOM(params: DynamicBOMParams): DynamicBOMResult {
  const scalingFactor = Number((params.requestedBatchSize / params.standardBatchSize).toFixed(4));
  const expectedOutputScaled = Number((params.expectedOutput * scalingFactor).toFixed(4));
  
  const yieldVar = calculateYieldVariance(expectedOutputScaled, params.actualGoodOutput, params.tolerancePct);

  let rawMaterialCost = 0;
  let packagingCost = (params.damagedPackagingCost || 0) + (params.cartonsCost || 0);

  const componentVariances = params.items.map((item) => {
    const plannedQty = Number((item.standardQty * scalingFactor).toFixed(4));
    const actualQty = params.actualIssues[item.id] !== undefined ? params.actualIssues[item.id] : plannedQty;
    const consVar = calculateConsumptionVariance(plannedQty, actualQty, params.tolerancePct);
    const lineCost = Number((actualQty * item.unitCost).toFixed(2));

    if (item.type === 'RAW_MATERIAL') {
      rawMaterialCost += lineCost;
    } else {
      packagingCost += lineCost;
    }

    return {
      itemId: item.id,
      name: item.name,
      plannedQty,
      actualQty,
      unit: item.unit,
      varianceQty: consVar.varianceQty,
      variancePct: consVar.variancePct,
      isFlagged: consVar.isFlagged,
      totalCost: lineCost,
    };
  });

  const overheadsCost = Number((params.labourCost + params.powerGasCost).toFixed(2));
  const totalProductionCost = Number((rawMaterialCost + packagingCost + overheadsCost).toFixed(2));
  const costPerPacket = params.actualGoodOutput > 0
    ? Number((totalProductionCost / params.actualGoodOutput).toFixed(4))
    : 0;
  const grossMarginPerPacket = Number((params.sellingPrice - costPerPacket).toFixed(4));
  const grossMarginPct = params.sellingPrice > 0
    ? Number(((grossMarginPerPacket / params.sellingPrice) * 100).toFixed(2))
    : 0;

  return {
    scalingFactor,
    expectedOutputScaled,
    yieldVariancePct: yieldVar.variancePct,
    isYieldFlagged: yieldVar.isFlagged,
    componentVariances,
    rawMaterialCost: Number(rawMaterialCost.toFixed(2)),
    packagingCost: Number(packagingCost.toFixed(2)),
    overheadsCost,
    totalProductionCost,
    costPerPacket,
    grossMarginPerPacket,
    grossMarginPct,
  };
}

/**
 * Validate customer assignment to salesman
 */
export function validateCustomerSalesmanAssignment(
  userRole: string,
  userId: string,
  customerAssignedSalesmanId?: string
): { isValid: boolean; message?: string } {
  if (userRole === 'SALESMAN') {
    if (!customerAssignedSalesmanId || customerAssignedSalesmanId !== userId) {
      return {
        isValid: false,
        message: 'Unauthorized: Salesman can only place orders for assigned customers',
      };
    }
  }
  return { isValid: true };
}

/**
 * Validate payment allocation does not exceed remaining balance
 */
export function validatePaymentAllocation(
  paymentAmount: number,
  invoiceBalance: number
): { isValid: boolean; message?: string } {
  if (paymentAmount <= 0) {
    return { isValid: false, message: 'Payment amount must be greater than zero' };
  }
  if (paymentAmount > invoiceBalance) {
    return {
      isValid: false,
      message: `Payment amount ₹${paymentAmount.toFixed(2)} exceeds remaining invoice balance ₹${invoiceBalance.toFixed(2)}`,
    };
  }
  return { isValid: true };
}

