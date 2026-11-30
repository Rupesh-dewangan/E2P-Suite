import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  FileCheck,
  FileText,
  Lock,
  MessageSquare,
  RotateCcw,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  ApplicationDocument,
  CollateralEntry,
  InitiationCodeMaster,
  UserProfile,
  ValuationApplication,
  VendorAssignment,
} from '../../types';
import { INITIAL_INITIATION_CODE_MASTERS } from '../../data/mockData';
import { getAssignmentRequestId } from '../../utils/statusHelpers';
import { RbacMatrixState, hasOperationalPermission } from '../../utils/rbac';

interface VendorRequestDetailPageProps {
  application: ValuationApplication;
  currentUser: UserProfile;
  requestId: string;
  assignmentId?: string;
  collateralId?: string;
  initiationCodes?: InitiationCodeMaster[];
  initiationDateTimeLabel?: string;
  rbacMatrix?: RbacMatrixState;
  onBack: () => void;
  onPreviewDoc?: (doc: ApplicationDocument) => void;
  onOpenVendorAction: (
    app: ValuationApplication,
    actionType: 'ACKNOWLEDGE' | 'SCHEDULE_INSPECTION' | 'SUBMIT_VALUATION',
    assignmentId?: string,
    collateralId?: string
  ) => void;
  onOpenQueryModal: (app: ValuationApplication) => void;
}

const formatInr = (val?: number | null): string => {
  if (val === undefined || val === null || Number.isNaN(val) || val <= 0) return '₹0';
  return `₹${Math.round(val).toLocaleString('en-IN')}`;
};

const formatDateOnly = (val?: string): string => {
  if (!val || !val.trim()) return 'Pending Schedule';
  const trimmed = val.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const [y, m, d] = trimmed.split('-').map(Number);
    return new Date(y, (m || 1) - 1, d || 1).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }
  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }
  return trimmed;
};

const LEGACY_INITIATION_NAMES: Record<string, string> = {
  NEW: 'New Valuation',
  INITIAL: 'New Valuation',
  SUBSEQUENT: 'Subsequent Valuation',
  SUBSEQUENT_REVISIT: 'Subsequent Valuation',
  DESKTOP: 'Desktop Valuation',
  REVALUATION: 'Periodic Revaluation',
  ADDITIONAL_VALUATION: 'Additional Valuation',
  PARTIAL_DISBURSEMENT: 'Partial Disbursement',
  TRANCHE: 'Tranche Inspection',
  VETTING: 'Technical Vetting',
};

const resolveInitiationTypeName = (
  rawCode: string,
  masters: InitiationCodeMaster[] = []
): string => {
  const clean = (rawCode || 'NEW').trim();
  const matched =
    masters.find((ic) => ic.code?.toLowerCase() === clean.toLowerCase()) ||
    INITIAL_INITIATION_CODE_MASTERS.find(
      (ic) => ic.code?.toLowerCase() === clean.toLowerCase()
    );
  if (matched?.name || matched?.codeName) {
    return matched.name || matched.codeName || clean;
  }
  const upper = clean.toUpperCase();
  if (LEGACY_INITIATION_NAMES[upper]) {
    return LEGACY_INITIATION_NAMES[upper];
  }
  return clean;
};

