import React, { useState } from 'react';
import {
  ShieldCheck,
  Check,
  X,
  Landmark,
  HardHat,
  AlertCircle,
  Save,
  RotateCcw,
  CheckCircle2,
  Eye,
  Receipt,
} from 'lucide-react';
import {
  DEFAULT_RBAC_MATRIX,
  DEFAULT_BILLING_RBAC_MATRIX,
  loadRbacMatrix,
  loadBillingRbacMatrix,
  saveRbacMatrices,
} from '../../utils/rbac';

interface RbacMatrixViewProps {
  onSavePermissions?: (matrix: Record<string, Record<string, boolean>>) => void;
  onSaveBillingPermissions?: (billingMatrix: Record<string, Record<string, boolean>>) => void;
}

const BILLING_CAPABILITIES = [
  {
    key: 'viewInvoices',
    name: 'View Invoices & Billing Summary',
    desc: 'Access generated fee bills, monthly tax invoices, and invoice verification statuses',
  },
  {
    key: 'generateInvoice',
    name: 'Generate & Submit Invoices',
    desc: 'Initiate and submit consolidated monthly or mandate-wise professional fee bills',
  },
  {
    key: 'downloadInvoicePdf',
    name: 'Download Tax Invoices & Statements',
    desc: 'Export finalized PDF tax invoices, GST breakdowns, and payment annexures',
  },
  {
    key: 'applyExtraCharges',
    name: 'Apply Surcharges & OGL Charges',
    desc: 'Claim contractually permitted extra charges (OGL travel, urgency TAT, search fees)',
  },
  {
    key: 'queryInvoice',
    name: 'Billing Clarifications & Discrepancies',
    desc: 'Raise, respond to, and track invoice audit queries with bank finance department',
  },
  {
    key: 'viewSettlementLedger',
    name: 'Settlement Ledger & Payment Tracking',
    desc: 'Track bank NEFT/UTR payment references, deductions, and outstanding ledger balance',
  },
];

