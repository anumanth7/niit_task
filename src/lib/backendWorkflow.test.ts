import { describe, it, expect } from 'vitest';
import {
  calculateWeightedAverageCost,
  calculateYieldVariance,
  calculateConsumptionVariance,
  calculateBatchCosting,
  calculateGST,
  checkStockAvailability,
  calculateOutstandingBalance,
  calculateDynamicBOM,
  validateCustomerSalesmanAssignment,
  validatePaymentAllocation,
  reconcileStockBalance,
  StockMovement,
} from './calculations';

describe('Backend Workflow & Critical Calculations Test Suite', () => {
  describe('1. Dynamic BOM Calculation & Scaling Engine', () => {
    it('scales standard 200-packet BOM dynamically to a 400-packet batch and flags variances', () => {
      const items = [
        { id: 'RM-FLOUR', name: 'Rice & Gram Flour', type: 'RAW_MATERIAL' as const, standardQty: 40.0, unit: 'kg', unitCost: 43.125 },
        { id: 'RM-OIL', name: 'Refined Groundnut Oil', type: 'RAW_MATERIAL' as const, standardQty: 10.0, unit: 'litres', unitCost: 140.0 },
        { id: 'RM-SPICE', name: 'Asafoetida & Spice Mix', type: 'RAW_MATERIAL' as const, standardQty: 1.2, unit: 'kg', unitCost: 200.0 },
        { id: 'PKG-POUCH', name: 'Printed 200g Pouch', type: 'PACKAGING' as const, standardQty: 200, unit: 'pieces', unitCost: 2.5 },
      ];

      // Request batch of 400 pkts (scaling factor 2.0)
      // Standard planned: Flour 80kg, Oil 20L, Spice 2.4kg, Pouch 400 pcs
      // Actual issues: Flour 80kg (0% var), Oil 21.2L (+6% var, FLAGGED), Spice 2.4kg, Pouches 410 (10 damaged)
      // Actual good output: 376 packets (-6% yield variance, FLAGGED)
      const result = calculateDynamicBOM({
        bomVersion: 'v2.1',
        standardBatchSize: 200,
        expectedOutput: 200,
        tolerancePct: 3.0,
        requestedBatchSize: 400,
        actualGoodOutput: 376,
        items,
        actualIssues: {
          'RM-FLOUR': 80.0,
          'RM-OIL': 21.2,
          'RM-SPICE': 2.4,
          'PKG-POUCH': 410,
        },
        damagedPackagingCost: 10 * 2.5,
        cartonsCost: 19 * 15.0,
        labourCost: 2400.0,
        powerGasCost: 1200.0,
        sellingPrice: 50.0,
      });

      expect(result.scalingFactor).toBe(2.0);
      expect(result.expectedOutputScaled).toBe(400);
      expect(result.yieldVariancePct).toBe(-6.0);
      expect(result.isYieldFlagged).toBe(true);

      const oilComponent = result.componentVariances.find((c) => c.itemId === 'RM-OIL');
      expect(oilComponent).toBeDefined();
      expect(oilComponent?.plannedQty).toBe(20.0);
      expect(oilComponent?.actualQty).toBe(21.2);
      expect(oilComponent?.variancePct).toBe(6.0);
      expect(oilComponent?.isFlagged).toBe(true);

      expect(result.totalProductionCost).toBeGreaterThan(0);
      expect(result.costPerPacket).toBeGreaterThan(0);
      expect(result.grossMarginPerPacket).toBe(Number((50.0 - result.costPerPacket).toFixed(4)));
    });
  });

  describe('2. Purchase Receipt & Valuation Handling', () => {
    it('correctly computes Weighted Average Cost on raw material receipt', () => {
      // Opening: 100 kg @ ₹42/kg = ₹4,200
      // Inward: 60 kg @ ₹45/kg = ₹2,700
      // Total: 160 kg @ ₹43.125/kg = ₹6,900
      const wac = calculateWeightedAverageCost(100, 42.0, 60, 45.0);
      expect(wac.newStock).toBe(160);
      expect(wac.newRate).toBe(43.125);
      expect(wac.totalValue).toBe(6900.0);
    });

    it('correctly computes inventory ledger balance from purchases and issues', () => {
      const movements: StockMovement[] = [
        { item_id: 'RM-FLOUR', item_name: 'Flour', item_type: 'RAW_MATERIAL', type: 'OPENING_STOCK', qty_in: 100, qty_out: 0, unit: 'kg', unit_rate: 42.0, date: '2026-11-01', ref_doc: 'OPENING' },
        { item_id: 'RM-FLOUR', item_name: 'Flour', item_type: 'RAW_MATERIAL', type: 'PURCHASE_RECEIPT', qty_in: 60, qty_out: 0, unit: 'kg', unit_rate: 45.0, date: '2026-11-05', ref_doc: 'PO-001' },
        { item_id: 'RM-FLOUR', item_name: 'Flour', item_type: 'RAW_MATERIAL', type: 'PRODUCTION_ISSUE', qty_in: 0, qty_out: 40, unit: 'kg', unit_rate: 43.125, date: '2026-11-06', ref_doc: 'PR-001' },
      ];

      const balance = reconcileStockBalance(movements);
      expect(balance).toBe(120.0);
    });
  });

  describe('3. Security & RBAC Invariants', () => {
    it('restricts salesman from placing orders for customers not assigned to them', () => {
      const salesmanId = 'u-sales-a';
      const assignedCustomerId = 'u-sales-a';
      const unassignedCustomerId = 'u-sales-b';

      const validCheck = validateCustomerSalesmanAssignment('SALESMAN', salesmanId, assignedCustomerId);
      expect(validCheck.isValid).toBe(true);

      const invalidCheck = validateCustomerSalesmanAssignment('SALESMAN', salesmanId, unassignedCustomerId);
      expect(invalidCheck.isValid).toBe(false);
      expect(invalidCheck.message).toContain('Unauthorized');
    });

    it('allows Admin, Production Staff, and Auditor to bypass salesman customer assignment checks', () => {
      const adminCheck = validateCustomerSalesmanAssignment('ADMIN', 'u-admin-1', 'u-sales-b');
      expect(adminCheck.isValid).toBe(true);

      const auditorCheck = validateCustomerSalesmanAssignment('AUDITOR', 'u-auditor-1', 'u-sales-b');
      expect(auditorCheck.isValid).toBe(true);
    });
  });

  describe('4. Sales, Stock Availability & Shortage Detection', () => {
    it('accurately identifies stock availability and detects shortage quantities', () => {
      // Benchmark Step 6 condition: Available = 88 pkts, Requested = 120 pkts
      const availableStock = 88;
      const requestedQty = 120;

      const check = checkStockAvailability(requestedQty, availableStock);
      expect(check.isSufficient).toBe(false);
      expect(check.shortageQty).toBe(32);
      expect(check.message).toContain('Shortage of 32');
    });

    it('verifies sufficient stock when available stock exceeds request', () => {
      const check = checkStockAvailability(50, 88);
      expect(check.isSufficient).toBe(true);
      expect(check.shortageQty).toBe(0);
    });
  });

  describe('5. Payment Allocation & Balance Invariants', () => {
    it('rejects payments that exceed the remaining invoice balance', () => {
      const invoiceBalance = 3875.0;
      const invalidPayment = 4000.0;

      const check = validatePaymentAllocation(invalidPayment, invoiceBalance);
      expect(check.isValid).toBe(false);
      expect(check.message).toContain('exceeds remaining invoice balance');
    });

    it('accepts valid exact or partial payments', () => {
      const invoiceBalance = 3875.0;
      const validPartial = 2000.0;
      const validFull = 3875.0;

      expect(validatePaymentAllocation(validPartial, invoiceBalance).isValid).toBe(true);
      expect(validatePaymentAllocation(validFull, invoiceBalance).isValid).toBe(true);
    });
  });

  describe('6. GST Dual Structure Validation', () => {
    it('calculates intra-state CGST 2.5% + SGST 2.5% for Tamil Nadu customers', () => {
      const gst = calculateGST({ quantity: 150, unitPrice: 50.0, gstRate: 5.0, isInterstate: false });
      expect(gst.taxableAmount).toBe(7500.0);
      expect(gst.cgstAmount).toBe(187.5);
      expect(gst.sgstAmount).toBe(187.5);
      expect(gst.igstAmount).toBe(0.0);
      expect(gst.grandTotal).toBe(7875.0);
    });

    it('calculates inter-state IGST 5% for Karnataka customers', () => {
      const gst = calculateGST({ quantity: 120, unitPrice: 50.0, gstRate: 5.0, isInterstate: true });
      expect(gst.taxableAmount).toBe(6000.0);
      expect(gst.cgstAmount).toBe(0.0);
      expect(gst.sgstAmount).toBe(0.0);
      expect(gst.igstAmount).toBe(300.0);
      expect(gst.grandTotal).toBe(6300.0);
    });
  });
});
