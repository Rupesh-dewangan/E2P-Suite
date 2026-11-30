import React, { useState, useMemo } from 'react';
import {
  Search,
  Plus,
  ChevronRight,
  Trash2,
  Webhook,
} from 'lucide-react';
import {
  BankBranch,
  FiApplication,
  UserProfile,
} from '../../types';
import {
  deriveFiApplicationStage,
  getFiStageMeta,
  isFiQueryActionable,
  getAllFiAssignments,
  getFiVerificationUnits,
  isFiAssignmentCancelled,
} from '../../utils/fiStatusHelpers';
import {
  hasAllBranchAccess,
  getUserAssignedBranchCodes,
  isFiApplicationAccessible,
} from '../../utils/branchAccess';
import { RbacMatrixState, hasOperationalPermission } from '../../utils/rbac';

interface FiProcessListViewProps {
  fiApplications: FiApplication[];
  branches?: BankBranch[];
  currentUser?: UserProfile | null;
  rbacMatrix?: RbacMatrixState;
  onSelectApplication: (appId: string) => void;
  onCreateNewRequest: () => void;
  onSimulateLosInbound?: () => void;
  onDeleteApplication?: (appId: string) => void;
}

export const FiProcessListView: React.FC<FiProcessListViewProps> = ({
  fiApplications,
  branches = [],
  currentUser,
  rbacMatrix,
  onSelectApplication,
  onCreateNewRequest,
  onSimulateLosInbound,
  onDeleteApplication,
}) => {
  const canCreateFi = hasOperationalPermission(currentUser, 'createFiRequest', rbacMatrix);
  const isAdmin = currentUser?.role === 'BANK_ADMIN' || !currentUser;

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStageTab, setSelectedStageTab] = useState<string>('ALL');
  const [selectedBranch, setSelectedBranch] = useState('ALL');

  const activeBranches = useMemo(
    () => (branches || []).filter((b) => (b.status ?? 'ACTIVE') === 'ACTIVE'),
    [branches]
  );

  const hasAllScope = hasAllBranchAccess(currentUser);
  const userBranches = useMemo(() => getUserAssignedBranchCodes(currentUser), [currentUser]);
  const userPermittedBranches = useMemo(() => {
    if (hasAllScope) return activeBranches;
    const lower = userBranches.map((c) => c.toLowerCase());
    return activeBranches.filter((b) => lower.includes(b.branchCode.toLowerCase()));
  }, [activeBranches, hasAllScope, userBranches]);

  // Filter by branch access (Origin OR Service branch, matching Valuation workflow)
  const accessibleApps = useMemo(() => {
    return (fiApplications || []).filter((app) => isFiApplicationAccessible(app, currentUser));
  }, [fiApplications, currentUser]);

  const enrichedApps = useMemo(() => {
    return accessibleApps.map((app) => {
      const stage = deriveFiApplicationStage(app);
      const queryActionable = isFiQueryActionable(app);
      const units = getFiVerificationUnits(app).filter((u) => !u.isCancelled);
      const allAsg = getAllFiAssignments(app).filter((item) => !isFiAssignmentCancelled(item.assignment));
      const primaryBorrower = app.borrowers?.[0]?.name || 'Borrower';
      const agencies = Array.from(new Set(allAsg.map((x) => x.assignment.agencyName).filter(Boolean)));
      return {
        app,
        stage,
        queryActionable,
        units,
        primaryBorrower,
        agencies,
        allAsg,
      };
    });
  }, [accessibleApps]);

  const counts = useMemo(() => {
    return {
      all: enrichedApps.length,
      pendingAssignment: enrichedApps.filter((e) => e.stage === 'FI_INITIATED').length,
      inProgress: enrichedApps.filter(
        (e) => e.stage === 'AGENCY_ASSIGNED' || e.stage === 'FIELD_VISIT_IN_PROGRESS'
      ).length,
      queryActionable: enrichedApps.filter((e) => e.queryActionable).length,
      pendingReview: enrichedApps.filter(
        (e) => e.stage === 'REPORT_SUBMITTED' || e.stage === 'REOPENED'
      ).length,
      completed: enrichedApps.filter((e) => e.stage === 'COMPLETED').length,
    };
  }, [enrichedApps]);

  const filteredApps = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enrichedApps.filter((item) => {
      const appServiceBranch = item.app.serviceBranchCode || item.app.branchCode;
      const unitMatchesBranch = item.units.some(
        (u) => (u.serviceBranchCode || appServiceBranch) === selectedBranch
      );
      if (
        selectedBranch !== 'ALL' &&
        item.app.branchCode !== selectedBranch &&
        appServiceBranch !== selectedBranch &&
        !unitMatchesBranch
      ) {
        return false;
      }
      if (selectedStageTab === 'PENDING_ASSIGNMENT' && item.stage !== 'FI_INITIATED') return false;
      if (
        selectedStageTab === 'IN_PROGRESS' &&
        item.stage !== 'AGENCY_ASSIGNED' &&
        item.stage !== 'FIELD_VISIT_IN_PROGRESS'
      ) {
        return false;
      }
      if (selectedStageTab === 'QUERY_ACTIONABLE' && !item.queryActionable) return false;
      if (
        selectedStageTab === 'PENDING_REVIEW' &&
        item.stage !== 'REPORT_SUBMITTED' &&
        item.stage !== 'REOPENED'
      ) {
        return false;
      }
      if (selectedStageTab === 'COMPLETED' && item.stage !== 'COMPLETED') return false;

      if (!q) return true;
      const borrowerNames = (item.app.borrowers || []).map((b) => b.name.toLowerCase()).join(' ');
      const reqIds = item.allAsg.map((a) => a.assignment.requestId.toLowerCase()).join(' ');
      return (
        item.app.id.toLowerCase().includes(q) ||
        item.app.loanAppNo.toLowerCase().includes(q) ||
        borrowerNames.includes(q) ||
        reqIds.includes(q) ||
        item.agencies.some((ag) => ag.toLowerCase().includes(q))
      );
    });
  }, [enrichedApps, selectedBranch, selectedStageTab, searchQuery]);

  const kpiCards = [
    { id: 'ALL', label: 'Total FI Cases', value: counts.all },
    { id: 'PENDING_ASSIGNMENT', label: 'Ready for Assign', value: counts.pendingAssignment },
    { id: 'IN_PROGRESS', label: 'Field Visit Active', value: counts.inProgress },
    { id: 'QUERY_ACTIONABLE', label: 'Query Actionable', value: counts.queryActionable },
    { id: 'PENDING_REVIEW', label: 'Pending Review', value: counts.pendingReview },
    { id: 'COMPLETED', label: 'Completed / Closed', value: counts.completed },
  ];

  return (
    <div className="p-6 max-w-[1440px] mx-auto space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-xl font-bold text-slate-900 tracking-tight">
          Field Investigation (FI) Process
        </h1>
        {canCreateFi && (
          <div className="flex items-center gap-2.5 shrink-0">
            {onSimulateLosInbound && (
              <button
                type="button"
                onClick={onSimulateLosInbound}
                className="inline-flex items-center gap-2 px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-semibold rounded-lg cursor-pointer transition-colors whitespace-nowrap shrink-0"
              >
                <Webhook className="w-3.5 h-3.5 text-orange-600" />
                Simulate LOS FI Inbound
              </button>
            )}
            <button
              type="button"
              onClick={onCreateNewRequest}
              className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg cursor-pointer transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              Initiate FI Request
            </button>
          </div>
        )}
      </div>

      {/* Minimal KPI Filter Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {kpiCards.map((card) => {
          const isActive = selectedStageTab === card.id;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => setSelectedStageTab(card.id)}
              className={`bg-white px-4 py-3 rounded-xl border text-left transition-colors cursor-pointer ${
                isActive
                  ? 'border-blue-600 ring-1 ring-blue-600'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="text-[11px] font-medium text-slate-500 whitespace-nowrap truncate">
                {card.label}
              </div>
              <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                {card.value}
              </div>
            </button>
          );
        })}
      </div>

      {/* Unified Clean Table Card */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {/* Integrated Filter & Search Toolbar */}
        <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[260px] max-w-md">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search Application ID, Applicant Name, Request ID or Agency..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
          <div className="flex items-center gap-3">
            <select
              value={selectedBranch}
              onChange={(e) => setSelectedBranch(e.target.value)}
              className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="ALL">All Branches</option>
              {userPermittedBranches.map((br) => (
                <option key={br.branchCode} value={br.branchCode}>
                  {br.branchName}
                </option>
              ))}
            </select>
            <span className="text-xs text-slate-500 tabular-nums whitespace-nowrap">
              {filteredApps.length} {filteredApps.length === 1 ? 'record' : 'records'}
            </span>
          </div>
        </div>

        {/* Single-Row Clean Grid */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/70 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[11px]">
              <tr>
                <th className="px-4 py-3 whitespace-nowrap">Application ID</th>
                <th className="px-4 py-3 whitespace-nowrap">Applicant Name</th>
                <th className="px-4 py-3 whitespace-nowrap">Assigned FI Agency</th>
                <th className="px-4 py-3 whitespace-nowrap">Service Branch</th>
                <th className="px-4 py-3 whitespace-nowrap">Stage</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredApps.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-500">
                    No Field Investigation applications match the current filters.
                  </td>
                </tr>
              ) : (
                filteredApps.map(({ app, stage, units, primaryBorrower, agencies }) => {
                  const meta = getFiStageMeta(stage);
                  const appSvc = app.serviceBranchCode || app.branchCode;
                  const unitBranches = Array.from(
                    new Set(units.map((u) => u.serviceBranchCode || appSvc).filter(Boolean))
                  );
                  const displayBranches =
                    unitBranches.length > 0 ? unitBranches.join(', ') : appSvc;
                  const allUnitsWaivedOff =
                    units.length > 0 && units.every((u) => Boolean(u.isWaivedOff));
                  const agencyDisplay =
                    agencies.length === 0
                      ? allUnitsWaivedOff
                        ? 'Waived Off'
                        : 'Awaiting Allocation'
                      : agencies.length === 1
                      ? agencies[0]
                      : `${agencies[0]} (+${agencies.length - 1})`;

                  return (
                    <tr
                      key={app.id}
                      onClick={() => onSelectApplication(app.id)}
                      className="hover:bg-slate-50/80 transition-colors cursor-pointer group"
                    >
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="font-semibold text-blue-600 group-hover:underline tabular-nums">
                          {app.id}
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="font-medium text-slate-900 truncate block max-w-[240px]">
                          {primaryBorrower}
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          title={agencies.join(', ')}
                          className={`truncate block max-w-[220px] ${
                            agencies.length === 0
                              ? allUnitsWaivedOff
                                ? 'text-slate-500 font-medium'
                                : 'text-amber-700 font-medium'
                              : 'text-slate-700 font-medium'
                          }`}
                        >
                          {agencyDisplay}
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="font-medium text-slate-700">{displayBranches}</span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className={`font-semibold ${meta.color}`}>{meta.label}</span>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div
                          className="inline-flex items-center justify-end gap-2"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {isAdmin && onDeleteApplication && (
                            <button
                              type="button"
                              onClick={() => onDeleteApplication(app.id)}
                              className="p-1 text-slate-400 hover:text-rose-600 rounded hover:bg-rose-50 transition-colors cursor-pointer"
                              title="Delete FI Application"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onSelectApplication(app.id)}
                            className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-700 font-semibold cursor-pointer whitespace-nowrap"
                          >
                            <span>Open</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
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
  );
};