export const VendorRequestDetailPage: React.FC<VendorRequestDetailPageProps> = ({
  application,
  currentUser,
  requestId,
  assignmentId,
  collateralId,
  initiationCodes = [],
  initiationDateTimeLabel,
  rbacMatrix,
  onBack,
  onPreviewDoc,
  onOpenVendorAction,
  onOpenQueryModal,
}) => {
  const canAckTask = hasOperationalPermission(currentUser, 'ackTask', rbacMatrix);
  const canSubmitValuation = hasOperationalPermission(currentUser, 'submitValuation', rbacMatrix);
  const canDocumentCentre = hasOperationalPermission(currentUser, 'documentCentre', rbacMatrix);
  const canQueryWorkspace = hasOperationalPermission(currentUser, 'queryWorkspace', rbacMatrix);
  const [copiedId, setCopiedId] = useState(false);
  const [copiedPhone, setCopiedPhone] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState<string | null>(null);

  const primaryColId = application.collateralId || 'COL-001';
  const allColls: CollateralEntry[] = useMemo(
    () =>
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
          ],
    [application, primaryColId]
  );

  const targetCollateral =
    (collateralId && allColls.find((c) => c.collateralId === collateralId)) || allColls[0];
  const targetColId = targetCollateral?.collateralId || primaryColId;

  const allAssignments = useMemo(() => {
    const list: VendorAssignment[] = [];
    const seen = new Set<string>();
    const add = (v?: VendorAssignment, cId?: string) => {
      if (!v) return;
      const effColId = v.collateralId || cId || targetColId;
      const key = v.assignmentId || `${v.parentVendorId}-${effColId}`;
      if (!seen.has(key)) {
        seen.add(key);
        list.push({ ...v, collateralId: effColId });
      }
    };
    (application.assignedVendors || []).forEach((v) => add(v));
    if (application.vendor) add(application.vendor);
    (application.collateralsList || []).forEach((col) => {
      (col.assignedVendors || []).forEach((v) => add(v, col.collateralId));
    });
    (application.collaterals || []).forEach((col) => {
      (col.assignedVendors || []).forEach((v) => add(v, col.collateralId));
    });
    return list;
  }, [application, targetColId]);

  const myAssignments = allAssignments.filter((v) => {
    if (currentUser.parentVendorId && v.parentVendorId) {
      return (
        currentUser.parentVendorId.trim().toUpperCase() ===
        v.parentVendorId.trim().toUpperCase()
      );
    }
    if (currentUser.vendorChildId && v.vendorChildId) {
      return (
        currentUser.vendorChildId.trim().toUpperCase() ===
        v.vendorChildId.trim().toUpperCase()
      );
    }
    const userAgency = (currentUser.agencyName || '').trim().toLowerCase();
    return Boolean(
      userAgency &&
        ((v.agencyName || '').trim().toLowerCase() === userAgency ||
          (v.vendorName || '').trim().toLowerCase() === userAgency)
    );
  });

  const relevantAssignment: VendorAssignment =
    (assignmentId &&
      myAssignments.find(
        (v) => v.assignmentId === assignmentId || v.requestId === assignmentId
      )) ||
    (assignmentId &&
      allAssignments.find(
        (v) => v.assignmentId === assignmentId || v.requestId === assignmentId
      )) ||
    (collateralId && myAssignments.find((v) => v.collateralId === collateralId)) ||
    myAssignments[0] ||
    allAssignments[0] || {
      assignmentId: assignmentId || `ASG-${application.id}-1`,
      parentVendorId: currentUser.parentVendorId || 'PVEN-01',
      vendorName: currentUser.agencyName || 'Valuation Agency',
      agencyName: currentUser.agencyName || 'Valuation Agency',
      valuerName: currentUser.name || 'Lead Valuer',
      valuerContact: currentUser.phone || '',
      assignedDate: application.createdAt || '',
      slaTargetHours: 24,
      vendorStatus: 'Assigned',
      collateralId: targetColId,
    };

  const effectiveRequestId =
    requestId || getAssignmentRequestId(relevantAssignment, application.id);

  const isCancelled = Boolean(
    relevantAssignment.vendorStatus === 'Cancelled' ||
      relevantAssignment.isCancelled ||
      targetCollateral.isCancelled ||
      targetCollateral.status === 'CANCELLED'
  );

  const isReopened = Boolean(
    !isCancelled &&
      relevantAssignment.vendorStatus !== 'Report Submitted' &&
      relevantAssignment.vendorStatus !== 'Accepted' &&
      relevantAssignment.vendorStatus !== 'Valuation Accepted' &&
      relevantAssignment.revisionStatus !== 'Submitted' &&
      relevantAssignment.revisionStatus !== 'Closed' &&
      !(relevantAssignment as any).reopenResolved &&
      (relevantAssignment.isReopened ||
        relevantAssignment.revisionStatus === 'Reopened' ||
        relevantAssignment.vendorStatus === 'Reopened' ||
        relevantAssignment.vendorStatus === 'Revision Requested' ||
        relevantAssignment.revisionRequested ||
        relevantAssignment.reopenDetails)
  );

  const isUnacknowledged =
    !isCancelled && !isReopened && relevantAssignment.vendorStatus === 'Assigned';
  const isReportDone = Boolean(
    !isReopened &&
      (relevantAssignment.vendorStatus === 'Report Submitted' ||
        relevantAssignment.vendorStatus === 'Report Resubmitted' ||
        relevantAssignment.vendorStatus === 'Accepted' ||
        relevantAssignment.vendorStatus === 'Valuation Accepted' ||
        relevantAssignment.revisionStatus === 'Submitted' ||
        (relevantAssignment as any).reopenResolved)
  );

  const rawInitCode = (
    relevantAssignment.initiationCode ||
    application.initiationCode ||
    application.requestType ||
    'NEW'
  ).trim();
  const initiationTypeName = resolveInitiationTypeName(rawInitCode, initiationCodes);

  const agencyVendorId = currentUser.parentVendorId || relevantAssignment.parentVendorId;
  const requestQueries = (application.queries || []).filter((q) => {
    const isForThisAgency =
      !q.targetVendorId ||
      q.targetVendorId === 'ALL' ||
      q.targetVendorId === agencyVendorId ||
      q.vendorId === agencyVendorId ||
      q.raisingVendorId === agencyVendorId;
    const isForThisCol =
      !q.collateralId || q.collateralId === 'ALL' || q.collateralId === targetColId;
    const isNotReopenArtifact =
      !q.id?.startsWith('QRY-REOPEN') && !q.subject?.includes('[Reopened]');
    return isForThisAgency && isForThisCol && isNotReopenArtifact;
  });

  const blockingQuery = isReopened
    ? null
    : requestQueries.find(
        (q) =>
          q.status === 'Open' ||
          q.status === 'Query Raised' ||
          q.status === 'Query Reverted'
      );

  const vendorVisibleDocs = (application.documents || []).filter((doc) => {
    const matchesCol =
      !doc.collateralId || doc.collateralId === 'ALL' || doc.collateralId === targetColId;
    if (!matchesCol) return false;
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
    return !isConfidentialFinancial;
  });

  const assessment = relevantAssignment.valuationAssessment;
  const fmv = assessment?.fairMarketValue || relevantAssignment.fairMarketValue || 0;
  const rv = assessment?.realizableValue || relevantAssignment.realizableValue || 0;
  const dv = assessment?.distressValue || 0;
  const guidanceVal = assessment?.governmentGuidanceValue || 0;
  const builtUpArea =
    assessment?.builtUpAreaSqFt || targetCollateral.builtUpAreaSqFt || 0;
  const carpetArea =
    assessment?.carpetAreaSqFt ||
    assessment?.assessedCarpetAreaSqFt ||
    targetCollateral.carpetAreaSqFt ||
    0;
  const plotArea =
    assessment?.landAreaSqFt || (targetCollateral as any).landAreaSqFt || 0;
  const assessedRate =
    assessment?.ratePerSqFt ||
    (fmv > 0 && builtUpArea > 0 ? Math.round(fmv / builtUpArea) : 0);

  const photos = (assessment?.photos || []).map((p, idx) =>
    typeof p === 'string'
      ? { url: p, caption: `Site Photo ${idx + 1}`, tag: 'Site Inspection' }
      : {
          url: p.url,
          caption: p.caption || `Site Photo ${idx + 1}`,
          tag: p.tag || 'Site Inspection',
        }
  );

  const scheduledDateRaw = relevantAssignment.inspectionDate || relevantAssignment.siteVisitDate;
  const branchDisplay =
    application.serviceBranchName ||
    application.branchName ||
    application.loan?.branchName ||
    'Main Branch';

  const statusLabel = isReopened
    ? 'Reopened'
    : isCancelled
    ? 'Cancelled'
    : relevantAssignment.vendorStatus;

  const statusBadgeClasses = isReopened
    ? 'bg-amber-50 text-amber-800 border-amber-200'
    : isCancelled
    ? 'bg-rose-50 text-rose-700 border-rose-200'
    : relevantAssignment.vendorStatus === 'Assigned'
    ? 'bg-amber-50 text-amber-800 border-amber-200'
    : relevantAssignment.vendorStatus === 'Acknowledged'
    ? 'bg-blue-50 text-blue-700 border-blue-200'
    : relevantAssignment.vendorStatus === 'Site Inspection Scheduled'
    ? 'bg-purple-50 text-purple-700 border-purple-200'
    : 'bg-emerald-50 text-emerald-700 border-emerald-200';

  const handleCopyRequestId = () => {
    navigator.clipboard?.writeText(effectiveRequestId);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 1800);
  };

  const handleCopyPhone = () => {
    if (application.customer?.mobile) {
      navigator.clipboard?.writeText(application.customer.mobile);
      setCopiedPhone(true);
      setTimeout(() => setCopiedPhone(false), 1800);
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Navigation & Context Header (Matches SubmitValuationPage & project template) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-slate-200">
        <div className="space-y-1.5 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Valuation Worklist</span>
          </button>

          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-lg font-bold text-slate-900 tracking-tight">
              Valuation Request Details
            </h1>
            <button
              type="button"
              onClick={handleCopyRequestId}
              className="font-mono text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 px-2 py-0.5 rounded inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Copy Request ID"
            >
              <span>{effectiveRequestId}</span>
              {copiedId ? (
                <Check className="w-3 h-3 text-emerald-600" />
              ) : (
                <Copy className="w-3 h-3 text-slate-400" />
              )}
            </button>
            <span
              className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold border whitespace-nowrap ${statusBadgeClasses}`}
            >
              {statusLabel}
            </span>
          </div>

          <p className="text-xs text-slate-500 flex items-center gap-2 flex-wrap">
            <span>
              App: <strong className="text-slate-800 font-mono">{application.id}</strong>
            </span>
            <span className="text-slate-300">·</span>
            <span>
              Collateral:{' '}
              <strong className="text-slate-800 font-mono">
                {targetCollateral.collateralNumber || targetColId}
              </strong>
            </span>
            <span className="text-slate-300">·</span>
            <span>
              Property:{' '}
              <strong className="text-slate-800">
                {targetCollateral.propertyType || 'Property'}
              </strong>
            </span>
            <span className="text-slate-300">·</span>
            <span>
              Applicant:{' '}
              <strong className="text-slate-800">
                {application.customer?.name || 'Applicant'}
              </strong>
            </span>
            <span className="text-slate-300">·</span>
            <span>
              Type: <strong className="text-slate-800">{initiationTypeName}</strong>
            </span>
          </p>
        </div>

        {/* Right Primary Actions (Query & Submit Valuation inside Request ID) */}
        <div className="flex items-center gap-2 flex-wrap shrink-0">
          {canQueryWorkspace && (
            <button
              type="button"
              disabled={isUnacknowledged || isCancelled}
              onClick={() => onOpenQueryModal(application)}
              className={`px-3 py-2 text-xs font-semibold rounded-lg border inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                isUnacknowledged || isCancelled
                  ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                  : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200 cursor-pointer'
              }`}
              title={
                isUnacknowledged
                  ? 'Acknowledge request first to open queries'
                  : 'Open Queries & Clarifications'
              }
            >
              {isUnacknowledged ? (
                <Lock className="w-3.5 h-3.5 text-slate-400" />
              ) : (
                <MessageSquare className="w-3.5 h-3.5 text-slate-500" />
              )}
              <span className="tabular-nums">Query ({requestQueries.length})</span>
            </button>
          )}

          {canAckTask && !isCancelled && isUnacknowledged && (
            <button
              type="button"
              onClick={() =>
                onOpenVendorAction(
                  application,
                  'ACKNOWLEDGE',
                  relevantAssignment.assignmentId,
                  targetColId
                )
              }
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Acknowledge</span>
            </button>
          )}

          {!isCancelled && !isUnacknowledged && !isReportDone && (
            <>
              {canAckTask && (
                <button
                  type="button"
                  onClick={() =>
                    onOpenVendorAction(
                      application,
                      'SCHEDULE_INSPECTION',
                      relevantAssignment.assignmentId,
                      targetColId
                    )
                  }
                  className="px-3 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Calendar className="w-3.5 h-3.5 text-slate-500" />
                  <span>{scheduledDateRaw ? 'Reschedule Visit' : 'Schedule Visit'}</span>
                </button>
              )}

              {canSubmitValuation && (
                <button
                  type="button"
                  disabled={!!blockingQuery}
                  onClick={() =>
                    onOpenVendorAction(
                      application,
                      'SUBMIT_VALUATION',
                      relevantAssignment.assignmentId,
                      targetColId
                    )
                  }
                  className={`px-4 py-2 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                    blockingQuery
                      ? 'bg-slate-200 text-slate-400 border border-slate-300 cursor-not-allowed'
                      : isReopened
                      ? 'bg-amber-600 hover:bg-amber-700 text-white cursor-pointer'
                      : 'bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer'
                  }`}
                >
                  {blockingQuery ? (
                    <Lock className="w-3.5 h-3.5" />
                  ) : isReopened ? (
                    <RotateCcw className="w-3.5 h-3.5" />
                  ) : (
                    <ShieldCheck className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {blockingQuery
                      ? 'Blocked by Open Query'
                      : isReopened
                      ? 'Submit Revised Valuation'
                      : 'Submit Valuation'}
                  </span>
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Reopened Cycle Callout (Matches SubmitValuationPage) */}
      {isReopened && (
        <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-950 space-y-1">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="font-semibold flex items-center gap-1.5">
              <RotateCcw className="w-3.5 h-3.5 text-amber-700" />
              <span>
                Reopened Mandate · Cycle {relevantAssignment.cycleNumber || application.cycleNumber || 2}
              </span>
            </span>
          </div>
          {(relevantAssignment.reopenDetails?.reasonCategory ||
            (relevantAssignment as any).revisionReasonCategory) && (
            <p className="text-[11px] text-amber-900">
              <strong>Reopen Reason:</strong>{' '}
              {relevantAssignment.reopenDetails?.reasonCategory ||
                (relevantAssignment as any).revisionReasonCategory}
            </p>
          )}
          {(relevantAssignment.reopenDetails?.remarks ||
            (relevantAssignment as any).revisionRemarks) && (
            <p className="text-[11px] text-amber-900/90 italic">
              &ldquo;
              {relevantAssignment.reopenDetails?.remarks ||
                (relevantAssignment as any).revisionRemarks}
              &rdquo;
            </p>
          )}
        </div>
      )}

      {/* Blocking Query Alert (Matches SubmitValuationPage) */}
      {blockingQuery && (
        <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-950 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">
              Report Submission Blocked: Open Query [{blockingQuery.queryNo || blockingQuery.id}]
            </p>
            <p className="text-[11px] text-amber-900 mt-0.5">
              {blockingQuery.status === 'Query Reverted'
                ? 'Bank Credit Operations has reverted on this query. Verify and close the clarification from the Query Desk before submitting.'
                : 'This query is awaiting a response from Bank Operations. Submission unlocks once resolved.'}
            </p>
          </div>
        </div>
      )}

      {/* Single-Screen Stacked Sections (Matches SubmitValuationPage & project template) */}
      <div className="space-y-4">
        {/* Section 1: Request & Mandate Schedule */}
        <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Request &amp; Mandate Schedule</h2>
              <p className="text-[11px] text-slate-500">
                Initiation details, agency allocation, and site visit timeline
              </p>
            </div>
            <div className="text-right">
              <span className="text-[10px] uppercase tracking-wider font-semibold text-slate-400 block">
                Servicing Branch
              </span>
              <span className="text-xs font-bold text-slate-800">{branchDisplay}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            <div>
              <span className="block text-[11px] text-slate-500 mb-0.5">Request ID</span>
              <span className="font-mono font-semibold text-slate-900 block">
                {effectiveRequestId}
              </span>
            </div>

            <div>
              <span className="block text-[11px] text-slate-500 mb-0.5">Initiation Type</span>
              <span className="font-semibold text-slate-900 block">{initiationTypeName}</span>
            </div>

            <div>
              <span className="block text-[11px] text-slate-500 mb-0.5">
                Initiation Date &amp; Time
              </span>
              <span className="font-mono tabular-nums font-semibold text-slate-900 block">
                {initiationDateTimeLabel || relevantAssignment.assignedDate || '—'}
              </span>
            </div>

            <div>
              <span className="block text-[11px] text-slate-500 mb-0.5">Application ID</span>
              <span className="font-mono font-semibold text-slate-900 block">{application.id}</span>
            </div>

            <div>
              <span className="block text-[11px] text-slate-500 mb-0.5">Assigned Agency</span>
              <span className="font-medium text-slate-900 block">
                {relevantAssignment.agencyName || currentUser.agencyName || 'Valuation Agency'}
              </span>
            </div>

            <div>
              <span className="block text-[11px] text-slate-500 mb-0.5">
                Lead Certified Valuer
              </span>
              <span className="font-medium text-slate-900 block">
                {relevantAssignment.assignedValuerName || relevantAssignment.valuerName || '—'}
              </span>
            </div>

            <div>
              <span className="block text-[11px] text-slate-500 mb-0.5">Scheduled Visit Date</span>
              <span className="font-mono tabular-nums font-semibold text-slate-900 block">
                {scheduledDateRaw ? formatDateOnly(scheduledDateRaw) : 'Pending Schedule'}
              </span>
            </div>

            <div>
              <span className="block text-[11px] text-slate-500 mb-0.5">Visit Time Slot</span>
              <span className="font-medium text-slate-900 block">
                {relevantAssignment.inspectionTimeSlot || 'Standard'}
              </span>
            </div>
          </div>

          {(relevantAssignment.scheduleNotes ||
            relevantAssignment.remarks ||
            relevantAssignment.notes) && (
            <div className="pt-3 border-t border-slate-100 text-xs">
              <span className="block text-[11px] font-semibold text-slate-500 mb-0.5">
                Assignment / Site Access Notes
              </span>
              <p className="text-slate-700">
                {relevantAssignment.scheduleNotes ||
                  relevantAssignment.remarks ||
                  relevantAssignment.notes}
              </p>
            </div>
          )}
        </section>

        {/* Section 2: Borrower & Site Contact Information */}
        <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="pb-3 border-b border-slate-100">
            <h2 className="text-sm font-bold text-slate-900">
              Borrower &amp; Site Contact Information
            </h2>
            <p className="text-[11px] text-slate-500">
              Applicant contact details for site access and physical verification coordination
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            <div>
              <span className="block text-[11px] text-slate-500 mb-0.5">Borrower / Customer</span>
              <span className="font-semibold text-slate-900 block">
                {application.customer?.name || 'Customer on record'}
              </span>
            </div>

            <div>
              <span className="block text-[11px] text-slate-500 mb-0.5">Contact Mobile</span>
              <div className="flex items-center gap-1.5">
                <span className="font-mono tabular-nums font-semibold text-slate-900">
                  {application.customer?.mobile || 'Not available'}
                </span>
                {application.customer?.mobile && (
                  <button
                    type="button"
                    onClick={handleCopyPhone}
                    className="p-0.5 text-slate-400 hover:text-slate-700 cursor-pointer"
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

            <div>
              <span className="block text-[11px] text-slate-500 mb-0.5">Email Address</span>
              <span className="font-medium text-slate-800 block truncate">
                {application.customer?.email || 'N/A'}
              </span>
            </div>

            <div>
              <span className="block text-[11px] text-slate-500 mb-0.5">Servicing Location</span>
              <span className="font-medium text-slate-800 block">
                {targetCollateral.city || application.collateral?.city || 'N/A'}
              </span>
            </div>
          </div>
        </section>

        {/* Section 3: Property Physical & Technical Specifications */}
        <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 pb-3 border-b border-slate-100">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Property Physical &amp; Technical Specifications
              </h2>
              <p className="text-[11px] text-slate-500">
                {targetCollateral.propertyAddress || 'Property Address on Record'}
                {(targetCollateral.city || application.collateral?.city) &&
                  ` · ${targetCollateral.city || application.collateral?.city}`}
                {(targetCollateral.pinCode || application.collateral?.pinCode) &&
                  ` ${targetCollateral.pinCode || application.collateral?.pinCode}`}
              </p>
            </div>
            <span className="font-mono text-xs font-semibold text-slate-600">
              {targetCollateral.collateralNumber || targetColId}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            <div>
              <span className="block text-[11px] text-slate-500 mb-0.5">Property Type</span>
              <span className="font-semibold text-slate-900 block">
                {targetCollateral.propertyType || 'Property'}
              </span>
            </div>

            <div>
              <span className="block text-[11px] text-slate-500 mb-0.5">Service Tier</span>
              <span className="font-semibold text-slate-900 block">
                {targetCollateral.serviceTierName ||
                  relevantAssignment.serviceTierName ||
                  targetCollateral.serviceTierCode ||
                  'Standard'}
              </span>
            </div>

            <div>
              <span className="block text-[11px] text-slate-500 mb-0.5">Built-Up Area</span>
              <span className="font-mono tabular-nums font-semibold text-slate-900 block">
                {builtUpArea > 0 ? `${builtUpArea.toLocaleString('en-IN')} sq.ft` : 'As per deed'}
              </span>
            </div>

            <div>
              <span className="block text-[11px] text-slate-500 mb-0.5">Carpet Area</span>
              <span className="font-mono tabular-nums font-semibold text-slate-900 block">
                {carpetArea > 0 ? `${carpetArea.toLocaleString('en-IN')} sq.ft` : 'As per deed'}
              </span>
            </div>

            {plotArea > 0 && (
              <div>
                <span className="block text-[11px] text-slate-500 mb-0.5">Plot / Land Area</span>
                <span className="font-mono tabular-nums font-semibold text-slate-900 block">
                  {plotArea.toLocaleString('en-IN')} sq.ft
                </span>
              </div>
            )}

            <div>
              <span className="block text-[11px] text-slate-500 mb-0.5">Construction Stage</span>
              <span className="font-medium text-slate-900 block">
                {assessment?.constructionStage ||
                  (targetCollateral as any).constructionStatus ||
                  'Completed & Ready'}
              </span>
            </div>

            <div>
              <span className="block text-[11px] text-slate-500 mb-0.5">Landmark</span>
              <span className="font-medium text-slate-800 block">
                {targetCollateral.landmark || application.collateral?.landmark || '—'}
              </span>
            </div>

            <div>
              <span className="block text-[11px] text-slate-500 mb-0.5">PIN Code</span>
              <span className="font-mono tabular-nums font-medium text-slate-800 block">
                {targetCollateral.pinCode || application.collateral?.pinCode || '—'}
              </span>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 text-xs">
            <span className="block text-[11px] text-slate-500 mb-0.5">Physical Site Address</span>
            <p className="font-medium text-slate-800">
              {targetCollateral.propertyAddress || 'Address on record'}
            </p>
          </div>
        </section>

        {/* Section 4: Submitted Valuation & Technical Assessment (when submitted) */}
        {assessment && (
          <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Submitted Valuation &amp; Technical Assessment
                </h2>
                <p className="text-[11px] text-slate-500">
                  Assessed property values and site compliance observations
                </p>
              </div>
              <div className="text-right">
                <span className="text-[10px] uppercase tracking-wider font-semibold text-slate-400 block">
                  Assessed Base Rate
                </span>
                <span className="text-xs font-bold font-mono tabular-nums text-emerald-700">
                  {assessedRate > 0 ? `₹${assessedRate.toLocaleString('en-IN')} / sq.ft` : '—'}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
              <div>
                <span className="block text-[11px] text-slate-500 mb-0.5">
                  Fair Market Value (FMV)
                </span>
                <span className="font-mono tabular-nums font-bold text-emerald-700 text-sm block">
                  {formatInr(fmv)}
                </span>
              </div>

              <div>
                <span className="block text-[11px] text-slate-500 mb-0.5">
                  Realizable Value (RV)
                </span>
                <span className="font-mono tabular-nums font-semibold text-slate-900 text-sm block">
                  {formatInr(rv)}
                </span>
              </div>

              <div>
                <span className="block text-[11px] text-slate-500 mb-0.5">Distress Value</span>
                <span className="font-mono tabular-nums font-semibold text-slate-900 text-sm block">
                  {formatInr(dv)}
                </span>
              </div>

              <div>
                <span className="block text-[11px] text-slate-500 mb-0.5">
                  Govt Guidance Value
                </span>
                <span className="font-mono tabular-nums font-medium text-slate-900 text-sm block">
                  {formatInr(guidanceVal)}
                </span>
              </div>

              <div>
                <span className="block text-[11px] text-slate-500 mb-0.5">Risk of Demolition</span>
                <span className="font-medium text-slate-900 block">
                  {assessment.riskOfDemolition || 'Low / None'}
                </span>
              </div>

              <div>
                <span className="block text-[11px] text-slate-500 mb-0.5">
                  Setback &amp; Byelaw Status
                </span>
                <span className="font-medium text-slate-900 block">
                  {assessment.setbackViolation || 'No Violation'}
                </span>
              </div>

              <div>
                <span className="block text-[11px] text-slate-500 mb-0.5">Marketability</span>
                <span className="font-medium text-slate-900 block">
                  {assessment.marketability || 'High'}
                </span>
              </div>

              {assessment.submittedAt && (
                <div>
                  <span className="block text-[11px] text-slate-500 mb-0.5">Submitted On</span>
                  <span className="font-mono tabular-nums font-medium text-slate-800 block">
                    {assessment.submittedAt}
                  </span>
                </div>
              )}
            </div>

            {assessment.valuerRecommendation && (
              <div className="pt-3 border-t border-slate-100 text-xs">
                <span className="block text-[11px] text-slate-500 mb-0.5">
                  Valuer Field Inspection Remarks
                </span>
                <p className="text-slate-700">{assessment.valuerRecommendation}</p>
              </div>
            )}

            {photos.length > 0 && (
              <div className="pt-3 border-t border-slate-100 space-y-2.5">
                <span className="block text-xs font-semibold text-slate-700">
                  Site Inspection Geotagged Photographs ({photos.length})
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {photos.map((photo, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setSelectedPhoto(photo.url)}
                      className="group text-left border border-slate-200 rounded-lg overflow-hidden bg-slate-50 cursor-pointer"
                    >
                      <div className="aspect-4/3 bg-slate-100 overflow-hidden">
                        <img
                          src={photo.url}
                          alt={photo.caption}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                        />
                      </div>
                      <div className="p-2">
                        <span className="text-[10px] font-semibold text-slate-500 block">
                          {photo.tag}
                        </span>
                        <span className="text-[11px] font-medium text-slate-800 truncate block">
                          {photo.caption}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {/* Section 5: Property & Technical Documents (Single-Screen Section) */}
        <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Property &amp; Technical Documents ({canDocumentCentre ? vendorVisibleDocs.length : 0})
              </h2>
              <p className="text-[11px] text-slate-500">
                Title deeds, municipal plans, and collateral documents shared for valuation
              </p>
            </div>
          </div>

          {!canDocumentCentre ? (
            <div className="border border-dashed border-rose-200 bg-rose-50/40 rounded-lg py-4 px-3 text-center text-xs text-rose-700 inline-flex items-center justify-center gap-1.5 w-full">
              <Lock className="w-3.5 h-3.5" />
              <span>Document Management is restricted for your role in the RBAC Matrix.</span>
            </div>
          ) : vendorVisibleDocs.length === 0 ? (
            <div className="border border-dashed border-slate-200 rounded-lg py-4 px-3 text-center text-xs text-slate-400">
              No property documents uploaded for this collateral yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {vendorVisibleDocs.map((doc) => (
                <div
                  key={doc.id}
                  className="py-2.5 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FileText className="w-4 h-4 text-slate-400 shrink-0" />
                    <div className="min-w-0">
                      <div className="font-medium text-slate-900 truncate">{doc.title}</div>
                      <div className="text-[11px] text-slate-400">
                        {doc.category} · <span className="font-mono">{doc.fileType || 'PDF'}</span>
                      </div>
                    </div>
                  </div>
                  {onPreviewDoc && (
                    <button
                      type="button"
                      onClick={() => onPreviewDoc(doc)}
                      className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5 text-slate-500" />
                      <span>Preview</span>
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Section 6: Queries & Clarifications (Single-Screen Section) */}
        <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Queries &amp; Clarifications ({requestQueries.length})
              </h2>
              <p className="text-[11px] text-slate-500">
                Direct clarification threads with Bank Credit &amp; Technical Operations
              </p>
            </div>
            {canQueryWorkspace && !isUnacknowledged && !isCancelled && (
              <button
                type="button"
                onClick={() => onOpenQueryModal(application)}
                className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg inline-flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <MessageSquare className="w-3.5 h-3.5 text-slate-500" />
                <span>Open Query Desk</span>
              </button>
            )}
          </div>

          {!canQueryWorkspace ? (
            <div className="border border-dashed border-rose-200 bg-rose-50/40 rounded-lg py-4 px-3 text-center text-xs text-rose-700 inline-flex items-center justify-center gap-1.5 w-full">
              <Lock className="w-3.5 h-3.5" />
              <span>Discrepancy Query Workspace is restricted for your role in the RBAC Matrix.</span>
            </div>
          ) : requestQueries.length === 0 ? (
            <div className="border border-dashed border-slate-200 rounded-lg py-4 px-3 text-center text-xs text-slate-400">
              No active clarification queries for this request.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {requestQueries.map((q) => (
                <div key={q.id} className="py-2.5 text-xs space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900">
                      <span className="font-mono text-slate-500 mr-1.5">
                        {q.queryNo || q.id}
                      </span>
                      {q.subject}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-600">{q.status}</span>
                  </div>
                  <p className="text-slate-600">{q.message}</p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Bottom Action Footer (Matches SubmitValuationPage template) */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onBack}
            className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg cursor-pointer"
          >
            Back to Worklist
          </button>

          {canAckTask && !isCancelled && isUnacknowledged && (
            <button
              type="button"
              onClick={() =>
                onOpenVendorAction(
                  application,
                  'ACKNOWLEDGE',
                  relevantAssignment.assignmentId,
                  targetColId
                )
              }
              className="px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Acknowledge Request</span>
            </button>
          )}

          {canSubmitValuation && !isCancelled && !isUnacknowledged && !isReportDone && (
            <button
              type="button"
              disabled={!!blockingQuery}
              onClick={() =>
                onOpenVendorAction(
                  application,
                  'SUBMIT_VALUATION',
                  relevantAssignment.assignmentId,
                  targetColId
                )
              }
              className={`px-5 py-2 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                blockingQuery
                  ? 'bg-slate-200 text-slate-400 border border-slate-300 cursor-not-allowed'
                  : isReopened
                  ? 'bg-amber-600 hover:bg-amber-700 text-white cursor-pointer'
                  : 'bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer'
              }`}
            >
              {blockingQuery ? (
                <Lock className="w-3.5 h-3.5" />
              ) : isReopened ? (
                <RotateCcw className="w-3.5 h-3.5" />
              ) : (
                <FileCheck className="w-3.5 h-3.5" />
              )}
              <span>
                {blockingQuery
                  ? 'Submission Blocked by Open Query'
                  : isReopened
                  ? 'Submit Revised Valuation Report'
                  : 'Submit Valuation Report'}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Photo Lightbox */}
      {selectedPhoto && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/85 flex items-center justify-center p-4"
          onClick={() => setSelectedPhoto(null)}
        >
          <div className="relative max-w-4xl max-h-[85vh] flex flex-col items-center">
            <button
              type="button"
              onClick={() => setSelectedPhoto(null)}
              className="absolute top-2 right-2 p-2 rounded-full bg-slate-900/70 text-white hover:bg-slate-900 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={selectedPhoto}
              alt="Site Inspection Photograph"
              className="max-h-[80vh] max-w-full rounded-xl object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
};
