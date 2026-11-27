import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import {
  Receipt,
  Download,
  CreditCard,
  CheckCircle,
  Share2,
  AlertTriangle,
  RotateCcw,
  AlertCircle,
} from 'lucide-react';
import { Invoice } from '../types';

export const InvoicesView: React.FC = () => {
  const {
    currentUser,
    invoices,
    customers,
    salesOrders,
    dispatchRecords,
    recordPayment,
    creditNotes,
    cancelInvoiceWithCreditNote,
  } = useApp();

  const canMutate = Boolean(currentUser && ['ADMIN', 'OWNER'].includes(currentUser.role));

  const [activeTab, setActiveTab] = useState<'INVOICES' | 'CREDIT_NOTES' | 'RECEIVABLES'>('INVOICES');
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [selectedInvoiceId, setSelectedInvoiceId] = useState(invoices[0]?.id || '');
  const [paymentAmount, setPaymentAmount] = useState(4000);
  const [paymentMode, setPaymentMode] = useState<'NEFT' | 'UPI' | 'Cheque' | 'Cash' | 'RTGS'>('NEFT');
  const [refNumber, setRefNumber] = useState('NEFT/NITT/2026/00918');
  const [notes, setNotes] = useState('Part-payment against festival order dispatch');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Credit Note Modal State
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [invoiceToCancel, setInvoiceToCancel] = useState<Invoice | null>(null);
  const [cancelReason, setCancelReason] = useState('Customer returned goods due to transport delay');
  const [restoreStock, setRestoreStock] = useState(true);
  const [canRestoreForSelected, setCanRestoreForSelected] = useState(true);

  const selectedInvoice = invoices.find((i) => i.id === selectedInvoiceId);

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInvoice) return;

    const res = await recordPayment({
      customerId: selectedInvoice.customerId,
      invoiceId: selectedInvoice.id,
      amount: paymentAmount,
      paymentMode,
      referenceNumber: refNumber,
      notes,
    });

    if (res.success) {
      setFeedback({ type: 'success', message: res.message });
      setIsPaymentModalOpen(false);
      setTimeout(() => setFeedback(null), 6000);
    } else {
      setFeedback({ type: 'error', message: res.message });
    }
  };

  const handleOpenCancelModal = (invoice: Invoice) => {
    const linkedOrder = invoice.orderId ? salesOrders.find((o) => o.id === invoice.orderId) : undefined;
    const isDispatched = linkedOrder
      ? linkedOrder.status === 'Dispatched'
      : dispatchRecords.some((d) => d.invoiceId === invoice.id);

    setInvoiceToCancel(invoice);
    setCancelReason('Customer returned goods due to transport damage / cancellation');
    setCanRestoreForSelected(isDispatched);
    setRestoreStock(isDispatched);
    setIsCancelModalOpen(true);
  };

  const handleConfirmCancelInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!invoiceToCancel) return;

    const res = await cancelInvoiceWithCreditNote(invoiceToCancel.id, cancelReason, restoreStock);
    if (res.success) {
      setFeedback({ type: 'success', message: res.message });
      setIsCancelModalOpen(false);
      setInvoiceToCancel(null);
      setTimeout(() => setFeedback(null), 6000);
    } else {
      setFeedback({ type: 'error', message: res.message });
    }
  };

  const handleDownloadPDF = async (invoice: Invoice) => {
    const { generateGSTInvoicePDF } = await import('../lib/pdfGenerator');
    generateGSTInvoicePDF(invoice);
  };

  const handleShareWhatsApp = (invoice: Invoice) => {
    const text =
      `*FactoryFlow GST Tax Invoice*\n` +
      `Invoice No: ${invoice.invoiceNumber}\n` +
      `Date: ${invoice.invoiceDate}\n` +
      `Customer: ${invoice.customerName}\n` +
      `Taxable Value: ₹${invoice.taxableAmount.toFixed(2)}\n` +
      `GST: ₹${(invoice.cgstAmount + invoice.sgstAmount + invoice.igstAmount).toFixed(2)}\n` +
      `Total Invoice Amount: ₹${invoice.grandTotal.toFixed(2)}\n` +
      `Paid Amount: ₹${invoice.paidAmount.toFixed(2)}\n` +
      `Outstanding Balance: ₹${invoice.balanceAmount.toFixed(2)}\n\n` +
      `Thank you for your business!`;

    const url = `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
  };

  return (
    <div className="space-y-6">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-lg font-bold text-slate-900 tracking-tight">GST Invoices &amp; Accounts Receivable</h1>
            <Badge variant="success">CGST+SGST (Intra) / IGST (Interstate)</Badge>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Sequential invoice generation, PDF tax bills, payment allocation &amp; customer outstanding tracking.
          </p>
        </div>

        {canMutate && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                const payable = invoices.find((i) => i.status !== 'Cancelled' && i.balanceAmount > 0) || invoices[0];
                if (payable) {
                  setSelectedInvoiceId(payable.id);
                  setIsPaymentModalOpen(true);
                }
              }}
              disabled={invoices.length === 0}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors"
            >
              <CreditCard className="w-4 h-4" />
              <span>Record Customer Payment</span>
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
            <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="flex border-b border-slate-200 gap-2 overflow-x-auto">
        <button
          onClick={() => setActiveTab('INVOICES')}
          className={`pb-2.5 px-3 text-xs font-semibold border-b-2 whitespace-nowrap transition-colors ${
            activeTab === 'INVOICES'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          Posted Invoices ({invoices.length})
        </button>
        <button
          onClick={() => setActiveTab('CREDIT_NOTES')}
          className={`pb-2.5 px-3 text-xs font-semibold border-b-2 whitespace-nowrap transition-colors ${
            activeTab === 'CREDIT_NOTES'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          Credit Notes ({creditNotes.length})
        </button>
        <button
          onClick={() => setActiveTab('RECEIVABLES')}
          className={`pb-2.5 px-3 text-xs font-semibold border-b-2 whitespace-nowrap transition-colors ${
            activeTab === 'RECEIVABLES'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          Customer Outstanding ({customers.length})
        </button>
      </div>

      {/* TAB 1: INVOICES LIST */}
      {activeTab === 'INVOICES' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
            <div className="flex items-center gap-2">
              <Receipt className="w-4 h-4 text-slate-600" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">Tax Invoices</h3>
            </div>
            <span className="text-xs text-slate-500">{invoices.length} posted invoices</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-3 py-2.5">Invoice #</th>
                  <th className="px-3 py-2.5">Date</th>
                  <th className="px-3 py-2.5">Customer &amp; State</th>
                  <th className="px-3 py-2.5">Batch &amp; Expiry</th>
                  <th className="px-3 py-2.5">Taxable (₹)</th>
                  <th className="px-3 py-2.5">GST Applied</th>
                  <th className="px-3 py-2.5">Total (₹)</th>
                  <th className="px-3 py-2.5">Paid (₹)</th>
                  <th className="px-3 py-2.5">Balance (₹)</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {invoices.length === 0 ? (
                  <tr>
                    <td colSpan={11} className="px-4 py-12 text-center text-slate-400">
                      <Receipt className="w-8 h-8 stroke-1 mx-auto mb-2 text-slate-300" />
                      <p className="text-sm font-medium">No posted invoices yet.</p>
                      <p className="text-xs text-slate-400 mt-1">
                        Approve and dispatch an order to automatically generate an invoice.
                      </p>
                    </td>
                  </tr>
                ) : (
                  invoices.map((inv) => {
                    const item = inv.items[0];
                    return (
                      <tr key={inv.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="px-3 py-2.5 font-mono font-bold text-slate-900 whitespace-nowrap">{inv.invoiceNumber}</td>
                        <td className="px-3 py-2.5 text-slate-500 whitespace-nowrap">{inv.invoiceDate}</td>
                        <td className="px-3 py-2.5">
                          <div className="font-semibold text-slate-900">{inv.customerName}</div>
                          <div className="text-[11px] text-slate-500">
                            {inv.customerState} | {inv.isInterstate ? 'IGST 5%' : 'CGST 2.5% + SGST 2.5%'}
                          </div>
                        </td>
                        <td className="px-3 py-2.5 whitespace-nowrap">
                          {item ? (
                            <div className="space-y-0.5">
                              <span className="font-mono text-[10px] bg-slate-100 px-1.5 py-0.5 rounded text-slate-700 block">
                                {item.batchNumber || 'OPENING-STOCK'}
                              </span>
                              <span className="text-[10px] text-slate-400 block">
                                {item.expiryDate ? `Exp: ${item.expiryDate}` : 'Standard Shelf Life'}
                              </span>
                            </div>
                          ) : (
                            <span className="text-slate-400 text-[11px]">-</span>
                          )}
                        </td>
                        <td className="px-3 py-2.5 font-medium whitespace-nowrap">
                          ₹{inv.taxableAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </td>
                        <td className="px-3 py-2.5 text-[11px] whitespace-nowrap">
                          {inv.isInterstate ? (
                            <span className="text-amber-800 font-medium">IGST: ₹{inv.igstAmount.toFixed(2)}</span>
                          ) : (
                            <span className="text-slate-600">
                              CGST: ₹{inv.cgstAmount.toFixed(2)} | SGST: ₹{inv.sgstAmount.toFixed(2)}
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-2.5 font-bold text-slate-900 whitespace-nowrap">
                          ₹{inv.grandTotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </td>
                        <td className="px-3 py-2.5 font-semibold text-emerald-600 whitespace-nowrap">
                          ₹{inv.paidAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </td>
                        <td className="px-3 py-2.5 font-bold font-mono text-rose-600 whitespace-nowrap">
                          ₹{inv.balanceAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </td>
                        <td className="px-3 py-2.5 whitespace-nowrap">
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
                        <td className="px-3 py-2.5 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => handleDownloadPDF(inv)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-[11px] font-semibold border border-slate-300 transition-colors"
                              title="Download GST-Compliant Tax Invoice PDF"
                            >
                              <Download className="w-3.5 h-3.5 text-slate-500" />
                              <span>PDF</span>
                            </button>

                            <button
                              onClick={() => handleShareWhatsApp(inv)}
                              className="inline-flex items-center gap-1 px-2 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded text-[11px] font-semibold border border-emerald-300 transition-colors"
                              title="Share invoice summary on WhatsApp"
                            >
                              <Share2 className="w-3.5 h-3.5 text-emerald-600" />
                              <span>WA</span>
                            </button>

                            {canMutate && inv.status !== 'Cancelled' && (
                              <button
                                onClick={() => handleOpenCancelModal(inv)}
                                className="inline-flex items-center gap-1 px-2 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded text-[11px] font-semibold border border-rose-200 transition-colors"
                                title="Cancel invoice with an official Credit Note (Section 7)"
                              >
                                <RotateCcw className="w-3 h-3 text-rose-500" />
                                <span>Cancel (CN)</span>
                              </button>
                            )}
                          </div>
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

      {/* TAB 2: CREDIT NOTES LIST */}
      {activeTab === 'CREDIT_NOTES' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">Issued Credit Notes</h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Section 34 CGST Act compliance: Invoices cannot be erased; credit notes reverse liability &amp; restock inventory.
              </p>
            </div>
            <Badge variant="info">{creditNotes.length} Credit Notes</Badge>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Credit Note #</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Original Invoice #</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Reason for Issue</th>
                  <th className="px-4 py-3">Taxable Credited</th>
                  <th className="px-4 py-3">GST Credited</th>
                  <th className="px-4 py-3">Total Credited (₹)</th>
                  <th className="px-4 py-3">Stock Restored?</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {creditNotes.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-4 py-10 text-center text-slate-400">
                      No credit notes issued. Posted invoices remain active.
                    </td>
                  </tr>
                ) : (
                  creditNotes.map((cn) => (
                    <tr key={cn.id} className="hover:bg-slate-50/80">
                      <td className="px-4 py-3 font-mono font-bold text-rose-700">{cn.creditNoteNumber}</td>
                      <td className="px-4 py-3 text-slate-500">{cn.creditNoteDate}</td>
                      <td className="px-4 py-3 font-mono font-semibold text-slate-800">{cn.invoiceNumber}</td>
                      <td className="px-4 py-3 font-medium text-slate-900">{cn.customerName}</td>
                      <td className="px-4 py-3 text-slate-600 max-w-xs truncate">{cn.reason}</td>
                      <td className="px-4 py-3">₹{cn.taxableAmount.toFixed(2)}</td>
                      <td className="px-4 py-3 text-slate-500">
                        ₹{(cn.cgstAmount + cn.sgstAmount + cn.igstAmount).toFixed(2)}
                      </td>
                      <td className="px-4 py-3 font-bold text-rose-700">₹{cn.grandTotal.toFixed(2)}</td>
                      <td className="px-4 py-3">
                        <Badge variant={cn.stockRestored ? 'success' : 'outline'}>
                          {cn.stockRestored ? 'Restocked to FG' : 'No Restock'}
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

      {/* TAB 3: CUSTOMER RECEIVABLES */}
      {activeTab === 'RECEIVABLES' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">Customer Outstanding Balances</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Code</th>
                  <th className="px-4 py-3">Customer Name</th>
                  <th className="px-4 py-3">State</th>
                  <th className="px-4 py-3">GSTIN</th>
                  <th className="px-4 py-3">Credit Limit (₹)</th>
                  <th className="px-4 py-3">Current Outstanding (₹)</th>
                  <th className="px-4 py-3">Aging Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {customers.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3 font-mono font-semibold">{c.code}</td>
                    <td className="px-4 py-3 font-medium text-slate-900">{c.name}</td>
                    <td className="px-4 py-3">{c.state}</td>
                    <td className="px-4 py-3 font-mono text-slate-600">{c.gstin || 'Unregistered'}</td>
                    <td className="px-4 py-3 text-slate-600">₹{c.creditLimit.toLocaleString('en-IN')}</td>
                    <td className="px-4 py-3 font-bold font-mono text-rose-600 text-sm">
                      ₹{c.outstandingBalance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={c.outstandingBalance > 0 ? 'warning' : 'success'}>
                        {c.outstandingBalance > 0 ? 'Due (0-30 Days)' : 'Cleared'}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal: Record Customer Payment */}
      <Modal
        isOpen={isPaymentModalOpen}
        onClose={() => setIsPaymentModalOpen(false)}
        title="Record Customer Payment Receipt (Step 7)"
        subtitle="Apply collections to invoice and update accounts receivable"
      >
        <form onSubmit={handleRecordPayment} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Select Invoice *</label>
            <select
              value={selectedInvoiceId}
              onChange={(e) => setSelectedInvoiceId(e.target.value)}
              className="w-full text-xs p-2.5 border border-slate-300 rounded-lg bg-white"
              required
            >
              {invoices.map((inv) => (
                <option key={inv.id} value={inv.id}>
                  {inv.invoiceNumber} - {inv.customerName} | Total: ₹{inv.grandTotal} | Bal: ₹{inv.balanceAmount}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Payment Amount (₹) *</label>
              <input
                type="number"
                step="0.01"
                min="1"
                value={paymentAmount}
                onChange={(e) => setPaymentAmount(Number(e.target.value))}
                className="w-full text-xs p-2.5 border border-slate-300 rounded-lg"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Payment Mode *</label>
              <select
                value={paymentMode}
                onChange={(e) => setPaymentMode(e.target.value as 'NEFT' | 'UPI' | 'Cheque' | 'Cash' | 'RTGS')}
                className="w-full text-xs p-2.5 border border-slate-300 rounded-lg bg-white"
              >
                <option value="NEFT">NEFT / Bank Transfer</option>
                <option value="UPI">UPI / GPay / PhonePe</option>
                <option value="Cheque">Cheque</option>
                <option value="Cash">Cash</option>
                <option value="RTGS">RTGS</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Reference / UTR / Cheque No *</label>
            <input
              type="text"
              value={refNumber}
              onChange={(e) => setRefNumber(e.target.value)}
              className="w-full text-xs p-2.5 border border-slate-300 rounded-lg font-mono"
              placeholder="e.g. UTR1283940192"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Narration / Notes</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full text-xs p-2.5 border border-slate-300 rounded-lg"
              placeholder="Payment remarks"
            />
          </div>

          {selectedInvoice && (
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs space-y-1">
              <div className="flex justify-between text-slate-600">
                <span>Invoice Total:</span>
                <span className="font-semibold">₹{selectedInvoice.grandTotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Current Balance Due:</span>
                <span className="font-bold text-rose-600">₹{selectedInvoice.balanceAmount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-emerald-700 font-semibold pt-1 border-t border-slate-200">
                <span>New Balance After ₹{paymentAmount}:</span>
                <span>₹{Math.max(0, selectedInvoice.balanceAmount - paymentAmount).toFixed(2)}</span>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setIsPaymentModalOpen(false)}
              className="px-4 py-2 border border-slate-300 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shadow-xs"
            >
              Confirm Receipt
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Cancel Invoice via Credit Note (Section 7 Compliance) */}
      <Modal
        isOpen={isCancelModalOpen}
        onClose={() => setIsCancelModalOpen(false)}
        title="Cancel Invoice via Credit Note"
        subtitle="Section 7 Compliance: Posted invoices cannot be deleted, only reversed with a Credit Note"
      >
        <form onSubmit={handleConfirmCancelInvoice} className="space-y-4">
          {invoiceToCancel && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs space-y-1 text-rose-900">
              <div className="font-bold flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>Cancelling Invoice: {invoiceToCancel.invoiceNumber}</span>
              </div>
              <div className="text-[11px] text-rose-700">
                Customer: {invoiceToCancel.customerName} | Total Amount: ₹{invoiceToCancel.grandTotal.toFixed(2)}
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Reason for Cancellation / Return *</label>
            <textarea
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              rows={3}
              className="w-full text-xs p-2.5 border border-slate-300 rounded-lg"
              placeholder="e.g. Goods returned by customer due to transit delay or order cancellation"
              required
            />
          </div>

          <div className="flex items-center gap-2 p-3 bg-slate-50 border border-slate-200 rounded-lg">
            <input
              type="checkbox"
              id="restoreStockCheck"
              checked={restoreStock}
              disabled={!canRestoreForSelected}
              onChange={(e) => setRestoreStock(e.target.checked)}
              className="w-4 h-4 text-blue-600 rounded border-slate-300 disabled:opacity-50"
            />
            <label htmlFor="restoreStockCheck" className="text-xs text-slate-700">
              <span className="font-semibold block">Restore finished goods to inventory</span>
              <span className="text-[11px] text-slate-500 block">
                {canRestoreForSelected
                  ? 'Automatically writes an inward Credit Note Reversal entry in the stock ledger'
                  : 'Order was not physically dispatched yet — no finished goods to restore'}
              </span>
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setIsCancelModalOpen(false)}
              className="px-4 py-2 border border-slate-300 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Keep Active
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-semibold shadow-xs"
            >
              Issue Credit Note &amp; Cancel
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
