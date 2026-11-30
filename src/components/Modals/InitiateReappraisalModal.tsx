import React, { useState, useMemo } from 'react';
import {
  X,
  RefreshCw,
  AlertCircle,
  Building2,
  FileCheck2,
  Layers,
  ChevronRight,
  Sparkles,
  ShieldAlert,
  Users,
  Lock,
  Info,
  CheckCircle2,
} from 'lucide-react';
import { ValuationApplication, ParentVendor } from '../../types';
import { isValuerAgency } from '../../utils/tariffHelpers';

interface InitiateReappraisalModalProps {
  application: ValuationApplication;
  applications?: ValuationApplication[];
  empanelledVendors?: ParentVendor[];
  isOpen: boolean;
  onClose: () => void;
  isDisbursed?: boolean;
  onSubmit: (params: {
    purpose: string;
    trancheNumber: string;
    trancheDisbursementAmount?: number;
    constructionMilestone: string;
    targetCollateralId: string;
    targetVendorId?: string;
    targetVendorName?: string;
    remarks: string;
  }) => void;
}

export const REAPPRAISAL_PURPOSES = [
  {
    id: 'Subsequent Tranche Disbursement',
    title: 'Subsequent Tranche Disbursement',
    badge: 'Construction Tranche',
    description:
      'Verification of construction progress and stage-wise completion before releasing the next loan installment.',
    icon: Building2,
    color: 'text-blue-600 bg-blue-50 border-blue-200',
    defaultTranche: 'Subsequent 1',
  },
  {
    id: 'NPA Case / Distressed Asset Appraisal',
    title: 'NPA Case / Distressed Asset Recovery',
    badge: 'Stress & Recovery',
    description:
      'Distress appraisal for loan accounts classified under SMA / NPA or facing SARFAESI recovery proceedings to ascertain reserve auction value.',
    icon: ShieldAlert,
    color: 'text-rose-600 bg-rose-50 border-rose-200',
    defaultTranche: 'NPA 1',
  },
  {
    id: 'Credit Review / Annual Review',
    title: 'Credit Review / Annual Review',
    badge: 'Credit & Statutory Review',
    description:
      'Statutory periodic collateral review mandated by RBI and credit policy for live accounts over specific exposure thresholds or annual limit renewals.',
    icon: FileCheck2,
    color: 'text-amber-600 bg-amber-50 border-amber-200',
    defaultTranche: 'Review 1',
  },
  {
    id: 'Collateral Enhancement / Top-up Facility',
    title: 'Collateral Enhancement / Top-up Loan',
    badge: 'Credit Top-up',
    description:
      'Re-assessment of market value for additional credit facilities, line enhancement, or LAP top-up loans.',
    icon: Layers,
    color: 'text-purple-600 bg-purple-50 border-purple-200',
    defaultTranche: 'Subsequent 1',
  },
];

