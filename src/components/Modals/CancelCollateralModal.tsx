import React, { useState } from 'react';
import { Ban, AlertTriangle, X, Building2, CheckCircle2, ShieldAlert } from 'lucide-react';
import { CollateralEntry, ValuationApplication } from '../../types';

interface CancelCollateralModalProps {
  isOpen: boolean;
  onClose: () => void;
  application: ValuationApplication;
  collateral: CollateralEntry;
  onConfirmCancel: (collateralId: string, reason: string, remarks: string) => void;
}

const CANCELLATION_REASONS = [
  'Property Substituted by Borrower / Developer',
  'Title Dispute / Legal Defect Identified in Search',
  'Demolition Notice / Municipal Sanction Plan Rejection',
  'Borrower Withdrew Property / Single Security Preference',
  'Duplicate Collateral Entry Created by Mistake',
  'Valuation Infeasible / Site Inaccessible / Boundary Untraceable',
  'Other Administrative Cancellation by Bank Credit Desk',
];

export const CancelCollateralModal: React.FC<CancelCollateralModalProps> = ({
  isOpen,
  onClose,
  application,
  collateral,
  onConfirmCancel,
}) => {
  const [reason, setReason] = useState<string>(CANCELLATION_REASONS[0]);
  const [remarks, setRemarks] = useState<string>('');
  const [error, setError] = useState<string>('');

  const colIdentifier = collateral?.collateralNumber || collateral?.collateralId || '';
  const activeVendorsCount = (collateral?.assignedVendors || []).filter(
    (v) => v.vendorStatus !== 'Cancelled'
  ).length;

  const handleConfirm = () => {
    if (!collateral) return;
    if (!remarks.trim() || remarks.trim().length < 5) {
      setError('Please provide detailed cancellation remarks (minimum 5 characters) for audit trail.');
      return;
    }

    onConfirmCancel(collateral.collateralId, reason, remarks.trim());
    onClose();
  };

  if (!isOpen || !collateral) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-rose-200 w-full max-w-lg overflow-hidden flex flex-col max-h-[92vh] animate-in fade-in zoom-in-95 duration-200">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-rose-100 bg-rose-50/80 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-600 text-white flex items-center justify-center shadow-xs">
              <Ban className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-base">Mark Collateral as Cancelled</h3>
              <p className="text-xs text-rose-700 font-medium">
                Mandate cancellation for security {colIdentifier}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-4 overflow-y-auto text-xs">
          {/* Target Collateral Information Card */}
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-900 flex items-center gap-1.5 text-xs">
                <Building2 className="w-4 h-4 text-slate-600" />
                <span>{colIdentifier} - {collateral.propertyType}</span>
              </span>
              <span className="font-mono text-[11px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                {application.id}
              </span>
            </div>
            <p className="text-slate-600 text-[11px] line-clamp-2">
              {collateral.propertyAddress || `${collateral.city || 'Bengaluru'}, ${collateral.state || 'Karnataka'}`}
            </p>
            {activeVendorsCount > 0 && (
              <div className="flex items-center gap-1.5 text-amber-700 bg-amber-50 p-2 rounded-lg border border-amber-200">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>
                  Notice: <strong>{activeVendorsCount}</strong> valuer agency mandate(s) assigned to this collateral will also be cancelled.
                </span>
              </div>
            )}
          </div>

          {/* Cancellation Reason Dropdown */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700">
              Reason for Collateral Cancellation <span className="text-rose-500">*</span>
            </label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full text-xs font-medium bg-white border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-rose-500 focus:outline-hidden"
            >
              {CANCELLATION_REASONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          {/* Detailed Remarks */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700">
              Operational Justification & Audit Remarks <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={3}
              value={remarks}
              onChange={(e) => {
                setRemarks(e.target.value);
                if (error) setError('');
              }}
              placeholder="Enter comprehensive explanation for cancelling this security. This will be preserved in the application audit trail and cancelled collaterals history..."
              className="w-full text-xs font-medium bg-white border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-rose-500 focus:outline-hidden placeholder:text-slate-400"
            />
            {error && <p className="text-rose-600 text-[11px] font-semibold">{error}</p>}
          </div>

          {/* Audit Trail Notice */}
          <div className="p-3 bg-rose-50/70 border border-rose-200 rounded-xl text-rose-800 text-[11px] flex items-start gap-2">
            <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <p>
              Under Bank Valuation Policy, this cancellation event will be permanently stamped in the 
              <strong> Application Audit History</strong> with actor, timestamp, reason, and remarks. The collateral will remain 
              visible in the Cancelled Collaterals Audit History for regulatory review.
            </p>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-bold text-slate-600 hover:bg-slate-200/70 transition-colors cursor-pointer"
          >
            Keep Active
          </button>
          <button
            type="button"
            id="btn-confirm-cancel-collateral"
            onClick={handleConfirm}
            className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold shadow-xs hover:shadow-sm flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <Ban className="w-3.5 h-3.5" />
            <span>Confirm Collateral Cancellation</span>
          </button>
        </div>
      </div>
    </div>
  );
};
