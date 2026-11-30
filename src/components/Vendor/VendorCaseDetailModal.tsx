import React, { useState } from 'react';
import {
  X,
  Building,
  User,
  Phone,
  Mail,
  MapPin,
  Calendar,
  Clock,
  FileText,
  CheckCircle2,
  Eye,
  ShieldCheck,
  MessageSquare,
  Lock,
  ExternalLink,
  Copy,
  Check,
  Compass,
  Maximize2,
  AlertCircle,
  FileCheck,
  Route,
  RotateCcw,
} from 'lucide-react';
import {
  ValuationApplication,
  UserProfile,
  VendorAssignment,
  ApplicationDocument,
  CollateralEntry,
} from '../../types';
import { getAssignmentRequestId } from '../../utils/statusHelpers';
import { AgencyRequestJourneyModal } from '../Modals/AgencyRequestJourneyModal';

interface VendorCaseDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  application: ValuationApplication | null;
  currentUser: UserProfile | null;
  collateralId?: string;
  assignmentId?: string;
  onPreviewDoc?: (doc: ApplicationDocument) => void;
  onOpenVendorAction?: (
    app: ValuationApplication,
    actionType: 'ACKNOWLEDGE' | 'SCHEDULE_INSPECTION' | 'SUBMIT_VALUATION',
    assignmentId?: string,
    collateralId?: string
  ) => void;
  onOpenQueryModal?: (app: ValuationApplication) => void;
  readOnly?: boolean;
}

