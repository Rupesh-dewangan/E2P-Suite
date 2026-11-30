import React, { useState, useMemo } from 'react';
import {
  X,
  ShieldCheck,
  MapPin,
  Building2,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Users,
} from 'lucide-react';
import {
  AgencyAgreement,
  FiBorrower,
  FiBorrowerAddress,
  FiLinkedBorrowerRef,
  FiVerificationUnit,
  InitiationCodeMaster,
  ParentVendor,
  ServiceTierMaster,
} from '../../types';
import { FI_ADDRESS_TYPE_LABELS, FI_BORROWER_ROLE_LABELS } from '../../utils/fiStatusHelpers';
import {
  calculateFiVerificationFee,
  checkVendorAgreementTariffEligibility,
  getFiDefaultInitiationCode,
  getFiDefaultTierForAddressType,
  INITIAL_SERVICE_TIER_MASTERS,
  isAgencyMappedToServiceBranch,
} from '../../utils/tariffHelpers';
import { INITIAL_INITIATION_CODE_MASTERS } from '../../data/mockData';

interface AssignFiAgencyModalProps {
  isOpen: boolean;
  onClose: () => void;
  borrower: FiBorrower;
  address: FiBorrowerAddress;
  unit?: FiVerificationUnit;
  vendors: ParentVendor[];
  agreements: AgencyAgreement[];
  serviceTiers?: ServiceTierMaster[];
  initiationCodes?: InitiationCodeMaster[];
  isReassign?: boolean;
  onConfirmAssign: (params: {
    borrowerId: string;
    addressId: string;
    verificationUnitId?: string;
    linkedBorrowers: FiLinkedBorrowerRef[];
    verificationCount: number;
    baseVisitFee: number;
    perAdditionalVerificationFee: number;
    extraVerificationFeeTotal: number;
    vendor: ParentVendor;
    agreedFee: number;
    slaHours: number;
    requestType: 'INITIAL' | 'SUBSEQUENT' | 'REWORK';
    initiationCode: string;
    serviceTierCode: string;
    serviceTierName: string;
    remarks: string;
  }) => void;
}

