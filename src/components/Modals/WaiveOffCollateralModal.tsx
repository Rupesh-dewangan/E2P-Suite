import React, { useState, useEffect } from 'react';
import { Ban, X, Building2, ShieldAlert, CheckCircle2 } from 'lucide-react';
import { CollateralEntry, ValuationApplication } from '../../types';

interface WaiveOffCollateralModalProps {
  isOpen: boolean;
  onClose: () => void;
  application: ValuationApplication;
  collateral: CollateralEntry;
  onConfirmWaiveOff: (collateralId: string, reason: string, remarks: string) => void;
}

const WAIVE_OFF_REASONS = [
  'Low LTV / Alternate Primary Collateral Coverage Sufficient',
  'Valid Recent Valuation Report Already on Record',
  'Approved APF Project Valuation Waiver Applicable',
  'Credit Committee / Sanction Authority Valuation Waiver',
  'Additional Comfort Security — Valuation Not Required',
  'Other Administrative Valuation Waiver',
];

export const WaiveOffCollateralModal: React.FC<WaiveOffCollateralModalProps> = ({
  isOpen,
  onClose,
  application,
  collateral,
  onConfirmWaiveOff,
}) => {
  const [reason, setReason] = useState<string>(WAIVE_OFF_REASONS[0]);
  const [remarks, setRemarks] = useState<string>('');
  const [error, setError] = useState<string>('');

  useEffect(() => {
    if (isOpen) {
      setReason(WAIVE_OFF_REASONS[0]);
      setRemarks('');
      setError('');
    }
  }, [isOpen, collateral?.collateralId]);

  const colIdentifier = collateral?.collateralNumber || collateral?.collateralId || '';

  const handleConfirm = () => {
    if (!collateral) return;
    if (!reason.trim()) {
      setError('Please select a reason for waiving off valuation for this collateral.');
      return;
    }
    onConfirmWaiveOff(collateral.collateralId, reason, remarks.trim());
    onClose();
  };

  if (!isOpen || !collateral) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden flex flex-col max-h-[92vh] animate-in fade-in zoom-in-95 duration-200">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-slate-800 text-white flex items-center justify-center shadow-xs">
              <Ban className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-base">Waive Off Collateral Valuation</h3>
              <p className="text-xs text-slate-600 font-medium">
                Security {colIdentifier} · Application {application.id}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-4 overflow-y-auto text-xs">
          {/* Target Collateral Card */}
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
          </div>

          {/* Waive Off Reason */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700">
              Waive Off Reason <span className="text-rose-500">*</span>
            </label>
            <select
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                if (error) setError('');
              }}
              className="w-full text-xs font-medium bg-white border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-slate-500 focus:outline-hidden cursor-pointer"
            >
              {WAIVE_OFF_REASONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          {/* Remarks */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700">
              Approval Reference / Remarks
            </label>
            <textarea
              rows={3}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Optional credit approval note or waiver reference number..."
              className="w-full text-xs font-medium bg-white border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-slate-500 focus:outline-hidden placeholder:text-slate-400"
            />
            {error && <p className="text-rose-600 text-[11px] font-semibold">{error}</p>}
          </div>

          {/* Freeze Policy Notice */}
          <div className="p-3 bg-amber-50/80 border border-amber-200 rounded-xl text-amber-900 text-[11px] flex items-start gap-2">
            <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <p>
              Upon confirming <strong>Waive Off</strong>, this collateral&apos;s status will change to{' '}
              <strong>Waived Off</strong>. Agency assignment, Service Branch reallocation, Reopen, Accept, and View Report actions will be frozen for this collateral.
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
            Cancel
          </button>
          <button
            type="button"
            id="btn-confirm-waive-off-collateral"
            onClick={handleConfirm}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-bold shadow-xs flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Confirm Waive Off</span>
          </button>
        </div>
      </div>
    </div>
  );
};
