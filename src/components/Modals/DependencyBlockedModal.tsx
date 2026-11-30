import React from 'react';
import { AlertTriangle, X, ShieldAlert, Ban, Layers } from 'lucide-react';
import { DeactivationValidationResult } from '../../utils/masterValidation';

interface DependencyBlockedModalProps {
  isOpen: boolean;
  onClose: () => void;
  validationResult: DeactivationValidationResult | null;
}

export const DependencyBlockedModal: React.FC<DependencyBlockedModalProps> = ({
  isOpen,
  onClose,
  validationResult,
}) => {
  if (!isOpen || !validationResult) return null;

  const { itemType, itemName, itemCode, reason, dependencies } = validationResult;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white w-full max-w-lg rounded-xl border border-slate-200 shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
        {/* Sticky Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0 bg-white">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center shrink-0">
              <Ban className="w-4.5 h-4.5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-bold text-slate-900 leading-tight truncate">
                Cannot Mark {itemType} as Inactive
              </h3>
              <p className="text-xs text-slate-500 mt-0.5 truncate">
                Validation Blocked &middot; <span className="font-mono font-semibold text-slate-700">{itemCode}</span> &middot; {itemName}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {/* Main warning banner */}
          <div className="px-4 py-3 bg-rose-50 border border-rose-200 rounded-lg flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <p className="text-xs text-rose-800 leading-relaxed">
              {reason ||
                `This record cannot be decommissioned or marked inactive because active operational records depend on it.`}
            </p>
          </div>

          {/* Breakdown of active dependencies */}
          <div>
            <h4 className="text-xs font-semibold text-slate-700 mb-2 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-slate-500" />
              <span>Active Underlying Dependencies ({dependencies.reduce((acc, d) => acc + d.count, 0)})</span>
            </h4>

            <div className="space-y-2.5 max-h-56 overflow-y-auto">
              {dependencies.map((group, idx) => (
                <div
                  key={idx}
                  className="bg-slate-50 p-3 rounded-lg border border-slate-200 space-y-2"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800">
                      {group.type}
                    </span>
                    <span className="font-mono font-semibold text-rose-700 bg-rose-50 px-2 py-0.5 rounded text-[11px] border border-rose-200">
                      {group.count} Active
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {(group.items || []).slice(0, 6).map((item, itemIdx) => (
                      <span
                        key={itemIdx}
                        className="text-[11px] font-medium bg-white text-slate-700 px-2 py-1 rounded border border-slate-200"
                      >
                        {item}
                      </span>
                    ))}
                    {(group.items || []).length > 6 && (
                      <span className="text-[11px] font-medium text-slate-500 px-2 py-1 bg-slate-100 rounded border border-slate-200">
                        +{group.items.length - 6} more
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Action guidance box */}
          <div className="px-4 py-3 bg-amber-50 border border-amber-200 rounded-lg">
            <div className="flex items-start gap-2.5">
              <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div className="text-xs text-amber-900 leading-relaxed">
                <strong className="font-semibold">Resolution Step:</strong> To deactivate this {itemType.toLowerCase()}, first
                reassign or mark as inactive all underlying active records listed above.
              </div>
            </div>
          </div>
        </div>

        {/* Sticky Footer */}
        <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs transition-colors cursor-pointer"
          >
            Understood
          </button>
        </div>
      </div>
    </div>
  );
};
