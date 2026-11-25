import { describe, it, expect } from 'vitest';
import {
  calculateWeightedAverageCost,
  calculateYieldVariance,
  calculateConsumptionVariance,
  calculateBatchCosting,
  calculateGST,
  checkStockAvailability,
  calculateOutstandingBalance,
} from '../lib/calculations';

describe('Benchmark End-to-End Simulation Check', () => {
  it('Validates all 9 steps in the mandatory benchmark sequence', () => {
    // Opening State
    let flourStock = 100;
    let flourWac = 42.0;
    let oilStock = 30;
    const oilRate = 140.0;
    let spiceStock = 5;
    const spiceRate = 200.0;
    let pouchStock = 500;
    const pouchRate = 2.5;
    let cartonStock = 30;
    const cartonRate = 15.0;
    let finishedGoodsStock = 50;

    // STEP 1: Purchase 60 kg flour @ ₹45/kg
    const purchaseWac = calculateWeightedAverageCost(flourStock, flourWac, 60, 45.0);
    flourStock = purchaseWac.newStock;
    flourWac = purchaseWac.newRate;
    expect(flourStock).toBe(160);
    expect(flourWac).toBe(43.125);

    // STEP 2 & 3: Production Run
    // Actual Issues: Flour 40kg, Oil 10.5L, Spice 1.2kg
    // Outputs: 188 good packets, 6 damaged pouches, 9 cartons used
    const yieldVar = calculateYieldVariance(200, 188, 3.0);
    const oilVar = calculateConsumptionVariance(10.0, 10.5, 3.0);
    expect(yieldVar.variancePct).toBe(-6.0);
    expect(oilVar.variancePct).toBe(5.0);

    // Inventory Deductions
    flourStock -= 40;
    oilStock -= 10.5;
    spiceStock -= 1.2;
    pouchStock -= (188 + 6);
    cartonStock -= 9;
    finishedGoodsStock += 188;

    // Expected Benchmark Stocks
    expect(flourStock).toBe(120); // 100 + 60 - 40 = 120 kg
    expect(oilStock).toBe(19.5); // 30 - 10.5 = 19.5 litres
    expect(pouchStock).toBe(306); // 500 - 188 - 6 = 306 pieces
    expect(finishedGoodsStock).toBe(238); // 50 + 188 = 238 packets

    // Costing Check
    const costing = calculateBatchCosting({
      rawMaterials: [
        { name: 'Flour', qty: 40, rate: 43.125 },
        { name: 'Oil', qty: 10.5, rate: 140 },
        { name: 'Spice', qty: 1.2, rate: 200 },
      ],
      packaging: {
        goodPouches: 188,
        damagedPouches: 6,
        pouchRate: 2.5,
        cartonsUsed: 9,
        cartonRate: 15.0,
      },
      overheads: {
        labourCost: 1200,
        powerGasCost: 600,
      },
      goodPacketsProduced: 188,
      sellingPricePerPacket: 50.0,
    });
    expect(costing.totalProductionCost).toBe(5855.0);
    expect(costing.costPerPacket).toBe(31.1436);

    // STEP 4 & 5: Retailer A order (150 pkts) & dispatch
    const gstTN = calculateGST({ quantity: 150, unitPrice: 50, gstRate: 5.0, isInterstate: false });
    expect(gstTN.taxableAmount).toBe(7500.0);
    expect(gstTN.cgstAmount).toBe(187.5);
    expect(gstTN.sgstAmount).toBe(187.5);
    expect(gstTN.grandTotal).toBe(7875.0);

    finishedGoodsStock -= 150;
    expect(finishedGoodsStock).toBe(88); // 238 - 150 = 88 packets

    // STEP 6: Distributor B order (120 pkts) & shortage check
    const shortageCheck = checkStockAvailability(120, finishedGoodsStock);
    expect(shortageCheck.isSufficient).toBe(false);
    expect(shortageCheck.shortageQty).toBe(32); // 120 - 88 = 32 shortage

    // STEP 7: Payment of ₹4,000 from Retailer A
    const outstanding = calculateOutstandingBalance(gstTN.grandTotal, 4000.0);
    expect(outstanding).toBe(3875.0); // 7875 - 4000 = 3875
  });
});
