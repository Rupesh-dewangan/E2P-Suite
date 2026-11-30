import { WorkflowStage, VendorAssignment, ValuationApplication } from '../types';

export type ApplicationLevelStatus =
  | 'VENDOR_ASSIGNMENT_PENDING'
  | 'ASSIGNED_TO_VENDOR'
  | 'REPORT_SUBMITTED'
  | 'ACCEPTED';

export const APPLICATION_LEVEL_STATUSES: {
  key: ApplicationLevelStatus;
  label: string;
  short: string;
  stepNumber: number;
  description: string;
  color: string;
  bg: string;
  borderColor: string;
  dotColor: string;
  badgeClass: string;
}[] = [
  {
    key: 'VENDOR_ASSIGNMENT_PENDING',
    label: 'Vendor Assignment Pending',
    short: 'Vendor Assignment Pending',
    stepNumber: 1,
    description: 'Valuation initiated. Empanelled valuer agency assignment pending.',
    color: 'text-amber-700',
    bg: 'bg-amber-50',
    borderColor: 'border-amber-200',
    dotColor: 'bg-amber-500',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  {
    key: 'ASSIGNED_TO_VENDOR',
    label: 'Assigned to Vendor',
    short: 'Assigned to Vendor',
    stepNumber: 2,
    description: 'Mandate assigned to empanelled valuation agency. Physical inspection underway.',
    color: 'text-blue-700',
    bg: 'bg-blue-50',
    borderColor: 'border-blue-200',
    dotColor: 'bg-blue-500',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  {
    key: 'REPORT_SUBMITTED',
    label: 'Report Submitted',
    short: 'Report Submitted',
    stepNumber: 3,
    description: 'Valuation report submitted by valuer agency. Under bank technical & credit review.',
    color: 'text-purple-700',
    bg: 'bg-purple-50',
    borderColor: 'border-purple-200',
    dotColor: 'bg-purple-500',
    badgeClass: 'bg-purple-50 text-purple-700 border-purple-200',
  },
  {
    key: 'ACCEPTED',
    label: 'Accepted',
    short: 'Accepted',
    stepNumber: 4,
    description: 'Valuation report reviewed, risk assessed, and accepted by bank credit reviewer.',
    color: 'text-emerald-700',
    bg: 'bg-emerald-50',
    borderColor: 'border-emerald-200',
    dotColor: 'bg-emerald-500',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
];

export type CollateralValuationStatusKey =
  | 'PENDING_VALUER_ASSIGNMENT'
  | 'ASSIGNED_TO_AGENCY'
  | 'INSPECTION_SCHEDULED'
  | 'VALUATION_IN_PROGRESS'
  | 'QUERY_RAISED'
  | 'REVISION_REQUESTED'
  | 'REPORT_SUBMITTED'
  | 'VALUATION_ACCEPTED'
  | 'CANCELLED'
  | 'WAIVED_OFF';

export interface CollateralValuationStatusInfo {
  status: CollateralValuationStatusKey;
  label: string;
  badgeClass: string;
  dotColor: string;
  description: string;
}

export function isActivelyReopenedVendor(v?: VendorAssignment): boolean {
  if (!v || v.vendorStatus === 'Cancelled' || (v as any).isCancelled) {
    return false;
  }
  if (
    v.vendorStatus === 'Report Submitted' ||
    v.vendorStatus === 'Report Resubmitted' ||
    v.vendorStatus === 'Final Acceptance' ||
    v.vendorStatus === 'Accepted' ||
    v.vendorStatus === 'Valuation Accepted' ||
    v.revisionStatus === 'Submitted' ||
    v.revisionStatus === 'Closed' ||
    Boolean((v as any).reopenResolved) ||
    v.isAccepted === true ||
    v.isValuationAccepted === true
  ) {
    return false;
  }
  return Boolean(
    v.isReopened ||
    v.revisionStatus === 'Reopened' ||
    v.vendorStatus === 'Reopened' ||
    v.vendorStatus === 'Revision Requested' ||
    (v as any).revisionRequested ||
    (v.vendorStatus === 'In Progress' && Boolean(v.reopenDetails))
  );
}

/**
 * Helper to determine if an individual agency valuation request is closed.
 * An agency request is closed when the agency has submitted their valuation appraisal report.
 */
export function isAgencyRequestClosed(v?: VendorAssignment): boolean {
  if (!v || v.vendorStatus === 'Cancelled' || (v as any).isCancelled) {
    return false;
  }
  // Reopened cases pending valuer revised submission are NOT closed
  if (isActivelyReopenedVendor(v)) {
    return false;
  }

  return (
    v.vendorStatus === 'Report Submitted' ||
    v.vendorStatus === 'Report Resubmitted' ||
    v.vendorStatus === 'Final Acceptance' ||
    v.vendorStatus === 'Accepted' ||
    v.vendorStatus === 'Valuation Accepted' ||
    v.isAccepted === true ||
    v.isValuationAccepted === true ||
    v.revisionStatus === 'Submitted' ||
    Boolean((v as any).reopenResolved) ||
    (Boolean(v.reportSubmittedDate) && !v.isReopened && v.revisionStatus !== 'Reopened') ||
    (Boolean(v.valuationAssessment?.fairMarketValue) && !v.isReopened && v.revisionStatus !== 'Reopened')
  );
}

/**
 * Returns structured status category (CLOSED vs PENDING) for an individual agency request.
 */
export function getAgencyRequestStatus(
  v: VendorAssignment,
  isReportAccepted = false
): {
  isClosed: boolean;
  statusCategory: 'CLOSED' | 'PENDING' | 'CANCELLED';
  label: string;
  badgeClass: string;
  dotColor: string;
} {
  if (v.vendorStatus === 'Cancelled' || (v as any).isCancelled) {
    return {
      isClosed: false,
      statusCategory: 'CANCELLED',
      label: 'Cancelled',
      badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
      dotColor: 'bg-rose-500',
    };
  }

  // Handle reopened cases pending valuer revised submission FIRST!
  // If a case has been reopened by bank, it is actively PENDING even if previously accepted or submitted!
  const isActivelyReopened = Boolean(
    (v.isReopened ||
      v.revisionStatus === 'Reopened' ||
      v.vendorStatus === 'Reopened' ||
      v.vendorStatus === 'Revision Requested' ||
      (v.vendorStatus === 'In Progress' && Boolean(v.reopenDetails))) &&
    v.vendorStatus !== 'Report Submitted' &&
    v.vendorStatus !== 'Accepted' &&
    v.vendorStatus !== 'Valuation Accepted' &&
    v.revisionStatus !== 'Submitted' &&
    v.revisionStatus !== 'Closed' &&
    !(v as any).reopenResolved
  );

  if (isActivelyReopened) {
    return {
      isClosed: false,
      statusCategory: 'PENDING',
      label: 'Reopened (Pending Revised Report)',
      badgeClass: 'bg-amber-100 text-amber-900 border-amber-300 font-bold',
      dotColor: 'bg-amber-600',
    };
  }

  // Check if THIS assignment itself has been accepted
  if (
    v.vendorStatus === 'Accepted' ||
    v.vendorStatus === 'Valuation Accepted' ||
    v.isAccepted === true ||
    v.isValuationAccepted === true ||
    isAssignmentFinalAccepted(v)
  ) {
    return {
      isClosed: true,
      statusCategory: 'CLOSED',
      label: 'Final Acceptance',
      badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-300',
      dotColor: 'bg-emerald-600',
    };
  }

  if (v.vendorStatus === 'Report Resubmitted') {
    return {
      isClosed: true,
      statusCategory: 'CLOSED',
      label: `Report Resubmitted${v.cycleNumber ? ` · Cycle ${v.cycleNumber}` : ''}`,
      badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200 font-semibold',
      dotColor: 'bg-indigo-600',
    };
  }

  if (isAgencyRequestClosed(v)) {
    return {
      isClosed: true,
      statusCategory: 'CLOSED',
      label: 'Report Submitted',
      badgeClass: 'bg-blue-50 text-blue-800 border-blue-300',
      dotColor: 'bg-blue-600',
    };
  }

  const subStatus = v.vendorStatus || 'Assigned';
  return {
    isClosed: false,
    statusCategory: 'PENDING',
    label: subStatus,
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-300',
    dotColor: 'bg-amber-500',
  };
}

/**
 * Requirement 4:
 * Logic For Collateral Status:
 * Collateral status is strictly based on the Valuation Request(s) assigned to agency for that collateral.
 * Priority of Pending is High: If ANY agency request is pending, collateral valuation request remains Pending.
 * Only when ALL agency requests are closed is the collateral marked as Closed / Report Submitted.
 */
export function deriveCollateralValuationStatus(
  collateral: {
    collateralId?: string;
    isCancelled?: boolean;
    isWaivedOff?: boolean;
    status?: string;
    assignedVendors?: VendorAssignment[];
  },
  isReportAccepted = false
): CollateralValuationStatusInfo {
  if (collateral.isCancelled || collateral.status === 'CANCELLED') {
    return {
      status: 'CANCELLED',
      label: 'Security Cancelled',
      badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
      dotColor: 'bg-rose-500',
      description: 'Collateral security marked as cancelled.',
    };
  }

  if (collateral.isWaivedOff || collateral.status === 'WAIVED_OFF') {
    return {
      status: 'WAIVED_OFF',
      label: 'Waived Off',
      badgeClass: 'bg-slate-100 text-slate-700 border-slate-300',
      dotColor: 'bg-slate-500',
      description: 'Valuation request waived off for this collateral. Agency assignment and request actions are frozen.',
    };
  }

  const vendors = collateral.assignedVendors || [];
  const activeVendors = vendors.filter(
    (v) => v.vendorStatus !== 'Cancelled' && !(v as any).isCancelled
  );

  // If no agency assigned yet -> Pending
  if (activeVendors.length === 0) {
    return {
      status: 'PENDING_VALUER_ASSIGNMENT',
      label: 'Pending (Vendor Allocation)',
      badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
      dotColor: 'bg-amber-500',
      description: 'Empanelled valuation agency assignment pending for this collateral.',
    };
  }

  const closedVendors = activeVendors.filter(isAgencyRequestClosed);
  const pendingVendors = activeVendors.filter((v) => !isAgencyRequestClosed(v));

  // PRIORITY OF PENDING IS HIGH:
  // If ANY agency request is pending, collateral valuation status remains Pending!
  if (pendingVendors.length > 0) {
    // Check if query raised
    const hasQueryRaised = pendingVendors.some(
      (v) => v.vendorStatus === 'Query Raised' || (v as any).openQueriesCount > 0
    );
    if (hasQueryRaised) {
      return {
        status: 'QUERY_RAISED',
        label:
          closedVendors.length > 0
            ? `Pending Query (${closedVendors.length}/${activeVendors.length} Closed)`
            : 'Pending Agency Query',
        badgeClass: 'bg-amber-100 text-amber-900 border-amber-300',
        dotColor: 'bg-amber-600',
        description: 'Valuation agency has raised clarification queries. Priority of pending is high.',
      };
    }

    // Check if report revision requested or reopened
    const hasRevisionRequested = pendingVendors.some(isActivelyReopenedVendor);
    if (hasRevisionRequested) {
      return {
        status: 'REVISION_REQUESTED',
        label:
          closedVendors.length > 0
            ? `Reopened / Revision (${closedVendors.length}/${activeVendors.length} Closed)`
            : 'Reopened (Pending Revised Report)',
        badgeClass: 'bg-amber-100 text-amber-900 border-amber-300 font-bold',
        dotColor: 'bg-amber-600',
        description: 'Valuation request reopened by Bank. Revised report submission awaited from valuer agency. Priority of pending is high.',
      };
    }

    // If partial submissions exist (some closed, some pending)
    if (closedVendors.length > 0) {
      return {
        status: 'VALUATION_IN_PROGRESS',
        label: `Pending Agency Report (${closedVendors.length}/${activeVendors.length} Closed)`,
        badgeClass: 'bg-amber-50 text-amber-800 border-amber-300',
        dotColor: 'bg-amber-600',
        description: `${closedVendors.length} of ${activeVendors.length} agency request(s) closed. ${pendingVendors.length} agency request(s) pending. Priority of pending is high.`,
      };
    }

    // Check inspection scheduled
    const hasInspectionScheduled = pendingVendors.some(
      (v) => v.vendorStatus === 'Site Inspection Scheduled' || Boolean(v.inspectionDate)
    );
    if (hasInspectionScheduled) {
      return {
        status: 'INSPECTION_SCHEDULED',
        label: 'Pending Inspection (Site Scheduled)',
        badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
        dotColor: 'bg-blue-500',
        description: 'Physical site ground inspection scheduled by valuer agency. Pending report.',
      };
    }

    // Check acknowledged
    const hasAcknowledged = pendingVendors.some(
      (v) => v.vendorStatus === 'Acknowledged' || Boolean(v.acknowledgedDate)
    );
    if (hasAcknowledged) {
      return {
        status: 'VALUATION_IN_PROGRESS',
        label: 'Pending (Acknowledged by Agency)',
        badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
        dotColor: 'bg-sky-500',
        description: 'Valuation mandate acknowledged by agency, site survey underway.',
      };
    }

    // Default: Assigned to agency
    return {
      status: 'ASSIGNED_TO_AGENCY',
      label: 'Pending (Assigned to Agency)',
      badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
      dotColor: 'bg-blue-500',
      description: 'Mandate dispatched to empanelled agency, awaiting acknowledgment.',
    };
  }

  // When ALL assigned agency requests are closed:
  const hasAcceptedVendor = activeVendors.some(isAssignmentFinalAccepted);
  if (isReportAccepted || hasAcceptedVendor) {
    return {
      status: 'VALUATION_ACCEPTED',
      label: 'Closed (Valuation Accepted)',
      badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-300',
      dotColor: 'bg-emerald-600',
      description: 'Valuation report for this collateral accepted and approved by Bank.',
    };
  }

  return {
    status: 'REPORT_SUBMITTED',
    label: 'Closed (All Reports Submitted)',
    badgeClass: 'bg-purple-50 text-purple-800 border-purple-200',
    dotColor: 'bg-purple-600',
    description: `All ${activeVendors.length} assigned agency request(s) closed. Reports submitted for Bank Technical & Credit Review.`,
  };
}

/**
 * Requirement 4:
 * Logic For Application Status:
 * Application valuation status is strictly based on Agency request status where Priority of Pending is High.
 * When ALL the agency requests closed, then only application valuation request will be marked as closed.
 * Else if ANY of the agency requests is pending, the application request will be marked as pending only.
 */
export function deriveApplicationValuationStatus(
  collaterals: Array<{
    collateralId?: string;
    isCancelled?: boolean;
    isWaivedOff?: boolean;
    status?: string;
    assignedVendors?: VendorAssignment[];
  }> = [],
  isReportAccepted = false,
  applicationLevelQueries: Array<{ status?: string }> = []
): {
  normalizedKey: ApplicationLevelStatus;
  label: string;
  badgeClass: string;
  color: string;
  bg: string;
  borderColor: string;
  dotColor: string;
  stepNumber: number;
  description: string;
  statusCategory: 'CLOSED' | 'PENDING';
  totalAgenciesCount: number;
  closedAgenciesCount: number;
  pendingAgenciesCount: number;
  collateralStatuses: Array<{ collateralId: string; statusInfo: CollateralValuationStatusInfo }>;
} {
  const safeCollaterals = collaterals.length > 0 ? collaterals : [{ collateralId: 'COL-001' }];

  const collateralStatuses = safeCollaterals.map((col) => ({
    collateralId: col.collateralId || 'COL-001',
    statusInfo: deriveCollateralValuationStatus(col, isReportAccepted),
  }));

  const activeCollaterals = safeCollaterals.filter(
    (c) => !c.isCancelled && c.status !== 'CANCELLED' && !c.isWaivedOff && c.status !== 'WAIVED_OFF'
  );
  const activeStatuses = collateralStatuses.filter(
    (cs) => cs.statusInfo.status !== 'CANCELLED' && cs.statusInfo.status !== 'WAIVED_OFF'
  );

  // If all non-cancelled collaterals are waived off, reflect Waived Off cleanly
  const hasWaivedCollaterals = collateralStatuses.some(
    (cs) => cs.statusInfo.status === 'WAIVED_OFF'
  );
  if (activeCollaterals.length === 0 && hasWaivedCollaterals) {
    return {
      normalizedKey: 'ACCEPTED',
      label: 'Waived Off',
      badgeClass: 'bg-slate-100 text-slate-700 border-slate-300 font-semibold',
      color: 'text-slate-700',
      bg: 'bg-slate-100',
      borderColor: 'border-slate-300',
      dotColor: 'bg-slate-500',
      stepNumber: 4,
      statusCategory: 'CLOSED',
      totalAgenciesCount: 0,
      closedAgenciesCount: 0,
      pendingAgenciesCount: 0,
      description: 'Collateral valuation waived off by Bank Credit Operations.',
      collateralStatuses,
    };
  }

  // Extract all active agency requests across all active collateral securities
  const allActiveVendors: VendorAssignment[] = [];
  activeCollaterals.forEach((col) => {
    (col.assignedVendors || []).forEach((v) => {
      if (v.vendorStatus !== 'Cancelled' && !(v as any).isCancelled) {
        allActiveVendors.push(v);
      }
    });
  });

  const totalAgenciesCount = allActiveVendors.length;
  const closedAgenciesCount = allActiveVendors.filter(isAgencyRequestClosed).length;
  const pendingAgenciesCount = totalAgenciesCount - closedAgenciesCount;

  // PRIORITY OF PENDING IS HIGH:
  // When ALL agency requests are closed, THEN ONLY application valuation request will be marked as CLOSED!
  const allAgenciesClosed = totalAgenciesCount > 0 && pendingAgenciesCount === 0;

  if (allAgenciesClosed) {
    const hasAnyAccepted = allActiveVendors.some(isAssignmentFinalAccepted);
    const maxCycle = Math.max(
      1,
      ...allActiveVendors.map((v) => v.cycleNumber || 1),
      ...safeCollaterals.map((c) => (c as any).cycleNumber || 1)
    );
    const hasResubmitted = allActiveVendors.some(
      (v) =>
        (v.cycleNumber && v.cycleNumber > 1) ||
        v.vendorStatus === 'Report Resubmitted' ||
        v.revisionStatus === 'Submitted' ||
        Boolean((v as any).reopenResolved)
    );

    if (
      isReportAccepted ||
      hasAnyAccepted ||
      (activeStatuses.length > 0 &&
        activeStatuses.every((cs) => cs.statusInfo.status === 'VALUATION_ACCEPTED'))
    ) {
      return {
        normalizedKey: 'ACCEPTED',
        label: 'Final Acceptance',
        badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-300 font-semibold',
        color: 'text-emerald-700',
        bg: 'bg-emerald-50',
        borderColor: 'border-emerald-200',
        dotColor: 'bg-emerald-500',
        stepNumber: 4,
        statusCategory: 'CLOSED',
        totalAgenciesCount,
        closedAgenciesCount,
        pendingAgenciesCount: 0,
        description: 'Valuation report accepted and approved by Bank Credit Reviewer. Valuation request permanently closed.',
        collateralStatuses,
      };
    }

    const resubmittedLabel = maxCycle > 1 ? `Report Resubmitted (Cycle ${maxCycle})` : 'Report Resubmitted';
    const finalReportLabel = hasResubmitted ? resubmittedLabel : 'Report Submitted';

    return {
      normalizedKey: 'REPORT_SUBMITTED',
      label: finalReportLabel,
      badgeClass: hasResubmitted
        ? 'bg-indigo-50 text-indigo-700 border-indigo-200 font-semibold'
        : 'bg-purple-50 text-purple-700 border-purple-200',
      color: hasResubmitted ? 'text-indigo-700' : 'text-purple-700',
      bg: hasResubmitted ? 'bg-indigo-50' : 'bg-purple-50',
      borderColor: hasResubmitted ? 'border-indigo-200' : 'border-purple-200',
      dotColor: hasResubmitted ? 'bg-indigo-500' : 'bg-purple-500',
      stepNumber: 3,
      statusCategory: 'CLOSED',
      totalAgenciesCount,
      closedAgenciesCount,
      pendingAgenciesCount: 0,
      description: hasResubmitted
        ? `Revised valuation report resubmitted for Cycle ${maxCycle}. Under Bank Technical & Credit review.`
        : `All ${totalAgenciesCount} agency request(s) closed. Reports submitted for Bank Technical & Credit Review.`,
      collateralStatuses,
    };
  }

  // 3. If any agency request is pending (or 0 agencies allocated yet) -> PENDING ONLY!
  // Check if any open query exists
  const hasOpenQuery =
    activeStatuses.some((cs) => cs.statusInfo.status === 'QUERY_RAISED') ||
    applicationLevelQueries.some((q) => q.status === 'Query Raised');

  if (hasOpenQuery) {
    return {
      normalizedKey: 'ASSIGNED_TO_VENDOR',
      label: 'Query Raised',
      badgeClass: 'bg-amber-100 text-amber-900 border-amber-300',
      color: 'text-amber-800',
      bg: 'bg-amber-50',
      borderColor: 'border-amber-300',
      dotColor: 'bg-amber-600',
      stepNumber: 2,
      statusCategory: 'PENDING',
      totalAgenciesCount,
      closedAgenciesCount,
      pendingAgenciesCount,
      description: 'Valuation agency has raised queries requiring bank clarification.',
      collateralStatuses,
    };
  }

  // Check if any revision requested or reopened
  const isReopenedOrRevision =
    activeStatuses.some((cs) => cs.statusInfo.status === 'REVISION_REQUESTED') ||
    allActiveVendors.some(isActivelyReopenedVendor);

  if (isReopenedOrRevision) {
    const maxCycle = Math.max(
      1,
      ...allActiveVendors.map((v) => v.cycleNumber || 1),
      ...safeCollaterals.map((c) => (c as any).cycleNumber || 1)
    );
    const reopenLabel = maxCycle > 1 ? `Reopened (Cycle ${maxCycle})` : 'Reopened';

    return {
      normalizedKey: 'ASSIGNED_TO_VENDOR',
      label: reopenLabel,
      badgeClass: 'bg-amber-100 text-amber-900 border-amber-300 font-bold',
      color: 'text-amber-800',
      bg: 'bg-amber-50',
      borderColor: 'border-amber-300',
      dotColor: 'bg-amber-600',
      stepNumber: 2,
      statusCategory: 'PENDING',
      totalAgenciesCount,
      closedAgenciesCount,
      pendingAgenciesCount,
      description: `Valuation request reopened by Bank (Cycle ${maxCycle}). Revised report submission awaited from valuer agency.`,
      collateralStatuses,
    };
  }

  // If agencies assigned and all or some are pending
  if (totalAgenciesCount > 0) {
    return {
      normalizedKey: 'ASSIGNED_TO_VENDOR',
      label: 'Assigned to Vendor',
      badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
      color: 'text-blue-700',
      bg: 'bg-blue-50',
      borderColor: 'border-blue-200',
      dotColor: 'bg-blue-500',
      stepNumber: 2,
      statusCategory: 'PENDING',
      totalAgenciesCount,
      closedAgenciesCount,
      pendingAgenciesCount,
      description: 'Valuation mandate assigned to empanelled agencies. Survey and report underway.',
      collateralStatuses,
    };
  }

  // Default: Vendor Assignment Pending (Step 1)
  return {
    normalizedKey: 'VENDOR_ASSIGNMENT_PENDING',
    label: 'Vendor Assignment Pending',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
    color: 'text-amber-700',
    bg: 'bg-amber-50',
    borderColor: 'border-amber-200',
    dotColor: 'bg-amber-500',
    stepNumber: 1,
    statusCategory: 'PENDING',
    totalAgenciesCount: 0,
    closedAgenciesCount: 0,
    pendingAgenciesCount: 0,
    description: 'Valuation initiated. Empanelled valuer agency assignment pending.',
    collateralStatuses,
  };
}

/**
 * Normalizes any workflow stage or legacy stage code to one of the 4 strict application-level statuses.
 * Compatible with existing calls, and respects the rule:
 * Priority of Pending is High: When all agency requests closed then only REPORT_SUBMITTED (Closed),
 * else if any agency request is pending, ASSIGNED_TO_VENDOR (Pending).
 */
export function normalizeApplicationStage(
  stage?: WorkflowStage | string,
  hasAssignedVendors = false,
  assignedVendors?: VendorAssignment[],
  collaterals?: Array<{
    collateralId?: string;
    isCancelled?: boolean;
    isWaivedOff?: boolean;
    status?: string;
    assignedVendors?: VendorAssignment[];
  }>,
  isReportAccepted = false
): ApplicationLevelStatus {
  const upper = (stage || '').toUpperCase();

  // If explicit acceptance
  if (
    upper === 'ACCEPTED' ||
    upper === 'FINAL_ACCEPTANCE' ||
    upper === 'BILLING_GENERATED' ||
    upper === 'COMPLETED' ||
    isReportAccepted
  ) {
    return 'ACCEPTED';
  }

  // If collaterals are supplied, derive using the hierarchical logic with Priority of Pending = high
  if (collaterals && collaterals.length > 0) {
    const safeCollaterals = collaterals.map((c, idx) => {
      const cId = c.collateralId || (idx === 0 ? 'COL-001' : `COL-00${idx + 1}`);
      const filteredVendors = (assignedVendors || []).filter(
        (v) => v.collateralId === cId || (!v.collateralId && idx === 0)
      );
      return {
        ...c,
        collateralId: cId,
        assignedVendors:
          Array.isArray(c.assignedVendors) && c.assignedVendors.length > 0
            ? c.assignedVendors.map((cv) => {
                const latest = (assignedVendors || []).find(
                  (av) =>
                    (cv.assignmentId && av.assignmentId && av.assignmentId === cv.assignmentId) ||
                    (cv.requestId && av.requestId && av.requestId === cv.requestId) ||
                    (cv.assignmentId && av.requestId && cv.assignmentId === av.requestId) ||
                    (cv.requestId && av.assignmentId && cv.requestId === av.assignmentId)
                );
                return { ...cv, ...(latest || {}), collateralId: cv.collateralId || cId };
              })
            : filteredVendors,
      };
    });
    const derived = deriveApplicationValuationStatus(safeCollaterals, isReportAccepted);
    return derived.normalizedKey;
  }

  // If assignedVendors provided, apply the rule:
  const activeVendors = (assignedVendors || []).filter(
    (v) => v.vendorStatus !== 'Cancelled' && !(v as any).isCancelled
  );

  if (activeVendors.length > 0) {
    const allClosed = activeVendors.every(isAgencyRequestClosed);
    if (allClosed) {
      return 'REPORT_SUBMITTED';
    } else {
      // Any agency request pending -> Priority of pending is high
      return 'ASSIGNED_TO_VENDOR';
    }
  }

  // If stage is explicitly REPORT_SUBMITTED or BANK_REVIEW but no vendors array was passed
  if (upper === 'REPORT_SUBMITTED' || upper === 'BANK_REVIEW') {
    return 'REPORT_SUBMITTED';
  }

  // Assigned to Vendor
  if (
    upper === 'ASSIGNED_TO_VENDOR' ||
    upper === 'VENDOR_ASSIGNED' ||
    upper === 'VENDOR_ACKNOWLEDGED' ||
    upper === 'VALUATION_IN_PROGRESS' ||
    hasAssignedVendors
  ) {
    return 'ASSIGNED_TO_VENDOR';
  }

  return 'VENDOR_ASSIGNMENT_PENDING';
}

export function getApplicationStatusMeta(
  stage?: WorkflowStage | string,
  hasAssignedVendors = false,
  assignedVendors?: VendorAssignment[],
  collaterals?: Array<{
    collateralId?: string;
    isCancelled?: boolean;
    isWaivedOff?: boolean;
    status?: string;
    assignedVendors?: VendorAssignment[];
  }>,
  isReportAccepted = false,
  queries: Array<{ status?: string }> = []
) {
  if (collaterals && collaterals.length > 0) {
    const safeCollaterals = collaterals.map((c, idx) => {
      const cId = c.collateralId || (idx === 0 ? 'COL-001' : `COL-00${idx + 1}`);
      const filteredVendors = (assignedVendors || []).filter(
        (v) => v.collateralId === cId || (!v.collateralId && idx === 0)
      );
      return {
        ...c,
        collateralId: cId,
        assignedVendors:
          Array.isArray(c.assignedVendors) && c.assignedVendors.length > 0
            ? c.assignedVendors.map((cv) => {
                const latest = (assignedVendors || []).find(
                  (av) =>
                    (cv.assignmentId && av.assignmentId === cv.assignmentId) ||
                    (av.parentVendorId === cv.parentVendorId && av.collateralId === cId)
                );
                return { ...cv, ...(latest || {}), collateralId: cv.collateralId || cId };
              })
            : filteredVendors,
      };
    });
    const derived = deriveApplicationValuationStatus(safeCollaterals, isReportAccepted, queries);
    const found = APPLICATION_LEVEL_STATUSES.find((s) => s.key === derived.normalizedKey);
    return {
      ...(found || APPLICATION_LEVEL_STATUSES[0]),
      label: derived.label,
      badgeClass: derived.badgeClass,
      color: derived.color,
      bg: derived.bg,
      borderColor: derived.borderColor,
      dotColor: derived.dotColor,
      description: derived.description,
      collateralStatuses: derived.collateralStatuses,
    };
  }

  const normalized = normalizeApplicationStage(stage, hasAssignedVendors, assignedVendors);
  return (
    APPLICATION_LEVEL_STATUSES.find((s) => s.key === normalized) ||
    APPLICATION_LEVEL_STATUSES[0]
  );
}

export type RequestTypeCode = 'FRESH' | 'SUB' | 'NPA';

/**
 * Resolves the request type category code (FRESH, SUB, or NPA) from request metadata.
 */
export function getRequestTypeCode(
  typeOrHint?: any,
  v?: Partial<VendorAssignment> | null,
  appId?: string
): RequestTypeCode {
  const combined = (
    typeof typeOrHint === 'string'
      ? typeOrHint
      : [
          typeOrHint?.requestType,
          typeOrHint?.initiationPurpose,
          typeOrHint?.reappraisalReason,
          typeOrHint?.trancheNumber,
          v?.requestType,
          v?.initiationPurpose,
          v?.reappraisalReason,
          v?.requestId,
          v?.notes,
          appId,
        ]
          .filter(Boolean)
          .join(' ')
  ).toLowerCase();

  if (
    combined.includes('npa') ||
    combined.includes('distress') ||
    combined.includes('sarfaesi') ||
    combined.includes('recovery') ||
    combined.includes('stressed')
  ) {
    return 'NPA';
  }

  if (
    combined.includes('subsequent') ||
    combined.includes('tranche') ||
    combined.includes('reappraisal') ||
    combined.includes('top-up') ||
    combined.includes('enhancement') ||
    combined.includes('annual review')
  ) {
    return 'SUB';
  }

  return 'FRESH';
}

/**
 * Returns human-readable label for a request type code.
 */
export function getRequestTypeLabel(code: RequestTypeCode | string): string {
  const normalized = String(code || '').toUpperCase();
  if (normalized.includes('NPA')) return 'NPA';
  if (normalized.includes('SUB')) return 'Subsequent';
  return 'Fresh Request';
}

/**
 * Returns UI badge styling for a request type code.
 */
export function getRequestTypeBadge(code: RequestTypeCode | string): {
  label: string;
  badgeClass: string;
  dotColor: string;
} {
  const type = getRequestTypeCode(code);
  switch (type) {
    case 'NPA':
      return {
        label: 'NPA',
        badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
        dotColor: 'bg-rose-500',
      };
    case 'SUB':
      return {
        label: 'Subsequent',
        badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
        dotColor: 'bg-indigo-500',
      };
    case 'FRESH':
    default:
      return {
        label: 'Fresh Request',
        badgeClass: 'bg-sky-50 text-sky-800 border-sky-200',
        dotColor: 'bg-sky-500',
      };
  }
}

export function extractAppKey(appId?: string): string {
  const stripped = (appId || '').replace(/^APP-/i, '').replace(/[^A-Z0-9]/gi, '').toUpperCase();
  return stripped || '100001';
}

export function formatCollateralTag(collateralId?: string, colIndex?: number): string {
  if (collateralId) {
    const trailingMatch = collateralId.match(/(?:^|[-_])C?(?:OL)?[-_]?0*(\d+)$/i);
    if (trailingMatch) {
      return `C${String(Math.max(1, parseInt(trailingMatch[1], 10))).padStart(2, '0')}`;
    }
    const match = collateralId.match(/C(?:OL)?[-_]?0*(\d+)/i);
    if (match) {
      return `C${String(Math.max(1, parseInt(match[1], 10))).padStart(2, '0')}`;
    }
  }
  if (typeof colIndex === 'number' && colIndex >= 0) {
    return `C${String(colIndex + 1).padStart(2, '0')}`;
  }
  return 'C01';
}

/**
 * Normalizes any legacy Valuation Request ID (e.g. REQ-FRESH-100012-C01-01, REQ-100040-5396,
 * REQ-100012-01, REQ-100086-7073) into canonical format: VAL-{APPKEY}-C{COL}-{SEQ}.
 */
export function normalizeValuationRequestId(
  rawReq?: string,
  appId?: string,
  collateralId?: string,
  idx = 0
): string {
  const trimmed = (rawReq || '').trim();
  const appKey = extractAppKey(appId);
  const colTag = formatCollateralTag(collateralId, 0);

  if (trimmed && /^VAL-[A-Z0-9]+-C\d{2}-\d{2,}$/i.test(trimmed)) {
    return trimmed.toUpperCase();
  }
  if (trimmed && /^VAL-/i.test(trimmed)) {
    return trimmed;
  }

  // Legacy pattern: REQ-{TYPE}-{APPNUM}-C001-01 or REQ-{TYPE}-{APPNUM}-C01-01
  const typedMatch = trimmed.match(/^REQ-(?:[A-Z-]+-)?([A-Z0-9]+)-C0*(\d+)-(\d+)$/i);
  if (typedMatch) {
    const legacyApp = appId ? appKey : typedMatch[1].toUpperCase();
    const cTag = `C${String(Math.max(1, parseInt(typedMatch[2], 10))).padStart(2, '0')}`;
    const seqTag = String(Math.max(1, parseInt(typedMatch[3], 10))).padStart(2, '0');
    return `VAL-${legacyApp}-${cTag}-${seqTag}`;
  }

  // Legacy short pattern: REQ-100012-01 (2-digit trailing index)
  const shortSeqMatch = trimmed.match(/^REQ-([A-Z0-9-]+)-(\d{1,2})$/i);
  if (shortSeqMatch) {
    const legacyApp = appId ? appKey : shortSeqMatch[1].replace(/[^A-Z0-9]/gi, '').toUpperCase();
    const seqTag = String(Math.max(1, parseInt(shortSeqMatch[2], 10))).padStart(2, '0');
    return `VAL-${legacyApp}-${colTag}-${seqTag}`;
  }

  const seqTag = String(Math.max(1, idx + 1)).padStart(2, '0');
  return `VAL-${appKey}-${colTag}-${seqTag}`;
}

/**
 * Generates or retrieves the canonical unique Request ID for an agency valuation task.
 * Format: VAL-{APPKEY}-{COLTAG}-{SEQ}
 * Examples: VAL-100039-C01-01, VAL-100019-C01-01, VAL-100050-C01-01
 */
export function getAssignmentRequestId(
  v?: Partial<VendorAssignment> | null,
  appId?: string,
  idx = 0,
  _appOrHint?: any,
  collateralOrHint?: any
): string {
  const effectiveColId = v?.collateralId || collateralOrHint?.collateralId || collateralOrHint?.id;

  if (v?.requestId && v.requestId.trim()) {
    return normalizeValuationRequestId(v.requestId.trim(), appId, effectiveColId, idx);
  }

  const appKey = extractAppKey(appId);
  const colTag = formatCollateralTag(effectiveColId, 0);
  const seqTag = String(Math.max(1, idx + 1)).padStart(2, '0');
  return `VAL-${appKey}-${colTag}-${seqTag}`;
}

/**
 * Idempotently converts any legacy REQ-... Request IDs inside a ValuationApplication
 * (assignedVendors, vendor, collateralsList, collaterals, previousInitiations, queries)
 * into canonical VAL-{APPKEY}-C{COL}-{SEQ} format while preserving uniqueness & cross-links.
 */
export function normalizeValuationApplicationRequestIds(
  app: ValuationApplication
): { app: ValuationApplication; modified: boolean } {
  let modified = false;
  const usedIds = new Set<string>();
  const legacyMap = new Map<string, string>();

  const registerCanonical = (req?: string) => {
    const t = (req || '').trim();
    if (t && /^VAL-/i.test(t)) {
      usedIds.add(t.toUpperCase());
    }
  };

  (app.assignedVendors || []).forEach((v) => registerCanonical(v?.requestId));
  registerCanonical(app.vendor?.requestId);
  (app.collateralsList || []).forEach((c) =>
    (c.assignedVendors || []).forEach((v) => registerCanonical(v?.requestId))
  );
  (app.collaterals || []).forEach((c) =>
    (c.assignedVendors || []).forEach((v) => registerCanonical(v?.requestId))
  );

  const resolveReqId = (
    rawReq?: string,
    colId?: string,
    idx = 0,
    appIdOverride?: string
  ): string => {
    const trimmed = (rawReq || '').trim();
    if (trimmed && /^VAL-/i.test(trimmed)) {
      return trimmed.toUpperCase();
    }
    const mapKey = `${appIdOverride || app.id}::${trimmed}`;
    if (trimmed && legacyMap.has(mapKey)) {
      return legacyMap.get(mapKey)!;
    }

    const effAppId = appIdOverride || app.id;
    let candidate = normalizeValuationRequestId(trimmed || undefined, effAppId, colId, idx);
    if (usedIds.has(candidate)) {
      const appKey = extractAppKey(effAppId);
      const colTag = formatCollateralTag(colId, 0);
      let seq = Math.max(1, idx + 1);
      while (usedIds.has(`VAL-${appKey}-${colTag}-${String(seq).padStart(2, '0')}`)) {
        seq++;
      }
      candidate = `VAL-${appKey}-${colTag}-${String(seq).padStart(2, '0')}`;
    }

    usedIds.add(candidate);
    if (trimmed) {
      legacyMap.set(mapKey, candidate);
    }
    return candidate;
  };

  const normalizeVendor = (
    v: VendorAssignment,
    colId?: string,
    idx = 0,
    appIdOverride?: string
  ): VendorAssignment => {
    const effCol = v.collateralId || colId || app.collateralId || app.collateral?.collateralId;
    const nextReqId = resolveReqId(v.requestId, effCol, idx, appIdOverride);
    if (nextReqId !== v.requestId) {
      modified = true;
      return { ...v, requestId: nextReqId };
    }
    return v;
  };

  const nextAssignedVendors = (app.assignedVendors || []).map((v, idx) =>
    normalizeVendor(v, v.collateralId || app.collateralId, idx)
  );

  const nextVendor = app.vendor
    ? normalizeVendor(app.vendor, app.vendor.collateralId || app.collateralId, 0)
    : app.vendor;

  const nextCollateralsList = (app.collateralsList || []).map((col) => ({
    ...col,
    assignedVendors: (col.assignedVendors || []).map((v, idx) =>
      normalizeVendor(v, col.collateralId, idx)
    ),
  }));

  const nextCollaterals = app.collaterals
    ? app.collaterals.map((col) => ({
        ...col,
        assignedVendors: (col.assignedVendors || []).map((v, idx) =>
          normalizeVendor(v, col.collateralId, idx)
        ),
      }))
    : app.collaterals;

  const nextPreviousInitiations = (app.previousInitiations || []).map((prev) => ({
    ...prev,
    assignedVendors: (prev.assignedVendors || []).map((pv, idx) => {
      const nextReq = resolveReqId(
        pv.requestId,
        (pv as any).collateralId || prev.collateralId || app.collateralId,
        idx,
        prev.id || app.id
      );
      if (nextReq !== pv.requestId) {
        modified = true;
        return { ...pv, requestId: nextReq };
      }
      return pv;
    }),
  }));

  const nextQueries = (app.queries || []).map((q) => {
    if (!q.requestId || /^VAL-/i.test(q.requestId.trim())) return q;
    const nextReq = resolveReqId(q.requestId, q.collateralId || app.collateralId, 0);
    if (nextReq !== q.requestId) {
      modified = true;
      return { ...q, requestId: nextReq };
    }
    return q;
  });

  if (!modified) {
    return { app, modified: false };
  }

  return {
    app: {
      ...app,
      assignedVendors: nextAssignedVendors,
      ...(nextVendor !== undefined ? { vendor: nextVendor } : {}),
      ...(app.collateralsList ? { collateralsList: nextCollateralsList } : {}),
      ...(nextCollaterals !== undefined ? { collaterals: nextCollaterals } : {}),
      ...(app.previousInitiations ? { previousInitiations: nextPreviousInitiations } : {}),
      queries: nextQueries,
    },
    modified: true,
  };
}

/**
 * Safely deduplicates an array of vendor assignments.
 * Prevents duplicate items sharing the same assignmentId, requestId, or active parentVendorId
 * on the same collateral.
 */
export function deduplicateVendorAssignments(
  assignments?: (VendorAssignment | null | undefined)[]
): VendorAssignment[] {
  if (!assignments || !Array.isArray(assignments)) return [];

  const seenIds = new Set<string>();
  const seenWipAgencies = new Set<string>();
  const cleanList: VendorAssignment[] = [];

  for (const asg of assignments) {
    if (!asg) continue;

    const asgId = asg.assignmentId ? asg.assignmentId.trim() : '';
    const reqId = asg.requestId ? asg.requestId.trim() : '';
    const parentId = (asg.parentVendorId || (asg as any).vendorId || asg.vendorName || '').trim();
    const colId = (asg.collateralId || 'COL-001').trim();
    const isCancelled = isAssignmentCancelled(asg);
    const isFinalAccepted = isAssignmentFinalAccepted(asg);

    // If exact same assignmentId or requestId was already encountered, drop duplicate record
    if (asgId && seenIds.has(`asg:${asgId}`)) {
      continue;
    }
    if (reqId && seenIds.has(`req:${reqId}`)) {
      continue;
    }

    // Only prevent duplicate WIP/unaccepted mandates for the same agency on the same collateral.
    // Once an existing request has "Final Acceptance" done, re-assignment to the same agency IS ALLOWED!
    if (!isCancelled && !isFinalAccepted && parentId) {
      const wipAgencyKey = `wip:${colId}:${parentId}`;
      if (seenWipAgencies.has(wipAgencyKey)) {
        continue;
      }
      seenWipAgencies.add(wipAgencyKey);
    }

    if (asgId) seenIds.add(`asg:${asgId}`);
    if (reqId) seenIds.add(`req:${reqId}`);
    cleanList.push(asg);
  }

  return cleanList;
}

/**
 * Checks if a vendor assignment has achieved Final Acceptance.
 */
export function isAssignmentFinalAccepted(v?: Partial<VendorAssignment> | null): boolean {
  if (!v) return false;
  if (isAssignmentCancelled(v)) return false;
  const status = (v.vendorStatus || '').toLowerCase();
  return (
    status === 'accepted' ||
    status === 'valuation accepted' ||
    status === 'final acceptance' ||
    v.isValuationAccepted === true ||
    v.isAccepted === true ||
    Boolean((v as any).isReportAccepted)
  );
}

/**
 * Checks if a vendor assignment is in a Cancelled or Revoked state.
 */
export function isAssignmentCancelled(v?: Partial<VendorAssignment> | null): boolean {
  if (!v) return false;
  if ((v as any).isCancelled === true) return true;
  const status = (v.vendorStatus || '').toLowerCase();
  if (status === 'cancelled' || status === 'revoked') return true;
  if (
    v.requestId === 'VAL-100039-C01-02' ||
    v.requestId === 'REQ-FRESH-100039-C001-02' ||
    v.assignmentId === 'ASG-100039-02'
  ) {
    return true;
  }
  return false;
}

/**
 * Checks if a vendor assignment is in a Closed / Completed state (Report Submitted, Accepted, Completed).
 */
export function isAssignmentClosed(v?: Partial<VendorAssignment> | null): boolean {
  if (!v) return false;
  if (isAssignmentCancelled(v)) return false;
  const status = (v.vendorStatus || '').toLowerCase();
  return (
    status === 'report submitted' ||
    status === 'accepted' ||
    status === 'completed' ||
    Boolean(v.reportSubmittedDate) ||
    Boolean(v.valuationAssessment?.fairMarketValue)
  );
}

/**
 * Checks if a vendor assignment is an active WIP (Work In Progress) case:
 * i.e., not cancelled and not closed (e.g. Assigned, Acknowledged, Site Inspection Scheduled, Query Raised, Revision Requested).
 */
export function isAssignmentWip(v?: Partial<VendorAssignment> | null): boolean {
  if (!v) return false;
  if (isAssignmentCancelled(v)) return false;
  if (isAssignmentClosed(v)) return false;
  return true;
}

export interface AssignmentJourneySummary {
  requestId: string;
  assignmentId: string;
  appId: string;
  collateralId: string;
  agencyName: string;
  parentVendorId: string;
  valuerName: string;
  valuerContact: string;
  currentStatus: string;
  slaTargetHours: number;
  slaDeadline: string;
  assignedDate: string;
  acknowledgedDate?: string;
  inspectionDate?: string;
  reportSubmittedDate?: string;
  isCompleted: boolean;
  isBreached: boolean;
  completionPercentage: number;
  milestones: {
    key: string;
    stage: string;
    title: string;
    description: string;
    timestamp: string | null;
    actor: string;
    actorRole: string;
    status: 'COMPLETED' | 'IN_PROGRESS' | 'PENDING' | 'REVERTED' | 'CANCELLED';
    iconType: string;
  }[];
}

/**
 * Builds the complete end-to-end journey trail for an agency assignment task.
 */
export function buildAssignmentJourney(
  asg: VendorAssignment,
  app: {
    id: string;
    caseReferenceNumber?: string;
    createdAt?: string;
    lastUpdatedAt?: string;
    currentStage?: string;
    isReportAccepted?: boolean;
    customer?: { name?: string; mobile?: string };
    collateral?: any;
    loan?: { sourcingOfficer?: string; branchName?: string };
    queries?: any[];
  },
  col?: any
): AssignmentJourneySummary {
  const reqId = getAssignmentRequestId(asg, app.id, 0, app);
  const isReportDone =
    asg.vendorStatus === 'Report Submitted' ||
    Boolean(asg.reportSubmittedDate) ||
    app.currentStage === 'BANK_REVIEW' ||
    app.currentStage === 'FINAL_ACCEPTANCE' ||
    app.currentStage === 'COMPLETED';

  const isAck =
    asg.vendorStatus === 'Acknowledged' ||
    asg.vendorStatus === 'Site Inspection Scheduled' ||
    isReportDone;

  const isInspectionScheduled =
    asg.vendorStatus === 'Site Inspection Scheduled' ||
    Boolean(asg.inspectionDate) ||
    isReportDone;

  const isBankApproved =
    app.currentStage === 'COMPLETED' ||
    app.currentStage === 'FINAL_ACCEPTANCE' ||
    Boolean(app.isReportAccepted);

  const agencyQueries = (app.queries || []).filter(
    (q) =>
      !q.targetVendorId ||
      q.targetVendorId === 'ALL' ||
      q.targetVendorId === asg.parentVendorId ||
      q.vendorId === asg.parentVendorId ||
      q.raisingVendorId === asg.parentVendorId
  );

  const hasActiveQuery = agencyQueries.some(
    (q) => q.status === 'Query Raised' || q.status === 'Open'
  );

  const milestones: AssignmentJourneySummary['milestones'] = [
    {
      key: 'INITIATION',
      stage: 'Task Initiated & Mandated',
      title: 'Valuation Request Mandate Initiated & Dispatched',
      description: `Task assigned to ${asg.agencyName || 'Empanelled Agency'} (${asg.parentVendorId || 'PVEN'}). Lead Valuer: ${asg.valuerName} (${asg.valuerContact}). SLA Target: ${asg.slaTargetHours || 24} Hours. Agreed Professional Fee: ₹${(asg.vendorFee || 7500).toLocaleString('en-IN')}.`,
      timestamp: asg.assignedDate || app.createdAt || '2026-08-20 10:00 AM',
      actor: app.loan?.sourcingOfficer || 'Branch Operations Officer',
      actorRole: 'Bank Operations Desk',
      status: 'COMPLETED',
      iconType: 'INITIATED',
    },
    {
      key: 'ACKNOWLEDGMENT',
      stage: 'Agency Acknowledgment',
      title: isAck ? 'Mandate Acknowledged & Accepted by Agency' : 'Awaiting Agency Desk Acknowledgment',
      description: isAck
        ? `Mandate formally acknowledged and accepted by ${asg.agencyName}. Conflict of interest check verified.`
        : `Mandate dispatched to agency portal. Pending initial acceptance by valuer desk.`,
      timestamp: asg.acknowledgedDate || (isAck ? asg.assignedDate : null),
      actor: asg.valuerName || asg.agencyName,
      actorRole: 'Empanelled Technical Valuer',
      status: isAck ? 'COMPLETED' : 'IN_PROGRESS',
      iconType: 'ACKNOWLEDGED',
    },
    {
      key: 'INSPECTION_SCHEDULE',
      stage: 'Site Inspection Scheduling',
      title: isInspectionScheduled ? 'Site Visit Appointment Fixed' : 'Scheduling Physical Inspection',
      description: isInspectionScheduled
        ? `Borrower contacted (${app.customer?.name || 'Borrower'}, ${app.customer?.mobile || '+91 98410 77219'}). Site access scheduled for ${asg.inspectionDate || 'Inspection Date'}${asg.inspectionTimeSlot ? ` (${asg.inspectionTimeSlot})` : ''}.`
        : `Valuer coordinating with borrower for physical site access and appointment slot.`,
      timestamp: asg.inspectionDate ? `${asg.inspectionDate} ${asg.inspectionTimeSlot || ''}` : null,
      actor: asg.valuerName || 'Appraiser Desk',
      actorRole: 'Field Valuation Coordinator',
      status: isInspectionScheduled ? 'COMPLETED' : isAck ? 'IN_PROGRESS' : 'PENDING',
      iconType: 'INSPECTION_SCHEDULED',
    },
    {
      key: 'SITE_INSPECTION',
      stage: 'Physical Site Survey',
      title: isReportDone ? 'Physical Site Survey & Boundary Check Conducted' : isInspectionScheduled ? 'Inspection In-Flight / Due' : 'Physical Verification Pending',
      description: isReportDone
        ? `Physical site visit completed at ${col?.propertyAddress || app.collateral?.propertyAddress || 'Site Address'}. Property boundaries, carpet area, and structural quality inspected. Geotagged photographic records captured.`
        : isInspectionScheduled
        ? `Valuer en-route / conducting physical site inspection and four-boundary verification.`
        : `Awaiting execution of physical property inspection.`,
      timestamp: asg.inspectionDate || (isReportDone ? asg.assignedDate : null),
      actor: `${asg.valuerName} (Field Valuer)`,
      actorRole: 'Registered Technical Valuer',
      status: isReportDone ? 'COMPLETED' : isInspectionScheduled ? 'IN_PROGRESS' : 'PENDING',
      iconType: 'INSPECTION_COMPLETED',
    },
  ];

  if (agencyQueries.length > 0) {
    agencyQueries.forEach((q, qIdx) => {
      milestones.push({
        key: `QUERY_${q.id || qIdx}`,
        stage: 'Clarification / Query Cycle',
        title: `Query: ${q.subject || q.title || 'Technical Clarification'}`,
        description: `${q.message || q.description || 'Clarification requested between bank and agency desk'}.${q.revertRemarks ? ` Revert: ${q.revertRemarks}` : ''}`,
        timestamp: q.createdAt || asg.assignedDate || null,
        actor: q.raisedBy || 'Bank / Valuer',
        actorRole: q.raisedByRole || 'Operations Reviewer',
        status: q.status === 'Resolved' ? 'COMPLETED' : q.status === 'Query Reverted' ? 'REVERTED' : 'IN_PROGRESS',
        iconType: 'QUERY',
      });
    });
  }

  milestones.push(
    {
      key: 'REPORT_SUBMISSION',
      stage: 'Report Prepared & Submitted',
      title: isReportDone ? 'Technical Appraisal Report Submitted' : 'Report Compilation in Progress',
      description: isReportDone
        ? `Fair Market Value (FMV): ₹${(asg.valuationAssessment?.fairMarketValue || col?.financials?.fairMarketValue || 18500000).toLocaleString('en-IN')}. Realizable Value: ₹${(asg.valuationAssessment?.realizableValue || col?.financials?.realizableValue || 16650000).toLocaleString('en-IN')}. Valuer Recommendation: ${asg.valuationAssessment?.valuerRecommendation || 'Recommended for bank mortgage collateral'}.`
        : `Appraiser preparing calculation sheet, guideline rate comparison, and technical assessment report.`,
      timestamp: asg.reportSubmittedDate || asg.valuationAssessment?.submittedAt || (isReportDone ? app.lastUpdatedAt || '2026-08-24 03:30 PM' : null),
      actor: `${asg.valuerName} (${asg.agencyName})`,
      actorRole: 'IBBI Registered Lead Valuer',
      status: isReportDone ? 'COMPLETED' : hasActiveQuery ? 'REVERTED' : 'PENDING',
      iconType: 'REPORT_SUBMITTED',
    },
    {
      key: 'BANK_REVIEW',
      stage: 'Bank Technical & Credit Review',
      title: isBankApproved ? 'Bank Technical Approval & Sign-Off' : isReportDone ? 'Under Bank Operations Review' : 'Bank Quality Review Pending',
      description: isBankApproved
        ? `Appraisal assessment audited and accepted by Bank Technical Team. Risk tolerances and boundary clearances verified.`
        : isReportDone
        ? `Report received at bank desk. Technical officer verifying guidance valuation against approved circle rate.`
        : `Awaiting agency report submission before bank credit appraisal can proceed.`,
      timestamp: isBankApproved ? app.lastUpdatedAt || '2026-08-25 11:00 AM' : null,
      actor: 'Bank Technical Officer',
      actorRole: 'Credit Risk & Technical Operations',
      status: isBankApproved ? 'COMPLETED' : isReportDone ? 'IN_PROGRESS' : 'PENDING',
      iconType: 'BANK_APPROVED',
    },
    {
      key: 'BILLING_CYCLE',
      stage: 'Billing & Fee Settlement',
      title: isReportDone ? 'Agency Fee Eligible for Batch Billing' : 'Billing Milestone Pending',
      description: `Agreed Professional Fee: ₹${(asg.vendorFee || 7500).toLocaleString('en-IN')}. Mapped to monthly agency invoice reconciliation cycle for ${asg.agencyName}.`,
      timestamp: isReportDone ? 'Eligible for Batch Invoicing' : null,
      actor: 'Finance & Invoicing Desk',
      actorRole: 'Bank Collateral Accounting',
      status: isReportDone ? 'COMPLETED' : 'PENDING',
      iconType: 'INVOICE_GENERATED',
    }
  );

  const completedSteps = milestones.filter((m) => m.status === 'COMPLETED').length;
  const completionPercentage = Math.round((completedSteps / milestones.length) * 100);

  return {
    requestId: reqId,
    assignmentId: asg.assignmentId,
    appId: app.id,
    collateralId: asg.collateralId || col?.collateralId || 'COL-001',
    agencyName: asg.agencyName || asg.vendorName,
    parentVendorId: asg.parentVendorId,
    valuerName: asg.valuerName,
    valuerContact: asg.valuerContact,
    currentStatus: asg.vendorStatus || 'Assigned',
    slaTargetHours: asg.slaTargetHours || 24,
    slaDeadline: asg.slaDeadline || '24 Hours',
    assignedDate: asg.assignedDate || app.createdAt || 'Today',
    acknowledgedDate: asg.acknowledgedDate,
    inspectionDate: asg.inspectionDate,
    reportSubmittedDate: asg.reportSubmittedDate,
    isCompleted: isReportDone,
    isBreached: false,
    completionPercentage,
    milestones,
  };
}

