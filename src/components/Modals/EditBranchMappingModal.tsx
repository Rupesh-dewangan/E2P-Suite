import React, { useState } from 'react';
import { X, GitBranch, ShieldCheck, MapPin, Check } from 'lucide-react';
import { BankBranch, ParentVendor } from '../../types';

interface EditBranchMappingModalProps {
  parentVendor: ParentVendor | null;
  branches: BankBranch[];
  isOpen: boolean;
  onClose: () => void;
  onSave: (parentVendorId: string, updatedBranches: string[]) => void;
}

export const EditBranchMappingModal: React.FC<EditBranchMappingModalProps> = ({
  parentVendor,
  branches,
  isOpen,
  onClose,
  onSave,
}) => {
  const activeBranches = (branches || []).filter((b) => (b.status ?? 'ACTIVE') === 'ACTIVE');

  const [selectedBranches, setSelectedBranches] = useState<string[]>(
    (parentVendor?.mappedBranchCodes || []).filter((c) =>
      activeBranches.some((b) => b.branchCode === c)
    )
  );

  const toggleBranch = (bCode: string) => {
    if (selectedBranches.includes(bCode)) {
      setSelectedBranches(selectedBranches.filter((c) => c !== bCode));
    } else {
      setSelectedBranches([...selectedBranches, bCode]);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!parentVendor || selectedBranches.length === 0) return;
    onSave(parentVendor.parentVendorId, selectedBranches);
    onClose();
  };

  if (!isOpen || !parentVendor) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white w-full max-w-lg rounded-xl border border-slate-200 shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
        {/* Sticky Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0 bg-white">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
              <GitBranch className="w-4.5 h-4.5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-bold text-slate-900 leading-tight truncate">
                Edit Branch Jurisdictions
              </h3>
              <p className="text-xs text-slate-500 mt-0.5 truncate">
                Vendor: <strong className="font-semibold text-slate-700">{parentVendor.agencyName}</strong> ({parentVendor.parentVendorId})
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
        <form id="edit-branch-mapping-form" onSubmit={handleSave} className="flex-1 overflow-y-auto p-6 space-y-4">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-slate-700">
                Select Authorized Branch Mappings
              </label>
              <span className="text-xs text-blue-600 font-semibold">
                {selectedBranches.length} Selected
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mb-3">
              Only loan officers at selected branches will see this vendor during valuation request dispatch.
            </p>

            <div className="space-y-2 max-h-64 overflow-y-auto p-2.5 bg-slate-50 border border-slate-200 rounded-lg">
              {activeBranches.map((branch) => {
                const isSelected = selectedBranches.includes(branch.branchCode);
                return (
                  <div
                    key={branch.branchCode}
                    onClick={() => toggleBranch(branch.branchCode)}
                    className={`p-3 rounded-lg border text-xs flex items-center justify-between cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-blue-50 border-blue-300 text-slate-900 font-semibold'
                        : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <MapPin className={`w-4 h-4 shrink-0 ${isSelected ? 'text-blue-600' : 'text-slate-400'}`} />
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-900 truncate">{branch.branchName}</p>
                        <p className="text-[11px] text-slate-500 truncate">{branch.city} &middot; {branch.region}</p>
                      </div>
                    </div>
                    {isSelected && <Check className="w-4 h-4 text-blue-600 shrink-0" />}
                  </div>
                );
              })}
            </div>
          </div>
        </form>

        {/* Sticky Footer */}
        <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="edit-branch-mapping-form"
            disabled={selectedBranches.length === 0}
            className="px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg shadow-xs transition-colors cursor-pointer inline-flex items-center gap-1.5"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Save Branch Authorizations</span>
          </button>
        </div>
      </div>
    </div>
  );
};
