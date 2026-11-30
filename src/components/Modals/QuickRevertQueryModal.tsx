import React, { useState } from 'react';
import {
  X,
  RotateCcw,
  AlertCircle,
  MessageSquare,
  Building2,
  HardHat,
  Send,
  User,
  Clock,
} from 'lucide-react';
import { QueryThread, ValuationApplication, UserProfile } from '../../types';

interface QuickRevertQueryModalProps {
  isOpen: boolean;
  onClose: () => void;
  application: ValuationApplication;
  query: QueryThread;
  currentUser?: UserProfile | null;
  onRevertQuery: (appId: string, queryId: string, revertMessage: string) => void;
}

export const QuickRevertQueryModal: React.FC<QuickRevertQueryModalProps> = ({
  isOpen,
  onClose,
  application,
  query,
  currentUser,
  onRevertQuery,
}) => {
  const [revertMessage, setRevertMessage] = useState('');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!revertMessage.trim()) {
      setError('Please enter clarification / revert remarks before submitting.');
      return;
    }

    onRevertQuery(application.id, query.id, revertMessage.trim());
    onClose();
  };

  const agencyName =
    query.vendorName ||
    query.targetVendorName ||
    (application.assignedVendors || []).find((v) => v.parentVendorId === (query.raisingVendorId || query.vendorId))?.agencyName ||
    'Empanelled Valuation Agency';

  const targetCollateral =
    application.collateralsList?.find((c) => c.collateralId === query.collateralId) ||
    application.collaterals?.find((c) => c.collateralId === query.collateralId) ||
    application.collateral;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh] animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-600 text-white flex items-center justify-center shrink-0 shadow-2xs">
              <RotateCcw className="w-4.5 h-4.5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm font-bold text-slate-900">
                  Revert Clarification to Agency
                </h2>
                <span className="font-mono text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300 px-2 py-0.5 rounded">
                  {query.queryNo || query.id}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 font-medium mt-0.5">
                Application: <strong className="text-slate-800">{application.id}</strong> • Borrower: <strong className="text-slate-800">{application.customer.name}</strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 space-y-4 overflow-y-auto flex-1 text-xs">
          {/* Query Summary Context Card */}
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-1.5 font-bold text-slate-900">
                <HardHat className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span>{agencyName}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-200 text-slate-800">
                  {query.category || 'Technical Clarification'}
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                  {query.priority || 'Medium'} Priority
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 text-[11px] text-slate-600">
              <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>Collateral: <strong className="text-slate-800 font-mono">{query.collateralId || targetCollateral?.collateralId || 'COL-101'}</strong> ({targetCollateral?.propertyType || 'Property'})</span>
            </div>
          </div>

          {/* Original Query / Conversation */}
          <div className="space-y-2">
            <span className="font-bold text-slate-700 text-xs flex items-center gap-1.5">
              <MessageSquare className="w-3.5 h-3.5 text-slate-500" />
              <span>Query Trail & Messages</span>
            </span>

            <div className="border border-slate-200 rounded-xl p-3 bg-white space-y-2.5 max-h-48 overflow-y-auto">
              <div className="font-bold text-slate-900 text-xs pb-1 border-b border-slate-100">
                Subject: {query.subject}
              </div>

              {query.messages && query.messages.length > 0 ? (
                query.messages.map((msg, idx) => (
                  <div
                    key={msg.id || idx}
                    className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/80 space-y-1"
                  >
                    <div className="flex items-center justify-between text-[11px] font-semibold text-slate-700">
                      <span className="flex items-center gap-1">
                        <User className="w-3 h-3 text-slate-400" />
                        <span>{msg.sender}</span>
                        <span className="font-normal text-slate-400 text-[10px]">({msg.senderRole})</span>
                      </span>
                      <span className="font-normal text-slate-400 text-[10px]">{msg.timestamp}</span>
                    </div>
                    <p className="text-slate-800 leading-relaxed text-xs">{msg.message}</p>
                  </div>
                ))
              ) : (
                <div className="p-2.5 rounded-lg bg-amber-50/60 border border-amber-200 text-slate-800 text-xs">
                  {query.description || query.subject}
                </div>
              )}
            </div>
          </div>

          {/* Revert Remarks Form */}
          <form id="quick-revert-form" onSubmit={handleSubmit} className="space-y-2">
            <label className="block text-xs font-bold text-slate-800">
              Bank Clarification / Revert Remarks *
            </label>
            <textarea
              rows={4}
              value={revertMessage}
              onChange={(e) => {
                setRevertMessage(e.target.value);
                if (error) setError('');
              }}
              placeholder="Enter specific clarification, document verification details, or site inspection instructions to revert back to the agency..."
              className={`w-full p-3 text-xs border rounded-xl focus:outline-hidden bg-slate-50 leading-relaxed ${
                error
                  ? 'border-rose-400 bg-rose-50/40 text-slate-900'
                  : 'border-slate-300 focus:border-blue-500 text-slate-900'
              }`}
            />
            {error && (
              <p className="text-[11px] text-rose-600 font-semibold flex items-center gap-1">
                <AlertCircle className="w-3 h-3" />
                <span>{error}</span>
              </p>
            )}
          </form>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
          <span className="text-[11px] text-slate-500 flex items-center gap-1">
            <Clock className="w-3 h-3 text-slate-400" />
            <span>Updates query status to <strong>Query Reverted</strong>.</span>
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 border border-slate-300 text-slate-700 hover:bg-slate-200 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="quick-revert-form"
              className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shadow-2xs transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Submit Revert</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
