import React, { useState, useMemo } from 'react';
import {
  X,
  Calendar,
  Clock,
  ShieldCheck,
  CheckCircle2,
  FileCheck,
  AlertTriangle,
  Lock,
  Compass,
  Car,
  MapPin,
  Sparkles,
  RotateCcw,
} from 'lucide-react';
import {
  ValuationApplication,
  ValuationReportAssessment,
  UserProfile,
  VendorAssignment,
  ParentVendor,
} from '../../types';

interface VendorActionModalProps {
  application: ValuationApplication | null;
  currentUser: UserProfile | null;
  vendors?: ParentVendor[];
  actionType: 'ACKNOWLEDGE' | 'SCHEDULE_INSPECTION' | 'SUBMIT_VALUATION' | null;
  isOpen: boolean;
  onClose: () => void;
  assignmentId?: string;
  collateralId?: string;
  onConfirmAcknowledge: (
    appId: string,
    assignmentId: string,
    inspectionDate: string,
    inspectionTimeSlot: string,
    notes: string,
    collateralId?: string
  ) => void;
  onConfirmSchedule: (
    appId: string,
    assignmentId: string,
    date: string,
    timeSlot: string,
    notes: string,
    collateralId?: string
  ) => void;
  onConfirmSubmitValuation: (
    appId: string,
    assignmentId: string,
    assessment: ValuationReportAssessment,
    reportFileName: string,
    collateralId?: string
  ) => void;
}

