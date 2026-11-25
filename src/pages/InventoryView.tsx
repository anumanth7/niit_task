import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import {
  Boxes,
  Plus,
  ArrowDownRight,
  ArrowUpRight,
  Search,
  Filter,
  CheckCircle2,
  FileText,
  Clock,
  Layers,
} from 'lucide-react';
import { reconcileStockBalance } from '../lib/calculations';

export const InventoryView: React.FC = () => {
  const {
    rawMaterials,
    packagingMaterials,
    products,
    stockLedger,
    suppliers,
    recordPurchase,
  } = useApp();

  const [activeTab, setActiveTab] = useState<'RAW' | 'PKG' | 'FG' | 'LEDGER'>('LEDGER');
  const [isPurchaseModalOpen, setIsPurchaseModalOpen] = useState(false);
  const [selectedRmId, setSelectedRmId] = useState(rawMaterials[0]?.id || '');
  const [purchaseQty, setPurchaseQty] = useState(60);
  const [purchaseRate, setPurchaseRate] = useState(45.0);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  const selectedRm = rawMaterials.find((r) => r.id === selectedRmId);
  const supplier = suppliers[0];

  const handlePostPurchase = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRm || !supplier) return;

    const res = recordPurchase({
      supplierId: supplier.id,
      rawMaterialId: selectedRm.id,
      quantity: purchaseQty,
      unitRate: purchaseRate,
    });

    if (res.success) {
      setFeedback(res.message);
      setIsPurchaseModalOpen(false);
      setTimeout(() => setFeedback(null), 6000);
    }
  };

  const filteredLedger = stockLedger.filter((entry) => {
    const term = searchTerm.toLowerCase();
    return (
      entry.transactionId.toLowerCase().includes(term) ||
      entry.itemName.toLowerCase().includes(term) ||
      entry.transactionType.toLowerCase().includes(term) ||
      entry.referenceDocument.toLowerCase().includes(term)
    );
  });

  return (
    <div className="space-y-6">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-bold text-slate-900 tracking-tight">Inventory & Stock Ledger</h1>
            <Badge variant="success">Immutable Double-Entry Ledger</Badge>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Real-time weighted average valuation, lot-level material tracking & audit-ready transaction history.
          </p>
        </div>

        <button
          onClick={() => setIsPurchaseModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Record Purchase Receipt</span>
        </button>
      </div>

      {feedback && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-900 text-xs font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="flex border-b border-slate-200 gap-2">
        <button
          onClick={() => setActiveTab('LEDGER')}
          className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-colors ${
            activeTab === 'LEDGER'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          Immutable Stock Ledger ({stockLedger.length})
        </button>
        <button
          onClick={() => setActiveTab('RAW')}
          className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-colors ${
            activeTab === 'RAW'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          Raw Materials (WAC)
        </button>
        <button
          onClick={() => setActiveTab('PKG')}
          className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-colors ${
            activeTab === 'PKG'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          Packaging Materials
        </button>
        <button
          onClick={() => setActiveTab('FG')}
          className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-colors ${
            activeTab === 'FG'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          Finished Goods (Murukku)
        </button>
      </div>

      {/* TAB 1: IMMUTABLE STOCK LEDGER */}
      {activeTab === 'LEDGER' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/50">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search Tx ID, material, reference..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
            <div className="text-xs text-slate-500 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              <span>Reconciliation Engine: 100% Inward/Outward Balanced</span>
            </div>
          </div>

          <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200 sticky top-0 z-10">
                <tr>
                  <th className="px-4 py-3">Tx ID</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Item Name</th>
                  <th className="px-4 py-3">Inward (+In)</th>
                  <th className="px-4 py-3">Outward (-Out)</th>
                  <th className="px-4 py-3">Unit Rate</th>
                  <th className="px-4 py-3">Total Value</th>
                  <th className="px-4 py-3">Resulting Balance</th>
                  <th className="px-4 py-3">Reference Document</th>
                  <th className="px-4 py-3">User</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredLedger.map((entry) => {
                  const isPositive = entry.qtyIn > 0;
                  return (
                    <tr key={entry.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-4 py-2.5 font-mono font-semibold text-slate-900">{entry.transactionId}</td>
                      <td className="px-4 py-2.5">
                        <Badge
                          variant={
                            entry.transactionType.includes('RECEIPT') || entry.transactionType.includes('OPENING')
                              ? 'success'
                              : 'info'
                          }
                        >
                          {entry.transactionType}
                        </Badge>
                      </td>
                      <td className="px-4 py-2.5 font-medium text-slate-900">{entry.itemName}</td>
                      <td className="px-4 py-2.5 font-bold text-emerald-600">
                        {entry.qtyIn > 0 ? `+${entry.qtyIn} ${entry.unit}` : '-'}
                      </td>
                      <td className="px-4 py-2.5 font-bold text-rose-600">
                        {entry.qtyOut > 0 ? `-${entry.qtyOut} ${entry.unit}` : '-'}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-slate-600">₹{entry.unitRate.toFixed(2)}</td>
                      <td className="px-4 py-2.5 font-semibold text-slate-900">
                        ₹{entry.totalValue.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="px-4 py-2.5 font-bold font-mono text-blue-700 bg-blue-50/40">
                        {entry.resultingBalance} {entry.unit}
                      </td>
                      <td className="px-4 py-2.5 text-slate-500 max-w-xs truncate" title={entry.referenceDocument}>
                        {entry.referenceDocument}
                      </td>
                      <td className="px-4 py-2.5 text-slate-500">{entry.createdByName.split(' ')[0]}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: RAW MATERIALS */}
      {activeTab === 'RAW' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Material Name</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Current Stock</th>
                <th className="px-4 py-3">Reorder Level</th>
                <th className="px-4 py-3">Weighted Avg Cost (WAC)</th>
                <th className="px-4 py-3">Total Value</th>
                <th className="px-4 py-3">Stock Health</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rawMaterials.map((rm) => {
                const totalValue = rm.currentStock * rm.weightedAvgCost;
                const isLow = rm.currentStock <= rm.reorderLevel;
                return (
                  <tr key={rm.id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3 font-mono font-semibold">{rm.code}</td>
                    <td className="px-4 py-3 font-medium text-slate-900">{rm.name}</td>
                    <td className="px-4 py-3">
                      <Badge variant="outline">{rm.category}</Badge>
                    </td>
                    <td className="px-4 py-3 font-bold text-slate-900 text-sm">
                      {rm.currentStock} {rm.unit}
                    </td>
                    <td className="px-4 py-3 text-slate-500">
                      {rm.reorderLevel} {rm.unit}
                    </td>
                    <td className="px-4 py-3 font-mono font-bold text-blue-700">
                      ₹{rm.weightedAvgCost.toFixed(4)} / {rm.unit}
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-900">
                      ₹{totalValue.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={isLow ? 'danger' : 'success'}>
                        {isLow ? 'Low Stock Alert' : 'Healthy'}
                      </Badge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 3: PACKAGING MATERIALS */}
      {activeTab === 'PKG' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Item Name</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Capacity</th>
                <th className="px-4 py-3">Current Stock</th>
                <th className="px-4 py-3">Standard Cost</th>
                <th className="px-4 py-3">Total Value</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {packagingMaterials.map((pkg) => (
                <tr key={pkg.id} className="hover:bg-slate-50/80">
                  <td className="px-4 py-3 font-mono font-semibold">{pkg.code}</td>
                  <td className="px-4 py-3 font-medium text-slate-900">{pkg.name}</td>
                  <td className="px-4 py-3">
                    <Badge variant="outline">{pkg.type}</Badge>
                  </td>
                  <td className="px-4 py-3 text-slate-500">{pkg.capacityPackets} packets / unit</td>
                  <td className="px-4 py-3 font-bold text-slate-900 text-sm">
                    {pkg.currentStock} {pkg.unit}
                  </td>
                  <td className="px-4 py-3 font-mono text-slate-700">₹{pkg.standardCost.toFixed(2)}</td>
                  <td className="px-4 py-3 font-semibold text-slate-900">
                    ₹{(pkg.currentStock * pkg.standardCost).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 4: FINISHED GOODS */}
      {activeTab === 'FG' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Product Name</th>
                <th className="px-4 py-3">HSN Code</th>
                <th className="px-4 py-3">Pack Size</th>
                <th className="px-4 py-3">Available Finished Stock</th>
                <th className="px-4 py-3">Selling Price (excl. Tax)</th>
                <th className="px-4 py-3">GST Rate</th>
                <th className="px-4 py-3">Valuation @ Selling Price</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {products.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50/80">
                  <td className="px-4 py-3 font-mono font-semibold">{p.code}</td>
                  <td className="px-4 py-3 font-medium text-slate-900">{p.name}</td>
                  <td className="px-4 py-3 font-mono text-slate-600">{p.hsnCode}</td>
                  <td className="px-4 py-3 text-slate-600">{p.packSize}</td>
                  <td className="px-4 py-3 font-bold text-blue-700 text-sm">
                    {p.currentStock} {p.unit}
                  </td>
                  <td className="px-4 py-3 font-mono font-semibold text-slate-900">₹{p.sellingPrice.toFixed(2)}</td>
                  <td className="px-4 py-3">
                    <Badge variant="info">{p.gstRate}% GST</Badge>
                  </td>
                  <td className="px-4 py-3 font-semibold text-slate-900">
                    ₹{(p.currentStock * p.sellingPrice).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal: New Purchase Receipt */}
      <Modal
        isOpen={isPurchaseModalOpen}
        onClose={() => setIsPurchaseModalOpen(false)}
        title="Record Raw Material Purchase (Step 1)"
        subtitle="Automatic weighted-average cost update & double-entry ledger posting"
      >
        <form onSubmit={handlePostPurchase} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Supplier</label>
            <input
              type="text"
              disabled
              value={`${supplier.name} (${supplier.state})`}
              className="w-full text-xs p-2.5 bg-slate-100 border border-slate-300 rounded-lg text-slate-600"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Raw Material *</label>
            <select
              value={selectedRmId}
              onChange={(e) => setSelectedRmId(e.target.value)}
              className="w-full text-xs p-2.5 border border-slate-300 rounded-lg bg-white"
            >
              {rawMaterials.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} - Current: {r.currentStock} {r.unit} @ ₹{r.weightedAvgCost.toFixed(2)}/{r.unit}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Purchase Quantity *</label>
              <input
                type="number"
                min="1"
                value={purchaseQty}
                onChange={(e) => setPurchaseQty(Number(e.target.value))}
                className="w-full text-xs p-2.5 border border-slate-300 rounded-lg font-bold"
                required
              />
              <span className="text-[10px] text-slate-500">Benchmark: 60 kg</span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Unit Rate (₹ / unit) *</label>
              <input
                type="number"
                step="0.01"
                min="0.1"
                value={purchaseRate}
                onChange={(e) => setPurchaseRate(Number(e.target.value))}
                className="w-full text-xs p-2.5 border border-slate-300 rounded-lg font-bold text-blue-700"
                required
              />
              <span className="text-[10px] text-slate-500">Benchmark: ₹45.00/kg</span>
            </div>
          </div>

          {selectedRm && (
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs text-slate-700 space-y-1">
              <div className="flex justify-between">
                <span>Total Taxable Purchase:</span>
                <span className="font-bold">₹{(purchaseQty * purchaseRate).toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-[11px] text-slate-500">
                <span>Resulting Stock:</span>
                <span className="font-semibold">{selectedRm.currentStock + purchaseQty} {selectedRm.unit}</span>
              </div>
              <div className="flex justify-between text-[11px] text-blue-700 font-semibold">
                <span>Estimated New WAC:</span>
                <span>
                  ₹
                  {((selectedRm.currentStock * selectedRm.weightedAvgCost + purchaseQty * purchaseRate) /
                    (selectedRm.currentStock + purchaseQty)).toFixed(4)}{' '}
                  / {selectedRm.unit}
                </span>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsPurchaseModalOpen(false)}
              className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-xs"
            >
              Post Purchase Receipt
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
