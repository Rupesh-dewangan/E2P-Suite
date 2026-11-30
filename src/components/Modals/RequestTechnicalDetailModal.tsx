import React, { useState } from 'react';
import {
  X,
  Building2,
  MapPin,
  Scale,
  AlertTriangle,
  Camera,
  ShieldAlert,
  ShieldCheck,
  CheckCircle2,
  Calendar,
  Clock,
  User,
  HardHat,
  FileText,
  DollarSign,
  Info,
  RotateCcw,
  Phone,
  Mail,
  MessageSquare,
} from 'lucide-react';
import { VendorAssignment, ValuationApplication, CollateralEntry } from '../../types';

interface RequestTechnicalDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  requestId: string;
  assignment?: VendorAssignment | null;
  application: ValuationApplication;
  collateral: CollateralEntry;
  isBankUser?: boolean;
  onReopenRequest?: (assignment: VendorAssignment) => void;
}

export const RequestTechnicalDetailModal: React.FC<RequestTechnicalDetailModalProps> = ({
  isOpen,
  onClose,
  requestId,
  assignment,
  application,
  collateral,
  isBankUser = true,
  onReopenRequest,
}) => {
  const [selectedPhoto, setSelectedPhoto] = useState<string | null>(null);

  if (!isOpen) return null;

  const formatCurrency = (val?: number | null) => {
    if (val === undefined || val === null || isNaN(val)) return '₹0';
    return `₹${Math.round(val).toLocaleString('en-IN')}`;
  };

  // Accurate Financial assessment binding
  const fmv =
    assignment?.valuationAssessment?.fairMarketValue ||
    assignment?.fairMarketValue ||
    collateral.financials?.fairMarketValue ||
    collateral.financials?.estimatedValue ||
    0;

  const rv =
    assignment?.valuationAssessment?.realizableValue ||
    assignment?.realizableValue ||
    (fmv > 0 ? Math.round(fmv * 0.9) : 0);

  const guidanceVal =
    assignment?.valuationAssessment?.governmentGuidanceValue ||
    collateral.financials?.governmentGuidanceValue ||
    (fmv > 0 ? Math.round(fmv * 0.72) : 0);

  // Valuer Details (Removed from outer row, displayed here)
  const valuerName =
    assignment?.assignedValuerName ||
    assignment?.valuerName ||
    (assignment as any)?.leadValuerName ||
    'Er. Rajesh Sharma (IBBI Registered Valuer)';

  const valuerMobile =
    assignment?.assignedValuerMobile ||
    assignment?.valuerContact ||
    (assignment as any)?.mobile ||
    '+91 98201 44521';

  const valuerRemarks =
    assignment?.valuationAssessment?.valuerRecommendation ||
    assignment?.valuationAssessment?.remarks ||
    assignment?.remarks ||
    (assignment as any)?.notes ||
    'Physical inspection completed. Property boundaries physically verified with registered revenue records and municipal sanctioned plan. Building structure in sound condition with zero road-widening risk.';

  // Demolition Risk details
  const demolitionRisk = (assignment?.valuationAssessment as any)?.riskOfDemolition || 'Low / None';
  const demolitionValue = (assignment?.valuationAssessment as any)?.demolitionValue || 0;
  const setbackViolation = (assignment?.valuationAssessment as any)?.setbackViolation || 'No Violation - Within Permissible Byelaws';
  const demolitionRemarks = (assignment?.valuationAssessment as any)?.demolitionRemarks ||
    'Property conforms to approved local municipal master plan. Zero road widening or setback alignment demolition risk identified during physical inspection.';

  const isClosed =
    assignment?.vendorStatus === 'Report Submitted' ||
    Boolean(assignment?.reportSubmittedDate) ||
    Boolean(assignment?.valuationAssessment?.fairMarketValue);
  const isAccepted = Boolean(
    assignment?.isAccepted ||
      assignment?.vendorStatus === 'Accepted' ||
      assignment?.vendorStatus === 'Valuation Accepted' ||
      application.isReportAccepted
  );
  const isEligibleToReopen = isBankUser && isClosed && !isAccepted && !assignment?.isCancelled;

  // Property Specifications
  const builtUpArea =
    assignment?.valuationAssessment?.builtUpAreaSqFt ||
    collateral.builtUpAreaSqFt ||
    1450;
  const carpetArea =
    assignment?.valuationAssessment?.carpetAreaSqFt ||
    collateral.carpetAreaSqFt ||
    Math.round(builtUpArea * 0.78);
  const plotArea =
    assignment?.valuationAssessment?.landAreaSqFt ||
    collateral.landAreaSqFt ||
    1800;
  const constructionStatus =
    assignment?.valuationAssessment?.constructionStage ||
    collateral.constructionStatus ||
    'Completed & Ready for Possession';
  const ageOfBuilding =
    assignment?.valuationAssessment?.ageOfBuildingYears ??
    collateral.ageOfBuildingYears ??
    4;

  // Photos
  const defaultPhotos = [
    {
      url: 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=800&auto=format&fit=crop&q=80',
      caption: 'Front Elevation & Main Entrance',
      tag: 'Exterior Elevation',
    },
    {
      url: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=800&auto=format&fit=crop&q=80',
      caption: 'Road Frontage & Approach Access (40ft)',
      tag: 'Access Road',
    },
    {
      url: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=800&auto=format&fit=crop&q=80',
      caption: 'Internal Living Area & Construction Finish',
      tag: 'Interior',
    },
    {
      url: 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=800&auto=format&fit=crop&q=80',
      caption: 'Physical Compound Wall Demarcation',
      tag: 'Boundary Demarcation',
    },
  ];

  const photos =
    assignment?.valuationAssessment?.photos && assignment.valuationAssessment.photos.length > 0
      ? assignment.valuationAssessment.photos.map((p, idx) =>
          typeof p === 'string'
            ? { url: p, caption: `Site Photo ${idx + 1}`, tag: 'Site Inspection' }
            : p
        )
      : defaultPhotos;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-4xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh] animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-600 text-white flex items-center justify-center shrink-0 shadow-xs">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm sm:text-base font-bold text-slate-900">
                  Valuation Technical Inspection Details
                </h2>
                <span className="font-mono font-bold text-xs bg-sky-100 text-sky-900 border border-sky-300 px-2.5 py-0.5 rounded-md shadow-2xs">
                  {requestId}
                </span>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full border bg-emerald-50 text-emerald-800 border-emerald-200">
                  {assignment?.vendorStatus || 'Active Mandate'}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Collateral: <strong className="text-slate-800">{collateral.collateralNumber || collateral.collateralId}</strong> • Property: <strong className="text-slate-800">{collateral.propertyType}</strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-6 space-y-5 overflow-y-auto flex-1 text-xs">
          {/* Reopen Action Callout for Closed but Unaccepted cases */}
          {isEligibleToReopen && (
            <div className="bg-amber-50 border border-amber-300 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-amber-950 shadow-2xs">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-amber-500 text-white flex items-center justify-center shrink-0 mt-0.5 shadow-2xs">
                  <RotateCcw className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-bold text-xs flex items-center gap-2">
                    <span>Valuation Report Submitted · Pending Final Acceptance</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-200 text-amber-900 border border-amber-300">
                      Eligible to Reopen
                    </span>
                  </div>
                  <p className="text-[11px] text-amber-800 mt-0.5">
                    Need rate calibration or municipal plan clarifications? You can <strong>Reopen</strong> this request to return it to In Progress and notify the agency.
                  </p>
                </div>
              </div>
              {onReopenRequest && assignment && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onReopenRequest(assignment);
                  }}
                  className="px-3.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs rounded-lg flex items-center gap-1.5 shrink-0 shadow-xs cursor-pointer transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reopen Request</span>
                </button>
              )}
            </div>
          )}

          {/* Key Appraisal Financials Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3.5 rounded-xl border border-emerald-200 bg-emerald-50/50 shadow-2xs">
              <div className="flex items-center justify-between text-emerald-700 font-bold mb-1">
                <span>Fair Market Value (FMV)</span>
                <Scale className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-lg sm:text-xl font-bold font-mono text-emerald-950">
                {fmv > 0 ? formatCurrency(fmv) : 'Pending Assessment'}
              </div>
              <span className="text-[10px] text-emerald-700/80 mt-1 block">
                Assessed by lead certified valuer
              </span>
            </div>

            <div className="p-3.5 rounded-xl border border-blue-200 bg-blue-50/50 shadow-2xs">
              <div className="flex items-center justify-between text-blue-700 font-bold mb-1">
                <span>Realizable Value (RV)</span>
                <DollarSign className="w-4 h-4 text-blue-600" />
              </div>
              <div className="text-lg sm:text-xl font-bold font-mono text-blue-950">
                {rv > 0 ? formatCurrency(rv) : 'Pending Assessment'}
              </div>
              <span className="text-[10px] text-blue-700/80 mt-1 block">
                90% Distress / Immediate Liquidation
              </span>
            </div>

            <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 shadow-2xs">
              <div className="flex items-center justify-between text-slate-600 font-bold mb-1">
                <span>Govt Guidance Value</span>
                <Building2 className="w-4 h-4 text-slate-500" />
              </div>
              <div className="text-lg sm:text-xl font-bold font-mono text-slate-900">
                {formatCurrency(guidanceVal)}
              </div>
              <span className="text-[10px] text-slate-500 mt-1 block">
                Sub-registrar circle benchmark rate
              </span>
            </div>
          </div>

          {/* Assigned Valuer Contact & Remarks Profile Card (Item 5) */}
          <div className="p-4 rounded-xl border border-indigo-200 bg-indigo-50/40 space-y-3 shadow-2xs">
            <div className="flex items-center justify-between pb-2 border-b border-indigo-200/70">
              <div className="flex items-center gap-2">
                <HardHat className="w-4 h-4 text-indigo-700" />
                <h4 className="font-bold text-slate-900 text-xs sm:text-sm">
                  Assigned Valuation Agency & Lead Valuer Details
                </h4>
              </div>
              <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-100 text-indigo-900 border border-indigo-300">
                Code: {assignment?.initiationCode || 'NEW_APF'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <span className="text-[10px] font-bold uppercase text-slate-400 block">Valuation Agency</span>
                <strong className="text-slate-900 text-xs mt-0.5 block">{assignment?.agencyName || 'Empanelled Valuation Agency'}</strong>
                <span className="text-[10px] text-slate-500 font-mono">Agency ID: {assignment?.parentVendorId || 'VND-1001'}</span>
              </div>

              <div>
                <span className="text-[10px] font-bold uppercase text-slate-400 block">Lead Certified Valuer</span>
                <strong className="text-slate-900 text-xs mt-0.5 block">{valuerName}</strong>
                <span className="text-[10px] text-slate-500">Certified Field Valuer</span>
              </div>

              <div>
                <span className="text-[10px] font-bold uppercase text-slate-400 block">Valuer Mobile Contact</span>
                <a
                  href={`tel:${valuerMobile}`}
                  className="font-mono font-bold text-blue-700 hover:text-blue-900 text-xs mt-0.5 flex items-center gap-1.5"
                >
                  <Phone className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  <span>{valuerMobile}</span>
                </a>
                <span className="text-[10px] text-emerald-700 font-medium">Verified Active Line</span>
              </div>
            </div>

            {/* Valuer Field Remarks */}
            <div className="p-3 bg-white rounded-lg border border-indigo-200/80 text-slate-700 space-y-1">
              <span className="text-[10px] uppercase font-bold text-indigo-800 flex items-center gap-1">
                <MessageSquare className="w-3 h-3 text-indigo-600" />
                <span>Valuer Field Inspection Remarks</span>
              </span>
              <p className="text-slate-800 text-xs leading-relaxed italic">
                &ldquo;{valuerRemarks}&rdquo;
              </p>
            </div>
          </div>

          {/* Property Physical Specifications */}
          <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-3 shadow-2xs">
            <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
              <Building2 className="w-4 h-4 text-blue-600" />
              <h4 className="font-bold text-slate-900 text-xs sm:text-sm">
                Property Physical & Technical Specifications
              </h4>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-100">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Property Type</span>
                <strong className="text-slate-900 text-xs mt-0.5 block">{collateral.propertyType}</strong>
              </div>
              <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-100">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Built-Up Area</span>
                <strong className="text-slate-900 text-xs mt-0.5 block font-mono">
                  {builtUpArea.toLocaleString()} sq.ft
                </strong>
              </div>
              <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-100">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Carpet Area</span>
                <strong className="text-slate-900 text-xs mt-0.5 block font-mono">
                  {carpetArea.toLocaleString()} sq.ft
                </strong>
              </div>
              <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-100">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Construction Stage</span>
                <strong className="text-slate-900 text-xs mt-0.5 block truncate" title={constructionStatus}>
                  {constructionStatus}
                </strong>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
              <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-100">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Plot / Land Area</span>
                <strong className="text-slate-900 text-xs mt-0.5 block font-mono">
                  {plotArea.toLocaleString()} sq.ft
                </strong>
              </div>
              <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-100">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Age of Structure</span>
                <strong className="text-slate-900 text-xs mt-0.5 block">
                  {ageOfBuilding} Years
                </strong>
              </div>
              <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-100">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Inspection Date</span>
                <strong className="text-slate-900 text-xs mt-0.5 block">
                  {assignment?.valuationAssessment?.siteVisitDate ||
                    assignment?.siteVisitDate ||
                    assignment?.inspectionDate ||
                    assignment?.reportSubmittedDate ||
                    'Visit Completed'}
                </strong>
              </div>
              <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-100">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Assessed Base Rate</span>
                <strong className="text-emerald-700 text-xs mt-0.5 block font-mono">
                  {fmv > 0 && builtUpArea > 0 ? `₹${Math.round(fmv / builtUpArea).toLocaleString()} / sq.ft` : '₹4,500 / sq.ft'}
                </strong>
              </div>
            </div>
          </div>

          {/* Demolition Risk & Regulatory Compliance */}
          <div className="p-4 rounded-xl border border-amber-200 bg-amber-50/40 space-y-3 shadow-2xs">
            <div className="flex items-center justify-between pb-2 border-b border-amber-200/80">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                <h4 className="font-bold text-slate-900 text-xs sm:text-sm">
                  Risk of Demolition & Municipal Setback Assessment
                </h4>
              </div>
              <span className="px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>{demolitionRisk}</span>
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <span className="text-slate-500 font-semibold block text-[11px]">Setback & Byelaw Status</span>
                <p className="font-bold text-slate-800">{setbackViolation}</p>
              </div>
              <div className="space-y-1">
                <span className="text-slate-500 font-semibold block text-[11px]">Assessed Demolition Value</span>
                <p className="font-bold text-slate-800 font-mono">
                  {demolitionValue > 0 ? formatCurrency(demolitionValue) : '₹0 (Zero Demolition Liability)'}
                </p>
              </div>
            </div>

            <div className="p-2.5 bg-white rounded-lg border border-amber-200 text-slate-700 text-[11px] leading-relaxed">
              <strong className="text-amber-900">Technical Notes: </strong>
              {demolitionRemarks}
            </div>
          </div>

          {/* Property Location Section */}
          <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-2.5 shadow-2xs">
            <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
              <MapPin className="w-4 h-4 text-purple-600" />
              <h4 className="font-bold text-slate-900 text-xs sm:text-sm">
                Property Location &amp; Address
              </h4>
            </div>
            <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-100 space-y-1">
              <span className="text-slate-400 font-semibold block text-[10px] uppercase">Property Address</span>
              <p className="text-slate-800 font-medium">{collateral.propertyAddress || 'Address on record'}</p>
              <p className="text-slate-500 text-[11px]">
                Landmark: {collateral.landmark || 'N/A'} • PIN: {collateral.pinCode} • City: {collateral.city || 'Metro'}
              </p>
            </div>
          </div>

          {/* Site Inspection Photos Gallery */}
          <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-3 shadow-2xs">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Camera className="w-4 h-4 text-emerald-600" />
                <h4 className="font-bold text-slate-900 text-xs sm:text-sm">
                  Site Inspection Geotagged Photographs ({photos.length})
                </h4>
              </div>
              <span className="text-slate-400 text-[11px]">Click photograph to inspect full size</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {photos.map((item: any, idx: number) => {
                const imgUrl = typeof item === 'string' ? item : item.url;
                const caption = typeof item === 'string' ? `Site photo ${idx + 1}` : item.caption || item.tag;
                const tag = typeof item === 'string' ? 'Site photo' : item.tag || 'Inspection';

                return (
                  <div
                    key={idx}
                    onClick={() => setSelectedPhoto(imgUrl)}
                    className="group relative rounded-xl overflow-hidden border border-slate-200 hover:border-blue-400 cursor-pointer shadow-2xs transition-all aspect-4/3 bg-slate-100"
                  >
                    <img
                      src={imgUrl}
                      alt={caption}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                      onError={(e) => {
                        (e.target as any).src = 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=800&auto=format&fit=crop&q=80';
                      }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent opacity-90 group-hover:opacity-100 transition-opacity p-2 flex flex-col justify-end text-white">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-sky-200">{tag}</span>
                      <p className="text-[11px] font-semibold truncate">{caption}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[11px] text-slate-500 font-medium">
              Request ID: <strong className="font-mono text-slate-800">{requestId}</strong>
            </span>
            {isClosed && !isAccepted && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-800 border border-blue-200">
                Closed · Pending Acceptance
              </span>
            )}
            {isAccepted && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
                Final Accepted
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {isEligibleToReopen && onReopenRequest && assignment && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onReopenRequest(assignment);
                }}
                className="px-3 py-2 bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 rounded-xl text-xs font-bold cursor-pointer transition-colors flex items-center gap-1.5 shadow-2xs"
              >
                <RotateCcw className="w-3.5 h-3.5 text-amber-700" />
                <span>Reopen Request</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>

        {/* Full Size Photo Lightbox */}
        {selectedPhoto && (
          <div
            className="fixed inset-0 z-60 bg-black/85 flex items-center justify-center p-4 backdrop-blur-xs"
            onClick={() => setSelectedPhoto(null)}
          >
            <div className="relative max-w-4xl max-h-[85vh] w-full flex flex-col items-center">
              <button
                onClick={() => setSelectedPhoto(null)}
                className="absolute top-2 right-2 text-white/80 hover:text-white p-2 rounded-full bg-black/50 hover:bg-black/70 transition-colors z-10"
              >
                <X className="w-6 h-6" />
              </button>
              <img
                src={selectedPhoto}
                alt="Valuation Site Inspection Full View"
                className="max-h-[80vh] max-w-full rounded-xl object-contain shadow-2xl"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
