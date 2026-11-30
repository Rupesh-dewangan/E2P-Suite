import React, { useState, useEffect } from 'react';
import { X, AlertCircle } from 'lucide-react';
import {
  ValuationApplication,
  FiApplication,
  BankBranch,
  UserProfile,
  CollateralEntry,
} from '../../types';

interface AssignServiceBranchModalProps {
  isOpen: boolean;
  onClose: () => void;
  application: ValuationApplication | FiApplication | null;
  targetCollateral?: CollateralEntry | null;
  branches: BankBranch[];
  currentUser?: UserProfile | null;
  onUpdateServiceBranch: (
    appId: string,
    serviceBranchCode: string,
    serviceBranchName: string,
    reason: string,
    remarks?: string,
    collateralId?: string
  ) => void;
}

const ROUTING_REASONS = [
  'Collateral property located outside origin branch geographic jurisdiction',
  'Local technical valuer empanelment required in property city/zone',
  'Borrower applied at Central/Corporate sourcing desk, collateral in regional branch',
  'Specialized asset valuation requirement (Commercial / Industrial / APF)',
  'Operational re-routing under Credit Risk Desk directive',
];

export const AssignServiceBranchModal: React.FC<AssignServiceBranchModalProps> = ({
  isOpen,
  onClose,
  application,
  targetCollateral,
  branches,
  onUpdateServiceBranch,
}) => {
  const isFiCase = Boolean(application && 'borrowers' in application);
  const valApp = !isFiCase ? (application as ValuationApplication | null) : null;
  const fiApp = isFiCase ? (application as FiApplication | null) : null;

  const originBranchCode =
    fiApp?.branchCode || valApp?.branchCode || valApp?.loan?.branchCode || 'BLR-HSR';
  const originBranch =
    (branches || []).find((b) => b.branchCode === originBranchCode) || {
      branchCode: originBranchCode,
      branchName:
        fiApp?.branchName || valApp?.branchName || valApp?.loan?.branchName || 'Bengaluru - HSR Layout',
      city: fiApp?.branchCity || 'Bengaluru',
      state: 'Karnataka',
    };

  const currentServiceBranchCode =
    targetCollateral?.serviceBranchCode || application?.serviceBranchCode || originBranchCode;

  const currentRoutingReason =
    targetCollateral?.serviceBranchRoutingReason ||
    application?.serviceBranchRoutingReason ||
    ROUTING_REASONS[0];

  const [selectedBranchCode, setSelectedBranchCode] = useState<string>(currentServiceBranchCode);
  const [selectedReason, setSelectedReason] = useState<string>(currentRoutingReason);
  const [customRemarks, setCustomRemarks] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');

  useEffect(() => {
    if (isOpen && application) {
      setSelectedBranchCode(currentServiceBranchCode);
      setSelectedReason(currentRoutingReason);
      setCustomRemarks('');
      setErrorMsg('');
    }
  }, [
    isOpen,
    application?.id,
    targetCollateral?.collateralId,
    currentServiceBranchCode,
    currentRoutingReason,
  ]);

  const activeBranches = branches.filter((b) => (b.status ?? 'ACTIVE') === 'ACTIVE');

  const primaryFiAddr = fiApp?.borrowers?.[0]?.addresses?.[0];
  const locationAddress = isFiCase
    ? primaryFiAddr?.addressLine || 'Primary Borrower Address'
    : targetCollateral?.propertyAddress || valApp?.collateral?.propertyAddress || 'Collateral Address';
  const locationCity = isFiCase
    ? primaryFiAddr?.city || fiApp?.branchCity || ''
    : targetCollateral?.city || valApp?.collateral?.city || '';
  const locationState = isFiCase
    ? primaryFiAddr?.state || ''
    : targetCollateral?.state || valApp?.collateral?.state || '';
  const locationPin = isFiCase
    ? primaryFiAddr?.pinCode || ''
    : targetCollateral?.pinCode || valApp?.collateral?.pinCode || '';

  // Suggest a cross-location branch only when property/verification city differs from origin branch city
  const isDifferentCity =
    Boolean(locationCity) &&
    Boolean(originBranch.city) &&
    locationCity.trim().toLowerCase() !== originBranch.city.trim().toLowerCase();

  const suggestedBranch = isDifferentCity
    ? activeBranches.find(
        (b) =>
          b.branchCode !== originBranchCode &&
          (b.city?.toLowerCase() === locationCity.trim().toLowerCase() ||
            b.branchName?.toLowerCase().includes(locationCity.trim().toLowerCase()))
      )
    : undefined;

  const selectedBranchObj = branches.find((b) => b.branchCode === selectedBranchCode);
  const isCrossBranch = selectedBranchCode !== originBranchCode;
  const isCurrentCrossBranch = targetCollateral
    ? Boolean(targetCollateral.isCrossBranchService) ||
      currentServiceBranchCode.toLowerCase() !== originBranchCode.toLowerCase()
    : Boolean(application?.isCrossBranchService);

  const handleSave = () => {
    if (!application) return;
    if (!selectedBranchCode) {
      setErrorMsg('Please select a target servicing branch.');
      return;
    }
    if (isCrossBranch && !selectedReason.trim()) {
      setErrorMsg('Please select a routing reason.');
      return;
    }

    const branchName =
      selectedBranchObj?.branchName ||
      branches.find((b) => b.branchCode === selectedBranchCode)?.branchName ||
      selectedBranchCode;

    onUpdateServiceBranch(
      application.id,
      selectedBranchCode,
      branchName,
      isCrossBranch ? selectedReason : 'Application Sourcing Branch servicing collateral locally',
      customRemarks.trim() || undefined,
      targetCollateral?.collateralId
    );

    onClose();
  };

  const handleResetToOrigin = () => {
    if (!application) return;
    onUpdateServiceBranch(
      application.id,
      originBranch.branchCode,
      originBranch.branchName,
      'Reverted to origin sourcing branch for local servicing',
      'Cross-location servicing cancelled. Reverted to origin branch.',
      targetCollateral?.collateralId
    );
    onClose();
  };

  if (!isOpen || !application) return null;

  const colIdentifier = targetCollateral?.collateralNumber || targetCollateral?.collateralId;
  const locationMeta = [
    locationCity && locationState ? `${locationCity}, ${locationState}` : locationCity || locationState,
    locationPin ? locationPin : '',
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[2px] animate-in fade-in duration-150">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="service-branch-modal-title"
        className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        {/* Minimal Light Header (inline with portal template) */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-start justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <h3
              id="service-branch-modal-title"
              className="text-sm font-semibold text-slate-900 tracking-tight"
            >
              {targetCollateral ? 'Reallocate Service Branch' : 'Service Branch Routing'}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5 truncate tabular-nums">
              {targetCollateral ? (
                <>
                  <span className="font-mono font-medium text-slate-700">{colIdentifier}</span>
                  {targetCollateral.propertyType ? ` · ${targetCollateral.propertyType}` : ''}
                  {' · '}
                  <span className="font-mono">{application.id}</span>
                </>
              ) : (
                <>
                  Application <span className="font-mono font-medium text-slate-700">{application.id}</span>
                  {fiApp?.loanAppNo || valApp?.loan?.loanAppNo
                    ? ` · ${fiApp?.loanAppNo || valApp?.loan?.loanAppNo}`
                    : ''}
                </>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 -mr-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Clean Single-Surface Body */}
        <div className="px-5 py-4 overflow-y-auto space-y-4">
          {/* Flat 2-Column Context Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-4 border-b border-slate-100">
            <div className="min-w-0">
              <div className="text-[11px] font-medium text-slate-500">Origin Branch</div>
              <div className="text-xs font-semibold text-slate-900 mt-0.5 truncate">
                {originBranch.branchName}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5 truncate tabular-nums">
                <span className="font-mono">{originBranch.branchCode}</span>
                {originBranch.city ? ` · ${originBranch.city}` : ''}
                {originBranch.state ? `, ${originBranch.state}` : ''}
              </div>
            </div>

            <div className="min-w-0">
              <div className="text-[11px] font-medium text-slate-500">
                {isFiCase ? 'Verification Location' : 'Property Location'}
              </div>
              <div
                className="text-xs font-semibold text-slate-900 mt-0.5 truncate"
                title={locationAddress}
              >
                {locationAddress}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5 truncate tabular-nums">
                {locationMeta || 'Location on file'}
              </div>
            </div>
          </div>

          {/* Subtle Inline Suggestion (only when cross-city match differs from current selection) */}
          {suggestedBranch && suggestedBranch.branchCode !== selectedBranchCode && (
            <div className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs">
              <span className="text-slate-600 truncate">
                Suggested for <span className="font-medium text-slate-800">{locationCity}</span>:{' '}
                <span className="font-semibold text-slate-900">
                  {suggestedBranch.branchName} ({suggestedBranch.branchCode})
                </span>
              </span>
              <button
                type="button"
                onClick={() => {
                  setSelectedBranchCode(suggestedBranch.branchCode);
                  setErrorMsg('');
                }}
                className="text-xs font-semibold text-blue-600 hover:text-blue-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Apply
              </button>
            </div>
          )}

          {/* Target Servicing Branch */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="target-service-branch-select"
                className="text-xs font-medium text-slate-700"
              >
                Target Servicing Branch <span className="text-rose-500">*</span>
              </label>
              <span
                className={`text-[11px] font-medium ${
                  isCrossBranch ? 'text-blue-600' : 'text-slate-400'
                }`}
              >
                {isCrossBranch ? 'Cross-branch' : 'Origin branch'}
              </span>
            </div>
            <select
              id="target-service-branch-select"
              value={selectedBranchCode}
              onChange={(e) => {
                setSelectedBranchCode(e.target.value);
                setErrorMsg('');
              }}
              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-900 focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 transition-colors cursor-pointer"
            >
              <optgroup label="Origin Branch">
                <option value={originBranch.branchCode}>
                  {originBranch.branchName} ({originBranch.branchCode})
                </option>
              </optgroup>
              <optgroup label="Other Active Branches">
                {activeBranches
                  .filter((b) => b.branchCode !== originBranch.branchCode)
                  .map((b) => (
                    <option key={b.branchCode} value={b.branchCode}>
                      {b.branchName} ({b.branchCode}) — {b.city}
                    </option>
                  ))}
              </optgroup>
            </select>
            <p className="text-[11px] text-slate-500">
              {isFiCase
                ? 'Governs FI agency allocation, investigation coordination, and invoicing.'
                : 'Governs agency allocation, inspection coordination, and invoicing for this collateral.'}
            </p>
          </div>

          {/* Cross-Branch Justification Fields */}
          {isCrossBranch && (
            <div className="pt-4 border-t border-slate-100 space-y-3.5 animate-in fade-in duration-150">
              <div className="space-y-1.5">
                <label
                  htmlFor="routing-reason-select"
                  className="block text-xs font-medium text-slate-700"
                >
                  Routing Reason <span className="text-rose-500">*</span>
                </label>
                <select
                  id="routing-reason-select"
                  value={selectedReason}
                  onChange={(e) => {
                    setSelectedReason(e.target.value);
                    setErrorMsg('');
                  }}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-900 focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 transition-colors cursor-pointer"
                >
                  {ROUTING_REASONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="routing-remarks-input"
                  className="block text-xs font-medium text-slate-700"
                >
                  Instructions / Remarks{' '}
                  <span className="font-normal text-slate-400">(Optional)</span>
                </label>
                <textarea
                  id="routing-remarks-input"
                  rows={2}
                  value={customRemarks}
                  onChange={(e) => setCustomRemarks(e.target.value)}
                  placeholder={
                    isFiCase
                      ? 'Add operational notes for the receiving FI servicing desk...'
                      : 'Add operational notes for the receiving servicing branch...'
                  }
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 transition-colors resize-none"
                />
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}
        </div>

        {/* Clean Minimal Footer */}
        <div className="px-5 py-3.5 bg-slate-50/70 border-t border-slate-200 flex items-center justify-between gap-3 shrink-0">
          <div>
            {isCurrentCrossBranch && (
              <button
                type="button"
                onClick={handleResetToOrigin}
                className="text-xs font-medium text-slate-500 hover:text-slate-900 transition-colors cursor-pointer whitespace-nowrap"
              >
                Revert to Origin ({originBranch.branchCode})
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 text-xs font-medium text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 hover:text-slate-900 transition-colors cursor-pointer whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              {isCrossBranch ? 'Save & Reallocate' : 'Save Branch'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