export const VendorActionModal: React.FC<VendorActionModalProps> = ({
  application,
  currentUser,
  vendors = [],
  actionType,
  isOpen,
  onClose,
  assignmentId,
  collateralId,
  onConfirmAcknowledge,
  onConfirmSchedule,
  onConfirmSubmitValuation,
}) => {
  // Gather all assignments from application level AND all collaterals
  const allAssignments: VendorAssignment[] = useMemo(() => {
    const list: VendorAssignment[] = [];
    const seen = new Set<string>();

    const add = (v?: VendorAssignment, colId?: string) => {
      if (!v) return;
      const effectiveColId = v.collateralId || colId;
      const key = v.assignmentId || `${v.parentVendorId}-${effectiveColId}`;
      if (!seen.has(key)) {
        seen.add(key);
        list.push({ ...v, collateralId: effectiveColId });
      }
    };

    (application?.assignedVendors || []).forEach((v) => add(v));
    if (application?.vendor) add(application.vendor);

    (application?.collateralsList || []).forEach((col) => {
      (col.assignedVendors || []).forEach((v) => add(v, col.collateralId));
    });
    (application?.collaterals || []).forEach((col) => {
      (col.assignedVendors || []).forEach((v) => add(v, col.collateralId));
    });

    return list;
  }, [application]);

  // Filter this vendor's assignments for this application
  const myAssignments = allAssignments.filter((v) => {
    if (!v) return false;
    if (currentUser?.parentVendorId && v.parentVendorId) {
      if (currentUser.parentVendorId.trim().toUpperCase() === v.parentVendorId.trim().toUpperCase()) return true;
    }
    if (currentUser?.vendorChildId && v.vendorChildId) {
      if (currentUser.vendorChildId.trim().toUpperCase() === v.vendorChildId.trim().toUpperCase()) return true;
    }
    const userAgency = (currentUser?.agencyName || '').trim().toLowerCase();
    const vAgency = (v.agencyName || '').trim().toLowerCase();
    const vName = (v.vendorName || '').trim().toLowerCase();
    if (userAgency && userAgency !== 'valuation agency' && userAgency !== 'pending allocation') {
      if (vAgency && (vAgency === userAgency || vAgency.includes(userAgency) || userAgency.includes(vAgency))) return true;
      if (vName && (vName === userAgency || vName.includes(userAgency) || userAgency.includes(vName))) return true;
    }
    return false;
  });

  const relevantAssignment: VendorAssignment =
    (assignmentId && myAssignments.find((v) => v.assignmentId === assignmentId || v.requestId === assignmentId)) ||
    (assignmentId && allAssignments.find((v) => v.assignmentId === assignmentId || v.requestId === assignmentId)) ||
    (collateralId && myAssignments.find((v) => v.collateralId === collateralId)) ||
    myAssignments[0] ||
    allAssignments[0] || {
      assignmentId: assignmentId || `ASG-${application?.id || 'APP'}-${collateralId || '1'}`,
      parentVendorId: currentUser?.parentVendorId || 'PVEN-CBRE-01',
      vendorName: currentUser?.agencyName || 'CBRE South Asia',
      agencyName: currentUser?.agencyName || 'CBRE South Asia',
      valuerName: currentUser?.name || 'Lead Valuer',
      valuerContact: currentUser?.phone || '+91 98410 77219',
      valuerEmail: currentUser?.email || 'valuer@agency.in',
      assignedDate: application?.createdAt || 'Today',
      slaTargetHours: 24,
      slaDeadline: '24 Hours',
      vendorStatus: 'Assigned',
      vendorFee: 7500,
      collateralId: collateralId || 'COL-001',
    };

  const targetCollateralId =
    relevantAssignment.collateralId || collateralId || application?.collateralId || 'COL-001';

  const allColls =
    application?.collateralsList && application.collateralsList.length > 0
      ? application.collateralsList
      : application?.collaterals && application.collaterals.length > 0
      ? application.collaterals
      : application?.collateral
      ? [application.collateral]
      : [];

  const targetCol =
    allColls.find((c) => c.collateralId === targetCollateralId) ||
    allColls[0] ||
    application?.collateral ||
    ({} as any);

  const agencyVendorId = relevantAssignment.parentVendorId;

  // Check if this case or assignment is reopened and awaiting revised submission
  const isReopenedCase = Boolean(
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

  // For reopened cases: No query response needed, direct action permitted!
  const blockingQuery = isReopenedCase
    ? null
    : (application?.queries || []).find((q) => {
        const isForThisAgency =
          !q.targetVendorId ||
          q.targetVendorId === 'ALL' ||
          q.targetVendorId === agencyVendorId ||
          q.vendorId === agencyVendorId ||
          q.raisingVendorId === agencyVendorId;
        return (
          isForThisAgency &&
          (q.status === 'Open' || q.status === 'Query Raised' || q.status === 'Query Reverted')
        );
      });

  // Rule: For new request without acknowledge no action will be allowed (EXCEPT for reopened cases)
  const isUnacknowledged = !isReopenedCase && relevantAssignment.vendorStatus === 'Assigned';
  const effectiveActionType = isUnacknowledged ? 'ACKNOWLEDGE' : actionType;

  const defaultFmv =
    targetCol?.financials?.fairMarketValue ||
    (targetCol as any)?.estimatedFmv ||
    application?.collateral?.financials?.fairMarketValue ||
    18000000;
  const defaultCarpetArea =
    targetCol?.carpetAreaSqFt || application?.collateral?.carpetAreaSqFt || 1800;

  // Schedule Inspection State
  const [inspectionDate, setInspectionDate] = useState(
    new Date(Date.now() + 24 * 3600 * 1000).toISOString().split('T')[0]
  );
  const [inspectionTimeSlot, setInspectionTimeSlot] = useState('Afternoon (02:00 PM - 04:00 PM)');
  const [scheduleNotes, setScheduleNotes] = useState('Customer contacted. Physical site access confirmed.');

  // Valuation Assessment State
  const [fmv, setFmv] = useState<number>(defaultFmv);
  const [realizable, setRealizable] = useState<number>(Math.round(defaultFmv * 0.9));
  const [distress, setDistress] = useState<number>(Math.round(defaultFmv * 0.8));
  const [guidanceValue, setGuidanceValue] = useState<number>(Math.round(defaultFmv * 0.65));
  const [landValue, setLandValue] = useState<number>(
    Math.round(defaultFmv * 0.6)
  );
  const [constructionValue, setConstructionValue] = useState<number>(
    Math.round(defaultFmv * 0.4)
  );
  const [depreciation, setDepreciation] = useState<number>(500000);
  const [residualAge, setResidualAge] = useState<number>(55);
  const [assessedCarpetArea, setAssessedCarpetArea] = useState<number>(
    defaultCarpetArea
  );
  const [boundariesMatch, setBoundariesMatch] = useState(true);
  const [violationsNoted, setViolationsNoted] = useState(false);
  const [violationDetails, setViolationDetails] = useState('');
  const [marketability, setMarketability] = useState<'High' | 'Good' | 'Fair' | 'Poor'>('High');
  const [recommendation, setRecommendation] = useState(
    `The security (${targetCol?.propertyType || 'Property'} at ${targetCol?.propertyAddress || targetCol?.city || 'site location'}) is situated in an established sector with excellent road connectivity. Title and physical boundaries match surveyed deed plan.`
  );
  const [reportFileName, setReportFileName] = useState(
    `Valuation_Report_${currentUser?.agencyName?.split(' ')[0] || 'Agency'}_${application?.id || 'APP'}_${targetCollateralId}.pdf`
  );

  // Agency Geo Limit & Outstation Configuration
  const matchedVendor =
    vendors.find((v) => v.parentVendorId === relevantAssignment.parentVendorId) ||
    vendors.find((v) => v.parentVendorId === currentUser?.parentVendorId) ||
    null;

  const serviceGeoLimit =
    matchedVendor?.serviceGeoLimitKm ??
    relevantAssignment.serviceGeoLimitKm ??
    25;

  const outstationRate =
    matchedVendor?.outstationRatePerKm ??
    20;

  const outstationBase =
    matchedVendor?.outstationBaseAllowance ??
    0;

  const [actualDistanceKm, setActualDistanceKm] = useState<number>(
    relevantAssignment.actualDistanceKm ??
    relevantAssignment.actualPropertyDistanceKm ??
    relevantAssignment.valuationAssessment?.actualDistanceKm ??
    relevantAssignment.valuationAssessment?.actualPropertyDistanceKm ??
    (targetCol as any)?.actualDistanceKm ??
    (targetCol as any)?.actualPropertyDistanceKm ??
    18
  );

  const excessDistanceKm = Math.max(0, (actualDistanceKm || 0) - serviceGeoLimit);
  const isOutstation = excessDistanceKm > 0;
  const calculatedOutstationCharge = isOutstation
    ? outstationBase + excessDistanceKm * outstationRate
    : 0;

  const handleAcknowledgeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!application) return;
    onConfirmAcknowledge(
      application.id,
      relevantAssignment.assignmentId,
      inspectionDate,
      inspectionTimeSlot,
      scheduleNotes,
      targetCollateralId
    );
    onClose();
  };

  const handleSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!application) return;
    onConfirmSchedule(
      application.id,
      relevantAssignment.assignmentId,
      inspectionDate,
      inspectionTimeSlot,
      scheduleNotes,
      targetCollateralId
    );
    onClose();
  };

  const handleSubmitValuation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!application) return;
    const ratePerSqFt = Math.round(fmv / (assessedCarpetArea || 1));
    const nowTimeStr = new Date().toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });

    const assessment: ValuationReportAssessment = {
      fairMarketValue: Number(fmv),
      realizableValue: Number(realizable),
      distressValue: Number(distress),
      governmentGuidanceValue: Number(guidanceValue),
      ratePerSqFt,
      assessedCarpetAreaSqFt: Number(assessedCarpetArea),
      landValue: Number(landValue),
      constructionValue: Number(constructionValue),
      depreciationAmount: Number(depreciation),
      residualAgeYears: Number(residualAge),
      marketability,
      boundariesMatchDeed: boundariesMatch,
      violationsNoted,
      violationDetails: violationsNoted ? violationDetails : undefined,
      valuerRecommendation: recommendation,
      reportDocumentId: `DOC-${Date.now()}`,
      submittedAt: nowTimeStr,
      actualPropertyDistanceKm: Number(actualDistanceKm),
      actualDistanceKm: Number(actualDistanceKm),
      serviceGeoLimitKm: serviceGeoLimit,
      isOutstation,
      excessDistanceKm,
      outstationChargesCalculated: calculatedOutstationCharge,
    };

    onConfirmSubmitValuation(
      application.id,
      relevantAssignment.assignmentId,
      assessment,
      reportFileName,
      targetCollateralId
    );
    onClose();
  };

  if (!isOpen || !application || !actionType) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-xl max-w-xl w-full border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                {application?.id}
              </span>
              <span className="text-xs font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded border border-purple-200">
                Security: {targetCol?.collateralNumber || targetCol?.collateralId || 'COL-001'}
              </span>
              <span className="text-[11px] font-mono text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                Ref: {relevantAssignment.assignmentId}
              </span>
              <span className="text-xs text-slate-500 font-medium">• {application?.customer?.name || 'Customer'}</span>
            </div>
            <h3 className="text-sm font-bold text-slate-900 mt-1 flex items-center gap-2 flex-wrap">
              {effectiveActionType === 'ACKNOWLEDGE' && 'Acknowledge Mandate & Schedule Site Inspection'}
              {effectiveActionType === 'SCHEDULE_INSPECTION' && 'Schedule / Reschedule Site Inspection'}
              {effectiveActionType === 'SUBMIT_VALUATION' && (
                <>
                  <span>{isReopenedCase ? 'Submit Revised Valuation Report' : 'Submit Valuation Report'}</span>
                  {isReopenedCase && (
                    <span className="text-[10px] bg-amber-100 text-amber-800 border border-amber-300 px-2 py-0.5 rounded-full font-bold">
                      Reopened Case • Direct Action Enabled
                    </span>
                  )}
                </>
              )}
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Target: <strong>{targetCol?.propertyType || 'Property'}</strong> at {targetCol?.propertyAddress || targetCol?.city || 'Site'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* ACKNOWLEDGE WITH MANDATORY INSPECTION DATE */}
        {effectiveActionType === 'ACKNOWLEDGE' && (
          <form onSubmit={handleAcknowledgeSubmit} className="p-5 space-y-4">
            <div className="p-3.5 bg-blue-50 border border-blue-200 rounded-lg text-xs space-y-2">
              <p className="text-slate-700">
                Confirm receipt of the valuation assignment for{' '}
                <strong>{application?.customer?.name || 'Customer'}</strong> from <strong>{application?.loan?.branchName || 'Branch'}</strong>.
              </p>
              <div className="pt-2 border-t border-blue-200 text-slate-800 flex items-center justify-between">
                <div>
                  <span className="text-slate-500 block text-[11px]">SLA Target:</span>
                  <span className="font-semibold text-blue-900">24 Hours</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Scheduled Inspection Date <span className="text-rose-500">*</span>
                </label>
                <input
                  type="date"
                  required
                  value={inspectionDate}
                  onChange={(e) => setInspectionDate(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-medium text-slate-900 focus:outline-hidden focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Inspection Time Slot <span className="text-rose-500">*</span>
                </label>
                <select
                  value={inspectionTimeSlot}
                  onChange={(e) => setInspectionTimeSlot(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-hidden focus:border-blue-500 font-medium"
                >
                  <option value="Morning (09:30 AM - 12:30 PM)">Morning (09:30 AM - 12:30 PM)</option>
                  <option value="Afternoon (02:00 PM - 04:30 PM)">Afternoon (02:00 PM - 04:30 PM)</option>
                  <option value="Evening (04:30 PM - 06:30 PM)">Evening (04:30 PM - 06:30 PM)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Coordination & Access Notes</label>
              <textarea
                rows={2}
                value={scheduleNotes}
                onChange={(e) => setScheduleNotes(e.target.value)}
                placeholder="e.g. Borrower contacted. Physical site access confirmed with tenant/occupant."
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-hidden focus:border-blue-500 resize-none font-medium"
              />
            </div>

            <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Acknowledge & Schedule Inspection</span>
              </button>
            </div>
          </form>
        )}


        {/* SCHEDULE_INSPECTION */}
        {effectiveActionType === 'SCHEDULE_INSPECTION' && (
          <form onSubmit={handleSchedule} className="p-5 space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Inspection Date *</label>
              <input
                type="date"
                required
                value={inspectionDate}
                onChange={(e) => setInspectionDate(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-medium text-slate-900 focus:outline-hidden focus:border-purple-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Time Slot *</label>
              <select
                value={inspectionTimeSlot}
                onChange={(e) => setInspectionTimeSlot(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-hidden focus:border-purple-500 font-medium"
              >
                <option value="Morning (10:00 AM - 12:00 PM)">Morning (10:00 AM - 12:00 PM)</option>
                <option value="Afternoon (02:00 PM - 04:00 PM)">Afternoon (02:00 PM - 04:00 PM)</option>
                <option value="Evening (04:00 PM - 06:00 PM)">Evening (04:00 PM - 06:00 PM)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Coordination Remarks</label>
              <textarea
                rows={2}
                value={scheduleNotes}
                onChange={(e) => setScheduleNotes(e.target.value)}
                placeholder="Applicant contact notes, property access details..."
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-hidden focus:border-purple-500"
              />
            </div>

            <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs font-semibold text-white bg-purple-600 hover:bg-purple-700 rounded-lg flex items-center gap-1.5 cursor-pointer"
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Confirm Schedule</span>
              </button>
            </div>
          </form>
        )}

        {/* SUBMIT_VALUATION */}
        {effectiveActionType === 'SUBMIT_VALUATION' && (
          <form onSubmit={handleSubmitValuation} className="p-5 overflow-y-auto space-y-3.5 flex-1">
            {isReopenedCase && (() => {
              const activeCycle = relevantAssignment.cycleNumber || application?.cycleNumber || 2;
              const targetVersionLabel = `V${activeCycle}`;
              const previousVersionLabel = `V${Math.max(1, activeCycle - 1)}`;

              return (
                <div className="p-3 bg-amber-50 border border-amber-300 rounded-xl text-xs text-amber-950 space-y-1.5 shadow-2xs">
                  <div className="flex items-center justify-between gap-1 flex-wrap">
                    <span className="font-bold flex items-center gap-1.5 text-amber-900">
                      <RotateCcw className="w-3.5 h-3.5 text-amber-700" />
                      <span>Reopened Valuation Mandate · Cycle {activeCycle}</span>
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded bg-indigo-100 text-indigo-900 border border-indigo-200">
                        Generating {targetVersionLabel} (replaces {previousVersionLabel})
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-200 text-amber-900 border border-amber-300">
                        Direct Action Enabled
                      </span>
                    </div>
                  </div>
                  {(relevantAssignment.reopenDetails?.reasonCategory || (relevantAssignment as any).revisionReasonCategory) && (
                    <div className="text-[11px] text-amber-900 font-medium">
                      <strong>Reopen Reason:</strong> {relevantAssignment.reopenDetails?.reasonCategory || (relevantAssignment as any).revisionReasonCategory}
                    </div>
                  )}
                  {(relevantAssignment.reopenDetails?.remarks || (relevantAssignment as any).revisionRemarks) && (
                    <div className="text-[11px] text-amber-800 italic bg-white/70 p-1.5 rounded border border-amber-200">
                      "{relevantAssignment.reopenDetails?.remarks || (relevantAssignment as any).revisionRemarks}"
                    </div>
                  )}
                  <div className="text-[11px] text-emerald-800 font-semibold pt-0.5 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>Direct action allowed: No query response or preliminary acknowledgment required. Upload revised {targetVersionLabel} appraisal report below.</span>
                  </div>
                </div>
              );
            })()}

            {blockingQuery && (
              <div className="p-3 bg-amber-50 border border-amber-300 rounded-xl text-xs text-amber-900 space-y-1 shadow-2xs">
                <div className="font-bold flex items-center gap-1.5 text-amber-950">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>Report Submission Blocked: Open Query Thread</span>
                </div>
                <p className="text-[11px] text-amber-800 leading-relaxed">
                  {blockingQuery.status === 'Query Reverted'
                    ? `Bank Credit Operations has reverted to Query [${blockingQuery.queryNo || blockingQuery.id}]. Agency must verify and close the query first before submitting the report.`
                    : `Query [${blockingQuery.queryNo || blockingQuery.id}] raised by your agency is currently awaiting Bank User Revert. Valuation reports cannot be submitted until Bank reverts and Agency verifies closure.`}
                </p>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Fair Market Value (₹) *</label>
                <input
                  type="number"
                  required
                  value={fmv}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setFmv(val);
                    setRealizable(Math.round(val * 0.9));
                    setDistress(Math.round(val * 0.8));
                  }}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-bold text-emerald-700 focus:outline-hidden focus:border-purple-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Realizable Value (₹) *</label>
                <input
                  type="number"
                  required
                  value={realizable}
                  onChange={(e) => setRealizable(Number(e.target.value))}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-hidden focus:border-purple-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Distress Value (₹) *</label>
                <input
                  type="number"
                  required
                  value={distress}
                  onChange={(e) => setDistress(Number(e.target.value))}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-hidden focus:border-purple-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Circle / Guidance Value (₹)</label>
                <input
                  type="number"
                  value={guidanceValue}
                  onChange={(e) => setGuidanceValue(Number(e.target.value))}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-hidden focus:border-purple-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Carpet Area (Sq.Ft) *</label>
                <input
                  type="number"
                  required
                  value={assessedCarpetArea}
                  onChange={(e) => setAssessedCarpetArea(Number(e.target.value))}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-hidden focus:border-purple-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Marketability</label>
                <select
                  value={marketability}
                  onChange={(e) => setMarketability(e.target.value as any)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-medium text-slate-800 focus:outline-hidden focus:border-purple-500"
                >
                  <option value="High">High</option>
                  <option value="Good">Good</option>
                  <option value="Fair">Fair</option>
                  <option value="Poor">Poor</option>
                </select>
              </div>
            </div>

            {/* Property Actual Distance & Service Geo Limit (Outstation Charges Determinant) */}
            <div className="p-3.5 bg-purple-50/60 border border-purple-200 rounded-xl space-y-2.5 shadow-2xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 font-bold text-xs text-purple-950">
                  <Compass className="w-4 h-4 text-purple-600" />
                  <span>Property Distance &amp; Service Geo Limit</span>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[11px] font-extrabold text-purple-800 bg-purple-100 border border-purple-300 px-2 py-0.5 rounded-md">
                    Agency Geo Limit: {serviceGeoLimit} KM
                  </span>
                  <span className="text-[11px] font-mono text-slate-600 font-semibold">
                    Tariff: ₹{outstationRate}/KM
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    Actual Distance of Property (in KM) *
                  </label>
                  <div className="relative">
                    <Car className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="number"
                      required
                      min={0}
                      max={500}
                      value={actualDistanceKm}
                      onChange={(e) => setActualDistanceKm(Number(e.target.value))}
                      className="w-full pl-9 pr-3 py-2 text-xs font-extrabold bg-white border border-purple-300 rounded-lg text-purple-950 focus:outline-hidden focus:border-purple-600"
                      placeholder="e.g. 28"
                    />
                  </div>
                  <span className="text-[10px] text-slate-500 mt-1 block">
                    Update property distance from jurisdictional branch for outstation determination.
                  </span>
                </div>

                <div className="flex flex-col justify-center">
                  <div
                    className={`p-2.5 rounded-lg border text-xs font-medium space-y-0.5 ${
                      isOutstation
                        ? 'bg-amber-50 text-amber-900 border-amber-300'
                        : 'bg-emerald-50 text-emerald-900 border-emerald-300'
                    }`}
                  >
                    <div className="flex items-center justify-between font-bold">
                      <span>{isOutstation ? 'Outstation Surcharge Applicable' : 'Within Local Service Limit'}</span>
                      {isOutstation && (
                        <span className="font-mono text-amber-950 text-xs font-extrabold">
                          +₹{calculatedOutstationCharge.toLocaleString('en-IN')}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] leading-tight">
                      {isOutstation
                        ? `Reported distance (${actualDistanceKm} KM) is ${excessDistanceKm} KM beyond ${serviceGeoLimit} KM Geo Limit. An outstation charge of ₹${calculatedOutstationCharge.toLocaleString('en-IN')} will be automatically determined during billing generation.`
                        : `Reported distance (${actualDistanceKm} KM) is within the ${serviceGeoLimit} KM Service Geo Limit. Outstation charge: ₹0.`}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Checkboxes */}
            <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg space-y-2 text-xs">
              <label className="flex items-center gap-2 text-slate-800 font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={boundariesMatch}
                  onChange={(e) => setBoundariesMatch(e.target.checked)}
                  className="rounded text-purple-600"
                />
                <span>Physical boundaries match registered deed</span>
              </label>

              <label className="flex items-center gap-2 text-slate-800 font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={violationsNoted}
                  onChange={(e) => setViolationsNoted(e.target.checked)}
                  className="rounded text-rose-600"
                />
                <span>Deviation / Violation Noted on Site</span>
              </label>
            </div>

            {/* Recommendation */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Valuer Recommendation</label>
              <textarea
                rows={2}
                value={recommendation}
                onChange={(e) => setRecommendation(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-hidden focus:border-purple-500 font-medium"
              />
            </div>

            {/* Report Attachment */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Attached PDF File Name</label>
              <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-800">
                <FileCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <input
                  type="text"
                  value={reportFileName}
                  onChange={(e) => setReportFileName(e.target.value)}
                  className="bg-transparent w-full text-xs font-mono focus:outline-hidden"
                />
              </div>
            </div>

            <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!!blockingQuery}
                className={`px-4 py-1.5 text-xs font-semibold rounded-lg flex items-center gap-1.5 shadow-xs transition-colors ${
                  blockingQuery
                    ? 'bg-slate-200 text-slate-400 border border-slate-300 cursor-not-allowed'
                    : isReopenedCase
                    ? 'text-white bg-amber-600 hover:bg-amber-700 cursor-pointer ring-2 ring-amber-300'
                    : 'text-white bg-emerald-600 hover:bg-emerald-700 cursor-pointer'
                }`}
              >
                {blockingQuery ? (
                  <Lock className="w-3.5 h-3.5" />
                ) : isReopenedCase ? (
                  <RotateCcw className="w-3.5 h-3.5" />
                ) : (
                  <ShieldCheck className="w-3.5 h-3.5" />
                )}
                <span>
                  {blockingQuery
                    ? 'Submission Blocked by Query'
                    : isReopenedCase
                    ? 'Submit Revised Valuation Report'
                    : 'Submit Valuation Report'}
                </span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
