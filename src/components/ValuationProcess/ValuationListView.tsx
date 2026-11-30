import React, { useState, useMemo } from 'react';
import {
  Search,
  Plus,
  ArrowUpDown,
  ChevronRight,
  X,
  Filter,
  Pencil,
  Trash2,
  History,
  Clock,
  CheckCircle2,
} from 'lucide-react';
import { ValuationApplication, BankBranch, LosApplicationStatus, UserProfile } from '../../types';
import { normalizeApplicationStage, getApplicationStatusMeta } from '../../utils/statusHelpers';
import {
  isApplicationAccessible,
  hasAllBranchAccess,
  getUserAssignedBranchCodes,
  getApplicationCollaterals,
  resolveCollateralServiceBranch,
} from '../../utils/branchAccess';
import { DeleteRecordConfirmModal } from '../Modals/DeleteRecordConfirmModal';
import { RbacMatrixState, hasOperationalPermission } from '../../utils/rbac';

interface ValuationListViewProps {
  applications: ValuationApplication[];
  branches?: BankBranch[];
  currentUser?: UserProfile | null;
  rbacMatrix?: RbacMatrixState;
  onSelectApplication: (appId: string) => void;
  onCreateNewRequest: () => void;
  onSimulateLosInbound?: () => void;
  onUpdateLosStatus?: (appId: string, newStatus: LosApplicationStatus) => void;
  onEditApplication?: (app: ValuationApplication) => void;
  onDeleteApplication?: (appId: string) => void;
  onRevertQuery?: (appId: string, queryId: string, revertMessage: string) => void;
  initialFilter?: string;
}

