import React, { useState, useMemo, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import {
  ShoppingCart,
  Plus,
  CheckCircle,
  AlertCircle,
  Truck,
  MapPin,
  AlertTriangle,
  Receipt,
} from 'lucide-react';
import { calculateGST } from '../lib/calculations';
import { SalesOrder } from '../types';

export const SalesOrdersView: React.FC = () => {
  const {
    currentUser,
    salesOrders,
    customers,
    products,
    createSalesOrder,
    approveSalesOrder,
    rejectSalesOrder,
    generateInvoiceForOrder,
    dispatchOrder,
  } = useApp();

  const isSalesman = currentUser?.role === 'SALESMAN';
  const canVerifyAndDispatch = Boolean(
    currentUser && ['ADMIN', 'OWNER'].includes(currentUser.role)
  );
  const canCreateOrder = Boolean(
    currentUser && ['SALESMAN', 'ADMIN', 'OWNER'].includes(currentUser.role)
  );

  const availableCustomers = useMemo(() => {
    if (isSalesman && currentUser) {
      return customers.filter((c) => c.assignedSalesmanId === currentUser.id);
    }
    return customers;
  }, [customers, isSalesman, currentUser]);

  const visibleOrders = useMemo(() => {
    if (isSalesman && currentUser) {
      return salesOrders.filter((o) => o.salesmanId === currentUser.id);
    }
    return salesOrders;
  }, [salesOrders, isSalesman, currentUser]);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedCustomerId, setSelectedCustomerId] = useState(availableCustomers[0]?.id || '');
  const [selectedProductId, setSelectedProductId] = useState(products[0]?.id || '');
  const [quantity, setQuantity] = useState(150);
  const [orderNotes, setOrderNotes] = useState('');
  const [actionFeedback, setActionFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Dispatch details modal
  const [dispatchModalOrder, setDispatchModalOrder] = useState<SalesOrder | null>(null);
  const [vehicleNo, setVehicleNo] = useState('TN-45-AZ-1088');
  const [driverName, setDriverName] = useState('Ramasamy');

  useEffect(() => {
    if (!availableCustomers.some((c) => c.id === selectedCustomerId)) {
      setSelectedCustomerId(availableCustomers[0]?.id || '');
    }
  }, [availableCustomers, selectedCustomerId]);

  const selectedCustomer = availableCustomers.find((c) => c.id === selectedCustomerId);
  const selectedProduct = products.find((p) => p.id === selectedProductId);

  const isInterstate = selectedCustomer?.state.trim().toLowerCase() !== 'tamil nadu';
  const gstPreview = selectedProduct
    ? calculateGST({
        quantity: quantity || 0,
        unitPrice: selectedProduct.sellingPrice,
        gstRate: selectedProduct.gstRate,
        isInterstate,
      })
    : null;

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    const prodId = selectedProductId || products[0]?.id;
    const custId = selectedCustomerId || availableCustomers[0]?.id;
    if (!custId || !prodId || quantity <= 0) {
      setActionFeedback({ type: 'error', message: 'Please select a valid customer, product and positive quantity.' });
      return;
    }

    const res = await createSalesOrder({
      customerId: custId,
      productId: prodId,
      quantity,
      notes: orderNotes,
    });

    if (res.success) {
      setActionFeedback({ type: 'success', message: res.message });
      setIsModalOpen(false);
      setOrderNotes('');
      setTimeout(() => setActionFeedback(null), 5000);
    } else {
      setActionFeedback({ type: 'error', message: res.message });
    }
  };

  const handleApprove = async (orderId: string) => {
    const res = await approveSalesOrder(orderId);
    setActionFeedback({ type: res.success ? 'success' : 'error', message: res.message });
    if (res.success) setTimeout(() => setActionFeedback(null), 4000);
  };

  const handleReject = async (orderId: string) => {
    const reason = window.prompt('Enter rejection reason (e.g., Credit limit exceeded or invalid terms):');
    if (reason) {
      const res = await rejectSalesOrder(orderId, reason);
      setActionFeedback({ type: res.success ? 'success' : 'error', message: res.message });
      if (res.success) setTimeout(() => setActionFeedback(null), 4000);
    }
  };

  const handleGenerateInvoice = async (orderId: string) => {
    const res = await generateInvoiceForOrder(orderId);
    setActionFeedback({ type: res.success ? 'success' : 'error', message: res.message });
    if (res.success) setTimeout(() => setActionFeedback(null), 5000);
  };

  const handleConfirmDispatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dispatchModalOrder) return;

    const res = await dispatchOrder(dispatchModalOrder.id, {
      vehicleNumber: vehicleNo,
      driverName: driverName,
      transporterName: 'Trichy Direct Fleet',
    });

    if (res.success) {
      setActionFeedback({ type: 'success', message: res.message });
      setDispatchModalOrder(null);
      setTimeout(() => setActionFeedback(null), 6000);
    } else {
      setActionFeedback({ type: 'error', message: res.message });
    }
  };

  const murukku = products[0];

  return (
    <div className="space-y-6">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-lg font-bold text-slate-900 tracking-tight">Sales &amp; Order Intake</h1>
            <Badge variant="outline">
              Available Finished Goods: {murukku ? `${murukku.currentStock} pkts` : '0'}
            </Badge>
            {isSalesman && <Badge variant="info">Territory Filtered</Badge>}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Order placement &rarr; Admin verification &rarr; Tax Invoicing &rarr; Warehouse Dispatch.
          </p>
        </div>

        {canCreateOrder && (
          <button
            onClick={() => setIsModalOpen(true)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>New Sales Order</span>
          </button>
        )}
      </div>

      {actionFeedback && (
        <div
          className={`p-4 rounded-xl border flex items-start gap-3 ${
            actionFeedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          {actionFeedback.type === 'success' ? (
            <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          )}
          <p className="text-xs font-medium">{actionFeedback.message}</p>
        </div>
      )}

      {/* Order List Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-2">
            <ShoppingCart className="w-4 h-4 text-slate-500" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">Orders Register</h3>
          </div>
          <span className="text-xs text-slate-500">{visibleOrders.length} records</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Order #</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Customer &amp; State</th>
                <th className="px-4 py-3">Product &amp; Qty</th>
                <th className="px-4 py-3">Taxable</th>
                <th className="px-4 py-3">GST Split</th>
                <th className="px-4 py-3">Total Amount</th>
                <th className="px-4 py-3">Lifecycle Status</th>
                <th className="px-4 py-3 text-right">{canVerifyAndDispatch ? 'Admin Actions' : 'Order Status'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleOrders.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-12 text-center text-slate-400">
                    <ShoppingCart className="w-8 h-8 stroke-1 mx-auto mb-2 text-slate-300" />
                    <p className="text-sm font-medium">No sales orders found.</p>
                    <p className="text-xs text-slate-400 mt-1">
                      Click &quot;+ New Sales Order&quot; or trigger the Benchmark scenario.
                    </p>
                  </td>
                </tr>
              ) : (
                visibleOrders.map((order) => {
                  const item = order.items[0];
                  const product = products.find((p) => p.id === item?.productId);
                  const isStockShort = product ? product.currentStock < item.quantity : false;

                  return (
                    <tr key={order.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-4 py-3 font-semibold text-slate-900">{order.orderNumber}</td>
                      <td className="px-4 py-3 text-slate-500">{order.orderDate}</td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-900">{order.customerName}</div>
                        <div className="text-[11px] text-slate-500 flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-slate-400" />
                          <span>{order.customerState}</span>
                          {order.isInterstate ? (
                            <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-1 rounded border border-amber-200">
                              IGST (Interstate)
                            </span>
                          ) : (
                            <span className="text-[10px] font-bold text-blue-700 bg-blue-50 px-1 rounded border border-blue-200">
                              CGST+SGST (Intra)
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-900">{item?.productName}</div>
                        <div className="text-[11px] text-slate-500">
                          {item?.quantity} packets @ ₹{item?.unitPrice}
                        </div>
                        {isStockShort && order.status !== 'Dispatched' && order.status !== 'Rejected' && (
                          <div className="text-[10px] text-rose-600 font-bold flex items-center gap-1 mt-0.5">
                            <AlertTriangle className="w-3 h-3 text-rose-500" />
                            <span>
                              Shortage! (Need {item?.quantity}, Have {product?.currentStock})
                            </span>
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-700">
                        ₹{order.taxableAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="px-4 py-3 text-[11px]">
                        {order.isInterstate ? (
                          <span className="text-amber-800 font-medium">IGST (5%): ₹{order.igstAmount}</span>
                        ) : (
                          <div className="text-slate-600">
                            <div>CGST (2.5%): ₹{order.cgstAmount}</div>
                            <div>SGST (2.5%): ₹{order.sgstAmount}</div>
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 font-bold text-slate-900">
                        ₹{order.totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="px-4 py-3">
                        <Badge
                          variant={
                            order.status === 'Dispatched'
                              ? 'success'
                              : order.status === 'Invoiced'
                              ? 'info'
                              : order.status === 'Approved'
                              ? 'warning'
                              : order.status === 'Rejected'
                              ? 'danger'
                              : 'default'
                          }
                        >
                          {order.status}
                        </Badge>
                        {order.invoiceNumber && (
                          <div className="text-[10px] text-blue-600 font-mono mt-0.5">{order.invoiceNumber}</div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {canVerifyAndDispatch ? (
                          <div className="flex items-center justify-end gap-1.5 flex-wrap">
                            {order.status === 'Submitted' && (
                              <>
                                <button
                                  onClick={() => handleApprove(order.id)}
                                  className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[11px] font-semibold"
                                >
                                  Approve
                                </button>
                                <button
                                  onClick={() => handleReject(order.id)}
                                  className="px-2 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded text-[11px] font-semibold border border-rose-200"
                                >
                                  Reject
                                </button>
                              </>
                            )}

                            {order.status === 'Approved' && (
                              <button
                                onClick={() => handleGenerateInvoice(order.id)}
                                className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded text-[11px] font-semibold flex items-center gap-1 shadow-xs"
                                title="Generate GST Tax Invoice and add to Accounts Receivable"
                              >
                                <Receipt className="w-3 h-3" />
                                <span>Raise Invoice</span>
                              </button>
                            )}

                            {order.status === 'Invoiced' && (
                              <button
                                onClick={() => setDispatchModalOrder(order)}
                                className="px-2.5 py-1 bg-sky-600 hover:bg-sky-700 text-white rounded text-[11px] font-semibold flex items-center gap-1 shadow-xs"
                                title="Record physical warehouse dispatch and deduct finished goods inventory"
                              >
                                <Truck className="w-3 h-3" />
                                <span>Dispatch</span>
                              </button>
                            )}

                            {order.status === 'Dispatched' && (
                              <span className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1">
                                <CheckCircle className="w-3.5 h-3.5" />
                                <span>Fulfilled</span>
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-500 font-medium">
                            {order.status === 'Dispatched' ? 'Fulfilled' : `Awaiting Admin (${order.status})`}
                          </span>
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

      {/* Modal: New Sales Order */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Create New Sales Order (Field Sales Intake)"
        subtitle="Automatic pricing, state-based tax split & territory validation"
      >
        <form onSubmit={handleCreateOrder} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Select Customer *</label>
            <select
              value={selectedCustomerId}
              onChange={(e) => setSelectedCustomerId(e.target.value)}
              className="w-full text-xs p-2.5 border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
              required
            >
              {availableCustomers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.state}) - Credit Limit: ₹{c.creditLimit}
                </option>
              ))}
            </select>
            {selectedCustomer && (
              <p className="text-[11px] text-slate-500 mt-1">
                State: <span className="font-semibold">{selectedCustomer.state}</span> | GSTIN: {selectedCustomer.gstin || 'Unregistered'} | Outstanding: ₹{selectedCustomer.outstandingBalance}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Select Product *</label>
            <select
              value={selectedProductId}
              onChange={(e) => setSelectedProductId(e.target.value)}
              className="w-full text-xs p-2.5 border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
              required
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.packSize}) - Rate: ₹{p.sellingPrice} | Available: {p.currentStock} pkts
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Order Quantity (Packets) *</label>
            <input
              type="number"
              min="1"
              value={quantity}
              onChange={(e) => setQuantity(Number(e.target.value))}
              className="w-full text-xs p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none font-semibold text-slate-900"
              required
            />
            {selectedProduct && quantity > selectedProduct.currentStock && (
              <p className="text-[11px] text-amber-700 mt-1 flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>
                  Note: Order exceeds current finished stock by {quantity - selectedProduct.currentStock} packets (dispatch will flag shortage).
                </span>
              </p>
            )}
          </div>

          {gstPreview && (
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs space-y-1">
              <div className="flex justify-between text-slate-600">
                <span>Taxable Amount ({quantity} @ ₹{selectedProduct?.sellingPrice}):</span>
                <span className="font-semibold text-slate-900">₹{gstPreview.taxableAmount.toFixed(2)}</span>
              </div>
              {gstPreview.igstRate > 0 ? (
                <div className="flex justify-between text-amber-700 font-medium">
                  <span>Interstate IGST ({gstPreview.igstRate}%):</span>
                  <span>₹{gstPreview.igstAmount.toFixed(2)}</span>
                </div>
              ) : (
                <>
                  <div className="flex justify-between text-slate-600">
                    <span>CGST ({gstPreview.cgstRate}%):</span>
                    <span className="font-semibold">₹{gstPreview.cgstAmount.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>SGST ({gstPreview.sgstRate}%):</span>
                    <span className="font-semibold">₹{gstPreview.sgstAmount.toFixed(2)}</span>
                  </div>
                </>
              )}
              <div className="pt-2 border-t border-slate-200 flex justify-between font-bold text-slate-900 text-sm">
                <span>Total Amount:</span>
                <span className="text-blue-700">₹{gstPreview.grandTotal.toFixed(2)}</span>
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Order Notes</label>
            <textarea
              rows={2}
              value={orderNotes}
              onChange={(e) => setOrderNotes(e.target.value)}
              placeholder="e.g. Festival route priority"
              className="w-full text-xs p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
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
              Submit Order
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Warehouse Dispatch */}
      {dispatchModalOrder && (
        <Modal
          isOpen={Boolean(dispatchModalOrder)}
          onClose={() => setDispatchModalOrder(null)}
          title={`Record Physical Dispatch: ${dispatchModalOrder.orderNumber}`}
          subtitle="Deducts finished goods inventory and generates stock movement record"
        >
          <form onSubmit={handleConfirmDispatch} className="space-y-4">
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg text-xs text-blue-900 space-y-1">
              <div>
                Buyer: <span className="font-bold">{dispatchModalOrder.customerName}</span> ({dispatchModalOrder.customerState})
              </div>
              <div>
                Quantity to Dispatch:{' '}
                <span className="font-bold">{dispatchModalOrder.items[0]?.quantity} packets</span>
              </div>
              <div>
                Available Stock:{' '}
                <span className="font-bold text-blue-700">{products[0]?.currentStock} packets</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Vehicle Number</label>
                <input
                  type="text"
                  value={vehicleNo}
                  onChange={(e) => setVehicleNo(e.target.value)}
                  className="w-full text-xs p-2 border border-slate-300 rounded-lg font-mono"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Driver Name</label>
                <input
                  type="text"
                  value={driverName}
                  onChange={(e) => setDriverName(e.target.value)}
                  className="w-full text-xs p-2 border border-slate-300 rounded-lg"
                  required
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setDispatchModalOrder(null)}
                className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-lg text-xs font-semibold shadow-xs"
              >
                Confirm Dispatch
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};
