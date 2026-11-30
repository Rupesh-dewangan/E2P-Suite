import React, { useMemo, useState } from 'react';
import {
  LayoutDashboard,
  Clock,
  CheckCircle2,
  Calendar,
  MessageSquare,
  RotateCcw,
  FileCheck,
  ChevronRight,
  ArrowRight,
  MapPin,
  ClipboardList,
  Receipt,
  FileText,
  AlertTriangle,
} from 'lucide-react';
import { BillingInvoice, UserProfile } from '../../types';
import { VendorMandateRequest } from './VendorPortalView';
import {
  BillingRbacMatrixState,
  RbacMatrixState,
  hasBillingPermission,
  hasOperationalPermission,
} from '../../utils/rbac';

export type AgencyQueueStageFilter =
  | 'ALL'
  | 'ASSIGNED'
  | 'ACKNOWLEDGED'
  | 'INSPECTION_SCHEDULED'
  | 'QUERY_RAISED'
  | 'REOPENED'
  | 'REPORT_SUBMITTED';

type StageKey =
  | 'assigned'
  | 'acknowledged'
  | 'inspection_scheduled'
  | 'queries'
  | 'reopened'
  | 'submitted';

interface VendorDashboardViewProps {
  currentUser: UserProfile;
  mandateRequests: VendorMandateRequest[];
  unbilledRequests: VendorMandateRequest[];
  invoices: BillingInvoice[];
  mappedCities?: string[];
  isReopenedRequest: (req: VendorMandateRequest) => boolean;
  onNavigateToQueue: (stageFilter?: AgencyQueueStageFilter) => void;
  onNavigateToBilling?: (
    tab: 'UNBILLED' | 'INVOICES',
    statusFilter?: 'ALL' | 'DRAFT_GENERATED' | 'SUBMITTED_BY_VENDOR' | 'SETTLED' | 'DISPUTED'
  ) => void;
  rbacMatrix?: RbacMatrixState;
  billingRbacMatrix?: BillingRbacMatrixState;
}

function parseFlexibleDateMs(raw?: string): number | null {
  if (!raw || !raw.trim()) return null;
  const cleaned = raw.replace(/\s+(IST|UTC)$/i, '').trim();
  const parsed = Date.parse(cleaned);
  if (!Number.isNaN(parsed)) return parsed;
  const dmy = cleaned.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})/);
  if (dmy) {
    const dt = new Date(Number(dmy[3]), Number(dmy[2]) - 1, Number(dmy[1]));
    if (!Number.isNaN(dt.getTime())) return dt.getTime();
  }
  return null;
}

