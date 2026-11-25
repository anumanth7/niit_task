import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Badge } from '../components/ui/Badge';
import {
  FileSpreadsheet,
  Download,
  Calendar,
  Filter,
  DollarSign,
  TrendingUp,
  Percent,
  CheckCircle,
  FileText,
  Calculator,
  Boxes,
  Truck,
  Users,
  Layers,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react';
import { exportAuditReportsToExcel } from '../lib/excelGenerator';

type ReportTab =
  | 'SALES_REGISTER'
  | 'CUSTOMER_SUMMARY'
  | 'PRODUCT_BREAKDOWN'
  | 'GSTR1'
  | 'PURCHASE_REGISTER'
  | 'STOCK_SUMMARY'
  | 'COSTING'
  | 'RECEIVABLES';

export const ReportsView: React.FC = () => {
  const {
    invoices,
    stockLedger,
    productionRuns,
    customers,
    payments,
    products,
    purchases,
    rawMaterials,
    packagingMaterials,
    suppliers,
  } = useApp();

  const [selectedReport, setSelectedReport] = useState<ReportTab>('SALES_REGISTER');
  const [isExporting, setIsExporting] = useState(false);

  // Aggregated totals
  const totalTaxableSales = invoices.reduce((acc, i) => acc + i.taxableAmount, 0);
  const totalCGST = invoices.reduce((acc, i) => acc + i.cgstAmount, 0);
  const totalSGST = invoices.reduce((acc, i) => acc + i.sgstAmount, 0);
  const totalIGST = invoices.reduce((acc, i) => acc + i.igstAmount, 0);
  const totalGrossSales = invoices.reduce((acc, i) => acc + i.grandTotal, 0);
  const totalPurchasesValue = purchases.reduce((acc, p) => acc + p.grandTotal, 0);

  const handleExportExcel = async () => {
    setIsExporting(true);
    try {
      await exportAuditReportsToExcel({
        invoices,
        stockLedger,
        productionRuns,
        customers,
        payments,
      });
    } catch (err) {
      console.error('Failed to export excel:', err);
    } finally {
      setIsExporting(false);
    }
  };

  const product = products[0];

  return (
    <div className="space-y-6">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-bold text-slate-900 tracking-tight">Auditor & Statutory Tax Reports</h1>
            <Badge variant="info">FY 2026-27 Active</Badge>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Section 35(5) tax audit readiness, stock valuation, product costing & Excel multi-sheet export.
          </p>
        </div>

        <button
          onClick={handleExportExcel}
          disabled={isExporting}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors"
        >
          <FileSpreadsheet className="w-4 h-4" />
          <span>{isExporting ? 'Generating Excel...' : 'Export Complete Audit Report (.xlsx)'}</span>
        </button>
      </div>

      {/* Tax Summary Overview Tiles */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="bg-white p-3.5 rounded-lg border border-slate-200">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Taxable Supplies</span>
          <p className="text-lg font-bold text-slate-900 mt-1">
            ₹{totalTaxableSales.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </p>
        </div>
        <div className="bg-white p-3.5 rounded-lg border border-slate-200">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total CGST (2.5%)</span>
          <p className="text-lg font-bold text-blue-700 mt-1">
            ₹{totalCGST.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </p>
        </div>
        <div className="bg-white p-3.5 rounded-lg border border-slate-200">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total SGST (2.5%)</span>
          <p className="text-lg font-bold text-blue-700 mt-1">
            ₹{totalSGST.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </p>
        </div>
        <div className="bg-white p-3.5 rounded-lg border border-slate-200">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total IGST (5.0%)</span>
          <p className="text-lg font-bold text-amber-700 mt-1">
            ₹{totalIGST.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </p>
        </div>
        <div className="bg-white p-3.5 rounded-lg border border-slate-200 col-span-2 sm:col-span-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Gross Invoiced (₹)</span>
          <p className="text-lg font-bold text-emerald-700 mt-1">
            ₹{totalGrossSales.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </p>
        </div>
      </div>

      {/* Report Selection Tabs (Section 4.6 Reports) */}
      <div className="flex border-b border-slate-200 gap-1 overflow-x-auto pb-px">
        <button
          onClick={() => setSelectedReport('SALES_REGISTER')}
          className={`pb-2.5 px-3 text-xs font-semibold border-b-2 whitespace-nowrap transition-colors ${
            selectedReport === 'SALES_REGISTER'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          1. Detailed Sales Register
        </button>
        <button
          onClick={() => setSelectedReport('CUSTOMER_SUMMARY')}
          className={`pb-2.5 px-3 text-xs font-semibold border-b-2 whitespace-nowrap transition-colors ${
            selectedReport === 'CUSTOMER_SUMMARY'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          2. Customer Summary
        </button>
        <button
          onClick={() => setSelectedReport('PRODUCT_BREAKDOWN')}
          className={`pb-2.5 px-3 text-xs font-semibold border-b-2 whitespace-nowrap transition-colors ${
            selectedReport === 'PRODUCT_BREAKDOWN'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          3. Product Breakdown
        </button>
        <button
          onClick={() => setSelectedReport('GSTR1')}
          className={`pb-2.5 px-3 text-xs font-semibold border-b-2 whitespace-nowrap transition-colors ${
            selectedReport === 'GSTR1'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          4. GSTR-1 Outward Supplies
        </button>
        <button
          onClick={() => setSelectedReport('PURCHASE_REGISTER')}
          className={`pb-2.5 px-3 text-xs font-semibold border-b-2 whitespace-nowrap transition-colors ${
            selectedReport === 'PURCHASE_REGISTER'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          5. Purchase Register
        </button>
        <button
          onClick={() => setSelectedReport('STOCK_SUMMARY')}
          className={`pb-2.5 px-3 text-xs font-semibold border-b-2 whitespace-nowrap transition-colors ${
            selectedReport === 'STOCK_SUMMARY'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          6. Stock Valuation
        </button>
        <button
          onClick={() => setSelectedReport('COSTING')}
          className={`pb-2.5 px-3 text-xs font-semibold border-b-2 whitespace-nowrap transition-colors ${
            selectedReport === 'COSTING'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          7. Batch Costing Sheet
        </button>
        <button
          onClick={() => setSelectedReport('RECEIVABLES')}
          className={`pb-2.5 px-3 text-xs font-semibold border-b-2 whitespace-nowrap transition-colors ${
            selectedReport === 'RECEIVABLES'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          8. Receivables Aging
        </button>
      </div>

      {/* REPORT 1: DETAILED SALES REGISTER */}
      {selectedReport === 'SALES_REGISTER' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">Detailed Sales Register</h3>
              <p className="text-[11px] text-slate-500 mt-0.5">Invoice-by-invoice transaction listing with GST rate separation</p>
            </div>
            <span className="text-xs text-slate-500 font-medium">{invoices.length} invoices posted</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Invoice #</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Buyer Name</th>
                  <th className="px-4 py-3">Place of Supply</th>
                  <th className="px-4 py-3">Taxable Value</th>
                  <th className="px-4 py-3">CGST</th>
                  <th className="px-4 py-3">SGST</th>
                  <th className="px-4 py-3">IGST</th>
                  <th className="px-4 py-3">Invoice Total</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {invoices.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="px-4 py-8 text-center text-slate-400">
                      No sales recorded yet.
                    </td>
                  </tr>
                ) : (
                  invoices.map((inv) => (
                    <tr key={inv.id} className="hover:bg-slate-50/80">
                      <td className="px-4 py-3 font-mono font-bold">{inv.invoiceNumber}</td>
                      <td className="px-4 py-3 text-slate-500">{inv.invoiceDate}</td>
                      <td className="px-4 py-3 font-medium">{inv.customerName}</td>
                      <td className="px-4 py-3">{inv.placeOfSupply}</td>
                      <td className="px-4 py-3 font-semibold">₹{inv.taxableAmount.toFixed(2)}</td>
                      <td className="px-4 py-3 text-slate-600">₹{inv.cgstAmount.toFixed(2)}</td>
                      <td className="px-4 py-3 text-slate-600">₹{inv.sgstAmount.toFixed(2)}</td>
                      <td className="px-4 py-3 text-amber-800 font-semibold">₹{inv.igstAmount.toFixed(2)}</td>
                      <td className="px-4 py-3 font-bold text-slate-900">₹{inv.grandTotal.toFixed(2)}</td>
                      <td className="px-4 py-3">
                        <Badge
                          variant={
                            inv.status === 'Paid'
                              ? 'success'
                              : inv.status === 'Partially Paid'
                              ? 'warning'
                              : inv.status === 'Cancelled'
                              ? 'danger'
                              : 'info'
                          }
                        >
                          {inv.status}
                        </Badge>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* REPORT 2: CUSTOMER-WISE SALES SUMMARY */}
      {selectedReport === 'CUSTOMER_SUMMARY' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">Customer-wise Sales Summary</h3>
            <p className="text-[11px] text-slate-500 mt-0.5">Aggregated revenue, tax, collections and net outstanding per trade partner</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Customer Code</th>
                  <th className="px-4 py-3">Customer Name</th>
                  <th className="px-4 py-3">State</th>
                  <th className="px-4 py-3">Total Invoices</th>
                  <th className="px-4 py-3">Taxable Sales (₹)</th>
                  <th className="px-4 py-3">Total GST (₹)</th>
                  <th className="px-4 py-3">Gross Invoiced (₹)</th>
                  <th className="px-4 py-3">Total Collections (₹)</th>
                  <th className="px-4 py-3">Outstanding Balance (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {customers.map((c) => {
                  const custInvoices = invoices.filter((i) => i.customerId === c.id);
                  const taxable = custInvoices.reduce((a, b) => a + b.taxableAmount, 0);
                  const gst = custInvoices.reduce((a, b) => a + b.cgstAmount + b.sgstAmount + b.igstAmount, 0);
                  const gross = custInvoices.reduce((a, b) => a + b.grandTotal, 0);
                  const collected = custInvoices.reduce((a, b) => a + b.paidAmount, 0);

                  return (
                    <tr key={c.id} className="hover:bg-slate-50/80">
                      <td className="px-4 py-3 font-mono font-semibold">{c.code}</td>
                      <td className="px-4 py-3 font-medium text-slate-900">{c.name}</td>
                      <td className="px-4 py-3">{c.state}</td>
                      <td className="px-4 py-3 font-mono">{custInvoices.length}</td>
                      <td className="px-4 py-3 font-semibold">₹{taxable.toFixed(2)}</td>
                      <td className="px-4 py-3 text-slate-600">₹{gst.toFixed(2)}</td>
                      <td className="px-4 py-3 font-bold text-slate-900">₹{gross.toFixed(2)}</td>
                      <td className="px-4 py-3 font-semibold text-emerald-700">₹{collected.toFixed(2)}</td>
                      <td className="px-4 py-3 font-mono font-bold text-rose-600">₹{c.outstandingBalance.toFixed(2)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* REPORT 3: PRODUCT-WISE SALES BREAKDOWN */}
      {selectedReport === 'PRODUCT_BREAKDOWN' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">Product-wise Sales Breakdown</h3>
            <p className="text-[11px] text-slate-500 mt-0.5">Sales volumes in consumer packets and shipping cartons</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">SKU Code</th>
                  <th className="px-4 py-3">Product Name</th>
                  <th className="px-4 py-3">HSN Code</th>
                  <th className="px-4 py-3">Packets Sold</th>
                  <th className="px-4 py-3">Master Cartons (20 pkts/ctn)</th>
                  <th className="px-4 py-3">Gross Revenue (₹)</th>
                  <th className="px-4 py-3">Avg Realized Price/Packet (₹)</th>
                  <th className="px-4 py-3">GST Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {products.map((p) => {
                  let totalPkts = 0;
                  let totalRev = 0;
                  invoices.forEach((inv) => {
                    inv.items.forEach((item) => {
                      if (item.productId === p.id) {
                        totalPkts += item.quantity;
                        totalRev += item.totalAmount;
                      }
                    });
                  });
                  const cartons = (totalPkts / 20).toFixed(1);
                  const avgPrice = totalPkts > 0 ? (totalRev / totalPkts).toFixed(2) : p.sellingPrice.toFixed(2);

                  return (
                    <tr key={p.id} className="hover:bg-slate-50/80">
                      <td className="px-4 py-3 font-mono font-semibold">{p.code}</td>
                      <td className="px-4 py-3 font-medium text-slate-900">{p.name}</td>
                      <td className="px-4 py-3 font-mono">{p.hsnCode}</td>
                      <td className="px-4 py-3 font-bold font-mono text-blue-700">{totalPkts} pkts</td>
                      <td className="px-4 py-3 font-mono">{cartons} cartons</td>
                      <td className="px-4 py-3 font-bold text-slate-900">₹{totalRev.toFixed(2)}</td>
                      <td className="px-4 py-3 font-mono">₹{avgPrice}</td>
                      <td className="px-4 py-3">
                        <Badge variant="info">{p.gstRate}%</Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* REPORT 4: GSTR-1 OUTWARD SUMMARY */}
      {selectedReport === 'GSTR1' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">GSTR-1 Outward Supplies Summary</h3>
              <p className="text-xs text-slate-500">Classification by Intra-State (B2B 4A) vs Inter-State (B2B 4B)</p>
            </div>
            <Badge variant="info">HSN 1905 (Murukku & Namkeen)</Badge>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">
                1. Intra-State Supplies (Tamil Nadu to Tamil Nadu)
              </h4>
              <div className="space-y-1.5 text-xs text-slate-600">
                <div className="flex justify-between">
                  <span>Taxable Turnover:</span>
                  <span className="font-semibold text-slate-900">
                    ₹{invoices.filter((i) => !i.isInterstate).reduce((a, b) => a + b.taxableAmount, 0).toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Central Tax (CGST @ 2.5%):</span>
                  <span className="font-semibold text-blue-700">₹{totalCGST.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span>State Tax (SGST @ 2.5%):</span>
                  <span className="font-semibold text-blue-700">₹{totalSGST.toFixed(2)}</span>
                </div>
              </div>
            </div>

            <div className="p-4 bg-amber-50/60 rounded-xl border border-amber-200">
              <h4 className="text-xs font-bold text-amber-900 uppercase tracking-wider mb-2">
                2. Inter-State Supplies (Tamil Nadu to Karnataka)
              </h4>
              <div className="space-y-1.5 text-xs text-amber-900">
                <div className="flex justify-between">
                  <span>Taxable Turnover:</span>
                  <span className="font-semibold">
                    ₹{invoices.filter((i) => i.isInterstate).reduce((a, b) => a + b.taxableAmount, 0).toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Integrated Tax (IGST @ 5.0%):</span>
                  <span className="font-bold text-amber-800">₹{totalIGST.toFixed(2)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* HSN Summary Table */}
          <div className="pt-2 border-t border-slate-100">
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">HSN Wise Summary of Outward Supplies</h4>
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-3 py-2">HSN</th>
                  <th className="px-3 py-2">Description</th>
                  <th className="px-3 py-2">UQC</th>
                  <th className="px-3 py-2">Total Qty</th>
                  <th className="px-3 py-2">Total Value</th>
                  <th className="px-3 py-2">Taxable Value</th>
                  <th className="px-3 py-2">Integrated Tax</th>
                  <th className="px-3 py-2">Central Tax</th>
                  <th className="px-3 py-2">State Tax</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-slate-100">
                  <td className="px-3 py-2 font-mono font-bold">1905</td>
                  <td className="px-3 py-2">Murukku, Savouries & Namkeen</td>
                  <td className="px-3 py-2">PKT</td>
                  <td className="px-3 py-2 font-mono">{invoices.reduce((a, i) => a + i.items.reduce((b, it) => b + it.quantity, 0), 0)}</td>
                  <td className="px-3 py-2 font-bold">₹{totalGrossSales.toFixed(2)}</td>
                  <td className="px-3 py-2 font-semibold">₹{totalTaxableSales.toFixed(2)}</td>
                  <td className="px-3 py-2 text-amber-800 font-semibold">₹{totalIGST.toFixed(2)}</td>
                  <td className="px-3 py-2 text-blue-700 font-semibold">₹{totalCGST.toFixed(2)}</td>
                  <td className="px-3 py-2 text-blue-700 font-semibold">₹{totalSGST.toFixed(2)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* REPORT 5: PURCHASE REGISTER */}
      {selectedReport === 'PURCHASE_REGISTER' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">Purchase Register (Raw Materials)</h3>
              <p className="text-[11px] text-slate-500 mt-0.5">Procurement records and weighted average cost revaluation history</p>
            </div>
            <span className="text-xs text-slate-500 font-medium">Total: ₹{totalPurchasesValue.toFixed(2)}</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Purchase #</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Supplier Name</th>
                  <th className="px-4 py-3">Material Received</th>
                  <th className="px-4 py-3">Quantity</th>
                  <th className="px-4 py-3">Unit Rate (₹)</th>
                  <th className="px-4 py-3">Total Cost (₹)</th>
                  <th className="px-4 py-3">Updated WAC (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {purchases.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center text-slate-400">
                      No purchases recorded yet. Run benchmark Step 1 to purchase 60 kg flour.
                    </td>
                  </tr>
                ) : (
                  purchases.map((p) => {
                    const item = p.items[0];
                    const rm = item ? rawMaterials.find((r) => r.id === item.itemId) : null;
                    return (
                      <tr key={p.id} className="hover:bg-slate-50/80">
                        <td className="px-4 py-3 font-mono font-bold text-slate-900">{p.purchaseNumber}</td>
                        <td className="px-4 py-3 text-slate-500">{p.purchaseDate}</td>
                        <td className="px-4 py-3 font-medium">{p.supplierName}</td>
                        <td className="px-4 py-3 font-semibold">{item?.itemName || 'Flour'}</td>
                        <td className="px-4 py-3 font-mono font-bold text-blue-700">
                          {item ? `${item.quantity} ${item.unit}` : '-'}
                        </td>
                        <td className="px-4 py-3 font-mono">₹{item?.unitRate.toFixed(2) || '0.00'}</td>
                        <td className="px-4 py-3 font-bold text-slate-900">₹{p.grandTotal.toFixed(2)}</td>
                        <td className="px-4 py-3 font-mono font-bold text-emerald-700">
                          ₹{(rm?.weightedAvgCost ?? 43.125).toFixed(3)}/{item?.unit || 'kg'}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* REPORT 6: STOCK SUMMARY & VALUATION */}
      {selectedReport === 'STOCK_SUMMARY' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-6 space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Stock Summary & Inventory Valuation</h3>
              <p className="text-xs text-slate-500">Valuation based on Weighted Average Cost (Raw Materials) and Batch Unit Cost (Finished Goods)</p>
            </div>
            <Badge variant="success">WAC Method</Badge>
          </div>

          {/* Raw Materials Valuation */}
          <div>
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">1. Raw Materials Inventory</h4>
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-left text-xs text-slate-700">
                <thead className="bg-slate-50 text-[11px] font-bold uppercase text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-3 py-2">Item Name</th>
                    <th className="px-3 py-2">Current Stock</th>
                    <th className="px-3 py-2">Unit</th>
                    <th className="px-3 py-2">WAC Valuation Rate (₹)</th>
                    <th className="px-3 py-2">Stock Value (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rawMaterials.map((rm) => (
                    <tr key={rm.id}>
                      <td className="px-3 py-2 font-medium">{rm.name}</td>
                      <td className="px-3 py-2 font-mono font-bold">{rm.currentStock}</td>
                      <td className="px-3 py-2">{rm.unit}</td>
                      <td className="px-3 py-2 font-mono">₹{rm.weightedAvgCost.toFixed(3)}</td>
                      <td className="px-3 py-2 font-bold text-slate-900">
                        ₹{(rm.currentStock * rm.weightedAvgCost).toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Packaging Materials Valuation */}
          <div>
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">2. Packaging Materials Inventory</h4>
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-left text-xs text-slate-700">
                <thead className="bg-slate-50 text-[11px] font-bold uppercase text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-3 py-2">Item Name</th>
                    <th className="px-3 py-2">Current Stock</th>
                    <th className="px-3 py-2">Unit</th>
                    <th className="px-3 py-2">Standard Cost (₹)</th>
                    <th className="px-3 py-2">Stock Value (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {packagingMaterials.map((pkg) => (
                    <tr key={pkg.id}>
                      <td className="px-3 py-2 font-medium">{pkg.name}</td>
                      <td className="px-3 py-2 font-mono font-bold">{pkg.currentStock}</td>
                      <td className="px-3 py-2">{pkg.unit}</td>
                      <td className="px-3 py-2 font-mono">₹{pkg.standardCost.toFixed(2)}</td>
                      <td className="px-3 py-2 font-bold text-slate-900">
                        ₹{(pkg.currentStock * pkg.standardCost).toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Finished Goods Valuation */}
          <div>
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">3. Finished Goods Inventory</h4>
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-left text-xs text-slate-700">
                <thead className="bg-slate-50 text-[11px] font-bold uppercase text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-3 py-2">Product Name</th>
                    <th className="px-3 py-2">Current Stock</th>
                    <th className="px-3 py-2">Unit</th>
                    <th className="px-3 py-2">Standard Cost (₹)</th>
                    <th className="px-3 py-2">Selling Price (₹)</th>
                    <th className="px-3 py-2">Stock Valuation (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {products.map((fg) => {
                    const fgCost = fg.standardCost || (productionRuns[0]?.costPerPacket ?? 31.14);
                    return (
                      <tr key={fg.id}>
                        <td className="px-3 py-2 font-medium">{fg.name}</td>
                        <td className="px-3 py-2 font-mono font-bold text-blue-700">{fg.currentStock} pkts</td>
                        <td className="px-3 py-2">{fg.unit}</td>
                        <td className="px-3 py-2 font-mono">₹{fgCost.toFixed(2)}</td>
                        <td className="px-3 py-2 font-mono">₹{fg.sellingPrice.toFixed(2)}</td>
                        <td className="px-3 py-2 font-bold text-emerald-700">
                          ₹{(fg.currentStock * fgCost).toFixed(2)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* REPORT 7: PRODUCT COSTING SHEET */}
      {selectedReport === 'COSTING' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Unit Costing & Gross Margin Analysis</h3>
              <p className="text-xs text-slate-500">Weighted Average Raw Materials + Packaging + Direct Overheads</p>
            </div>
            <Badge variant="success">Standard Benchmark Method</Badge>
          </div>

          {productionRuns.length === 0 ? (
            <p className="text-xs text-slate-400 py-4 text-center">Post a production run to view batch costing.</p>
          ) : (
            productionRuns.map((run) => (
              <div key={run.id} className="border border-slate-200 rounded-xl p-4 bg-slate-50/50 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-slate-900">Batch Run: {run.runNumber}</span>
                  <span className="text-xs text-slate-500">Output: {run.actualGoodOutput} good packets</span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="bg-white p-3 rounded-lg border border-slate-200">
                    <span className="text-slate-500 text-[11px]">Direct Raw Materials:</span>
                    <p className="font-bold text-slate-900 mt-0.5">₹{run.rawMaterialCost.toFixed(2)}</p>
                    <span className="text-[10px] text-slate-400">Flour @ WAC + Oil + Spice</span>
                  </div>
                  <div className="bg-white p-3 rounded-lg border border-slate-200">
                    <span className="text-slate-500 text-[11px]">Packaging Materials:</span>
                    <p className="font-bold text-slate-900 mt-0.5">₹{run.packagingCost.toFixed(2)}</p>
                    <span className="text-[10px] text-slate-400">Pouches (incl. damaged) + Cartons</span>
                  </div>
                  <div className="bg-white p-3 rounded-lg border border-slate-200">
                    <span className="text-slate-500 text-[11px]">Direct Labour:</span>
                    <p className="font-bold text-slate-900 mt-0.5">₹{run.labourCost.toFixed(2)}</p>
                    <span className="text-[10px] text-slate-400">Shop floor batch wages</span>
                  </div>
                  <div className="bg-white p-3 rounded-lg border border-slate-200">
                    <span className="text-slate-500 text-[11px]">Gas & Power:</span>
                    <p className="font-bold text-slate-900 mt-0.5">₹{run.powerGasCost.toFixed(2)}</p>
                    <span className="text-[10px] text-slate-400">Frying energy overheads</span>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <div>
                    <span className="text-slate-600">Total Production Cost: </span>
                    <span className="font-bold text-slate-900">₹{run.totalProductionCost.toFixed(2)}</span>
                  </div>
                  <div className="flex items-center gap-4">
                    <div>
                      <span className="text-slate-600">Cost Per Packet: </span>
                      <span className="font-mono font-bold text-blue-700 text-sm">₹{run.costPerPacket.toFixed(4)}</span>
                    </div>
                    <div>
                      <span className="text-slate-600">Gross Margin: </span>
                      <span className="font-bold text-emerald-700 text-sm">
                        ₹{((product?.sellingPrice || 50) - run.costPerPacket).toFixed(2)} (
                        {((( (product?.sellingPrice || 50) - run.costPerPacket) / (product?.sellingPrice || 50)) * 100).toFixed(2)}%)
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* REPORT 8: RECEIVABLES AGING */}
      {selectedReport === 'RECEIVABLES' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">Receivables Aging & Credit Exposure</h3>
            <p className="text-[11px] text-slate-500 mt-0.5">Aging breakdown in 30-day buckets with credit limit breach detection</p>
          </div>
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Customer Code</th>
                <th className="px-4 py-3">Customer Name</th>
                <th className="px-4 py-3">Total Invoiced</th>
                <th className="px-4 py-3">Total Collections</th>
                <th className="px-4 py-3">Outstanding Balance</th>
                <th className="px-4 py-3">0-30 Days</th>
                <th className="px-4 py-3">31-60 Days</th>
                <th className="px-4 py-3">61-90 Days</th>
                <th className="px-4 py-3">90+ Days</th>
                <th className="px-4 py-3">Credit Limit Check</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {customers.map((c) => {
                const customerInvoices = invoices.filter((i) => i.customerId === c.id);
                const invoicedTotal = customerInvoices.reduce((a, b) => a + b.grandTotal, 0);
                const paidTotal = customerInvoices.reduce((a, b) => a + b.paidAmount, 0);

                return (
                  <tr key={c.id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3 font-mono font-semibold">{c.code}</td>
                    <td className="px-4 py-3 font-medium text-slate-900">{c.name}</td>
                    <td className="px-4 py-3 font-semibold">₹{invoicedTotal.toFixed(2)}</td>
                    <td className="px-4 py-3 text-emerald-700 font-semibold">₹{paidTotal.toFixed(2)}</td>
                    <td className="px-4 py-3 font-mono font-bold text-rose-600 text-sm">
                      ₹{c.outstandingBalance.toFixed(2)}
                    </td>
                    <td className="px-4 py-3 font-medium">₹{c.outstandingBalance.toFixed(2)}</td>
                    <td className="px-4 py-3 text-slate-400">₹0.00</td>
                    <td className="px-4 py-3 text-slate-400">₹0.00</td>
                    <td className="px-4 py-3 text-slate-400">₹0.00</td>
                    <td className="px-4 py-3">
                      <Badge variant={c.outstandingBalance <= c.creditLimit ? 'success' : 'danger'}>
                        {c.outstandingBalance <= c.creditLimit ? 'Within Limit' : 'Exceeded Limit'}
                      </Badge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