export const ValuationListView: React.FC<ValuationListViewProps> = ({
  applications,
  branches = [],
  currentUser,
  rbacMatrix,
  onSelectApplication,
  onCreateNewRequest,
  onEditApplication,
  onDeleteApplication,
  initialFilter = 'all',
}) => {
  const canCreateRequest = hasOperationalPermission(currentUser, 'createRequest', rbacMatrix);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStageTab, setSelectedStageTab] = useState<string>(
    initialFilter && initialFilter !== 'all' ? initialFilter : 'active_queue'
  );
  const [selectedBranch, setSelectedBranch] = useState('ALL');
  const [sortBy, setSortBy] = useState<'createdAt' | 'amount' | 'tat'>('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [hoveredAddress, setHoveredAddress] = useState<{
    text: string;
    top: number;
    left: number;
    showBelow: boolean;
  } | null>(null);
  const [deleteTargetApp, setDeleteTargetApp] = useState<ValuationApplication | null>(null);

  // Sync initialFilter prop if navigated from Dashboard
  React.useEffect(() => {
    if (initialFilter) {
      setSelectedStageTab(initialFilter);
    }
  }, [initialFilter]);

  const isAdmin = currentUser?.role === 'BANK_ADMIN' || !currentUser;

  // Active branches only across screens
  const activeBranches = useMemo(
    () => (branches || []).filter((b) => (b.status ?? 'ACTIVE') === 'ACTIVE'),
    [branches]
  );
  const activeBranchCodes = useMemo(
    () => new Set(activeBranches.map((b) => b.branchCode.toLowerCase())),
    [activeBranches]
  );

  const userAssignedBranchCodes = useMemo(
    () => getUserAssignedBranchCodes(currentUser),
    [currentUser]
  );
  const hasAllScope = hasAllBranchAccess(currentUser);

  // Available branches for dropdown: only user's assigned branches if not admin
  const userPermittedBranches = useMemo(() => {
    if (hasAllScope) return activeBranches;
    const lower = userAssignedBranchCodes.map((c) => c.toLowerCase());
    return activeBranches.filter((b) => lower.includes(b.branchCode.toLowerCase()));
  }, [activeBranches, hasAllScope, userAssignedBranchCodes]);

  const uniqueBranches = useMemo(() => {
    if (userPermittedBranches.length > 0) return userPermittedBranches.map((b) => b.branchName);
    const branchSet = new Set<string>();
    applications?.forEach((a) => {
      if (a.loan?.branchName) branchSet.add(a.loan.branchName);
    });
    return Array.from(branchSet);
  }, [userPermittedBranches, applications]);

  // If selected branch is no longer active, reset to ALL
  React.useEffect(() => {
    if (selectedBranch !== 'ALL' && uniqueBranches.length > 0) {
      if (!uniqueBranches.includes(selectedBranch)) {
        setSelectedBranch('ALL');
      }
    }
  }, [selectedBranch, uniqueBranches]);

  // Base applications scoped to user's assigned branches and selected branch filter (includes collateral-level Service Branch reallocations)
  const scopeApps = useMemo(() => {
    const safeApps = applications || [];
    const accessibleApps = safeApps.filter((app) => isApplicationAccessible(app, currentUser));
    const activeBranchApps = accessibleApps.filter((app) => {
      if (activeBranchCodes.size === 0) return true;
      const originCode = (app.branchCode || app.loan?.branchCode || '').trim().toLowerCase();
      if (originCode && activeBranchCodes.has(originCode)) return true;
      const cols = getApplicationCollaterals(app);
      return cols.some((col, idx) => {
        const res = resolveCollateralServiceBranch(app, col, idx, branches);
        return !res.isCancelled && activeBranchCodes.has(res.serviceBranchCode.toLowerCase());
      });
    });

    if (selectedBranch === 'ALL') return activeBranchApps;
    const selectedBranchObj = activeBranches.find((b) => b.branchName === selectedBranch);
    const selectedCodeLower = selectedBranchObj?.branchCode.toLowerCase();
    const selectedNameLower = selectedBranch.trim().toLowerCase();

    return activeBranchApps.filter((app) => {
      const originName = (app.loan?.branchName || app.branchName || '').trim().toLowerCase();
      const originCode = (app.loan?.branchCode || app.branchCode || '').trim().toLowerCase();
      if (originName === selectedNameLower || (selectedCodeLower && originCode === selectedCodeLower)) {
        return true;
      }
      const cols = getApplicationCollaterals(app);
      return cols.some((col, idx) => {
        const res = resolveCollateralServiceBranch(app, col, idx, branches);
        if (res.isCancelled) return false;
        return (
          res.serviceBranchName.trim().toLowerCase() === selectedNameLower ||
          (selectedCodeLower ? res.serviceBranchCode.toLowerCase() === selectedCodeLower : false)
        );
      });
    });
  }, [applications, activeBranches, activeBranchCodes, branches, currentUser, selectedBranch]);

  // Helper to compute hierarchical application status
  const getAppStage = (appItem: ValuationApplication) => {
    const rawColls =
      appItem.collateralsList && appItem.collateralsList.length > 0
        ? appItem.collateralsList
        : appItem.collaterals && appItem.collaterals.length > 0
        ? appItem.collaterals
        : [appItem.collateral];

    const colls = rawColls.map((c, idx) => {
      const cId = c.collateralId || (idx === 0 ? (appItem.collateralId || 'COL-001') : `COL-00${idx + 1}`);
      const colVendors = (Array.isArray(c.assignedVendors) && c.assignedVendors.length > 0)
        ? c.assignedVendors.map((v) => {
            const latest = (appItem.assignedVendors || []).find(
              (a) =>
                (a.assignmentId && v.assignmentId && a.assignmentId === v.assignmentId) ||
                (a.requestId && v.requestId && a.requestId === v.requestId) ||
                (a.assignmentId && v.requestId && a.assignmentId === v.requestId) ||
                (a.requestId && v.assignmentId && a.requestId === v.assignmentId)
            );
            return { ...v, ...(latest || {}), collateralId: v.collateralId || cId };
          })
        : (appItem.assignedVendors || []).filter(
            (v) => v.collateralId === cId || (!v.collateralId && idx === 0)
          );
      return {
        ...c,
        collateralId: cId,
        assignedVendors: colVendors,
      };
    });

    const isAccepted = appItem.currentStage === 'ACCEPTED' || appItem.currentStage === 'COMPLETED';
    return normalizeApplicationStage(
      appItem.currentStage,
      (appItem.assignedVendors || []).length > 0,
      appItem.assignedVendors,
      colls,
      isAccepted
    );
  };

  // Helper to determine if an application is in the Active Queue (Pending cases only)
  const isPendingActiveCase = (appItem: ValuationApplication) => {
    if (appItem.isRevoked) return false;
    const stage = getAppStage(appItem);
    // Accepted and Report Submitted are not pending cases
    if (stage === 'ACCEPTED' || stage === 'REPORT_SUBMITTED') return false;

    // 1. Under Query
    const hasOpenQuery = (appItem.queries || []).some((q) => q.status === 'Query Raised' || q.status === 'Open');
    const vendors = appItem.assignedVendors || [];
    const hasVendorUnderQuery = vendors.some((v) => v.vendorStatus === 'Query Raised');

    // 2. Pending for acknowledge
    const hasPendingAcknowledge =
      stage === 'VENDOR_ASSIGNMENT_PENDING' ||
      vendors.some((v) => v.vendorStatus === 'Assigned' && !v.isCancelled);

    // 3. Pending for report
    const hasPendingReport =
      stage === 'ASSIGNED_TO_VENDOR' ||
      vendors.some(
        (v) =>
          (v.vendorStatus === 'Acknowledged' ||
            v.vendorStatus === 'Site Inspection Scheduled' ||
            (v.vendorStatus as any) === 'In Progress') &&
          !v.isCancelled &&
          !v.reportSubmittedDate
      );

    return hasOpenQuery || hasVendorUnderQuery || hasPendingAcknowledge || hasPendingReport;
  };

  // Filtered applications
  const filteredApps = useMemo(() => {
    return scopeApps.filter((app) => {
      // 1. Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesAppId = app.id?.toLowerCase().includes(q);
        const matchesCustName = app.customer?.name?.toLowerCase().includes(q);
        const matchesCustPhone = app.customer?.mobile?.toLowerCase().includes(q);
        const matchesBranch =
          (app.loan?.branchName || app.branchName || '').toLowerCase().includes(q) ||
          getApplicationCollaterals(app).some((col, idx) => {
            const res = resolveCollateralServiceBranch(app, col, idx, branches);
            return (
              res.serviceBranchName.toLowerCase().includes(q) ||
              res.serviceBranchCode.toLowerCase().includes(q)
            );
          });
        const matchesProp = app.collateral?.propertyAddress?.toLowerCase().includes(q);

        if (
          !matchesAppId &&
          !matchesCustName &&
          !matchesCustPhone &&
          !matchesBranch &&
          !matchesProp
        ) {
          return false;
        }
      }

      // 2. Stage Filter (Strictly maintains the 4 Application-level Statuses + operational drill-down filters)
      const appStage = getAppStage(app);

      if (selectedStageTab === 'active_queue' || selectedStageTab === 'all_active') {
        if (!isPendingActiveCase(app)) return false;
      } else if (selectedStageTab === 'SLA_BREACHED' || selectedStageTab === 'sla_breached') {
        const isBreached =
          app.slaStatus === 'SLA_BREACHED' ||
          (app.tatHoursElapsed || 0) >= (app.tatMaxAllowedHours || 48);
        if (!isBreached || appStage === 'ACCEPTED') return false;
      } else if (
        selectedStageTab === 'EXCEPTIONS' ||
        selectedStageTab === 'reopened' ||
        selectedStageTab === 'open_exceptions'
      ) {
        const hasOpenQuery = (app.queries || []).some(
          (q) => q.status === 'Query Raised' || q.status === 'Open'
        );
        const hasReopenedVendor = (app.assignedVendors || []).some(
          (v) => v.isReopened || v.revisionStatus === 'Reopened' || v.vendorStatus === 'Reopened'
        );
        if (!app.hasException && !hasOpenQuery && !hasReopenedVendor) return false;
      } else if (selectedStageTab === 'QUERY_PENDING' || selectedStageTab === 'query_pending') {
        const hasOpenQuery = (app.queries || []).some(
          (q) =>
            q.status === 'Query Raised' ||
            q.status === 'Open' ||
            q.status === 'Query Reverted' ||
            q.status === 'Responded'
        );
        const hasVendorQuery = (app.assignedVendors || []).some(
          (v) =>
            !v.isCancelled &&
            (v.vendorStatus === 'Query Raised' || v.vendorStatus === 'Query Reverted')
        );
        if (!hasOpenQuery && !hasVendorQuery) return false;
      } else if (
        selectedStageTab === 'VENDOR_ASSIGNMENT_PENDING' ||
        selectedStageTab === 'vendor_assignment_pending' ||
        selectedStageTab === 'pending_assignment'
      ) {
        if (appStage !== 'VENDOR_ASSIGNMENT_PENDING') return false;
      } else if (
        selectedStageTab === 'ASSIGNED_TO_VENDOR' ||
        selectedStageTab === 'assigned_to_vendor' ||
        selectedStageTab === 'in_progress'
      ) {
        if (appStage !== 'ASSIGNED_TO_VENDOR') return false;
      } else if (
        selectedStageTab === 'REPORT_SUBMITTED' ||
        selectedStageTab === 'report_submitted' ||
        selectedStageTab === 'bank_review'
      ) {
        if (appStage !== 'REPORT_SUBMITTED') return false;
      } else if (
        selectedStageTab === 'ACCEPTED' ||
        selectedStageTab === 'accepted' ||
        selectedStageTab === 'final_acceptance' ||
        selectedStageTab === 'completed'
      ) {
        if (appStage !== 'ACCEPTED') return false;
      } else if (selectedStageTab !== 'all') {
        if (appStage !== selectedStageTab && app.currentStage !== selectedStageTab) {
          return false;
        }
      }

      return true;
    });
  }, [scopeApps, searchQuery, selectedStageTab, branches]);

  // Sorted list
  const sortedApps = useMemo(() => {
    return [...filteredApps].sort((a, b) => {
      if (sortBy === 'amount') {
        const valA = a.loan.sanctionedAmount || a.loan.requestedAmount || 0;
        const valB = b.loan.sanctionedAmount || b.loan.requestedAmount || 0;
        return sortOrder === 'asc' ? valA - valB : valB - valA;
      }
      if (sortBy === 'tat') {
        return sortOrder === 'asc'
          ? a.tatHoursElapsed - b.tatHoursElapsed
          : b.tatHoursElapsed - a.tatHoursElapsed;
      }
      return sortOrder === 'asc'
        ? a.createdAt.localeCompare(b.createdAt)
        : b.createdAt.localeCompare(a.createdAt);
    });
  }, [filteredApps, sortBy, sortOrder]);

  const formatCurrency = (val?: number | null) => {
    if (val === undefined || val === null || isNaN(val)) return '₹0';
    return `₹${Math.round(val).toLocaleString('en-IN')}`;
  };

  return (
    <div id="valuation-process-view" className="p-6 space-y-4 max-w-[1500px] mx-auto">
      {/* 1. TOP HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Valuation Applications</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage collateral valuation workflows and access valuation reports
          </p>
        </div>

        {canCreateRequest && (
          <div className="flex items-center gap-2">
            <button
              id="btn-create-valuation-request"
              onClick={onCreateNewRequest}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-xs transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>New Valuation Request</span>
            </button>
          </div>
        )}
      </div>



      {/* 3. SEARCH & FILTERS */}
      <div className="bg-white p-3 rounded-xl border border-slate-200">
        <div className="flex flex-col md:flex-row items-center gap-3">
          {/* Search */}
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              id="valuation-enquiry-search-input"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by application ID, customer, branch, or property..."
              className="w-full pl-9 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-hidden focus:border-blue-500 transition-colors"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Filters */}
          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
            {/* Status Filter */}
            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-700">
              <Filter className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <span className="text-slate-500 font-medium">Status:</span>
              <select
                id="valuation-status-dropdown-filter"
                value={selectedStageTab}
                onChange={(e) => setSelectedStageTab(e.target.value)}
                className="bg-transparent font-semibold text-slate-900 focus:outline-hidden cursor-pointer"
              >
                <option value="active_queue">Active Valuation Queue ({scopeApps.filter(isPendingActiveCase).length})</option>
                <option value="ACCEPTED">Accepted &amp; Valuation Trail ({scopeApps.filter((a) => getAppStage(a) === 'ACCEPTED').length})</option>
                <option value="all">All Applications ({scopeApps.length})</option>
                <option value="VENDOR_ASSIGNMENT_PENDING">
                  Vendor Assignment Pending ({scopeApps.filter((a) => getAppStage(a) === 'VENDOR_ASSIGNMENT_PENDING').length})
                </option>
                <option value="ASSIGNED_TO_VENDOR">
                  Assigned to Vendor ({scopeApps.filter((a) => getAppStage(a) === 'ASSIGNED_TO_VENDOR').length})
                </option>
                <option value="REPORT_SUBMITTED">
                  Report Submitted ({scopeApps.filter((a) => getAppStage(a) === 'REPORT_SUBMITTED').length})
                </option>
                <option value="QUERY_PENDING">
                  Query Actionable ({scopeApps.filter((a) => (a.queries || []).some((q) => ['Query Raised', 'Open', 'Query Reverted', 'Responded'].includes(q.status)) || (a.assignedVendors || []).some((v) => !v.isCancelled && (v.vendorStatus === 'Query Raised' || v.vendorStatus === 'Query Reverted'))).length})
                </option>
                <option value="EXCEPTIONS">
                  Open Exceptions &amp; Queries ({scopeApps.filter((a) => a.hasException || (a.queries || []).some((q) => q.status === 'Query Raised' || q.status === 'Open') || (a.assignedVendors || []).some((v) => v.isReopened || v.revisionStatus === 'Reopened')).length})
                </option>
                <option value="SLA_BREACHED">
                  SLA Breached ({scopeApps.filter((a) => (a.slaStatus === 'SLA_BREACHED' || (a.tatHoursElapsed || 0) >= (a.tatMaxAllowedHours || 48)) && getAppStage(a) !== 'ACCEPTED').length})
                </option>
              </select>
            </div>

            {/* Branch Filter */}
            <select
              id="valuation-branch-filter"
              value={selectedBranch}
              onChange={(e) => setSelectedBranch(e.target.value)}
              className="text-xs border border-slate-200 rounded-lg px-2.5 py-2 bg-slate-50 font-medium text-slate-700 focus:outline-hidden cursor-pointer"
            >
              <option value="ALL">All Branches ({uniqueBranches.length})</option>
              {uniqueBranches.map((branchName) => (
                <option key={branchName} value={branchName}>
                  {branchName}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* 3. DATA TABLE */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs">
        {/* Table Summary & Sort Controls */}
        <div className="px-4 py-2.5 border-b border-slate-100 flex items-center justify-between bg-slate-50/60 text-xs">
          <span className="text-slate-600 font-medium">
            Showing <strong className="text-slate-900">{sortedApps.length}</strong> of {applications.length} applications
          </span>

          <div className="flex items-center gap-2">
            <span className="text-slate-400">Sort by:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="bg-white border border-slate-200 rounded-md px-2 py-1 text-slate-700 font-medium focus:outline-hidden"
            >
              <option value="createdAt">Date Created</option>
              <option value="amount">Loan Amount</option>
              <option value="tat">TAT</option>
            </select>
            <button
              onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
              className="p-1 rounded-md border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 cursor-pointer"
              title="Toggle Sort Order"
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Table Rows */}
        {sortedApps.length === 0 ? (
          <div className="p-12 text-center flex flex-col items-center justify-center">
            <h3 className="text-sm font-semibold text-slate-800">No applications found</h3>
            <p className="text-xs text-slate-400 mt-1">Try resetting the search or status filter.</p>
            <button
              onClick={() => {
                setSearchQuery('');
                setSelectedStageTab('all');
                setSelectedBranch('ALL');
              }}
              className="mt-3 px-3 py-1.5 bg-blue-50 text-blue-600 font-semibold rounded-lg text-xs hover:bg-blue-100 cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto" onScroll={() => hoveredAddress && setHoveredAddress(null)}>
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-semibold uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-4 whitespace-nowrap">Application ID</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Customer</th>
                  <th className="py-2.5 px-4 whitespace-nowrap w-[260px] min-w-[260px] max-w-[260px]">Property Address</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Branch</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Loan Amount</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Status</th>
                  <th className="py-2.5 px-4 whitespace-nowrap text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sortedApps.map((app) => {
                  const loanAmt = app.loan.sanctionedAmount || app.loan.requestedAmount;

                  // Property address only (collateral type removed from grid)
                  const propertyAddress =
                    app.collateral?.propertyAddress?.trim() ||
                    app.collateralId ||
                    '—';

                  // Derived single application-level status
                  const rawColls =
                    app.collateralsList && app.collateralsList.length > 0
                      ? app.collateralsList
                      : app.collaterals && app.collaterals.length > 0
                      ? app.collaterals
                      : [app.collateral];

                  const colls = rawColls.map((c, idx) => {
                    const cId = c.collateralId || (idx === 0 ? (app.collateralId || 'COL-001') : `COL-00${idx + 1}`);
                    const colVendors = (Array.isArray(c.assignedVendors) && c.assignedVendors.length > 0)
                      ? c.assignedVendors.map((v) => {
                          const latest = (app.assignedVendors || []).find(
                            (a) => a.assignmentId === v.assignmentId || (a.parentVendorId === v.parentVendorId && (a.collateralId === cId || (!a.collateralId && idx === 0)))
                          );
                          return { ...v, ...(latest || {}), collateralId: v.collateralId || cId };
                        })
                      : (app.assignedVendors || []).filter(
                          (v) => v.collateralId === cId || (!v.collateralId && idx === 0)
                        );
                    return {
                      ...c,
                      collateralId: cId,
                      assignedVendors: colVendors,
                    };
                  });

                  const isAcc = app.currentStage === 'ACCEPTED' || app.currentStage === 'COMPLETED';
                  const statusMeta = getApplicationStatusMeta(
                    app.currentStage,
                    (app.assignedVendors || []).length > 0,
                    app.assignedVendors,
                    colls,
                    isAcc,
                    app.queries || []
                  );

                  const primaryBranchName = app.loan.branchName || app.branchName || 'Main Branch';
                  const reallocatedBranches = Array.from(
                    new Set(
                      getApplicationCollaterals(app)
                        .map((col, idx) => resolveCollateralServiceBranch(app, col, idx, branches))
                        .filter((res) => !res.isCancelled && res.isReallocated)
                        .map((res) => res.serviceBranchName)
                    )
                  );
                  const branchTooltip =
                    reallocatedBranches.length > 0
                      ? `${primaryBranchName} (Service: ${reallocatedBranches.join(', ')})`
                      : primaryBranchName;

                  return (
                    <tr
                      key={app.id}
                      onClick={() => onSelectApplication(app.id)}
                      className="hover:bg-slate-50/80 transition-colors cursor-pointer group"
                    >
                      {/* Application ID */}
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <span className="font-semibold text-blue-600 group-hover:underline font-mono">
                          {app.id}
                        </span>
                      </td>

                      {/* Customer (Name only, single line) */}
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <div className="font-medium text-slate-900 max-w-[180px] truncate" title={app.customer.name}>
                          {app.customer.name}
                        </div>
                      </td>

                      {/* Property Address (Fixed width, full address on hover when truncated) */}
                      <td className="py-2.5 px-4 w-[260px] min-w-[260px] max-w-[260px]">
                        <div
                          className="w-[228px] truncate text-slate-700 font-medium"
                          title={propertyAddress}
                          onMouseEnter={(e) => {
                            const el = e.currentTarget;
                            if (el.scrollWidth > el.clientWidth) {
                              const rect = el.getBoundingClientRect();
                              const showBelow = rect.top < 110;
                              setHoveredAddress({
                                text: propertyAddress,
                                top: showBelow ? rect.bottom + 6 : rect.top - 6,
                                left: Math.min(rect.left, window.innerWidth - 360),
                                showBelow,
                              });
                            }
                          }}
                          onMouseLeave={() => setHoveredAddress(null)}
                        >
                          {propertyAddress}
                        </div>
                      </td>

                      {/* Branch (Single line) */}
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <div
                          className="text-slate-700 font-medium max-w-[190px] truncate"
                          title={branchTooltip}
                        >
                          {primaryBranchName}
                        </div>
                      </td>

                      {/* Loan Amount */}
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <span className="font-semibold text-slate-900 tabular-nums">
                          {formatCurrency(loanAmt)}
                        </span>
                      </td>

                      {/* Single Application Status */}
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-medium border whitespace-nowrap ${statusMeta.bg} ${statusMeta.color} ${statusMeta.borderColor}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${statusMeta.dotColor}`}></span>
                          <span>{statusMeta.label}</span>
                        </span>
                      </td>

                      {/* Clean Action */}
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
                          {isAdmin && canCreateRequest && onEditApplication && (
                            <button
                              id={`btn-edit-record-${app.id}`}
                              type="button"
                              onClick={() => onEditApplication(app)}
                              className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                              title="Edit Application"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {isAdmin && onDeleteApplication && (
                            <button
                              id={`btn-delete-record-${app.id}`}
                              type="button"
                              onClick={() => setDeleteTargetApp(app)}
                              className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                              title="Delete Application"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}

                          <button
                            id={`btn-open-record-${app.id}`}
                            onClick={() => onSelectApplication(app.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-100 hover:bg-blue-600 hover:text-white text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
                          >
                            <span>Open</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Hover Tooltip for Truncated Property Address */}
      {hoveredAddress && (
        <div
          style={{
            top: hoveredAddress.top,
            left: hoveredAddress.left,
            transform: hoveredAddress.showBelow ? 'none' : 'translateY(-100%)',
          }}
          className="fixed z-50 max-w-sm px-3 py-2 rounded-lg bg-slate-900 text-white text-xs leading-relaxed shadow-xl border border-slate-700 pointer-events-none break-words"
        >
          {hoveredAddress.text}
        </div>
      )}

      {/* Delete Record Confirmation Modal for Admin */}
      <DeleteRecordConfirmModal
        isOpen={!!deleteTargetApp}
        onClose={() => setDeleteTargetApp(null)}
        application={deleteTargetApp}
        onConfirmDelete={(appId) => {
          onDeleteApplication?.(appId);
          setDeleteTargetApp(null);
        }}
      />
    </div>
  );
};
