import React, { useMemo, useState } from 'react';
import {
  LayoutDashboard,
  FileText,
  Clock,
  Hourglass,
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
  ChevronRight,
  ArrowRight,
  Building2,
  RotateCcw,
  Plus,
  Upload,
  MessageSquare,
  HelpCircle,
  X,
  ExternalLink,
  Calendar,
} from 'lucide-react';
import {
  ValuationApplication,
  BankBranch,
  ParentVendor,
  BillingInvoice,
  UserProfile,
  RequestReopenHistory,
  ReportVersion,
  SlaEventHistory,
  VendorAssignment,
  CollateralEntry,
} from '../../types';
import {
  isAgencyRequestClosed,
  isAssignmentCancelled,
  isAssignmentFinalAccepted,
  isActivelyReopenedVendor,
  getAssignmentRequestId,
  deduplicateVendorAssignments,
  extractAppKey,
  formatCollateralTag,
} from '../../utils/statusHelpers';
import {
  hasAllBranchAccess,
  getUserAssignedBranchCodes,
  getApplicationCollaterals,
  resolveCollateralServiceBranch,
  CollateralBranchResolution,
} from '../../utils/branchAccess';
import { RbacMatrixState, hasOperationalPermission } from '../../utils/rbac';

interface DashboardViewProps {
  applications: ValuationApplication[];
  invoices?: BillingInvoice[];
  vendors?: ParentVendor[];
  branches?: BankBranch[];
  currentUser?: UserProfile | null;
  rbacMatrix?: RbacMatrixState;
  selectedBranch?: string;
  reopenHistoryList?: RequestReopenHistory[];
  reportVersionsList?: ReportVersion[];
  slaEventsList?: SlaEventHistory[];
  onSelectBranch?: (branchCode: string) => void;
  onNavigateToValuationList: (filter?: string) => void;
  onNavigateToBilling?: (submenu?: 'UNBILLED' | 'INVOICES', statusFilter?: string) => void;
  onOpenApplication?: (appId: string) => void;
  onCreateNewRequest?: () => void;
  onOpenUploadModal?: () => void;
  onOpenQueryModal?: () => void;
  onOpenBranchMaster?: () => void;
}

interface ScopedCollateralItem {
  collateral: CollateralEntry;
  index: number;
  resolution: CollateralBranchResolution;
}

interface RequestItem {
  requestId: string;
  applicationId: string;
  app: ValuationApplication;
  vendor?: VendorAssignment;
  collateralId: string;
  stage: string;
  status: string;
  isReopened: boolean;
  hasOpenQuery: boolean;
  isFinalAccepted: boolean;
  isSubmitted: boolean;
  isPendingAllocation: boolean;
  isAwaitingAck: boolean;
  isInProgress: boolean;
  slaState: 'WITHIN' | 'APPROACHING' | 'BREACHED';
  tatHoursElapsed: number;
  tatMaxAllowedHours: number;
  agencyId: string;
  agencyName: string;
  borrowerName: string;
  branchCode: string;
  branchName: string;
  originBranchCode: string;
  originBranchName: string;
  isReallocatedServiceBranch: boolean;
  createdAtMs: number;
  completedAtMs: number | null;
}

type SpotlightKey = 'total' | 'pending' | 'in_progress' | 'completed' | 'query_actionable' | 'sla_breached';

