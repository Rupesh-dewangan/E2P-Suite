import React, { useState, useMemo } from 'react';
import {
  ArrowLeft,
  ClipboardList,
  CheckCircle2,
  Clock,
  MapPin,
  MessageSquare,
  Receipt,
  Search,
  Send,
  FileCheck,
  X,
  ArrowRight,
  ShieldCheck,
  Upload,
  FileText,
  ChevronDown,
} from 'lucide-react';
import {
  BillingInvoice,
  FiApplication,
  FiAssignment,
  FiBorrower,
  FiBorrowerAddress,
  FiQueryThread,
  FiReportAssessment,
  FiUploadedReportFile,
  FiVerificationOutcome,
  FiVerificationUnit,
  UserProfile,
} from '../../types';
import {
  FI_ADDRESS_TYPE_LABELS,
  FI_BORROWER_ROLE_LABELS,
  getFiAssignmentStatusMeta,
  getFiVerificationUnits,
  isFiAssignmentCancelled,
  isFiAssignmentClosed,
  isFiAssignmentLinkedZeroCharge,
} from '../../utils/fiStatusHelpers';

export interface FiBatchSubmitEntry {
  borrowerId: string;
  addressId: string;
  assignmentId: string;
  assessment: FiReportAssessment;
}

interface FiAgencyPortalViewProps {
  mode: 'dashboard' | 'queue';
  fiApplications: FiApplication[];
  invoices: BillingInvoice[];
  currentUser: UserProfile | null;
  selectedAppId?: string | null;
  onSelectAppId?: (appId: string | null) => void;
  onAcknowledgeMandate: (appId: string, borrowerId: string, addressId: string, assignmentId: string) => void;
  onAcknowledgeApplication?: (appId: string) => void;
  onScheduleVisit?: (
    appId: string,
    borrowerId: string,
    addressId: string,
    assignmentId: string,
    visitTime: string,
    investigatorName: string
  ) => void;
  onOpenSubmitReport: (
    app: FiApplication,
    borrower: FiBorrower,
    address: FiBorrowerAddress,
    assignment: FiAssignment,
    unit?: FiVerificationUnit
  ) => void;
  onBatchSubmitReports?: (appId: string, entries: FiBatchSubmitEntry[]) => void;
  onReplyQuery: (appId: string, queryId: string, replyMessage: string) => void;
  onNavigateToQueue: () => void;
  onNavigateToBilling: (submenu: 'UNBILLED' | 'INVOICES') => void;
}

interface FlattenedMandate {
  app: FiApplication;
  unit: FiVerificationUnit;
  borrower: FiBorrower;
  address: FiBorrowerAddress;
  assignment: FiAssignment;
  openQueries: FiQueryThread[];
}

interface ApplicationWorklistRow {
  app: FiApplication;
  mandates: FlattenedMandate[];
  primaryApplicant: string;
  hasPendingAck: boolean;
  allClosed: boolean;
  isReportSubmitted: boolean;
  hasReopened: boolean;
  openQueriesCount: number;
  submittedCount: number;
  totalVerifications: number;
  initiationRaw?: string;
  submissionRaw?: string;
  statusLabel: string;
  statusBadgeClass: string;
}

function formatFiDateTime(raw?: string): string {
  if (!raw || !raw.trim()) return '—';
  const trimmed = raw.trim();

  const ymdTimeMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})\s+(.+)$/);
  if (ymdTimeMatch) {
    const [, y, m, d, timeStr] = ymdTimeMatch;
    const dt = new Date(Number(y), Number(m) - 1, Number(d));
    const dateLabel = dt.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    return `${dateLabel}, ${timeStr.toUpperCase()}`;
  }

  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    const dateLabel = parsed.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    const hasTime = /:\d{2}/.test(trimmed);
    if (!hasTime) return dateLabel;
    const timeLabel = parsed.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
    return `${dateLabel}, ${timeLabel.toUpperCase()}`;
  }

  return trimmed;
}

function parseSortableTime(raw?: string): number {
  if (!raw || !raw.trim()) return 0;
  const trimmed = raw.trim();
  const ymdTimeMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})\s+(.+)$/);
  if (ymdTimeMatch) {
    const [, y, m, d, timeStr] = ymdTimeMatch;
    const t = new Date(`${y}-${m}-${d} ${timeStr}`).getTime();
    if (!Number.isNaN(t)) return t;
  }
  const t = new Date(trimmed).getTime();
  return Number.isNaN(t) ? 0 : t;
}

function buildApplicationSummary(app: FiApplication, mandates: FlattenedMandate[]): ApplicationWorklistRow {
  const primaryApplicant =
    app.borrowers?.find((b) => b.role === 'PRIMARY_APPLICANT')?.name ||
    app.borrowers?.[0]?.name ||
    'Applicant';

  const hasPendingAck = mandates.some((m) => m.assignment.status === 'Assigned');
  const allClosed = mandates.length > 0 && mandates.every((m) => isFiAssignmentClosed(m.assignment));
  const hasReopened = mandates.some((m) => m.assignment.status === 'Reopened');
  const openQueriesCount = mandates.reduce((sum, m) => sum + m.openQueries.length, 0);

  const submittedList = mandates.filter(
    (m) =>
      m.assignment.status !== 'Reopened' &&
      (m.assignment.status === 'Report Submitted' ||
        m.assignment.status === 'Report Resubmitted' ||
        isFiAssignmentClosed(m.assignment) ||
        Boolean(m.assignment.reportSubmittedAt || m.assignment.assessment?.submittedAt))
  );
  const submittedCount = submittedList.length;
  const totalVerifications = mandates.reduce(
    (sum, m) =>
      sum + Math.max(1, m.assignment.verificationCount || m.unit.verificationCount || m.unit.linkedBorrowers.length || 1),
    0
  );

  const initCandidates = mandates
    .map(
      (m) =>
        m.assignment.assignedAt ||
        m.assignment.journeyMilestones?.find((jm) => jm.stage === 'INITIATED')?.timestamp ||
        app.createdAt
    )
    .filter((v): v is string => Boolean(v && v.trim()));
  initCandidates.sort((a, b) => parseSortableTime(a) - parseSortableTime(b));
  const initiationRaw = initCandidates[0] || app.createdAt;

  const subCandidates = mandates
    .map(
      (m) =>
        m.assignment.reportSubmittedAt ||
        m.assignment.assessment?.submittedAt ||
        m.assignment.journeyMilestones?.find((jm) => jm.stage === 'REPORT_SUBMITTED')?.timestamp
    )
    .filter((v): v is string => Boolean(v && v.trim()));
  subCandidates.sort((a, b) => parseSortableTime(b) - parseSortableTime(a));
  const submissionRaw = subCandidates[0];

  let statusLabel = 'Acknowledged';
  let statusBadgeClass = 'bg-blue-50 text-blue-700 border-blue-200';
  if (hasPendingAck) {
    statusLabel = 'Assigned (Awaiting Ack)';
    statusBadgeClass = 'bg-amber-50 text-amber-800 border-amber-200';
  } else if (openQueriesCount > 0) {
    statusLabel = 'Query Raised';
    statusBadgeClass = 'bg-purple-50 text-purple-700 border-purple-200';
  } else if (hasReopened) {
    statusLabel = 'Reopened';
    statusBadgeClass = 'bg-amber-50 text-amber-800 border-amber-200';
  } else if (allClosed) {
    statusLabel = 'Accepted & Closed';
    statusBadgeClass = 'bg-emerald-50 text-emerald-700 border-emerald-200';
  } else if (submittedCount === mandates.length && mandates.length > 0) {
    statusLabel = 'Report Submitted';
    statusBadgeClass = 'bg-emerald-50 text-emerald-700 border-emerald-200';
  } else if (submittedCount > 0) {
    statusLabel = `In Progress (${submittedCount}/${mandates.length} Submitted)`;
    statusBadgeClass = 'bg-indigo-50 text-indigo-700 border-indigo-200';
  }

  const isReportSubmitted =
    !hasPendingAck &&
    openQueriesCount === 0 &&
    !hasReopened &&
    !allClosed &&
    submittedCount === mandates.length &&
    mandates.length > 0;

  return {
    app,
    mandates,
    primaryApplicant,
    hasPendingAck,
    allClosed,
    isReportSubmitted,
    hasReopened,
    openQueriesCount,
    submittedCount,
    totalVerifications,
    initiationRaw,
    submissionRaw,
    statusLabel,
    statusBadgeClass,
  };
}

