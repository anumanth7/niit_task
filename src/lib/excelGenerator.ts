import ExcelJS from 'exceljs';
import { Invoice, StockLedgerEntry, ProductionRun, Customer, Payment } from '../types';

export async function exportAuditReportsToExcel(params: {
  invoices: Invoice[];
  stockLedger: StockLedgerEntry[];
  productionRuns: ProductionRun[];
  customers: Customer[];
  payments: Payment[];
}) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'FactoryFlow ERP (NIT Tiruchirappalli)';
  workbook.created = new Date();

  // SHEET 1: SALES & GST OUTWARD SUPPLIES REGISTER
  const salesSheet = workbook.addWorksheet('Sales & GST Register');
  salesSheet.columns = [
    { header: 'Invoice #', key: 'invoiceNumber', width: 16 },
    { header: 'Date', key: 'invoiceDate', width: 12 },
    { header: 'Customer Name', key: 'customerName', width: 28 },
    { header: 'Customer State', key: 'customerState', width: 16 },
    { header: 'GSTIN', key: 'customerGstin', width: 18 },
    { header: 'Supply Type', key: 'supplyType', width: 14 },
    { header: 'Taxable Amount (₹)', key: 'taxableAmount', width: 18 },
    { header: 'CGST (₹)', key: 'cgstAmount', width: 14 },
    { header: 'SGST (₹)', key: 'sgstAmount', width: 14 },
    { header: 'IGST (₹)', key: 'igstAmount', width: 14 },
    { header: 'Grand Total (₹)', key: 'grandTotal', width: 18 },
    { header: 'Paid Amount (₹)', key: 'paidAmount', width: 16 },
    { header: 'Balance Due (₹)', key: 'balanceAmount', width: 16 },
    { header: 'Status', key: 'status', width: 14 },
  ];

  salesSheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  salesSheet.getRow(1).fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF1E293B' },
  };

  params.invoices.forEach((inv) => {
    salesSheet.addRow({
      invoiceNumber: inv.invoiceNumber,
      invoiceDate: inv.invoiceDate,
      customerName: inv.customerName,
      customerState: inv.customerState,
      customerGstin: inv.customerGstin || 'Unregistered',
      supplyType: inv.isInterstate ? 'Interstate (IGST)' : 'Intra-state (CGST+SGST)',
      taxableAmount: inv.taxableAmount,
      cgstAmount: inv.cgstAmount,
      sgstAmount: inv.sgstAmount,
      igstAmount: inv.igstAmount,
      grandTotal: inv.grandTotal,
      paidAmount: inv.paidAmount,
      balanceAmount: inv.balanceAmount,
      status: inv.status,
    });
  });

  // SHEET 2: IMMUTABLE STOCK LEDGER
  const ledgerSheet = workbook.addWorksheet('Stock Ledger (Audit)');
  ledgerSheet.columns = [
    { header: 'Tx ID', key: 'transactionId', width: 16 },
    { header: 'Transaction Type', key: 'transactionType', width: 22 },
    { header: 'Date', key: 'createdAt', width: 14 },
    { header: 'Item Category', key: 'itemType', width: 16 },
    { header: 'Item Name', key: 'itemName', width: 26 },
    { header: 'Inward (+)', key: 'qtyIn', width: 14 },
    { header: 'Outward (-)', key: 'qtyOut', width: 14 },
    { header: 'Unit', key: 'unit', width: 10 },
    { header: 'Unit Rate (₹)', key: 'unitRate', width: 14 },
    { header: 'Total Value (₹)', key: 'totalValue', width: 16 },
    { header: 'Resulting Balance', key: 'resultingBalance', width: 18 },
    { header: 'Reference Document', key: 'referenceDocument', width: 32 },
    { header: 'Recorded By', key: 'createdByName', width: 18 },
  ];

  ledgerSheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  ledgerSheet.getRow(1).fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF2563EB' },
  };

  params.stockLedger.forEach((entry) => {
    ledgerSheet.addRow({
      transactionId: entry.transactionId,
      transactionType: entry.transactionType,
      createdAt: entry.createdAt.split('T')[0],
      itemType: entry.itemType,
      itemName: entry.itemName,
      qtyIn: entry.qtyIn,
      qtyOut: entry.qtyOut,
      unit: entry.unit,
      unitRate: entry.unitRate,
      totalValue: entry.totalValue,
      resultingBalance: entry.resultingBalance,
      referenceDocument: entry.referenceDocument,
      createdByName: entry.createdByName,
    });
  });

  // SHEET 3: PRODUCTION VARIANCE & COSTING
  const prodSheet = workbook.addWorksheet('Production & Costing');
  prodSheet.columns = [
    { header: 'Run #', key: 'runNumber', width: 16 },
    { header: 'Date', key: 'productionDate', width: 12 },
    { header: 'Product', key: 'productName', width: 24 },
    { header: 'Planned Output', key: 'expectedOutput', width: 16 },
    { header: 'Actual Good Output', key: 'actualGoodOutput', width: 18 },
    { header: 'Yield Var %', key: 'yieldVariancePct', width: 14 },
    { header: 'Damaged Pouches', key: 'damagedPouches', width: 16 },
    { header: 'Raw Material Cost (₹)', key: 'rawMaterialCost', width: 20 },
    { header: 'Packaging Cost (₹)', key: 'packagingCost', width: 18 },
    { header: 'Labour Overheads (₹)', key: 'labourCost', width: 18 },
    { header: 'Power Overheads (₹)', key: 'powerGasCost', width: 18 },
    { header: 'Total Batch Cost (₹)', key: 'totalProductionCost', width: 20 },
    { header: 'Cost per Packet (₹)', key: 'costPerPacket', width: 18 },
    { header: 'Tolerance Flag', key: 'isYieldFlagged', width: 16 },
  ];

  prodSheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  prodSheet.getRow(1).fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF059669' },
  };

  params.productionRuns.forEach((run) => {
    prodSheet.addRow({
      runNumber: run.runNumber,
      productionDate: run.productionDate,
      productName: run.productName,
      expectedOutput: run.expectedOutput,
      actualGoodOutput: run.actualGoodOutput,
      yieldVariancePct: `${run.yieldVariancePct}%`,
      damagedPouches: run.damagedPouches,
      rawMaterialCost: run.rawMaterialCost,
      packagingCost: run.packagingCost,
      labourCost: run.labourCost,
      powerGasCost: run.powerGasCost,
      totalProductionCost: run.totalProductionCost,
      costPerPacket: run.costPerPacket,
      isYieldFlagged: run.isYieldFlagged ? 'FLAGGED (>3%)' : 'Normal',
    });
  });

  // SHEET 4: CUSTOMER OUTSTANDING & COLLECTIONS
  const custSheet = workbook.addWorksheet('Customer Outstanding');
  custSheet.columns = [
    { header: 'Customer Code', key: 'code', width: 16 },
    { header: 'Customer Name', key: 'name', width: 30 },
    { header: 'State', key: 'state', width: 16 },
    { header: 'GSTIN', key: 'gstin', width: 18 },
    { header: 'Credit Limit (₹)', key: 'creditLimit', width: 18 },
    { header: 'Outstanding Balance (₹)', key: 'outstandingBalance', width: 24 },
  ];

  custSheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  custSheet.getRow(1).fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FFD97706' },
  };

  params.customers.forEach((c) => {
    custSheet.addRow({
      code: c.code,
      name: c.name,
      state: c.state,
      gstin: c.gstin || 'Unregistered',
      creditLimit: c.creditLimit,
      outstandingBalance: c.outstandingBalance,
    });
  });

  // Write buffer and download
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `FactoryFlow_Audit_Report_${new Date().toISOString().split('T')[0]}.xlsx`;
  a.click();
  window.URL.revokeObjectURL(url);
}
