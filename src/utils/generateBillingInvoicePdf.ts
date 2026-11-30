import { jsPDF } from 'jspdf';
import { BillingInvoice, ParentVendor } from '../types';

/**
 * Converts a number into Indian Rupee words (e.g. 26550 -> "Twenty-Six Thousand Five Hundred and Fifty Rupees Only")
 */
export function numberToIndianWords(num: number): string {
  if (!num || isNaN(num)) return 'Zero Rupees Only';

  const a = [
    '',
    'One',
    'Two',
    'Three',
    'Four',
    'Five',
    'Six',
    'Seven',
    'Eight',
    'Nine',
    'Ten',
    'Eleven',
    'Twelve',
    'Thirteen',
    'Fourteen',
    'Fifteen',
    'Sixteen',
    'Seventeen',
    'Eighteen',
    'Nineteen',
  ];
  const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  function inWords(n: number): string {
    let str = '';
    if (n > 99) {
      str += a[Math.floor(n / 100)] + ' Hundred ';
      n %= 100;
    }
    if (n > 19) {
      str += b[Math.floor(n / 10)] + ' ' + a[n % 10];
    } else if (n > 0) {
      str += a[n];
    }
    return str.trim();
  }

  const rounded = Math.round(num);
  const crore = Math.floor(rounded / 10000000);
  const lakh = Math.floor((rounded % 10000000) / 100000);
  const thousand = Math.floor((rounded % 100000) / 1000);
  const remainder = rounded % 1000;

  let res = '';
  if (crore > 0) res += inWords(crore) + ' Crore ';
  if (lakh > 0) res += inWords(lakh) + ' Lakh ';
  if (thousand > 0) res += inWords(thousand) + ' Thousand ';
  if (remainder > 0) res += inWords(remainder) + ' ';

  return (res.trim() || 'Zero') + ' Rupees Only';
}

/**
 * Generates an audit-ready, printable vector PDF Tax Invoice & Billing Report using jsPDF
 */
