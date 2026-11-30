import React, { useState, useMemo } from 'react';
import {
  Trash2,
  AlertTriangle,
  ShieldAlert,
  Search,
  Building2,
  HardHat,
  Users,
  Receipt,
  CheckCircle2,
  X,
  Filter,
  FileText,
  Clock,
  ExternalLink,
  ChevronDown,
  Layers,
  ArrowRight,
  ShieldCheck,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import {
  ParentVendor,
  ValuationApplication,
  BillingInvoice,
  BankBranch,
  UserProfile,
  VendorAssignment,
} from '../../types';

interface AgencyRecordPurgeWindowProps {
  currentUser: UserProfile;
  vendors: ParentVendor[];
  applications: ValuationApplication[];
  invoices?: BillingInvoice[];
  branches: BankBranch[];
  onDeleteApplicationRecord: (appId: string, reason: string, notes: string) => void;
  onRemoveAgencyAssignment: (appId: string, parentVendorId: string, reason: string, notes: string) => void;
  onDeleteChildAccount: (parentVendorId: string, childId: string, reason: string, notes: string) => void;
  onDeleteAgency: (parentVendorId: string, reason: string, notes: string, cascade: boolean) => void;
  onDeleteInvoiceRecord?: (invoiceId: string, reason: string, notes: string) => void;
  initialAgencyId?: string;
}

type PurgeTab = 'VALUATION_CASES' | 'CHILD_ACCOUNTS' | 'BILLING_INVOICES' | 'FULL_AGENCY_PURGE';

type DeletionTarget =
  | { type: 'SINGLE_APP_ASSIGNMENT'; appId: string; parentVendorId: string; appTitle: string }
  | { type: 'SINGLE_APP_PURGE'; appId: string; appTitle: string }
  | { type: 'BATCH_APP_ASSIGNMENTS'; appIds: string[]; parentVendorId: string }
  | { type: 'BATCH_APP_PURGE'; appIds: string[] }
  | { type: 'CHILD_ACCOUNT'; parentVendorId: string; childId: string; valuerName: string }
  | { type: 'BILLING_INVOICE'; invoiceId: string; period: string }
  | { type: 'FULL_AGENCY'; parentVendorId: string; agencyName: string };

const REASON_CODES = [
  { code: 'ERRONEOUS_AGENCY_ALLOCATION', label: 'Erroneous Agency Allocation (Allocated to wrong vendor)' },
  { code: 'TEST_DATA_PURGE', label: 'Test Data Purge (Sandbox / Mock Recording Cleanup)' },
  { code: 'DUPLICATE_RECORDING', label: 'Duplicate Recording (Redundant entry in system)' },
  { code: 'AGENCY_BLACKLISTED_OR_TERMINATED', label: 'Agency Blacklisted / Contract Terminated' },
  { code: 'BORROWER_OBJECTION_REALLOCATION', label: 'Borrower Conflict of Interest / Reallocation' },
  { code: 'SLA_BREACH_FORFEITURE', label: 'SLA Breach Forfeiture (Inspection not conducted in TAT)' },
  { code: 'DATA_CORRECTION_ADMIN', label: 'Administrative Data Correction' },
];

export const AgencyRecordPurgeWindow: React.FC<AgencyRecordPurgeWindowProps> = ({
  currentUser,
  vendors,
  applications,
  invoices = [],
  branches,
  onDeleteApplicationRecord,
  onRemoveAgencyAssignment,
  onDeleteChildAccount,
  onDeleteAgency,
  onDeleteInvoiceRecord,
  initialAgencyId,
}) => {
  const [selectedAgencyId, setSelectedAgencyId] = useState<string>(
    initialAgencyId || vendors[0]?.parentVendorId || ''
  );
  const [activeTab, setActiveTab] = useState<PurgeTab>('VALUATION_CASES');
  const [searchFilter, setSearchFilter] = useState('');
  const [selectedAppIds, setSelectedAppIds] = useState<string[]>([]);
  const [pendingDeletion, setPendingDeletion] = useState<DeletionTarget | null>(null);

  // Modal fields
  const [reasonCode, setReasonCode] = useState(REASON_CODES[0].code);
  const [adminNotes, setAdminNotes] = useState('');
  const [confirmKeyword, setConfirmKeyword] = useState('');
  const [cascadeCasesOnAgencyDelete, setCascadeCasesOnAgencyDelete] = useState(true);

  // Currently selected agency object
  const selectedAgency = useMemo(() => {
    return vendors.find((v) => v.parentVendorId === selectedAgencyId);
  }, [vendors, selectedAgencyId]);

  // Valuation applications that contain the selected agency
  const agencyApplications = useMemo(() => {
    if (!selectedAgencyId) return [];
    return applications.filter((app) => {
      const hasDirectVendorId = app.vendorId === selectedAgencyId;
      const hasAssignedVendor = (app.assignedVendors || []).some(
        (v) => v.parentVendorId === selectedAgencyId
      );
      return hasDirectVendorId || hasAssignedVendor;
    });
  }, [applications, selectedAgencyId]);

  // Filtered applications within the selected agency
  const filteredAgencyApps = useMemo(() => {
    const q = searchFilter.toLowerCase().trim();
    if (!q) return agencyApplications;
    return agencyApplications.filter((app) => {
      const matchId = app.id.toLowerCase().includes(q);
      const matchBorrower = (app.customer?.name || '').toLowerCase().includes(q);
      const matchProperty = (app.collateral?.propertyAddress || '').toLowerCase().includes(q);
      const matchBranch = (app.loan?.branchName || app.branchName || '').toLowerCase().includes(q);
      const matchStage = (app.currentStage || '').toLowerCase().includes(q);
      return matchId || matchBorrower || matchProperty || matchBranch || matchStage;
    });
  }, [agencyApplications, searchFilter]);

  // Invoices for selected agency
  const agencyInvoices = useMemo(() => {
    if (!selectedAgencyId) return [];
    return invoices.filter((inv) => inv.parentVendorId === selectedAgencyId);
  }, [invoices, selectedAgencyId]);

  // Reset checkboxes when agency changes
  const handleSelectAgency = (id: string) => {
    setSelectedAgencyId(id);
    setSelectedAppIds([]);
    setSearchFilter('');
  };

  const handleSelectAllApps = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedAppIds(filteredAgencyApps.map((a) => a.id));
    } else {
      setSelectedAppIds([]);
    }
  };

  const handleToggleAppSelection = (id: string) => {
    setSelectedAppIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const openDeleteModal = (target: DeletionTarget) => {
    setPendingDeletion(target);
    setReasonCode(REASON_CODES[0].code);
    setAdminNotes('');
    setConfirmKeyword('');
  };

  const handleConfirmDeletion = () => {
    if (!pendingDeletion) return;

    const notes = adminNotes.trim() || 'Record purged by Bank Administrator.';

    switch (pendingDeletion.type) {
      case 'SINGLE_APP_ASSIGNMENT':
        onRemoveAgencyAssignment(
          pendingDeletion.appId,
          pendingDeletion.parentVendorId,
          reasonCode,
          notes
        );
        break;

      case 'SINGLE_APP_PURGE':
        onDeleteApplicationRecord(pendingDeletion.appId, reasonCode, notes);
        break;

      case 'BATCH_APP_ASSIGNMENTS':
        pendingDeletion.appIds.forEach((appId) => {
          onRemoveAgencyAssignment(appId, pendingDeletion.parentVendorId, reasonCode, notes);
        });
        setSelectedAppIds([]);
        break;

      case 'BATCH_APP_PURGE':
        pendingDeletion.appIds.forEach((appId) => {
          onDeleteApplicationRecord(appId, reasonCode, notes);
        });
        setSelectedAppIds([]);
        break;

      case 'CHILD_ACCOUNT':
        onDeleteChildAccount(
          pendingDeletion.parentVendorId,
          pendingDeletion.childId,
          reasonCode,
          notes
        );
        break;

      case 'BILLING_INVOICE':
        if (onDeleteInvoiceRecord) {
          onDeleteInvoiceRecord(pendingDeletion.invoiceId, reasonCode, notes);
        }
        break;

      case 'FULL_AGENCY':
        onDeleteAgency(
          pendingDeletion.parentVendorId,
          reasonCode,
          notes,
          cascadeCasesOnAgencyDelete
        );
        // Fallback to first remaining agency
        const remaining = vendors.filter((v) => v.parentVendorId !== pendingDeletion.parentVendorId);
        if (remaining.length > 0) {
          setSelectedAgencyId(remaining[0].parentVendorId);
        } else {
          setSelectedAgencyId('');
        }
        break;
    }

    setPendingDeletion(null);
  };

  const isConfirmDisabled =
    pendingDeletion?.type === 'FULL_AGENCY' && confirmKeyword.trim().toUpperCase() !== 'PURGE';

  return (
    <div className="space-y-6">
      {/* 1. Unified Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-rose-600 flex items-center justify-center text-white shadow-md shadow-rose-500/20 shrink-0">
            <Trash2 className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              Agency Records Purge
            </h1>
            <p className="text-xs text-slate-500">
              {vendors.length} Agencies · Targeted de-allocation and permanent deletion of agency cases, valuers &amp; invoices
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {selectedAgency && (
            <span className="text-xs font-semibold text-slate-600 bg-white border border-slate-200 px-3 py-1.5 rounded-lg tabular-nums">
              {agencyApplications.length} Cases · {selectedAgency.childAccounts?.length || 0} Valuers · {agencyInvoices.length} Invoices
            </span>
          )}
        </div>
      </div>

      {/* 2. Target Agency Selector & Filter Card */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 w-full md:w-auto flex-wrap">
          <Building2 className="w-4 h-4 text-slate-400 shrink-0" />
          <label htmlFor="agency-id-select" className="text-xs text-slate-500 font-medium whitespace-nowrap">
            Target Agency:
          </label>
          <select
            id="agency-id-select"
            value={selectedAgencyId}
            onChange={(e) => handleSelectAgency(e.target.value)}
            className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white text-slate-800 font-semibold focus:outline-hidden focus:ring-1 focus:ring-blue-500 cursor-pointer max-w-xs sm:max-w-sm"
          >
            {vendors
              .filter((v, idx, arr) => arr.findIndex((x) => x.parentVendorId === v.parentVendorId) === idx)
              .map((v, vIdx) => (
                <option key={`${v.parentVendorId}-${vIdx}`} value={v.parentVendorId}>
                  {v.parentVendorId} — {v.agencyName} ({v.childAccounts?.length || 0} valuers)
                </option>
              ))}
          </select>

          {selectedAgency && (
            <span
              className={`inline-block text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                selectedAgency.status === 'ACTIVE'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-rose-50 text-rose-700 border-rose-200'
              }`}
            >
              {selectedAgency.status}
            </span>
          )}
        </div>

        {activeTab === 'VALUATION_CASES' && (
          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Search cases for this agency..."
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
              className="w-full pl-9 pr-8 py-2 text-xs border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500 bg-slate-50 focus:bg-white transition-colors"
            />
            {searchFilter && (
              <button
                type="button"
                onClick={() => setSearchFilter('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* 3. Clean Segmented Tab Bar & Data Grid */}
      <div className="space-y-4">
        <div className="flex items-center gap-1 border-b border-slate-200 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('VALUATION_CASES')}
            className={`px-3.5 py-2 text-xs font-semibold border-b-2 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'VALUATION_CASES'
                ? 'border-blue-600 text-blue-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Valuation Cases ({agencyApplications.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('CHILD_ACCOUNTS')}
            className={`px-3.5 py-2 text-xs font-semibold border-b-2 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'CHILD_ACCOUNTS'
                ? 'border-blue-600 text-blue-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Field Valuers ({selectedAgency?.childAccounts?.length || 0})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('BILLING_INVOICES')}
            className={`px-3.5 py-2 text-xs font-semibold border-b-2 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'BILLING_INVOICES'
                ? 'border-blue-600 text-blue-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Receipt className="w-3.5 h-3.5" />
            <span>Invoices &amp; Billing ({agencyInvoices.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('FULL_AGENCY_PURGE')}
            className={`px-3.5 py-2 text-xs font-semibold border-b-2 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'FULL_AGENCY_PURGE'
                ? 'border-rose-600 text-rose-700'
                : 'border-transparent text-rose-600/80 hover:text-rose-700'
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>Empanelment Purge</span>
          </button>
        </div>

        {/* TAB 1: VALUATION CASE RECORDINGS */}
        {activeTab === 'VALUATION_CASES' && (
          <div className="space-y-4">
            {selectedAppIds.length > 0 && (
              <div className="bg-rose-50 border border-rose-200 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="w-6 h-6 rounded-full bg-rose-600 text-white font-bold text-xs flex items-center justify-center tabular-nums">
                    {selectedAppIds.length}
                  </span>
                  <span className="text-xs font-semibold text-rose-900">
                    {selectedAppIds.length} case recordings selected under {selectedAgencyId}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      openDeleteModal({
                        type: 'BATCH_APP_ASSIGNMENTS',
                        appIds: selectedAppIds,
                        parentVendorId: selectedAgencyId,
                      })
                    }
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-600 hover:bg-amber-700 text-white transition-colors cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>De-allocate ({selectedAppIds.length})</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      openDeleteModal({
                        type: 'BATCH_APP_PURGE',
                        appIds: selectedAppIds,
                      })
                    }
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white transition-colors cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Purge Records ({selectedAppIds.length})</span>
                  </button>
                </div>
              </div>
            )}

            <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50/90 text-[11px] font-semibold text-slate-500 uppercase tracking-wider border-b border-slate-200 whitespace-nowrap">
                      <th className="py-2.5 px-3 w-10">
                        <input
                          type="checkbox"
                          checked={
                            filteredAgencyApps.length > 0 &&
                            selectedAppIds.length === filteredAgencyApps.length
                          }
                          onChange={handleSelectAllApps}
                          className="rounded text-blue-600 cursor-pointer"
                        />
                      </th>
                      <th className="py-2.5 px-3">App &amp; Collateral ID</th>
                      <th className="py-2.5 px-3">Borrower &amp; Property</th>
                      <th className="py-2.5 px-3">Branch</th>
                      <th className="py-2.5 px-3 text-center">Stage</th>
                      <th className="py-2.5 px-3 text-right">Fee</th>
                      <th className="py-2.5 px-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredAgencyApps.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-12 text-center text-slate-400">
                          No Valuation Case Recordings found for Agency ID {selectedAgencyId}.
                        </td>
                      </tr>
                    ) : (
                      filteredAgencyApps.map((app) => {
                        const isChecked = selectedAppIds.includes(app.id);
                        const matchingAssignment = (app.assignedVendors || []).find(
                          (v) => v.parentVendorId === selectedAgencyId
                        );
                        const fee =
                          matchingAssignment?.vendorFee ||
                          app.collateral?.financials?.fairMarketValue ||
                          0;

                        return (
                          <tr
                            key={app.id}
                            className={`hover:bg-slate-50/80 transition-colors whitespace-nowrap ${
                              isChecked ? 'bg-blue-50/40' : ''
                            }`}
                          >
                            <td className="py-2.5 px-3">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => handleToggleAppSelection(app.id)}
                                className="rounded text-blue-600 cursor-pointer"
                              />
                            </td>

                            <td className="py-2.5 px-3">
                              <span className="font-mono font-bold text-slate-900">{app.id}</span>
                              <span className="text-slate-400 font-mono text-[11px]">
                                {' '}· {app.collateralId || 'COL-001'}
                              </span>
                            </td>

                            <td className="py-2.5 px-3">
                              <div
                                className="max-w-[260px] truncate"
                                title={`${app.customer?.name || 'Applicant'} · ${app.collateral?.propertyAddress || ''}`}
                              >
                                <span className="font-semibold text-slate-900">
                                  {app.customer?.name || 'Applicant'}
                                </span>
                                <span className="text-slate-400">
                                  {' '}· {app.collateral?.propertyAddress || 'No address logged'}
                                </span>
                              </div>
                            </td>

                            <td className="py-2.5 px-3 text-slate-600">
                              {app.loan?.branchName || app.branchName}
                            </td>

                            <td className="py-2.5 px-3 text-center">
                              <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                                {app.currentStage}
                              </span>
                            </td>

                            <td className="py-2.5 px-3 text-right font-mono font-semibold text-slate-800 tabular-nums">
                              {fee > 0 ? `₹${fee.toLocaleString('en-IN')}` : 'Standard'}
                            </td>

                            <td className="py-2.5 px-3 text-right">
                              <div className="inline-flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    openDeleteModal({
                                      type: 'SINGLE_APP_ASSIGNMENT',
                                      appId: app.id,
                                      parentVendorId: selectedAgencyId,
                                      appTitle: `${app.id} (${app.customer?.name})`,
                                    })
                                  }
                                  className="px-2.5 py-1 rounded-lg text-xs font-semibold text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 transition-colors cursor-pointer"
                                  title="Un-assign this agency from this case"
                                >
                                  De-allocate
                                </button>

                                <button
                                  type="button"
                                  onClick={() =>
                                    openDeleteModal({
                                      type: 'SINGLE_APP_PURGE',
                                      appId: app.id,
                                      appTitle: `${app.id} (${app.customer?.name})`,
                                    })
                                  }
                                  className="p-1.5 rounded-lg text-rose-600 hover:text-white hover:bg-rose-600 border border-rose-200 transition-colors cursor-pointer"
                                  title="Permanently delete entire valuation case record"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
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
        )}

        {/* TAB 2: FIELD VALUER ACCOUNT RECORDINGS */}
        {activeTab === 'CHILD_ACCOUNTS' && (
          <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50/90 text-[11px] font-semibold text-slate-500 uppercase tracking-wider border-b border-slate-200 whitespace-nowrap">
                    <th className="py-2.5 px-3">Child Valuer ID</th>
                    <th className="py-2.5 px-3">Valuer Name &amp; Email</th>
                    <th className="py-2.5 px-3">Mapped Branch</th>
                    <th className="py-2.5 px-3">IBBI Registration</th>
                    <th className="py-2.5 px-3 text-center">Status</th>
                    <th className="py-2.5 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {!selectedAgency?.childAccounts || selectedAgency.childAccounts.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-slate-400">
                        No Field Valuer Child Accounts mapped to Agency ID {selectedAgencyId}.
                      </td>
                    </tr>
                  ) : (
                    selectedAgency.childAccounts.map((child) => (
                      <tr key={child.childId} className="hover:bg-slate-50/80 transition-colors whitespace-nowrap">
                        <td className="py-2.5 px-3 font-mono font-bold text-purple-700">
                          {child.childId}
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="max-w-[260px] truncate" title={`${child.valuerName} · ${child.email}`}>
                            <span className="font-semibold text-slate-900">{child.valuerName}</span>
                            <span className="text-slate-400"> · {child.email}</span>
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-slate-600">
                          {child.mappedBranchName || child.mappedBranchCode}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-slate-600">
                          {child.ibbiRegNo || 'N/A'}
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                              child.status === 'ACTIVE'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-rose-50 text-rose-700 border-rose-200'
                            }`}
                          >
                            {child.status}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              openDeleteModal({
                                type: 'CHILD_ACCOUNT',
                                parentVendorId: selectedAgencyId,
                                childId: child.childId,
                                valuerName: `${child.valuerName} (${child.childId})`,
                              })
                            }
                            className="px-2.5 py-1 rounded-lg text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-600 hover:text-white border border-rose-200 transition-colors cursor-pointer inline-flex items-center gap-1"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete Child ID</span>
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: BILLING & INVOICE RECORDINGS */}
        {activeTab === 'BILLING_INVOICES' && (
          <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50/90 text-[11px] font-semibold text-slate-500 uppercase tracking-wider border-b border-slate-200 whitespace-nowrap">
                    <th className="py-2.5 px-3">Invoice Number</th>
                    <th className="py-2.5 px-3">Billing Cycle</th>
                    <th className="py-2.5 px-3 text-center">Cases</th>
                    <th className="py-2.5 px-3 text-right">Invoice Amount</th>
                    <th className="py-2.5 px-3 text-center">Status</th>
                    <th className="py-2.5 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {agencyInvoices.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-slate-400">
                        No Billing Invoices found for Agency ID {selectedAgencyId}.
                      </td>
                    </tr>
                  ) : (
                    agencyInvoices.map((inv) => (
                      <tr key={inv.invoiceId} className="hover:bg-slate-50/80 transition-colors whitespace-nowrap">
                        <td className="py-2.5 px-3 font-mono font-bold text-blue-700">
                          {inv.invoiceNumber || inv.invoiceId}
                        </td>
                        <td className="py-2.5 px-3 text-slate-700">
                          {inv.billingCycle || inv.billingPeriod || 'Monthly Settlement'}
                        </td>
                        <td className="py-2.5 px-3 text-center font-mono text-slate-600 tabular-nums">
                          {inv.includedAppCount || inv.items?.length || inv.batchItems?.length || 1}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900 tabular-nums">
                          ₹{(inv.totalAmount || inv.subTotal || 0).toLocaleString('en-IN')}
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                            {inv.status}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              openDeleteModal({
                                type: 'BILLING_INVOICE',
                                invoiceId: inv.invoiceId,
                                period: inv.billingCycle || inv.invoiceId,
                              })
                            }
                            className="px-2.5 py-1 rounded-lg text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-600 hover:text-white border border-rose-200 transition-colors cursor-pointer inline-flex items-center gap-1"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete Invoice</span>
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: COMPLETE AGENCY PURGE */}
        {activeTab === 'FULL_AGENCY_PURGE' && selectedAgency && (
          <div className="space-y-5 max-w-2xl bg-white border border-rose-200 rounded-xl p-6 shadow-2xs">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 border border-rose-200 flex items-center justify-center shrink-0">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Permanently Purge Agency ID: {selectedAgency.parentVendorId}
                </h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Completely deregister and purge <strong className="text-slate-900">{selectedAgency.agencyName}</strong> from the bank empanelment master.
                </p>
              </div>
            </div>

            <div className="bg-slate-50 rounded-xl border border-slate-200 p-4 space-y-2.5 text-xs">
              <div className="flex items-center justify-between pb-2 border-b border-slate-200/70">
                <span className="text-slate-500">Agency Registration ID</span>
                <span className="font-mono font-bold text-slate-900">{selectedAgency.parentVendorId}</span>
              </div>
              <div className="flex items-center justify-between pb-2 border-b border-slate-200/70">
                <span className="text-slate-500">Firm Legal Name</span>
                <span className="font-semibold text-slate-800">{selectedAgency.agencyName}</span>
              </div>
              <div className="flex items-center justify-between pb-2 border-b border-slate-200/70">
                <span className="text-slate-500">Active Valuation Cases Assigned</span>
                <span className={`font-mono font-bold tabular-nums ${agencyApplications.length > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                  {agencyApplications.length} Cases
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Associated Field Engineers</span>
                <span className="font-mono text-slate-700 tabular-nums">{selectedAgency.childAccounts?.length || 0} Accounts</span>
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={cascadeCasesOnAgencyDelete}
                onChange={(e) => setCascadeCasesOnAgencyDelete(e.target.checked)}
                className="rounded text-rose-600 cursor-pointer"
              />
              <span>
                Cascade de-allocation: Automatically remove this agency from all {agencyApplications.length} active valuation cases.
              </span>
            </label>

            <div>
              <button
                type="button"
                onClick={() =>
                  openDeleteModal({
                    type: 'FULL_AGENCY',
                    parentVendorId: selectedAgency.parentVendorId,
                    agencyName: selectedAgency.agencyName,
                  })
                }
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white shadow-xs transition-colors cursor-pointer inline-flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Initiate Complete Agency Purge</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 5. Security & Authorization Confirmation Modal */}
      {pendingDeletion && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white w-full max-w-lg rounded-xl border border-slate-200 shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
            {/* Sticky Header */}
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0 bg-white">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center shrink-0">
                  <Trash2 className="w-4.5 h-4.5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-slate-900 leading-tight truncate">
                    Confirm Admin Record Deletion
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5 truncate">
                    Permanent Bank Database Deletion Authorization
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPendingDeletion(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
                title="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              <div className="px-4 py-3 bg-rose-50 border border-rose-200 rounded-lg flex items-start gap-2.5 text-rose-900 text-xs">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Permanent Deletion Notice</p>
                  <p className="text-rose-800 mt-0.5 leading-relaxed">
                    {pendingDeletion.type === 'SINGLE_APP_ASSIGNMENT' &&
                      `This will remove the assignment recording of Agency ${selectedAgencyId} from application ${(pendingDeletion as any).appTitle}. The case will return to unallocated queue.`}
                    {pendingDeletion.type === 'BATCH_APP_ASSIGNMENTS' &&
                      `This will de-allocate Agency ${selectedAgencyId} from all ${(pendingDeletion as any).appIds.length} selected cases.`}
                    {pendingDeletion.type === 'SINGLE_APP_PURGE' &&
                      `This will permanently purge valuation application record ${(pendingDeletion as any).appTitle} from the database.`}
                    {pendingDeletion.type === 'BATCH_APP_PURGE' &&
                      `This will permanently purge all ${(pendingDeletion as any).appIds.length} selected valuation application records from the database.`}
                    {pendingDeletion.type === 'CHILD_ACCOUNT' &&
                      `This will delete field valuer account ${(pendingDeletion as any).valuerName} from Agency ${selectedAgencyId}.`}
                    {pendingDeletion.type === 'BILLING_INVOICE' &&
                      `This will delete billing invoice record ${(pendingDeletion as any).invoiceId}.`}
                    {pendingDeletion.type === 'FULL_AGENCY' &&
                      `This will completely deregister and purge Agency ID ${(pendingDeletion as any).parentVendorId} (${(pendingDeletion as any).agencyName}) from the bank database.`}
                  </p>
                </div>
              </div>

              {/* Mandatory Reason Code Selection */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Reason for Deletion / Purge <span className="text-rose-500">*</span>
                </label>
                <select
                  value={reasonCode}
                  onChange={(e) => setReasonCode(e.target.value)}
                  className="w-full px-3 py-2 text-xs text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 cursor-pointer"
                >
                  {REASON_CODES.map((r) => (
                    <option key={r.code} value={r.code}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Mandatory Admin Justification Notes */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Admin Operational Remarks / Justification <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={2}
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  placeholder="Enter detailed audit justification for this deletion..."
                  className="w-full px-3 py-2 text-xs text-slate-900 bg-white border border-slate-200 rounded-lg placeholder-slate-400 focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
                />
              </div>

              {/* Keyword Confirmation for Full Agency Purge */}
              {pendingDeletion.type === 'FULL_AGENCY' && (
                <div>
                  <label className="block text-xs font-semibold text-rose-800 mb-1.5">
                    Security Confirmation: Type <span className="font-mono bg-rose-50 border border-rose-200 px-1.5 py-0.5 rounded">PURGE</span> to proceed
                  </label>
                  <input
                    type="text"
                    value={confirmKeyword}
                    onChange={(e) => setConfirmKeyword(e.target.value)}
                    placeholder="Type PURGE here"
                    className="w-full px-3 py-2 text-xs font-mono font-semibold text-rose-900 bg-white border border-rose-300 rounded-lg focus:outline-hidden focus:border-rose-500 focus:ring-2 focus:ring-rose-500/15"
                  />
                </div>
              )}
            </div>

            {/* Sticky Footer */}
            <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between shrink-0">
              <button
                type="button"
                onClick={() => setPendingDeletion(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isConfirmDisabled}
                onClick={handleConfirmDeletion}
                className={`px-5 py-2 text-xs font-semibold text-white rounded-lg shadow-xs transition-colors inline-flex items-center gap-1.5 ${
                  isConfirmDisabled
                    ? 'bg-slate-400 cursor-not-allowed opacity-60'
                    : 'bg-rose-600 hover:bg-rose-700 cursor-pointer'
                }`}
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Confirm & Execute Deletion</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
