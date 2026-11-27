import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Invoice } from '../types';

export function generateGSTInvoicePDF(invoice: Invoice) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  // Colors
  const primaryColor = [37, 99, 235]; // Blue 600
  const darkColor = [30, 41, 59]; // Slate 800

  // Header Banner
  doc.setFillColor(37, 99, 235);
  doc.rect(0, 0, 210, 8, 'F');

  // Title
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 41, 59);
  doc.text('TAX INVOICE', 14, 20);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  doc.text('(Issued under Section 31 of CGST / SGST Act 2017)', 14, 25);

  // Seller Details (FactoryFlow)
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 41, 59);
  doc.text('FACTORYFLOW FOODS PRIVATE LIMITED', 14, 34);

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text('Plot No. 14, SIDCO Industrial Estate, Thuvakudi', 14, 39);
  doc.text('Tiruchirappalli, Tamil Nadu – 620 015', 14, 43);
  doc.text('GSTIN: 33AAACF1234F1Z8 | State Code: 33 (Tamil Nadu)', 14, 47);
  doc.text('Email: billing@factoryflow.in | Phone: +91 431 2501000', 14, 51);

  // Invoice Meta Box (Right Side)
  doc.setDrawColor(226, 232, 240);
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(125, 16, 71, 38, 2, 2, 'FD');

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 41, 59);
  doc.text('Invoice No:', 129, 22);
  doc.setTextColor(37, 99, 235);
  doc.text(invoice.invoiceNumber, 155, 22);

  doc.setTextColor(30, 41, 59);
  doc.text('Date:', 129, 28);
  doc.setFont('helvetica', 'normal');
  doc.text(invoice.invoiceDate, 155, 28);

  doc.setFont('helvetica', 'bold');
  doc.text('Financial Year:', 129, 34);
  doc.setFont('helvetica', 'normal');
  doc.text(invoice.financialYear, 155, 34);

  doc.setFont('helvetica', 'bold');
  doc.text('Place of Supply:', 129, 40);
  doc.setFont('helvetica', 'normal');
  doc.text(`${invoice.placeOfSupply} (${invoice.isInterstate ? 'Inter-state' : 'Intra-state'})`, 155, 40);

  doc.setFont('helvetica', 'bold');
  doc.text('Reverse Charge:', 129, 46);
  doc.setFont('helvetica', 'normal');
  doc.text('No', 155, 46);

  // Divider
  doc.setDrawColor(203, 213, 225);
  doc.line(14, 56, 196, 56);

  // Bill To Details
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 41, 59);
  doc.text('BILLED TO (BUYER DETAILS):', 14, 62);

  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text(invoice.customerName, 14, 67);

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text(invoice.customerAddress || 'Customer Address on Record', 14, 71);
  doc.text(`State: ${invoice.customerState} | GSTIN: ${invoice.customerGstin || 'URP / Consumer'}`, 14, 75);

  // Line Items Table
  const tableRows = invoice.items.map((item, idx) => {
    if (invoice.isInterstate) {
      return [
        idx + 1,
        item.productName,
        item.hsnCode,
        item.quantity,
        `Rs.${item.unitPrice.toFixed(2)}`,
        `Rs.${item.taxableAmount.toFixed(2)}`,
        `${item.igstRate}%`,
        `Rs.${item.igstAmount.toFixed(2)}`,
        `Rs.${item.totalAmount.toFixed(2)}`,
      ];
    } else {
      return [
        idx + 1,
        item.productName,
        item.hsnCode,
        item.quantity,
        `Rs.${item.unitPrice.toFixed(2)}`,
        `Rs.${item.taxableAmount.toFixed(2)}`,
        `${item.cgstRate}% / Rs.${item.cgstAmount.toFixed(2)}`,
        `${item.sgstRate}% / Rs.${item.sgstAmount.toFixed(2)}`,
        `Rs.${item.totalAmount.toFixed(2)}`,
      ];
    }
  });

  const tableHeaders = invoice.isInterstate
    ? [['#', 'Description of Goods', 'HSN', 'Qty', 'Rate', 'Taxable Val', 'IGST %', 'IGST Amt', 'Total (Rs.)']]
    : [['#', 'Description of Goods', 'HSN', 'Qty', 'Rate', 'Taxable Val', 'CGST (2.5%)', 'SGST (2.5%)', 'Total (Rs.)']];

  autoTable(doc, {
    startY: 81,
    head: tableHeaders,
    body: tableRows,
    theme: 'grid',
    headStyles: {
      fillColor: [30, 41, 59],
      textColor: [255, 255, 255],
      fontSize: 8,
      fontStyle: 'bold',
      halign: 'center',
    },
    bodyStyles: {
      fontSize: 8,
      textColor: [15, 23, 42],
    },
    columnStyles: {
      0: { cellWidth: 8, halign: 'center' },
      1: { cellWidth: 48 },
      2: { cellWidth: 16, halign: 'center' },
      3: { cellWidth: 14, halign: 'center' },
      4: { cellWidth: 18, halign: 'right' },
      5: { cellWidth: 22, halign: 'right' },
      6: { cellWidth: 24, halign: 'right' },
      7: { cellWidth: 24, halign: 'right' },
      8: { cellWidth: 22, halign: 'right', fontStyle: 'bold' },
    },
  });

  const finalY = (doc as any).lastAutoTable.finalY + 6;

  // Summary Box (Right)
  doc.setDrawColor(226, 232, 240);
  doc.setFillColor(248, 250, 252);
  doc.rect(120, finalY, 76, 36, 'FD');

  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text('Taxable Amount:', 124, finalY + 6);
  doc.text(`Rs.${invoice.taxableAmount.toFixed(2)}`, 192, finalY + 6, { align: 'right' });

  if (invoice.isInterstate) {
    doc.text(`IGST (5.0%):`, 124, finalY + 12);
    doc.text(`Rs.${invoice.igstAmount.toFixed(2)}`, 192, finalY + 12, { align: 'right' });
  } else {
    doc.text(`CGST (2.5%):`, 124, finalY + 12);
    doc.text(`Rs.${invoice.cgstAmount.toFixed(2)}`, 192, finalY + 12, { align: 'right' });

    doc.text(`SGST (2.5%):`, 124, finalY + 18);
    doc.text(`Rs.${invoice.sgstAmount.toFixed(2)}`, 192, finalY + 18, { align: 'right' });
  }

  doc.setDrawColor(203, 213, 225);
  doc.line(124, finalY + 23, 192, finalY + 23);

  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 41, 59);
  doc.text('Grand Total:', 124, finalY + 29);
  doc.setTextColor(37, 99, 235);
  doc.text(`Rs.${invoice.grandTotal.toFixed(2)}`, 192, finalY + 29, { align: 'right' });

  // Bank Details (Left)
  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 41, 59);
  doc.text('BANK REMITTANCE DETAILS:', 14, finalY + 6);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text('Bank: State Bank of India | Branch: NIT Tiruchirappalli', 14, finalY + 11);
  doc.text('A/C Name: FactoryFlow Foods Pvt Ltd | A/C No: 39918274619', 14, finalY + 16);
  doc.text('IFSC Code: SBIN0001617', 14, finalY + 21);

  // Signatures
  const signY = finalY + 46;
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text('Declaration: Goods once sold will not be taken back.', 14, signY);
  doc.text('Certified that the particulars given above are true and correct.', 14, signY + 4);

  doc.text('For FactoryFlow Foods Private Limited', 140, signY);
  doc.text('Authorised Signatory', 140, signY + 16);

  // Save/Download
  doc.save(`Invoice_${invoice.invoiceNumber}.pdf`);
}