function parseFlexibleDateMs(raw?: string): number | null {
  if (!raw || !raw.trim()) return null;
  const cleaned = raw.replace(/\s+(IST|UTC)$/i, '').trim();
  const parsed = Date.parse(cleaned);
  if (!Number.isNaN(parsed)) return parsed;
  // Try DD/MM/YYYY or DD-MM-YYYY
  const dmy = cleaned.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})/);
  if (dmy) {
    const dt = new Date(Number(dmy[3]), Number(dmy[2]) - 1, Number(dmy[1]));
    if (!Number.isNaN(dt.getTime())) return dt.getTime();
  }
  return null;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  applications,
  vendors = [],
  branches = [],
  currentUser,
  rbacMatrix,
  selectedBranch = 'ALL',
  reopenHistoryList = [],
  slaEventsList = [],
  onSelectBranch,
  onNavigateToValuationList,
  onOpenApplication,
  onCreateNewRequest,
  onOpenUploadModal,
  onOpenQueryModal,
}) => {
  const canCreateRequest = hasOperationalPermission(currentUser, 'createRequest', rbacMatrix);
  const canDocumentCentre = hasOperationalPermission(currentUser, 'documentCentre', rbacMatrix);
  const canQueryWorkspace = hasOperationalPermission(currentUser, 'queryWorkspace', rbacMatrix);
  const canExceptionWorkspace = hasOperationalPermission(currentUser, 'exceptionWorkspace', rbacMatrix);

  const [periodFilter, setPeriodFilter] = useState<'ALL' | '30' | '14' | '7'>('ALL');
  const [trendRange, setTrendRange] = useState<'30' | '14' | '7'>('30');
  const [distMetric, setDistMetric] = useState<'apps' | 'reqs'>('apps');
  const [vendorSort, setVendorSort] = useState<'active' | 'sla'>('active');
  const [branchViewFilter, setBranchViewFilter] = useState<'ALL' | 'ACTIVE_ONLY' | 'ISSUES_ONLY'>('ALL');
  const [activeSpotlight, setActiveSpotlight] = useState<SpotlightKey | null>(null);
  const [hoveredTrendIdx, setHoveredTrendIdx] = useState<number | null>(null);

  // Branch access scope
  const hasAllScope = hasAllBranchAccess(currentUser);
  const userAssignedBranchCodes = useMemo(
    () => getUserAssignedBranchCodes(currentUser),
    [currentUser]
  );

  const activeBranches = useMemo(
    () => (branches || []).filter((b) => (b.status ?? 'ACTIVE') === 'ACTIVE'),
    [branches]
  );

  const permittedBranches = useMemo(() => {
    if (hasAllScope) return activeBranches;
    const lower = userAssignedBranchCodes.map((c) => c.toLowerCase());
    const filtered = activeBranches.filter((b) => lower.includes(b.branchCode.toLowerCase()));
    return filtered.length > 0 ? filtered : activeBranches;
  }, [activeBranches, hasAllScope, userAssignedBranchCodes]);

  // Reference timestamp anchored to latest record or current clock so synthetic/future mock dates never drop off
  const referenceNowMs = useMemo(() => {
    let maxMs = Date.now();
    (applications || []).forEach((app) => {
      const cMs = parseFlexibleDateMs(app.createdAt);
      const uMs = parseFlexibleDateMs(app.lastUpdatedAt);
      if (cMs && cMs > maxMs) maxMs = cMs;
      if (uMs && uMs > maxMs) maxMs = uMs;
    });
    return maxMs;
  }, [applications]);

  // Guard against a stale selectedBranch from a previous persona outside the current user's permitted scope
  const effectiveSelectedBranch = useMemo(() => {
    if (selectedBranch === 'ALL') return 'ALL';
    if (hasAllScope) return selectedBranch;
    const permitted = userAssignedBranchCodes.some(
      (c) => c.trim().toLowerCase() === selectedBranch.trim().toLowerCase()
    );
    return permitted ? selectedBranch : 'ALL';
  }, [selectedBranch, hasAllScope, userAssignedBranchCodes]);

  // Scoped Applications & Collateral Map (evaluated per collateral's resolved Service Branch)
  const { scopedApplications, scopedCollateralsByApp } = useMemo(() => {
    const activeBranchCodes = new Set(activeBranches.map((b) => b.branchCode.toLowerCase()));
    const userAssignedLower = new Set(
      userAssignedBranchCodes.map((c) => c.trim().toLowerCase())
    );
    const selectedBranchLower = effectiveSelectedBranch.trim().toLowerCase();
    const cutoffMs =
      periodFilter === 'ALL'
        ? null
        : referenceNowMs - Number(periodFilter) * 24 * 60 * 60 * 1000;

    const matchesBranchScope = (branchCode: string): boolean => {
      const code = (branchCode || '').trim().toLowerCase();
      if (!code) return false;
      if (activeBranchCodes.size > 0 && !activeBranchCodes.has(code)) {
        return false;
      }
      if (!hasAllScope && !userAssignedLower.has(code)) {
        return false;
      }
      if (effectiveSelectedBranch !== 'ALL' && code !== selectedBranchLower) {
        return false;
      }
      return true;
    };

    const matchedApps: ValuationApplication[] = [];
    const colMap = new Map<string, ScopedCollateralItem[]>();

    (applications || []).forEach((app) => {
      if (app.isRevoked) return;

      if (cutoffMs !== null) {
        const createdMs = parseFlexibleDateMs(app.createdAt);
        if (createdMs !== null && createdMs < cutoffMs) return;
      }

      const rawColls = getApplicationCollaterals(app);
      const matchingColls: ScopedCollateralItem[] = [];

      rawColls.forEach((col, idx) => {
        const resolution = resolveCollateralServiceBranch(app, col, idx, branches);
        if (resolution.isCancelled) return;
        if (matchesBranchScope(resolution.serviceBranchCode)) {
          matchingColls.push({ collateral: col, index: idx, resolution });
        }
      });

      if (matchingColls.length > 0) {
        matchedApps.push(app);
        colMap.set(app.id, matchingColls);
      } else if (rawColls.length === 0) {
        // Legacy fallback when an application has no collateral entries yet
        const fallbackResolution = resolveCollateralServiceBranch(app, null, 0, branches);
        if (matchesBranchScope(fallbackResolution.serviceBranchCode)) {
          matchedApps.push(app);
          colMap.set(app.id, []);
        }
      }
    });

    return { scopedApplications: matchedApps, scopedCollateralsByApp: colMap };
  }, [
    applications,
    activeBranches,
    branches,
    hasAllScope,
    userAssignedBranchCodes,
    effectiveSelectedBranch,
    periodFilter,
    referenceNowMs,
  ]);

  // Flatten Request IDs cleanly using ONLY branch-scoped collaterals + collateral-level Service Branch attribution
  const allRequests = useMemo<RequestItem[]>(() => {
    const list: RequestItem[] = [];
    const actionableQueryStatuses = ['Query Raised', 'Open', 'Query Reverted', 'Responded'];

    scopedApplications.forEach((app) => {
      const createdMs = parseFlexibleDateMs(app.createdAt) || referenceNowMs;
      const scopedCols = scopedCollateralsByApp.get(app.id) || [];
      const seenKeys = new Set<string>();

      scopedCols.forEach(({ collateral: c, index: cIdx, resolution }) => {
        const cId = resolution.collateralId;
        const bCode = resolution.serviceBranchCode;
        const bName = resolution.serviceBranchName;

        const colVendors = deduplicateVendorAssignments(
          Array.isArray(c?.assignedVendors) && c.assignedVendors.length > 0
            ? c.assignedVendors
            : (app.assignedVendors || []).filter(
                (v) => v.collateralId === cId || (!v.collateralId && cIdx === 0)
              )
        ).filter((v) => !isAssignmentCancelled(v));

        const colHasOpenQuery = (app.queries || []).some(
          (q) =>
            actionableQueryStatuses.includes(q.status) &&
            (!q.collateralId || q.collateralId === cId)
        );

        if (colVendors.length === 0) {
          // Skip synthetic "Pending Allocation" mandate for waived-off or cancelled collaterals
          if (resolution.isWaivedOff || resolution.isCancelled) {
            return;
          }

          const syntheticKey = `${app.id}::${cId}::PENDING`;
          if (!seenKeys.has(syntheticKey)) {
            seenKeys.add(syntheticKey);
            const tatElapsed = app.tatHoursElapsed || 0;
            const tatMax = app.tatMaxAllowedHours || 48;
            const slaState: RequestItem['slaState'] =
              app.slaStatus === 'SLA_BREACHED' || tatElapsed >= tatMax
                ? 'BREACHED'
                : app.slaStatus === 'APPROACHING_SLA' || tatElapsed >= tatMax * 0.75
                ? 'APPROACHING'
                : 'WITHIN';

            list.push({
              requestId: `VAL-${extractAppKey(app.id)}-${formatCollateralTag(cId, cIdx)}-00`,
              applicationId: app.id,
              app,
              collateralId: cId,
              stage: app.currentStage || 'VENDOR_ASSIGNMENT_PENDING',
              status: 'Pending Allocation',
              isReopened: false,
              hasOpenQuery: colHasOpenQuery,
              isFinalAccepted: false,
              isSubmitted: false,
              isPendingAllocation: true,
              isAwaitingAck: false,
              isInProgress: false,
              slaState,
              tatHoursElapsed: tatElapsed,
              tatMaxAllowedHours: tatMax,
              agencyId: '',
              agencyName: 'Unallocated',
              borrowerName: app.customer?.name || 'Borrower on File',
              branchCode: bCode,
              branchName: bName,
              originBranchCode: resolution.originBranchCode,
              originBranchName: resolution.originBranchName,
              isReallocatedServiceBranch: resolution.isReallocated,
              createdAtMs: createdMs,
              completedAtMs: null,
            });
          }
        } else {
          colVendors.forEach((v, vIdx) => {
            const reqId = getAssignmentRequestId(v, app.id, vIdx, app);
            const dedupeKey = `${app.id}::${v.assignmentId || reqId}`;
            if (seenKeys.has(dedupeKey)) return;
            seenKeys.add(dedupeKey);

            const isReopen = isActivelyReopenedVendor(v) || Boolean(v.isReopened);
            const isAccepted =
              isAssignmentFinalAccepted(v) ||
              app.currentStage === 'ACCEPTED' ||
              app.currentStage === 'COMPLETED';
            const isClosed =
              isAccepted ||
              v.vendorStatus === 'Report Submitted' ||
              v.vendorStatus === 'Report Resubmitted' ||
              isAgencyRequestClosed(v);
            const isAwaitingAck = !isClosed && !isReopen && v.vendorStatus === 'Assigned';
            const isInProgress = !isClosed && !isReopen && v.vendorStatus !== 'Assigned';
            const hasVendorQuery = v.vendorStatus === 'Query Raised' || v.vendorStatus === 'Query Reverted';
            const hasMatchingAppQuery = (app.queries || []).some((q) => {
              if (!actionableQueryStatuses.includes(q.status)) return false;
              const colMatches = !q.collateralId || q.collateralId === cId;
              if (!colMatches) return false;
              const qVendorId = q.targetVendorId || q.raisingVendorId || q.vendorId;
              const vendorMatches =
                !qVendorId ||
                qVendorId === v.parentVendorId ||
                qVendorId === (v as any).vendorId;
              return vendorMatches;
            });
            const tatElapsed = app.tatHoursElapsed || 12;
            const tatMax = app.tatMaxAllowedHours || 48;
            const slaState: RequestItem['slaState'] =
              !isAccepted && (app.slaStatus === 'SLA_BREACHED' || tatElapsed >= tatMax)
                ? 'BREACHED'
                : !isAccepted && (app.slaStatus === 'APPROACHING_SLA' || tatElapsed >= tatMax * 0.75)
                ? 'APPROACHING'
                : 'WITHIN';

            const completedAtMs = isClosed
              ? parseFlexibleDateMs(v.reportSubmittedDate || v.valuationAssessment?.submittedAt || app.lastUpdatedAt) || createdMs
              : null;

            list.push({
              requestId: reqId,
              applicationId: app.id,
              app,
              vendor: v,
              collateralId: cId,
              stage: app.currentStage,
              status: v.vendorStatus || 'Assigned',
              isReopened: isReopen,
              hasOpenQuery: hasVendorQuery || hasMatchingAppQuery,
              isFinalAccepted: isAccepted,
              isSubmitted: isClosed && !isAccepted,
              isPendingAllocation: false,
              isAwaitingAck,
              isInProgress,
              slaState,
              tatHoursElapsed: tatElapsed,
              tatMaxAllowedHours: tatMax,
              agencyId: v.parentVendorId || '',
              agencyName: v.agencyName || 'Empanelled Agency',
              borrowerName: app.customer?.name || 'Borrower on File',
              branchCode: bCode,
              branchName: bName,
              originBranchCode: resolution.originBranchCode,
              originBranchName: resolution.originBranchName,
              isReallocatedServiceBranch: resolution.isReallocated,
              createdAtMs: createdMs,
              completedAtMs,
            });
          });
        }
      });
    });

    return list;
  }, [scopedApplications, scopedCollateralsByApp, referenceNowMs]);

  // Scoped queries helper so collateral-level branch isolation applies to query metrics too
  const scopedActionableQueries = useMemo(() => {
    const actionableStatuses = ['Query Raised', 'Open', 'Query Reverted', 'Responded'];
    const items: { appId: string; status: string }[] = [];
    scopedApplications.forEach((app) => {
      const scopedColIds = new Set(
        (scopedCollateralsByApp.get(app.id) || []).map((c) => c.resolution.collateralId)
      );
      (app.queries || []).forEach((q) => {
        if (!actionableStatuses.includes(q.status)) return;
        if (q.collateralId && scopedColIds.size > 0 && !scopedColIds.has(q.collateralId)) {
          return;
        }
        items.push({ appId: app.id, status: q.status });
      });
    });
    return items;
  }, [scopedApplications, scopedCollateralsByApp]);

  // Compute Application-first & Request-ID-secondary KPI Metrics
  const stats = useMemo(() => {
    const toBucket = (reqs: RequestItem[], appsOverride?: ValuationApplication[]) => {
      const appSet = appsOverride
        ? new Set(appsOverride.map((a) => a.id))
        : new Set(reqs.map((r) => r.applicationId));
      return {
        appCount: appSet.size,
        reqCount: reqs.length,
        appIds: appSet,
        requests: reqs,
      };
    };

    const total = toBucket(allRequests, scopedApplications);
    const pendingReqs = allRequests.filter((r) => r.isPendingAllocation || r.isAwaitingAck);
    const inProgressReqs = allRequests.filter((r) => r.isInProgress);
    const completedReqs = allRequests.filter((r) => r.isSubmitted || r.isFinalAccepted);
    const queryActionableReqs = allRequests.filter((r) => r.hasOpenQuery);
    const queryAppIds = new Set<string>([
      ...queryActionableReqs.map((r) => r.applicationId),
      ...scopedActionableQueries.map((q) => q.appId),
    ]);
    const queryActionableApps = scopedApplications.filter((a) => queryAppIds.has(a.id));
    const exceptionReqs = allRequests.filter(
      (r) => r.isReopened || r.hasOpenQuery || r.app.hasException
    );
    const slaBreachedReqs = allRequests.filter((r) => r.slaState === 'BREACHED');

    return {
      total,
      pending: toBucket(pendingReqs),
      inProgress: toBucket(inProgressReqs),
      completed: toBucket(completedReqs),
      queryActionable: toBucket(queryActionableReqs, queryActionableApps),
      exceptions: toBucket(exceptionReqs),
      slaBreached: toBucket(slaBreachedReqs),
    };
  }, [allRequests, scopedApplications, scopedActionableQueries]);

  // Helper counts for contextual subtitles (including reallocated service-branch count)
  const unassignedCount = useMemo(
    () => allRequests.filter((r) => r.isPendingAllocation).length,
    [allRequests]
  );
  const awaitingAckCount = useMemo(
    () => allRequests.filter((r) => r.isAwaitingAck).length,
    [allRequests]
  );
  const siteVisitsScheduledCount = useMemo(
    () => allRequests.filter((r) => r.status === 'Site Inspection Scheduled').length,
    [allRequests]
  );
  const finalAcceptedCount = useMemo(
    () => allRequests.filter((r) => r.isFinalAccepted).length,
    [allRequests]
  );
  const reallocatedReqCount = useMemo(
    () => allRequests.filter((r) => r.isReallocatedServiceBranch).length,
    [allRequests]
  );
  const activePortfolioBranchCount = useMemo(() => {
    const branchSet = new Set<string>();
    scopedCollateralsByApp.forEach((cols) => {
      cols.forEach((c) => {
        if (c.resolution.serviceBranchCode) {
          branchSet.add(c.resolution.serviceBranchCode.toLowerCase());
        }
      });
    });
    return branchSet.size;
  }, [scopedCollateralsByApp]);
  const openQueriesCount = scopedActionableQueries.length;
  const raisedQueriesCount = useMemo(
    () =>
      scopedActionableQueries.filter(
        (q) => q.status === 'Query Raised' || q.status === 'Open' || q.status === 'Responded'
      ).length,
    [scopedActionableQueries]
  );
  const revertedQueriesCount = useMemo(
    () => scopedActionableQueries.filter((q) => q.status === 'Query Reverted').length,
    [scopedActionableQueries]
  );

  // 6 Top KPI Tiles: Application Count LARGE + Request ID Count SMALL
  const topTiles: {
    id: SpotlightKey;
    title: string;
    appCount: number;
    reqCount: number;
    insight: string;
    icon: React.FC<{ className?: string }>;
    iconBg: string;
    activeRing: string;
    accentText: string;
    filter: string;
  }[] = [
    {
      id: 'total',
      title: 'Total Portfolio',
      appCount: stats.total.appCount,
      reqCount: stats.total.reqCount,
      insight:
        reallocatedReqCount > 0
          ? `${activePortfolioBranchCount} ${activePortfolioBranchCount === 1 ? 'branch' : 'branches'} · ${reallocatedReqCount} reallocated`
          : `${activePortfolioBranchCount} active ${activePortfolioBranchCount === 1 ? 'branch' : 'branches'}`,
      icon: FileText,
      iconBg: 'bg-blue-50 text-blue-600',
      activeRing: 'border-blue-500 ring-2 ring-blue-500/20',
      accentText: 'text-blue-700',
      filter: 'all',
    },
    {
      id: 'pending',
      title: 'Pending Action',
      appCount: stats.pending.appCount,
      reqCount: stats.pending.reqCount,
      insight: `${unassignedCount} unassigned · ${awaitingAckCount} ack`,
      icon: Clock,
      iconBg: 'bg-amber-50 text-amber-600',
      activeRing: 'border-amber-500 ring-2 ring-amber-500/20',
      accentText: 'text-amber-700',
      filter: 'VENDOR_ASSIGNMENT_PENDING',
    },
    {
      id: 'in_progress',
      title: 'In Progress',
      appCount: stats.inProgress.appCount,
      reqCount: stats.inProgress.reqCount,
      insight: `${siteVisitsScheduledCount} site visits scheduled`,
      icon: Hourglass,
      iconBg: 'bg-indigo-50 text-indigo-600',
      activeRing: 'border-indigo-500 ring-2 ring-indigo-500/20',
      accentText: 'text-indigo-700',
      filter: 'ASSIGNED_TO_VENDOR',
    },
    {
      id: 'completed',
      title: 'Completed',
      appCount: stats.completed.appCount,
      reqCount: stats.completed.reqCount,
      insight: `${finalAcceptedCount} final accepted`,
      icon: CheckCircle2,
      iconBg: 'bg-emerald-50 text-emerald-600',
      activeRing: 'border-emerald-500 ring-2 ring-emerald-500/20',
      accentText: 'text-emerald-700',
      filter: 'ACCEPTED',
    },
    {
      id: 'query_actionable',
      title: 'Query Actionable',
      appCount: stats.queryActionable.appCount,
      reqCount: stats.queryActionable.reqCount,
      insight: `${raisedQueriesCount} raised · ${revertedQueriesCount} reverted`,
      icon: HelpCircle,
      iconBg: 'bg-purple-50 text-purple-600',
      activeRing: 'border-purple-500 ring-2 ring-purple-500/20',
      accentText: 'text-purple-700',
      filter: 'QUERY_PENDING',
    },
    {
      id: 'sla_breached',
      title: 'SLA Breached',
      appCount: stats.slaBreached.appCount,
      reqCount: stats.slaBreached.reqCount,
      insight:
        stats.total.appCount > 0
          ? `${Math.round((stats.slaBreached.appCount / stats.total.appCount) * 100)}% of active portfolio`
          : 'No active breaches',
      icon: ShieldAlert,
      iconBg: 'bg-rose-50 text-rose-600',
      activeRing: 'border-rose-500 ring-2 ring-rose-500/20',
      accentText: 'text-rose-700',
      filter: 'SLA_BREACHED',
    },
  ];

  // Active Spotlight drill-down list when a user clicks a KPI tile
  const activeSpotlightMeta = useMemo(() => {
    if (!activeSpotlight) return null;
    const tile = topTiles.find((t) => t.id === activeSpotlight);
    const bucket = stats[activeSpotlight];
    if (!tile || !bucket) return null;

    // Group unique applications in this spotlight with their scoped Service Branch & matching Request IDs
    const appMap = new Map<
      string,
      {
        app: ValuationApplication;
        requestIds: string[];
        statusSummary: string;
        serviceBranchNames: string[];
        reallocatedFromBranch: string | null;
      }
    >();

    const buildScopedBranchMeta = (app: ValuationApplication) => {
      const cols = scopedCollateralsByApp.get(app.id) || [];
      const names: string[] = Array.from(
        new Set<string>(cols.map((c) => c.resolution.serviceBranchName).filter(Boolean))
      );
      const reallocatedCol = cols.find((c) => c.resolution.isReallocated);
      return {
        serviceBranchNames:
          names.length > 0
            ? names
            : [app.serviceBranchName || app.branchName || app.loan?.branchName || '—'],
        reallocatedFromBranch: reallocatedCol ? reallocatedCol.resolution.originBranchCode : null,
      };
    };

    if (activeSpotlight === 'total') {
      scopedApplications.forEach((app) => {
        const meta = buildScopedBranchMeta(app);
        appMap.set(app.id, {
          app,
          requestIds: [],
          statusSummary: app.currentStage,
          ...meta,
        });
      });
    }
    bucket.requests.forEach((r) => {
      const existing = appMap.get(r.applicationId);
      if (existing) {
        existing.requestIds.push(r.requestId);
        if (r.branchName && !existing.serviceBranchNames.includes(r.branchName)) {
          existing.serviceBranchNames.push(r.branchName);
        }
        if (r.isReallocatedServiceBranch && !existing.reallocatedFromBranch) {
          existing.reallocatedFromBranch = r.originBranchCode;
        }
      } else {
        appMap.set(r.applicationId, {
          app: r.app,
          requestIds: [r.requestId],
          statusSummary: r.status,
          serviceBranchNames: [r.branchName],
          reallocatedFromBranch: r.isReallocatedServiceBranch ? r.originBranchCode : null,
        });
      }
    });

    return {
      tile,
      rows: Array.from(appMap.values()).slice(0, 6),
      totalAppCount: bucket.appCount,
      totalReqCount: bucket.reqCount,
    };
  }, [activeSpotlight, stats, scopedApplications, scopedCollateralsByApp, topTiles]);

  // Workflow Distribution (derived from branch-scoped RequestItems so split multi-collateral apps stay exact)
  const workflowDistribution = useMemo(() => {
    const stages = [
      {
        stage: 'Vendor Assignment',
        filter: 'VENDOR_ASSIGNMENT_PENDING',
        matchReq: (r: RequestItem) => r.isPendingAllocation,
      },
      {
        stage: 'Awaiting Ack',
        filter: 'ASSIGNED_TO_VENDOR',
        matchReq: (r: RequestItem) => r.isAwaitingAck,
      },
      {
        stage: 'Inspection & Valuation',
        filter: 'ASSIGNED_TO_VENDOR',
        matchReq: (r: RequestItem) => r.isInProgress,
      },
      {
        stage: 'Rework / Queries',
        filter: 'EXCEPTIONS',
        matchReq: (r: RequestItem) => r.isReopened || r.hasOpenQuery,
      },
      {
        stage: 'Bank Review',
        filter: 'REPORT_SUBMITTED',
        matchReq: (r: RequestItem) => r.isSubmitted && !r.isFinalAccepted,
      },
      {
        stage: 'Final Acceptance',
        filter: 'ACCEPTED',
        matchReq: (r: RequestItem) => r.isFinalAccepted,
      },
    ];

    const rawCounts = stages.map((s) => {
      const matched = allRequests.filter(s.matchReq);
      return {
        stage: s.stage,
        filter: s.filter,
        count:
          distMetric === 'apps'
            ? new Set(matched.map((r) => r.applicationId)).size
            : matched.length,
      };
    });

    const total = rawCounts.reduce((acc, i) => acc + i.count, 0) || 1;
    const maxCount = Math.max(...rawCounts.map((i) => i.count), 1);

    return rawCounts.map((item) => ({
      ...item,
      percentage: Math.round((item.count / total) * 100),
      barPct: item.count === 0 ? 0 : Math.max(8, Math.round((item.count / maxCount) * 100)),
    }));
  }, [allRequests, distMetric]);

  // Action Required Queues (100% derived from branch-scoped requests & queries)
  const actionRequiredItems = useMemo(() => {
    const overdueVendorReqs = allRequests.filter(
      (r) => (r.isAwaitingAck || r.isInProgress) && r.tatHoursElapsed >= 24
    );
    const pendingAllocationReqs = allRequests.filter((r) => r.isPendingAllocation);
    const pendingAllocationAppCount = new Set(
      pendingAllocationReqs.map((r) => r.applicationId)
    ).size;

    return [
      {
        id: 'sla_breached',
        title: 'SLA Breached Mandates',
        description: 'Requests beyond allowed TAT window',
        count: stats.slaBreached.appCount,
        subLabel: `${stats.slaBreached.reqCount} reqs`,
        icon: AlertTriangle,
        iconBg: 'bg-rose-50 text-rose-600',
        countText: stats.slaBreached.appCount > 0 ? 'text-rose-700' : 'text-slate-400',
        filter: 'SLA_BREACHED',
      },
      {
        id: 'vendor_overdue',
        title: 'Vendor Response Overdue',
        description: 'Active mandates > 24h without report',
        count: new Set(overdueVendorReqs.map((r) => r.applicationId)).size,
        subLabel: `${overdueVendorReqs.length} reqs`,
        icon: Clock,
        iconBg: 'bg-amber-50 text-amber-600',
        countText: overdueVendorReqs.length > 0 ? 'text-amber-700' : 'text-slate-400',
        filter: 'ASSIGNED_TO_VENDOR',
      },
      {
        id: 'query_pending',
        title: 'Queries Pending Resolution',
        description: 'Clarifications awaiting response or review',
        count: stats.queryActionable.appCount,
        subLabel: `${openQueriesCount} open`,
        icon: HelpCircle,
        iconBg: 'bg-purple-50 text-purple-600',
        countText: stats.queryActionable.appCount > 0 ? 'text-purple-700' : 'text-slate-400',
        filter: 'QUERY_PENDING',
      },
      {
        id: 'pending_assignment',
        title: 'Pending Vendor Allocation',
        description: 'Initiated collaterals awaiting agency assignment',
        count: pendingAllocationAppCount,
        subLabel: `${unassignedCount} reqs`,
        icon: Building2,
        iconBg: 'bg-blue-50 text-blue-600',
        countText: unassignedCount > 0 ? 'text-blue-700' : 'text-slate-400',
        filter: 'VENDOR_ASSIGNMENT_PENDING',
      },
    ];
  }, [allRequests, stats.slaBreached, stats.queryActionable, openQueriesCount, unassignedCount]);

  // Dynamic Request Trend Series based on trendRange ('30' | '14' | '7')
  const trendData = useMemo(() => {
    const days = Number(trendRange);
    const bucketCount = 7;
    const stepMs = (days * 24 * 60 * 60 * 1000) / bucketCount;
    const startMs = referenceNowMs - days * 24 * 60 * 60 * 1000;

    const buckets = Array.from({ length: bucketCount }, (_, idx) => {
      const bucketStart = startMs + idx * stepMs;
      const bucketEnd = idx === bucketCount - 1 ? referenceNowMs + 86400000 : startMs + (idx + 1) * stepMs;
      const labelDate = new Date(bucketEnd - stepMs / 2);
      const label = labelDate.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });

      const createdCount = allRequests.filter(
        (r) => r.createdAtMs >= bucketStart && r.createdAtMs < bucketEnd
      ).length;
      const completedCount = allRequests.filter(
        (r) => r.completedAtMs !== null && r.completedAtMs >= bucketStart && r.completedAtMs < bucketEnd
      ).length;

      return { label, created: createdCount, completed: completedCount };
    });

    const totalCreated = allRequests.filter((r) => r.createdAtMs >= startMs).length;
    const totalCompleted = allRequests.filter(
      (r) => r.completedAtMs !== null && r.completedAtMs >= startMs
    ).length;
    const openBacklog = Math.max(0, allRequests.length - stats.completed.reqCount);
    const maxY = Math.max(4, ...buckets.flatMap((b) => [b.created, b.completed]));
    const niceMax = Math.ceil(maxY / 2) * 2;

    return { buckets, totalCreated, totalCompleted, openBacklog, maxY: niceMax };
  }, [allRequests, trendRange, referenceNowMs, stats.completed.reqCount]);

  // Dynamic SLA Health Donut Computation
  const slaHealth = useMemo(() => {
    const total = allRequests.length;
    const breached = allRequests.filter((r) => r.slaState === 'BREACHED').length;
    const approaching = allRequests.filter((r) => r.slaState === 'APPROACHING').length;
    const within = Math.max(0, total - breached - approaching);

    const pct = (n: number) => (total > 0 ? Math.round((n / total) * 1000) / 10 : 100);
    const withinPct = total > 0 ? pct(within) : 100;
    const approachingPct = total > 0 ? pct(approaching) : 0;
    const breachedPct = total > 0 ? pct(breached) : 0;
    const compliancePct = total > 0 ? Math.round(((within + approaching) / total) * 1000) / 10 : 100;

    return {
      total,
      within,
      approaching,
      breached,
      withinPct,
      approachingPct,
      breachedPct,
      compliancePct,
    };
  }, [allRequests]);

  // Dynamic Vendor Performance Table
  const vendorPerformanceList = useMemo(() => {
    const vendorMap = new Map<
      string,
      {
        agencyId: string;
        vendor: string;
        activeRequests: number;
        completedRequests: number;
        tatSum: number;
        tatCount: number;
        compliantCount: number;
        openIssues: number;
      }
    >();

    // Seed from active empanelled vendors so agencies with 0 current active mandates still appear if needed
    (vendors || [])
      .filter((v) => v.status === 'ACTIVE')
      .forEach((v) => {
        vendorMap.set(v.agencyName, {
          agencyId: v.parentVendorId,
          vendor: v.agencyName,
          activeRequests: 0,
          completedRequests: 0,
          tatSum: 0,
          tatCount: 0,
          compliantCount: 0,
          openIssues: 0,
        });
      });

    allRequests.forEach((r) => {
      if (r.isPendingAllocation || !r.agencyName || r.agencyName === 'Unallocated') return;
      const entry = vendorMap.get(r.agencyName) || {
        agencyId: r.agencyId || r.agencyName,
        vendor: r.agencyName,
        activeRequests: 0,
        completedRequests: 0,
        tatSum: 0,
        tatCount: 0,
        compliantCount: 0,
        openIssues: 0,
      };
      if (r.isSubmitted || r.isFinalAccepted) {
        entry.completedRequests += 1;
      } else {
        entry.activeRequests += 1;
      }
      entry.tatSum += r.tatHoursElapsed;
      entry.tatCount += 1;
      if (r.slaState !== 'BREACHED') entry.compliantCount += 1;
      if (r.isReopened || r.hasOpenQuery) entry.openIssues += 1;
      vendorMap.set(r.agencyName, entry);
    });

    const rows = Array.from(vendorMap.values())
      .filter((v) => v.tatCount > 0 || v.activeRequests > 0)
      .map((v) => {
        const avgTat = v.tatCount > 0 ? Math.round(v.tatSum / v.tatCount) : 0;
        const slaPct = v.tatCount > 0 ? Math.round((v.compliantCount / v.tatCount) * 100) : 100;
        return {
          ...v,
          avgTatHours: avgTat,
          slaPct,
        };
      });

    rows.sort((a, b) =>
      vendorSort === 'sla'
        ? b.slaPct - a.slaPct || b.activeRequests - a.activeRequests
        : b.activeRequests + b.completedRequests - (a.activeRequests + a.completedRequests)
    );

    return rows.slice(0, 5);
  }, [vendors, allRequests, vendorSort]);

  // Dynamic Branch Performance Table (attributed per collateral Service Branch + tracks reallocated count)
  const branchPerformanceList = useMemo(() => {
    const map = new Map<
      string,
      {
        branchCode: string;
        branch: string;
        appIds: Set<string>;
        activeRequests: number;
        completed: number;
        reallocated: number;
        compliantCount: number;
        totalCount: number;
        exceptions: number;
      }
    >();

    permittedBranches.forEach((b) => {
      map.set(b.branchCode, {
        branchCode: b.branchCode,
        branch: b.branchName,
        appIds: new Set(),
        activeRequests: 0,
        completed: 0,
        reallocated: 0,
        compliantCount: 0,
        totalCount: 0,
        exceptions: 0,
      });
    });

    allRequests.forEach((r) => {
      const code = r.branchCode || 'OTHER';
      const entry = map.get(code) || {
        branchCode: code,
        branch: r.branchName,
        appIds: new Set<string>(),
        activeRequests: 0,
        completed: 0,
        reallocated: 0,
        compliantCount: 0,
        totalCount: 0,
        exceptions: 0,
      };
      entry.appIds.add(r.applicationId);
      entry.totalCount += 1;
      if (r.isReallocatedServiceBranch) {
        entry.reallocated += 1;
      }
      if (r.isSubmitted || r.isFinalAccepted) {
        entry.completed += 1;
      } else {
        entry.activeRequests += 1;
      }
      if (r.slaState !== 'BREACHED') entry.compliantCount += 1;
      if (r.isReopened || r.hasOpenQuery || r.slaState === 'BREACHED') entry.exceptions += 1;
      map.set(code, entry);
    });

    let rows = Array.from(map.values()).map((b) => ({
      branchCode: b.branchCode,
      branch: b.branch,
      appCount: b.appIds.size,
      activeRequests: b.activeRequests,
      completed: b.completed,
      reallocated: b.reallocated,
      slaPct: b.totalCount > 0 ? Math.round((b.compliantCount / b.totalCount) * 100) : 100,
      exceptions: b.exceptions,
    }));

    if (branchViewFilter === 'ACTIVE_ONLY') {
      rows = rows.filter((r) => r.appCount > 0);
    } else if (branchViewFilter === 'ISSUES_ONLY') {
      rows = rows.filter((r) => r.exceptions > 0);
    }

    rows.sort((a, b) => b.appCount - a.appCount || b.activeRequests - a.activeRequests);
    return rows.slice(0, 5);
  }, [permittedBranches, allRequests, branchViewFilter]);

  // Dynamic Recent Activity from real auditLogs & slaEvents (collateral-scoped for active service branch)
  const recentActivities = useMemo(() => {
    const events: {
      id: string;
      appId: string;
      title: string;
      actor: string;
      timeLabel: string;
      sortMs: number;
      type: 'report' | 'query' | 'reopen' | 'sla' | 'default';
    }[] = [];

    scopedApplications.forEach((app) => {
      const scopedColIds = new Set(
        (scopedCollateralsByApp.get(app.id) || []).map((c) => c.resolution.collateralId)
      );
      (app.auditLogs || []).forEach((log) => {
        if (log.collateralId && scopedColIds.size > 0 && !scopedColIds.has(log.collateralId)) {
          return;
        }
        const ms = parseFlexibleDateMs(log.timestamp) || parseFlexibleDateMs(app.lastUpdatedAt) || 0;
        const actionLower = (log.action || '').toLowerCase();
        const type: (typeof events)[number]['type'] =
          actionLower.includes('query')
            ? 'query'
            : actionLower.includes('reopen') || actionLower.includes('revision')
            ? 'reopen'
            : actionLower.includes('report') || actionLower.includes('accept') || actionLower.includes('submit')
            ? 'report'
            : 'default';
        events.push({
          id: `${app.id}-${log.id}`,
          appId: app.id,
          title: `${log.action} · ${app.id}`,
          actor: log.actor || log.performedBy || 'Operations',
          timeLabel: log.timestamp,
          sortMs: ms,
          type,
        });
      });
    });

    slaEventsList.forEach((ev) => {
      if (ev.eventType === 'BREACHED' && scopedApplications.some((a) => a.id === ev.appId)) {
        events.push({
          id: ev.slaEventId,
          appId: ev.appId,
          title: `SLA Breached · ${ev.requestId || ev.appId}`,
          actor: ev.actorName || 'SLA Monitor',
          timeLabel: ev.timestamp,
          sortMs: parseFlexibleDateMs(ev.timestamp) || 0,
          type: 'sla',
        });
      }
    });

    events.sort((a, b) => b.sortMs - a.sortMs);
    return events.slice(0, 5);
  }, [scopedApplications, scopedCollateralsByApp, slaEventsList]);

  // Helper for SVG Donut geometry (circumference = 2 * PI * 48 = 301.59)
  const circumference = 301.59;
  const withinLen = (slaHealth.withinPct / 100) * circumference;
  const approachingLen = (slaHealth.approachingPct / 100) * circumference;
  const breachedLen = (slaHealth.breachedPct / 100) * circumference;

  const selectedBranchName =
    effectiveSelectedBranch === 'ALL'
      ? permittedBranches.length === 1 && !hasAllScope
        ? permittedBranches[0].branchName
        : 'All Branches'
      : permittedBranches.find((b) => b.branchCode === effectiveSelectedBranch)?.branchName ||
        effectiveSelectedBranch;

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* 1. UNIFIED PAGE HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-md shadow-blue-500/20 shrink-0">
            <LayoutDashboard className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">Dashboard</h1>
            <p className="text-xs text-slate-500">
              Valuation Operations Control Tower · {selectedBranchName} · {stats.total.appCount} Applications / {stats.total.reqCount} Request IDs
              {reallocatedReqCount > 0 ? ` · ${reallocatedReqCount} Reallocated` : ''}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap shrink-0">
          {/* Interactive Branch Scope */}
          <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs">
            <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <select
              aria-label="Filter dashboard by branch"
              value={effectiveSelectedBranch}
              onChange={(e) => onSelectBranch && onSelectBranch(e.target.value)}
              className="bg-transparent font-semibold text-slate-700 focus:outline-hidden cursor-pointer"
            >
              <option value="ALL">All Branches ({permittedBranches.length})</option>
              {permittedBranches.map((b) => (
                <option key={b.branchCode} value={b.branchCode}>
                  {b.branchName}
                </option>
              ))}
            </select>
          </div>

          {/* Interactive Period Window */}
          <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs">
            <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <select
              aria-label="Filter dashboard by timeframe"
              value={periodFilter}
              onChange={(e) => setPeriodFilter(e.target.value as any)}
              className="bg-transparent font-semibold text-slate-700 focus:outline-hidden cursor-pointer"
            >
              <option value="ALL">All Active Cycles</option>
              <option value="30">Last 30 Days</option>
              <option value="14">Last 14 Days</option>
              <option value="7">Last 7 Days</option>
            </select>
          </div>

          {/* Primary Header CTA */}
          {canCreateRequest && onCreateNewRequest && (
            <button
              type="button"
              onClick={onCreateNewRequest}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 shadow-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>New Valuation Request</span>
            </button>
          )}
        </div>
      </div>

      {/* 2. TOP KPI TILES: APPLICATION COUNT (LARGE) + REQUEST ID COUNT (SMALL) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5">
        {topTiles.map((tile) => {
          const Icon = tile.icon;
          const isSelected = activeSpotlight === tile.id;
          return (
            <button
              key={tile.id}
              type="button"
              onClick={() => setActiveSpotlight(isSelected ? null : tile.id)}
              className={`bg-white rounded-xl p-4 border text-left transition-all cursor-pointer flex flex-col justify-between group ${
                isSelected ? tile.activeRing : 'border-slate-200 hover:border-slate-300 hover:shadow-xs'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-600 truncate" title={tile.title}>
                    {tile.title}
                  </span>
                  <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${tile.iconBg}`}>
                    <Icon className="w-3.5 h-3.5" />
                  </div>
                </div>

                {/* Large Count = Applications | Small Count = Request IDs */}
                <div className="mt-3 flex items-baseline justify-between gap-2">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-3xl font-bold text-slate-900 tabular-nums tracking-tight leading-none">
                      {tile.appCount}
                    </span>
                    <span className="text-[11px] font-medium text-slate-400">Apps</span>
                  </div>

                  <div className="text-right leading-tight">
                    <span className={`text-xs font-semibold tabular-nums font-mono ${tile.accentText}`}>
                      {tile.reqCount}
                    </span>
                    <span className="text-[10px] text-slate-400 ml-1">Req IDs</span>
                  </div>
                </div>
              </div>

              <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between gap-1">
                <span className="text-[11px] text-slate-500 truncate">{tile.insight}</span>
                <ChevronRight
                  className={`w-3.5 h-3.5 shrink-0 transition-transform ${
                    isSelected ? 'rotate-90 text-blue-600' : 'text-slate-300 group-hover:text-slate-500'
                  }`}
                />
              </div>
            </button>
          );
        })}
      </div>

      {/* INTERACTIVE KPI SPOTLIGHT DRILL-DOWN PANEL (When a KPI Tile is clicked) */}
      {activeSpotlightMeta && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden animate-in fade-in duration-150">
          <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/80 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs">
              <span className="font-bold text-slate-900">{activeSpotlightMeta.tile.title}</span>
              <span className="text-slate-400">·</span>
              <span className="font-semibold text-slate-700 tabular-nums">
                {activeSpotlightMeta.totalAppCount} Application{activeSpotlightMeta.totalAppCount === 1 ? '' : 's'}
              </span>
              <span className="text-slate-400">/</span>
              <span className="font-mono text-slate-500 tabular-nums">
                {activeSpotlightMeta.totalReqCount} Request ID{activeSpotlightMeta.totalReqCount === 1 ? '' : 's'}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onNavigateToValuationList(activeSpotlightMeta.tile.filter)}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 inline-flex items-center gap-1 transition-colors cursor-pointer"
              >
                <span>Open Full Worklist</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setActiveSpotlight(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors cursor-pointer"
                title="Close preview"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {activeSpotlightMeta.rows.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400">
              No applications or request IDs currently in {activeSpotlightMeta.tile.title.toLowerCase()}.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50/90 border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase tracking-wider whitespace-nowrap">
                    <th className="py-2 px-4">Application ID</th>
                    <th className="py-2 px-4">Borrower</th>
                    <th className="py-2 px-4">Service Branch</th>
                    <th className="py-2 px-4">Request IDs</th>
                    <th className="py-2 px-4 text-center">Elapsed TAT</th>
                    <th className="py-2 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {activeSpotlightMeta.rows.map(({ app, requestIds, serviceBranchNames, reallocatedFromBranch }) => (
                    <tr key={app.id} className="hover:bg-slate-50/80 whitespace-nowrap">
                      <td className="py-2 px-4">
                        <button
                          type="button"
                          onClick={() => onOpenApplication && onOpenApplication(app.id)}
                          className="font-mono font-bold text-blue-700 hover:text-blue-900 hover:underline cursor-pointer"
                        >
                          {app.id}
                        </button>
                      </td>
                      <td className="py-2 px-4 font-medium text-slate-800">{app.customer?.name || 'Borrower'}</td>
                      <td className="py-2 px-4 text-slate-600">
                        <div className="font-medium text-slate-700">
                          {serviceBranchNames.join(', ')}
                        </div>
                        {reallocatedFromBranch && (
                          <div className="text-[10px] text-indigo-600 font-medium">
                            Reallocated from {reallocatedFromBranch}
                          </div>
                        )}
                      </td>
                      <td className="py-2 px-4 font-mono text-[11px] text-slate-600 max-w-[260px] truncate" title={requestIds.join(', ')}>
                        {requestIds.length > 0 ? requestIds.join(', ') : 'Pending assignment'}
                      </td>
                      <td className="py-2 px-4 text-center font-mono tabular-nums text-slate-700">
                        {app.tatHoursElapsed || 0}h / {app.tatMaxAllowedHours || 48}h
                      </td>
                      <td className="py-2 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => onOpenApplication && onOpenApplication(app.id)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-800 cursor-pointer"
                        >
                          <span>Inspect</span>
                          <ExternalLink className="w-3 h-3" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* 3. MIDDLE ROW: WORKFLOW DISTRIBUTION + ACTION REQUIRED + REQUEST TREND */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Card 1: Workflow Distribution (4 cols) */}
        <div className="lg:col-span-4 bg-white rounded-xl p-5 border border-slate-200 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-4">
              <h2 className="text-sm font-bold text-slate-900 tracking-tight">Workflow Distribution</h2>
              <div className="flex items-center gap-2">
                <div className="flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setDistMetric('apps')}
                    className={`px-2 py-0.5 rounded-md font-semibold transition-colors cursor-pointer ${
                      distMetric === 'apps' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    Apps
                  </button>
                  <button
                    type="button"
                    onClick={() => setDistMetric('reqs')}
                    className={`px-2 py-0.5 rounded-md font-semibold transition-colors cursor-pointer ${
                      distMetric === 'reqs' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    Reqs
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateToValuationList('all')}
                  className="text-xs text-blue-600 hover:text-blue-800 font-semibold cursor-pointer"
                >
                  Details
                </button>
              </div>
            </div>

            <div className="space-y-3">
              {workflowDistribution.map((item) => (
                <button
                  key={item.stage}
                  type="button"
                  onClick={() => onNavigateToValuationList(item.filter)}
                  className="w-full flex items-center justify-between gap-3 text-xs cursor-pointer group text-left hover:bg-slate-50 rounded-md px-1 py-0.5 -mx-1 transition-colors"
                >
                  <span className="text-slate-700 group-hover:text-blue-700 font-medium truncate w-36 shrink-0">
                    {item.stage}
                  </span>
                  <div className="flex-1 bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-blue-600 h-2 rounded-full transition-all duration-200"
                      style={{ width: `${item.barPct}%` }}
                    />
                  </div>
                  <span className="font-mono text-slate-700 text-right w-16 shrink-0 font-semibold tabular-nums">
                    {item.count} <span className="text-slate-400 font-normal">({item.percentage}%)</span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Card 2: Action Required (4 cols) */}
        <div className="lg:col-span-4 bg-white rounded-xl p-5 border border-slate-200 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-bold text-slate-900 tracking-tight">Action Required</h2>
              <button
                type="button"
                onClick={() => onNavigateToValuationList('active_queue')}
                className="text-xs text-blue-600 hover:text-blue-800 font-semibold cursor-pointer"
              >
                View Queue
              </button>
            </div>

            <div className="divide-y divide-slate-100">
              {actionRequiredItems.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onNavigateToValuationList(item.filter)}
                    className="w-full py-2.5 first:pt-0 last:pb-0 hover:bg-slate-50/80 transition-colors cursor-pointer flex items-center justify-between gap-3 text-left rounded-lg px-1.5 -mx-1.5"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${item.iconBg}`}>
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-900 truncate">{item.title}</div>
                        <div className="text-[11px] text-slate-500 truncate">{item.description}</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <div className="text-right leading-tight">
                        <div className={`text-sm font-bold font-mono tabular-nums ${item.countText}`}>
                          {item.count}
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono tabular-nums">{item.subLabel}</div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-300" />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Card 3: Request Trend (4 cols) */}
        <div className="lg:col-span-4 bg-white rounded-xl p-5 border border-slate-200 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-sm font-bold text-slate-900 tracking-tight">Request Trend</h2>
              <select
                aria-label="Select trend range"
                value={trendRange}
                onChange={(e) => setTrendRange(e.target.value as any)}
                className="text-xs text-slate-700 font-semibold bg-white border border-slate-200 px-2 py-1 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-blue-500 cursor-pointer"
              >
                <option value="30">Last 30 Days</option>
                <option value="14">Last 14 Days</option>
                <option value="7">Last 7 Days</option>
              </select>
            </div>

            {/* Legend & Hovered Readout */}
            <div className="flex items-center justify-between text-[11px] text-slate-500 mb-2 min-h-[18px]">
              <span className="text-slate-600 font-medium tabular-nums">
                {hoveredTrendIdx !== null && trendData.buckets[hoveredTrendIdx]
                  ? `${trendData.buckets[hoveredTrendIdx].label}: ${trendData.buckets[hoveredTrendIdx].created} created · ${trendData.buckets[hoveredTrendIdx].completed} completed`
                  : 'Hover points for daily breakdown'}
              </span>
              <div className="flex items-center gap-3 shrink-0">
                <span className="flex items-center gap-1 font-medium">
                  <span className="w-2 h-2 rounded-full bg-blue-600 inline-block" />
                  Created
                </span>
                <span className="flex items-center gap-1 font-medium">
                  <span className="w-2 h-2 rounded-full bg-emerald-600 inline-block" />
                  Completed
                </span>
              </div>
            </div>

            {/* Dynamic Interactive SVG Trend Chart */}
            <div className="w-full h-36">
              {(() => {
                const xs = [30, 80, 130, 180, 230, 280, 330];
                const yBottom = 110;
                const yTop = 18;
                const toY = (val: number) =>
                  yBottom - (val / trendData.maxY) * (yBottom - yTop);
                const createdPts = trendData.buckets.map((b, i) => [xs[i], toY(b.created)]);
                const completedPts = trendData.buckets.map((b, i) => [xs[i], toY(b.completed)]);
                const pathFrom = (pts: number[][]) =>
                  pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p[0]} ${p[1]}`).join(' ');

                return (
                  <svg className="w-full h-full" viewBox="0 0 360 138" fill="none">
                    <line x1="24" y1={yTop} x2="345" y2={yTop} stroke="#f1f5f9" strokeWidth="1" />
                    <line x1="24" y1={(yTop + yBottom) / 2} x2="345" y2={(yTop + yBottom) / 2} stroke="#f1f5f9" strokeWidth="1" />
                    <line x1="24" y1={yBottom} x2="345" y2={yBottom} stroke="#e2e8f0" strokeWidth="1" />

                    <text x="18" y={yTop + 3} fontSize="9" fill="#94a3b8" textAnchor="end">
                      {trendData.maxY}
                    </text>
                    <text x="18" y={(yTop + yBottom) / 2 + 3} fontSize="9" fill="#94a3b8" textAnchor="end">
                      {Math.round(trendData.maxY / 2)}
                    </text>
                    <text x="18" y={yBottom + 3} fontSize="9" fill="#94a3b8" textAnchor="end">
                      0
                    </text>

                    <path
                      d={pathFrom(createdPts)}
                      stroke="#2563eb"
                      strokeWidth="2.2"
                      fill="none"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d={pathFrom(completedPts)}
                      stroke="#16a34a"
                      strokeWidth="2.2"
                      fill="none"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />

                    {trendData.buckets.map((b, i) => (
                      <g
                        key={b.label}
                        className="cursor-pointer"
                        onMouseEnter={() => setHoveredTrendIdx(i)}
                        onMouseLeave={() => setHoveredTrendIdx(null)}
                      >
                        <rect x={xs[i] - 20} y={10} width="40" height="110" fill="transparent" />
                        {hoveredTrendIdx === i && (
                          <line x1={xs[i]} y1={yTop} x2={xs[i]} y2={yBottom} stroke="#cbd5e1" strokeDasharray="3 3" />
                        )}
                        <circle
                          cx={createdPts[i][0]}
                          cy={createdPts[i][1]}
                          r={hoveredTrendIdx === i ? 5 : 3.2}
                          fill="#2563eb"
                        />
                        <circle
                          cx={completedPts[i][0]}
                          cy={completedPts[i][1]}
                          r={hoveredTrendIdx === i ? 5 : 3.2}
                          fill="#16a34a"
                        />
                        <text x={xs[i]} y="128" fontSize="9" fill="#64748b" textAnchor="middle">
                          {b.label}
                        </text>
                      </g>
                    ))}
                  </svg>
                );
              })()}
            </div>

            {/* Bottom 3 Summary Figures */}
            <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-100 text-center">
              <div>
                <div className="text-[11px] text-slate-400 font-medium">Created</div>
                <div className="text-lg font-bold text-slate-900 font-mono tabular-nums">
                  {trendData.totalCreated}
                </div>
              </div>
              <div className="border-x border-slate-100">
                <div className="text-[11px] text-slate-400 font-medium">Completed</div>
                <div className="text-lg font-bold text-emerald-700 font-mono tabular-nums">
                  {trendData.totalCompleted}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400 font-medium">Open Backlog</div>
                <div className="text-lg font-bold text-slate-900 font-mono tabular-nums">
                  {trendData.openBacklog}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 4. THIRD ROW: SLA HEALTH + VENDOR PERFORMANCE + BRANCH PERFORMANCE */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Card 1: SLA Health (4 cols) */}
        <div className="lg:col-span-4 bg-white rounded-xl p-5 border border-slate-200 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-sm font-bold text-slate-900 tracking-tight">SLA Health</h2>
              <button
                type="button"
                onClick={() => onNavigateToValuationList('SLA_BREACHED')}
                className="text-xs text-blue-600 hover:text-blue-800 font-semibold cursor-pointer"
              >
                View Breaches
              </button>
            </div>

            {/* Dynamic Radial Donut & Interactive Legend */}
            <div className="flex items-center gap-5 my-3">
              <div className="relative w-28 h-28 shrink-0 flex items-center justify-center">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
                  <circle cx="60" cy="60" r="48" fill="none" stroke="#f1f5f9" strokeWidth="12" />
                  {withinLen > 0 && (
                    <circle
                      cx="60"
                      cy="60"
                      r="48"
                      fill="none"
                      stroke="#16a34a"
                      strokeWidth="12"
                      strokeDasharray={`${withinLen} ${circumference}`}
                      strokeDashoffset="0"
                    />
                  )}
                  {approachingLen > 0 && (
                    <circle
                      cx="60"
                      cy="60"
                      r="48"
                      fill="none"
                      stroke="#d97706"
                      strokeWidth="12"
                      strokeDasharray={`${approachingLen} ${circumference}`}
                      strokeDashoffset={-withinLen}
                    />
                  )}
                  {breachedLen > 0 && (
                    <circle
                      cx="60"
                      cy="60"
                      r="48"
                      fill="none"
                      stroke="#dc2626"
                      strokeWidth="12"
                      strokeDasharray={`${breachedLen} ${circumference}`}
                      strokeDashoffset={-(withinLen + approachingLen)}
                    />
                  )}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-lg font-bold text-slate-900 tabular-nums">
                    {slaHealth.compliancePct}%
                  </span>
                  <span className="text-[10px] text-slate-400 font-medium">Compliant</span>
                </div>
              </div>

              <div className="space-y-2 text-xs flex-1">
                <button
                  type="button"
                  onClick={() => onNavigateToValuationList('active_queue')}
                  className="w-full flex items-center justify-between hover:bg-slate-50 rounded px-1 py-0.5 -mx-1 cursor-pointer"
                >
                  <span className="flex items-center gap-1.5 text-slate-700">
                    <span className="w-2 h-2 rounded-full bg-emerald-600 shrink-0" />
                    Within SLA
                  </span>
                  <span className="font-semibold text-slate-900 font-mono tabular-nums">
                    {slaHealth.within} <span className="text-slate-400 font-normal">({slaHealth.withinPct}%)</span>
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateToValuationList('active_queue')}
                  className="w-full flex items-center justify-between hover:bg-slate-50 rounded px-1 py-0.5 -mx-1 cursor-pointer"
                >
                  <span className="flex items-center gap-1.5 text-slate-700">
                    <span className="w-2 h-2 rounded-full bg-amber-600 shrink-0" />
                    Approaching
                  </span>
                  <span className="font-semibold text-slate-900 font-mono tabular-nums">
                    {slaHealth.approaching}{' '}
                    <span className="text-slate-400 font-normal">({slaHealth.approachingPct}%)</span>
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateToValuationList('SLA_BREACHED')}
                  className="w-full flex items-center justify-between hover:bg-slate-50 rounded px-1 py-0.5 -mx-1 cursor-pointer"
                >
                  <span className="flex items-center gap-1.5 text-slate-700">
                    <span className="w-2 h-2 rounded-full bg-rose-600 shrink-0" />
                    Breached
                  </span>
                  <span className="font-semibold text-rose-700 font-mono tabular-nums">
                    {slaHealth.breached} <span className="text-slate-400 font-normal">({slaHealth.breachedPct}%)</span>
                  </span>
                </button>
              </div>
            </div>

            {/* Bottom Progress Bar */}
            <div className="pt-3 border-t border-slate-100">
              <div className="flex justify-between text-xs font-semibold mb-1.5">
                <span className="text-slate-600">SLA Target (&ge; 95%)</span>
                <span className="text-slate-900 font-mono tabular-nums">{slaHealth.compliancePct}%</span>
              </div>
              <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                <div
                  className={`h-2 rounded-full transition-all ${
                    slaHealth.compliancePct >= 95
                      ? 'bg-emerald-600'
                      : slaHealth.compliancePct >= 85
                      ? 'bg-amber-500'
                      : 'bg-rose-600'
                  }`}
                  style={{ width: `${Math.min(100, slaHealth.compliancePct)}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Card 2: Vendor Performance Table (4 cols) */}
        <div className="lg:col-span-4 bg-white rounded-xl p-5 border border-slate-200 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="text-sm font-bold text-slate-900 tracking-tight">Vendor Performance</h2>
              <div className="flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200 text-[11px]">
                <button
                  type="button"
                  onClick={() => setVendorSort('active')}
                  className={`px-2 py-0.5 rounded-md font-semibold transition-colors cursor-pointer ${
                    vendorSort === 'active' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Volume
                </button>
                <button
                  type="button"
                  onClick={() => setVendorSort('sla')}
                  className={`px-2 py-0.5 rounded-md font-semibold transition-colors cursor-pointer ${
                    vendorSort === 'sla' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  SLA %
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="text-slate-400 text-[10px] font-semibold uppercase tracking-wider border-b border-slate-100 whitespace-nowrap">
                    <th className="pb-2">Agency</th>
                    <th className="pb-2 text-center">Active</th>
                    <th className="pb-2 text-center">Avg TAT</th>
                    <th className="pb-2 text-center">SLA %</th>
                    <th className="pb-2 text-right">Issues</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {vendorPerformanceList.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-6 text-center text-slate-400">
                        No agency activity in current scope.
                      </td>
                    </tr>
                  ) : (
                    vendorPerformanceList.map((row) => (
                      <tr
                        key={row.vendor}
                        onClick={() => onNavigateToValuationList('ASSIGNED_TO_VENDOR')}
                        className="hover:bg-slate-50/80 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <td className="py-2 font-semibold text-slate-800 max-w-[125px] truncate" title={row.vendor}>
                          {row.vendor}
                        </td>
                        <td className="py-2 text-center font-mono tabular-nums text-slate-700">
                          {row.activeRequests}
                        </td>
                        <td className="py-2 text-center text-slate-500 font-mono tabular-nums">
                          {row.avgTatHours}h
                        </td>
                        <td
                          className={`py-2 text-center font-mono font-semibold tabular-nums ${
                            row.slaPct >= 90
                              ? 'text-emerald-700'
                              : row.slaPct >= 75
                              ? 'text-amber-700'
                              : 'text-rose-700'
                          }`}
                        >
                          {row.slaPct}%
                        </td>
                        <td
                          className={`py-2 text-right font-mono font-semibold tabular-nums ${
                            row.openIssues > 0 ? 'text-rose-700' : 'text-slate-400'
                          }`}
                        >
                          {row.openIssues}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Card 3: Branch Performance Table (4 cols) */}
        <div className="lg:col-span-4 bg-white rounded-xl p-5 border border-slate-200 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="text-sm font-bold text-slate-900 tracking-tight">Branch Performance</h2>
              <select
                aria-label="Filter branch performance table"
                value={branchViewFilter}
                onChange={(e) => setBranchViewFilter(e.target.value as any)}
                className="text-xs text-slate-700 font-semibold bg-white border border-slate-200 px-2 py-1 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-blue-500 cursor-pointer"
              >
                <option value="ALL">All Branches</option>
                <option value="ACTIVE_ONLY">With Volume</option>
                <option value="ISSUES_ONLY">With Exceptions</option>
              </select>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="text-slate-400 text-[10px] font-semibold uppercase tracking-wider border-b border-slate-100 whitespace-nowrap">
                    <th className="pb-2">Branch</th>
                    <th className="pb-2 text-center">Apps</th>
                    <th className="pb-2 text-center">Done</th>
                    <th className="pb-2 text-center">SLA %</th>
                    <th className="pb-2 text-right">Issues</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {branchPerformanceList.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-6 text-center text-slate-400">
                        No branches match this filter.
                      </td>
                    </tr>
                  ) : (
                    branchPerformanceList.map((row) => {
                      const isScoped = effectiveSelectedBranch === row.branchCode;
                      return (
                        <tr
                          key={row.branchCode}
                          onClick={() =>
                            onSelectBranch && onSelectBranch(isScoped ? 'ALL' : row.branchCode)
                          }
                          title="Click to filter dashboard by this branch"
                          className={`hover:bg-slate-50/80 transition-colors cursor-pointer whitespace-nowrap ${
                            isScoped ? 'bg-blue-50/60' : ''
                          }`}
                        >
                          <td className="py-2 font-semibold text-slate-800 max-w-[140px]" title={row.branch}>
                            <div className="truncate">{row.branch}</div>
                            {row.reallocated > 0 && (
                              <div className="text-[10px] font-medium text-indigo-600">
                                {row.reallocated} reallocated
                              </div>
                            )}
                          </td>
                          <td className="py-2 text-center font-mono tabular-nums text-slate-800 font-semibold">
                            {row.appCount}
                          </td>
                          <td className="py-2 text-center font-mono tabular-nums text-slate-600">
                            {row.completed}
                          </td>
                          <td
                            className={`py-2 text-center font-mono font-semibold tabular-nums ${
                              row.slaPct >= 90
                                ? 'text-emerald-700'
                                : row.slaPct >= 75
                                ? 'text-amber-700'
                                : 'text-rose-700'
                            }`}
                          >
                            {row.slaPct}%
                          </td>
                          <td
                            className={`py-2 text-right font-mono font-semibold tabular-nums ${
                              row.exceptions > 0 ? 'text-rose-700' : 'text-slate-400'
                            }`}
                          >
                            {row.exceptions}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* 5. FOURTH ROW: QUICK ACTIONS (LEFT) + RECENT ACTIVITY (RIGHT) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Quick Actions (5 cols) */}
        <div className="lg:col-span-5 bg-white rounded-xl p-5 border border-slate-200 shadow-2xs flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900 tracking-tight mb-4">Quick Actions</h2>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {canCreateRequest && onCreateNewRequest && (
                <button
                  type="button"
                  onClick={onCreateNewRequest}
                  className="bg-slate-50 hover:bg-blue-50/70 border border-slate-200 hover:border-blue-300 rounded-xl p-3.5 flex flex-col items-center justify-center text-center transition-colors cursor-pointer group"
                >
                  <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center mb-2">
                    <Plus className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-semibold text-slate-800 leading-tight">
                    Create Request
                  </span>
                </button>
              )}

              {canDocumentCentre && onOpenUploadModal && (
                <button
                  type="button"
                  onClick={onOpenUploadModal}
                  className="bg-slate-50 hover:bg-indigo-50/70 border border-slate-200 hover:border-indigo-300 rounded-xl p-3.5 flex flex-col items-center justify-center text-center transition-colors cursor-pointer group"
                >
                  <div className="w-8 h-8 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center mb-2">
                    <Upload className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-semibold text-slate-800 leading-tight">
                    Upload Document
                  </span>
                </button>
              )}

              {canQueryWorkspace && onOpenQueryModal && (
                <button
                  type="button"
                  onClick={onOpenQueryModal}
                  className="bg-slate-50 hover:bg-emerald-50/70 border border-slate-200 hover:border-emerald-300 rounded-xl p-3.5 flex flex-col items-center justify-center text-center transition-colors cursor-pointer group"
                >
                  <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center mb-2">
                    <MessageSquare className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-semibold text-slate-800 leading-tight">
                    Queries ({openQueriesCount})
                  </span>
                </button>
              )}

              {canExceptionWorkspace && (
                <button
                  type="button"
                  onClick={() => onNavigateToValuationList('EXCEPTIONS')}
                  className="bg-slate-50 hover:bg-rose-50/70 border border-slate-200 hover:border-rose-300 rounded-xl p-3.5 flex flex-col items-center justify-center text-center transition-colors cursor-pointer group"
                >
                  <div className="w-8 h-8 rounded-lg bg-rose-100 text-rose-700 flex items-center justify-center mb-2">
                    <AlertTriangle className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-semibold text-slate-800 leading-tight">
                    Exceptions ({stats.exceptions.appCount})
                  </span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Recent Activity (7 cols) */}
        <div className="lg:col-span-7 bg-white rounded-xl p-5 border border-slate-200 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-slate-900 tracking-tight">Recent Activity</h2>
              <button
                type="button"
                onClick={() => onNavigateToValuationList('all')}
                className="text-xs text-blue-600 hover:text-blue-800 font-semibold cursor-pointer"
              >
                View All
              </button>
            </div>

            {recentActivities.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-400">
                No audit events recorded for the selected branch scope.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {recentActivities.map((act) => {
                  const Icon =
                    act.type === 'query'
                      ? MessageSquare
                      : act.type === 'reopen'
                      ? RotateCcw
                      : act.type === 'sla'
                      ? ShieldAlert
                      : act.type === 'report'
                      ? CheckCircle2
                      : FileText;
                  const iconStyle =
                    act.type === 'query'
                      ? 'bg-amber-50 text-amber-600'
                      : act.type === 'reopen'
                      ? 'bg-purple-50 text-purple-600'
                      : act.type === 'sla'
                      ? 'bg-rose-50 text-rose-600'
                      : act.type === 'report'
                      ? 'bg-emerald-50 text-emerald-600'
                      : 'bg-blue-50 text-blue-600';

                  return (
                    <button
                      key={act.id}
                      type="button"
                      onClick={() => onOpenApplication && onOpenApplication(act.appId)}
                      className="w-full flex items-center justify-between gap-3 text-xs py-2 first:pt-0 last:pb-0 hover:bg-slate-50/80 transition-colors cursor-pointer group text-left rounded-md px-1.5 -mx-1.5"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${iconStyle}`}>
                          <Icon className="w-3.5 h-3.5" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-slate-800 font-medium group-hover:text-blue-700 truncate">
                            {act.title}
                          </div>
                          <div className="text-[11px] text-slate-400 truncate">{act.actor}</div>
                        </div>
                      </div>
                      <span className="text-slate-400 font-mono text-[11px] shrink-0 tabular-nums">
                        {act.timeLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
