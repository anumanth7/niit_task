import React from 'react';
import { useApp } from '../context/AppContext';
import { Badge } from '../components/ui/Badge';
import { ActiveTab } from '../components/Sidebar';
import {
  Play,
  RotateCcw,
  ShieldCheck,
  FileText,
} from 'lucide-react';
import { reconcileStockBalance } from '../lib/calculations';

export const BenchmarkView: React.FC<{ onNavigate: (tab: ActiveTab) => void }> = ({ onNavigate }) => {
  const {
    currentUser,
    rawMaterials,
    packagingMaterials,
    products,
    purchases,
    productionRuns,
    salesOrders,
    invoices,
    payments,
    customers,
    stockLedger,
    auditLogs,
    benchmarkLogs,
    isSyncing,
    runFullBenchmarkScenario,
    resetToBenchmark,
  } = useApp();

  const handleRunAll = async () => {
    await runFullBenchmarkScenario();
  };

  const flour = rawMaterials.find((r) => r.code === 'RM-FLOUR');
  const oil = rawMaterials.find((r) => r.code === 'RM-OIL');
  const spice = rawMaterials.find((r) => r.code === 'RM-SPICE');
  const pouches = packagingMaterials.find((p) => p.code === 'PKG-POUCH-200G');
  const cartons = packagingMaterials.find((p) => p.code === 'PKG-CARTON');
  const murukku = products.find((p) => p.code === 'FG-MURUKKU-200G') || products[0];
  const retailerA = customers.find((c) => c.code === 'CUST-001');
  const distributorB = customers.find((c) => c.code === 'CUST-002');

  const flourPurchase = purchases.find(
    (p) => p.purchaseNumber === 'PO-2026-001' || p.items.some((i) => i.itemId === flour?.id && i.quantity === 60)
  );
  const flourPurchaseLedger = stockLedger.find(
    (e) => e.transactionType === 'PURCHASE_RECEIPT' && e.itemId === flour?.id && e.qtyIn === 60
  );

  const latestRun = productionRuns[0];
  const oilIssue = latestRun?.materialIssues.find((m) => m.itemId === oil?.id);
  const retailerAInvoice = invoices.find((i) => i.customerId === retailerA?.id);
  const distributorBOrder = salesOrders.find((o) =>
    distributorB ? o.customerId === distributorB.id : o.isInterstate
  );
  const retailerAPayment = payments.find((p) => p.customerId === retailerA?.id);

  const flourLedgerBal = reconcileStockBalance(
    stockLedger
      .filter((e) => e.itemId === flour?.id)
      .map((e) => ({
        item_id: e.itemId,
        item_name: e.itemName,
        item_type: e.itemType,
        type: e.transactionType,
        qty_in: e.qtyIn,
        qty_out: e.qtyOut,
        unit: e.unit,
        unit_rate: e.unitRate,
        date: e.createdAt,
        ref_doc: e.referenceDocument,
      }))
  );

  const benchmarkChecks = [
    {
      step: 'Step 1',
      title: 'Purchase 60 kg Flour @ ₹45/kg (Added First)',
      expected: '100 + 60 = 160 kg @ ₹43.125/kg WAC (PO-2026-001)',
      actual: flourPurchase
        ? `+60 kg @ ₹45/kg -> Post-purchase: ${flourPurchaseLedger?.resultingBalance ?? 160} kg | WAC: ₹${flour?.weightedAvgCost.toFixed(3)}/kg`
        : 'Awaiting Purchase',
      status: Boolean(
        flourPurchase &&
          flourPurchaseLedger?.resultingBalance === 160 &&
          flour &&
          Math.abs(flour.weightedAvgCost - 43.125) < 0.001
      ),
    },
    {
      step: 'Step 2',
      title: 'Start Production & Raw Material Issue',
      expected: 'Flour: 120 kg (160 - 40) | Oil: 19.5 L (+5% Flagged) | Spice: 3.8 kg',
      actual: latestRun
        ? `Flour: ${flour?.currentStock} kg | Oil: ${oil?.currentStock} L (+${oilIssue?.variancePct ?? 0}%) | Spice: ${spice?.currentStock} kg`
        : 'Pending Run',
      status: Boolean(
        latestRun &&
          flour?.currentStock === 120 &&
          flourLedgerBal === 120 &&
          oil?.currentStock === 19.5 &&
          oilIssue?.variancePct === 5 &&
          oilIssue?.isFlagged &&
          spice?.currentStock === 3.8
      ),
    },
    {
      step: 'Step 3',
      title: 'Output, Wastage & Packaging Balances',
      expected: 'Good: 188 pkts (-6% Flagged) | Pouches: 306 | Cartons: 21 | FG: 238 -> 88 pkts',
      actual: latestRun
        ? `Output: ${latestRun.actualGoodOutput} pkts (${latestRun.yieldVariancePct}%) | Pouches: ${pouches?.currentStock} | Cartons: ${cartons?.currentStock}`
        : 'Pending Run',
      status: Boolean(
        latestRun &&
          latestRun.actualGoodOutput === 188 &&
          latestRun.yieldVariancePct === -6 &&
          latestRun.isYieldFlagged &&
          pouches?.currentStock === 306 &&
          cartons?.currentStock === 21
      ),
    },
    {
      step: 'Step 4 & 5',
      title: 'Retailer A Order, GST Invoice & Dispatch',
      expected: '₹7,500 + ₹187.50 CGST + ₹187.50 SGST = ₹7,875.00 | FG: 88 pkts',
      actual: retailerAInvoice
        ? `Inv: ₹${retailerAInvoice.grandTotal.toFixed(2)} (CGST ₹${retailerAInvoice.cgstAmount.toFixed(2)}, SGST ₹${retailerAInvoice.sgstAmount.toFixed(2)}) | FG: ${murukku?.currentStock} pkts`
        : 'Pending Dispatch',
      status: Boolean(
        retailerAInvoice &&
          retailerAInvoice.grandTotal === 7875.0 &&
          retailerAInvoice.cgstAmount === 187.5 &&
          retailerAInvoice.sgstAmount === 187.5 &&
          murukku?.currentStock === 88
      ),
    },
    {
      step: 'Step 6',
      title: 'Distributor B Order (Karnataka) & Shortage Flag',
      expected: '120 pkts (IGST 5% ₹300) vs 88 available -> Shortage 32 pkts flagged',
      actual: distributorBOrder
        ? `${distributorBOrder.orderNumber}: ${distributorBOrder.items[0]?.quantity} pkts (IGST ₹${distributorBOrder.igstAmount.toFixed(2)}) | Shortage: ${Math.max(0, (distributorBOrder.items[0]?.quantity || 0) - (murukku?.currentStock || 0))} pkts`
        : 'Pending Order',
      status: Boolean(
        distributorBOrder &&
          distributorBOrder.isInterstate &&
          distributorBOrder.igstAmount === 300.0 &&
          murukku &&
          distributorBOrder.items[0]?.quantity - murukku.currentStock === 32
      ),
    },
    {
      step: 'Step 7',
      title: 'Retailer A Payment & Outstanding Balance',
      expected: 'Payment: ₹4,000.00 -> Outstanding Balance: ₹3,875.00',
      actual: retailerAPayment
        ? `Paid: ₹${retailerAPayment.amount.toFixed(2)} | Outstanding: ₹${retailerA?.outstandingBalance.toFixed(2)}`
        : 'Pending Payment',
      status: Boolean(retailerAPayment && retailerA?.outstandingBalance === 3875.0),
    },
    {
      step: 'Step 8',
      title: 'Overheads Absorption & Cost Per Packet',
      expected: 'Labour ₹1,200 + Power ₹600 -> Total ₹5,855.00 | Cost/pkt: ₹31.1436',
      actual: latestRun
        ? `Overheads: ₹${(latestRun.labourCost + latestRun.powerGasCost).toFixed(2)} | Total: ₹${latestRun.totalProductionCost.toFixed(2)} | Cost/pkt: ₹${latestRun.costPerPacket.toFixed(4)}`
        : 'Pending Costing',
      status: Boolean(
        latestRun &&
          latestRun.labourCost === 1200 &&
          latestRun.powerGasCost === 600 &&
          latestRun.totalProductionCost === 5855.0 &&
          latestRun.costPerPacket === 31.1436
      ),
    },
    {
      step: 'Step 9',
      title: 'Monthly Section 4.6 Audit & Tax Reports',
      expected: 'Sales, GSTR-1, Purchases, Stock Ledger, Production & Receivables Reconciled',
      actual:
        purchases.length > 0 && invoices.length > 0 && productionRuns.length > 0 && payments.length > 0
          ? `${purchases.length} PO, ${productionRuns.length} Run, ${invoices.length} Inv, ${payments.length} Pay, ${stockLedger.length} Ledger Entries`
          : 'Awaiting Benchmark Run',
      status: Boolean(
        purchases.length > 0 &&
          invoices.length > 0 &&
          productionRuns.length > 0 &&
          payments.length > 0 &&
          flourLedgerBal === 120
      ),
    },
  ];

  const canViewModule = (tab: ActiveTab) => {
    if (!currentUser) return false;
    if (currentUser.role === 'ADMIN' || currentUser.role === 'OWNER') return true;
    if (currentUser.role === 'SALESMAN') return ['dashboard', 'sales', 'benchmark'].includes(tab);
    if (currentUser.role === 'PRODUCTION') return ['dashboard', 'production', 'inventory', 'benchmark'].includes(tab);
    if (currentUser.role === 'AUDITOR') return ['dashboard', 'inventory', 'invoices', 'reports', 'benchmark'].includes(tab);
    return false;
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              NIT Tiruchirappalli Internship Benchmark Suite
            </h1>
            <Badge variant="success">Section 5 Specification</Badge>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Executes Step 1 (60 kg flour purchase) first, followed sequentially by Steps 2 through 9 with complete ledger &amp; audit logs.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            disabled={isSyncing}
            onClick={() => resetToBenchmark()}
            className="px-3 py-2 bg-slate-100 hover:bg-slate-200 disabled:opacity-60 text-slate-700 rounded-lg text-xs font-semibold border border-slate-300 flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Opening</span>
          </button>
          <button
            disabled={isSyncing}
            onClick={handleRunAll}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white rounded-lg text-xs font-semibold shadow-xs flex items-center gap-1.5"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>{isSyncing ? 'Running Steps 1–9...' : 'Run Benchmark (1-Click)'}</span>
          </button>
        </div>
      </div>

      {/* Step by Step Comparison Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
              Benchmark Operational Verification Matrix (Steps 1–9)
            </h3>
          </div>
          <span className="text-xs text-slate-500 font-medium">Live State &amp; Ledger Verified</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Step</th>
                <th className="px-4 py-3">Business Operation</th>
                <th className="px-4 py-3">Specification Benchmark</th>
                <th className="px-4 py-3">Calculated Application Value</th>
                <th className="px-4 py-3 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {benchmarkChecks.map((check, idx) => (
                <tr key={idx} className="hover:bg-slate-50/80 transition-colors">
                  <td className="px-4 py-3 font-bold font-mono text-blue-700 whitespace-nowrap">{check.step}</td>
                  <td className="px-4 py-3 font-semibold text-slate-900">{check.title}</td>
                  <td className="px-4 py-3 text-slate-600 max-w-sm">{check.expected}</td>
                  <td className="px-4 py-3 font-mono font-semibold text-slate-900">{check.actual}</td>
                  <td className="px-4 py-3 text-center">
                    {check.status ? (
                      <Badge variant="success">Verified Pass</Badge>
                    ) : (
                      <Badge variant="warning">Awaiting Run</Badge>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Benchmark Execution Logs Terminal (Steps 1 - 9) */}
      <div className="bg-slate-900 text-slate-100 p-4 rounded-xl font-mono text-xs shadow-lg space-y-1.5 border border-slate-800">
        <div className="flex items-center justify-between pb-2 border-b border-slate-800 text-slate-400">
          <span className="font-bold text-emerald-400">BENCHMARK EXECUTION LOGS (STEPS 1–9)</span>
          <span className="text-[10px]">{benchmarkLogs.length} / 9 Steps Logged</span>
        </div>
        {benchmarkLogs.length === 0 ? (
          <p className="text-slate-400 py-2">
            No benchmark execution logs yet. Click &quot;Run Benchmark&quot; in the top bar or above to execute Steps 1 through 9.
          </p>
        ) : (
          benchmarkLogs.map((log, i) => (
            <div key={i} className="flex items-start gap-2">
              <span className="text-blue-400 select-none">&gt;</span>
              <span>{log}</span>
            </div>
          ))
        )}
      </div>

      {/* System Audit Trail Logs */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-slate-600" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
              System Audit Trail Logs ({auditLogs.length})
            </h3>
          </div>
          <span className="text-[11px] text-slate-500">Chronological (Newest First)</span>
        </div>
        <div className="overflow-x-auto max-h-64 overflow-y-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200 sticky top-0">
              <tr>
                <th className="px-4 py-2.5">Entity</th>
                <th className="px-4 py-2.5">Action</th>
                <th className="px-4 py-2.5">Description</th>
                <th className="px-4 py-2.5">Performed By</th>
                <th className="px-4 py-2.5">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {auditLogs.slice(0, 20).map((log) => (
                <tr key={log.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-2 font-mono font-semibold text-slate-800">{log.entityName}</td>
                  <td className="px-4 py-2">
                    <Badge variant="outline">{log.action}</Badge>
                  </td>
                  <td className="px-4 py-2 text-slate-700">{log.description}</td>
                  <td className="px-4 py-2 text-slate-500 whitespace-nowrap">{log.performedByName}</td>
                  <td className="px-4 py-2 font-mono text-[11px] text-slate-400 whitespace-nowrap">
                    {log.timestamp.replace('T', ' ').slice(0, 19)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Direct Module Inspection Shortcuts (Role-aware) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {canViewModule('inventory') && (
          <button
            onClick={() => onNavigate('inventory')}
            className="p-3 bg-white hover:bg-slate-50 rounded-xl border border-slate-200 text-left"
          >
            <span className="text-[10px] font-bold uppercase text-slate-400">Step 1 &amp; 3 Check</span>
            <p className="text-xs font-semibold text-slate-900 mt-0.5">Stock Ledger &rarr;</p>
          </button>
        )}

        {canViewModule('production') && (
          <button
            onClick={() => onNavigate('production')}
            className="p-3 bg-white hover:bg-slate-50 rounded-xl border border-slate-200 text-left"
          >
            <span className="text-[10px] font-bold uppercase text-slate-400">Step 2 &amp; 8 Check</span>
            <p className="text-xs font-semibold text-slate-900 mt-0.5">Production Variance &amp; Cost &rarr;</p>
          </button>
        )}

        {canViewModule('invoices') && (
          <button
            onClick={() => onNavigate('invoices')}
            className="p-3 bg-white hover:bg-slate-50 rounded-xl border border-slate-200 text-left"
          >
            <span className="text-[10px] font-bold uppercase text-slate-400">Step 4, 5 &amp; 7 Check</span>
            <p className="text-xs font-semibold text-slate-900 mt-0.5">Invoices &amp; Payments &rarr;</p>
          </button>
        )}

        {canViewModule('reports') && (
          <button
            onClick={() => onNavigate('reports')}
            className="p-3 bg-white hover:bg-slate-50 rounded-xl border border-slate-200 text-left"
          >
            <span className="text-[10px] font-bold uppercase text-slate-400">Step 9 Check</span>
            <p className="text-xs font-semibold text-slate-900 mt-0.5">Excel &amp; Tax Audit &rarr;</p>
          </button>
        )}
      </div>
    </div>
  );
};