export const AssignFiAgencyModal: React.FC<AssignFiAgencyModalProps> = ({
  isOpen,
  onClose,
  borrower,
  address,
  unit,
  vendors,
  agreements,
  serviceTiers = INITIAL_SERVICE_TIER_MASTERS,
  initiationCodes = INITIAL_INITIATION_CODE_MASTERS,
  isReassign = false,
  onConfirmAssign,
}) => {
  const linkedBorrowers: FiLinkedBorrowerRef[] = useMemo(() => {
    if (unit?.linkedBorrowers && unit.linkedBorrowers.length > 0) {
      return unit.linkedBorrowers;
    }
    return [
      {
        borrowerId: borrower.borrowerId,
        borrowerName: borrower.name,
        borrowerRole: borrower.role,
        phone: borrower.phone,
        addressId: address.addressId,
        addressType: address.addressType,
      },
    ];
  }, [unit, borrower, address]);

  const verificationCount = Math.max(1, unit?.verificationCount || linkedBorrowers.length || 1);
  const targetAddressType = unit?.addressType || address.addressType;
  const targetBranchCode = unit?.serviceBranchCode || address.serviceBranchCode;

  // Single unified FI Service Tier & FI Initiation Code (no manual selection)
  const tierInfo = useMemo(
    () => getFiDefaultTierForAddressType(targetAddressType, serviceTiers),
    [targetAddressType, serviceTiers]
  );
  const initInfo = useMemo(
    () => getFiDefaultInitiationCode(initiationCodes),
    [initiationCodes]
  );

  const fiAgencies = useMemo(() => {
    return (vendors || [])
      .filter(
        (v) =>
          v.status === 'ACTIVE' &&
          ((v.agencyType || '').toUpperCase() === 'FI' ||
            (v.agencyTypeName || '').toLowerCase().includes('field investigation'))
      )
      .map((vendor) => {
        const branchMapped =
          !targetBranchCode ||
          isAgencyMappedToServiceBranch(vendor, targetBranchCode, agreements);

        const tariffCheck = checkVendorAgreementTariffEligibility(
          vendor.parentVendorId,
          tierInfo.tierCode,
          tierInfo.tierName,
          initInfo.code,
          agreements,
          serviceTiers,
          initiationCodes,
          vendors
        );

        const baseVisitFee = tariffCheck.tariffAmount ?? tierInfo.standardFee;
        const feeCalc = calculateFiVerificationFee(baseVisitFee, verificationCount, 0);

        const isEligible = branchMapped && tariffCheck.isEligible;
        const reason = !branchMapped
          ? `Not mapped to branch ${targetBranchCode}`
          : !tariffCheck.isEligible
          ? tariffCheck.reason || `No agreed tariff matrix configured for ${tierInfo.tierName} · ${initInfo.name}`
          : undefined;

        const tierRate = vendor.assignedServiceTierRates?.find(
          (r) => r.tierCode === tierInfo.tierCode
        );

        return {
          vendor,
          baseVisitFee: feeCalc.baseVisitFee,
          perAdditionalVerificationFee: feeCalc.perAdditionalVerificationFee,
          extraVerificationFeeTotal: feeCalc.extraVerificationFeeTotal,
          agreedFee: feeCalc.totalFee,
          slaHours: tierRate?.agreedSlaHours || vendor.slaHours || 24,
          agreementId: tariffCheck.agreement?.agreementId || vendor.agreementId,
          isEligible,
          reason,
        };
      });
  }, [
    vendors,
    agreements,
    serviceTiers,
    initiationCodes,
    targetBranchCode,
    tierInfo,
    initInfo,
    verificationCount,
  ]);

  const firstEligible = fiAgencies.find((item) => item.isEligible);
  const [selectedVendorId, setSelectedVendorId] = useState<string>(
    firstEligible?.vendor.parentVendorId || ''
  );
  const autoRequestType: 'INITIAL' | 'SUBSEQUENT' | 'REWORK' = isReassign ? 'REWORK' : 'INITIAL';
  const [remarks, setRemarks] = useState('');

  if (!isOpen) return null;

  const selectedOption = fiAgencies.find((a) => a.vendor.parentVendorId === selectedVendorId);

  const handleConfirm = () => {
    if (!selectedOption || !selectedOption.isEligible) return;
    onConfirmAssign({
      borrowerId: borrower.borrowerId,
      addressId: address.addressId,
      verificationUnitId: unit?.unitId || address.verificationUnitId,
      linkedBorrowers,
      verificationCount,
      baseVisitFee: selectedOption.baseVisitFee,
      perAdditionalVerificationFee: selectedOption.perAdditionalVerificationFee,
      extraVerificationFeeTotal: selectedOption.extraVerificationFeeTotal,
      vendor: selectedOption.vendor,
      agreedFee: selectedOption.agreedFee,
      slaHours: selectedOption.slaHours,
      requestType: autoRequestType,
      initiationCode: initInfo.code,
      serviceTierCode: tierInfo.tierCode,
      serviceTierName: tierInfo.tierName,
      remarks,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-2xl rounded-xl border border-slate-200 shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                {isReassign ? 'Reassign FI Agency for Physical Unit' : 'Assign FI Agency to Verification Unit'}
              </h3>
              <p className="text-xs text-slate-500">
                {unit?.unitId ? `${unit.unitId} · ` : ''}
                {FI_ADDRESS_TYPE_LABELS[targetAddressType]} · Covering {verificationCount}{' '}
                Borrower Verification{verificationCount > 1 ? 's' : ''}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          {/* Address Target Card + Linked Borrowers */}
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-800 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-blue-600" />
                {unit?.addressLine || address.addressLine}, {unit?.city || address.city}{' '}
                {unit?.pinCode || address.pinCode}
              </span>
              <span className="text-[11px] font-semibold text-slate-600">
                Branch: {targetBranchCode}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500">
              <span>
                Service Tier: <strong className="text-slate-700">{tierInfo.tierName}</strong>
              </span>
              <span>
                Initiation Code: <strong className="text-slate-700">{initInfo.name} ({initInfo.code})</strong>
              </span>
            </div>
            <div className="pt-2 border-t border-slate-200 space-y-1">
              <div className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-indigo-600" />
                Linked Borrowers in Single Mandate ({verificationCount}):
              </div>
              <div className="flex flex-wrap gap-2">
                {linkedBorrowers.map((lb) => (
                  <span
                    key={`${lb.borrowerId}-${lb.addressId}`}
                    className="px-2 py-0.5 text-[11px] font-medium bg-white border border-slate-200 rounded-md text-slate-700"
                  >
                    {lb.borrowerName} ({FI_BORROWER_ROLE_LABELS[lb.borrowerRole]})
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Instructions (Service Tier & Initiation Code are auto-mapped with no manual selection) */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Instructions to FI Agency
            </label>
            <input
              type="text"
              placeholder="e.g. Confirm all linked borrowers at premises"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
            />
          </div>

          {/* Eligible FI Agencies List */}
          <div className="space-y-2">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Select Empanelled FI Agency ({fiAgencies.filter((a) => a.isEligible).length} Eligible)
            </label>
            {fiAgencies.length === 0 ? (
              <div className="p-4 border border-dashed border-slate-300 rounded-lg text-center text-xs text-slate-500">
                No active FI agencies configured in Vendor Master. Add an agency with type `FI` first.
              </div>
            ) : (
              <div className="space-y-2">
                {fiAgencies.map((item) => {
                  const isSelected = selectedVendorId === item.vendor.parentVendorId;
                  return (
                    <button
                      key={item.vendor.parentVendorId}
                      type="button"
                      disabled={!item.isEligible}
                      onClick={() => setSelectedVendorId(item.vendor.parentVendorId)}
                      className={`w-full text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                        !item.isEligible
                          ? 'bg-slate-50 border-slate-200 opacity-60 cursor-not-allowed'
                          : isSelected
                          ? 'bg-blue-50/70 border-blue-500 ring-1 ring-blue-500'
                          : 'bg-white border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <Building2 className="w-4 h-4 text-blue-600" />
                            <span className="text-xs font-bold text-slate-900">
                              {item.vendor.agencyName}
                            </span>
                            {item.agreementId && (
                              <span className="text-[10px] font-medium text-slate-500">
                                ({item.agreementId})
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3" /> SLA: {item.slaHours}h
                            </span>
                            <span>Rating: {item.vendor.performanceRating}/5</span>
                            <span>Geo Limit: {item.vendor.serviceGeoLimitKm || 25} km</span>
                          </div>
                          {verificationCount > 1 && (
                            <div className="text-[11px] font-medium text-indigo-700 tabular-nums">
                              Base ₹{item.baseVisitFee.toLocaleString('en-IN')} + {verificationCount - 1}{' '}
                              Extra Verif. × ₹{item.perAdditionalVerificationFee.toLocaleString('en-IN')}
                            </div>
                          )}
                          {!item.isEligible && item.reason && (
                            <p className="text-[11px] text-amber-700 flex items-center gap-1 mt-1">
                              <AlertTriangle className="w-3 h-3" />
                              {item.reason}
                            </p>
                          )}
                        </div>
                        <div className="text-right shrink-0">
                          <div className="text-sm font-bold text-slate-900 tabular-nums">
                            ₹{item.agreedFee.toLocaleString('en-IN')}
                          </div>
                          <div className="text-[10px] text-slate-500">
                            {verificationCount > 1
                              ? `Total (${verificationCount} verifs.)`
                              : 'Agreed FI Fee'}
                          </div>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2.5">
          <span className="text-[11px] text-slate-500">
            {isReassign
              ? 'A new FIV-... Request ID will be generated on reassignment.'
              : 'Unique FIV-... Request ID will be generated strictly upon assignment.'}
          </span>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!selectedOption || !selectedOption.isEligible}
              onClick={handleConfirm}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 rounded-lg cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              {isReassign ? 'Confirm Reassignment' : 'Assign FI Agency & Generate ID'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