export function createBillingInvoicePdf(
  invoice: BillingInvoice,
  agency?: ParentVendor
): jsPDF {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 36;
  const contentWidth = pageWidth - margin * 2;
  let currentY = margin;

  function checkPageBreak(requiredHeight: number) {
    if (currentY + requiredHeight > pageHeight - 45) {
      doc.addPage();
      currentY = margin + 20;
      renderRunningHeader();
    }
  }

  function renderRunningHeader() {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text('MYBANK ENTERPRISE | TAX INVOICE & VALUATION BILLING REPORT', margin, 24);
    doc.text(`INVOICE: ${invoice.invoiceNumber || invoice.invoiceId}`, pageWidth - margin, 24, {
      align: 'right',
    });
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.5);
    doc.line(margin, 28, pageWidth - margin, 28);
  }

  function renderFooter(pageNum: number, totalPages: number) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.5);
    doc.line(margin, pageHeight - 32, pageWidth - margin, pageHeight - 32);
    doc.text(
      'System-Generated Valuation Tax Invoice • Validated under Digital Banking & IBBI Compliance',
      margin,
      pageHeight - 20
    );
    doc.text(`Page ${pageNum} of ${totalPages}`, pageWidth - margin, pageHeight - 20, {
      align: 'right',
    });
  }

  // 1. TOP HEADER BANNER
  doc.setFillColor(88, 28, 135); // Deep purple
  doc.rect(margin, currentY, contentWidth, 54, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(255, 255, 255);
  doc.text('TAX INVOICE & VALUATION BILLING REPORT', margin + 14, currentY + 22);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(233, 213, 255);
  doc.text(
    'MORTGAGE COLLATERAL TECHNICAL & VALUATION ASSESSMENT SERVICES',
    margin + 14,
    currentY + 36
  );

  // Assigned Branch City Badge
  const cityLabel = (invoice.branchCity || invoice.assignedBranchCity || 'RAIPUR').toUpperCase();
  doc.setFillColor(245, 158, 11); // Amber
  doc.roundedRect(pageWidth - margin - 150, currentY + 12, 136, 28, 4, 4, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(120, 53, 15);
  doc.text('ASSIGNED BRANCH CITY', pageWidth - margin - 82, currentY + 23, { align: 'center' });
  doc.setFontSize(10);
  doc.setTextColor(69, 26, 3);
  doc.text(cityLabel, pageWidth - margin - 82, currentY + 35, { align: 'center' });

  currentY += 64;

  // 2. INVOICE META BAR
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.75);
  doc.roundedRect(margin, currentY, contentWidth, 42, 4, 4, 'FD');

  const metaCols = [
    { label: 'INVOICE NO.', value: invoice.invoiceNumber || invoice.invoiceId },
    { label: 'INVOICE DATE', value: invoice.submittedDate || invoice.generatedDate?.split(',')[0] || new Date().toISOString().split('T')[0] },
    { label: 'BILLING CYCLE', value: invoice.billingCycle || 'August 2026' },
    { label: 'SAC / HSN CODE', value: '998334 (Valuation)' },
    { label: 'STATUS', value: (invoice.status || 'SUBMITTED_BY_VENDOR').replace(/_/g, ' ') },
  ];

  const colWidth = contentWidth / metaCols.length;
  metaCols.forEach((col, idx) => {
    const x = margin + idx * colWidth + 8;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);
    doc.text(col.label, x, currentY + 14);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    doc.text(col.value, x, currentY + 28);
  });

  currentY += 50;

  // 3. SUPPLIER & RECIPIENT TWO-COLUMN GRID
  const boxWidth = (contentWidth - 14) / 2;
  const boxHeight = 110;

  // Left Box: Valuation Agency (Supplier)
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(margin, currentY, boxWidth, boxHeight, 4, 4, 'FD');

  doc.setFillColor(243, 232, 255);
  doc.rect(margin, currentY, boxWidth, 20, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(107, 33, 168);
  doc.text('EMPANELLED VALUATION AGENCY (SUPPLIER)', margin + 10, currentY + 14);

  let agencyY = currentY + 34;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text(invoice.agencyName || agency?.agencyName || 'CBRE South Asia Pvt Ltd', margin + 10, agencyY);

  agencyY += 14;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text(`Agency Code: ${invoice.parentVendorId || 'PV-101'}`, margin + 10, agencyY);
  doc.text(`IBBI Reg: ${agency?.ibbiFirmRegistration || 'IBBI/RV-E/02/2020/118'}`, margin + 115, agencyY);

  agencyY += 13;
  doc.text(`GSTIN: ${invoice.accountDetails?.gstin || '22AAACC1234F1Z5'}`, margin + 10, agencyY);
  doc.text(`PAN: ${invoice.accountDetails?.panNumber || 'AAACC1234F'}`, margin + 115, agencyY);

  agencyY += 13;
  doc.text(`Valuer: ${invoice.valuerName || agency?.contactPerson || 'Rupesh Raipur'}`, margin + 10, agencyY);
  doc.text(`Email: ${agency?.primaryEmail || 'valuer@cbre.com'}`, margin + 115, agencyY);

  agencyY += 13;
  doc.text(`Reg. Address: Sector 3, Pandri Financial Zone, Raipur - 492001`, margin + 10, agencyY);

  // Right Box: Bank Branch (Recipient)
  const rightX = margin + boxWidth + 14;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(rightX, currentY, boxWidth, boxHeight, 4, 4, 'FD');

  doc.setFillColor(238, 242, 255);
  doc.rect(rightX, currentY, boxWidth, 20, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(30, 64, 175);
  doc.text('BILLED TO / BANK BRANCH (RECIPIENT)', rightX + 10, currentY + 14);

  let bankY = currentY + 34;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text('MyBank Financial Services Limited', rightX + 10, bankY);

  bankY += 14;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text(`Branch: ${invoice.branchName || 'Raipur - Main Branch'}`, rightX + 10, bankY);

  bankY += 13;
  doc.text(`Branch Code: ${invoice.branchCode || 'RAI-MN'}`, rightX + 10, bankY);
  doc.text(`Assigned City: ${cityLabel}`, rightX + 115, bankY);

  bankY += 13;
  doc.text(`Bank GSTIN: 22AABCM9988C1Z4`, rightX + 10, bankY);
  doc.text(`PAN: AABCM9988C`, rightX + 115, bankY);

  bankY += 13;
  doc.text(`Jurisdiction: ${cityLabel} Mortgage & Collateral Operations`, rightX + 10, bankY);

  currentY += boxHeight + 16;

  // 4. LINE ITEMS TABLE (MANDATES)
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text(`Mandate Valuation Details (Assigned Branch City: ${cityLabel})`, margin, currentY);

  currentY += 8;

  // Table Header
  const headers = [
    { label: '#', width: 20, align: 'center' },
    { label: 'Case & Col ID', width: 75, align: 'left' },
    { label: 'Borrower Name', width: 85, align: 'left' },
    { label: 'Property & City', width: 110, align: 'left' },
    { label: 'Assessed FMV', width: 68, align: 'right' },
    { label: 'Base Fee', width: 50, align: 'right' },
    { label: 'Other Chg', width: 45, align: 'right' },
    { label: 'Discount', width: 45, align: 'right' },
    { label: 'Total (₹)', width: 65, align: 'right' },
  ];

  doc.setFillColor(241, 245, 249);
  doc.rect(margin, currentY, contentWidth, 20, 'F');
  doc.setDrawColor(203, 213, 225);
  doc.line(margin, currentY + 20, margin + contentWidth, currentY + 20);

  let currentHeaderX = margin;
  headers.forEach((h) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(51, 65, 85);
    if (h.align === 'right') {
      doc.text(h.label, currentHeaderX + h.width - 4, currentY + 13, { align: 'right' });
    } else if (h.align === 'center') {
      doc.text(h.label, currentHeaderX + h.width / 2, currentY + 13, { align: 'center' });
    } else {
      doc.text(h.label, currentHeaderX + 4, currentY + 13);
    }
    currentHeaderX += h.width;
  });

  currentY += 20;

  // Rows
  const items =
    invoice.batchItems && invoice.batchItems.length > 0
      ? invoice.batchItems
      : [
          {
            appId: invoice.appId || 'APP-100012',
            collateralId: invoice.collateralId || 'COL-001',
            collateralNumber: invoice.collateralId || 'COL-001',
            customerName: invoice.customerName || 'Borrower',
            propertyType: invoice.propertyType || 'Residential Apartment',
            propertyAddress: invoice.branchCity || cityLabel,
            branchName: invoice.branchName || 'Raipur Main Branch',
            fairMarketValue: 6500000,
            baseFee: invoice.baseFee,
            extraCharges: invoice.extraCharges,
            discount: invoice.discount || 0,
            totalAmount: invoice.totalAmount,
            rateCardApplied: invoice.rateCardApplied || 'Standard Tariff',
          },
        ];

  items.forEach((item, idx) => {
    checkPageBreak(38);

    const isEven = idx % 2 === 0;
    if (isEven) {
      doc.setFillColor(255, 255, 255);
    } else {
      doc.setFillColor(248, 250, 252);
    }
    doc.rect(margin, currentY, contentWidth, 34, 'F');
    doc.setDrawColor(241, 245, 249);
    doc.line(margin, currentY + 34, margin + contentWidth, currentY + 34);

    let rowX = margin;

    // Col 0: Index
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(String(idx + 1), rowX + headers[0].width / 2, currentY + 16, { align: 'center' });
    rowX += headers[0].width;

    // Col 1: Case ID & Col No
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(107, 33, 168);
    doc.text(item.appId, rowX + 4, currentY + 14);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);
    doc.text(item.collateralNumber || item.collateralId, rowX + 4, currentY + 26);
    rowX += headers[1].width;

    // Col 2: Borrower Name
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(15, 23, 42);
    const shortName = (item.customerName || 'Borrower').slice(0, 18);
    doc.text(shortName, rowX + 4, currentY + 14);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);
    doc.text(item.branchCity || cityLabel, rowX + 4, currentY + 26);
    rowX += headers[2].width;

    // Col 3: Property Type & Address
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(51, 65, 85);
    const propType = (String(item.propertyType || 'Residential')).slice(0, 22);
    doc.text(propType, rowX + 4, currentY + 14);
    doc.setFontSize(7);
    doc.setTextColor(148, 163, 184);
    doc.text(item.rateCardApplied || 'APF Charge Matrix', rowX + 4, currentY + 26);
    rowX += headers[3].width;

    // Col 4: Assessed FMV
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(15, 23, 42);
    const fmvVal = item.fairMarketValue || (item as any).valuationAmount || 0;
    doc.text(
      fmvVal > 0 ? `₹${(fmvVal).toLocaleString('en-IN')}` : '₹65,00,000',
      rowX + headers[4].width - 4,
      currentY + 16,
      { align: 'right' }
    );
    rowX += headers[4].width;

    // Col 5: Base Fee
    const baseFee = item.baseFee || (item as any).agreedBaseFee || 7500;
    doc.text(`₹${baseFee.toLocaleString('en-IN')}`, rowX + headers[5].width - 4, currentY + 16, {
      align: 'right',
    });
    rowX += headers[5].width;

    // Col 6: Other Charges
    const extrasTotal = (item.extraCharges || []).reduce((a, b) => a + (b.amount || 0), 0);
    doc.setTextColor(extrasTotal > 0 ? 180 : 100, extrasTotal > 0 ? 83 : 116, extrasTotal > 0 ? 9 : 139);
    doc.text(
      extrasTotal > 0 ? `+₹${extrasTotal.toLocaleString('en-IN')}` : '₹0',
      rowX + headers[6].width - 4,
      currentY + 16,
      { align: 'right' }
    );
    rowX += headers[6].width;

    // Col 7: Discount
    const itemDiscount = (item as any).discount || 0;
    doc.setTextColor(itemDiscount > 0 ? 16 : 100, itemDiscount > 0 ? 185 : 116, itemDiscount > 0 ? 129 : 139);
    doc.text(
      itemDiscount > 0 ? `-₹${itemDiscount.toLocaleString('en-IN')}` : '₹0',
      rowX + headers[7].width - 4,
      currentY + 16,
      { align: 'right' }
    );
    rowX += headers[7].width;

    // Col 8: Total
    const lineTotal = Math.max(0, baseFee + extrasTotal - itemDiscount);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text(`₹${lineTotal.toLocaleString('en-IN')}`, rowX + headers[8].width - 4, currentY + 16, {
      align: 'right',
    });

    currentY += 34;
  });

  // Table Bottom Line
  doc.setDrawColor(203, 213, 225);
  doc.line(margin, currentY, margin + contentWidth, currentY);

  currentY += 14;

  // 5. SUMMARY & TOTALS BOX
  checkPageBreak(130);

  const summaryLeftWidth = contentWidth * 0.55;
  const summaryRightWidth = contentWidth * 0.42;

  // Left: Account Details & Amount in words
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(margin, currentY, summaryLeftWidth, 100, 4, 4, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text('ELECTRONIC PAYMENT SETTLEMENT DETAILS', margin + 10, currentY + 15);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(51, 65, 85);
  doc.text(`Bank Name: ${invoice.accountDetails?.bankName || 'HDFC Bank Ltd'}`, margin + 10, currentY + 30);
  doc.text(`A/C Number: ${invoice.accountDetails?.accountNumber || '502000491823'}`, margin + 10, currentY + 43);
  doc.text(`IFSC Code: ${invoice.accountDetails?.ifscCode || 'HDFC0000053'}`, margin + 10, currentY + 56);
  doc.text(`Branch / Jurisdiction: ${cityLabel} Corporate Branch`, margin + 10, currentY + 69);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(107, 33, 168);
  doc.text('AMOUNT IN WORDS:', margin + 10, currentY + 85);
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8);
  doc.setTextColor(15, 23, 42);
  doc.text(numberToIndianWords(invoice.totalAmount), margin + 98, currentY + 85);

  // Right: Calculation Grid
  const rightBoxX = margin + summaryLeftWidth + (contentWidth - summaryLeftWidth - summaryRightWidth);
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(rightBoxX, currentY, summaryRightWidth, 100, 4, 4, 'FD');

  const calcLines = [
    { label: 'Base Fee Subtotal', value: `₹${(invoice.baseFee || 0).toLocaleString('en-IN')}` },
  ];
  if (invoice.extraCharges && invoice.extraCharges.length > 0) {
    const totalExtra = invoice.extraCharges.reduce((a, b) => a + (b.amount || 0), 0);
    calcLines.push({ label: 'Other Charges', value: `+₹${totalExtra.toLocaleString('en-IN')}` });
  }
  if (invoice.discount && invoice.discount > 0) {
    calcLines.push({ label: 'Less: Discount', value: `-₹${invoice.discount.toLocaleString('en-IN')}` });
  }
  calcLines.push(
    { label: 'Sub-Total (Taxable Value)', value: `₹${(invoice.subTotal || invoice.baseFee).toLocaleString('en-IN')}` },
    { label: 'CGST @ 9.0%', value: `₹${Math.round((invoice.gstAmount || 0) / 2).toLocaleString('en-IN')}` },
    { label: 'SGST @ 9.0%', value: `₹${Math.round((invoice.gstAmount || 0) / 2).toLocaleString('en-IN')}` }
  );

  let calcY = currentY + 18;
  calcLines.forEach((cl) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(71, 85, 105);
    doc.text(cl.label, rightBoxX + 10, calcY);

    doc.setFont('helvetica', 'semibold');
    doc.setTextColor(15, 23, 42);
    doc.text(cl.value, rightBoxX + summaryRightWidth - 10, calcY, { align: 'right' });
    calcY += 15;
  });

  // Grand Total Line
  doc.setFillColor(243, 232, 255);
  doc.rect(rightBoxX, currentY + 70, summaryRightWidth, 30, 'F');
  doc.setDrawColor(192, 132, 252);
  doc.line(rightBoxX, currentY + 70, rightBoxX + summaryRightWidth, currentY + 70);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(88, 28, 135);
  doc.text('TOTAL PAYABLE (INR)', rightBoxX + 10, currentY + 89);
  doc.setFontSize(11);
  doc.text(`₹${(invoice.totalAmount || 0).toLocaleString('en-IN')}`, rightBoxX + summaryRightWidth - 10, currentY + 89, {
    align: 'right',
  });

  currentY += 114;

  // 6. DECLARATION & AUTHORIZED SIGNATORY
  checkPageBreak(85);

  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(margin, currentY, contentWidth, 75, 4, 4, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  doc.text('STATUTORY DECLARATION & AUDIT STAMP', margin + 10, currentY + 14);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    '1. We declare that this invoice reflects verified physical inspection and valuation reports submitted for the assigned branch city jurisdiction.',
    margin + 10,
    currentY + 28
  );
  doc.text(
    '2. All professional fees are charged strictly as per the Empanelment Agreement and Charge Matrix approved by MyBank.',
    margin + 10,
    currentY + 39
  );
  doc.text(
    '3. This is an official digital tax invoice under Section 31 of CGST Act, 2017.',
    margin + 10,
    currentY + 50
  );

  // Digital Signature Box
  const signX = pageWidth - margin - 150;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(15, 23, 42);
  doc.text(`For ${invoice.agencyName || 'CBRE South Asia Pvt Ltd'}`, signX, currentY + 22);

  doc.setDrawColor(147, 51, 234);
  doc.setLineWidth(1);
  doc.line(signX, currentY + 50, signX + 130, currentY + 50);

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(7.5);
  doc.setTextColor(126, 34, 206);
  doc.text('Digitally Signed & Certified', signX + 20, currentY + 45);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(100, 116, 139);
  doc.text('Authorized Signatory / Valuer', signX + 15, currentY + 62);

  // Add Footers to all pages
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    renderFooter(i, totalPages);
  }

  return doc;
}

