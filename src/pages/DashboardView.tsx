import React from 'react';
import { useApp } from '../context/AppContext';
import { MetricCard } from '../components/ui/MetricCard';
import { Badge } from '../components/ui/Badge';
import {
  TrendingUp,
  Package,
  Boxes,
  AlertTriangle,
  Receipt,
  Users,
  CheckCircle,
  Clock,
  ArrowUpRight,
  ShieldAlert,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';

export const DashboardView: React.FC<{ onNavigate: (tab: any) => void }> = ({ onNavigate }) => {
  const {
    currentUser,
    products,
    rawMaterials,
    packagingMaterials,
    salesOrders,
    invoices,
    productionRuns,
    customers,
  } = useApp();

  // Financial Metrics
  const totalRevenue = invoices.reduce((acc, inv) => acc + inv.grandTotal, 0);
  const totalOutstanding = customers.reduce((acc, c) => acc + c.outstandingBalance, 0);
  const totalGoodPacketsProduced = productionRuns.reduce((acc, r) => acc + r.actualGoodOutput, 0);

  // Status Counts
  const pendingOrders = salesOrders.filter((o) => o.status === 'Submitted' || o.status === 'Under Review');
  const dispatchedOrders = salesOrders.filter((o) => o.status === 'Dispatched');
  const flaggedRuns = productionRuns.filter((r) => r.isYieldFlagged);

  // Murukku Stock
  const murukku = products.find((p) => p.code === 'FG-MURUKKU-200G') || products[0];

  // Chart Data: Raw Material Stocks vs Reorder Level
  const stockChartData = rawMaterials.map((rm) => ({
    name: rm.name.split(' ')[0],
    Current: rm.currentStock,
    Reorder: rm.reorderLevel,
    unit: rm.unit,
  }));

  // Chart Data: Production Runs Yield Comparison
  const productionChartData = productionRuns.slice(0, 5).map((run) => ({
    run: run.runNumber,
    Output: run.actualGoodOutput,
    Expected: run.expectedOutput,
    Damaged: run.damagedPouches,
  }));

  const COLORS = ['#2563eb', '#10b981', '#f59e0b', '#ef4444'];

  return (
    <div className="space-y-6">
      {/* Top Banner / Welcome */}
      <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              {currentUser.role === 'SALESMAN' && 'Sales Field Operations'}
              {currentUser.role === 'ADMIN' && 'Factory Management & Verification'}
              {currentUser.role === 'PRODUCTION' && 'Shop Floor & Production Control'}
              {currentUser.role === 'AUDITOR' && 'Internal Audit & Tax Overview'}
              {currentUser.role === 'OWNER' && 'Executive Performance Overview'}
            </h1>
            <Badge variant="info">{currentUser.role}</Badge>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Logged in as <span className="font-semibold text-slate-700">{currentUser.fullName}</span> ({currentUser.email}).
            Continuous stock ledger reconciliation active.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {currentUser.role === 'SALESMAN' && (
            <button
              onClick={() => onNavigate('sales')}
              className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-xs flex items-center gap-1.5"
            >
              <Package className="w-4 h-4" />
              <span>Create Order</span>
            </button>
          )}

          {currentUser.role === 'PRODUCTION' && (
            <button
              onClick={() => onNavigate('production')}
              className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-xs flex items-center gap-1.5"
            >
              <Boxes className="w-4 h-4" />
              <span>Record Batch Run</span>
            </button>
          )}

          <button
            onClick={() => onNavigate('benchmark')}
            className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-xs font-semibold border border-slate-200 flex items-center gap-1.5"
          >
            <span>Inspect Benchmark Scenario</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-slate-500" />
          </button>
        </div>
      </div>

      {/* KPI Tiles Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="Finished Murukku Stock"
          value={`${murukku?.currentStock || 0} pkts`}
          subtitle={`Benchmark target: 88 pkts after Retailer A dispatch`}
          icon={Package}
          badge={{
            text: (murukku?.currentStock || 0) <= 50 ? 'Low Stock' : 'In Stock',
            variant: (murukku?.currentStock || 0) <= 50 ? 'warning' : 'success',
          }}
        />

        <MetricCard
          title="Total Invoiced Revenue"
          value={`₹${totalRevenue.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`}
          subtitle={`${invoices.length} posted GST tax invoices`}
          icon={TrendingUp}
          badge={{ text: 'GST 5% Active', variant: 'info' }}
        />

        <MetricCard
          title="Customer Outstanding"
          value={`₹${totalOutstanding.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`}
          subtitle={`Across ${customers.length} registered accounts`}
          icon={Receipt}
          badge={{
            text: totalOutstanding > 0 ? 'Receivables Due' : 'Zero Due',
            variant: totalOutstanding > 0 ? 'warning' : 'success',
          }}
        />

        <MetricCard
          title="Batch Production Output"
          value={`${totalGoodPacketsProduced} pkts`}
          subtitle={`${productionRuns.length} runs | ${flaggedRuns.length} flagged variance`}
          icon={Boxes}
          badge={{
            text: flaggedRuns.length > 0 ? `${flaggedRuns.length} Flagged` : 'Normal',
            variant: flaggedRuns.length > 0 ? 'danger' : 'success',
          }}
        />
      </div>

      {/* Production & Variance Alerts Banner if flagged */}
      {flaggedRuns.length > 0 && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <h4 className="text-xs font-bold text-rose-900 uppercase tracking-wider">
              Production Variance Alert (&gt; 3% Tolerance Exceeded)
            </h4>
            <p className="text-xs text-rose-700 mt-0.5">
              Run <span className="font-semibold">{flaggedRuns[0].runNumber}</span> recorded a yield variance of{' '}
              <span className="font-bold">{flaggedRuns[0].yieldVariancePct}%</span> (expected 200 packets, actual {flaggedRuns[0].actualGoodOutput} good packets, 6 damaged pouches).
            </p>
          </div>
          <button
            onClick={() => onNavigate('production')}
            className="text-xs font-semibold text-rose-800 hover:text-rose-900 underline shrink-0"
          >
            Inspect Batch
          </button>
        </div>
      )}

      {/* Analytics Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Raw Material Inventory Balances */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Raw Material Inventory Levels</h3>
              <p className="text-xs text-slate-500">Current Stock vs Reorder Level</p>
            </div>
            <button onClick={() => onNavigate('inventory')} className="text-xs font-semibold text-blue-600 hover:underline">
              Stock Ledger &rarr;
            </button>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stockChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip
                  formatter={(val: any, name: any, item: any) => [`${val} ${item.payload.unit}`, name]}
                  contentStyle={{ backgroundColor: '#ffffff', borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                <Bar dataKey="Current" fill="#2563eb" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Reorder" fill="#f59e0b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Production Batch Runs & Yield */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Production Output vs Target</h3>
              <p className="text-xs text-slate-500">Expected (200 pkts) vs Actual Good Packets</p>
            </div>
            <button onClick={() => onNavigate('production')} className="text-xs font-semibold text-blue-600 hover:underline">
              BOM & Costing &rarr;
            </button>
          </div>
          <div className="h-64 w-full">
            {productionChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={productionChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <XAxis dataKey="run" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#ffffff', borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                  <Bar dataKey="Expected" fill="#94a3b8" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Output" fill="#10b981" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Damaged" fill="#ef4444" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-slate-400">
                <Boxes className="w-8 h-8 stroke-1 mb-2" />
                <p className="text-xs">No production runs recorded yet.</p>
                <button
                  onClick={() => onNavigate('production')}
                  className="mt-2 text-xs text-blue-600 font-semibold hover:underline"
                >
                  Post First Production Run
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recent Orders & Quick Activity Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Recent Sales Orders</h3>
            <p className="text-xs text-slate-500">Intra-State (TN) and Interstate (KA) Dispatch Queue</p>
          </div>
          <button onClick={() => onNavigate('sales')} className="text-xs font-semibold text-blue-600 hover:underline">
            View All ({salesOrders.length}) &rarr;
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-100">
              <tr>
                <th className="px-4 py-3">Order #</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">State</th>
                <th className="px-4 py-3">Packets</th>
                <th className="px-4 py-3">Total (₹)</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {salesOrders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                    No orders submitted yet. Click "Run Benchmark" or go to Sales & Orders to place an order.
                  </td>
                </tr>
              ) : (
                salesOrders.slice(0, 5).map((order) => (
                  <tr key={order.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-4 py-3 font-semibold text-slate-900">{order.orderNumber}</td>
                    <td className="px-4 py-3 font-medium">{order.customerName}</td>
                    <td className="px-4 py-3">
                      <span className={order.isInterstate ? 'text-amber-700 font-medium' : 'text-slate-600'}>
                        {order.customerState} {order.isInterstate && '(IGST)'}
                      </span>
                    </td>
                    <td className="px-4 py-3">{order.items[0]?.quantity} pkts</td>
                    <td className="px-4 py-3 font-semibold text-slate-900">
                      ₹{order.totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        variant={
                          order.status === 'Dispatched'
                            ? 'success'
                            : order.status === 'Approved'
                            ? 'info'
                            : 'warning'
                        }
                      >
                        {order.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => onNavigate('sales')}
                        className="text-xs text-blue-600 hover:text-blue-800 font-semibold"
                      >
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
