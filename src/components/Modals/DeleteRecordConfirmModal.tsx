import React from 'react';
import { Trash2, AlertTriangle, X, ShieldAlert } from 'lucide-react';
import { ValuationApplication } from '../../types';

interface DeleteRecordConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  application: ValuationApplication | null;
  onConfirmDelete: (appId: string) => void;
}

export const DeleteRecordConfirmModal: React.FC<DeleteRecordConfirmModalProps> = ({
  isOpen,
  onClose,
  application,
  onConfirmDelete,
}) => {
  if (!isOpen || !application) return null;

  const fmv = application.collateral?.financials?.fairMarketValue || 0;
  const loanAmt = application.loan?.sanctionedAmount || application.loan?.requestedAmount || 0;

  return (
    <div
      id="modal-delete-record-confirm"
      className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-rose-200 overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-6 py-4 border-b border-rose-100 flex items-center justify-between bg-rose-50/70">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-100 border border-rose-300 flex items-center justify-center text-rose-600">
              <Trash2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-rose-900">Remove Valuation Record</h3>
              <p className="text-xs text-rose-700">Bank Administrator Authorization</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          <div className="bg-rose-50 border border-rose-200 rounded-xl p-3.5 flex items-start gap-2.5 text-rose-900 text-xs">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Permanent Deletion Warning</p>
              <p className="text-rose-800 mt-0.5">
                You are about to permanently remove this valuation application from the bank portal and cloud database.
              </p>
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-500 font-medium">Application ID</span>
              <span className="font-mono font-bold text-slate-800">{application.id}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500 font-medium">Borrower</span>
              <span className="font-semibold text-slate-800">{application.customer?.name}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500 font-medium">Collateral ID</span>
              <span className="font-mono text-slate-700">{application.collateralId || 'COL-001'}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500 font-medium">Branch</span>
              <span className="text-slate-700">{application.loan?.branchName || application.branchName}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500 font-medium">Facility Amount</span>
              <span className="font-bold text-slate-900">₹{loanAmt.toLocaleString('en-IN')}</span>
            </div>
          </div>

          <p className="text-xs text-slate-500">
            Are you sure you want to proceed with deleting this record?
          </p>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 font-semibold text-xs transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            id="btn-confirm-delete-record"
            type="button"
            onClick={() => {
              onConfirmDelete(application.id);
              onClose();
            }}
            className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete Valuation Record</span>
          </button>
        </div>
      </div>
    </div>
  );
};