/**
 * Downloads the Billing Invoice as a clean, standardized PDF file
 */
export function downloadBillingInvoicePdf(
  invoice: BillingInvoice,
  agency?: ParentVendor
): void {
  const doc = createBillingInvoicePdf(invoice, agency);
  const city = (invoice.branchCity || invoice.assignedBranchCity || 'RAIPUR').replace(/\s+/g, '_');
  const cleanInvNo = (invoice.invoiceNumber || invoice.invoiceId).replace(/[\/\\:]/g, '_');
  doc.save(`Billing_Invoice_${city}_${cleanInvNo}.pdf`);
}

/**
 * Generates an HTML document formatted specifically for clean printing (A4 layout with `@media print`)
 */
export function generateBillingReportHtml(
  invoice: BillingInvoice,
  agency?: ParentVendor
): string {
  const city = (invoice.branchCity || invoice.assignedBranchCity || 'Raipur').toUpperCase();
  const dateStr = invoice.submittedDate || invoice.generatedDate || new Date().toLocaleDateString();
  const items =
    invoice.batchItems && invoice.batchItems.length > 0
      ? invoice.batchItems
      : [
          {
            appId: invoice.appId || 'APP-100012',
            collateralId: invoice.collateralId || 'COL-001',
            collateralNumber: invoice.collateralId || 'COL-001',
            customerName: invoice.customerName || 'Borrower',
            propertyType: invoice.propertyType || 'Residential Apartment',
            propertyAddress: invoice.branchCity || city,
            branchName: invoice.branchName || 'Raipur Main Branch',
            fairMarketValue: 6500000,
            baseFee: invoice.baseFee,
            extraCharges: invoice.extraCharges,
            totalAmount: invoice.totalAmount,
            rateCardApplied: invoice.rateCardApplied || 'Standard Matrix',
          },
        ];

  const rowsHtml = items
    .map((item, idx) => {
      const baseFee = item.baseFee || (item as any).agreedBaseFee || 7500;
      const extras = (item.extraCharges || []).reduce((a, b) => a + (b.amount || 0), 0);
      const lineTotal = baseFee + extras;
      const fmv = item.fairMarketValue || (item as any).valuationAmount || 6500000;

      return `
        <tr style="border-bottom: 1px solid #e2e8f0; font-size: 11px;">
          <td style="padding: 8px 6px; text-align: center; color: #64748b;">${idx + 1}</td>
          <td style="padding: 8px 6px; font-weight: bold; color: #6b21a8;">
            ${item.appId}
            <div style="font-size: 9px; color: #64748b; font-weight: normal;">${item.collateralNumber || item.collateralId}</div>
          </td>
          <td style="padding: 8px 6px; font-weight: 600; color: #0f172a;">
            ${item.customerName}
            <div style="font-size: 9px; color: #64748b; font-weight: normal;">${item.branchCity || city}</div>
          </td>
          <td style="padding: 8px 6px; color: #334155;">
            ${item.propertyType}
            <div style="font-size: 9px; color: #94a3b8;">${item.rateCardApplied || 'APF Matrix'}</div>
          </td>
          <td style="padding: 8px 6px; text-align: right; color: #0f172a;">₹${fmv.toLocaleString('en-IN')}</td>
          <td style="padding: 8px 6px; text-align: right; color: #0f172a;">₹${baseFee.toLocaleString('en-IN')}</td>
          <td style="padding: 8px 6px; text-align: right; color: ${extras > 0 ? '#b45309' : '#64748b'};">
            ${extras > 0 ? `+₹${extras.toLocaleString('en-IN')}` : '₹0'}
          </td>
          <td style="padding: 8px 6px; text-align: right; font-weight: bold; color: #0f172a;">₹${lineTotal.toLocaleString('en-IN')}</td>
        </tr>
      `;
    })
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Tax Invoice - ${invoice.invoiceNumber || invoice.invoiceId} - ${city}</title>
  <style>
    @page {
      size: A4 portrait;
      margin: 12mm;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      margin: 0;
      padding: 20px;
      color: #0f172a;
      background: #ffffff;
      font-size: 12px;
      line-height: 1.4;
    }
    .invoice-card {
      max-width: 800px;
      margin: 0 auto;
      border: 1px solid #cbd5e1;
      padding: 24px;
      border-radius: 8px;
    }
    .header-banner {
      background: #581c87;
      color: #ffffff;
      padding: 16px 20px;
      border-radius: 6px;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .city-badge {
      background: #f59e0b;
      color: #451a03;
      padding: 6px 14px;
      border-radius: 4px;
      font-weight: 800;
      text-align: center;
      font-size: 11px;
    }
    .meta-bar {
      display: grid;
      grid-template-columns: repeat(5, 1fr);
      gap: 12px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      padding: 10px 14px;
      border-radius: 6px;
      margin: 16px 0;
    }
    .two-col {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 16px;
      margin-bottom: 20px;
    }
    .box {
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      overflow: hidden;
    }
    .box-title {
      background: #f1f5f9;
      padding: 6px 12px;
      font-weight: bold;
      font-size: 10px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .box-body {
      padding: 10px 12px;
      font-size: 11px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 10px;
    }
    th {
      background: #f1f5f9;
      color: #334155;
      font-size: 10px;
      text-transform: uppercase;
      padding: 8px 6px;
      border-bottom: 2px solid #cbd5e1;
    }
    .summary-grid {
      display: grid;
      grid-template-columns: 1.3fr 1fr;
      gap: 16px;
      margin-top: 20px;
    }
    .total-banner {
      background: #f3e8ff;
      border-top: 2px solid #a855f7;
      padding: 10px;
      display: flex;
      justify-content: space-between;
      font-weight: bold;
      font-size: 13px;
      color: #581c87;
    }
    .declaration {
      border: 1px solid #e2e8f0;
      background: #f8fafc;
      padding: 12px;
      border-radius: 6px;
      margin-top: 20px;
      display: flex;
      justify-content: space-between;
    }
    @media print {
      body {
        padding: 0;
      }
      .no-print {
        display: none !important;
      }
      .invoice-card {
        border: none;
        padding: 0;
      }
    }
  </style>
</head>
<body>
  <div class="no-print" style="max-width: 800px; margin: 0 auto 16px; display: flex; justify-content: space-between; align-items: center; background: #f1f5f9; padding: 12px 18px; border-radius: 8px;">
    <div>
      <strong style="color: #0f172a;">Printable Tax Invoice & Billing Statement</strong>
      <div style="font-size: 11px; color: #64748b;">Assigned Branch City: <strong>${city}</strong> • ${invoice.invoiceNumber || invoice.invoiceId}</div>
    </div>
    <div style="display: flex; gap: 8px;">
      <button onclick="window.print()" style="background: #581c87; color: white; border: none; padding: 8px 16px; border-radius: 6px; font-weight: bold; cursor: pointer;">
        🖨️ Print Now / Save as PDF
      </button>
      <button onclick="window.close()" style="background: #ffffff; color: #334155; border: 1px solid #cbd5e1; padding: 8px 14px; border-radius: 6px; font-weight: 600; cursor: pointer;">
        Close Window
      </button>
    </div>
  </div>

  <div class="invoice-card">
    <div class="header-banner">
      <div>
        <div style="font-size: 16px; font-weight: bold;">TAX INVOICE & VALUATION BILLING REPORT</div>
        <div style="font-size: 10px; color: #e9d5ff;">MORTGAGE COLLATERAL TECHNICAL & VALUATION ASSESSMENT SERVICES</div>
      </div>
      <div class="city-badge">
        <div style="font-size: 8px; opacity: 0.85;">ASSIGNED BRANCH CITY</div>
        <div>${city}</div>
      </div>
    </div>

    <div class="meta-bar">
      <div>
        <div style="font-size: 9px; color: #64748b; font-weight: bold;">INVOICE NO.</div>
        <div style="font-weight: bold; font-size: 11px;">${invoice.invoiceNumber || invoice.invoiceId}</div>
      </div>
      <div>
        <div style="font-size: 9px; color: #64748b; font-weight: bold;">DATE</div>
        <div style="font-weight: bold; font-size: 11px;">${dateStr}</div>
      </div>
      <div>
        <div style="font-size: 9px; color: #64748b; font-weight: bold;">BILLING CYCLE</div>
        <div style="font-weight: bold; font-size: 11px;">${invoice.billingCycle || 'August 2026'}</div>
      </div>
      <div>
        <div style="font-size: 9px; color: #64748b; font-weight: bold;">SAC / HSN</div>
        <div style="font-weight: bold; font-size: 11px;">998334 (Valuation)</div>
      </div>
      <div>
        <div style="font-size: 9px; color: #64748b; font-weight: bold;">STATUS</div>
        <div style="font-weight: bold; font-size: 11px; color: #059669;">${(invoice.status || 'SUBMITTED').replace(/_/g, ' ')}</div>
      </div>
    </div>

    <div class="two-col">
      <div class="box">
        <div class="box-title" style="color: #6b21a8; background: #f3e8ff;">EMPANELLED VALUATION AGENCY (SUPPLIER)</div>
        <div class="box-body">
          <strong style="font-size: 13px; color: #0f172a;">${invoice.agencyName || agency?.agencyName || 'CBRE South Asia Pvt Ltd'}</strong>
          <div style="color: #475569; margin-top: 4px;">
            Agency Code: <strong>${invoice.parentVendorId || 'PV-101'}</strong> • IBBI Reg: <strong>${agency?.ibbiFirmRegistration || 'IBBI/RV-E/02/2020/118'}</strong>
          </div>
          <div style="color: #475569;">
            GSTIN: <strong>${invoice.accountDetails?.gstin || '22AAACC1234F1Z5'}</strong> • PAN: <strong>${invoice.accountDetails?.panNumber || 'AAACC1234F'}</strong>
          </div>
          <div style="color: #475569;">
            Valuer: <strong>${invoice.valuerName || 'Rupesh Raipur'}</strong> • Email: ${agency?.primaryEmail || 'valuer@cbre.com'}
          </div>
          <div style="color: #64748b; margin-top: 2px;">
            Address: Sector 3, Pandri Financial District, ${city} - 492001
          </div>
        </div>
      </div>

      <div class="box">
        <div class="box-title" style="color: #1e40af; background: #e0e7ff;">BILLED TO / BANK BRANCH (RECIPIENT)</div>
        <div class="box-body">
          <strong style="font-size: 13px; color: #0f172a;">MyBank Financial Services Limited</strong>
          <div style="color: #475569; margin-top: 4px;">
            Branch: <strong>${invoice.branchName || 'Raipur - Main Branch'}</strong> (Code: <strong>${invoice.branchCode || 'RAI-MN'}</strong>)
          </div>
          <div style="color: #475569;">
            Assigned Branch City: <strong>${city}</strong>
          </div>
          <div style="color: #475569;">
            Bank GSTIN: <strong>22AABCM9988C1Z4</strong> • PAN: <strong>AABCM9988C</strong>
          </div>
          <div style="color: #64748b; margin-top: 2px;">
            Jurisdiction: ${city} Central Mortgage & Credit Hub
          </div>
        </div>
      </div>
    </div>

    <div>
      <div style="font-weight: bold; font-size: 12px; color: #0f172a;">
        Mandate Valuation Details (Assigned Branch City: ${city})
      </div>
      <table>
        <thead>
          <tr>
            <th style="width: 25px; text-align: center;">#</th>
            <th style="text-align: left;">Case & Col ID</th>
            <th style="text-align: left;">Borrower Name</th>
            <th style="text-align: left;">Property & Tariff</th>
            <th style="text-align: right;">Assessed FMV</th>
            <th style="text-align: right;">Base Fee</th>
            <th style="text-align: right;">Extras</th>
            <th style="text-align: right;">Total (INR)</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
        </tbody>
      </table>
    </div>

    <div class="summary-grid">
      <div class="box" style="padding: 12px; background: #f8fafc;">
        <div style="font-size: 10px; font-weight: bold; color: #475569; text-transform: uppercase;">
          ELECTRONIC PAYMENT SETTLEMENT DETAILS
        </div>
        <div style="font-size: 11px; color: #334155; margin-top: 6px;">
          <div>Bank Name: <strong>${invoice.accountDetails?.bankName || 'HDFC Bank Ltd'}</strong></div>
          <div>Account Number: <strong>${invoice.accountDetails?.accountNumber || '502000491823'}</strong></div>
          <div>IFSC Code: <strong>${invoice.accountDetails?.ifscCode || 'HDFC0000053'}</strong></div>
          <div>Beneficiary: <strong>${invoice.agencyName || 'CBRE South Asia Pvt Ltd'}</strong></div>
        </div>
        <div style="margin-top: 8px; font-size: 10px; color: #6b21a8; font-weight: bold;">
          AMOUNT IN WORDS: <span style="color: #0f172a; font-style: italic;">${numberToIndianWords(invoice.totalAmount)}</span>
        </div>
      </div>

      <div class="box">
        <div style="padding: 10px 14px; font-size: 11px; space-y: 6px;">
          <div style="display: flex; justify-content: space-between; color: #475569; margin-bottom: 4px;">
            <span>Sub-Total (Taxable Value):</span>
            <strong style="color: #0f172a;">₹${(invoice.subTotal || invoice.baseFee).toLocaleString('en-IN')}</strong>
          </div>
          <div style="display: flex; justify-content: space-between; color: #475569; margin-bottom: 4px;">
            <span>CGST @ 9.0%:</span>
            <strong style="color: #0f172a;">₹${Math.round((invoice.gstAmount || 0) / 2).toLocaleString('en-IN')}</strong>
          </div>
          <div style="display: flex; justify-content: space-between; color: #475569; margin-bottom: 4px;">
            <span>SGST @ 9.0%:</span>
            <strong style="color: #0f172a;">₹${Math.round((invoice.gstAmount || 0) / 2).toLocaleString('en-IN')}</strong>
          </div>
        </div>
        <div class="total-banner">
          <span>NET PAYABLE AMOUNT:</span>
          <span>₹${(invoice.totalAmount || 0).toLocaleString('en-IN')}</span>
        </div>
      </div>
    </div>

    <div class="declaration">
      <div style="max-width: 65%; font-size: 10px; color: #64748b;">
        <strong>STATUTORY DECLARATION:</strong> We declare that this invoice shows the actual price of professional valuation services rendered for properties situated in the assigned branch city jurisdiction. All particulars are true and certified as per IBBI & MyBank standards.
      </div>
      <div style="text-align: right; min-width: 160px;">
        <div style="font-weight: bold; font-size: 10px; color: #0f172a;">For ${invoice.agencyName || 'CBRE South Asia Pvt Ltd'}</div>
        <div style="margin-top: 25px; border-top: 1px dashed #7e22ce; padding-top: 4px; font-size: 9px; color: #7e22ce; font-style: italic;">
          Digitally Signed by Authorized Valuer
        </div>
      </div>
    </div>
  </div>
</body>
</html>`;
}

/**
 * Opens the billing invoice in a clean printable window or popup
 */
export function openBillingInvoicePrintWindow(
  invoice: BillingInvoice,
  agency?: ParentVendor
): boolean {
  try {
    const html = generateBillingReportHtml(invoice, agency);
    const printWindow = window.open('', '_blank', 'width=950,height=900,scrollbars=yes,resizable=yes');
    if (printWindow) {
      printWindow.document.open();
      printWindow.document.write(html);
      printWindow.document.close();
      return true;
    }
  } catch (err) {
    console.warn('Unable to open print window directly:', err);
  }
  return false;
}

/**
 * Generates an HTML document for a consolidated City-Wise Valuation Billing Statement
 */
export function generateCityBillingStatementHtml(
  cityName: string,
  invoices: BillingInvoice[],
  agency?: ParentVendor
): string {
  const city = cityName.toUpperCase();
  const dateStr = new Date().toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  const cityInvoices = cityName === 'ALL'
    ? invoices
    : invoices.filter(
        (inv) =>
          (inv.branchCity || inv.assignedBranchCity || 'Raipur').toLowerCase() ===
          cityName.toLowerCase()
      );

  const totalBase = cityInvoices.reduce((a, b) => a + (b.baseFee || 0), 0);
  const totalExtra = cityInvoices.reduce(
    (a, b) => a + (b.extraCharges || []).reduce((x, y) => x + (y.amount || 0), 0),
    0
  );
  const totalSubTotal = cityInvoices.reduce((a, b) => a + (b.subTotal || b.baseFee || 0), 0);
  const totalGst = cityInvoices.reduce((a, b) => a + (b.gstAmount || 0), 0);
  const grandTotal = cityInvoices.reduce((a, b) => a + (b.totalAmount || 0), 0);
  const settledTotal = cityInvoices
    .filter((inv) => inv.status === 'SETTLED')
    .reduce((a, b) => a + (b.totalAmount || 0), 0);
  const pendingTotal = grandTotal - settledTotal;

  const totalMandatesCount = cityInvoices.reduce(
    (a, b) => a + (b.batchItems?.length || 1),
    0
  );

  const invoiceRowsHtml = cityInvoices.length === 0
    ? `<tr><td colspan="8" style="text-align: center; padding: 20px; color: #64748b;">No billing invoices found for ${city} branch city jurisdiction.</td></tr>`
    : cityInvoices
        .map((inv, idx) => {
          const invBase = inv.baseFee || 0;
          const invExtra = (inv.extraCharges || []).reduce((x, y) => x + (y.amount || 0), 0);
          const casesCount = inv.batchItems?.length || 1;
          const isSettled = inv.status === 'SETTLED';
          const isDisputed = inv.status === 'DISPUTED';

          const statusColor = isSettled ? '#059669' : isDisputed ? '#dc2626' : '#2563eb';
          const statusBg = isSettled ? '#ecfdf5' : isDisputed ? '#fef2f2' : '#eff6ff';

          return `
            <tr style="border-bottom: 1px solid #e2e8f0; font-size: 11px;">
              <td style="padding: 9px 8px; text-align: center; color: #64748b;">${idx + 1}</td>
              <td style="padding: 9px 8px;">
                <strong style="color: #6b21a8; font-family: monospace;">${inv.invoiceNumber || inv.invoiceId}</strong>
                <div style="font-size: 9px; color: #64748b;">${inv.submittedDate || inv.generatedDate}</div>
              </td>
              <td style="padding: 9px 8px; color: #334155;">
                <strong>${inv.branchName || `${city} - Main Branch`}</strong>
                <div style="font-size: 9px; color: #64748b;">${inv.branchCode || `${city.slice(0, 3)}-MN`} • City: ${inv.branchCity || inv.assignedBranchCity || city}</div>
              </td>
              <td style="padding: 9px 8px; text-align: center;">
                <span style="background: #f3e8ff; color: #6b21a8; padding: 2px 7px; border-radius: 999px; font-weight: bold; font-size: 10px;">
                  ${casesCount} ${casesCount > 1 ? 'Mandates' : 'Mandate'}
                </span>
              </td>
              <td style="padding: 9px 8px; text-align: right; color: #0f172a;">₹${invBase.toLocaleString('en-IN')}</td>
              <td style="padding: 9px 8px; text-align: right; color: ${invExtra > 0 ? '#b45309' : '#64748b'};">
                ${invExtra > 0 ? `+₹${invExtra.toLocaleString('en-IN')}` : '₹0'}
              </td>
              <td style="padding: 9px 8px; text-align: right; color: #0f172a;">₹${(inv.gstAmount || 0).toLocaleString('en-IN')}</td>
              <td style="padding: 9px 8px; text-align: right; font-weight: bold; color: #0f172a;">
                ₹${(inv.totalAmount || 0).toLocaleString('en-IN')}
              </td>
              <td style="padding: 9px 8px; text-align: center;">
                <span style="background: ${statusBg}; color: ${statusColor}; border: 1px solid ${statusColor}33; padding: 3px 8px; border-radius: 4px; font-weight: bold; font-size: 9px; text-transform: uppercase;">
                  ${(inv.status || 'SUBMITTED').replace(/_/g, ' ')}
                </span>
              </td>
            </tr>
          `;
        })
        .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Branch City Billing Report - ${city} - ${agency?.agencyName || 'Empanelled Valuer'}</title>
  <style>
    @page {
      size: A4 landscape;
      margin: 12mm;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      margin: 0;
      padding: 20px;
      color: #0f172a;
      background: #ffffff;
      font-size: 11px;
      line-height: 1.4;
    }
    .report-card {
      max-width: 1060px;
      margin: 0 auto;
      border: 1px solid #cbd5e1;
      padding: 24px;
      border-radius: 8px;
    }
    .header-banner {
      background: #581c87;
      color: #ffffff;
      padding: 16px 22px;
      border-radius: 6px;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .city-badge {
      background: #f59e0b;
      color: #451a03;
      padding: 6px 14px;
      border-radius: 4px;
      font-weight: 800;
      text-align: center;
      font-size: 11px;
    }
    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(6, 1fr);
      gap: 10px;
      margin: 16px 0;
    }
    .kpi-box {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      padding: 10px 12px;
      border-radius: 6px;
    }
    .kpi-label {
      font-size: 9px;
      font-weight: bold;
      color: #64748b;
      text-transform: uppercase;
    }
    .kpi-val {
      font-size: 14px;
      font-weight: bold;
      color: #0f172a;
      margin-top: 2px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 14px;
    }
    th {
      background: #f1f5f9;
      color: #334155;
      font-size: 10px;
      text-transform: uppercase;
      padding: 8px 6px;
      border-bottom: 2px solid #cbd5e1;
    }
    .total-banner {
      background: #f3e8ff;
      border-top: 2px solid #a855f7;
      padding: 10px 16px;
      display: flex;
      justify-content: space-between;
      font-weight: bold;
      font-size: 12px;
      color: #581c87;
      margin-top: 16px;
      border-radius: 4px;
    }
    @media print {
      body { padding: 0; }
      .no-print { display: none !important; }
      .report-card { border: none; padding: 0; }
    }
  </style>
</head>
<body>
  <div class="no-print" style="max-width: 1060px; margin: 0 auto 16px; display: flex; justify-content: space-between; align-items: center; background: #f1f5f9; padding: 12px 18px; border-radius: 8px;">
    <div>
      <strong style="color: #0f172a; font-size: 13px;">Branch City-Wise Valuation Billing Report & Statement</strong>
      <div style="font-size: 11px; color: #64748b;">
        Assigned Jurisdiction: <strong>${city}</strong> • Total ${cityInvoices.length} Invoices (${totalMandatesCount} Mandates)
      </div>
    </div>
    <div style="display: flex; gap: 8px;">
      <button onclick="window.print()" style="background: #581c87; color: white; border: none; padding: 8px 16px; border-radius: 6px; font-weight: bold; cursor: pointer;">
        🖨️ Print Report / Save PDF
      </button>
      <button onclick="window.close()" style="background: #ffffff; color: #334155; border: 1px solid #cbd5e1; padding: 8px 14px; border-radius: 6px; font-weight: 600; cursor: pointer;">
        Close Window
      </button>
    </div>
  </div>

  <div class="report-card">
    <div class="header-banner">
      <div>
        <div style="font-size: 16px; font-weight: bold; letter-spacing: 0.5px;">
          MYBANK ENTERPRISE | BRANCH CITY-WISE VALUATION BILLING REPORT
        </div>
        <div style="font-size: 11px; color: #e9d5ff; margin-top: 2px;">
          Consolidated Billing Statement for Empanelled Valuation Agency: <strong>${agency?.agencyName || 'CBRE South Asia Pvt Ltd'}</strong>
        </div>
      </div>
      <div class="city-badge">
        <div>ASSIGNED BRANCH CITY</div>
        <div style="font-size: 14px; font-weight: 900;">${city}</div>
      </div>
    </div>

    <div class="kpi-grid">
      <div class="kpi-box">
        <div class="kpi-label">Total Invoices</div>
        <div class="kpi-val">${cityInvoices.length}</div>
      </div>
      <div class="kpi-box">
        <div class="kpi-label">Cases Billed</div>
        <div class="kpi-val">${totalMandatesCount}</div>
      </div>
      <div class="kpi-box">
        <div class="kpi-label">Base Matrix Total</div>
        <div class="kpi-val">₹${totalBase.toLocaleString('en-IN')}</div>
      </div>
      <div class="kpi-box">
        <div class="kpi-label">Mandate Extra Charges</div>
        <div class="kpi-val">₹${totalExtra.toLocaleString('en-IN')}</div>
      </div>
      <div class="kpi-box">
        <div class="kpi-label">Applicable GST (18%)</div>
        <div class="kpi-val">₹${totalGst.toLocaleString('en-IN')}</div>
      </div>
      <div class="kpi-box" style="background: #faf5ff; border-color: #d8b4fe;">
        <div class="kpi-label" style="color: #7e22ce;">Net Invoiced Value</div>
        <div class="kpi-val" style="color: #581c87;">₹${grandTotal.toLocaleString('en-IN')}</div>
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th style="width: 30px;">#</th>
          <th style="text-align: left;">Invoice Number & Date</th>
          <th style="text-align: left;">Branch Details</th>
          <th style="text-align: center;">Mandates</th>
          <th style="text-align: right;">Base Fee</th>
          <th style="text-align: right;">Extras</th>
          <th style="text-align: right;">GST (18%)</th>
          <th style="text-align: right;">Net Amount</th>
          <th style="text-align: center;">Reconciliation</th>
        </tr>
      </thead>
      <tbody>
        ${invoiceRowsHtml}
      </tbody>
    </table>

    <div class="total-banner">
      <span>CONSOLIDATED CITY BILLING TOTAL (${cityInvoices.length} Invoices • ${totalMandatesCount} Mandates):</span>
      <span>₹${grandTotal.toLocaleString('en-IN')} (Settled: ₹${settledTotal.toLocaleString('en-IN')} • Outstanding: ₹${pendingTotal.toLocaleString('en-IN')})</span>
    </div>

    <div style="margin-top: 20px; display: flex; justify-content: space-between; font-size: 10px; color: #64748b; border-top: 1px solid #e2e8f0; padding-top: 12px;">
      <div>
        <strong>Statement Generation Timestamp:</strong> ${dateStr} • Prepared for MyBank Centralized Credit & Valuation Reconciliation Desk
      </div>
      <div style="text-align: right;">
        <strong>Beneficiary Agency:</strong> ${agency?.agencyName || 'CBRE South Asia Pvt Ltd'} (IBBI Reg: ${agency?.ibbiFirmRegistration || 'IBBI/RV-E/02/2020/118'})
      </div>
    </div>
  </div>
</body>
</html>`;
}

/**
 * Opens a clean printable City-Wise Billing Statement in a new window
 */
export function openCityBillingStatementPrintWindow(
  cityName: string,
  invoices: BillingInvoice[],
  agency?: ParentVendor
): boolean {
  try {
    const html = generateCityBillingStatementHtml(cityName, invoices, agency);
    const printWindow = window.open('', '_blank', 'width=1100,height=900,scrollbars=yes,resizable=yes');
    if (printWindow) {
      printWindow.document.open();
      printWindow.document.write(html);
      printWindow.document.close();
      return true;
    }
  } catch (err) {
    console.warn('Unable to open city statement print window:', err);
  }
  return false;
}

/**
 * Generates and downloads a City-Wise Billing Statement as an audit PDF
 */
export function downloadCityBillingStatementPdf(
  cityName: string,
  invoices: BillingInvoice[],
  agency?: ParentVendor
): void {
  const city = cityName.toUpperCase();
  const cityInvoices = cityName === 'ALL'
    ? invoices
    : invoices.filter(
        (inv) =>
          (inv.branchCity || inv.assignedBranchCity || 'Raipur').toLowerCase() ===
          cityName.toLowerCase()
      );

  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'pt',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 36;
  let currentY = margin;

  // Header Banner
  doc.setFillColor(88, 28, 135);
  doc.rect(margin, currentY, pageWidth - margin * 2, 60, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(255, 255, 255);
  doc.text('MYBANK ENTERPRISE | BRANCH CITY-WISE VALUATION BILLING REPORT', margin + 16, currentY + 24);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(233, 213, 255);
  doc.text(
    `Empanelled Agency: ${agency?.agencyName || 'CBRE South Asia Pvt Ltd'}  |  Assigned Branch City: ${city}  |  Date: ${new Date().toLocaleDateString('en-IN')}`,
    margin + 16,
    currentY + 44
  );

  currentY += 75;

  // Table Headers
  doc.setFillColor(241, 245, 249);
  doc.rect(margin, currentY, pageWidth - margin * 2, 22, 'F');
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.5);
  doc.line(margin, currentY + 22, pageWidth - margin, currentY + 22);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(51, 65, 85);
  doc.text('#', margin + 6, currentY + 14);
  doc.text('Invoice Number', margin + 28, currentY + 14);
  doc.text('Date', margin + 170, currentY + 14);
  doc.text('Branch Details', margin + 250, currentY + 14);
  doc.text('Mandates', margin + 430, currentY + 14);
  doc.text('Base Fee', margin + 500, currentY + 14);
  doc.text('Extra Charges', margin + 575, currentY + 14);
  doc.text('GST (18%)', margin + 655, currentY + 14);
  doc.text('Net Total', margin + 715, currentY + 14);

  currentY += 24;

  let grandTotal = 0;
  cityInvoices.forEach((inv, idx) => {
    if (currentY > pageHeight - 50) {
      doc.addPage();
      currentY = margin;
    }

    const cases = inv.batchItems?.length || 1;
    const base = inv.baseFee || 0;
    const extra = (inv.extraCharges || []).reduce((a, b) => a + b.amount, 0);
    const gst = inv.gstAmount || 0;
    const net = inv.totalAmount || 0;
    grandTotal += net;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(30, 41, 59);

    doc.text(String(idx + 1), margin + 6, currentY + 12);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(107, 33, 168);
    doc.text(inv.invoiceNumber || inv.invoiceId, margin + 28, currentY + 12);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(71, 85, 105);
    doc.text((inv.submittedDate || inv.generatedDate || '').slice(0, 10), margin + 170, currentY + 12);
    doc.text((inv.branchName || `${city} Branch`).slice(0, 26), margin + 250, currentY + 12);
    doc.text(`${cases} case${cases > 1 ? 's' : ''}`, margin + 430, currentY + 12);
    doc.text(`INR ${base.toLocaleString('en-IN')}`, margin + 500, currentY + 12);
    doc.text(`INR ${extra.toLocaleString('en-IN')}`, margin + 575, currentY + 12);
    doc.text(`INR ${gst.toLocaleString('en-IN')}`, margin + 655, currentY + 12);

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text(`INR ${net.toLocaleString('en-IN')}`, margin + 715, currentY + 12);

    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.5);
    doc.line(margin, currentY + 18, pageWidth - margin, currentY + 18);

    currentY += 20;
  });

  // Grand Total Line
  doc.setFillColor(243, 232, 255);
  doc.rect(margin, currentY + 4, pageWidth - margin * 2, 24, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(88, 28, 135);
  doc.text(`CONSOLIDATED TOTAL (${cityInvoices.length} Invoices):`, margin + 12, currentY + 19);
  doc.text(`INR ${grandTotal.toLocaleString('en-IN')}`, margin + 715, currentY + 19);

  doc.save(`Branch_City_Billing_Report_${city.replace(/\s+/g, '_')}_2026.pdf`);
}

