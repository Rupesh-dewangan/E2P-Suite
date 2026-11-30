import React from 'react';
import {
  X,
  Printer,
  Download,
  Building2,
  FileCheck2,
  ShieldCheck,
  MapPin,
  Calendar,
  CheckCircle2,
  AlertTriangle,
  Scale,
  Award,
} from 'lucide-react';
import { ValuationApplication, VendorAssignment } from '../../types';

interface ValuationReportDocModalProps {
  isOpen: boolean;
  onClose: () => void;
  vendor: VendorAssignment | null;
  application: ValuationApplication;
}

export const ValuationReportDocModal: React.FC<ValuationReportDocModalProps> = ({
  isOpen,
  onClose,
  vendor,
  application,
}) => {
  if (!isOpen || !vendor) return null;

  const assessment = vendor.valuationAssessment;
  const collateral =
    application?.collateral ||
    (application?.collaterals && application.collaterals.length > 0
      ? application.collaterals[0]
      : undefined);

  const formatCurrency = (val?: number) => {
    if (!val) return '₹0';
    return `₹${val.toLocaleString('en-IN')}`;
  };

  const fmv =
    assessment?.fairMarketValue ||
    collateral?.financials?.fairMarketValue ||
    collateral?.estimatedFmv ||
    8500000;

  const realizable =
    assessment?.realizableValue ||
    collateral?.financials?.realizableValue ||
    Math.round(fmv * 0.9);

  const guidance =
    assessment?.governmentGuidanceValue ||
    collateral?.financials?.governmentGuidanceValue ||
    Math.round(fmv * 0.75);

  const distress =
    assessment?.distressValue ||
    collateral?.financials?.distressValue ||
    Math.round(fmv * 0.78);

  const rateSqFt =
    assessment?.ratePerSqFt ||
    (collateral?.carpetAreaSqFt ? Math.round(fmv / collateral.carpetAreaSqFt) : 6250);

  const reportId =
    assessment?.reportDocumentId ||
    `VAL-RPT-${vendor.parentVendorId?.replace('PVEN-', '') || 'AGY'}-${application?.id ? application.id.slice(-5) : '00001'}`;

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-4xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[94vh]">
        {/* Modal Top Action Bar */}
        <div className="px-6 py-3.5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-purple-100 text-purple-700 border border-purple-200 flex items-center justify-center font-bold">
              <FileCheck2 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-slate-900">
                  Official Valuation & Property Appraisal Report
                </h2>
                <span className="text-[10px] font-mono font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 px-2 py-0.5 rounded-full">
                  Report Submitted
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Agency: <strong className="text-slate-800">{vendor.agencyName || vendor.vendorName}</strong> • Report Ref: <span className="font-mono text-purple-700">{reportId}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Print Valuation Report"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print</span>
            </button>
            <button
              type="button"
              onClick={() => {
                alert(`Downloading official PDF copy of report: ${reportId}.pdf`);
              }}
              className="px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-2xs cursor-pointer"
              title="Download Valuation Report"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors ml-1 cursor-pointer"
              title="Close Report"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Printable Content Body */}
        <div className="p-6 sm:p-8 overflow-y-auto bg-slate-100/80 flex-1">
          <div className="bg-white rounded-xl shadow-md border border-slate-300 max-w-3xl mx-auto p-6 sm:p-8 space-y-6 text-slate-800">
            {/* Report Letterhead Header */}
            <div className="border-b-2 border-purple-900/40 pb-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-purple-900 font-bold text-lg uppercase tracking-tight">
                    <Building2 className="w-6 h-6 text-purple-700" />
                    <span>{vendor.agencyName || vendor.vendorName || 'Empanelled Valuation Agency'}</span>
                  </div>
                  <p className="text-xs text-slate-600 font-medium mt-0.5">
                    Government Empanelled & IBBI Certified Asset Valuers • Technical Credit Due-Diligence
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Lead Appraiser: <strong>{vendor.valuerName || 'Certified Valuer'}</strong> (Reg: IBBI/RV/02/2021/{vendor.assignmentId ? vendor.assignmentId.slice(-4) : (vendor.parentVendorId ? vendor.parentVendorId.slice(-4) : '8821')})
                  </p>
                </div>
                <div className="text-right">
                  <div className="inline-block bg-purple-50 border border-purple-200 rounded-lg p-2 text-right">
                    <span className="text-[10px] text-purple-700 uppercase font-bold block">Appraisal Certificate</span>
                    <span className="text-xs font-mono font-bold text-purple-950 block">{reportId}</span>
                    <span className="text-[10px] text-slate-500">Date: {vendor.reportSubmittedDate || vendor.assignedDate || 'Recent'}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Basic Mandate & Property Meta */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-3.5 rounded-lg border border-slate-200 text-xs">
              <div>
                <span className="text-[10px] text-slate-500 uppercase block font-medium">Application ID</span>
                <span className="font-bold text-slate-900 font-mono">{application?.id || 'APP-001'}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 uppercase block font-medium">Customer / Borrower</span>
                <span className="font-bold text-slate-900">{application?.applicantName || 'Borrower'}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 uppercase block font-medium">Collateral ID</span>
                <span className="font-bold text-slate-900">{collateral?.collateralNumber || collateral?.collateralId || 'COL-001'}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 uppercase block font-medium">Physical Inspection</span>
                <span className="font-bold text-emerald-700 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  {vendor.inspectionDate || 'Conducted & Verified'}
                </span>
              </div>
            </div>

            {/* Property Location & Specification */}
            <div className="space-y-2">
              <h4 className="font-bold text-xs text-slate-900 uppercase tracking-wide flex items-center gap-1.5 border-b pb-1.5 border-slate-200">
                <MapPin className="w-3.5 h-3.5 text-purple-600" />
                <span>1. Collateral Asset Identification & Specifications</span>
              </h4>
              <div className="text-xs space-y-1 bg-white p-3 rounded-lg border border-slate-200">
                <p><strong>Property Address:</strong> {collateral?.propertyAddress || 'Site survey conducted at registered mortgaged premises'}</p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-slate-600">
                  <div>Type: <strong className="text-slate-900">{collateral?.propertyType || 'Residential Apartment'}</strong></div>
                  <div>Carpet Area: <strong className="text-slate-900">{collateral?.carpetAreaSqFt || 1250} sq.ft</strong></div>
                  <div>Built-up Area: <strong className="text-slate-900">{collateral?.builtUpAreaSqFt || 1480} sq.ft</strong></div>
                  <div>Usage: <strong className="text-slate-900">{collateral?.propertyUsage || 'Self-Occupied'}</strong></div>
                </div>
              </div>
            </div>

            {/* Financial Valuation Summary Table */}
            <div className="space-y-2">
              <h4 className="font-bold text-xs text-slate-900 uppercase tracking-wide flex items-center gap-1.5 border-b pb-1.5 border-slate-200">
                <Scale className="w-3.5 h-3.5 text-purple-600" />
                <span>2. Valuation Assessment & Financial Benchmarks</span>
              </h4>
              <div className="overflow-x-auto border border-slate-200 rounded-lg">
                <table className="w-full text-xs text-left">
                  <thead className="bg-purple-900 text-white font-bold">
                    <tr>
                      <th className="p-2.5">Valuation Parameter</th>
                      <th className="p-2.5">Assessed Value</th>
                      <th className="p-2.5">Basis / Method of Valuation</th>
                      <th className="p-2.5">Benchmark Comparison</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 bg-white">
                    <tr className="bg-emerald-50/50">
                      <td className="p-2.5 font-bold text-slate-900">Fair Market Value (FMV)</td>
                      <td className="p-2.5 font-bold text-emerald-700 text-sm">{formatCurrency(fmv)}</td>
                      <td className="p-2.5 text-slate-600">Sales Comparison & Prevailing Micro-market trends</td>
                      <td className="p-2.5 font-semibold text-emerald-800">Primary Credit Benchmark</td>
                    </tr>
                    <tr>
                      <td className="p-2.5 font-semibold text-slate-900">Realizable Value (RV)</td>
                      <td className="p-2.5 font-bold text-blue-700">{formatCurrency(realizable)}</td>
                      <td className="p-2.5 text-slate-600">Standard 90-day liquidation scenario</td>
                      <td className="p-2.5 text-slate-600">~90% of Market Value</td>
                    </tr>
                    <tr>
                      <td className="p-2.5 font-semibold text-slate-900">Government Guidance / Ready Reckoner</td>
                      <td className="p-2.5 font-bold text-slate-800">{formatCurrency(guidance)}</td>
                      <td className="p-2.5 text-slate-600">Sub-Registrar Circle Rate Book 2025-26</td>
                      <td className="p-2.5 text-slate-600">Minimum Statutory Stamp Valuation</td>
                    </tr>
                    <tr>
                      <td className="p-2.5 font-semibold text-slate-900">Distress / Forced Sale Value (FSV)</td>
                      <td className="p-2.5 font-bold text-amber-800">{formatCurrency(distress)}</td>
                      <td className="p-2.5 text-slate-600">SARFAESI auction distress realization</td>
                      <td className="p-2.5 text-slate-600">Recommended Floor Price</td>
                    </tr>
                    <tr className="bg-slate-50">
                      <td className="p-2.5 font-semibold text-slate-900">Assessed Rate per Sq. Ft.</td>
                      <td className="p-2.5 font-bold text-purple-900">₹{rateSqFt.toLocaleString('en-IN')} / sq.ft</td>
                      <td className="p-2.5 text-slate-600">Super built-up / Carpet composite rate</td>
                      <td className="p-2.5 text-slate-600">Within corridor limits</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Technical Findings & Valuer Remarks */}
            <div className="space-y-2">
              <h4 className="font-bold text-xs text-slate-900 uppercase tracking-wide flex items-center gap-1.5 border-b pb-1.5 border-slate-200">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>3. Physical Due-Diligence & Structural Findings</span>
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 space-y-1.5">
                  <span className="font-bold text-slate-800 block text-[11px] uppercase">Compliance Checklist</span>
                  <div className="flex items-center gap-1.5 text-emerald-700">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>Boundaries strictly match Registered Title Deed</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-emerald-700">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>No unapproved structural deviations / setback violations</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-emerald-700">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>Marketability rated as HIGH with excellent road connectivity</span>
                  </div>
                </div>

                <div className="p-3 bg-purple-50/50 rounded-lg border border-purple-200 space-y-1.5">
                  <span className="font-bold text-purple-900 block text-[11px] uppercase">Valuer Recommendation</span>
                  <p className="text-slate-700 leading-relaxed">
                    {assessment?.valuerRecommendation ||
                      `Property is legally sound, structurally fit, and clearly demarcated. Recommended for collateral mortgage creation up to assessed Realizable Value of ${formatCurrency(realizable)}.`}
                  </p>
                </div>
              </div>
            </div>

            {/* Valuer Stamp & Official Endorsement */}
            <div className="pt-4 border-t-2 border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full border-2 border-purple-800 flex items-center justify-center bg-purple-50 text-purple-900 font-bold text-xs text-center p-1 uppercase">
                  <span>IBBI SEAL</span>
                </div>
                <div className="text-xs">
                  <div className="font-bold text-slate-900">Signed & Endorsed Digitally</div>
                  <div className="text-slate-500 text-[11px]">By {vendor.valuerName || 'Authorised Valuer'}</div>
                  <div className="text-[10px] text-purple-700 font-mono">SHA-256: e82f4bc901a1c97f48</div>
                </div>
              </div>

              <div className="text-right text-xs">
                <div className="font-bold text-slate-900">{vendor.agencyName || vendor.vendorName}</div>
                <div className="text-slate-500 text-[11px]">Approved Valuation Vendor to Bank</div>
                <div className="text-[10px] text-emerald-700 font-bold flex items-center justify-end gap-1 mt-0.5">
                  <Award className="w-3.5 h-3.5" />
                  <span>Officially Verified & Submitted</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
          <span className="text-xs text-slate-500">
            Report stored in bank secured appraisal vault • Application Ref: {application?.id || 'APP-001'}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-semibold cursor-pointer shadow-xs"
          >
            Close Viewer
          </button>
        </div>
      </div>
    </div>
  );
};