export const FiAgencyPortalView: React.FC<FiAgencyPortalViewProps> = ({
  mode,
  fiApplications,
  invoices,
  currentUser,
  selectedAppId: controlledAppId,
  onSelectAppId,
  onAcknowledgeMandate,
  onAcknowledgeApplication,
  onBatchSubmitReports,
  onReplyQuery,
  onNavigateToQueue,
  onNavigateToBilling,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [internalSelectedAppId, setInternalSelectedAppId] = useState<string | null>(null);

  interface RowDraft {
    linking: 'NO' | 'YES';
    linkedToRequestId: string;
    distanceKm: string;
    uploadedReport?: FiUploadedReportFile;
    status: FiVerificationOutcome;
    remark: string;
  }

  const [draftsByAssignment, setDraftsByAssignment] = useState<Record<string, RowDraft>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);

  const activeSelectedAppId =
    controlledAppId !== undefined ? controlledAppId : internalSelectedAppId;
  const setSelectedAppId = (nextId: string | null) => {
    setSubmitError(null);
    setSubmitSuccess(null);
    if (onSelectAppId) {
      onSelectAppId(nextId);
    } else {
      setInternalSelectedAppId(nextId);
    }
  };

  const [replyTarget, setReplyTarget] = useState<{
    app: FiApplication;
    query: FiQueryThread;
  } | null>(null);
  const [replyText, setReplyText] = useState('');

  const vendorId = currentUser?.parentVendorId || '';

  const myMandates = useMemo<FlattenedMandate[]>(() => {
    const list: FlattenedMandate[] = [];
    (fiApplications || []).forEach((app) => {
      const units = getFiVerificationUnits(app);
      units.forEach((unit) => {
        if (unit.isCancelled) return;
        const primaryRef = unit.linkedBorrowers[0];
        const borrower =
          (app.borrowers || []).find((b) => b.borrowerId === primaryRef?.borrowerId) ||
          app.borrowers?.[0];
        if (!borrower) return;
        const address =
          borrower.addresses.find((a) => a.addressId === primaryRef?.addressId) ||
          ({
            addressId: primaryRef?.addressId || unit.unitId,
            verificationUnitId: unit.unitId,
            addressType: unit.addressType,
            serviceTierCode: unit.serviceTierCode,
            serviceTierName: unit.serviceTierName,
            addressLine: unit.addressLine,
            landmark: unit.landmark,
            city: unit.city,
            state: unit.state,
            pinCode: unit.pinCode,
            serviceBranchCode: unit.serviceBranchCode,
            serviceBranchName: unit.serviceBranchName,
            assignments: unit.assignments,
          } as FiBorrowerAddress);

        (unit.assignments || []).forEach((assignment) => {
          if (isFiAssignmentCancelled(assignment)) return;
          if (vendorId && assignment.parentVendorId !== vendorId) return;
          const openQueries = (app.queries || []).filter(
            (q) => q.requestId === assignment.requestId && q.status === 'OPEN'
          );
          list.push({ app, unit, borrower, address, assignment, openQueries });
        });
      });
    });
    return list;
  }, [fiApplications, vendorId]);

  const allApplicationRows = useMemo<ApplicationWorklistRow[]>(() => {
    const map = new Map<string, { app: FiApplication; mandates: FlattenedMandate[] }>();
    myMandates.forEach((item) => {
      const existing = map.get(item.app.id);
      if (existing) {
        existing.mandates.push(item);
      } else {
        map.set(item.app.id, { app: item.app, mandates: [item] });
      }
    });
    return Array.from(map.values())
      .map((g) => buildApplicationSummary(g.app, g.mandates))
      .sort((a, b) => a.app.id.localeCompare(b.app.id));
  }, [myMandates]);

  const queueCounts = useMemo(() => {
    let pendingAck = 0;
    let active = 0;
    let query = 0;
    let closed = 0;
    allApplicationRows.forEach((row) => {
      if (row.hasPendingAck) pendingAck += 1;
      if (!row.hasPendingAck && !row.allClosed && !row.isReportSubmitted) active += 1;
      if (row.openQueriesCount > 0) query += 1;
      if (row.allClosed || row.isReportSubmitted) closed += 1;
    });
    return {
      all: allApplicationRows.length,
      pendingAck,
      active,
      query,
      closed,
    };
  }, [allApplicationRows]);

  const filteredApplicationRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allApplicationRows.filter((row) => {
      if (statusFilter === 'PENDING_ACK' && !row.hasPendingAck) return false;
      if (
        statusFilter === 'ACTIVE' &&
        (row.hasPendingAck || row.allClosed || row.isReportSubmitted)
      ) {
        return false;
      }
      if (
        statusFilter === 'CLOSED' &&
        !row.allClosed &&
        !row.isReportSubmitted
      ) {
        return false;
      }
      if (statusFilter === 'QUERY' && row.openQueriesCount === 0) return false;

      if (!q) return true;
      const matchesApp =
        row.app.id.toLowerCase().includes(q) ||
        (row.app.loanAppNo || '').toLowerCase().includes(q) ||
        row.primaryApplicant.toLowerCase().includes(q) ||
        row.app.branchCode.toLowerCase().includes(q) ||
        (row.app.branchName || '').toLowerCase().includes(q);
      const matchesReq = row.mandates.some(
        (m) =>
          m.assignment.requestId.toLowerCase().includes(q) ||
          m.unit.linkedBorrowers.some((lb) => lb.borrowerName.toLowerCase().includes(q))
      );
      return matchesApp || matchesReq;
    });
  }, [allApplicationRows, statusFilter, searchQuery]);

  const kpis = useMemo(() => {
    const total = myMandates.length;
    const pendingAck = myMandates.filter((m) => m.assignment.status === 'Assigned').length;
    const fieldActive = myMandates.filter(
      (m) =>
        m.assignment.status === 'Acknowledged' ||
        m.assignment.status === 'Visit Scheduled' ||
        m.assignment.status === 'Reopened'
    ).length;
    const submittedOrClosed = myMandates.filter(
      (m) =>
        m.assignment.status === 'Report Submitted' ||
        m.assignment.status === 'Report Resubmitted' ||
        isFiAssignmentClosed(m.assignment)
    ).length;
    const openQueryCount = myMandates.reduce((acc, m) => acc + m.openQueries.length, 0);

    const myInvoices = (invoices || []).filter(
      (inv) => !vendorId || inv.parentVendorId === vendorId
    );
    return { total, pendingAck, fieldActive, submittedOrClosed, openQueryCount, invoiceCount: myInvoices.length };
  }, [myMandates, invoices, vendorId]);

  const handleAckApp = (row: ApplicationWorklistRow) => {
    if (onAcknowledgeApplication) {
      onAcknowledgeApplication(row.app.id);
      return;
    }
    const firstPending = row.mandates.find((m) => m.assignment.status === 'Assigned');
    if (firstPending) {
      onAcknowledgeMandate(
        firstPending.app.id,
        firstPending.borrower.borrowerId,
        firstPending.address.addressId,
        firstPending.assignment.assignmentId
      );
    }
  };

  if (mode === 'dashboard') {
    return (
      <div className="p-6 max-w-7xl mx-auto space-y-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-purple-700">
              Empanelled FI Agency Operations Desk
            </div>
            <h1 className="text-xl font-bold text-slate-900 mt-1">
              {currentUser?.agencyName || 'Field Investigation Partner'}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Acknowledge FI applications, open Request IDs for field verification reports, and raise INV/FI invoices
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onNavigateToQueue}
              className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl cursor-pointer whitespace-nowrap shrink-0"
            >
              <ClipboardList className="w-4 h-4" />
              Open FI Mandates Queue
            </button>
            <button
              type="button"
              onClick={() => onNavigateToBilling('UNBILLED')}
              className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl cursor-pointer whitespace-nowrap shrink-0"
            >
              <Receipt className="w-4 h-4" />
              Raise FI Invoice
            </button>
          </div>
        </div>

        {/* KPI Grid */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {[
            { label: 'Total FI Mandates', value: kpis.total, icon: ShieldCheck, tone: 'text-blue-600 bg-blue-50', onClick: onNavigateToQueue },
            { label: 'Awaiting Ack (4h SLA)', value: kpis.pendingAck, icon: Clock, tone: 'text-amber-600 bg-amber-50', onClick: onNavigateToQueue },
            { label: 'Acknowledged & Reopened', value: kpis.fieldActive, icon: MapPin, tone: 'text-sky-600 bg-sky-50', onClick: onNavigateToQueue },
            { label: 'Open Bank Queries', value: kpis.openQueryCount, icon: MessageSquare, tone: 'text-purple-600 bg-purple-50', onClick: onNavigateToQueue },
            { label: 'Submitted / Closed', value: kpis.submittedOrClosed, icon: CheckCircle2, tone: 'text-emerald-600 bg-emerald-50', onClick: () => onNavigateToBilling('UNBILLED') },
          ].map((tile) => {
            const Icon = tile.icon;
            return (
              <button
                key={tile.label}
                type="button"
                onClick={tile.onClick}
                className="bg-white border border-slate-200 hover:border-slate-300 rounded-xl p-4 text-left transition-all cursor-pointer"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium text-slate-500">{tile.label}</span>
                  <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${tile.tone}`}>
                    <Icon className="w-3.5 h-3.5" />
                  </div>
                </div>
                <div className="text-2xl font-bold text-slate-900 mt-2 tabular-nums">
                  {tile.value}
                </div>
              </button>
            );
          })}
        </div>

        {/* Recent Applications Requiring Action */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">FI Applications Requiring Action</h2>
            <button
              type="button"
              onClick={onNavigateToQueue}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
            >
              View All <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {allApplicationRows.slice(0, 5).map((row) => (
              <div key={row.app.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-xs">
                    {row.isReportSubmitted ? (
                      <span className="font-mono font-bold text-slate-700 tabular-nums">
                        {row.app.id}
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setSelectedAppId(row.app.id)}
                        className="font-mono font-bold text-blue-700 hover:underline tabular-nums cursor-pointer"
                      >
                        {row.app.id}
                      </button>
                    )}
                    <span className="text-slate-300" aria-hidden="true">·</span>
                    <span className="font-semibold text-slate-800">{row.primaryApplicant}</span>
                    <span className="text-slate-300" aria-hidden="true">·</span>
                    <span className={`inline-flex px-2 py-0.5 text-[11px] font-semibold rounded-md border ${row.statusBadgeClass}`}>
                      {row.statusLabel}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 tabular-nums mt-1">
                    {row.mandates.length} Request{row.mandates.length === 1 ? '' : 's'} · Initiated:{' '}
                    {formatFiDateTime(row.initiationRaw)}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {row.hasPendingAck ? (
                    <button
                      type="button"
                      onClick={() => handleAckApp(row)}
                      className="px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Acknowledge
                    </button>
                  ) : row.isReportSubmitted ? (
                    <span className="text-xs text-slate-400">—</span>
                  ) : !row.allClosed ? (
                    <button
                      type="button"
                      onClick={() => setSelectedAppId(row.app.id)}
                      className="px-3 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Submit Report
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setSelectedAppId(row.app.id)}
                      className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
                    >
                      View Details
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Detail View inside Application ID: Shows Request IDs with Address for Report Submission
  const selectedAppRow = activeSelectedAppId
    ? allApplicationRows.find((r) => r.app.id === activeSelectedAppId) || null
    : null;

  if (selectedAppRow) {
    const {
      app,
      mandates,
      primaryApplicant,
      hasPendingAck,
      allClosed,
      openQueriesCount,
      submittedCount,
      totalVerifications,
      initiationRaw,
      statusLabel,
    } = selectedAppRow;

    // Sort records cleanly by Address Type, then Request ID
    const sortedMandates = [...mandates].sort((a, b) => {
      const addrTypeA = FI_ADDRESS_TYPE_LABELS[a.unit.addressType] || a.unit.addressType;
      const addrTypeB = FI_ADDRESS_TYPE_LABELS[b.unit.addressType] || b.unit.addressType;
      const cmp = addrTypeA.localeCompare(addrTypeB);
      if (cmp !== 0) return cmp;
      return a.assignment.requestId.localeCompare(b.assignment.requestId);
    });

    const getDefaultDraft = (m: FlattenedMandate): RowDraft => {
      const isLinked = isFiAssignmentLinkedZeroCharge(m.assignment);
      const existingDist =
        m.assignment.actualDistanceKm ?? m.assignment.assessment?.actualDistanceKm;
      return {
        linking: isLinked ? 'YES' : 'NO',
        linkedToRequestId:
          m.assignment.linkedToRequestId || m.assignment.assessment?.linkedToRequestId || '',
        distanceKm:
          !isLinked && existingDist !== undefined && existingDist !== null
            ? String(existingDist)
            : '',
        uploadedReport: m.assignment.assessment?.uploadedReport,
        status: m.assignment.assessment?.outcome || 'POSITIVE',
        remark: m.assignment.assessment?.investigatorRemarks || '',
      };
    };

    const getRowDraft = (m: FlattenedMandate): RowDraft => {
      return draftsByAssignment[m.assignment.assignmentId] || getDefaultDraft(m);
    };

    const getBorrowerNameDisplay = (m: FlattenedMandate): string => {
      const names = Array.from(
        new Set(m.unit.linkedBorrowers.map((lb) => lb.borrowerName).filter(Boolean))
      );
      return names.length > 0 ? names.join(', ') : m.borrower.name;
    };

    const getBorrowerTypeDisplay = (m: FlattenedMandate): string => {
      const roles = Array.from(
        new Set(
          m.unit.linkedBorrowers
            .map((lb) => FI_BORROWER_ROLE_LABELS[lb.borrowerRole] || lb.borrowerRole)
            .filter(Boolean)
        )
      );
      return roles.length > 0
        ? roles.join(', ')
        : FI_BORROWER_ROLE_LABELS[m.borrower.role] || m.borrower.role;
    };

    const handleLinkingChange = (m: FlattenedMandate, nextLinking: 'NO' | 'YES') => {
      setSubmitError(null);
      setSubmitSuccess(null);
      const asgId = m.assignment.assignmentId;
      const reqId = m.assignment.requestId;

      setDraftsByAssignment((prev) => {
        const next: Record<string, RowDraft> = { ...prev };
        const current = next[asgId] || getDefaultDraft(m);

        let defaultTargetId = current.linkedToRequestId;
        if (nextLinking === 'YES') {
          const validTargets = sortedMandates.filter((other) => {
            if (other.assignment.requestId === reqId) return false;
            const otherDraft = next[other.assignment.assignmentId] || getDefaultDraft(other);
            return otherDraft.linking === 'NO';
          });
          if (!validTargets.some((t) => t.assignment.requestId === defaultTargetId)) {
            const sameAddrTarget = validTargets.find(
              (t) => t.unit.addressType === m.unit.addressType
            );
            defaultTargetId = (sameAddrTarget || validTargets[0])?.assignment.requestId || '';
          }
          // Clear any sibling rows that had previously linked to this Request ID
          sortedMandates.forEach((other) => {
            if (other.assignment.assignmentId === asgId) return;
            const otherDraft = next[other.assignment.assignmentId] || getDefaultDraft(other);
            if (otherDraft.linking === 'YES' && otherDraft.linkedToRequestId === reqId) {
              next[other.assignment.assignmentId] = {
                ...otherDraft,
                linkedToRequestId: '',
              };
            }
          });
        } else {
          defaultTargetId = '';
        }

        next[asgId] = {
          ...current,
          linking: nextLinking,
          linkedToRequestId: defaultTargetId,
        };
        return next;
      });
    };

    const handleTargetRequestChange = (m: FlattenedMandate, targetReqId: string) => {
      setSubmitError(null);
      setSubmitSuccess(null);
      const asgId = m.assignment.assignmentId;
      setDraftsByAssignment((prev) => ({
        ...prev,
        [asgId]: {
          ...(prev[asgId] || getDefaultDraft(m)),
          linkedToRequestId: targetReqId,
        },
      }));
    };

    const handleStatusChange = (m: FlattenedMandate, nextStatus: FiVerificationOutcome) => {
      setSubmitError(null);
      setSubmitSuccess(null);
      const asgId = m.assignment.assignmentId;
      setDraftsByAssignment((prev) => ({
        ...prev,
        [asgId]: {
          ...(prev[asgId] || getDefaultDraft(m)),
          status: nextStatus,
        },
      }));
    };

    const handleDistanceChange = (m: FlattenedMandate, nextDistance: string) => {
      setSubmitError(null);
      setSubmitSuccess(null);
      const asgId = m.assignment.assignmentId;
      setDraftsByAssignment((prev) => ({
        ...prev,
        [asgId]: {
          ...(prev[asgId] || getDefaultDraft(m)),
          distanceKm: nextDistance,
        },
      }));
    };

    const handleRemarkChange = (m: FlattenedMandate, nextRemark: string) => {
      setSubmitError(null);
      setSubmitSuccess(null);
      const asgId = m.assignment.assignmentId;
      setDraftsByAssignment((prev) => ({
        ...prev,
        [asgId]: {
          ...(prev[asgId] || getDefaultDraft(m)),
          remark: nextRemark,
        },
      }));
    };

    const handleReportFileUpload = (m: FlattenedMandate, file: File | null) => {
      if (!file) return;
      setSubmitError(null);
      setSubmitSuccess(null);
      const asgId = m.assignment.assignmentId;
      const sizeKb = Math.max(1, Math.round(file.size / 1024));
      const fileSizeLabel =
        sizeKb >= 1024 ? `${(sizeKb / 1024).toFixed(1)} MB` : `${sizeKb} KB`;
      const uploadedAt = new Date().toLocaleString();

      const applyFile = (fileUrl?: string) => {
        setDraftsByAssignment((prev) => ({
          ...prev,
          [asgId]: {
            ...(prev[asgId] || getDefaultDraft(m)),
            uploadedReport: {
              fileName: file.name,
              fileSize: fileSizeLabel,
              fileType: file.type,
              fileUrl,
              uploadedAt,
            },
          },
        }));
      };

      // Keep Firestore document sizes safe (<350KB raw => ~466KB base64 stored once; metadata always stored)
      if (file.size <= 350 * 1024) {
        const reader = new FileReader();
        reader.onload = () => {
          applyFile(typeof reader.result === 'string' ? reader.result : undefined);
        };
        reader.onerror = () => {
          applyFile(undefined);
        };
        reader.readAsDataURL(file);
      } else {
        applyFile(undefined);
      }
    };

    const handleRemoveReportFile = (m: FlattenedMandate) => {
      setSubmitError(null);
      setSubmitSuccess(null);
      const asgId = m.assignment.assignmentId;
      setDraftsByAssignment((prev) => ({
        ...prev,
        [asgId]: {
          ...(prev[asgId] || getDefaultDraft(m)),
          uploadedReport: undefined,
        },
      }));
    };

    const isAssignmentReportLocked = (asg: FiAssignment): boolean =>
      isFiAssignmentClosed(asg) ||
      asg.status === 'Report Submitted' ||
      asg.status === 'Report Resubmitted';

    const editableMandates = sortedMandates.filter((m) => !isAssignmentReportLocked(m.assignment));
    const billableCount = sortedMandates.filter((m) => getRowDraft(m).linking === 'NO').length;
    const linkedCount = sortedMandates.filter((m) => getRowDraft(m).linking === 'YES').length;

    const handleBatchSubmit = () => {
      setSubmitError(null);
      setSubmitSuccess(null);

      if (hasPendingAck) {
        setSubmitError('Acknowledge this application first before submitting reports.');
        return;
      }
      if (editableMandates.length === 0) {
        setSubmitError(
          allClosed
            ? 'All Request IDs in this application are already accepted and closed.'
            : 'All reports for this application have already been submitted.'
        );
        return;
      }
      if (billableCount === 0) {
        setSubmitError(
          'At least one Request ID must have Linking Address set to "No" so linked requests can reference a verified Request ID.'
        );
        return;
      }

      for (const m of editableMandates) {
        const draft = getRowDraft(m);
        if (draft.linking === 'NO') {
          const distStr = draft.distanceKm.trim();
          const distNum = distStr === '' ? NaN : Number(distStr);
          if (distStr === '' || Number.isNaN(distNum) || distNum < 0) {
            setSubmitError(
              `Please enter a valid actual distance (in KM) for ${m.assignment.requestId} (${getBorrowerNameDisplay(m)}) before submitting.`
            );
            return;
          }
          const hasReportFile = Boolean(draft.uploadedReport);
          const hasLegacyPhotos = Boolean(m.assignment.assessment?.geoPhotos?.length);
          if (!hasReportFile && !hasLegacyPhotos) {
            setSubmitError(
              `Please upload a report for ${m.assignment.requestId} (${getBorrowerNameDisplay(m)}) before submitting.`
            );
            return;
          }
        } else {
          const targetMandate = sortedMandates.find(
            (other) =>
              other.assignment.requestId === draft.linkedToRequestId &&
              other.assignment.requestId !== m.assignment.requestId
          );
          if (!targetMandate || getRowDraft(targetMandate).linking !== 'NO') {
            setSubmitError(
              `Please select a valid non-linked target Request ID to link ${m.assignment.requestId}.`
            );
            return;
          }
        }
      }

      const nowDate = new Date();
      const nowStr = `${nowDate.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })}, ${nowDate
        .toLocaleTimeString('en-IN', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: true,
        })
        .toUpperCase()}`;
      const actor = currentUser?.name || 'Field Investigator';

      const entries: FiBatchSubmitEntry[] = editableMandates.map((m) => {
        const draft = getRowDraft(m);
        const existing = m.assignment.assessment;
        const borrowerName = getBorrowerNameDisplay(m);
        const borrowerRole = getBorrowerTypeDisplay(m);
        const customRemark = draft.remark.trim();

        if (draft.linking === 'YES') {
          const targetMandate = sortedMandates.find(
            (other) => other.assignment.requestId === draft.linkedToRequestId
          );
          const targetBorrowerName = targetMandate
            ? getBorrowerNameDisplay(targetMandate)
            : 'Primary Verified Unit';
          const targetOutcome: FiVerificationOutcome = targetMandate
            ? getRowDraft(targetMandate).status
            : 'POSITIVE';

          return {
            borrowerId: m.borrower.borrowerId,
            addressId: m.address.addressId,
            assignmentId: m.assignment.assignmentId,
            assessment: {
              submissionType: 'LINKED',
              linkedToRequestId: draft.linkedToRequestId,
              linkedToUnitId: targetMandate?.unit.unitId,
              linkedToBorrowerName: targetBorrowerName,
              isLinkedZeroCharge: true,
              outcome: targetOutcome,
              verificationMode: 'PHYSICAL_VISIT',
              addressConfirmed: true,
              personMet: targetBorrowerName,
              relationshipToBorrower: borrowerRole,
              contactVerified: true,
              occupancyStatus: existing?.occupancyStatus || 'SELF_OCCUPIED',
              yearsAtAddress: existing?.yearsAtAddress || 1,
              premiseObservation: `Linked to ${draft.linkedToRequestId} (${targetBorrowerName}). Zero-charge linked submission.`,
              nameplateVisible: true,
              actualDistanceKm: existing?.actualDistanceKm ?? 0,
              geoPhotos: existing?.geoPhotos || [],
              neighborChecks: existing?.neighborChecks || [],
              investigatorRemarks:
                customRemark ||
                `Linked to ${draft.linkedToRequestId} (${targetBorrowerName}) at ₹0 billing charge.`,
              submittedAt: nowStr,
              submittedBy: actor,
              isRevision: m.assignment.status === 'Reopened',
            },
          };
        }

        const outcomeLabel =
          draft.status === 'POSITIVE'
            ? 'Positive'
            : draft.status === 'NEGATIVE'
            ? 'Negative'
            : 'Refer to Credit';

        return {
          borrowerId: m.borrower.borrowerId,
          addressId: m.address.addressId,
          assignmentId: m.assignment.assignmentId,
          assessment: {
            submissionType: 'VERIFICATION',
            isLinkedZeroCharge: false,
            outcome: draft.status,
            verificationMode: existing?.verificationMode || 'PHYSICAL_VISIT',
            addressConfirmed: draft.status !== 'NEGATIVE',
            personMet: existing?.personMet || borrowerName,
            relationshipToBorrower: existing?.relationshipToBorrower || borrowerRole,
            contactVerified: existing?.contactVerified ?? true,
            verifiedPhone: existing?.verifiedPhone || m.borrower.phone,
            occupancyStatus: existing?.occupancyStatus || 'SELF_OCCUPIED',
            yearsAtAddress: existing?.yearsAtAddress ?? 2,
            premiseObservation:
              existing?.premiseObservation ||
              `Field investigation report uploaded (${draft.uploadedReport?.fileName || 'Document'}) for ${FI_ADDRESS_TYPE_LABELS[m.unit.addressType]}. Status: ${outcomeLabel}.`,
            businessActivitySeen: existing?.businessActivitySeen,
            nameplateVisible: existing?.nameplateVisible ?? true,
            actualDistanceKm: Number(draft.distanceKm.trim()) || 0,
            coordinates: existing?.coordinates,
            geoPhotos: existing?.geoPhotos || [],
            neighborChecks: existing?.neighborChecks || [],
            borrowerVerifications: existing?.borrowerVerifications,
            uploadedReport: draft.uploadedReport,
            investigatorRemarks:
              customRemark ||
              `Submitted ${outcomeLabel} verification report (${draft.uploadedReport?.fileName || 'Attached'}).`,
            submittedAt: nowStr,
            submittedBy: actor,
            isRevision: m.assignment.status === 'Reopened',
          },
        };
      });

      if (onBatchSubmitReports) {
        onBatchSubmitReports(app.id, entries);
        setDraftsByAssignment((prev) => {
          const next = { ...prev };
          editableMandates.forEach((m) => {
            delete next[m.assignment.assignmentId];
          });
          return next;
        });
        setSelectedAppId(null);
        if (mode === 'dashboard') {
          onNavigateToQueue();
        }
      }
    };

    const hasAnyReopened = editableMandates.some((m) => m.assignment.status === 'Reopened');

    return (
      <div className="p-5 w-full max-w-[1440px] mx-auto space-y-4">
        {/* Clean Minimal Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSelectedAppId(null)}
              className="p-2 text-slate-600 hover:text-slate-900 bg-white hover:bg-slate-50 rounded-lg border border-slate-200 cursor-pointer transition-colors"
              title="Back to FI Worklist"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span className="font-mono font-bold text-blue-700 tabular-nums">{app.id}</span>
                {app.loanAppNo && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">LOS {app.loanAppNo}</span>
                  </>
                )}
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-slate-700">{statusLabel}</span>
              </div>
              <h1 className="text-lg font-bold text-slate-900 tracking-tight mt-0.5">
                {primaryApplicant}
              </h1>
              <p className="text-xs text-slate-500">
                {app.loanProduct} · {app.branchName} ({app.branchCode})
              </p>
            </div>
          </div>

          {hasPendingAck && (
            <button
              type="button"
              onClick={() => handleAckApp(selectedAppRow)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer whitespace-nowrap shrink-0 transition-colors"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              Acknowledge Application
            </button>
          )}
        </div>

        {/* Minimal 4-Column Flat Summary Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
          <div className="px-4 py-3">
            <div className="text-[11px] font-medium text-slate-500">FI Requests</div>
            <div className="text-sm font-bold text-slate-900 tabular-nums mt-0.5">
              {submittedCount} / {mandates.length} Submitted
            </div>
          </div>
          <div className="px-4 py-3">
            <div className="text-[11px] font-medium text-slate-500">Borrowers Covered</div>
            <div className="text-sm font-bold text-slate-900 tabular-nums mt-0.5">
              {totalVerifications} Verification{totalVerifications === 1 ? '' : 's'}
            </div>
          </div>
          <div className="px-4 py-3">
            <div className="text-[11px] font-medium text-slate-500">Initiation Date &amp; Time</div>
            <div className="text-sm font-bold text-slate-900 font-mono tabular-nums mt-0.5">
              {formatFiDateTime(initiationRaw)}
            </div>
          </div>
          <div className="px-4 py-3">
            <div className="text-[11px] font-medium text-slate-500">Open Queries</div>
            <div className="text-sm font-bold text-slate-900 tabular-nums mt-0.5">
              {openQueriesCount}
            </div>
          </div>
        </div>

        {/* Clean Request IDs Table Sorted by Address Type */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600 whitespace-nowrap">
                  <th className="pl-3.5 pr-2 py-2.5">FI Request ID</th>
                  <th className="px-2 py-2.5">Borrower Name</th>
                  <th className="px-2 py-2.5">Type</th>
                  <th className="px-2 py-2.5">Address Type</th>
                  <th className="px-2 py-2.5">Address</th>
                  <th className="px-2 py-2.5">Linking Address</th>
                  <th className="px-2 py-2.5">Distance</th>
                  <th className="px-2 py-2.5">Upload Report</th>
                  <th className="px-2 py-2.5">Status</th>
                  <th className="px-2 py-2.5">Remark</th>
                  <th className="pl-2 pr-3.5 py-2.5">Submission Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sortedMandates.map((item) => {
                  const { unit, assignment, openQueries } = item;
                  const draft = getRowDraft(item);
                  const isClosed = isFiAssignmentClosed(assignment);
                  const isLocked = isAssignmentReportLocked(assignment);
                  const isEditable = !hasPendingAck && !isLocked;
                  const meta = getFiAssignmentStatusMeta(assignment.status);

                  const siblingTargets = sortedMandates.filter((other) => {
                    if (other.assignment.requestId === assignment.requestId) return false;
                    return getRowDraft(other).linking === 'NO';
                  });

                  const addressLabel = FI_ADDRESS_TYPE_LABELS[unit.addressType] || unit.addressType;
                  const fullAddress = `${unit.addressLine}${unit.landmark ? `, Near ${unit.landmark}` : ''}, ${unit.city} ${unit.pinCode}`;
                  const reqSubDateRaw =
                    assignment.reportSubmittedAt ||
                    assignment.assessment?.submittedAt ||
                    assignment.journeyMilestones?.find((jm) => jm.stage === 'REPORT_SUBMITTED')
                      ?.timestamp;

                  return (
                    <tr
                      key={assignment.assignmentId}
                      className="hover:bg-slate-50/60 transition-colors align-top"
                    >
                      <td className="pl-3.5 pr-2 py-3 whitespace-nowrap font-mono text-[11px] font-semibold text-blue-700 tabular-nums">
                        {assignment.requestId}
                      </td>

                      <td className="px-2 py-3 font-medium text-slate-900 min-w-[100px] max-w-[135px] leading-snug">
                        {getBorrowerNameDisplay(item)}
                      </td>

                      <td className="px-2 py-3 text-slate-600 min-w-[82px] max-w-[105px] leading-snug">
                        {getBorrowerTypeDisplay(item)}
                      </td>

                      <td className="px-2 py-3 font-medium text-slate-800 min-w-[92px] max-w-[115px] leading-snug">
                        {addressLabel}
                      </td>

                      <td className="px-2 py-3 text-slate-600 min-w-[135px] max-w-[180px] leading-snug">
                        {fullAddress}
                      </td>

                      <td className="px-2 py-3 w-[136px] min-w-[136px]">
                        {isEditable ? (
                          <div className="flex flex-col gap-1.5 w-[124px]">
                            <select
                              value={draft.linking}
                              onChange={(e) =>
                                handleLinkingChange(item, e.target.value as 'NO' | 'YES')
                              }
                              className="block w-full min-w-0 px-2 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                            >
                              <option value="NO">No</option>
                              <option value="YES">Yes</option>
                            </select>

                            {draft.linking === 'YES' && (
                              <select
                                value={draft.linkedToRequestId}
                                onChange={(e) => handleTargetRequestChange(item, e.target.value)}
                                title={
                                  draft.linkedToRequestId
                                    ? `Linked to ${draft.linkedToRequestId}`
                                    : 'Select target Request ID'
                                }
                                className="block w-full min-w-0 px-1.5 py-1 text-[11px] font-mono bg-indigo-50/70 border border-indigo-200 rounded-md text-indigo-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
                              >
                                <option value="">Link Request ID</option>
                                {siblingTargets.map((t) => (
                                  <option key={t.assignment.requestId} value={t.assignment.requestId}>
                                    {t.assignment.requestId}
                                  </option>
                                ))}
                              </select>
                            )}
                          </div>
                        ) : (
                          <div className="text-xs font-medium text-slate-700 tabular-nums">
                            {draft.linking === 'YES'
                              ? `Yes → ${draft.linkedToRequestId || 'Linked'} (₹0)`
                              : assignment.assessment || isClosed
                              ? 'No'
                              : '—'}
                          </div>
                        )}
                      </td>

                      <td className="px-2 py-3 w-[104px] min-w-[104px]">
                        {draft.linking === 'YES' ? (
                          <span className="text-[11px] text-slate-400">— (₹0)</span>
                        ) : isEditable ? (
                          <div className="relative w-[92px]">
                            <input
                              type="number"
                              min="0"
                              step="0.5"
                              value={draft.distanceKm}
                              onChange={(e) => handleDistanceChange(item, e.target.value)}
                              placeholder="0"
                              aria-label={`Actual distance in km for ${assignment.requestId}`}
                              className="block w-full min-w-0 pl-2 pr-7 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-200 rounded-lg text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                            <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-medium text-slate-400">
                              km
                            </span>
                          </div>
                        ) : (
                          <span className="font-mono text-xs font-medium text-slate-700 tabular-nums">
                            {draft.distanceKm !== ''
                              ? `${draft.distanceKm} km`
                              : assignment.actualDistanceKm !== undefined
                              ? `${assignment.actualDistanceKm} km`
                              : '—'}
                          </span>
                        )}
                      </td>

                      <td className="px-2 py-3 w-[124px] min-w-[124px]">
                        {draft.linking === 'YES' ? (
                          <span className="text-[11px] text-slate-400">
                            Not required (₹0)
                          </span>
                        ) : !isEditable ? (
                          draft.uploadedReport ? (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-700">
                              <FileText className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                              <span className="truncate max-w-[96px]">
                                {draft.uploadedReport.fileName}
                              </span>
                            </span>
                          ) : (
                            <span className="text-[11px] text-slate-400">
                              {hasPendingAck ? 'Acknowledge first' : '—'}
                            </span>
                          )
                        ) : draft.uploadedReport ? (
                          <div className="flex flex-col gap-1 w-[112px]">
                            <div className="flex items-center gap-1 min-w-0">
                              <span
                                className="inline-flex items-center gap-1 px-1.5 py-1 text-[11px] font-medium text-slate-700 bg-slate-100 rounded-md min-w-0 flex-1"
                                title={draft.uploadedReport.fileName}
                              >
                                <FileText className="w-3 h-3 text-blue-600 shrink-0" />
                                <span className="truncate">{draft.uploadedReport.fileName}</span>
                              </span>
                              <button
                                type="button"
                                onClick={() => handleRemoveReportFile(item)}
                                className="p-0.5 text-slate-400 hover:text-rose-600 cursor-pointer shrink-0"
                                title="Remove file"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <label
                              className="text-[11px] font-semibold text-blue-600 hover:underline cursor-pointer w-fit"
                              title="Replace Report"
                            >
                              Replace file
                              <input
                                type="file"
                                accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                                className="hidden"
                                onChange={(e) => {
                                  handleReportFileUpload(item, e.target.files?.[0] || null);
                                  e.target.value = '';
                                }}
                              />
                            </label>
                          </div>
                        ) : (
                          <label className="inline-flex items-center gap-1 px-2 py-1.5 text-[11px] font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg cursor-pointer transition-colors whitespace-nowrap">
                            <Upload className="w-3 h-3 text-blue-600 shrink-0" />
                            Upload Report
                            <input
                              type="file"
                              accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                              className="hidden"
                              onChange={(e) => {
                                handleReportFileUpload(item, e.target.files?.[0] || null);
                                e.target.value = '';
                              }}
                            />
                          </label>
                        )}
                      </td>

                      <td className="px-2 py-3 w-[124px] min-w-[124px]">
                        <div className="flex flex-col gap-1 w-[112px]">
                          {isEditable ? (
                            draft.linking === 'NO' ? (
                              <select
                                value={draft.status}
                                onChange={(e) =>
                                  handleStatusChange(item, e.target.value as FiVerificationOutcome)
                                }
                                className="block w-full min-w-0 px-2 py-1.5 text-xs bg-white border border-slate-200 rounded-lg font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                              >
                                <option value="POSITIVE">Positive</option>
                                <option value="NEGATIVE">Negative</option>
                                <option value="REFER_TO_CREDIT">Refer to Credit</option>
                              </select>
                            ) : (
                              <div className="text-xs font-semibold text-indigo-700 tabular-nums py-1">
                                Linked (₹0)
                              </div>
                            )
                          ) : (
                            <div className={`text-xs font-semibold ${meta.color}`}>
                              {meta.label}
                              {assignment.assessment?.outcome && draft.linking === 'NO'
                                ? ` · ${assignment.assessment.outcome === 'POSITIVE' ? 'Positive' : assignment.assessment.outcome === 'NEGATIVE' ? 'Negative' : 'Refer to Credit'}`
                                : ''}
                            </div>
                          )}

                          {isEditable && assignment.status === 'Reopened' && (
                            <div className={`text-[11px] font-medium ${meta.color}`}>
                              {meta.label}
                            </div>
                          )}

                          {openQueries.length > 0 && (
                            <button
                              type="button"
                              onClick={() => setReplyTarget({ app, query: openQueries[0] })}
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-purple-700 hover:underline cursor-pointer w-fit"
                            >
                              <Send className="w-3 h-3" />
                              Reply Query ({openQueries.length})
                            </button>
                          )}
                        </div>
                      </td>

                      <td className="px-2 py-3 w-[140px] min-w-[140px]">
                        {isEditable ? (
                          <input
                            type="text"
                            value={draft.remark}
                            onChange={(e) => handleRemarkChange(item, e.target.value)}
                            placeholder="Add remark..."
                            className="block w-full min-w-0 px-2 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                        ) : (
                          <div
                            className="text-xs text-slate-600 truncate max-w-[130px]"
                            title={draft.remark || undefined}
                          >
                            {draft.remark || '—'}
                          </div>
                        )}
                      </td>

                      <td className="pl-2 pr-3.5 py-3 whitespace-nowrap font-mono text-[11px] text-slate-700 tabular-nums">
                        {formatFiDateTime(reqSubDateRaw)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Single Bottom Submit Bar */}
        <div className="bg-white border border-slate-200 rounded-xl px-5 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs text-slate-600 tabular-nums">
              <strong className="text-slate-900">{billableCount}</strong> Billable Request
              {billableCount === 1 ? '' : 's'} (Linking: No) ·{' '}
              <strong className="text-indigo-700">{linkedCount}</strong> Zero-Charge Linked (Linking: Yes · ₹0)
            </div>
            {submitError && (
              <div className="text-xs font-semibold text-rose-600">{submitError}</div>
            )}
            {submitSuccess && !submitError && (
              <div className="text-xs font-semibold text-emerald-700">{submitSuccess}</div>
            )}
          </div>

          {!selectedAppRow.isReportSubmitted && (
            <button
              type="button"
              disabled={hasPendingAck || allClosed || editableMandates.length === 0}
              onClick={handleBatchSubmit}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 disabled:cursor-not-allowed rounded-lg cursor-pointer whitespace-nowrap shrink-0 transition-colors"
            >
              <FileCheck className="w-4 h-4" />
              {allClosed
                ? 'All Requests Closed'
                : hasAnyReopened
                ? 'Resubmit Reports'
                : 'Submit Reports'}
            </button>
          )}
        </div>

        {/* Reply Query Modal */}
        {replyTarget && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
            <div className="bg-white w-full max-w-md rounded-xl border border-slate-200 shadow-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">
                  Clarify Bank Query ({replyTarget.query.id})
                </h3>
                <button
                  type="button"
                  onClick={() => setReplyTarget(null)}
                  className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-3 bg-purple-50 border border-purple-200 rounded-lg text-xs text-purple-900">
                <strong>Bank Query:</strong> {replyTarget.query.message}
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Field Agency Clarification *
                </label>
                <textarea
                  rows={3}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Enter field findings / clarification..."
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReplyTarget(null)}
                  className="px-3 py-1.5 text-xs font-semibold text-slate-700 border border-slate-200 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!replyText.trim()}
                  onClick={() => {
                    onReplyQuery(replyTarget.app.id, replyTarget.query.id, replyText.trim());
                    setReplyText('');
                    setReplyTarget(null);
                  }}
                  className="px-4 py-1.5 text-xs font-semibold text-white bg-purple-600 hover:bg-purple-700 disabled:bg-slate-300 rounded-lg cursor-pointer"
                >
                  Submit Clarification
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // External Grid View: Clean & Minimal Application ID-wise Grid (No Address, No Agreed Fee, No Visit Button)
  return (
    <div className="p-6 max-w-7xl mx-auto space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Field Investigation (FI) Worklist</h1>
        <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
          {currentUser?.agencyName || 'FI Agency'} · {filteredApplicationRows.length} Application
          {filteredApplicationRows.length === 1 ? '' : 's'}
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-3 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="flex items-center gap-2 shrink-0">
          <label
            htmlFor="fi-worklist-queue-select"
            className="text-xs font-semibold text-slate-600 whitespace-nowrap"
          >
            Worklist Queue
          </label>
          <div className="relative flex-1 sm:flex-none">
            <select
              id="fi-worklist-queue-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full sm:w-[220px] appearance-none bg-white border border-slate-200 hover:border-slate-300 text-slate-800 text-xs font-semibold rounded-lg pl-3 pr-8 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer transition-colors"
            >
              <option value="ALL">All ({queueCounts.all})</option>
              <option value="PENDING_ACK">Awaiting Ack ({queueCounts.pendingAck})</option>
              <option value="ACTIVE">Acknowledged / Reopened ({queueCounts.active})</option>
              <option value="QUERY">Queries ({queueCounts.query})</option>
              <option value="CLOSED">Submitted / Closed ({queueCounts.closed})</option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
          </div>
        </div>

        <div className="relative flex-1 min-w-0">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search Application ID, LOS Reference, Primary Applicant, Branch or Request ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600 whitespace-nowrap">
                <th className="px-4 py-3">Application ID</th>
                <th className="px-4 py-3">Applicant &amp; Loan</th>
                <th className="px-4 py-3">Branch</th>
                <th className="px-4 py-3">Requests</th>
                <th className="px-4 py-3">Initiation Date &amp; Time</th>
                <th className="px-4 py-3">Submission Date &amp; Time</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredApplicationRows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-10 text-center text-slate-500">
                    No FI applications match your filter.
                  </td>
                </tr>
              ) : (
                filteredApplicationRows.map((row) => {
                  const {
                    app,
                    mandates,
                    primaryApplicant,
                    hasPendingAck,
                    allClosed,
                    isReportSubmitted,
                    openQueriesCount,
                    submittedCount,
                    initiationRaw,
                    submissionRaw,
                    statusLabel,
                    statusBadgeClass,
                  } = row;

                  return (
                    <tr key={app.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        {isReportSubmitted ? (
                          <span className="font-mono font-semibold text-slate-700 tabular-nums">
                            {app.id}
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setSelectedAppId(app.id)}
                            className="font-mono font-semibold text-blue-700 hover:text-blue-800 hover:underline tabular-nums cursor-pointer"
                            title="Open Application Request Details"
                          >
                            {app.id}
                          </button>
                        )}
                        {app.loanAppNo && (
                          <div className="text-[11px] text-slate-500 font-mono tabular-nums mt-0.5">
                            LOS {app.loanAppNo}
                          </div>
                        )}
                      </td>

                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-slate-900">{primaryApplicant}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {app.loanProduct || 'Loan Application'}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="font-medium text-slate-800">{app.branchCode}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">{app.branchCity}</div>
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap tabular-nums">
                        <div className="font-semibold text-slate-900">
                          {mandates.length} Request{mandates.length === 1 ? '' : 's'}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {submittedCount} / {mandates.length} Submitted
                        </div>
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap font-mono text-xs text-slate-700 tabular-nums">
                        {formatFiDateTime(initiationRaw)}
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap font-mono text-xs text-slate-700 tabular-nums">
                        {formatFiDateTime(submissionRaw)}
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span
                          className={`inline-flex px-2 py-0.5 text-[11px] font-semibold rounded-md border ${statusBadgeClass}`}
                        >
                          {statusLabel}
                        </span>
                        {openQueriesCount > 0 && (
                          <div className="text-[11px] font-semibold text-purple-700 mt-1 tabular-nums">
                            {openQueriesCount} Open Query
                          </div>
                        )}
                      </td>

                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        {hasPendingAck ? (
                          <button
                            type="button"
                            onClick={() => handleAckApp(row)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Acknowledge
                          </button>
                        ) : isReportSubmitted ? (
                          <span className="text-xs text-slate-400">—</span>
                        ) : !allClosed ? (
                          <button
                            type="button"
                            onClick={() => setSelectedAppId(app.id)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                          >
                            <FileCheck className="w-3.5 h-3.5" />
                            Submit Report
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setSelectedAppId(app.id)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                          >
                            View Details
                          </button>
                        )}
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
