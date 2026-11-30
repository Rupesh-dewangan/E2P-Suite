import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  Plus,
  AlertCircle,
  AlertTriangle,
} from 'lucide-react';
import {
  ValuationApplication,
  PropertyType,
  ParentVendor,
  CollateralEntry,
  UserProfile,
  ServiceTierMaster,
} from '../../types';
import {
  INITIAL_PROPERTY_TYPE_MASTERS,
  INITIAL_SERVICE_TIER_MASTERS,
  isValuerServiceTier,
} from '../../utils/tariffHelpers';
import { generateUniqueCollateralNumber } from '../../utils/collateralHelpers';

interface AddAnotherCollateralModalProps {
  isOpen: boolean;
  onClose: () => void;
  application: ValuationApplication | null;
  existingApplications: ValuationApplication[];
  empanelledVendors: ParentVendor[];
  serviceTiers?: ServiceTierMaster[];
  currentUser?: UserProfile | null;
  onAddCollateral: (appId: string, newCollateral: CollateralEntry) => void;
}

const PIN_REGEX = /^[1-9][0-9]{5}$/;

export const AddAnotherCollateralModal: React.FC<AddAnotherCollateralModalProps> = ({
  isOpen,
  onClose,
  application,
  existingApplications,
  serviceTiers = [],
  onAddCollateral,
}) => {
  const effectiveServiceTiers = useMemo(() => {
    const pool = serviceTiers && serviceTiers.length > 0 ? serviceTiers : INITIAL_SERVICE_TIER_MASTERS;
    return pool.filter(isValuerServiceTier);
  }, [serviceTiers]);

  // Form states (Collateral Number is generated strictly on save)
  const [propertyType, setPropertyType] = useState<PropertyType>('Residential Apartment');
  const [serviceTierCode, setServiceTierCode] = useState<string>('');
  const [serviceTierName, setServiceTierName] = useState<string>('');
  const [flatHouseNo, setFlatHouseNo] = useState<string>('');
  const [addressLine1, setAddressLine1] = useState<string>('');
  const [addressLine2, setAddressLine2] = useState<string>('');
  const [landmark, setLandmark] = useState<string>('');
  const [city, setCity] = useState<string>(application?.collateral?.city || application?.loan?.branchCity || '');
  const [state, setState] = useState<string>(application?.collateral?.state || 'Karnataka');
  const [pinCode, setPinCode] = useState<string>('');
  const [builtUpArea, setBuiltUpArea] = useState<number | ''>('');
  const [plotArea, setPlotArea] = useState<number | ''>('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (isOpen && application) {
      setPropertyType('Residential Apartment');
      setServiceTierCode('');
      setServiceTierName('');
      setFlatHouseNo('');
      setAddressLine1('');
      setAddressLine2('');
      setLandmark('');
      setCity(application.collateral?.city || application.loan?.branchCity || 'Bengaluru');
      setState(application.collateral?.state || 'Karnataka');
      setPinCode('');
      setBuiltUpArea('');
      setPlotArea('');
      setErrors({});
    }
  }, [isOpen, application]);

  const validate = (): boolean => {
    const errs: Record<string, string> = {};

    if (!flatHouseNo.trim()) {
      errs.flatHouseNo = 'Flat/House/Unit number is required';
    }

    if (!addressLine1.trim()) {
      errs.addressLine1 = 'Address Line 1 is required';
    } else if (addressLine1.trim().length < 5) {
      errs.addressLine1 = 'Please enter a valid street or society address (min 5 characters)';
    }

    if (!city.trim()) {
      errs.city = 'City is required';
    }

    if (!state.trim()) {
      errs.state = 'State is required';
    }

    if (!pinCode.trim()) {
      errs.pinCode = 'PIN code is required';
    } else if (!PIN_REGEX.test(pinCode.trim())) {
      errs.pinCode = 'Enter a valid 6-digit postal PIN code';
    }

    if (builtUpArea === '' || Number(builtUpArea) <= 0) {
      errs.builtUpArea = 'Built-up area must be greater than 0 Sq.Ft';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!application || !validate()) return;

    const numBuiltUp = Number(builtUpArea) || 0;
    const numPlot = Number(plotArea) || numBuiltUp;
    const nextColIdx = (application.collateralsList?.length || 1) + 1;
    const colId = `COL-${String(nextColIdx).padStart(3, '0')}`;

    // Generate unique Collateral Number strictly upon saving
    const generatedCollateralNumber = generateUniqueCollateralNumber(
      existingApplications,
      application.collateralsList || []
    );

    const fullAddress = [
      flatHouseNo.trim(),
      addressLine1.trim(),
      addressLine2.trim(),
      landmark.trim(),
      city.trim(),
      state.trim(),
      pinCode.trim(),
    ]
      .filter(Boolean)
      .join(', ');

    const newCollateralEntry: CollateralEntry = {
      collateralId: colId,
      collateralNumber: generatedCollateralNumber,
      propertyType,
      serviceTierCode: serviceTierCode || '',
      serviceTierName: serviceTierName || '',
      propertyAddress: fullAddress,
      flatHouseNo: flatHouseNo.trim(),
      addressLine1: addressLine1.trim(),
      addressLine2: addressLine2.trim(),
      landmark: landmark.trim(),
      city: city.trim(),
      state: state.trim(),
      pinCode: pinCode.trim(),
      builtUpAreaSqFt: numBuiltUp,
      plotAreaSqFt: numPlot,
      carpetAreaSqFt: Math.round(numBuiltUp * 0.85),
      propertyUsage: 'Self-Occupied',
      assignmentType: 'PENDING_ASSIGNMENT' as any,
      assignedVendors: [],
      valuationStatus: 'Pending Assignment' as any,
      status: 'ACTIVE',
      isCancelled: false,
    };

    onAddCollateral(application.id, newCollateralEntry);
    onClose();
  };

  if (!isOpen || !application) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white w-full max-w-2xl rounded-xl border border-slate-200 shadow-2xl flex flex-col max-h-[92vh] overflow-hidden">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0 bg-white">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
              <Plus className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Add Another Collateral Security</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                <span className="font-mono font-semibold text-slate-700">{application.id}</span>
                <span className="mx-1.5 text-slate-300">·</span>
                <span>Case Ref {application.caseReferenceNumber || application.loan?.loanAppNo}</span>
                <span className="mx-1.5 text-slate-300">·</span>
                <span>{application.customer?.name}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Context Bar */}
        <div className="px-6 py-2.5 bg-slate-50/70 border-b border-slate-200 flex flex-wrap items-center justify-between text-xs gap-2 shrink-0 text-slate-600">
          <span>
            Product Type: <strong className="font-semibold text-slate-800">{application.loan?.loanProduct}</strong>
          </span>
          <span className="tabular-nums">
            Mapped Collaterals: <strong className="font-semibold text-slate-800">{application.collateralsList?.length || 1}</strong>
          </span>
        </div>

        {/* Form Body */}
        <form
          id="add-collateral-form"
          onSubmit={handleSubmit}
          className="p-6 overflow-y-auto space-y-6 flex-1"
        >
          {Object.keys(errors).length > 0 && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg flex items-start gap-2.5 text-xs text-rose-800">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <strong className="block font-semibold">Please correct the highlighted fields:</strong>
                <ul className="list-disc pl-4 mt-1 space-y-0.5">
                  {Object.values(errors)
                    .filter(Boolean)
                    .slice(0, 3)
                    .map((msg, i) => (
                      <li key={i}>{msg}</li>
                    ))}
                </ul>
              </div>
            </div>
          )}

          {/* Section: Classification */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Collateral Classification
              </h3>
              <span className="text-[11px] text-slate-500">
                Collateral Number will be generated automatically upon saving
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Property Type <span className="text-rose-500">*</span>
                </label>
                <select
                  value={propertyType}
                  onChange={(e) => setPropertyType(e.target.value as PropertyType)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-medium text-slate-800 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 focus:outline-hidden bg-white cursor-pointer"
                >
                  {INITIAL_PROPERTY_TYPE_MASTERS.map((m) => (
                    <option key={m.id} value={m.propertyType}>
                      {m.propertyType}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Service Tier (Valuer Master)
                </label>
                <select
                  value={serviceTierCode}
                  onChange={(e) => {
                    const code = e.target.value;
                    const matched = effectiveServiceTiers.find((t) => t.tierCode === code);
                    setServiceTierCode(code);
                    setServiceTierName(matched?.tierName || '');
                  }}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-medium text-slate-800 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 focus:outline-hidden bg-white cursor-pointer"
                >
                  <option value="">-- Select Service Tier --</option>
                  {effectiveServiceTiers.map((tier) => (
                    <option key={tier.id || tier.tierCode} value={tier.tierCode}>
                      {tier.tierName}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Section: Property Address Details */}
          <div className="border-t border-slate-200 pt-5 space-y-3.5">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Property Address Details
            </h3>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Flat / House / Unit No <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                placeholder="e.g. Unit 604, Tower C, Imperial Heights"
                value={flatHouseNo}
                onChange={(e) => {
                  setFlatHouseNo(e.target.value);
                  if (errors.flatHouseNo) setErrors((prev) => ({ ...prev, flatHouseNo: '' }));
                }}
                className={`w-full px-3 py-2 border rounded-lg text-xs font-medium focus:outline-hidden bg-white ${
                  errors.flatHouseNo
                    ? 'border-rose-400 bg-rose-50/40'
                    : 'border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15'
                }`}
              />
              {errors.flatHouseNo && (
                <p className="text-[11px] text-rose-600 font-medium mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3 shrink-0" />
                  <span>{errors.flatHouseNo}</span>
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Address Line 1 (Street / Society / Building Name) <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                placeholder="e.g. Royal Palms Boulevard, 24th Main Road"
                value={addressLine1}
                onChange={(e) => {
                  setAddressLine1(e.target.value);
                  if (errors.addressLine1) setErrors((prev) => ({ ...prev, addressLine1: '' }));
                }}
                className={`w-full px-3 py-2 border rounded-lg text-xs font-medium focus:outline-hidden bg-white ${
                  errors.addressLine1
                    ? 'border-rose-400 bg-rose-50/40'
                    : 'border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15'
                }`}
              />
              {errors.addressLine1 && (
                <p className="text-[11px] text-rose-600 font-medium mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3 shrink-0" />
                  <span>{errors.addressLine1}</span>
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Address Line 2 (Locality / Phase / Sector)
              </label>
              <input
                type="text"
                placeholder="e.g. Sector 5, HSR Layout Extension"
                value={addressLine2}
                onChange={(e) => setAddressLine2(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-medium focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 focus:outline-hidden bg-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Landmark / Proximity</label>
                <input
                  type="text"
                  placeholder="e.g. Opp Central Metro Station"
                  value={landmark}
                  onChange={(e) => setLandmark(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-medium focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 focus:outline-hidden bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  City <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. Bengaluru"
                  value={city}
                  onChange={(e) => {
                    setCity(e.target.value);
                    if (errors.city) setErrors((prev) => ({ ...prev, city: '' }));
                  }}
                  className={`w-full px-3 py-2 border rounded-lg text-xs font-medium focus:outline-hidden bg-white ${
                    errors.city
                      ? 'border-rose-400 bg-rose-50/40'
                      : 'border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15'
                  }`}
                />
                {errors.city && (
                  <p className="text-[11px] text-rose-600 font-medium mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3 shrink-0" />
                    <span>{errors.city}</span>
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  State <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. Karnataka"
                  value={state}
                  onChange={(e) => {
                    setState(e.target.value);
                    if (errors.state) setErrors((prev) => ({ ...prev, state: '' }));
                  }}
                  className={`w-full px-3 py-2 border rounded-lg text-xs font-medium focus:outline-hidden bg-white ${
                    errors.state
                      ? 'border-rose-400 bg-rose-50/40'
                      : 'border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15'
                  }`}
                />
                {errors.state && (
                  <p className="text-[11px] text-rose-600 font-medium mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3 shrink-0" />
                    <span>{errors.state}</span>
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  PIN Code <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  maxLength={6}
                  placeholder="e.g. 560102"
                  value={pinCode}
                  onChange={(e) => {
                    setPinCode(e.target.value);
                    if (errors.pinCode) setErrors((prev) => ({ ...prev, pinCode: '' }));
                  }}
                  className={`w-full px-3 py-2 border rounded-lg text-xs font-mono font-semibold tabular-nums focus:outline-hidden bg-white ${
                    errors.pinCode
                      ? 'border-rose-400 bg-rose-50/40'
                      : 'border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15'
                  }`}
                />
                {errors.pinCode && (
                  <p className="text-[11px] text-rose-600 font-medium mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3 shrink-0" />
                    <span>{errors.pinCode}</span>
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Section: Property Dimensions */}
          <div className="border-t border-slate-200 pt-5 space-y-3">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Property Dimensions
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Built-Up Area (Sq.Ft) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  placeholder="e.g. 1650"
                  value={builtUpArea}
                  onChange={(e) => {
                    const v = e.target.value === '' ? '' : Number(e.target.value);
                    setBuiltUpArea(v);
                    if (errors.builtUpArea) setErrors((prev) => ({ ...prev, builtUpArea: '' }));
                  }}
                  className={`w-full px-3 py-2 border rounded-lg text-xs font-medium tabular-nums focus:outline-hidden bg-white ${
                    errors.builtUpArea
                      ? 'border-rose-400 bg-rose-50/40'
                      : 'border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15'
                  }`}
                />
                {errors.builtUpArea && (
                  <p className="text-[11px] text-rose-600 font-medium mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3 shrink-0" />
                    <span>{errors.builtUpArea}</span>
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Plot / Land Area (Sq.Ft) (Optional)
                </label>
                <input
                  type="number"
                  placeholder="e.g. 2100"
                  value={plotArea}
                  onChange={(e) => {
                    const v = e.target.value === '' ? '' : Number(e.target.value);
                    setPlotArea(v);
                  }}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-medium tabular-nums focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 focus:outline-hidden bg-white"
                />
              </div>
            </div>
          </div>
        </form>

        {/* Sticky Footer Controls */}
        <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 font-semibold text-xs rounded-lg transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="add-collateral-form"
            className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs rounded-lg transition-colors cursor-pointer inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Add Collateral to Request</span>
          </button>
        </div>
      </div>
    </div>
  );
};
