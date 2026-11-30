import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  Building2,
  Save,
  MapPin,
  Layers,
  AlertCircle,
  CheckCircle2,
  AlertTriangle,
  Ban,
  Check,
  Maximize2,
} from 'lucide-react';
import {
  ValuationApplication,
  PropertyType,
  CollateralEntry,
  UserProfile,
  ServiceTierMaster,
  VendorAssignment,
  AuditLogItem,
} from '../../types';
import {
  INITIAL_PROPERTY_TYPE_MASTERS,
  INITIAL_SERVICE_TIER_MASTERS,
  isValuerServiceTier,
  getOngoingAgencyAssignments,
} from '../../utils/tariffHelpers';

interface EditCollateralModalProps {
  isOpen: boolean;
  onClose: () => void;
  application: ValuationApplication | null;
  collateralIndex?: number;
  serviceTiers?: ServiceTierMaster[];
  currentUser?: UserProfile | null;
  onSave: (updatedApp: ValuationApplication) => void;
}

const PIN_REGEX = /^[1-9][0-9]{5}$/;

export const EditCollateralModal: React.FC<EditCollateralModalProps> = ({
  isOpen,
  onClose,
  application,
  collateralIndex = 0,
  serviceTiers = [],
  currentUser,
  onSave,
}) => {
  const effectiveServiceTiers = useMemo(() => {
    const pool = serviceTiers && serviceTiers.length > 0 ? serviceTiers : INITIAL_SERVICE_TIER_MASTERS;
    return pool.filter(isValuerServiceTier);
  }, [serviceTiers]);

  // Multi-collateral support: track active collateral index within modal
  const [activeIdx, setActiveIdx] = useState(collateralIndex);

  // Address Change Warning State for WIP cases
  const [showAddressWarning, setShowAddressWarning] = useState(false);
  const [pendingSaveApp, setPendingSaveApp] = useState<ValuationApplication | null>(null);
  const [activeAgenciesToCancel, setActiveAgenciesToCancel] = useState<string[]>([]);
  const [oldAddressPreview, setOldAddressPreview] = useState('');
  const [newAddressPreview, setNewAddressPreview] = useState('');

  // Form states for currently selected collateral
  const [collateralNumber, setCollateralNumber] = useState('');
  const [propertyType, setPropertyType] = useState<PropertyType>('Residential Apartment');
  const [serviceTierCode, setServiceTierCode] = useState('');
  const [serviceTierName, setServiceTierName] = useState('');
  const [flatHouseNo, setFlatHouseNo] = useState('');
  const [addressLine1, setAddressLine1] = useState('');
  const [addressLine2, setAddressLine2] = useState('');
  const [landmark, setLandmark] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [pinCode, setPinCode] = useState('');
  const [builtUpArea, setBuiltUpArea] = useState<number | ''>('');
  const [plotArea, setPlotArea] = useState<number | ''>('');
  const [carpetArea, setCarpetArea] = useState<number | ''>('');
  const [propertyUsage, setPropertyUsage] = useState<string>('Self-Occupied');
  const [serviceTierAlert, setServiceTierAlert] = useState<string | null>(null);

  const [errors, setErrors] = useState<Record<string, string>>({});

  // Get collateral list from application
  const collateralsList: CollateralEntry[] = useMemo(() => {
    if (!application) return [];
    if (application.collateralsList && application.collateralsList.length > 0) {
      return application.collateralsList;
    }
    return [
      {
        collateralId: application.collateralId || 'COL-001',
        collateralNumber: application.collateral?.collateralNumber || application.collateralId || 'COL-001',
        propertyType: application.collateral?.propertyType || 'Residential Apartment',
        serviceTierCode:
          application.collateral?.serviceTierCode ||
          application.serviceTierCode ||
          '',
        serviceTierName:
          application.collateral?.serviceTierName ||
          application.serviceTierName ||
          '',
        propertyAddress: application.collateral?.propertyAddress || '',
        flatHouseNo: application.collateral?.flatHouseNo || '',
        addressLine1: application.collateral?.addressLine1 || '',
        addressLine2: application.collateral?.addressLine2 || '',
        landmark: application.collateral?.landmark || '',
        city: application.collateral?.city || '',
        state: application.collateral?.state || '',
        pinCode: application.collateral?.pinCode || '',
        plotAreaSqFt: application.collateral?.plotAreaSqFt || 0,
        builtUpAreaSqFt: application.collateral?.builtUpAreaSqFt || 0,
        carpetAreaSqFt: application.collateral?.carpetAreaSqFt || 0,
        propertyUsage: application.collateral?.propertyUsage || 'Self-Occupied',
        assignedVendors: application.assignedVendors || [],
      },
    ];
  }, [application, effectiveServiceTiers]);

  // Sync state when modal opens or collateral index changes
  useEffect(() => {
    if (isOpen && application) {
      const targetIdx = collateralIndex >= 0 && collateralIndex < collateralsList.length ? collateralIndex : 0;
      setActiveIdx(targetIdx);
      loadCollateralData(targetIdx);
      setShowAddressWarning(false);
      setPendingSaveApp(null);
      setErrors({});
    }
  }, [isOpen, application, collateralIndex, collateralsList]);

  const loadCollateralData = (idx: number) => {
    const col = collateralsList[idx];
    if (!col) return;

    setCollateralNumber(col.collateralNumber || col.collateralId || `COL-00${idx + 1}`);
    setPropertyType(col.propertyType || 'Residential Apartment');
    setServiceTierCode(
      col.serviceTierCode ||
        (idx === 0 ? application?.collateral?.serviceTierCode || application?.serviceTierCode || '' : '')
    );
    setServiceTierName(
      col.serviceTierName ||
        (idx === 0 ? application?.collateral?.serviceTierName || application?.serviceTierName || '' : '')
    );
    setFlatHouseNo(col.flatHouseNo || '');
    setAddressLine1(col.addressLine1 || '');
    setAddressLine2(col.addressLine2 || '');
    setLandmark(col.landmark || application?.collateral?.landmark || '');
    setCity(col.city || application?.collateral?.city || 'Bengaluru');
    setState(col.state || application?.collateral?.state || 'Karnataka');
    setPinCode(col.pinCode || application?.collateral?.pinCode || '');
    setBuiltUpArea(col.builtUpAreaSqFt || application?.collateral?.builtUpAreaSqFt || '');
    setPlotArea(col.plotAreaSqFt || application?.collateral?.plotAreaSqFt || '');
    setCarpetArea(col.carpetAreaSqFt || application?.collateral?.carpetAreaSqFt || '');
    setPropertyUsage(col.propertyUsage || application?.collateral?.propertyUsage || 'Self-Occupied');
    setServiceTierAlert(null);
    setErrors({});
  };

  const handleSwitchCollateral = (newIdx: number) => {
    setActiveIdx(newIdx);
    loadCollateralData(newIdx);
  };

  if (!isOpen || !application) return null;

  const currentCol = collateralsList[activeIdx] || collateralsList[0];

  const validate = (): boolean => {
    const errs: Record<string, string> = {};

    if (!collateralNumber.trim()) {
      errs.collateralNumber = 'Collateral number is required';
    }

    if (!flatHouseNo.trim()) {
      errs.flatHouseNo = 'Flat / House / Unit number is required';
    }

    if (!addressLine1.trim()) {
      errs.addressLine1 = 'Address Line 1 is required';
    } else if (addressLine1.trim().length < 4) {
      errs.addressLine1 = 'Please enter a valid street or building name';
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

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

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

    // Check if address changed
    const oldAddress = [
      currentCol.flatHouseNo || '',
      currentCol.addressLine1 || '',
      currentCol.addressLine2 || '',
      currentCol.landmark || '',
      currentCol.city || '',
      currentCol.state || '',
      currentCol.pinCode || '',
    ]
      .filter(Boolean)
      .join(', ');

    const isAddressChanged =
      oldAddress.trim().toLowerCase() !== fullAddress.trim().toLowerCase() &&
      oldAddress.trim().length > 0;

    const activeVendors = (currentCol.assignedVendors || []).filter(
      (v) =>
        v.vendorStatus !== 'Cancelled' &&
        v.vendorStatus !== 'Report Submitted' &&
        !v.reportSubmittedDate
    );

    const isWipCase =
      application.currentStage !== 'ACCEPTED' &&
      application.currentStage !== 'REVOKED' &&
      activeVendors.length > 0;

    const ongoingReqs = getOngoingAgencyAssignments(currentCol.assignedVendors);
    const origTierCode =
      currentCol.serviceTierCode ||
      (activeIdx === 0 ? application.collateral?.serviceTierCode || application.serviceTierCode || '' : '');
    if (ongoingReqs.length > 0 && serviceTierCode !== origTierCode) {
      const reqIds = ongoingReqs.map((r) => r.requestId || r.assignmentId || r.agencyName).filter(Boolean).join(', ');
      setServiceTierAlert(
        `An agency valuation request (${reqIds}) is already ongoing. Modifying the Service Tier will impact the applicable charge matrix for the request, so please cancel or complete the ongoing request before modifying.`
      );
      return;
    }

    // Prepare updated collateral object
    const updatedCol: CollateralEntry = {
      ...currentCol,
      collateralNumber: collateralNumber.trim().toUpperCase(),
      propertyType,
      serviceTierCode,
      serviceTierName,
      propertyAddress: fullAddress,
      flatHouseNo: flatHouseNo.trim(),
      addressLine1: addressLine1.trim(),
      addressLine2: addressLine2.trim(),
      landmark: landmark.trim(),
      city: city.trim(),
      state: state.trim(),
      pinCode: pinCode.trim(),
      builtUpAreaSqFt: Number(builtUpArea) || 0,
      plotAreaSqFt: Number(plotArea) || 0,
      carpetAreaSqFt: Number(carpetArea) || Math.round((Number(builtUpArea) || 0) * 0.85),
      propertyUsage,
    };

    // Update collateralsList
    const updatedList = collateralsList.map((col, idx) => (idx === activeIdx ? updatedCol : col));
    const isPrimary = activeIdx === 0 || currentCol.collateralId === application.collateralId;

    const nowTimeStr = new Date().toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });

    const editAuditLog: AuditLogItem = {
      id: `LOG-COL-${Date.now()}`,
      timestamp: nowTimeStr,
      actor: currentUser ? currentUser.name : 'Bank Officer',
      actorRole: currentUser?.designation || 'Credit Operations Desk',
      action: 'Collateral Security Details Updated',
      details: `Updated collateral specifications for ${updatedCol.collateralNumber || updatedCol.collateralId}: ${propertyType}, ${serviceTierCode}, ${fullAddress}, Built-up ${builtUpArea} sq.ft.`,
    };

    const updatedApp: ValuationApplication = {
      ...application,
      collateralsList: updatedList,
      collateral: isPrimary
        ? {
            ...application.collateral,
            ...updatedCol,
            propertyAddress: fullAddress,
            flatHouseNo: flatHouseNo.trim(),
            addressLine1: addressLine1.trim(),
            addressLine2: addressLine2.trim(),
            landmark: landmark.trim(),
            city: city.trim(),
            state: state.trim(),
            pinCode: pinCode.trim(),
            propertyType,
            serviceTierCode,
            serviceTierName,
            builtUpAreaSqFt: Number(builtUpArea) || 0,
            plotAreaSqFt: Number(plotArea) || 0,
            carpetAreaSqFt: Number(carpetArea) || Math.round((Number(builtUpArea) || 0) * 0.85),
            propertyUsage: propertyUsage as any,
          }
        : application.collateral,
      serviceTierCode: isPrimary ? serviceTierCode : application.serviceTierCode,
      serviceTierName: isPrimary ? serviceTierName : application.serviceTierName,
      auditLogs: [editAuditLog, ...(application.auditLogs || [])],
    };

    // If address changed on a WIP case with active agency mandates, trigger bank policy confirmation
    if (isAddressChanged && isWipCase) {
      setOldAddressPreview(oldAddress);
      setNewAddressPreview(fullAddress);
      setActiveAgenciesToCancel(activeVendors.map((v) => v.vendorName || v.parentVendorId));
      setPendingSaveApp(updatedApp);
      setShowAddressWarning(true);
      return;
    }

    // Direct save
    onSave(updatedApp);
    onClose();
  };

  const handleConfirmAddressChangeAndCancelAgency = () => {
    if (!pendingSaveApp) return;

    const nowTimeStr = new Date().toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });

    const updatedColList = (pendingSaveApp.collateralsList || []).map((col, idx) => {
      if (idx === activeIdx) {
        const cancelledVendors: VendorAssignment[] = (col.assignedVendors || []).map((v) => {
          if (v.vendorStatus !== 'Cancelled' && v.vendorStatus !== 'Report Submitted') {
            return {
              ...v,
              vendorStatus: 'Cancelled' as any,
              cancellationReason: 'Collateral property address modified while WIP',
              cancelledAt: nowTimeStr,
              cancelledBy: currentUser ? currentUser.name : 'Bank Officer',
            };
          }
          return v;
        });
        return {
          ...col,
          assignedVendors: cancelledVendors,
          valuationStatus: 'Pending Assignment',
        };
      }
      return col;
    });

    const isPrimary = activeIdx === 0;
    const targetCol = updatedColList[activeIdx];

    const cancellationLog: AuditLogItem = {
      id: `LOG-ADDR-CANCEL-${Date.now()}`,
      timestamp: nowTimeStr,
      actor: currentUser ? currentUser.name : 'Bank Officer',
      actorRole: currentUser?.designation || 'Credit Operations Desk',
      action: 'Property Address Changed on WIP - Agency Requests Cancelled',
      details: `Property address modified on WIP case for collateral ${targetCol.collateralNumber || targetCol.collateralId}. Existing agency request(s) raised to [${activeAgenciesToCancel.join(
        ', '
      )}] were automatically cancelled in compliance with bank policy. Fresh agency assignment is required.`,
    };

    const finalApp: ValuationApplication = {
      ...pendingSaveApp,
      collateralsList: updatedColList,
      collateral: isPrimary
        ? {
            ...pendingSaveApp.collateral,
            assignedVendors: targetCol.assignedVendors,
          }
        : pendingSaveApp.collateral,
      assignedVendors: isPrimary ? targetCol.assignedVendors : pendingSaveApp.assignedVendors,
      currentStage: 'VENDOR_ASSIGNMENT_PENDING',
      auditLogs: [cancellationLog, ...(pendingSaveApp.auditLogs || [])],
    };

    setShowAddressWarning(false);
    setPendingSaveApp(null);
    onSave(finalApp);
    onClose();
  };

  return (
    <div
      id="modal-edit-collateral"
      className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="bg-white rounded-2xl max-w-3xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh] animate-in fade-in zoom-in-95 duration-150">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-700">
              <Building2 className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-900">Edit Collateral Property</h3>
                <span className="font-mono text-xs font-bold text-blue-800 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                  {currentCol.collateralNumber || currentCol.collateralId}
                </span>
                <span className="text-[10px] font-mono font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                  {application.id}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Update property specifications, service tier, address particulars, and dimensions
              </p>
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

        {/* Multi-Collateral Selector Bar (if > 1 collateral exists) */}
        {collateralsList.length > 1 && (
          <div className="px-6 py-2.5 bg-slate-50/60 border-b border-slate-200 flex items-center gap-2 overflow-x-auto">
            <span className="text-xs font-bold text-slate-500 shrink-0">Switch Collateral:</span>
            <div className="flex items-center gap-1.5">
              {collateralsList.map((c, i) => (
                <button
                  key={c.collateralId || i}
                  type="button"
                  onClick={() => handleSwitchCollateral(i)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                    activeIdx === i
                      ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {c.collateralNumber || `COL-00${i + 1}`}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Modal Form Content */}
        <form onSubmit={handleFormSubmit} className="p-6 overflow-y-auto space-y-4 flex-1">
          {/* Section 1: Collateral Classification & Service Tier */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Collateral Number <span className="text-rose-500">*</span>
              </label>
              <input
                id="edit-collateral-number"
                type="text"
                value={collateralNumber}
                onChange={(e) => {
                  setCollateralNumber(e.target.value.toUpperCase());
                  if (errors.collateralNumber) setErrors((prev) => ({ ...prev, collateralNumber: '' }));
                }}
                className={`w-full px-3 py-2 border rounded-lg text-xs font-mono font-bold uppercase focus:outline-hidden bg-white ${
                  errors.collateralNumber
                    ? 'border-rose-400 bg-rose-50/40 ring-1 ring-rose-200'
                    : 'border-slate-200 text-blue-900 focus:border-blue-500'
                }`}
              />
              {errors.collateralNumber && (
                <p className="text-[11px] text-rose-600 font-medium mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3 shrink-0" />
                  <span>{errors.collateralNumber}</span>
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Product Type / Property Category <span className="text-rose-500">*</span>
              </label>
              <select
                id="edit-collateral-property-type"
                value={propertyType}
                onChange={(e) => setPropertyType(e.target.value as any)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-semibold focus:border-blue-500 focus:outline-hidden bg-white cursor-pointer"
              >
                {INITIAL_PROPERTY_TYPE_MASTERS.map((m) => (
                  <option key={m.id} value={m.propertyType}>
                    {m.propertyType}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Service Tier (Valuer Master)</span>
                </span>
                {getOngoingAgencyAssignments(currentCol.assignedVendors).length > 0 && (
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                    Ongoing Request Active
                  </span>
                )}
              </label>
              <select
                id="edit-collateral-service-tier"
                value={serviceTierCode}
                onChange={(e) => {
                  const code = e.target.value;
                  const ongoingReqs = getOngoingAgencyAssignments(currentCol.assignedVendors);
                  if (ongoingReqs.length > 0) {
                    const reqIds = ongoingReqs
                      .map((r) => r.requestId || r.assignmentId || r.agencyName)
                      .filter(Boolean)
                      .join(', ');
                    setServiceTierAlert(
                      `An agency valuation request (${reqIds}) is already ongoing. Modifying the Service Tier will impact the applicable charge matrix for the request, so please cancel or complete the ongoing request before modifying.`
                    );
                    return;
                  }
                  setServiceTierAlert(null);
                  const matched = effectiveServiceTiers.find((t) => t.tierCode === code);
                  setServiceTierCode(code);
                  setServiceTierName(matched?.tierName || '');
                }}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-semibold focus:border-indigo-500 focus:outline-hidden bg-white cursor-pointer"
              >
                <option value="">-- Select Service Tier --</option>
                {effectiveServiceTiers.map((tier) => (
                  <option key={tier.id || tier.tierCode} value={tier.tierCode}>
                    {tier.tierName}
                  </option>
                ))}
              </select>
              {serviceTierAlert && (
                <div className="mt-2 p-2.5 bg-amber-50 border border-amber-300 rounded-lg text-[11px] text-amber-900 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <span className="font-medium leading-relaxed">{serviceTierAlert}</span>
                </div>
              )}
              {serviceTierName && !serviceTierAlert && (
                <p className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
                  <span className="font-semibold text-slate-700">Selected Tier:</span> {serviceTierName}
                </p>
              )}
            </div>
          </div>

          {/* Section 2: Property Location & Fractured Address */}
          <div className="bg-slate-50/80 p-4 rounded-xl border border-slate-200 space-y-3">
            <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-blue-600" />
              <span>Property Location & Address</span>
            </h4>

            {/* Flat / House / Unit No */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Flat / House / Unit / Premises No <span className="text-rose-500">*</span>
              </label>
              <input
                id="edit-collateral-flat-no"
                type="text"
                placeholder="e.g. Unit 604, Tower C, Imperial Heights"
                value={flatHouseNo}
                onChange={(e) => {
                  setFlatHouseNo(e.target.value);
                  if (errors.flatHouseNo) setErrors((prev) => ({ ...prev, flatHouseNo: '' }));
                }}
                className={`w-full px-3 py-2 border rounded-lg text-xs font-medium focus:outline-hidden bg-white ${
                  errors.flatHouseNo
                    ? 'border-rose-400 bg-rose-50/40 ring-1 ring-rose-200'
                    : 'border-slate-200 focus:border-blue-500'
                }`}
              />
              {errors.flatHouseNo && (
                <p className="text-[11px] text-rose-600 font-medium mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3 shrink-0" />
                  <span>{errors.flatHouseNo}</span>
                </p>
              )}
            </div>

            {/* Address Line 1 */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Address Line 1 (Street / Society / Building Name) <span className="text-rose-500">*</span>
              </label>
              <input
                id="edit-collateral-address-1"
                type="text"
                placeholder="e.g. Royal Palms Boulevard, 24th Main Road"
                value={addressLine1}
                onChange={(e) => {
                  setAddressLine1(e.target.value);
                  if (errors.addressLine1) setErrors((prev) => ({ ...prev, addressLine1: '' }));
                }}
                className={`w-full px-3 py-2 border rounded-lg text-xs font-medium focus:outline-hidden bg-white ${
                  errors.addressLine1
                    ? 'border-rose-400 bg-rose-50/40 ring-1 ring-rose-200'
                    : 'border-slate-200 focus:border-blue-500'
                }`}
              />
              {errors.addressLine1 && (
                <p className="text-[11px] text-rose-600 font-medium mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3 shrink-0" />
                  <span>{errors.addressLine1}</span>
                </p>
              )}
            </div>

            {/* Address Line 2 */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Address Line 2 (Locality / Phase / Sector)
              </label>
              <input
                id="edit-collateral-address-2"
                type="text"
                placeholder="e.g. Sector 5, HSR Layout Extension"
                value={addressLine2}
                onChange={(e) => setAddressLine2(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-medium focus:border-blue-500 focus:outline-hidden bg-white"
              />
            </div>

            {/* Landmark, City, State, PIN Code Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Landmark / Proximity</label>
                <input
                  id="edit-collateral-landmark"
                  type="text"
                  placeholder="e.g. Opp Central Metro Station"
                  value={landmark}
                  onChange={(e) => setLandmark(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-medium focus:border-blue-500 focus:outline-hidden bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  City <span className="text-rose-500">*</span>
                </label>
                <input
                  id="edit-collateral-city"
                  type="text"
                  placeholder="e.g. Bengaluru"
                  value={city}
                  onChange={(e) => {
                    setCity(e.target.value);
                    if (errors.city) setErrors((prev) => ({ ...prev, city: '' }));
                  }}
                  className={`w-full px-3 py-2 border rounded-lg text-xs font-medium focus:outline-hidden bg-white ${
                    errors.city ? 'border-rose-400 bg-rose-50/40' : 'border-slate-200 focus:border-blue-500'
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
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  State <span className="text-rose-500">*</span>
                </label>
                <input
                  id="edit-collateral-state"
                  type="text"
                  placeholder="e.g. Karnataka"
                  value={state}
                  onChange={(e) => {
                    setState(e.target.value);
                    if (errors.state) setErrors((prev) => ({ ...prev, state: '' }));
                  }}
                  className={`w-full px-3 py-2 border rounded-lg text-xs font-medium focus:outline-hidden bg-white ${
                    errors.state ? 'border-rose-400 bg-rose-50/40' : 'border-slate-200 focus:border-blue-500'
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
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  PIN Code <span className="text-rose-500">*</span>
                </label>
                <input
                  id="edit-collateral-pincode"
                  type="text"
                  maxLength={6}
                  placeholder="e.g. 560102"
                  value={pinCode}
                  onChange={(e) => {
                    setPinCode(e.target.value);
                    if (errors.pinCode) setErrors((prev) => ({ ...prev, pinCode: '' }));
                  }}
                  className={`w-full px-3 py-2 border rounded-lg text-xs font-mono font-bold focus:outline-hidden bg-white ${
                    errors.pinCode ? 'border-rose-400 bg-rose-50/40' : 'border-slate-200 focus:border-blue-500'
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

          {/* Section 3: Dimensions & Specifications */}
          <div className="bg-slate-50/80 p-4 rounded-xl border border-slate-200 space-y-3">
            <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <Maximize2 className="w-3.5 h-3.5 text-indigo-600" />
              <span>Property Dimensions & Specifications</span>
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Built-Up Area (Sq.Ft) <span className="text-rose-500">*</span>
                </label>
                <input
                  id="edit-collateral-builtup"
                  type="number"
                  placeholder="e.g. 1650"
                  value={builtUpArea}
                  onChange={(e) => {
                    const v = e.target.value === '' ? '' : Number(e.target.value);
                    setBuiltUpArea(v);
                    if (errors.builtUpArea) setErrors((prev) => ({ ...prev, builtUpArea: '' }));
                  }}
                  className={`w-full px-3 py-2 border rounded-lg text-xs font-medium focus:outline-hidden bg-white ${
                    errors.builtUpArea ? 'border-rose-400 bg-rose-50/40' : 'border-slate-200 focus:border-blue-500'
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
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Carpet Area (Sq.Ft)
                </label>
                <input
                  id="edit-collateral-carpet"
                  type="number"
                  placeholder="e.g. 1380"
                  value={carpetArea}
                  onChange={(e) => setCarpetArea(e.target.value === '' ? '' : Number(e.target.value))}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-medium focus:border-blue-500 focus:outline-hidden bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Plot / Land Area (Sq.Ft)
                </label>
                <input
                  id="edit-collateral-plot"
                  type="number"
                  placeholder="e.g. 2400"
                  value={plotArea}
                  onChange={(e) => setPlotArea(e.target.value === '' ? '' : Number(e.target.value))}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-medium focus:border-blue-500 focus:outline-hidden bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Property Usage</label>
                <select
                  id="edit-collateral-usage"
                  value={propertyUsage}
                  onChange={(e) => setPropertyUsage(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-semibold focus:border-blue-500 focus:outline-hidden bg-white cursor-pointer"
                >
                  <option value="Self-Occupied">Self-Occupied</option>
                  <option value="Rented">Rented / Tenanted</option>
                  <option value="Vacant">Vacant</option>
                  <option value="Under Construction">Under Construction</option>
                </select>
              </div>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
            <span className="text-xs text-slate-400">
              Modifications will be logged in the immutable audit trail.
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 font-semibold text-xs transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                id="btn-save-collateral-changes"
                type="submit"
                className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save Collateral Details</span>
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* Address Change Warning Prompt on WIP Cases */}
      {showAddressWarning && (
        <div
          id="modal-address-change-warning-prompt"
          className="fixed inset-0 z-60 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
        >
          <div className="bg-white rounded-2xl max-w-xl w-full shadow-2xl border-2 border-amber-400 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="px-6 py-4 bg-amber-500 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center text-white">
                  <AlertTriangle className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Property Address Change Warning</h3>
                  <p className="text-xs text-amber-100 font-medium">
                    Mandatory Policy Rule: Work-in-Progress (WIP) Case
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAddressWarning(false)}
                className="p-1 rounded-lg text-white hover:bg-white/20 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs text-slate-700">
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 space-y-2">
                <p className="font-bold text-amber-950 text-sm">
                  Notice: Existing valuation requests raised to agencies will be cancelled!
                </p>
                <p className="text-amber-900 leading-relaxed">
                  You are changing the property address on a <strong>Work-in-Progress (WIP)</strong> case. Under Bank Credit Policy, physical site survey and appraisal mandates cannot proceed with an altered location.
                </p>
                <p className="text-amber-900 font-semibold">
                  Existing agency assignments will be <strong>automatically cancelled</strong> and marked in the audit log. A <strong>fresh agency assignment</strong> will be required for the new address.
                </p>
              </div>

              <div className="border border-slate-200 rounded-xl p-3.5 bg-slate-50/60 space-y-2.5">
                <div className="flex items-center justify-between border-b border-slate-200/80 pb-2">
                  <span className="font-bold text-slate-900 font-mono text-xs">
                    Collateral: {currentCol.collateralNumber || currentCol.collateralId}
                  </span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                    Address Changed
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                  <div className="p-2 rounded-lg bg-rose-50 border border-rose-200">
                    <span className="font-bold text-rose-900 block mb-0.5">Previous Address:</span>
                    <span className="text-rose-800 line-through">{oldAddressPreview}</span>
                  </div>
                  <div className="p-2 rounded-lg bg-emerald-50 border border-emerald-200">
                    <span className="font-bold text-emerald-900 block mb-0.5">New Address:</span>
                    <span className="text-emerald-800 font-medium">{newAddressPreview}</span>
                  </div>
                </div>

                {activeAgenciesToCancel.length > 0 && (
                  <div className="pt-2 border-t border-slate-200/80">
                    <span className="font-bold text-slate-700 block mb-1">
                      Agencies to be Cancelled ({activeAgenciesToCancel.length}):
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {activeAgenciesToCancel.map((agency, aIdx) => (
                        <span
                          key={aIdx}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-rose-100 text-rose-900 border border-rose-200"
                        >
                          <Ban className="w-3 h-3 text-rose-600" />
                          <span>{agency}</span>
                          <span className="text-[10px] text-rose-700">(Cancelled)</span>
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setShowAddressWarning(false)}
                className="px-4 py-2 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 font-semibold text-xs cursor-pointer transition-colors"
              >
                Keep Previous Address / Go Back
              </button>

              <button
                type="button"
                id="btn-confirm-address-change-cancel-agency"
                onClick={handleConfirmAddressChangeAndCancelAgency}
                className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-xs flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Check className="w-4 h-4" />
                <span>Confirm Address Change & Cancel Existing Agency Requests</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
