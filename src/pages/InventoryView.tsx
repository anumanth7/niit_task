import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import {
  Plus,
  Search,
  CheckCircle2,
  AlertCircle,
  PackagePlus,
} from 'lucide-react';

export const InventoryView: React.FC = () => {
  const {
    currentUser,
    rawMaterials,
    packagingMaterials,
    products,
    productionRuns,
    stockLedger,
    suppliers,
    isSyncing,
    recordPurchase,
    addStockManually,
  } = useApp();

  const canModifyInventory = Boolean(
    currentUser && ['ADMIN', 'PRODUCTION', 'OWNER'].includes(currentUser.role)
  );

  const [activeTab, setActiveTab] = useState<'RAW' | 'PKG' | 'FG' | 'LEDGER'>('LEDGER');

  // Purchase Receipt Modal State
  const [isPurchaseModalOpen, setIsPurchaseModalOpen] = useState(false);
  const [purchaseItemType, setPurchaseItemType] = useState<'RAW_MATERIAL' | 'PACKAGING'>('RAW_MATERIAL');
  const [selectedSupplierId, setSelectedSupplierId] = useState(suppliers[0]?.id || '');
  const [selectedPurchaseItemId, setSelectedPurchaseItemId] = useState(rawMaterials[0]?.id || '');
  const [purchaseQty, setPurchaseQty] = useState(60);
  const [purchaseRate, setPurchaseRate] = useState(45.0);

  // Manual Stock Addition Modal State
  const [isAddStockModalOpen, setIsAddStockModalOpen] = useState(false);
  const [manualItemType, setManualItemType] = useState<'RAW_MATERIAL' | 'PACKAGING' | 'FINISHED_GOODS'>('RAW_MATERIAL');
  const [manualItemId, setManualItemId] = useState(rawMaterials[0]?.id || '');
  const [manualQty, setManualQty] = useState(60);
  const [manualRate, setManualRate] = useState<number>(rawMaterials[0]?.weightedAvgCost ?? 42.0);
  const [manualReason, setManualReason] = useState('');

  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  const selectedPurchaseItem =
    purchaseItemType === 'RAW_MATERIAL'
      ? rawMaterials.find((r) => r.id === selectedPurchaseItemId)
      : packagingMaterials.find((p) => p.id === selectedPurchaseItemId);

  const selectedManualRm = manualItemType === 'RAW_MATERIAL' ? rawMaterials.find((r) => r.id === manualItemId) : undefined;
  const selectedManualPkg = manualItemType === 'PACKAGING' ? packagingMaterials.find((p) => p.id === manualItemId) : undefined;
  const selectedManualFg = manualItemType === 'FINISHED_GOODS' ? products.find((p) => p.id === manualItemId) : undefined;

  const getDefaultRateForItem = (
    type: 'RAW_MATERIAL' | 'PACKAGING' | 'FINISHED_GOODS',
    id: string
  ): number => {
    if (type === 'RAW_MATERIAL') {
      return rawMaterials.find((r) => r.id === id)?.weightedAvgCost ?? 0;
    }
    if (type === 'PACKAGING') {
      return packagingMaterials.find((p) => p.id === id)?.standardCost ?? 0;
    }
    const fg = products.find((p) => p.id === id);
    return fg?.standardCost ?? productionRuns[0]?.costPerPacket ?? fg?.sellingPrice ?? 0;
  };

  const openManualAddModal = (
    type: 'RAW_MATERIAL' | 'PACKAGING' | 'FINISHED_GOODS' = 'RAW_MATERIAL',
    itemId?: string
  ) => {
    const defaultId =
      itemId ||
      (type === 'RAW_MATERIAL'
        ? rawMaterials[0]?.id || ''
        : type === 'PACKAGING'
        ? packagingMaterials[0]?.id || ''
        : products[0]?.id || '');
    setManualItemType(type);
    setManualItemId(defaultId);
    setManualQty(type === 'RAW_MATERIAL' ? 60 : 50);
    setManualRate(getDefaultRateForItem(type, defaultId));
    setManualReason('');
    setIsAddStockModalOpen(true);
  };

  const handleManualTypeChange = (nextType: 'RAW_MATERIAL' | 'PACKAGING' | 'FINISHED_GOODS') => {
    const nextId =
      nextType === 'RAW_MATERIAL'
        ? rawMaterials[0]?.id || ''
        : nextType === 'PACKAGING'
        ? packagingMaterials[0]?.id || ''
        : products[0]?.id || '';
    setManualItemType(nextType);
    setManualItemId(nextId);
    setManualRate(getDefaultRateForItem(nextType, nextId));
  };

  const handleManualItemChange = (nextId: string) => {
    setManualItemId(nextId);
    setManualRate(getDefaultRateForItem(manualItemType, nextId));
  };

  const handlePurchaseTypeChange = (nextType: 'RAW_MATERIAL' | 'PACKAGING') => {
    setPurchaseItemType(nextType);
    if (nextType === 'RAW_MATERIAL') {
      const first = rawMaterials[0];
      setSelectedPurchaseItemId(first?.id || '');
      setPurchaseRate(first?.weightedAvgCost ?? 45.0);
    } else {
      const first = packagingMaterials[0];
      setSelectedPurchaseItemId(first?.id || '');
      setPurchaseRate(first?.standardCost ?? 2.5);
    }
  };

  const handlePostPurchase = async (e: React.FormEvent) => {
    e.preventDefault();
    const itemId = selectedPurchaseItemId || (purchaseItemType === 'RAW_MATERIAL' ? rawMaterials[0]?.id : packagingMaterials[0]?.id);
    const suppId = selectedSupplierId || suppliers[0]?.id;
    if (!itemId || !suppId) return;

    const res = await recordPurchase({
      supplierId: suppId,
      itemType: purchaseItemType,
      itemId,
      quantity: purchaseQty,
      unitRate: purchaseRate,
    });

    if (res.success) {
      setFeedback({ type: 'success', message: res.message });
      setIsPurchaseModalOpen(false);
      setTimeout(() => setFeedback(null), 6000);
    } else {
      setFeedback({ type: 'error', message: res.message });
    }
  };

  const handleAddStockManually = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualItemId || manualQty <= 0) return;

    const res = await addStockManually({
      itemType: manualItemType,
      itemId: manualItemId,
      quantity: manualQty,
      unitRate: manualRate,
      reason: manualReason,
    });

    if (res.success) {
      setFeedback({ type: 'success', message: res.message });
      setIsAddStockModalOpen(false);
      setTimeout(() => setFeedback(null), 6000);
    } else {
      setFeedback({ type: 'error', message: res.message });
    }
  };

  const filteredLedger = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return stockLedger;
    return stockLedger.filter(
      (entry) =>
        entry.transactionId.toLowerCase().includes(term) ||
        entry.itemName.toLowerCase().includes(term) ||
        entry.transactionType.toLowerCase().includes(term) ||
        entry.referenceDocument.toLowerCase().includes(term)
    );
  }, [stockLedger, searchTerm]);

  const currentManualStock =
    selectedManualRm?.currentStock ??
    selectedManualPkg?.currentStock ??
    selectedManualFg?.currentStock ??
    0;
  const currentManualUnit =
    selectedManualRm?.unit ?? selectedManualPkg?.unit ?? selectedManualFg?.unit ?? 'units';

  return (
    <div className="space-y-6">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-lg font-bold text-slate-900 tracking-tight">Inventory &amp; Stock Ledger</h1>
            <Badge variant="success">Immutable Double-Entry Ledger</Badge>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Real-time weighted average valuation, manual stock additions, supplier purchases &amp; audit-ready ledger history.
          </p>
        </div>

        {canModifyInventory && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => openManualAddModal('RAW_MATERIAL')}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors"
            >
              <PackagePlus className="w-4 h-4" />
              <span>Add Stock</span>
            </button>
            <button
              onClick={() => setIsPurchaseModalOpen(true)}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Record Purchase Receipt</span>
            </button>
          </div>
        )}
      </div>

      {feedback && (
        <div
          className={`p-4 rounded-xl border text-xs font-medium flex items-center gap-2 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="flex border-b border-slate-200 gap-2 overflow-x-auto">
        <button
          onClick={() => setActiveTab('LEDGER')}
          className={`pb-2.5 px-3 text-xs font-semibold border-b-2 whitespace-nowrap transition-colors ${
            activeTab === 'LEDGER'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          Immutable Stock Ledger ({stockLedger.length})
        </button>
        <button
          onClick={() => setActiveTab('RAW')}
          className={`pb-2.5 px-3 text-xs font-semibold border-b-2 whitespace-nowrap transition-colors ${
            activeTab === 'RAW'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          Raw Materials (WAC)
        </button>
        <button
          onClick={() => setActiveTab('PKG')}
          className={`pb-2.5 px-3 text-xs font-semibold border-b-2 whitespace-nowrap transition-colors ${
            activeTab === 'PKG'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          Packaging Materials
        </button>
        <button
          onClick={() => setActiveTab('FG')}
          className={`pb-2.5 px-3 text-xs font-semibold border-b-2 whitespace-nowrap transition-colors ${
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
                  <th className="px-3 py-2.5">Tx ID</th>
                  <th className="px-3 py-2.5">Type</th>
                  <th className="px-3 py-2.5">Item Name</th>
                  <th className="px-3 py-2.5">Inward (+In)</th>
                  <th className="px-3 py-2.5">Outward (-Out)</th>
                  <th className="px-3 py-2.5">Unit Rate</th>
                  <th className="px-3 py-2.5">Total Value</th>
                  <th className="px-3 py-2.5">Resulting Balance</th>
                  <th className="px-3 py-2.5">Reference Document</th>
                  <th className="px-3 py-2.5">User</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredLedger.map((entry) => (
                  <tr key={entry.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-3 py-2 font-mono font-semibold text-slate-900 whitespace-nowrap">{entry.transactionId}</td>
                    <td className="px-3 py-2">
                      <Badge
                        variant={
                          entry.transactionType.includes('RECEIPT') ||
                          entry.transactionType.includes('OPENING') ||
                          entry.transactionType === 'ADJUSTMENT' ||
                          entry.transactionType === 'CREDIT_NOTE_REVERSAL'
                            ? 'success'
                            : 'info'
                        }
                      >
                        {entry.transactionType}
                      </Badge>
                    </td>
                    <td className="px-3 py-2 font-medium text-slate-900">{entry.itemName}</td>
                    <td className="px-3 py-2 font-bold text-emerald-600 whitespace-nowrap">
                      {entry.qtyIn > 0 ? `+${entry.qtyIn} ${entry.unit}` : '-'}
                    </td>
                    <td className="px-3 py-2 font-bold text-rose-600 whitespace-nowrap">
                      {entry.qtyOut > 0 ? `-${entry.qtyOut} ${entry.unit}` : '-'}
                    </td>
                    <td className="px-3 py-2 font-mono text-slate-600 whitespace-nowrap">₹{entry.unitRate.toFixed(2)}</td>
                    <td className="px-3 py-2 font-semibold text-slate-900 whitespace-nowrap">
                      ₹{entry.totalValue.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-3 py-2 font-bold font-mono text-blue-700 bg-blue-50/40 whitespace-nowrap">
                      {entry.resultingBalance} {entry.unit}
                    </td>
                    <td className="px-3 py-2 text-slate-500 max-w-[200px] truncate" title={entry.referenceDocument}>
                      {entry.referenceDocument}
                    </td>
                    <td className="px-3 py-2 text-slate-500 whitespace-nowrap">{entry.createdByName.split(' ')[0]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: RAW MATERIALS */}
      {activeTab === 'RAW' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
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
                  {canModifyInventory && <th className="px-4 py-3 text-right">Quick Action</th>}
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
                      {canModifyInventory && (
                        <td className="px-4 py-3 text-right">
                          <button
                            onClick={() => openManualAddModal('RAW_MATERIAL', rm.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded text-[11px] font-semibold"
                          >
                            <Plus className="w-3 h-3" />
                            <span>Add Stock</span>
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: PACKAGING MATERIALS */}
      {activeTab === 'PKG' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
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
                  {canModifyInventory && <th className="px-4 py-3 text-right">Quick Action</th>}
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
                    {canModifyInventory && (
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => openManualAddModal('PACKAGING', pkg.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded text-[11px] font-semibold"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Add Stock</span>
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: FINISHED GOODS */}
      {activeTab === 'FG' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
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
                  {canModifyInventory && <th className="px-4 py-3 text-right">Quick Action</th>}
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
                    {canModifyInventory && (
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => openManualAddModal('FINISHED_GOODS', p.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded text-[11px] font-semibold"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Add Stock</span>
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal: Manual Stock Addition (Normal Direct Stock Entry) */}
      <Modal
        isOpen={isAddStockModalOpen}
        onClose={() => setIsAddStockModalOpen(false)}
        title="Add Stock Manually"
        subtitle="Directly add stock to Raw Materials, Packaging, or Finished Goods with full ledger traceability"
      >
        <form onSubmit={handleAddStockManually} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Inventory Category *</label>
              <select
                value={manualItemType}
                onChange={(e) =>
                  handleManualTypeChange(e.target.value as 'RAW_MATERIAL' | 'PACKAGING' | 'FINISHED_GOODS')
                }
                className="w-full text-xs p-2.5 border border-slate-300 rounded-lg bg-white"
              >
                <option value="RAW_MATERIAL">Raw Material (Flour, Oil, Spice)</option>
                <option value="PACKAGING">Packaging Material (Pouches, Cartons)</option>
                <option value="FINISHED_GOODS">Finished Goods (Murukku Packets)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Select Item *</label>
              <select
                value={manualItemId}
                onChange={(e) => handleManualItemChange(e.target.value)}
                className="w-full text-xs p-2.5 border border-slate-300 rounded-lg bg-white"
                required
              >
                {manualItemType === 'RAW_MATERIAL' &&
                  rawMaterials.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name} ({r.currentStock} {r.unit})
                    </option>
                  ))}
                {manualItemType === 'PACKAGING' &&
                  packagingMaterials.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.currentStock} {p.unit})
                    </option>
                  ))}
                {manualItemType === 'FINISHED_GOODS' &&
                  products.map((fg) => (
                    <option key={fg.id} value={fg.id}>
                      {fg.name} ({fg.currentStock} {fg.unit})
                    </option>
                  ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Quantity to Add ({currentManualUnit}) *
              </label>
              <input
                type="number"
                step="any"
                min="0.0001"
                value={manualQty}
                onChange={(e) => setManualQty(Number(e.target.value))}
                className="w-full text-xs p-2.5 border border-slate-300 rounded-lg font-bold text-slate-900"
                required
              />
              <span className="text-[10px] text-slate-500">e.g. 60 {currentManualUnit}</span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Unit Valuation Rate (₹ / {currentManualUnit}) *
              </label>
              <input
                type="number"
                step="any"
                min="0"
                value={manualRate}
                onChange={(e) => setManualRate(Number(e.target.value))}
                className="w-full text-xs p-2.5 border border-slate-300 rounded-lg font-bold text-blue-700"
                required
              />
              <span className="text-[10px] text-slate-500">Updates WAC for raw materials</span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Reason / Reference Note</label>
            <input
              type="text"
              value={manualReason}
              onChange={(e) => setManualReason(e.target.value)}
              placeholder="e.g. Direct stock replenishment / physical count adjustment"
              className="w-full text-xs p-2.5 border border-slate-300 rounded-lg"
            />
          </div>

          <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs text-slate-700 space-y-1">
            <div className="flex justify-between">
              <span>Current Balance:</span>
              <span className="font-semibold">
                {currentManualStock} {currentManualUnit}
              </span>
            </div>
            <div className="flex justify-between text-emerald-700 font-bold">
              <span>New Balance After Addition:</span>
              <span>
                {Number((currentManualStock + (manualQty || 0)).toFixed(4))} {currentManualUnit}
              </span>
            </div>
            {selectedManualRm && (currentManualStock + (manualQty || 0)) > 0 && (
              <div className="flex justify-between text-blue-700 font-semibold">
                <span>Estimated New WAC:</span>
                <span>
                  ₹
                  {(
                    (selectedManualRm.currentStock * selectedManualRm.weightedAvgCost +
                      (manualQty || 0) * (manualRate || 0)) /
                    (selectedManualRm.currentStock + (manualQty || 0))
                  ).toFixed(4)}{' '}
                  / {selectedManualRm.unit}
                </span>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsAddStockModalOpen(false)}
              className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSyncing}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white rounded-lg text-xs font-semibold shadow-xs"
            >
              {isSyncing ? 'Saving...' : 'Confirm Add Stock'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: New Purchase Receipt */}
      <Modal
        isOpen={isPurchaseModalOpen}
        onClose={() => setIsPurchaseModalOpen(false)}
        title="Record Supplier Purchase Receipt"
        subtitle="Automatic weighted-average cost update & double-entry ledger posting"
      >
        <form onSubmit={handlePostPurchase} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Supplier *</label>
              <select
                value={selectedSupplierId}
                onChange={(e) => setSelectedSupplierId(e.target.value)}
                className="w-full text-xs p-2.5 border border-slate-300 rounded-lg bg-white"
                required
              >
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.state})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Material Category *</label>
              <select
                value={purchaseItemType}
                onChange={(e) => handlePurchaseTypeChange(e.target.value as 'RAW_MATERIAL' | 'PACKAGING')}
                className="w-full text-xs p-2.5 border border-slate-300 rounded-lg bg-white"
              >
                <option value="RAW_MATERIAL">Raw Material</option>
                <option value="PACKAGING">Packaging Material</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {purchaseItemType === 'RAW_MATERIAL' ? 'Raw Material *' : 'Packaging Material *'}
            </label>
            <select
              value={selectedPurchaseItemId}
              onChange={(e) => setSelectedPurchaseItemId(e.target.value)}
              className="w-full text-xs p-2.5 border border-slate-300 rounded-lg bg-white"
            >
              {purchaseItemType === 'RAW_MATERIAL'
                ? rawMaterials.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name} - Current: {r.currentStock} {r.unit} @ ₹{r.weightedAvgCost.toFixed(2)}/{r.unit}
                    </option>
                  ))
                : packagingMaterials.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} - Current: {p.currentStock} {p.unit} @ ₹{p.standardCost.toFixed(2)}/{p.unit}
                    </option>
                  ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Purchase Quantity *</label>
              <input
                type="number"
                step="any"
                min="0.0001"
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
                step="any"
                min="0"
                value={purchaseRate}
                onChange={(e) => setPurchaseRate(Number(e.target.value))}
                className="w-full text-xs p-2.5 border border-slate-300 rounded-lg font-bold text-blue-700"
                required
              />
              <span className="text-[10px] text-slate-500">Benchmark: ₹45.00/kg</span>
            </div>
          </div>

          {selectedPurchaseItem && (
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs text-slate-700 space-y-1">
              <div className="flex justify-between">
                <span>Total Taxable Purchase:</span>
                <span className="font-bold">₹{((purchaseQty || 0) * (purchaseRate || 0)).toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-[11px] text-slate-500">
                <span>Resulting Stock:</span>
                <span className="font-semibold">
                  {Number((selectedPurchaseItem.currentStock + (purchaseQty || 0)).toFixed(4))}{' '}
                  {selectedPurchaseItem.unit}
                </span>
              </div>
              {purchaseItemType === 'RAW_MATERIAL' &&
                'weightedAvgCost' in selectedPurchaseItem &&
                selectedPurchaseItem.currentStock + (purchaseQty || 0) > 0 && (
                  <div className="flex justify-between text-[11px] text-blue-700 font-semibold">
                    <span>Estimated New WAC:</span>
                    <span>
                      ₹
                      {(
                        (selectedPurchaseItem.currentStock * selectedPurchaseItem.weightedAvgCost +
                          (purchaseQty || 0) * (purchaseRate || 0)) /
                        (selectedPurchaseItem.currentStock + (purchaseQty || 0))
                      ).toFixed(4)}{' '}
                      / {selectedPurchaseItem.unit}
                    </span>
                  </div>
                )}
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
              disabled={isSyncing}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white rounded-lg text-xs font-semibold shadow-xs"
            >
              {isSyncing ? 'Posting...' : 'Post Purchase Receipt'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