export const VendorDashboardView: React.FC<VendorDashboardViewProps> = ({
  currentUser,
  mandateRequests,
  unbilledRequests,
  invoices,
  mappedCities = [],
  isReopenedRequest,
  onNavigateToQueue,
  onNavigateToBilling,
  rbacMatrix,
  billingRbacMatrix,
}) => {
  const canValuationQueue = hasOperationalPermission(currentUser, 'valuationProcess', rbacMatrix);
  const canGenerateInvoice = hasBillingPermission(currentUser, 'generateInvoice', billingRbacMatrix);
  const canViewInvoices = hasBillingPermission(currentUser, 'viewInvoices', billingRbacMatrix);
  const showBillingSection = canGenerateInvoice || canViewInvoices;
  const [selectedCity, setSelectedCity] = useState<string>('ALL');
  const [periodFilter, setPeriodFilter] = useState<'ALL' | '30' | '14' | '7'>('ALL');

  // Active non-cancelled requests assigned to this agency
  const activePortfolio = useMemo(
    () => mandateRequests.filter((r) => !r.isCancelled),
    [mandateRequests]
  );

  // Mapped cities assigned to this agency (union with active mandate cities)
  const availableCities = useMemo(() => {
    const set = new Set<string>(mappedCities.filter((c) => Boolean(c && c.trim())));
    activePortfolio.forEach((r) => {
      const c = (r.assignedBranchCity || r.collateral?.city || '').trim();
      if (c) set.add(c);
    });
    return Array.from(set).sort();
  }, [mappedCities, activePortfolio]);

  // Reference anchor timestamp so historical/live timestamps align cleanly
  const referenceNowMs = useMemo(() => {
    let maxMs = Date.now();
    activePortfolio.forEach((r) => {
      const aMs = parseFlexibleDateMs(r.assignment?.assignedDate || r.application?.createdAt);
      const uMs = parseFlexibleDateMs(r.assignment?.reportSubmittedDate || r.application?.lastUpdatedAt);
      if (aMs && aMs > maxMs) maxMs = aMs;
      if (uMs && uMs > maxMs) maxMs = uMs;
    });
    invoices.forEach((inv) => {
      const iMs = parseFlexibleDateMs(inv.submittedDate || inv.generatedDate);
      if (iMs && iMs > maxMs) maxMs = iMs;
    });
    return maxMs;
  }, [activePortfolio, invoices]);

  // Enrich each mandate with normalized actual workflow stage
  const enrichedRequests = useMemo(() => {
    const cutoffMs =
      periodFilter === 'ALL'
        ? null
        : referenceNowMs - Number(periodFilter) * 24 * 60 * 60 * 1000;

    return activePortfolio
      .map((req) => {
        const city = (req.assignedBranchCity || req.collateral?.city || 'Raipur').trim();
        const assignedMs =
          parseFlexibleDateMs(req.assignment?.assignedDate || req.application?.createdAt) ||
          referenceNowMs;

        const isReopen = isReopenedRequest(req);
        const hasQuery =
          !isReopen &&
          !req.isClosed &&
          (Boolean(req.openRaisedQuery) ||
            Boolean(req.revertedQuery) ||
            req.status === 'Query Raised' ||
            req.status === 'Query Reverted');

        let stageKey: StageKey;
        if (isReopen) {
          stageKey = 'reopened';
        } else if (req.isClosed || req.status === 'Report Submitted' || req.status === 'Report Resubmitted') {
          stageKey = 'submitted';
        } else if (hasQuery) {
          stageKey = 'queries';
        } else if (req.status === 'Site Inspection Scheduled') {
          stageKey = 'inspection_scheduled';
        } else if (
          req.status === 'Acknowledged' ||
          req.status === 'Query Resolved' ||
          req.status === 'In Progress'
        ) {
          stageKey = 'acknowledged';
        } else {
          stageKey = 'assigned';
        }

        return {
          req,
          city,
          assignedMs,
          stageKey,
        };
      })
      .filter((item) => {
        if (selectedCity !== 'ALL' && item.city.toLowerCase() !== selectedCity.toLowerCase()) {
          return false;
        }
        if (cutoffMs !== null && item.assignedMs < cutoffMs) {
          return false;
        }
        return true;
      });
  }, [activePortfolio, selectedCity, periodFilter, referenceNowMs, isReopenedRequest]);

  // Scoped summary counts
  const scopedReqCount = enrichedRequests.length;
  const scopedAppCount = useMemo(
    () => new Set(enrichedRequests.map((i) => i.req.application.id)).size,
    [enrichedRequests]
  );

  // 6 Actual-Stage Count Tiles (Application Count large + Request ID Count small)
  const stageTiles = useMemo(() => {
    const bucketFor = (key: StageKey) => {
      const items = enrichedRequests.filter((i) => i.stageKey === key);
      const appIds = new Set(items.map((i) => i.req.application.id));
      return {
        items,
        appCount: appIds.size,
        reqCount: items.length,
      };
    };

    const assigned = bucketFor('assigned');
    const acknowledged = bucketFor('acknowledged');
    const inspection = bucketFor('inspection_scheduled');
    const queries = bucketFor('queries');
    const reopened = bucketFor('reopened');
    const submitted = bucketFor('submitted');

    const revertedQueryCount = queries.items.filter((i) => Boolean(i.req.revertedQuery)).length;
    const bankPendingQueryCount = Math.max(0, queries.reqCount - revertedQueryCount);
    const acceptedByBankCount = submitted.items.filter(
      (i) =>
        i.req.status === 'Accepted' ||
        i.req.status === 'Valuation Accepted' ||
        i.req.status === 'Final Acceptance' ||
        i.req.assignment?.isAccepted ||
        i.req.assignment?.isValuationAccepted
    ).length;

    return [
      {
        id: 'assigned' as StageKey,
        title: 'Assigned',
        filter: 'ASSIGNED' as AgencyQueueStageFilter,
        appCount: assigned.appCount,
        reqCount: assigned.reqCount,
        insight: assigned.reqCount > 0 ? 'Awaiting acknowledgment' : 'No pending acceptances',
        icon: Clock,
        iconBg: 'bg-amber-50 text-amber-600',
        accentText: 'text-amber-700',
      },
      {
        id: 'acknowledged' as StageKey,
        title: 'Acknowledged',
        filter: 'ACKNOWLEDGED' as AgencyQueueStageFilter,
        appCount: acknowledged.appCount,
        reqCount: acknowledged.reqCount,
        insight: acknowledged.reqCount > 0 ? 'Inspection to schedule' : 'All visits scheduled',
        icon: CheckCircle2,
        iconBg: 'bg-sky-50 text-sky-600',
        accentText: 'text-sky-700',
      },
      {
        id: 'inspection_scheduled' as StageKey,
        title: 'Inspection Scheduled',
        filter: 'INSPECTION_SCHEDULED' as AgencyQueueStageFilter,
        appCount: inspection.appCount,
        reqCount: inspection.reqCount,
        insight: inspection.reqCount > 0 ? 'Site survey & report WIP' : 'No visits scheduled',
        icon: Calendar,
        iconBg: 'bg-indigo-50 text-indigo-600',
        accentText: 'text-indigo-700',
      },
      {
        id: 'queries' as StageKey,
        title: 'Queries Pending',
        filter: 'QUERY_RAISED' as AgencyQueueStageFilter,
        appCount: queries.appCount,
        reqCount: queries.reqCount,
        insight:
          queries.reqCount > 0
            ? `${revertedQueryCount} reverted · ${bankPendingQueryCount} with bank`
            : 'No open queries',
        icon: MessageSquare,
        iconBg: 'bg-purple-50 text-purple-600',
        accentText: 'text-purple-700',
      },
      {
        id: 'reopened' as StageKey,
        title: 'Reopened',
        filter: 'REOPENED' as AgencyQueueStageFilter,
        appCount: reopened.appCount,
        reqCount: reopened.reqCount,
        insight: reopened.reqCount > 0 ? 'Revised report requested' : 'Zero revisions due',
        icon: RotateCcw,
        iconBg: 'bg-rose-50 text-rose-600',
        accentText: 'text-rose-700',
      },
      {
        id: 'submitted' as StageKey,
        title: 'Report Submitted',
        filter: 'REPORT_SUBMITTED' as AgencyQueueStageFilter,
        appCount: submitted.appCount,
        reqCount: submitted.reqCount,
        insight:
          submitted.reqCount > 0
            ? `${acceptedByBankCount} accepted by bank`
            : 'No submissions in scope',
        icon: FileCheck,
        iconBg: 'bg-emerald-50 text-emerald-600',
        accentText: 'text-emerald-700',
      },
    ];
  }, [enrichedRequests]);

  // Billing Count Tiles: Unbilled Cases, Draft Invoice, Invoiced (scoped to selected City & Period)
  const billingSummary = useMemo(() => {
    const cutoffMs =
      periodFilter === 'ALL'
        ? null
        : referenceNowMs - Number(periodFilter) * 24 * 60 * 60 * 1000;

    const scopedUnbilled = unbilledRequests.filter((req) => {
      const city = (req.assignedBranchCity || req.collateral?.city || 'Raipur').trim();
      if (selectedCity !== 'ALL' && city.toLowerCase() !== selectedCity.toLowerCase()) {
        return false;
      }
      if (cutoffMs !== null) {
        const ms =
          parseFlexibleDateMs(
            req.assignment?.reportSubmittedDate ||
              req.assignment?.valuationAssessment?.submittedAt ||
              req.assignment?.assignedDate ||
              req.application?.createdAt
          ) || referenceNowMs;
        if (ms < cutoffMs) return false;
      }
      return true;
    });

    const unbilledAppCount = new Set(scopedUnbilled.map((r) => r.application.id)).size;
    const unbilledReqCount = scopedUnbilled.length;

    const scopedInvoices = invoices.filter((inv) => {
      if (inv.status === 'CANCELLED') return false;
      if (selectedCity !== 'ALL') {
        const invCity = (inv.branchCity || inv.assignedBranchCity || '').trim().toLowerCase();
        const invBranch = (inv.branchName || '').trim().toLowerCase();
        const target = selectedCity.toLowerCase();
        if (invCity !== target && !invBranch.includes(target)) {
          return false;
        }
      }
      if (cutoffMs !== null) {
        const ms = parseFlexibleDateMs(inv.submittedDate || inv.generatedDate);
        if (ms !== null && ms < cutoffMs) return false;
      }
      return true;
    });

    const draftInvoices = scopedInvoices.filter((inv) => inv.status === 'DRAFT_GENERATED');
    const settledInvoices = scopedInvoices.filter(
      (inv) => inv.status === 'SETTLED' || inv.status === 'BANK_VALIDATED'
    );
    const disputedInvoices = scopedInvoices.filter((inv) => inv.status === 'DISPUTED');
    const underReviewInvoices = scopedInvoices.filter(
      (inv) =>
        inv.status !== 'DRAFT_GENERATED' &&
        inv.status !== 'SETTLED' &&
        inv.status !== 'BANK_VALIDATED' &&
        inv.status !== 'DISPUTED'
    );

    const countInvoiceReqs = (list: BillingInvoice[]) =>
      list.reduce(
        (sum, inv) => sum + (inv.batchItems?.length || inv.items?.length || 1),
        0
      );

    const sumInvoiceAmount = (list: BillingInvoice[]) =>
      list.reduce((sum, inv) => sum + (Number(inv.totalAmount) || 0), 0);

    return {
      unbilledAppCount,
      unbilledReqCount,
      draftCount: draftInvoices.length,
      draftReqCount: countInvoiceReqs(draftInvoices),
      draftAmount: sumInvoiceAmount(draftInvoices),
      underReviewCount: underReviewInvoices.length,
      underReviewReqCount: countInvoiceReqs(underReviewInvoices),
      underReviewAmount: sumInvoiceAmount(underReviewInvoices),
      settledCount: settledInvoices.length,
      settledReqCount: countInvoiceReqs(settledInvoices),
      settledAmount: sumInvoiceAmount(settledInvoices),
      disputedCount: disputedInvoices.length,
      disputedReqCount: countInvoiceReqs(disputedInvoices),
      disputedAmount: sumInvoiceAmount(disputedInvoices),
    };
  }, [unbilledRequests, invoices, selectedCity, periodFilter, referenceNowMs]);

  return (
    <div className="space-y-6">
      {/* 1. UNIFIED AGENCY CONTROL TOWER HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-purple-600 flex items-center justify-center text-white shadow-md shadow-purple-500/20 shrink-0">
            <LayoutDashboard className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              Agency Operations Dashboard
            </h1>
            <p className="text-xs text-slate-500">
              {currentUser.agencyName} · {currentUser.name} · {scopedAppCount} Applications / {scopedReqCount} Request IDs · SLA Target: 24h
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap shrink-0">
          {availableCities.length > 0 && (
            <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs">
              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <select
                aria-label="Filter agency dashboard by branch city"
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
                className="bg-transparent font-semibold text-slate-700 focus:outline-hidden cursor-pointer"
              >
                <option value="ALL">All Cities ({availableCities.length})</option>
                {availableCities.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs">
            <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <select
              aria-label="Filter agency dashboard by timeframe"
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

          {canValuationQueue && (
            <button
              type="button"
              onClick={() => onNavigateToQueue('ALL')}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-purple-600 hover:bg-purple-700 shadow-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <ClipboardList className="w-4 h-4" />
              <span>Open Valuation Queue</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* 2. VALUATION STAGE COUNT TILES: APPLICATION COUNT (LARGE) + REQUEST ID COUNT (SMALL) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            Valuation Stage Counts
          </h2>
          <span className="text-xs text-slate-400">
            {canValuationQueue
              ? 'Click any stage to open filtered worklist'
              : 'Worklist navigation restricted by RBAC policy'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5">
          {stageTiles.map((tile) => {
            const Icon = tile.icon;
            return (
              <button
                key={tile.id}
                type="button"
                disabled={!canValuationQueue}
                onClick={() => canValuationQueue && onNavigateToQueue(tile.filter)}
                className={`bg-white rounded-xl p-4 border border-slate-200 text-left transition-all flex flex-col justify-between group ${
                  canValuationQueue
                    ? 'hover:border-slate-300 hover:shadow-xs cursor-pointer'
                    : 'opacity-80 cursor-default'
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
                  <ChevronRight className="w-3.5 h-3.5 shrink-0 text-slate-300 group-hover:text-slate-500 transition-colors" />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. SEPARATE DIV: BILLING & INVOICE COUNT TILES (UNBILLED CASES, DRAFT INVOICE, UNDER REVIEW, SETTLED, DISPUTED INVOICE) */}
      {showBillingSection && (
      <div id="vendor-billing-summary-tiles" className="pt-4 border-t border-slate-200/80 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            Billing &amp; Invoice Counts
          </h2>
          <span className="text-xs text-slate-400">
            Completed mandates, draft, under review, settled &amp; disputed invoices
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
          {/* Tile 1: Unbilled Cases */}
          {canGenerateInvoice && (
          <button
            type="button"
            onClick={() => onNavigateToBilling?.('UNBILLED')}
            className="bg-white rounded-xl p-4 border border-slate-200 hover:border-slate-300 hover:shadow-xs text-left transition-all cursor-pointer flex flex-col justify-between group"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-600">Unbilled Cases</span>
                <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 bg-amber-50 text-amber-600">
                  <Receipt className="w-3.5 h-3.5" />
                </div>
              </div>

              <div className="mt-3 flex items-baseline justify-between gap-2">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-3xl font-bold text-slate-900 tabular-nums tracking-tight leading-none">
                    {billingSummary.unbilledAppCount}
                  </span>
                  <span className="text-[11px] font-medium text-slate-400">Apps</span>
                </div>

                <div className="text-right leading-tight">
                  <span className="text-xs font-semibold tabular-nums font-mono text-amber-700">
                    {billingSummary.unbilledReqCount}
                  </span>
                  <span className="text-[10px] text-slate-400 ml-1">Req IDs</span>
                </div>
              </div>
            </div>

            <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between gap-1">
              <span className="text-[11px] text-slate-500 truncate">
                {billingSummary.unbilledReqCount > 0
                  ? 'Completed cases ready for invoice generation'
                  : 'No unbilled mandates awaiting invoice'}
              </span>
              <ChevronRight className="w-3.5 h-3.5 shrink-0 text-slate-300 group-hover:text-slate-500 transition-colors" />
            </div>
          </button>
          )}

          {/* Tile 2: Draft Invoice */}
          {canViewInvoices && (
          <>
          <button
            type="button"
            onClick={() => onNavigateToBilling?.('INVOICES', 'DRAFT_GENERATED')}
            className="bg-white rounded-xl p-4 border border-slate-200 hover:border-slate-300 hover:shadow-xs text-left transition-all cursor-pointer flex flex-col justify-between group"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-600">Draft Invoice</span>
                <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 bg-indigo-50 text-indigo-600">
                  <FileText className="w-3.5 h-3.5" />
                </div>
              </div>

              <div className="mt-3 flex items-baseline justify-between gap-2">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-3xl font-bold text-slate-900 tabular-nums tracking-tight leading-none">
                    {billingSummary.draftCount}
                  </span>
                  <span className="text-[11px] font-medium text-slate-400">
                    {billingSummary.draftCount === 1 ? 'Invoice' : 'Invoices'}
                  </span>
                </div>

                <div className="text-right leading-tight">
                  <span className="text-xs font-semibold tabular-nums font-mono text-indigo-700">
                    {billingSummary.draftReqCount}
                  </span>
                  <span className="text-[10px] text-slate-400 ml-1">Req IDs</span>
                </div>
              </div>
            </div>

            <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between gap-1">
              <span className="text-[11px] text-slate-500 truncate tabular-nums">
                {billingSummary.draftCount > 0
                  ? `₹${billingSummary.draftAmount.toLocaleString('en-IN')} saved in draft`
                  : 'No draft invoices pending'}
              </span>
              <ChevronRight className="w-3.5 h-3.5 shrink-0 text-slate-300 group-hover:text-slate-500 transition-colors" />
            </div>
          </button>

          {/* Tile 3: Under Review */}
          <button
            type="button"
            onClick={() => onNavigateToBilling?.('INVOICES', 'SUBMITTED_BY_VENDOR')}
            className="bg-white rounded-xl p-4 border border-slate-200 hover:border-slate-300 hover:shadow-xs text-left transition-all cursor-pointer flex flex-col justify-between group"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-600">Under Review</span>
                <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 bg-sky-50 text-sky-600">
                  <Clock className="w-3.5 h-3.5" />
                </div>
              </div>

              <div className="mt-3 flex items-baseline justify-between gap-2">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-3xl font-bold text-slate-900 tabular-nums tracking-tight leading-none">
                    {billingSummary.underReviewCount}
                  </span>
                  <span className="text-[11px] font-medium text-slate-400">
                    {billingSummary.underReviewCount === 1 ? 'Invoice' : 'Invoices'}
                  </span>
                </div>

                <div className="text-right leading-tight">
                  <span className="text-xs font-semibold tabular-nums font-mono text-sky-700">
                    {billingSummary.underReviewReqCount}
                  </span>
                  <span className="text-[10px] text-slate-400 ml-1">Req IDs</span>
                </div>
              </div>
            </div>

            <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between gap-1">
              <span className="text-[11px] text-slate-500 truncate tabular-nums">
                {billingSummary.underReviewCount > 0
                  ? `₹${billingSummary.underReviewAmount.toLocaleString('en-IN')} awaiting review`
                  : 'No invoices under review'}
              </span>
              <ChevronRight className="w-3.5 h-3.5 shrink-0 text-slate-300 group-hover:text-slate-500 transition-colors" />
            </div>
          </button>

          {/* Tile 4: Settled */}
          <button
            type="button"
            onClick={() => onNavigateToBilling?.('INVOICES', 'SETTLED')}
            className="bg-white rounded-xl p-4 border border-slate-200 hover:border-slate-300 hover:shadow-xs text-left transition-all cursor-pointer flex flex-col justify-between group"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-600">Settled</span>
                <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 bg-emerald-50 text-emerald-600">
                  <FileCheck className="w-3.5 h-3.5" />
                </div>
              </div>

              <div className="mt-3 flex items-baseline justify-between gap-2">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-3xl font-bold text-slate-900 tabular-nums tracking-tight leading-none">
                    {billingSummary.settledCount}
                  </span>
                  <span className="text-[11px] font-medium text-slate-400">
                    {billingSummary.settledCount === 1 ? 'Invoice' : 'Invoices'}
                  </span>
                </div>

                <div className="text-right leading-tight">
                  <span className="text-xs font-semibold tabular-nums font-mono text-emerald-700">
                    {billingSummary.settledReqCount}
                  </span>
                  <span className="text-[10px] text-slate-400 ml-1">Req IDs</span>
                </div>
              </div>
            </div>

            <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between gap-1">
              <span className="text-[11px] text-slate-500 truncate tabular-nums">
                {billingSummary.settledCount > 0
                  ? `₹${billingSummary.settledAmount.toLocaleString('en-IN')} settled & paid`
                  : 'No settled invoices yet'}
              </span>
              <ChevronRight className="w-3.5 h-3.5 shrink-0 text-slate-300 group-hover:text-slate-500 transition-colors" />
            </div>
          </button>

          {/* Tile 4: Disputed Invoice */}
          <button
            type="button"
            onClick={() => onNavigateToBilling?.('INVOICES', 'DISPUTED')}
            className="bg-white rounded-xl p-4 border border-slate-200 hover:border-slate-300 hover:shadow-xs text-left transition-all cursor-pointer flex flex-col justify-between group"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-600">Disputed Invoice</span>
                <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 bg-rose-50 text-rose-600">
                  <AlertTriangle className="w-3.5 h-3.5" />
                </div>
              </div>

              <div className="mt-3 flex items-baseline justify-between gap-2">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-3xl font-bold text-slate-900 tabular-nums tracking-tight leading-none">
                    {billingSummary.disputedCount}
                  </span>
                  <span className="text-[11px] font-medium text-slate-400">
                    {billingSummary.disputedCount === 1 ? 'Invoice' : 'Invoices'}
                  </span>
                </div>

                <div className="text-right leading-tight">
                  <span className="text-xs font-semibold tabular-nums font-mono text-rose-700">
                    {billingSummary.disputedReqCount}
                  </span>
                  <span className="text-[10px] text-slate-400 ml-1">Req IDs</span>
                </div>
              </div>
            </div>

            <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between gap-1">
              <span className="text-[11px] text-slate-500 truncate tabular-nums">
                {billingSummary.disputedCount > 0
                  ? `₹${billingSummary.disputedAmount.toLocaleString('en-IN')} flagged by bank`
                  : 'No disputed invoices'}
              </span>
              <ChevronRight className="w-3.5 h-3.5 shrink-0 text-slate-300 group-hover:text-slate-500 transition-colors" />
            </div>
          </button>
          </>
          )}
        </div>
      </div>
      )}
    </div>
  );
};