export const InitiateReappraisalModal: React.FC<InitiateReappraisalModalProps> = ({
  application,
  applications = [],
  empanelledVendors = [],
  isOpen,
  onClose,
  onSubmit,
}) => {
  const [selectedPurpose, setSelectedPurpose] = useState(REAPPRAISAL_PURPOSES[0].id);
  const [trancheNumber, setTrancheNumber] = useState(REAPPRAISAL_PURPOSES[0].defaultTranche);
  const [trancheAmount, setTrancheAmount] = useState<number | ''>(2500000);
  const [constructionMilestone, setConstructionMilestone] = useState(
    'Ground + 3 Floors structural framing completed. Brickwork and electrical conduit work underway.'
  );
  const [targetCollateralId, setTargetCollateralId] = useState<string>(
    application.collateralId || 'COL-001'
  );
  const [selectedVendorId, setSelectedVendorId] = useState<string>('UNASSIGNED');
  const [remarks, setRemarks] = useState(
    'Physical inspection required to assess stage-wise completion percentage against approved architectural schedule before releasing subsequent tranche.'
  );

  const previousAcceptedVal =
    application?.collateral?.financials?.fairMarketValue ||
    application?.assignedVendors?.[0]?.valuationAssessment?.fairMarketValue ||
    18500000;

  const collateralsList = application?.collateralsList || [
    {
      collateralId: application?.collateralId || 'COL-001',
      propertyType: application?.collateral?.propertyType || 'Residential Apartment',
      propertyAddress: application?.collateral?.propertyAddress || '',
      city: application?.collateral?.city || '',
      assignedVendors: application?.assignedVendors,
    },
  ];

  // Available vendor agencies (from empanelled vendors or current application's assigned vendors)
  const availableVendors = useMemo(() => {
    const map = new Map<string, { id: string; name: string; contact?: string }>();
    (empanelledVendors || []).filter((v) => isValuerAgency(v)).forEach((v) => {
      map.set(v.parentVendorId, {
        id: v.parentVendorId,
        name: v.agencyName,
        contact: v.contactPerson,
      });
    });
    (application.assignedVendors || []).forEach((v) => {
      if (v.parentVendorId && !map.has(v.parentVendorId)) {
        map.set(v.parentVendorId, {
          id: v.parentVendorId,
          name: v.agencyName || v.vendorName,
          contact: v.valuerName,
        });
      }
    });
    return Array.from(map.values());
  }, [empanelledVendors, application.assignedVendors]);

  // Identify all agencies already engaged in Initial Sanction or Previous Tranches (Anti-Duplicate Check)
  const previousEngagedVendors = useMemo(() => {
    const map = new Map<string, { role: string; tranche: string }>();

    // 1. Current application assigned vendors (Initial Sanction)
    (application.assignedVendors || []).forEach((v) => {
      if (v.parentVendorId) {
        map.set(v.parentVendorId, {
          role: 'Initial Sanction Initiation',
          tranche: application.trancheNumber || 'Initial Sanction',
        });
      }
    });
    if (application.vendor?.parentVendorId && application.vendor.parentVendorId !== 'PENDING') {
      map.set(application.vendor.parentVendorId, {
        role: 'Initial Sanction Initiation',
        tranche: application.trancheNumber || 'Initial Sanction',
      });
    }

    // 2. Previous initiations
    (application.previousInitiations || []).forEach((prev) => {
      (prev.assignedVendors || []).forEach((v) => {
        if (v.parentVendorId) {
          map.set(v.parentVendorId, {
            role: prev.initiationPurpose || 'Previous Tranche',
            tranche: prev.trancheNumber || 'Prior Tranche',
          });
        }
      });
    });

    // 3. Parent application if referenced by previousAcceptedRequestId
    if (application.previousAcceptedRequestId) {
      const parent = applications.find((a) => a.id === application.previousAcceptedRequestId);
      (parent?.assignedVendors || []).forEach((v) => {
        if (v.parentVendorId) {
          map.set(v.parentVendorId, {
            role: 'Initial Sanction Initiation',
            tranche: parent.trancheNumber || 'Initial Sanction',
          });
        }
      });
      if (parent?.vendor?.parentVendorId && parent.vendor.parentVendorId !== 'PENDING') {
        map.set(parent.vendor.parentVendorId, {
          role: 'Initial Sanction Initiation',
          tranche: parent.trancheNumber || 'Initial Sanction',
        });
      }
    }

    return map;
  }, [application, applications]);

  // Determine active subsequent requests across all applications
  const activeSubsequentRequests = useMemo(() => {
    return (applications || []).filter(
      (a) =>
        a.requestType === 'SUBSEQUENT' &&
        a.currentStage !== 'COMPLETED'
    );
  }, [applications]);

  // Active subsequent requests on the selected target collateral
  const activeRequestsForCollateral = useMemo(() => {
    return activeSubsequentRequests.filter((a) => {
      if (targetCollateralId === 'ALL') return true;
      return (
        a.collateralId === targetCollateralId ||
        a.collateralsList?.some((c) => c.collateralId === targetCollateralId)
      );
    });
  }, [activeSubsequentRequests, targetCollateralId]);

  // Selected vendor name
  const selectedVendorObj = availableVendors.find((v) => v.id === selectedVendorId);
  const selectedVendorName = selectedVendorObj?.name || '';

  // Check if selected vendor is duplicate from Initial Sanction or Previous Tranches
  const isSelectedVendorDuplicate = useMemo(() => {
    if (!selectedVendorId || selectedVendorId === 'UNASSIGNED') return false;
    return previousEngagedVendors.has(selectedVendorId);
  }, [selectedVendorId, previousEngagedVendors]);

  const duplicateEngagedInfo = selectedVendorId ? previousEngagedVendors.get(selectedVendorId) : null;

  // Check conflict: Only 1 subsequent valuation request can be active at a time for a particular collateral and vendor
  const conflictingActiveRequest = useMemo(() => {
    if (!selectedVendorId || selectedVendorId === 'UNASSIGNED') return null;

    return activeRequestsForCollateral.find((a) => {
      const hasVendor =
        a.assignedVendors?.some(
          (v) =>
            v.parentVendorId === selectedVendorId ||
            (v.agencyName && v.agencyName.toLowerCase() === selectedVendorName.toLowerCase()) ||
            (v.vendorName && v.vendorName.toLowerCase() === selectedVendorName.toLowerCase())
        ) ||
        a.vendor?.parentVendorId === selectedVendorId ||
        (a.vendor?.agencyName && a.vendor?.agencyName.toLowerCase() === selectedVendorName.toLowerCase());

      return Boolean(hasVendor);
    });
  }, [activeRequestsForCollateral, selectedVendorId, selectedVendorName]);

  const handlePurposeSelect = (purposeId: string) => {
    setSelectedPurpose(purposeId);
    const purposeObj = REAPPRAISAL_PURPOSES.find((p) => p.id === purposeId);
    if (purposeObj) {
      const existingBunches = [
        application.trancheNumber,
        ...(application.previousInitiations || []).map((p) => p.trancheNumber),
      ].filter(Boolean) as string[];

      let defaultVal = purposeObj.defaultTranche;
      if (purposeId.includes('NPA')) {
        const npaCount = existingBunches.filter((b) => b.toLowerCase().includes('npa')).length;
        defaultVal = `NPA ${npaCount + 1}`;
      } else if (
        purposeId.includes('Subsequent') ||
        purposeId.includes('Tranche') ||
        purposeId.includes('Top-up')
      ) {
        const subCount = existingBunches.filter(
          (b) =>
            b.toLowerCase().includes('subsequent') ||
            b.toLowerCase().includes('subsquent') ||
            b.toLowerCase().includes('tranche #2') ||
            b.toLowerCase().includes('tranche #3')
        ).length;
        defaultVal = `Subsequent ${subCount + 1}`;
      }

      setTrancheNumber(defaultVal);
      if (purposeId.includes('NPA')) {
        setConstructionMilestone('Asset subject to recovery review. Ascertain distress realisable value.');
        setRemarks('Ascertain current physical possession status, distress value, and marketability for recovery.');
      } else if (purposeId.includes('Annual')) {
        setConstructionMilestone('Completed and occupied property.');
        setRemarks('Periodic 3-year statutory collateral revaluation under Bank Credit Policy.');
      } else {
        setConstructionMilestone('Ground + 3 Floors structural framing completed. Brickwork underway.');
        setRemarks('Physical inspection required to assess stage-wise completion percentage.');
      }
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (conflictingActiveRequest || isSelectedVendorDuplicate) return;

    onSubmit({
      purpose: selectedPurpose,
      trancheNumber: trancheNumber.trim() || 'Subsequent 1',
      trancheDisbursementAmount: typeof trancheAmount === 'number' ? trancheAmount : undefined,
      constructionMilestone: constructionMilestone.trim(),
      targetCollateralId,
      targetVendorId: selectedVendorId !== 'UNASSIGNED' ? selectedVendorId : undefined,
      targetVendorName: selectedVendorName || undefined,
      remarks: remarks.trim(),
    });
  };

  if (!isOpen || !application) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-2xl w-full border border-slate-200 shadow-2xl overflow-hidden my-6 animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-xs">
              <RefreshCw className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-900">
                  Initiate Valuation Request for Reappraisal
                </h3>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Subsequent tranche disbursement, NPA distress assessment, or periodic portfolio review
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleFormSubmit} className="p-6 space-y-5">
          {/* Summary Banner of Current Disbursed Application */}
          <div className="bg-slate-50 rounded-xl p-4 border border-slate-200/80 text-xs">
            <div className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 mb-2">
              Parent Loan & Collateral Context
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <span className="text-slate-500 block text-[11px]">Application No.</span>
                <span className="font-bold text-slate-900 font-mono">{application.id}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[11px]">Customer</span>
                <span className="font-bold text-slate-900 truncate block">{application.customer.name}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[11px]">Sanctioned Loan</span>
                <span className="font-bold text-slate-900">
                  ₹{(application.loan.sanctionedAmount || application.loan.requestedAmount).toLocaleString('en-IN')}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block text-[11px]">Previous Accepted FMV</span>
                <span className="font-bold text-emerald-700">
                  ₹{previousAcceptedVal.toLocaleString('en-IN')}
                </span>
              </div>
            </div>
          </div>

          {/* 1. Purpose Selector */}
          <div>
            <label className="block text-xs font-bold text-slate-800 mb-2">
              Select Reappraisal Purpose / Case Type <span className="text-rose-500">*</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {REAPPRAISAL_PURPOSES.map((purpose) => {
                const Icon = purpose.icon;
                const isSelected = selectedPurpose === purpose.id;
                return (
                  <button
                    key={purpose.id}
                    type="button"
                    onClick={() => handlePurposeSelect(purpose.id)}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-start gap-3 ${
                      isSelected
                        ? 'border-indigo-600 bg-indigo-50/50 ring-2 ring-indigo-500/20 shadow-xs'
                        : 'border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50/60'
                    }`}
                  >
                    <div
                      className={`w-7 h-7 rounded-lg shrink-0 flex items-center justify-center text-xs border ${purpose.color}`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-xs text-slate-900">{purpose.title}</span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                        {purpose.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Identifier & Tranche Amount */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Valuation Request Bunch Identifier <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={trancheNumber}
                onChange={(e) => setTrancheNumber(e.target.value)}
                placeholder="e.g. Subsequent 1, Subsequent 2, NPA 1"
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-semibold text-slate-900 focus:outline-hidden focus:border-indigo-500 focus:bg-white"
              />
              <span className="text-[10px] text-slate-400 mt-0.5 block">
                Valuation Request bunch tags the cycle (Initial Sanction, Subsequent 1, Subsequent 2, NPA 1, etc.)
              </span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Target Tranche Amount (₹)
              </label>
              <input
                type="number"
                value={trancheAmount}
                onChange={(e) => setTrancheAmount(e.target.value === '' ? '' : Number(e.target.value))}
                placeholder="e.g. 2500000"
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-semibold text-slate-900 focus:outline-hidden focus:border-indigo-500 focus:bg-white"
              />
              <span className="text-[10px] text-slate-400 mt-0.5 block">
                Applicable tranche amount pending subsequent release
              </span>
            </div>
          </div>

          {/* 3. Target Collateral */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Target Collateral Security <span className="text-rose-500">*</span>
            </label>
            <select
              value={targetCollateralId}
              onChange={(e) => setTargetCollateralId(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-medium text-slate-900 focus:outline-hidden focus:border-indigo-500 focus:bg-white"
            >
              {collateralsList.map((col) => (
                <option key={col.collateralId} value={col.collateralId}>
                  {col.collateralId} — {col.propertyType} ({col.city}) - {col.propertyAddress}
                </option>
              ))}
              <option value="ALL">All Collaterals Listed in Loan Account</option>
            </select>
          </div>

          {/* 4. Assigned Valuer Agency (Single Active Request Per Collateral & Vendor Enforced) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold text-slate-700">
                Assigned Valuer Agency for Subsequent Request
              </label>
              <span className="text-[10px] text-slate-400 font-medium">
                Mandate Policy: Max 1 Active Request / Vendor
              </span>
            </div>

            <select
              value={selectedVendorId}
              onChange={(e) => setSelectedVendorId(e.target.value)}
              className={`w-full bg-slate-50 border rounded-lg px-3 py-2 text-xs font-medium text-slate-900 focus:outline-hidden focus:border-indigo-500 focus:bg-white ${
                isSelectedVendorDuplicate ? 'border-rose-400 ring-1 ring-rose-300' : 'border-slate-200'
              }`}
            >
              <option value="UNASSIGNED">Unassigned (Allocate Valuer Later at Workflow Stage)</option>
              {availableVendors.map((v) => {
                const isEngagedPreviously = previousEngagedVendors.has(v.id);
                const engagedMeta = previousEngagedVendors.get(v.id);

                // Check if this vendor has an active subsequent request for the selected collateral
                const hasActiveForThisVendor = activeRequestsForCollateral.some((a) => {
                  return (
                    a.assignedVendors?.some(
                      (asg) =>
                        asg.parentVendorId === v.id ||
                        (asg.agencyName && asg.agencyName.toLowerCase() === v.name.toLowerCase()) ||
                        (asg.vendorName && asg.vendorName.toLowerCase() === v.name.toLowerCase())
                    ) ||
                    a.vendor?.parentVendorId === v.id ||
                    (a.vendor?.agencyName && a.vendor?.agencyName.toLowerCase() === v.name.toLowerCase())
                  );
                });

                // Only an active unfinished request in progress for this collateral restricts selection
                const isDisabled = hasActiveForThisVendor;

                return (
                  <option key={v.id} value={v.id} disabled={isDisabled}>
                    {v.name}{' '}
                    {hasActiveForThisVendor
                      ? '⚠️ [ACTIVE SUBSEQUENT REQUEST IN PROGRESS]'
                      : isEngagedPreviously
                      ? `★ [Previously Engaged - ${engagedMeta?.tranche || 'Prior Valuation'}]`
                      : ''}
                  </option>
                );
              })}
            </select>

            {/* Previously Engaged Valuer Info Callout */}
            {selectedVendorId !== 'UNASSIGNED' && isSelectedVendorDuplicate && !conflictingActiveRequest && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl space-y-1 text-xs animate-in fade-in">
                <div className="flex items-center gap-1.5 font-bold text-emerald-800">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Previous Valuer Agency Selected for Subsequent Request</span>
                </div>
                <p className="text-[11px] text-emerald-700 leading-relaxed">
                  <strong>{selectedVendorName}</strong> previously conducted the valuation for this property (
                  {duplicateEngagedInfo?.tranche || 'Initial Sanction'}). Selecting this agency for subsequent valuation
                  or reappraisal is permitted and allows continuity of technical assessment data.
                </p>
              </div>
            )}

            {/* Active Conflict Warning Banner */}
            {conflictingActiveRequest ? (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl space-y-1 text-xs">
                <div className="flex items-center gap-1.5 font-bold text-rose-800">
                  <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>Policy Restriction: Only 1 Subsequent Request Can Be Active at a Time</span>
                </div>
                <p className="text-[11px] text-rose-700 leading-relaxed">
                  Valuation request <strong>{conflictingActiveRequest.id}</strong> (
                  {conflictingActiveRequest.trancheNumber || 'Subsequent Tranche'}) is currently <strong>ACTIVE</strong> for{' '}
                  <strong>{targetCollateralId}</strong> with <strong>{selectedVendorName}</strong> (Stage:{' '}
                  {conflictingActiveRequest.currentStage.replace(/_/g, ' ')}).
                </p>
                <div className="text-[11px] text-rose-800 font-semibold pt-0.5">
                  To prevent duplicate fees and overlapping inspections, choose a different vendor agency or complete the existing active request before initiating another.
                </div>
              </div>
            ) : !isSelectedVendorDuplicate ? (
              <div className="p-2.5 bg-indigo-50/60 border border-indigo-100 rounded-lg flex items-start gap-2 text-xs text-indigo-900">
                <Info className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                <div className="text-[11px] text-indigo-800 leading-relaxed">
                  <strong>Mandate Rule:</strong> Duplicate vendor selection between Initial Sanction and Subsequent Tranches is strictly restricted. Only alternate, independent empanelled agencies are eligible.
                </div>
              </div>
            ) : null}
          </div>

          {/* 5. Construction / Physical Stage Milestone */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Construction Stage / Asset Milestone Details <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={constructionMilestone}
              onChange={(e) => setConstructionMilestone(e.target.value)}
              placeholder="e.g. Roof slab completed, finishing stage 65% complete"
              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-hidden focus:border-indigo-500 focus:bg-white font-medium"
            />
          </div>

          {/* 6. Remarks */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Remarks to Empanelled Valuer
            </label>
            <textarea
              rows={2}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Remarks for valuer inspection..."
              className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-900 focus:outline-hidden focus:border-indigo-500 focus:bg-white font-medium"
            />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={Boolean(conflictingActiveRequest)}
              className={`px-5 py-2 text-xs font-bold rounded-lg shadow-xs flex items-center gap-2 transition-all ${
                conflictingActiveRequest
                  ? 'bg-slate-300 text-slate-500 cursor-not-allowed'
                  : 'text-white bg-indigo-600 hover:bg-indigo-700 cursor-pointer hover:shadow-md'
              }`}
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>
                {conflictingActiveRequest
                  ? 'Resolve Conflict to Confirm'
                  : 'Confirm & Generate Reappraisal Request'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
