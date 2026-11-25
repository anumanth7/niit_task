import { describe, it, expect } from 'vitest';
import {
  calculateWeightedAverageCost,
  reconcileStockBalance,
  calculateConsumptionVariance,
  calculateYieldVariance,
  calculateBatchCosting,
  calculateGST,
  checkStockAvailability,
  calculateOutstandingBalance,
  StockMovement,
} from './calculations';

describe('FactoryFlow Benchmark Scenario Validations', () => {
  // Step 1: Flour Purchase & Weighted Average Cost
  it('Step 1: Weighted Average Cost for Flour matches benchmark (160 kg @ ₹43.125/kg)', () => {
    // Opening: 100 kg @ ₹42/kg
    // Purchase: 60 kg @ ₹45/kg
    const result = calculateWeightedAverageCost(100, 42, 60, 45);
    expect(result.newStock).toBe(160);
    expect(result.newRate).toBe(43.125);
    expect(result.totalValue).toBe(6900); // 160 * 43.125 = 6900
  });

  // Step 2 & 3: Production Run & Variances
  it('Step 2 & 3: Yield Variance correctly computes -6% and flags deviation (> 3%)', () => {
    const yieldResult = calculateYieldVariance(200, 188, 3.0);
    expect(yieldResult.varianceQty).toBe(-12);
    expect(yieldResult.variancePct).toBe(-6.0);
    expect(yieldResult.isFlagged).toBe(true);
  });

  it('Step 2 & 3: Cooking Oil Consumption Variance correctly computes +5% and flags deviation (> 3%)', () => {
    const oilResult = calculateConsumptionVariance(10.0, 10.5, 3.0);
    expect(oilResult.varianceQty).toBe(0.5);
    expect(oilResult.variancePct).toBe(5.0);
    expect(oilResult.isFlagged).toBe(true);
  });

  it('Step 2 & 3: Flour and Spice mix consumption have zero variance', () => {
    const flourResult = calculateConsumptionVariance(40, 40, 3.0);
    expect(flourResult.variancePct).toBe(0);
    expect(flourResult.isFlagged).toBe(false);

    const spiceResult = calculateConsumptionVariance(1.2, 1.2, 3.0);
    expect(spiceResult.variancePct).toBe(0);
    expect(spiceResult.isFlagged).toBe(false);
  });

  // Step 3 Costing Engine
  it('Step 3: Batch Costing calculates ₹5,855.00 total and ₹31.1436 per packet', () => {
    const costing = calculateBatchCosting({
      rawMaterials: [
        { name: 'Flour', qty: 40, rate: 43.125 }, // 1725.00
        { name: 'Cooking Oil', qty: 10.5, rate: 140 }, // 1470.00
        { name: 'Salt & Spice', qty: 1.2, rate: 200 }, // 240.00
      ],
      packaging: {
        goodPouches: 188,
        damagedPouches: 6,
        pouchRate: 2.5, // 194 * 2.5 = 485.00
        cartonsUsed: 9,
        cartonRate: 15.0, // 9 * 15 = 135.00
      },
      overheads: {
        labourCost: 1200,
        powerGasCost: 600,
      },
      goodPacketsProduced: 188,
      sellingPricePerPacket: 50.0,
    });

    expect(costing.rawMaterialCost).toBe(3435.0);
    expect(costing.packagingCost).toBe(620.0);
    expect(costing.overheadsCost).toBe(1800.0);
    expect(costing.totalProductionCost).toBe(5855.0);
    expect(costing.costPerPacket).toBe(31.1436);
    expect(costing.grossMarginPerPacket).toBe(18.8564);
    expect(costing.grossMarginPct).toBe(37.71);
  });

  // Stock Ledger Reconciliation after production
  it('Step 3: Stock ledger balances match benchmark for Flour, Oil, Pouches, Finished Goods', () => {
    // Flour: Opening 100, Purchase 60, Issue 40 -> 120
    const flourMovements: StockMovement[] = [
      { item_id: '1', item_name: 'Flour', item_type: 'RAW_MATERIAL', type: 'OPENING_STOCK', qty_in: 100, qty_out: 0, unit: 'kg', unit_rate: 42, date: '2026-11-01', ref_doc: 'OP-01' },
      { item_id: '1', item_name: 'Flour', item_type: 'RAW_MATERIAL', type: 'PURCHASE_RECEIPT', qty_in: 60, qty_out: 0, unit: 'kg', unit_rate: 45, date: '2026-11-25', ref_doc: 'PO-01' },
      { item_id: '1', item_name: 'Flour', item_type: 'RAW_MATERIAL', type: 'PRODUCTION_ISSUE', qty_in: 0, qty_out: 40, unit: 'kg', unit_rate: 43.125, date: '2026-11-25', ref_doc: 'PR-01' },
    ];
    expect(reconcileStockBalance(flourMovements)).toBe(120);

    // Oil: Opening 30, Issue 10.5 -> 19.5
    const oilMovements: StockMovement[] = [
      { item_id: '2', item_name: 'Cooking Oil', item_type: 'RAW_MATERIAL', type: 'OPENING_STOCK', qty_in: 30, qty_out: 0, unit: 'litres', unit_rate: 140, date: '2026-11-01', ref_doc: 'OP-02' },
      { item_id: '2', item_name: 'Cooking Oil', item_type: 'RAW_MATERIAL', type: 'PRODUCTION_ISSUE', qty_in: 0, qty_out: 10.5, unit: 'litres', unit_rate: 140, date: '2026-11-25', ref_doc: 'PR-01' },
    ];
    expect(reconcileStockBalance(oilMovements)).toBe(19.5);

    // Pouches: Opening 500, Good 188, Damaged 6 -> 306
    const pouchMovements: StockMovement[] = [
      { item_id: '3', item_name: '200g Pouch', item_type: 'PACKAGING', type: 'OPENING_STOCK', qty_in: 500, qty_out: 0, unit: 'pieces', unit_rate: 2.5, date: '2026-11-01', ref_doc: 'OP-03' },
      { item_id: '3', item_name: '200g Pouch', item_type: 'PACKAGING', type: 'PRODUCTION_ISSUE', qty_in: 0, qty_out: 194, unit: 'pieces', unit_rate: 2.5, date: '2026-11-25', ref_doc: 'PR-01' },
    ];
    expect(reconcileStockBalance(pouchMovements)).toBe(306);

    // Finished Murukku: Opening 50, Produced 188 -> 238
    const fgMovements: StockMovement[] = [
      { item_id: '4', item_name: 'Murukku 200 g', item_type: 'FINISHED_GOODS', type: 'OPENING_STOCK', qty_in: 50, qty_out: 0, unit: 'packets', unit_rate: 31, date: '2026-11-01', ref_doc: 'OP-04' },
      { item_id: '4', item_name: 'Murukku 200 g', item_type: 'FINISHED_GOODS', type: 'PRODUCTION_RECEIPT', qty_in: 188, qty_out: 0, unit: 'packets', unit_rate: 31.1436, date: '2026-11-25', ref_doc: 'PR-01' },
    ];
    expect(reconcileStockBalance(fgMovements)).toBe(238);
  });

  // Step 4 & 5: Retailer A Order, GST Invoice (Intra-state) and Dispatch
  it('Step 4 & 5: Intra-state GST for Retailer A (150 packets @ ₹50 = ₹7,500 + CGST ₹187.50 + SGST ₹187.50 = ₹7,875.00)', () => {
    const gst = calculateGST({
      quantity: 150,
      unitPrice: 50,
      gstRate: 5.0,
      isInterstate: false, // Tamil Nadu to Tamil Nadu
    });

    expect(gst.taxableAmount).toBe(7500.0);
    expect(gst.cgstRate).toBe(2.5);
    expect(gst.cgstAmount).toBe(187.5);
    expect(gst.sgstRate).toBe(2.5);
    expect(gst.sgstAmount).toBe(187.5);
    expect(gst.igstAmount).toBe(0.0);
    expect(gst.totalGst).toBe(375.0);
    expect(gst.grandTotal).toBe(7875.0);
  });

  it('Step 5: Finished Goods Stock after Retailer A Dispatch is 88 packets', () => {
    // 238 produced - 150 dispatched = 88 packets
    const fgMovements: StockMovement[] = [
      { item_id: '4', item_name: 'Murukku 200 g', item_type: 'FINISHED_GOODS', type: 'OPENING_STOCK', qty_in: 50, qty_out: 0, unit: 'packets', unit_rate: 31, date: '2026-11-01', ref_doc: 'OP-04' },
      { item_id: '4', item_name: 'Murukku 200 g', item_type: 'FINISHED_GOODS', type: 'PRODUCTION_RECEIPT', qty_in: 188, qty_out: 0, unit: 'packets', unit_rate: 31.1436, date: '2026-11-25', ref_doc: 'PR-01' },
      { item_id: '4', item_name: 'Murukku 200 g', item_type: 'FINISHED_GOODS', type: 'SALES_DISPATCH', qty_in: 0, qty_out: 150, unit: 'packets', unit_rate: 31.1436, date: '2026-11-25', ref_doc: 'INV-2026-001' },
    ];
    expect(reconcileStockBalance(fgMovements)).toBe(88);
  });

  // Step 6: Distributor B in Karnataka (Interstate) & Stock Shortage Check
  it('Step 6: Distributor B order (120 packets) flags shortage of 32 packets against available 88', () => {
    const stockCheck = checkStockAvailability(120, 88);
    expect(stockCheck.isSufficient).toBe(false);
    expect(stockCheck.shortageQty).toBe(32);
  });

  it('Step 6: Interstate IGST calculation for Karnataka order (120 @ ₹50 = ₹6,000 + IGST 5% ₹300 = ₹6,300)', () => {
    const gst = calculateGST({
      quantity: 120,
      unitPrice: 50,
      gstRate: 5.0,
      isInterstate: true, // Tamil Nadu to Karnataka
    });
    expect(gst.taxableAmount).toBe(6000.0);
    expect(gst.cgstAmount).toBe(0);
    expect(gst.sgstAmount).toBe(0);
    expect(gst.igstRate).toBe(5.0);
    expect(gst.igstAmount).toBe(300.0);
    expect(gst.grandTotal).toBe(6300.0);
  });

  // Step 7: Payment & Outstanding
  it('Step 7: Retailer A ₹4,000 payment leaves ₹3,875 outstanding balance', () => {
    const invoiceTotal = 7875.0;
    const payment = 4000.0;
    const outstanding = calculateOutstandingBalance(invoiceTotal, payment);
    expect(outstanding).toBe(3875.0);
  });
});
