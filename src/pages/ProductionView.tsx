import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import {
  Layers,
  Plus,
  AlertTriangle,
  CheckCircle,
  Clock,
  Flame,
  User,
  ShieldAlert,
  Percent,
  Calculator,
} from 'lucide-react';

export const ProductionView: React.FC = () => {
  const {
    currentUser,
    bom,
    productionRuns,
    rawMaterials,
    packagingMaterials,
    products,
    recordProductionRun,
    language,
  } = useApp();

  const getMaterialLabel = (name: string) => {
    if (language !== 'ta') return name;
    if (name.includes('Flour')) return 'அரிசி மற்றும் உளுந்து மாவு (Flour Mix)';
    if (name.includes('Oil')) return 'சமையல் எண்ணெய் (Refined Oil)';
    if (name.includes('Spice')) return 'மசாலா கலவை (Spice Blend)';
    if (name.includes('Pouch')) return 'அச்சிடப்பட்ட பைகள் (Pouches)';
    if (name.includes('Carton')) return 'அட்டைப்பெட்டிகள் (Master Cartons)';
    return name;
  };

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [actualOutput, setActualOutput] = useState(188);
  const [damagedPouches, setDamagedPouches] = useState(6);
  const [cartonsUsed, setCartonsUsed] = useState(9);
  const [flourActual, setFlourActual] = useState(40.0);
  const [oilActual, setOilActual] = useState(10.5);
  const [spiceActual, setSpiceActual] = useState(1.2);
  const [labourCost, setLabourCost] = useState(1200);
  const [powerCost, setPowerCost] = useState(600);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const canPostProduction = Boolean(
    currentUser && ['PRODUCTION', 'ADMIN', 'OWNER'].includes(currentUser.role)
  );

  const product = products[0];

  const handlePostRun = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product) return;

    const res = await recordProductionRun({
      productId: product.id,
      actualGoodOutput: actualOutput,
      damagedPouches,
      cartonsUsed,
      flourActualQty: flourActual,
      oilActualQty: oilActual,
      spiceActualQty: spiceActual,
      labourCost,
      powerGasCost: powerCost,
    });

    if (res.success) {
      setFeedback({ type: 'success', message: res.message });
      setIsModalOpen(false);
      setTimeout(() => setFeedback(null), 6000);
    } else {
      setFeedback({ type: 'error', message: res.message });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-bold text-slate-900 tracking-tight">Production & Recipe BOM Engine</h1>
            <Badge variant="info">Batch Standard: 200 Packets</Badge>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Standard Recipe Formula, batch yield variance tracking, raw material issue deduction & lot costing.
          </p>
        </div>

        {canPostProduction && (
          <button
            onClick={() => setIsModalOpen(true)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Record Production Run</span>
          </button>
        )}
      </div>

      {feedback && (
        <div
          className={`p-4 rounded-xl border flex items-start gap-3 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          )}
          <p className="text-xs font-medium">{feedback.message}</p>
        </div>
      )}

      {/* Standard Bill of Materials (BOM) Recipe Card */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-blue-600" />
              <h3 className="text-sm font-bold text-slate-900">Standard Bill of Materials (BOM): {bom.productName}</h3>
            </div>
            <p className="text-xs text-slate-500">
              Version {bom.version} | Standard Batch: {bom.batchSizePackets} packets | Tolerance: &plusmn;{bom.tolerancePct}%
            </p>
          </div>
          <Badge variant="success">Active Production Recipe</Badge>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-2.5">Component Type</th>
                <th className="px-4 py-2.5">Material Name</th>
                <th className="px-4 py-2.5">Standard Qty per Batch</th>
                <th className="px-4 py-2.5">Current Stock Level</th>
                <th className="px-4 py-2.5">Valuation Method</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {bom.items.map((item) => {
                const rm = rawMaterials.find((r) => r.id === item.materialId);
                const pkg = packagingMaterials.find((p) => p.id === item.materialId);
                const currentStock = rm ? `${rm.currentStock} ${rm.unit}` : pkg ? `${pkg.currentStock} ${pkg.unit}` : '-';
                const rate = rm ? `₹${rm.weightedAvgCost.toFixed(3)} (WAC)` : pkg ? `₹${pkg.standardCost.toFixed(2)} (Standard)` : '-';

                return (
                  <tr key={item.id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-2.5">
                      <Badge variant={item.itemType === 'RAW_MATERIAL' ? 'info' : 'outline'}>
                        {item.itemType}
                      </Badge>
                    </td>
                    <td className="px-4 py-2.5 font-medium text-slate-900">{getMaterialLabel(item.materialName)}</td>
                    <td className="px-4 py-2.5 font-bold text-blue-700">
                      {item.standardQty} {item.unit}
                    </td>
                    <td className="px-4 py-2.5 font-medium">{currentStock}</td>
                    <td className="px-4 py-2.5 text-slate-600">{rate}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Production Runs History */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">Posted Production Batches</h3>
          <span className="text-xs text-slate-500">{productionRuns.length} batches</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Batch Run #</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Good Output</th>
                <th className="px-4 py-3">Yield Variance</th>
                <th className="px-4 py-3">Oil Variance</th>
                <th className="px-4 py-3">Wastage / Damaged</th>
                <th className="px-4 py-3">Total Cost (₹)</th>
                <th className="px-4 py-3">Cost / Packet (₹)</th>
                <th className="px-4 py-3">Gross Margin</th>
                <th className="px-4 py-3">Audit Flag</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {productionRuns.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-12 text-center text-slate-400">
                    <Layers className="w-8 h-8 stroke-1 mx-auto mb-2 text-slate-300" />
                    <p className="text-sm font-medium">No production runs posted yet.</p>
                    <p className="text-xs text-slate-400 mt-1">
                      Post a production run or trigger the Benchmark scenario from the top bar.
                    </p>
                  </td>
                </tr>
              ) : (
                productionRuns.map((run) => {
                  const oilIssue = run.materialIssues.find((m) => m.itemName.includes('Oil'));
                  const marginPerPkt = (product?.sellingPrice || 50) - run.costPerPacket;
                  const marginPct = ((marginPerPkt / (product?.sellingPrice || 50)) * 100).toFixed(2);

                  return (
                    <tr key={run.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-4 py-3 font-semibold text-slate-900">{run.runNumber}</td>
                      <td className="px-4 py-3 text-slate-500">{run.productionDate}</td>
                      <td className="px-4 py-3 font-bold text-slate-900">
                        {run.actualGoodOutput} / {run.expectedOutput} pkts
                      </td>
                      <td className="px-4 py-3 font-bold">
                        <span className={run.yieldVariancePct < 0 ? 'text-rose-600' : 'text-emerald-600'}>
                          {run.yieldVariancePct > 0 ? `+${run.yieldVariancePct}%` : `${run.yieldVariancePct}%`}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-semibold">
                        {oilIssue ? (
                          <span className={oilIssue.isFlagged ? 'text-rose-600 font-bold' : 'text-slate-700'}>
                            {oilIssue.variancePct > 0 ? `+${oilIssue.variancePct}%` : `${oilIssue.variancePct}%`}
                          </span>
                        ) : (
                          '-'
                        )}
                      </td>
                      <td className="px-4 py-3 text-rose-700">
                        {run.damagedPouches} pouches ({run.cartonsUsed} cartons used)
                      </td>
                      <td className="px-4 py-3 font-bold text-slate-900">
                        ₹{run.totalProductionCost.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="px-4 py-3 font-mono font-bold text-blue-700">
                        ₹{run.costPerPacket.toFixed(4)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-emerald-700">₹{marginPerPkt.toFixed(2)}</div>
                        <div className="text-[10px] text-slate-500">{marginPct}% margin</div>
                      </td>
                      <td className="px-4 py-3">
                        {run.isYieldFlagged ? (
                          <Badge variant="danger">Exceeded &plusmn;3%</Badge>
                        ) : (
                          <Badge variant="success">Normal</Badge>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Record Production Run */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Record Shop Floor Production Run"
        subtitle="Automatic consumption deduction, variance computation & unit costing"
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handlePostRun} className="space-y-4">
          <div className="p-3 bg-blue-50/70 border border-blue-200 rounded-lg text-xs text-blue-900 flex items-center justify-between">
            <div>
              <span className="font-bold">Standard Batch Size: 200 Packets Murukku 200g</span>
              <p className="text-[11px] text-blue-700">
                Formula: 40 kg Flour, 10 L Oil, 1.2 kg Spices, 200 Pouches, 10 Cartons.
              </p>
            </div>
            <Calculator className="w-5 h-5 text-blue-600 shrink-0" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Actual Good Output (pkts) *</label>
              <input
                type="number"
                min="1"
                value={actualOutput}
                onChange={(e) => setActualOutput(Number(e.target.value))}
                className="w-full text-xs p-2 border border-slate-300 rounded-lg font-bold"
                required
              />
              <span className="text-[10px] text-slate-500">Benchmark: 188 pkts (-6% yield)</span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Damaged Pouches *</label>
              <input
                type="number"
                min="0"
                value={damagedPouches}
                onChange={(e) => setDamagedPouches(Number(e.target.value))}
                className="w-full text-xs p-2 border border-slate-300 rounded-lg"
                required
              />
              <span className="text-[10px] text-slate-500">Benchmark: 6 damaged</span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Cartons Used (pcs) *</label>
              <input
                type="number"
                min="1"
                value={cartonsUsed}
                onChange={(e) => setCartonsUsed(Number(e.target.value))}
                className="w-full text-xs p-2 border border-slate-300 rounded-lg"
                required
              />
              <span className="text-[10px] text-slate-500">Benchmark: 9 cartons</span>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
              Actual Material Issues
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Flour Mix (kg) *</label>
                <input
                  type="number"
                  step="0.1"
                  value={flourActual}
                  onChange={(e) => setFlourActual(Number(e.target.value))}
                  className="w-full text-xs p-2 border border-slate-300 rounded-lg"
                  required
                />
                <span className="text-[10px] text-slate-500">Planned: 40.0 kg</span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Cooking Oil (litres) *</label>
                <input
                  type="number"
                  step="0.1"
                  value={oilActual}
                  onChange={(e) => setOilActual(Number(e.target.value))}
                  className="w-full text-xs p-2 border border-slate-300 rounded-lg font-bold text-amber-900"
                  required
                />
                <span className="text-[10px] text-slate-500">Planned: 10.0 L (Benchmark 10.5 L: +5%)</span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Salt & Spice Mix (kg) *</label>
                <input
                  type="number"
                  step="0.1"
                  value={spiceActual}
                  onChange={(e) => setSpiceActual(Number(e.target.value))}
                  className="w-full text-xs p-2 border border-slate-300 rounded-lg"
                  required
                />
                <span className="text-[10px] text-slate-500">Planned: 1.2 kg</span>
              </div>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
              Batch Overheads Allocation (Step 8)
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Direct Labour Cost (₹) *</label>
                <input
                  type="number"
                  value={labourCost}
                  onChange={(e) => setLabourCost(Number(e.target.value))}
                  className="w-full text-xs p-2 border border-slate-300 rounded-lg"
                  required
                />
                <span className="text-[10px] text-slate-500">Benchmark: ₹1,200</span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Gas & Power Overheads (₹) *</label>
                <input
                  type="number"
                  value={powerCost}
                  onChange={(e) => setPowerCost(Number(e.target.value))}
                  className="w-full text-xs p-2 border border-slate-300 rounded-lg"
                  required
                />
                <span className="text-[10px] text-slate-500">Benchmark: ₹600</span>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-xs"
            >
              Post Production Run
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