export const RbacMatrixView: React.FC<RbacMatrixViewProps> = ({ onSavePermissions, onSaveBillingPermissions }) => {
  const bankRoles = [
    { id: 'BANK_ADMIN', name: 'Bank Admin / National Head', scope: 'All Pan-India Branches', badge: 'Admin' },
    { id: 'BRANCH_OPS', name: 'Branch Sourcing Officer', scope: 'Assigned Single Branch', badge: 'Operations' },
    { id: 'CREDIT_RISK_MANAGER', name: 'Credit Risk Approver', scope: 'Assigned Multi-Branch Cluster', badge: 'Approver' },
    { id: 'LEGAL_TECHNICAL_OFFICER', name: 'Technical Valuations Auditor', scope: 'All Branches', badge: 'Technical' },
    { id: 'VIEW_ONLY', name: 'Sales User / Application Tracker', scope: 'Assigned Branch Territory', badge: 'View Only' },
  ];

  const vendorRoles = [
    {
      id: 'VENDOR_PARENT_ADMIN' as const,
      name: 'Vendor Parent Agency Admin',
      scope: 'All Mapped Branches for Agency',
      badge: 'Parent Admin',
    },
    {
      id: 'VENDOR_FIELD_VALUER' as const,
      name: 'Branch Child Field Valuer',
      scope: 'Assigned Branch Desk Only',
      badge: 'Child Field Valuer',
    },
  ];

  const bankCapabilities = [
    { key: 'dashboard', name: 'Control Tower Dashboard', desc: 'KPI counters, SLA health, workload distribution' },
    { key: 'valuationProcess', name: 'Valuation Process Queue', desc: 'Outer application search, status enquiry & filters' },
    { key: 'createRequest', name: 'Create Valuation Request', desc: 'Initiate 1-to-Many vendor routing & subsequent requests' },
    { key: 'approveValuation', name: 'Approve & Sanction Valuation', desc: 'Credit risk acceptance, variance review & covenants' },
    { key: 'fiProcess', name: 'Field Investigation (FI) Queue', desc: 'Multi-borrower address verification tracking, filters & case details' },
    { key: 'createFiRequest', name: 'Create FI Request & Assign Agencies', desc: 'Initiate multi-borrower FI requests & assign separate agencies per address' },
    { key: 'approveFiReport', name: 'Review, Reopen & Close FI Reports', desc: 'Verify geo-photos/neighbor checks, reopen or close address FI mandates' },
    { key: 'documentCentre', name: 'Document Management', desc: 'Upload, verify & toggle vendor sharing' },
    { key: 'queryWorkspace', name: 'Discrepancy Query Workspace', desc: 'Raise, respond and close valuer queries' },
    { key: 'exceptionWorkspace', name: 'Exception Resolution Desk', desc: 'Extend SLA, reallocate vendor, waive exceptions' },
    { key: 'agencyAgreements', name: 'Agency Agreement Management', desc: 'Manage legal contracts, validity dates, branch mapping, tariff rates & OGL charges' },
    { key: 'agreementNcmApproval', name: 'Agreement Workflow — NCM Recommendation & Committee Approval', desc: 'Role-gated authority to record NCM Recommendation (Stage 1) and grant Committee Approval (Stage 3)' },
    { key: 'agreementLegalConcurrence', name: 'Agreement Workflow — Legal Drafting & Sign-Off', desc: 'Role-gated authority for Stage 4 (Legal Drafting & Concurrence) and Stage 5B (Final Legal Sign-Off)' },
    { key: 'vendorUam', name: 'Vendor Empanelment (UAM)', desc: 'Empanel agencies, branch mapping, child IDs' },
    { key: 'employeeUam', name: 'Employee Access (UAM)', desc: 'Bank staff onboarding & RBAC permissions' },
    { key: 'mastersConfig', name: 'Masters & Rule Configuration', desc: 'SLA rules, reason codes & LOS adapters' },
  ];

  const vendorCapabilities = [
    { key: 'dashboard', name: 'Agency Operations Dashboard', desc: 'Agency KPI counters, SLA health & billing summary tiles' },
    { key: 'valuationProcess', name: 'Valuation Worklist', desc: 'Assigned mandate search, stage filters & request details' },
    { key: 'fiProcess', name: 'Field Investigation (FI) Worklist', desc: 'Assigned borrower address FI mandates, field visits & submission queue' },
    { key: 'ackTask', name: 'Acknowledge Mandate', desc: 'Agency acceptance & field visit scheduling within SLA window' },
    { key: 'submitValuation', name: 'Submit Valuation / FI Report & Photos', desc: 'Valuer FMV appraisal or FI occupancy, geo-tagged photos & neighbor checks' },
    { key: 'documentCentre', name: 'Document Management', desc: 'View shared bank documents & upload verification attachments' },
    { key: 'queryWorkspace', name: 'Discrepancy Query Workspace', desc: 'Respond to and clarify bank discrepancy queries' },
    { key: 'agencyAgreements', name: 'Agency Agreement Access', desc: 'View empanelled agreements, branch mapping, tariffs & OGL schedule' },
  ];

  const [permissionsGrid, setPermissionsGrid] = useState<Record<string, Record<string, boolean>>>(() =>
    loadRbacMatrix()
  );

  // Billing & Invoice RBAC Grid (Vendor Parent & Child Only)
  const [billingGrid, setBillingGrid] = useState<Record<string, Record<string, boolean>>>(() =>
    loadBillingRbacMatrix()
  );

  const [hasChanges, setHasChanges] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  const togglePermission = (roleId: string, capKey: string) => {
    setPermissionsGrid((prev) => {
      const currentRolePerms = prev[roleId] || {};
      const updated = {
        ...prev,
        [roleId]: {
          ...currentRolePerms,
          [capKey]: !currentRolePerms[capKey],
        },
      };
      saveRbacMatrices(updated, billingGrid);
      if (onSavePermissions) {
        onSavePermissions(updated);
      }
      setHasChanges(false);
      setSaveSuccess(true);
      return updated;
    });
  };

  const toggleBillingPermission = (roleId: 'VENDOR_PARENT_ADMIN' | 'VENDOR_FIELD_VALUER', capKey: string) => {
    setBillingGrid((prev) => {
      const current = prev[roleId] || {};
      const updated = {
        ...prev,
        [roleId]: {
          ...current,
          [capKey]: !current[capKey],
        },
      };
      saveRbacMatrices(permissionsGrid, updated);
      if (onSaveBillingPermissions) {
        onSaveBillingPermissions(updated);
      }
      setHasChanges(false);
      setSaveSuccess(true);
      return updated;
    });
  };

  const handleSave = () => {
    saveRbacMatrices(permissionsGrid, billingGrid);
    if (onSavePermissions) {
      onSavePermissions(permissionsGrid);
    }
    if (onSaveBillingPermissions) {
      onSaveBillingPermissions(billingGrid);
    }
    setHasChanges(false);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 4000);
  };

  const handleReset = () => {
    setPermissionsGrid(DEFAULT_RBAC_MATRIX);
    setBillingGrid(DEFAULT_BILLING_RBAC_MATRIX);
    saveRbacMatrices(DEFAULT_RBAC_MATRIX, DEFAULT_BILLING_RBAC_MATRIX);
    if (onSavePermissions) {
      onSavePermissions(DEFAULT_RBAC_MATRIX);
    }
    if (onSaveBillingPermissions) {
      onSaveBillingPermissions(DEFAULT_BILLING_RBAC_MATRIX);
    }
    setShowResetConfirm(false);
    setHasChanges(false);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  return (
    <div className="space-y-6">
      {/* Unified Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-purple-600 flex items-center justify-center text-white shadow-md shadow-purple-500/20 shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              Role &amp; Feature Authorization Matrix
            </h1>
            <p className="text-xs text-slate-500">
              Segregated RBAC matrices for Internal Bank Personnel and Empanelled Vendor / Agency accounts
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowResetConfirm(true)}
            className="px-3.5 py-2 rounded-lg text-xs font-semibold text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-50 border border-slate-200 inline-flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
            title="Reset all matrices to default system permissions"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Defaults</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={!hasChanges && !saveSuccess}
            className={`px-4 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
              saveSuccess
                ? 'bg-emerald-600 text-white shadow-xs'
                : hasChanges
                ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-xs cursor-pointer'
                : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
            }`}
          >
            {saveSuccess ? (
              <>
                <CheckCircle2 className="w-4 h-4" />
                <span>Matrix Saved</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>{hasChanges ? 'Save Matrix Changes' : 'All Changes Saved'}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Info Notice Bar */}
      <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-700">
        <div className="flex items-center gap-2">
          <Eye className="w-4 h-4 text-blue-600 shrink-0" />
          <span>
            Click any cell to toggle access independently for <strong>Internal Bank Roles</strong> and <strong>Vendor / Agency Roles</strong>.
          </span>
        </div>
        <span className="text-xs font-semibold text-slate-500 tabular-nums shrink-0">
          5 Bank Roles (11 Capabilities) · 2 Agency Roles (13 Capabilities)
        </span>
      </div>

      {/* 1. Internal Bank Personnel Operational Matrix */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-1">
          <div className="flex items-center gap-2">
            <Landmark className="w-4 h-4 text-blue-600" />
            <h2 className="text-sm font-bold text-slate-900">
              Internal Bank Personnel Authorization Matrix
            </h2>
          </div>
          <span className="text-xs text-slate-500 tabular-nums">
            {bankRoles.length} Internal Bank Roles · {bankCapabilities.length} Capabilities
          </span>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/90 text-[11px] font-semibold text-slate-500 uppercase tracking-wider border-b border-slate-200">
                  <th className="py-3 px-4 w-80">Bank Operational Capability</th>
                  {bankRoles.map((r) => (
                    <th key={r.id} className="py-3 px-3 text-center border-l border-slate-200/70">
                      <div className="flex flex-col items-center gap-0.5">
                        <span className="text-slate-900 font-bold text-[11px] normal-case tracking-normal">
                          {r.name}
                        </span>
                        <span
                          className={`text-[10px] font-semibold normal-case tracking-normal ${
                            r.id === 'VIEW_ONLY' ? 'text-amber-700' : 'text-blue-700'
                          }`}
                        >
                          {r.badge}
                        </span>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bankCapabilities.map((cap) => (
                  <tr key={cap.key} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-2.5 px-4">
                      <div className="font-semibold text-slate-900">{cap.name}</div>
                      <div className="text-[11px] text-slate-400">{cap.desc}</div>
                    </td>

                    {bankRoles.map((r) => {
                      const isGranted = permissionsGrid[r.id]?.[cap.key] || false;
                      return (
                        <td key={r.id} className="py-2.5 px-3 text-center border-l border-slate-100">
                          <button
                            type="button"
                            onClick={() => togglePermission(r.id, cap.key)}
                            className={`inline-flex items-center justify-center w-7 h-7 rounded-lg transition-colors cursor-pointer ${
                              isGranted
                                ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200'
                                : 'bg-slate-100 hover:bg-slate-200 text-slate-400'
                            }`}
                            title={`Click to ${isGranted ? 'revoke' : 'grant'} ${cap.name} for ${r.name}`}
                          >
                            {isGranted ? <Check className="w-4 h-4 stroke-[2.5]" /> : <X className="w-3.5 h-3.5" />}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* 2. Unified Vendor / Agency Authorization Matrix (Operational + Billing & Invoice) */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-1">
          <div className="flex items-center gap-2">
            <HardHat className="w-4 h-4 text-purple-600" />
            <h2 className="text-sm font-bold text-slate-900">
              Vendor / Agency Authorization Matrix
            </h2>
          </div>
          <span className="text-xs text-slate-500 tabular-nums">
            {vendorRoles.length} Agency Roles · {vendorCapabilities.length + BILLING_CAPABILITIES.length} Capabilities
          </span>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/90 text-[11px] font-semibold text-slate-500 uppercase tracking-wider border-b border-slate-200">
                  <th className="py-3 px-4 w-96">Vendor / Agency Capability</th>
                  {vendorRoles.map((r) => (
                    <th key={r.id} className="py-3 px-6 text-center border-l border-slate-200/70 w-64">
                      <div className="flex flex-col items-center gap-0.5">
                        <span className="text-slate-900 font-bold text-[11px] normal-case tracking-normal">
                          {r.name}
                        </span>
                        <span className="text-[10px] font-semibold text-purple-700 normal-case tracking-normal">
                          {r.badge} · {r.scope}
                        </span>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr className="bg-slate-50/60">
                  <td colSpan={3} className="py-2 px-4 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Operational &amp; Valuation Workflow
                  </td>
                </tr>
                {vendorCapabilities.map((cap) => (
                  <tr key={cap.key} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-2.5 px-4">
                      <div className="font-semibold text-slate-900">{cap.name}</div>
                      <div className="text-[11px] text-slate-400">{cap.desc}</div>
                    </td>

                    {vendorRoles.map((r) => {
                      const isGranted = permissionsGrid[r.id]?.[cap.key] || false;
                      return (
                        <td key={r.id} className="py-2.5 px-6 text-center border-l border-slate-100">
                          <div className="inline-flex items-center justify-center gap-2">
                            <button
                              type="button"
                              onClick={() => togglePermission(r.id, cap.key)}
                              className={`inline-flex items-center justify-center w-7 h-7 rounded-lg transition-colors cursor-pointer ${
                                isGranted
                                  ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200'
                                  : 'bg-slate-100 hover:bg-slate-200 text-slate-400'
                              }`}
                              title={`Click to ${isGranted ? 'revoke' : 'grant'} ${cap.name} for ${r.name}`}
                            >
                              {isGranted ? <Check className="w-4 h-4 stroke-[2.5]" /> : <X className="w-3.5 h-3.5" />}
                            </button>
                            <span className={`text-[11px] font-semibold ${isGranted ? 'text-emerald-700' : 'text-slate-400'}`}>
                              {isGranted ? 'Authorized' : 'Restricted'}
                            </span>
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}

                <tr className="bg-slate-50/60 border-t border-slate-200">
                  <td colSpan={3} className="py-2 px-4 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    <span className="inline-flex items-center gap-1.5">
                      <Receipt className="w-3.5 h-3.5 text-emerald-600" />
                      Billing &amp; Invoice Operations
                    </span>
                  </td>
                </tr>
                {BILLING_CAPABILITIES.map((cap) => (
                  <tr key={cap.key} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-2.5 px-4">
                      <div className="font-semibold text-slate-900">{cap.name}</div>
                      <div className="text-[11px] text-slate-400">{cap.desc}</div>
                    </td>

                    {vendorRoles.map((r) => {
                      const isGranted = billingGrid[r.id]?.[cap.key] ?? true;
                      return (
                        <td key={r.id} className="py-2.5 px-6 text-center border-l border-slate-100">
                          <div className="inline-flex items-center justify-center gap-2">
                            <button
                              type="button"
                              onClick={() => toggleBillingPermission(r.id, cap.key)}
                              className={`inline-flex items-center justify-center w-7 h-7 rounded-lg transition-colors cursor-pointer ${
                                isGranted
                                  ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200'
                                  : 'bg-slate-100 hover:bg-slate-200 text-slate-400'
                              }`}
                              title={`Click to ${isGranted ? 'revoke' : 'grant'} ${cap.name} for ${r.name}`}
                            >
                              {isGranted ? <Check className="w-4 h-4 stroke-[2.5]" /> : <X className="w-3.5 h-3.5" />}
                            </button>
                            <span className={`text-[11px] font-semibold ${isGranted ? 'text-emerald-700' : 'text-slate-400'}`}>
                              {isGranted ? 'Authorized' : 'Restricted'}
                            </span>
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* In-app Reset Confirmation Modal (Reliable in iFrame) */}
      {showResetConfirm && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white w-full max-w-md rounded-xl border border-slate-200 shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
            {/* Sticky Header */}
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0 bg-white">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center shrink-0">
                  <AlertCircle className="w-4.5 h-4.5" />
                </div>
                <div className="min-w-0">
                  <h4 className="text-base font-bold text-slate-900 leading-tight truncate">
                    Reset All RBAC Permissions?
                  </h4>
                  <p className="text-xs text-slate-500 mt-0.5 truncate">
                    Restore role matrices to system defaults
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
                title="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-6">
              <p className="text-xs text-slate-600 leading-relaxed">
                This will restore all operational capabilities and Billing &amp; Invoice matrices for Bank and Vendor roles back to system defaults. Any unsaved changes will be discarded.
              </p>
            </div>

            {/* Sticky Footer */}
            <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between shrink-0">
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="px-5 py-2 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700 rounded-lg shadow-xs transition-colors cursor-pointer"
              >
                Reset to Defaults
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
