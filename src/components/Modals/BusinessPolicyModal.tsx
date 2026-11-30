import React from 'react';
import {
  X,
  ShieldCheck,
  RefreshCw,
  Building2,
  CheckCircle2,
  Info,
  Scale,
  FileCheck,
  Lock,
} from 'lucide-react';

interface BusinessPolicyModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const BusinessPolicyModal: React.FC<BusinessPolicyModalProps> = ({
  isOpen,
  onClose,
}) => {
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200"
    >
      <div
        className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50/80">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-xs shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-base">
                Valuation Policy & Operating Guidelines
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Standard credit policy, single-mandate enforcement & valuation lifecycle rules
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded-xl transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-6 overflow-y-auto space-y-5 text-xs text-slate-700 leading-relaxed">
          {/* 1. Request Status: Active vs. Closed */}
          <div className="p-4 rounded-xl bg-gradient-to-r from-indigo-50/70 to-blue-50/50 border border-indigo-200/70 space-y-2.5">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0">
                <RefreshCw className="w-3.5 h-3.5" />
              </span>
              <h4 className="font-bold text-slate-900 text-sm">
                Purpose of Valuation Request Status (Active vs. Closed)
              </h4>
            </div>
            <p className="text-slate-600">
              A credit collateral property undergoes multiple valuation cycles across the loan asset lifecycle: <strong>Initial Sanction</strong>, progressive <strong>Subsequent Construction Tranches</strong> (e.g. Subsequent 1, Subsequent 2), periodic <strong>Annual Reviews</strong>, and <strong>NPA Recovery Reappraisals</strong>. Request status isolates each operational cycle:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="bg-white p-3 rounded-lg border border-indigo-100 shadow-2xs">
                <div className="font-bold text-emerald-800 flex items-center gap-1.5 mb-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                  <span>Active Request / In-Flight</span>
                </div>
                <p className="text-[11px] text-slate-600">
                  Currently in progress (pending agency allocation, physical ground survey, technical report verification, or Bank approval). Requires operational action.
                </p>
              </div>
              <div className="bg-white p-3 rounded-lg border border-indigo-100 shadow-2xs">
                <div className="font-bold text-slate-800 flex items-center gap-1.5 mb-1">
                  <CheckCircle2 className="w-3 h-3 text-slate-600" />
                  <span>Closed Request / Archived</span>
                </div>
                <p className="text-[11px] text-slate-600">
                  Approved, sanctioned, and disbursed. Preserved as an immutable historical baseline in the Valuation Trail for comparative risk benchmarking.
                </p>
              </div>
            </div>
          </div>

          {/* Status Maintenance Policy: Priority of Pending is High */}
          <div className="p-4 rounded-xl bg-purple-50/70 border border-purple-200/80 space-y-2">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-purple-600 text-white flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-3.5 h-3.5" />
              </span>
              <h4 className="font-bold text-slate-900 text-sm">
                Valuation Status Maintenance: Priority of Pending is High
              </h4>
            </div>
            <p className="text-slate-700 text-xs leading-relaxed">
              <strong>Application valuation status is strictly based on Agency request status, where the Priority of Pending is High.</strong>
            </p>
            <div className="p-3 bg-white rounded-lg border border-purple-100 text-[11px] text-slate-600 space-y-1">
              <p>
                • <strong>All Agency Requests Closed:</strong> When and only when <em>all</em> assigned agency requests are closed (appraisal reports submitted & completed), the application valuation request is marked as <strong>Closed (Report Submitted / Accepted)</strong>.
              </p>
              <p>
                • <strong>Any Agency Request Pending:</strong> If <em>any</em> assigned agency request is pending (assigned, acknowledged, inspection scheduled, or awaiting report submission), the application valuation request is marked as <strong>Pending</strong>.
              </p>
            </div>
          </div>

          {/* 2. Single Active Subsequent Request Policy */}
          <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200/80 space-y-2">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-amber-600 text-white flex items-center justify-center shrink-0">
                <Lock className="w-3.5 h-3.5" />
              </span>
              <h4 className="font-bold text-slate-900 text-sm">
                Strict Single-Mandate Policy (Per Collateral & Agency)
              </h4>
            </div>
            <p className="text-slate-700">
              <strong>Only 1 subsequent valuation request can be active at a time for a given collateral security and valuer agency.</strong>
            </p>
            <p className="text-[11px] text-slate-600">
              The platform automatically cross-validates all live mandates before new initiation. A new reappraisal cycle or re-allocation of the same agency is restricted until their preceding mandate on the selected collateral is finalized or revoked.
            </p>
          </div>

          {/* 3. Collateral-Wise Detail Strict Isolation */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
                <Building2 className="w-3.5 h-3.5" />
              </span>
              <h4 className="font-bold text-slate-900 text-sm">
                Strict Collateral-Specific Detail Governance
              </h4>
            </div>
            <p className="text-slate-600">
              When navigating multi-security credit facilities:
            </p>
            <ul className="list-disc list-inside space-y-1 text-slate-600 pl-1 text-[11px]">
              <li>
                <strong>Collaterals Tab:</strong> Displays technical measurements (carpet area, built-up super area, boundings) and valuation status strictly for the selected collateral.
              </li>
              <li>
                <strong>Mapped Agencies:</strong> Lists only empanelled valuer agencies assigned to inspect the selected collateral.
              </li>
              <li>
                <strong>Documents:</strong> Scoped strictly to property title, sanction plans, legal drafts, and valuation reports mapped to the selected security.
              </li>
              <li>
                <strong>Query Workspace:</strong> Segregates communication threads and clarification tickets specific to the selected collateral and its assigned agencies.
              </li>
              <li>
                <strong>Valuation Trail:</strong> Chronologically records appraisal cycles (Initial Sanction, Subsequent Tranches, Reviews) for the selected security.
              </li>
              <li>
                <strong>Audit Trail:</strong> Maintains immutable event logs filtered specifically for actions on the selected collateral security.
              </li>
            </ul>
          </div>

          {/* 4. LOS Lifecycle Governance */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11px]">
            <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-1 shadow-2xs">
              <div className="font-bold text-slate-900 flex items-center gap-1.5 text-xs">
                <FileCheck className="w-3.5 h-3.5 text-blue-600" />
                <span>Work-In-Progress (WIP) Cases</span>
              </div>
              <p className="text-slate-600">
                Full agency assignment, survey coordination, document uploads, and report revisions are permitted.
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-1 shadow-2xs">
              <div className="font-bold text-slate-900 flex items-center gap-1.5 text-xs">
                <Scale className="w-3.5 h-3.5 text-purple-600" />
                <span>Sanctioned / Disbursed Cases</span>
              </div>
              <p className="text-slate-600">
                Initial mandates and revisions are locked by credit policy. Subsequent reappraisals must be formally initiated.
              </p>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
          <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5 text-slate-400" />
            <span>Banking Credit Policy & Risk Framework Compliance</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold shadow-xs transition-colors cursor-pointer"
          >
            Acknowledge & Close
          </button>
        </div>
      </div>
    </div>
  );
};
