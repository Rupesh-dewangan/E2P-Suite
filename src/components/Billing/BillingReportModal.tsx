import React, { useState } from 'react';
import {
  Printer,
  Download,
  X,
  FileText,
  MapPin,
  CheckCircle2,
  Building2,
  ExternalLink,
  ShieldCheck,
  Calendar,
  CreditCard,
} from 'lucide-react';
import { BillingInvoice, ParentVendor } from '../../types';
import {
  downloadBillingInvoicePdf,
  openBillingInvoicePrintWindow,
  numberToIndianWords,
} from '../../utils/generateBillingInvoicePdf';

interface BillingReportModalProps {
  invoice: BillingInvoice;
  agency?: ParentVendor;
  isOpen: boolean;
  onClose: () => void;
}

export const BillingReportModal: React.FC<BillingReportModalProps> = ({
  invoice,
  agency,
  isOpen,
  onClose,
}) => {
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [printStatusMsg, setPrintStatusMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const city = (invoice.branchCity || invoice.assignedBranchCity || 'Raipur').toUpperCase();
  const dateStr = invoice.submittedDate || invoice.generatedDate || new Date().toLocaleDateString();

  const handlePrintOrNewWindow = () => {
    const opened = openBillingInvoicePrintWindow(invoice, agency);
    if (!opened) {
      // In sandbox or popup-blocked environment, trigger window.print directly
      setPrintStatusMsg('Opening print preview...');
      setTimeout(() => {
        window.print();
        setPrintStatusMsg(null);
      }, 300);
    }
  };

  const handleDownloadPdf = () => {
    setIsGeneratingPdf(true);
    try {
      downloadBillingInvoicePdf(invoice, agency);
    } catch (err) {
      console.error('Failed to generate PDF:', err);
    } finally {
      setTimeout(() => setIsGeneratingPdf(false), 600);
    }
  };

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

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-4xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[94vh] animate-in fade-in zoom-in-95 duration-150">
        {/* Top Action Bar (hidden when printing) */}
        <div className="px-5 py-3.5 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 shrink-0 print:hidden">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-purple-600 flex items-center justify-center text-white">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-white tracking-wide">
                  Official Valuation Tax Invoice & Billing Report
                </h2>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-500 text-amber-950">
                  {city} Branch City
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Invoice No: <span className="font-mono text-purple-300 font-bold">{invoice.invoiceNumber || invoice.invoiceId}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrintOrNewWindow}
              className="px-3.5 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
              title="Print document or open in dedicated print window"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / Open Window</span>
            </button>

            <button
              type="button"
              disabled={isGeneratingPdf}
              onClick={handleDownloadPdf}
              className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Download high-resolution audit PDF"
            >
              <Download className="w-3.5 h-3.5 text-emerald-400" />
              <span>{isGeneratingPdf ? 'Generating PDF...' : 'Download PDF'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer ml-1"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {printStatusMsg && (
          <div className="bg-amber-500 text-slate-950 px-4 py-1.5 text-xs font-bold flex items-center justify-between print:hidden">
            <span>{printStatusMsg}</span>
          </div>
        )}

        {/* Printable Document Paper */}
        <div className="p-6 sm:p-8 overflow-y-auto flex-1 bg-slate-100 print:bg-white print:p-0">
          <div className="max-w-[780px] mx-auto bg-white p-6 sm:p-8 rounded-xl shadow-md border border-slate-200 print:border-none print:shadow-none print:p-0 space-y-5">
            {/* 1. Header Banner */}
            <div className="bg-purple-900 text-white p-4.5 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="text-[10px] tracking-widest uppercase font-bold text-purple-300 block">
                  MYBANK ENTERPRISE MORTGAGE VALUATION DESK
                </span>
                <h1 className="text-base sm:text-lg font-black tracking-tight text-white mt-0.5">
                  TAX INVOICE & CONSOLIDATED BILLING STATEMENT
                </h1>
                <p className="text-[11px] text-purple-200 mt-0.5">
                  Technical Valuation & Site Inspection Assessment Services
                </p>
              </div>

              <div className="bg-amber-500 text-amber-950 px-3.5 py-1.5 rounded-lg text-center shrink-0 shadow-xs border border-amber-400">
                <span className="text-[9px] font-bold tracking-wider uppercase block opacity-90">
                  ASSIGNED BRANCH CITY
                </span>
                <strong className="text-sm font-extrabold tracking-wide">{city}</strong>
              </div>
            </div>

            {/* 2. Metadata Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs">
              <div>
                <span className="text-[10px] font-bold text-slate-400 block uppercase">Invoice Number</span>
                <strong className="font-mono text-purple-900 font-bold text-xs">{invoice.invoiceNumber || invoice.invoiceId}</strong>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 block uppercase">Invoice Date</span>
                <strong className="text-slate-800 font-semibold">{dateStr}</strong>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 block uppercase">Billing Cycle</span>
                <strong className="text-slate-800 font-semibold">{invoice.billingCycle || 'August 2026'}</strong>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 block uppercase">SAC / HSN Code</span>
                <strong className="text-slate-800 font-semibold">998334 (Valuation)</strong>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 block uppercase">Payment Status</span>
                <span className="inline-flex items-center gap-1 font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200 text-[10px]">
                  <CheckCircle2 className="w-2.5 h-2.5" />
                  {(invoice.status || 'SUBMITTED').replace(/_/g, ' ')}
                </span>
              </div>
            </div>

            {/* 3. Agency (Supplier) & Bank (Recipient) Two-Column Layout */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              {/* Agency Box */}
              <div className="border border-purple-200 rounded-xl overflow-hidden bg-white shadow-2xs">
                <div className="bg-purple-50 px-3.5 py-1.5 border-b border-purple-200 flex items-center justify-between">
                  <span className="font-bold text-[10px] uppercase text-purple-900 tracking-wider">
                    Empanelled Agency (Supplier)
                  </span>
                  <span className="text-[10px] text-purple-700 font-bold">{invoice.parentVendorId || 'PV-101'}</span>
                </div>
                <div className="p-3.5 space-y-1.5 text-slate-700">
                  <div className="font-bold text-slate-900 text-sm">
                    {invoice.agencyName || agency?.agencyName || 'CBRE South Asia Pvt Ltd'}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    IBBI Registration: <strong>{agency?.ibbiFirmRegistration || 'IBBI/RV-E/02/2020/118'}</strong>
                  </div>
                  <div className="grid grid-cols-2 gap-1 text-[11px] pt-1 border-t border-slate-100">
                    <div>GSTIN: <strong>{invoice.accountDetails?.gstin || '22AAACC1234F1Z5'}</strong></div>
                    <div>PAN: <strong>{invoice.accountDetails?.panNumber || 'AAACC1234F'}</strong></div>
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Certified Valuer: <strong>{invoice.valuerName || 'Rupesh Raipur'}</strong> ({agency?.primaryEmail || 'valuer@cbre.com'})
                  </div>
                  <div className="text-[10px] text-slate-400">
                    Registered Office: Sector 3, Pandri Financial District, {city} - 492001
                  </div>
                </div>
              </div>

              {/* Bank Branch Box */}
              <div className="border border-blue-200 rounded-xl overflow-hidden bg-white shadow-2xs">
                <div className="bg-blue-50 px-3.5 py-1.5 border-b border-blue-200 flex items-center justify-between">
                  <span className="font-bold text-[10px] uppercase text-blue-900 tracking-wider">
                    Billed To / Bank Branch (Recipient)
                  </span>
                  <span className="text-[10px] text-blue-700 font-bold">{invoice.branchCode || 'RAI-MN'}</span>
                </div>
                <div className="p-3.5 space-y-1.5 text-slate-700">
                  <div className="font-bold text-slate-900 text-sm">
                    MyBank Financial Services Limited
                  </div>
                  <div className="text-[11px] text-slate-600 flex items-center gap-1">
                    <Building2 className="w-3.5 h-3.5 text-blue-600" />
                    <span>Branch: <strong>{invoice.branchName || 'Raipur - Main Branch'}</strong></span>
                  </div>
                  <div className="grid grid-cols-2 gap-1 text-[11px] pt-1 border-t border-slate-100">
                    <div>Assigned City: <strong>{city}</strong></div>
                    <div>Bank GSTIN: <strong>22AABCM9988C1Z4</strong></div>
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Jurisdiction: <strong>{city} Central Mortgage & Credit Hub</strong>
                  </div>
                  <div className="text-[10px] text-slate-400">
                    Loan Operations & Collateral Desk, State Headquarters
                  </div>
                </div>
              </div>
            </div>

            {/* 4. Table of Mandates / Cases */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-purple-600" />
                  <span>Mandate Valuation Breakup (Assigned Branch City: {city})</span>
                </h3>
                <span className="text-[11px] font-semibold text-slate-500">
                  {items.length} Mandate{items.length > 1 ? 's' : ''} Included
                </span>
              </div>

              <div className="border border-slate-200 rounded-xl overflow-hidden shadow-2xs text-xs">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700 border-b border-slate-200 text-[10px] font-bold uppercase">
                      <th className="py-2 px-2 text-center w-8">#</th>
                      <th className="py-2 px-2.5 text-left">Case & Col ID</th>
                      <th className="py-2 px-2.5 text-left">Borrower & City</th>
                      <th className="py-2 px-2.5 text-left">Property & Rate Tier</th>
                      <th className="py-2 px-2.5 text-right">Assessed FMV</th>
                      <th className="py-2 px-2.5 text-right">Base Fee</th>
                      <th className="py-2 px-2.5 text-right">Other Charges</th>
                      <th className="py-2 px-2.5 text-right">Discount</th>
                      <th className="py-2 px-2.5 text-right">Total (₹)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {items.map((item, idx) => {
                      const baseFee = item.baseFee || (item as any).agreedBaseFee || 7500;
                      const extras = (item.extraCharges || []).reduce((a, b) => a + (b.amount || 0), 0);
                      const discount = item.discount || 0;
                      const lineTotal = Math.max(0, baseFee + extras - discount);
                      const fmv = item.fairMarketValue || (item as any).valuationAmount || 6500000;

                      return (
                        <tr key={idx} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-2.5 px-2 text-center text-slate-400 font-mono text-[11px]">
                            {idx + 1}
                          </td>
                          <td className="py-2.5 px-2.5">
                            <span className="font-mono font-bold text-purple-800 text-xs block">
                              {item.appId}
                            </span>
                            <span className="text-[10px] font-mono text-slate-500">
                              {item.collateralNumber || item.collateralId}
                            </span>
                          </td>
                          <td className="py-2.5 px-2.5">
                            <strong className="text-slate-900 block font-semibold">{item.customerName}</strong>
                            <span className="text-[10px] text-slate-500 flex items-center gap-0.5">
                              <MapPin className="w-2.5 h-2.5 text-slate-400" />
                              {item.branchCity || city}
                            </span>
                          </td>
                          <td className="py-2.5 px-2.5">
                            <span className="text-slate-800 font-medium block truncate max-w-[150px]">
                              {item.propertyType}
                            </span>
                            <span className="text-[10px] text-slate-400 block truncate max-w-[150px]">
                              {item.rateCardApplied || 'APF Charge Matrix'}
                            </span>
                          </td>
                          <td className="py-2.5 px-2.5 text-right text-slate-800 font-medium font-mono">
                            ₹{fmv.toLocaleString('en-IN')}
                          </td>
                          <td className="py-2.5 px-2.5 text-right text-slate-800 font-semibold font-mono">
                            ₹{baseFee.toLocaleString('en-IN')}
                          </td>
                          <td className="py-2.5 px-2.5 text-right font-mono">
                            {extras > 0 ? (
                              <span className="text-amber-700 font-bold">+₹{extras.toLocaleString('en-IN')}</span>
                            ) : (
                              <span className="text-slate-400">₹0</span>
                            )}
                          </td>
                          <td className="py-2.5 px-2.5 text-right font-mono">
                            {discount > 0 ? (
                              <span className="text-emerald-700 font-bold">-₹{discount.toLocaleString('en-IN')}</span>
                            ) : (
                              <span className="text-slate-400">₹0</span>
                            )}
                          </td>
                          <td className="py-2.5 px-2.5 text-right text-purple-950 font-bold font-mono">
                            ₹{lineTotal.toLocaleString('en-IN')}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* 5. Summary & Settlement Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 text-xs">
              {/* Payment Details */}
              <div className="sm:col-span-7 p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                <span className="font-bold text-[10px] uppercase text-slate-500 tracking-wider flex items-center gap-1.5">
                  <CreditCard className="w-3 h-3 text-purple-600" />
                  <span>Electronic CMS / RTGS Settlement Details</span>
                </span>
                <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600">
                  <div>Bank: <strong>{invoice.accountDetails?.bankName || 'HDFC Bank Ltd'}</strong></div>
                  <div>A/C: <strong className="font-mono">{invoice.accountDetails?.accountNumber || '502000491823'}</strong></div>
                  <div>IFSC: <strong className="font-mono">{invoice.accountDetails?.ifscCode || 'HDFC0000053'}</strong></div>
                  <div>Jurisdiction: <strong>{city} Hub</strong></div>
                </div>
                <div className="pt-2 border-t border-slate-200 text-[11px]">
                  <span className="text-purple-800 font-bold">Amount in Words: </span>
                  <span className="italic text-slate-800 font-medium">
                    {numberToIndianWords(invoice.totalAmount)}
                  </span>
                </div>
              </div>

              {/* Totals */}
              <div className="sm:col-span-5 border border-purple-200 rounded-xl overflow-hidden bg-white shadow-2xs">
                <div className="p-3 space-y-1.5 text-xs text-slate-600">
                  <div className="flex justify-between">
                    <span>Base Fee:</span>
                    <strong className="text-slate-900 font-mono">₹{(invoice.baseFee || 0).toLocaleString('en-IN')}</strong>
                  </div>
                  {invoice.extraCharges && invoice.extraCharges.length > 0 && (
                    <div className="flex justify-between text-amber-800">
                      <span>Other Charges:</span>
                      <strong className="font-mono">
                        +₹{invoice.extraCharges.reduce((a, b) => a + (b.amount || 0), 0).toLocaleString('en-IN')}
                      </strong>
                    </div>
                  )}
                  {invoice.discount && invoice.discount > 0 ? (
                    <div className="flex justify-between text-emerald-700">
                      <span>Less: Discount Applied:</span>
                      <strong className="font-mono">-₹{invoice.discount.toLocaleString('en-IN')}</strong>
                    </div>
                  ) : null}
                  <div className="flex justify-between pt-1 border-t border-slate-200">
                    <span>Taxable Subtotal:</span>
                    <strong className="text-slate-900 font-mono">₹{(invoice.subTotal || invoice.baseFee).toLocaleString('en-IN')}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>CGST @ 9.0%:</span>
                    <strong className="text-slate-900 font-mono">₹{Math.round((invoice.gstAmount || 0) / 2).toLocaleString('en-IN')}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>SGST @ 9.0%:</span>
                    <strong className="text-slate-900 font-mono">₹{Math.round((invoice.gstAmount || 0) / 2).toLocaleString('en-IN')}</strong>
                  </div>
                </div>
                <div className="bg-purple-100/70 p-3 border-t border-purple-200 flex justify-between items-center text-purple-950 font-bold">
                  <span className="text-xs">Net Payable Total:</span>
                  <span className="text-base font-extrabold font-mono">₹{(invoice.totalAmount || 0).toLocaleString('en-IN')}</span>
                </div>
              </div>
            </div>

            {/* 6. Legal Declaration & Digital Signatory */}
            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-[10px] text-slate-500">
              <div className="max-w-md">
                <strong>Statutory Declaration:</strong> Certified that all physical valuation assessments, market rate reconciliations, and property records correspond strictly to the assigned branch city jurisdiction ({city}) and meet IBBI valuation standards.
              </div>
              <div className="text-right shrink-0">
                <div className="font-bold text-slate-800 text-xs">For {invoice.agencyName || 'CBRE South Asia Pvt Ltd'}</div>
                <div className="text-purple-700 italic font-semibold mt-1 flex items-center gap-1 justify-end">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Digitally Signed by Authorized Valuer</span>
                </div>
                <div className="text-slate-400 text-[9px] mt-0.5">Date: {dateStr} • {city}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer (hidden when printing) */}
        <div className="px-6 py-3 bg-white border-t border-slate-200 flex items-center justify-between print:hidden">
          <span className="text-xs text-slate-500">
            Assigned Branch City: <strong>{city}</strong> • Standard Tariff & Tax Compliance
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrintOrNewWindow}
              className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Print / Open in Window</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4 text-emerald-600" />
              <span>Download PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold rounded-lg transition-colors cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