export const VendorCaseDetailModal: React.FC<VendorCaseDetailModalProps> = ({
  isOpen,
  onClose,
  application,
  currentUser,
  collateralId,
  assignmentId,
  onPreviewDoc,
  onOpenVendorAction,
  onOpenQueryModal,
  readOnly = false,
}) => {
  const [copiedPhone, setCopiedPhone] = useState(false);
  const [isJourneyModalOpen, setIsJourneyModalOpen] = useState(false);

  if (!isOpen || !application) return null;

  // 1. Resolve Target Collateral
  const primaryColId = application.collateralId || 'COL-001';
  const allColls: CollateralEntry[] =
    application.collateralsList && application.collateralsList.length > 0
      ? application.collateralsList
      : application.collaterals && application.collaterals.length > 0
      ? application.collaterals
      : [
          {
            collateralId: primaryColId,
            collateralNumber: application.collateralNumber || primaryColId,
            propertyType: application.collateral?.propertyType || 'Residential Property',
            propertyAddress: application.collateral?.propertyAddress || '',
            city: application.collateral?.city || '',
            carpetAreaSqFt: application.collateral?.carpetAreaSqFt,
            builtUpAreaSqFt: application.collateral?.builtUpAreaSqFt,
            financials: application.collateral?.financials,
            status: 'ACTIVE',
            isCancelled: false,
          },
        ];

  const targetCollateral =
    (collateralId && allColls.find((c) => c.collateralId === collateralId)) ||
    allColls[0];

  const targetColId = targetCollateral?.collateralId || primaryColId;

  // 2. Resolve Target Assignment for Current Vendor Agency
  const allAssignments: VendorAssignment[] = [];
  const seenAsg = new Set<string>();
  const addAsg = (v?: VendorAssignment, cId?: string) => {
    if (!v) return;
    const effColId = v.collateralId || cId || targetColId;
    const k = v.assignmentId || `${v.parentVendorId}-${effColId}`;
    if (!seenAsg.has(k)) {
      seenAsg.add(k);
      allAssignments.push({ ...v, collateralId: effColId });
    }
  };

  (application.assignedVendors || []).forEach((v) => addAsg(v));
  if (application.vendor) addAsg(application.vendor);
  (application.collateralsList || []).forEach((col) => {
    (col.assignedVendors || []).forEach((v) => addAsg(v, col.collateralId));
  });
  (application.collaterals || []).forEach((col) => {
    (col.assignedVendors || []).forEach((v) => addAsg(v, col.collateralId));
  });

  const myAssignments = allAssignments.filter((v) => {
    if (!v) return false;
    if (currentUser?.parentVendorId && v.parentVendorId) {
      return currentUser.parentVendorId.trim().toUpperCase() === v.parentVendorId.trim().toUpperCase();
    }
    if (currentUser?.vendorChildId && v.vendorChildId) {
      return currentUser.vendorChildId.trim().toUpperCase() === v.vendorChildId.trim().toUpperCase();
    }
    const userAgency = (currentUser?.agencyName || '').trim().toLowerCase();
    const vAgency = (v.agencyName || '').trim().toLowerCase();
    const vName = (v.vendorName || '').trim().toLowerCase();
    if (
      userAgency &&
      userAgency !== 'valuation agency' &&
      userAgency !== 'pending allocation' &&
      userAgency !== 'empanelled valuer agency'
    ) {
      if (vAgency && vAgency === userAgency) return true;
      if (vName && vName === userAgency) return true;
    }
    return false;
  });

  const relevantAssignment: VendorAssignment =
    (assignmentId && myAssignments.find((v) => v.assignmentId === assignmentId || v.requestId === assignmentId)) ||
    (assignmentId && allAssignments.find((v) => v.assignmentId === assignmentId || v.requestId === assignmentId)) ||
    (collateralId && myAssignments.find((v) => v.collateralId === collateralId)) ||
    myAssignments[0] ||
    allAssignments[0] || {
      assignmentId: assignmentId || `ASG-${application.id}-1`,
      parentVendorId: currentUser?.parentVendorId || 'PVEN-CBRE-01',
      vendorName: currentUser?.agencyName || 'Empanelled Valuer Agency',
      agencyName: currentUser?.agencyName || 'Empanelled Valuer Agency',
      valuerName: currentUser?.name || 'Lead Valuer',
      valuerContact: currentUser?.phone || '+91 98410 77219',
      valuerEmail: currentUser?.email || 'valuer@agency.in',
      assignedDate: application.createdAt || 'Today',
      slaTargetHours: 24,
      slaDeadline: '24-48 Hours',
      vendorStatus: 'Assigned',
      vendorFee: 7500,
      collateralId: targetColId,
    };

  const isReopened = Boolean(
    relevantAssignment.vendorStatus !== 'Report Submitted' &&
    relevantAssignment.vendorStatus !== 'Accepted' &&
    relevantAssignment.vendorStatus !== 'Valuation Accepted' &&
    relevantAssignment.revisionStatus !== 'Submitted' &&
    relevantAssignment.revisionStatus !== 'Closed' &&
    !Boolean((relevantAssignment as any).reopenResolved) &&
    (
      relevantAssignment.isReopened ||
      relevantAssignment.revisionStatus === 'Reopened' ||
      relevantAssignment.vendorStatus === 'Reopened' ||
      relevantAssignment.vendorStatus === 'Revision Requested' ||
      relevantAssignment.revisionRequested ||
      relevantAssignment.reopenDetails
    )
  );

  const isUnacknowledged = !isReopened && relevantAssignment.vendorStatus === 'Assigned';
  const isReportDone =
    !isReopened &&
    (relevantAssignment.vendorStatus === 'Report Submitted' ||
      relevantAssignment.vendorStatus === 'Accepted' ||
      relevantAssignment.vendorStatus === 'Valuation Accepted' ||
      relevantAssignment.revisionStatus === 'Submitted' ||
      Boolean((relevantAssignment as any).reopenResolved));
  const hasVisit = !!relevantAssignment.inspectionDate;

  // 3. Filter Documents to strictly Property & Valuation relevant technical docs
  // Hide internal bank credit memos, loan sanction letters, applicant salary slips/ITRs/CIBIL
  const allowedDocCategories = [
    'Ownership Title Deed',
    'Sanction Plan',
    'Tax Receipt',
    'Property Tax Receipt',
    'Municipal Approved Layout',
    'Layout Plan',
    'Floor Plan',
    'Sale Deed',
    'Khata Certificate',
    'Mutation Extract',
    'Site Photographs',
    'Utility Bill',
    'Building Plan Approval',
    'Title Document',
    'Property Documents',
    'Other',
  ];

  const vendorVisibleDocs = (application.documents || []).filter((doc) => {
    // Collateral association: match this collateral or 'ALL'
    const matchesCol =
      !doc.collateralId ||
      doc.collateralId === 'ALL' ||
      doc.collateralId === targetColId;

    if (!matchesCol) return false;

    // Filter out internal bank confidential credit and income docs
    const lowerTitle = (doc.title || '').toLowerCase();
    const lowerCategory = (doc.category || '').toLowerCase();

    const isConfidentialFinancial =
      lowerTitle.includes('cibil') ||
      lowerTitle.includes('credit memo') ||
      lowerTitle.includes('cam') ||
      lowerTitle.includes('salary') ||
      lowerTitle.includes('payslip') ||
      lowerTitle.includes('bank statement') ||
      lowerTitle.includes('itr') ||
      lowerTitle.includes('sanction letter') ||
      lowerTitle.includes('income tax') ||
      lowerCategory.includes('income') ||
      lowerCategory.includes('cibil') ||
      lowerCategory.includes('financial');

    if (isConfidentialFinancial) return false;

    return true;
  });

  const handleCopyPhone = () => {
    if (application.customer?.mobile) {
      navigator.clipboard.writeText(application.customer.mobile);
      setCopiedPhone(true);
      setTimeout(() => setCopiedPhone(false), 2000);
    }
  };

  const reqId = getAssignmentRequestId(relevantAssignment, application.id);

  const handlePrintInspectionDocket = () => {
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    const printDoc = iframe.contentWindow?.document;
    if (!printDoc) return;

    printDoc.open();
    printDoc.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Site Inspection Docket - ${application.id} - ${reqId}</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; padding: 24px; color: #1e293b; line-height: 1.5; font-size: 13px; }
            .header { display: flex; justify-content: space-between; border-bottom: 2px solid #e2e8f0; padding-bottom: 12px; margin-bottom: 16px; }
            .badge { display: inline-block; padding: 3px 8px; border-radius: 4px; font-weight: bold; font-size: 11px; background: #f1f5f9; color: #334155; }
            .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 16px; }
            .card { border: 1px solid #cbd5e1; border-radius: 6px; padding: 12px; background: #fff; }
            .card h4 { margin: 0 0 8px 0; font-size: 12px; text-transform: uppercase; color: #475569; letter-spacing: 0.5px; }
            .row { display: flex; justify-content: space-between; margin-bottom: 4px; }
            .label { color: #64748b; font-size: 12px; }
            .val { font-weight: 600; color: #0f172a; text-align: right; }
            .footer { margin-top: 30px; border-top: 1px dashed #cbd5e1; padding-top: 10px; font-size: 11px; color: #64748b; text-align: center; }
          </style>
        </head>
        <body>
          <div class="header">
            <div>
              <h2 style="margin: 0; font-size: 18px; color: #0f172a;">Valuation Site Inspection Work Order</h2>
              <div style="font-size: 12px; color: #64748b; margin-top: 4px;">Assigned Agency: <strong>${currentUser?.agencyName || relevantAssignment.agencyName || 'Empanelled Valuer'}</strong></div>
            </div>
            <div style="text-align: right;">
              <span class="badge" style="background: #e0e7ff; color: #3730a3;">Request ID: ${reqId}</span>
              <div style="font-size: 11px; color: #64748b; margin-top: 4px;">Case: ${application.id} • SLA Target: ${relevantAssignment.slaDeadline || '24-48 Hours'}</div>
            </div>
          </div>

          <div class="grid">
            <div class="card">
              <h4>Customer & Site Access Contact</h4>
              <div class="row"><span class="label">Borrower Name:</span><span class="val">${application.customer?.name || 'N/A'}</span></div>
              <div class="row"><span class="label">Contact Mobile:</span><span class="val">${application.customer?.mobile || 'N/A'}</span></div>
              <div class="row"><span class="label">Sourcing Branch:</span><span class="val">${application.loan?.branchName || 'Main Branch'}</span></div>
              <div class="row"><span class="label">Service Location:</span><span class="val">${targetCollateral?.city || application.collateral?.city || 'Raipur'}</span></div>
            </div>

            <div class="card">
              <h4>Inspection Schedule</h4>
              <div class="row"><span class="label">Scheduled Date:</span><span class="val">${relevantAssignment.inspectionDate || 'Pending Booking'}</span></div>
              <div class="row"><span class="label">Time Slot:</span><span class="val">${relevantAssignment.inspectionTimeSlot || 'Standard Slot'}</span></div>
              <div class="row"><span class="label">Access Coordination:</span><span class="val">${relevantAssignment.scheduleNotes || 'Physical site access confirmed with borrower.'}</span></div>
            </div>
          </div>

          <div class="card" style="margin-bottom: 16px;">
            <h4>Target Collateral Security Details</h4>
            <div class="row"><span class="label">Security ID:</span><span class="val">${targetCollateral.collateralNumber || targetCollateral.collateralId}</span></div>
            <div class="row"><span class="label">Property Type:</span><span class="val">${targetCollateral.propertyType}</span></div>
            <div class="row"><span class="label">Site Address:</span><span class="val">${targetCollateral.propertyAddress || 'Address on record'}</span></div>
            <div class="row"><span class="label">City & Pin:</span><span class="val">${targetCollateral.city || ''}</span></div>
            <div class="row"><span class="label">Carpet Area:</span><span class="val">${targetCollateral.carpetAreaSqFt ? targetCollateral.carpetAreaSqFt + ' Sq.Ft.' : 'As per deed'}</span></div>
            <div class="row"><span class="label">Built-up Area:</span><span class="val">${targetCollateral.builtUpAreaSqFt ? targetCollateral.builtUpAreaSqFt + ' Sq.Ft.' : 'As per deed'}</span></div>
          </div>

          <div class="footer">
            CONFIDENTIAL VALUATION DOCKET • Strictly for authorized inspection use by assigned valuer. Unique Request ID: ${reqId}
          </div>
        </body>
      </html>
    `);
    printDoc.close();
    setTimeout(() => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } catch (err) {
        console.error('Print error:', err);
      } finally {
        setTimeout(() => {
          if (document.body.contains(iframe)) {
            document.body.removeChild(iframe);
          }
        }, 1500);
      }
    }, 300);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl max-w-3xl w-full border border-slate-200 overflow-hidden flex flex-col max-h-[92vh] shadow-2xl">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono text-xs font-bold text-sky-800 bg-sky-100 px-2.5 py-0.5 rounded border border-sky-300 inline-flex items-center gap-1">
                <Route className="w-3 h-3 text-sky-600" />
                <span>Request ID: <strong>{reqId}</strong></span>
              </span>
              <span className="font-mono text-xs font-bold text-blue-800 bg-blue-100 px-2 py-0.5 rounded border border-blue-200">
                {application.id}
              </span>
              <span className="font-mono text-xs font-bold text-purple-800 bg-purple-100 px-2 py-0.5 rounded border border-purple-200">
                Security: {targetCollateral.collateralNumber || targetCollateral.collateralId}
              </span>
              <span className="text-[11px] font-semibold text-slate-500 bg-slate-200/70 px-2 py-0.5 rounded">
                Ref: {application.loan?.caseReferenceNumber || application.loan?.loanAppNo || 'LON-FILE'}
              </span>
            </div>
            <h2 className="text-base font-bold text-slate-900 mt-1 flex items-center gap-2">
              <span>Valuation Case Access Detail</span>
              <span className="text-xs font-semibold text-slate-500 font-normal">
                (Vendor Restricted Scope)
              </span>
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsJourneyModalOpen(true)}
              className="px-2.5 py-1.5 bg-sky-600 hover:bg-sky-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
              title="Track Complete End-to-End Request Journey"
            >
              <Route className="w-3.5 h-3.5" />
              <span>Track Journey</span>
            </button>
            <button
              type="button"
              onClick={handlePrintInspectionDocket}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-200 transition-colors cursor-pointer"
              title="Print Inspection Docket / Work Order"
            >
              <ExternalLink className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200 transition-colors cursor-pointer"
              title="Close window"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-5 overflow-y-auto space-y-4 flex-1 text-xs">
          {/* Status & SLA Bar */}
          <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="text-slate-500 font-medium">Assignment Status:</span>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold border ${
                  isReportDone
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : isUnacknowledged
                    ? 'bg-amber-50 text-amber-900 border-amber-300'
                    : 'bg-blue-50 text-blue-800 border-blue-200'
                }`}
              >
                {isReportDone ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                ) : isUnacknowledged ? (
                  <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
                ) : (
                  <Clock className="w-3.5 h-3.5 text-blue-600" />
                )}
                <span>
                  {isUnacknowledged
                    ? 'Awaiting Mandate Acknowledgment'
                    : relevantAssignment.vendorStatus}
                </span>
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-slate-500 font-medium">SLA Target:</span>
              <span className="inline-flex items-center gap-1 font-bold text-slate-800 bg-white px-2 py-0.5 rounded border border-slate-200">
                <Clock className="w-3 h-3 text-slate-500" />
                <span>{relevantAssignment.slaDeadline || '24-48 Hours'}</span>
              </span>
            </div>
          </div>

          {/* Reopen Cycle & Revision Details Banner */}
          {isReopened && (() => {
            const activeCycle = relevantAssignment.cycleNumber || application.cycleNumber || 2;
            const targetVersion = `V${activeCycle}`;
            const prevVersion = `V${Math.max(1, activeCycle - 1)}`;

            return (
              <div className="bg-amber-50 border-2 border-amber-300 rounded-xl p-4 space-y-2 text-xs shadow-2xs">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-md bg-amber-600 text-white flex items-center justify-center font-bold">
                      <RotateCcw className="w-3.5 h-3.5" />
                    </span>
                    <h4 className="font-bold text-amber-950 text-xs">
                      Reopened Mandate · Processing Cycle {activeCycle}
                    </h4>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded bg-indigo-100 text-indigo-900 border border-indigo-200">
                      Target Version: {targetVersion} (Supercedes {prevVersion})
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-300">
                      Direct Action Enabled
                    </span>
                  </div>
                </div>

                {(relevantAssignment.reopenDetails?.reasonCategory || (relevantAssignment as any).revisionReasonCategory) && (
                  <div className="text-xs text-amber-950">
                    <span className="font-bold">Reopen Reason:</span>{' '}
                    <span className="font-semibold text-amber-900">
                      {relevantAssignment.reopenDetails?.reasonCategory || (relevantAssignment as any).revisionReasonCategory}
                    </span>
                  </div>
                )}

                {(relevantAssignment.reopenDetails?.remarks || (relevantAssignment as any).revisionRemarks) && (
                  <p className="text-xs text-amber-900 bg-white/80 p-2.5 rounded-lg border border-amber-200 leading-relaxed italic">
                    "{relevantAssignment.reopenDetails?.remarks || (relevantAssignment as any).revisionRemarks}"
                  </p>
                )}

                <div className="flex items-center justify-between text-[11px] text-amber-800 pt-0.5 border-t border-amber-200/60">
                  <span>
                    Returned by: <strong>{relevantAssignment.reopenDetails?.reopenedBy || (relevantAssignment as any).reopenedBy || 'Bank Credit Reviewer'}</strong>
                  </span>
                  <span>
                    Timestamp: {relevantAssignment.reopenDetails?.reopenedAt || (relevantAssignment as any).reopenedAt || 'Recently'}
                  </span>
                </div>
              </div>
            );
          })()}

          {/* Section 1: Limited Relevant Customer & Site Contact Details */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5 mb-3">
              <div className="flex items-center gap-2 font-bold text-slate-800 text-xs">
                <User className="w-4 h-4 text-purple-600" />
                <span>Customer & Site Contact Information</span>
              </div>
              <span className="text-[10px] text-slate-400 italic">
                Only relevant borrower contact details shown for physical inspection
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-100">
                <span className="text-[10px] text-slate-500 uppercase font-semibold block">
                  Borrower / Customer Name
                </span>
                <span className="text-xs font-bold text-slate-900 mt-0.5 block">
                  {application.customer?.name || 'Customer on record'}
                </span>
              </div>

              <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-100">
                <span className="text-[10px] text-slate-500 uppercase font-semibold block">
                  Contact Mobile Number
                </span>
                <div className="flex items-center justify-between gap-1 mt-0.5">
                  <span className="text-xs font-bold font-mono text-purple-700">
                    {application.customer?.mobile || 'Not available'}
                  </span>
                  {application.customer?.mobile && (
                    <button
                      type="button"
                      onClick={handleCopyPhone}
                      className="p-1 hover:bg-slate-200 rounded text-slate-500 transition-colors cursor-pointer"
                      title="Copy mobile number"
                    >
                      {copiedPhone ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  )}
                </div>
              </div>

              <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-100">
                <span className="text-[10px] text-slate-500 uppercase font-semibold block">
                  Email Address
                </span>
                <span className="text-xs font-medium text-slate-700 mt-0.5 block truncate" title={application.customer?.email}>
                  {application.customer?.email || 'N/A'}
                </span>
              </div>

              <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-100">
                <span className="text-[10px] text-slate-500 uppercase font-semibold block">
                  Sourcing Bank Branch
                </span>
                <span className="text-xs font-semibold text-slate-800 mt-0.5 block">
                  {application.loan?.branchName || 'Main Branch'}
                </span>
              </div>

              <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-100">
                <span className="text-[10px] text-slate-500 uppercase font-semibold block">
                  Assigned Servicing Location
                </span>
                <span className="text-xs font-semibold text-slate-800 mt-0.5 block">
                  {targetCollateral.city || application.collateral?.city || 'Raipur'}
                </span>
              </div>

              <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-100">
                <span className="text-[10px] text-slate-500 uppercase font-semibold block">
                  Site Occupancy / Keyholder
                </span>
                <span className="text-xs font-medium text-slate-700 mt-0.5 block">
                  Owner / Occupant confirmed
                </span>
              </div>
            </div>
          </div>

          {/* Section 2: Assigned Property & Collateral Details */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5 mb-3">
              <div className="flex items-center gap-2 font-bold text-slate-800 text-xs">
                <Building className="w-4 h-4 text-purple-600" />
                <span>Assigned Security & Physical Property Specifications</span>
              </div>
              <span className="text-[10px] font-mono text-purple-700 bg-purple-50 px-2 py-0.5 rounded border border-purple-200">
                {targetCollateral.collateralNumber || targetCollateral.collateralId}
              </span>
            </div>

            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-100">
                  <span className="text-[10px] text-slate-500 uppercase font-semibold block">
                    Property Type
                  </span>
                  <span className="text-xs font-bold text-slate-900 mt-0.5 block">
                    {targetCollateral.propertyType}
                  </span>
                </div>

                <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-100">
                  <span className="text-[10px] text-slate-500 uppercase font-semibold block">
                    Service Tier
                  </span>
                  <span className="text-xs font-bold text-indigo-700 mt-0.5 block truncate" title={targetCollateral.serviceTierName || targetCollateral.serviceTierCode}>
                    {targetCollateral.serviceTierName || targetCollateral.serviceTierCode || 'Tier 1 Standard'}
                  </span>
                </div>

                <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-100">
                  <span className="text-[10px] text-slate-500 uppercase font-semibold block">
                    Assessed Carpet Area
                  </span>
                  <span className="text-xs font-bold text-slate-900 mt-0.5 block">
                    {targetCollateral.carpetAreaSqFt
                      ? `${targetCollateral.carpetAreaSqFt.toLocaleString('en-IN')} Sq.Ft.`
                      : 'As per inspected site deed'}
                  </span>
                </div>

                <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-100">
                  <span className="text-[10px] text-slate-500 uppercase font-semibold block">
                    Built-up / Super Area
                  </span>
                  <span className="text-xs font-bold text-slate-900 mt-0.5 block">
                    {targetCollateral.builtUpAreaSqFt
                      ? `${targetCollateral.builtUpAreaSqFt.toLocaleString('en-IN')} Sq.Ft.`
                      : 'As per approved sanction plan'}
                  </span>
                </div>
              </div>

              {/* Physical Site Address */}
              <div className="p-3 bg-purple-50/50 rounded-lg border border-purple-100 flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-purple-600 shrink-0 mt-0.5" />
                <div>
                  <span className="text-[11px] font-bold text-purple-950 uppercase block">
                    Physical Site Address for Valuation Survey
                  </span>
                  <p className="text-xs font-medium text-slate-800 mt-0.5 leading-relaxed">
                    {targetCollateral.propertyAddress || 'Address on record'}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    City: <strong>{targetCollateral.city || 'Raipur'}</strong>
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Section 3: Site Inspection Schedule & Coordination */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5 mb-3">
              <div className="flex items-center gap-2 font-bold text-slate-800 text-xs">
                <Calendar className="w-4 h-4 text-purple-600" />
                <span>Site Inspection Schedule</span>
              </div>
              <span className="text-[10px] text-slate-500 font-medium">
                Mandate Visit Window
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-100">
                <span className="text-[10px] text-slate-500 uppercase font-semibold block">
                  Scheduled Inspection Date
                </span>
                <span className="text-xs font-bold text-slate-900 mt-0.5 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-purple-600" />
                  <span>{relevantAssignment.inspectionDate || 'Not yet scheduled'}</span>
                </span>
              </div>

              <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-100">
                <span className="text-[10px] text-slate-500 uppercase font-semibold block">
                  Time Slot
                </span>
                <span className="text-xs font-bold text-slate-900 mt-0.5 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-purple-600" />
                  <span>{relevantAssignment.inspectionTimeSlot || 'Afternoon Slot'}</span>
                </span>
              </div>
            </div>

            {relevantAssignment.scheduleNotes && (
              <div className="mt-3 p-2.5 bg-slate-50 rounded-lg border border-slate-100 text-xs">
                <span className="text-[10px] text-slate-500 uppercase font-semibold block mb-0.5">
                  Site Access & Coordination Notes:
                </span>
                <p className="text-slate-700 italic">
                  "{relevantAssignment.scheduleNotes}"
                </p>
              </div>
            )}
          </div>

          {/* Section 4: Relevant Property Documents (Technical & Title) */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5 mb-3">
              <div className="flex items-center gap-2 font-bold text-slate-800 text-xs">
                <FileText className="w-4 h-4 text-purple-600" />
                <span>Relevant Property Documents ({vendorVisibleDocs.length})</span>
              </div>
              <span className="text-[10px] text-slate-400">
                Title deeds & sanction plans for physical valuation
              </span>
            </div>

            {vendorVisibleDocs.length === 0 ? (
              <div className="p-4 text-center text-slate-400 bg-slate-50 rounded-lg">
                No technical property documents uploaded yet for this security.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {vendorVisibleDocs.map((doc) => (
                  <div
                    key={doc.id}
                    className="py-2.5 flex items-center justify-between gap-3 hover:bg-slate-50 px-2 rounded-lg transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-7 h-7 rounded-lg bg-purple-50 text-purple-700 flex items-center justify-center shrink-0 border border-purple-200">
                        <FileText className="w-3.5 h-3.5" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-800 truncate" title={doc.title}>
                          {doc.title}
                        </div>
                        <div className="text-[10px] text-slate-400 flex items-center gap-2 mt-0.5">
                          <span>{doc.category}</span>
                          <span>•</span>
                          <span className="font-mono">{doc.fileType || 'PDF'}</span>
                        </div>
                      </div>
                    </div>

                    {onPreviewDoc && (
                      <button
                        type="button"
                        onClick={() => onPreviewDoc(doc)}
                        className="px-2.5 py-1 text-xs font-semibold text-purple-700 bg-purple-50 hover:bg-purple-100 border border-purple-200 rounded-lg flex items-center gap-1 shrink-0 transition-colors cursor-pointer"
                        title="Preview Document"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Preview</span>
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            {!readOnly && onOpenQueryModal && (
              <button
                type="button"
                disabled={isUnacknowledged}
                onClick={() => onOpenQueryModal(application)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                  isUnacknowledged
                    ? 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed opacity-60'
                    : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 cursor-pointer shadow-2xs'
                }`}
                title={
                  isUnacknowledged
                    ? 'Acknowledge mandate first to unlock queries'
                    : 'Open Clarifications with Bank Desk'
                }
              >
                {isUnacknowledged ? (
                  <Lock className="w-3.5 h-3.5 text-slate-400" />
                ) : (
                  <MessageSquare className="w-3.5 h-3.5 text-purple-600" />
                )}
                <span>Queries ({application.queries?.length || 0})</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              Close
            </button>

            {!readOnly && onOpenVendorAction && (
              <>
                {isUnacknowledged && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenVendorAction(application, 'ACKNOWLEDGE', relevantAssignment.assignmentId, targetColId);
                    }}
                    className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Acknowledge Mandate</span>
                  </button>
                )}

                {!isUnacknowledged && !isReportDone && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenVendorAction(application, 'SCHEDULE_INSPECTION', relevantAssignment.assignmentId, targetColId);
                      }}
                      className="px-3 py-1.5 bg-purple-50 hover:bg-purple-100 text-purple-800 border border-purple-200 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
                    >
                      <Calendar className="w-3.5 h-3.5 text-purple-600" />
                      <span>{hasVisit ? 'Reschedule Visit' : 'Schedule Visit'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenVendorAction(application, 'SUBMIT_VALUATION', relevantAssignment.assignmentId, targetColId);
                      }}
                      className={`px-3.5 py-1.5 text-xs font-bold rounded-lg shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                        isReopened
                          ? 'bg-amber-600 hover:bg-amber-700 text-white ring-2 ring-amber-300'
                          : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                      }`}
                    >
                      {isReopened ? <RotateCcw className="w-3.5 h-3.5" /> : <FileCheck className="w-3.5 h-3.5" />}
                      <span>{isReopened ? 'Submit Revised Valuation' : 'Submit Valuation'}</span>
                    </button>
                  </>
                )}

                {isReportDone && (
                  <span className="px-3 py-1.5 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-lg text-xs font-bold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Valuation Report Submitted</span>
                  </span>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Complete Agency Request Journey Tracking Modal */}
      {isJourneyModalOpen && (
        <AgencyRequestJourneyModal
          isOpen={isJourneyModalOpen}
          onClose={() => setIsJourneyModalOpen(false)}
          assignment={relevantAssignment}
          application={application}
          collateral={targetCollateral}
        />
      )}
    </div>
  );
};
