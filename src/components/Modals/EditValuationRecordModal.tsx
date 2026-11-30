import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  Building2,
  User,
  CreditCard,
  Save,
  AlertCircle,
  MapPin,
  CheckCircle2,
  AlertTriangle,
  Ban,
  Check,
  Plus,
  Layers,
  Maximize2,
} from 'lucide-react';
import {
  ValuationApplication,
  BankBranch,
  UserProfile,
  CollateralEntry,
  PropertyType,
  AuditLogItem,
  ServiceTierMaster,
  VendorAssignment,
} from '../../types';
import {
  INITIAL_PROPERTY_TYPE_MASTERS,
  INITIAL_SERVICE_TIER_MASTERS,
  isValuerServiceTier,
  getOngoingAgencyAssignments,
} from '../../utils/tariffHelpers';

const PROPERTY_TYPES: PropertyType[] = [
  'Residential Apartment',
  'Independent Villa',
  'Commercial Office',
  'Commercial Retail/Shop',
  'Commercial Office / Retail',
  'Industrial Plot / Warehouse',
  'Residential Plot / Land',
  'Agricultural Land',
];

const PIN_REGEX = /^[1-9][0-9]{5}$/;

interface AddressChangeWarningItem {
  collateralId: string;
  collateralNumber: string;
  oldAddress: string;
  newAddress: string;
  activeAgencies: string[];
}

interface AddressWarningPromptState {
  items: AddressChangeWarningItem[];
  pendingUpdatedApp: ValuationApplication;
}

interface EditValuationRecordModalProps {
  isOpen: boolean;
  onClose: () => void;
  application: ValuationApplication | null;
  branches: BankBranch[];
  serviceTiers?: ServiceTierMaster[];
  currentUser?: UserProfile | null;
  onSave: (updatedApp: ValuationApplication) => void;
  initialTab?: 'customer' | 'loan' | 'collateral';
  initialCollateralIdx?: number;
}

export const EditValuationRecordModal: React.FC<EditValuationRecordModalProps> = ({
  isOpen,
  onClose,
  application,
  branches,
  serviceTiers = [],
  currentUser,
  onSave,
  initialTab = 'customer',
  initialCollateralIdx = 0,
}) => {
  const effectiveServiceTiers = useMemo(() => {
    const pool = serviceTiers && serviceTiers.length > 0 ? serviceTiers : INITIAL_SERVICE_TIER_MASTERS;
    return pool.filter(isValuerServiceTier);
  }, [serviceTiers]);

  const [activeTab, setActiveTab] = useState<'customer' | 'loan' | 'collateral'>('customer');
  const [activeCollateralIdx, setActiveCollateralIdx] = useState(0);

  // Address Change Warning Prompt State
  const [addressWarningData, setAddressWarningData] = useState<AddressWarningPromptState | null>(null);
  const [serviceTierAlert, setServiceTierAlert] = useState<string>('');

  // Customer Form State (Cleaned per current module)
  const [customerName, setCustomerName] = useState('');
  const [customerMobile, setCustomerMobile] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');

  // Loan Form State (Cleaned per current module)
  const [caseReferenceNumber, setCaseReferenceNumber] = useState('');
  const [sanctionedAmount, setSanctionedAmount] = useState<number | ''>('');
  const [selectedBranchCode, setSelectedBranchCode] = useState('');

  // Collaterals State
  const [collaterals, setCollaterals] = useState<CollateralEntry[]>([]);

  // Errors
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (application && isOpen) {
      if (initialTab) {
        setActiveTab(initialTab);
      }
      if (initialCollateralIdx !== undefined) {
        setActiveCollateralIdx(initialCollateralIdx);
      }
      setAddressWarningData(null);

      // Borrower particulars
      setCustomerName(application.customer?.name || '');
      setCustomerMobile(application.customer?.mobile || '');
      setCustomerEmail(application.customer?.email || '');

      // Loan particulars
      setCaseReferenceNumber(
        application.loan?.caseReferenceNumber ||
          application.caseReferenceNumber ||
          application.loan?.loanAppNo ||
          ''
      );
      setSanctionedAmount(
        application.loan?.sanctionedAmount || application.loan?.requestedAmount || ''
      );
      setSelectedBranchCode(
        application.branchCode ||
          application.loan?.branchCode ||
          branches[0]?.branchCode ||
          'BLR-HSR'
      );

      // Collateral particulars
      const colList: CollateralEntry[] =
        application.collateralsList && application.collateralsList.length > 0
          ? JSON.parse(JSON.stringify(application.collateralsList)).map((c: CollateralEntry, idx: number) => ({
              ...c,
              serviceTierCode:
                c.serviceTierCode ||
                (idx === 0 ? application.collateral?.serviceTierCode || application.serviceTierCode : '') ||
                '',
              serviceTierName:
                c.serviceTierName ||
                (idx === 0 ? application.collateral?.serviceTierName || application.serviceTierName : '') ||
                '',
            }))
          : [
              {
                collateralId: application.collateralId || 'COL-001',
                collateralNumber:
                  application.collateral?.collateralNumber || application.collateralId || 'COL-001',
                propertyType: application.collateral?.propertyType || 'Residential Apartment',
                serviceTierCode:
                  application.collateral?.serviceTierCode || application.serviceTierCode || '',
                serviceTierName:
                  application.collateral?.serviceTierName || application.serviceTierName || '',
                flatHouseNo: application.collateral?.flatHouseNo || '',
                addressLine1: application.collateral?.addressLine1 || '',
                addressLine2: application.collateral?.addressLine2 || '',
                propertyAddress: application.collateral?.propertyAddress || '',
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

      setCollaterals(colList);
      setServiceTierAlert('');
      setErrors({});
    }
  }, [application, branches, isOpen, initialTab, initialCollateralIdx]);

  if (!isOpen || !application) return null;

  const currentCol = collaterals[activeCollateralIdx] || collaterals[0];

  const getOngoingRequestsForCollateral = (col: CollateralEntry | undefined, idx: number) => {
    if (!col) return [];
    const origCol = application?.collateralsList?.find((x) => x.collateralId === col.collateralId);
    const vendors = [
      ...(origCol?.assignedVendors || []),
      ...(col.assignedVendors || []),
      ...(idx === 0
        ? (application?.assignedVendors || []).filter(
            (v) => !v.collateralId || v.collateralId === col.collateralId
          )
        : []),
    ];
    return getOngoingAgencyAssignments(vendors);
  };

  const currentColOngoingRequests = getOngoingRequestsForCollateral(currentCol, activeCollateralIdx);

  const updateCurrentCollateral = (patch: Partial<CollateralEntry>) => {
    setCollaterals((prev) => {
      const copy = [...prev];
      if (copy[activeCollateralIdx]) {
        copy[activeCollateralIdx] = { ...copy[activeCollateralIdx], ...patch };
      }
      return copy;
    });
  };

  const handleAddNewCollateral = () => {
    const nextIdx = collaterals.length + 1;
    const newColId = `COL-${String(nextIdx).padStart(3, '0')}`;
    const newEntry: CollateralEntry = {
      collateralId: newColId,
      collateralNumber: `COL-${String(nextIdx).padStart(3, '0')}`,
      propertyType: 'Residential Apartment',
      serviceTierCode: '',
      serviceTierName: '',
      propertyAddress: '',
      flatHouseNo: '',
      addressLine1: '',
      addressLine2: '',
      landmark: '',
      city: application?.collateral?.city || 'Bengaluru',
      state: application?.collateral?.state || 'Karnataka',
      pinCode: '',
      builtUpAreaSqFt: 1200,
      plotAreaSqFt: 0,
      carpetAreaSqFt: 1020,
      propertyUsage: 'Self-Occupied',
      assignedVendors: [],
      status: 'ACTIVE',
      isCancelled: false,
    };
    setCollaterals((prev) => [...prev, newEntry]);
    setActiveCollateralIdx(collaterals.length);
    setServiceTierAlert('');
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};

    if (!customerName.trim()) {
      errs.customerName = 'Customer name is required';
    }
    if (!customerMobile.trim()) {
      errs.customerMobile = 'Mobile number is required';
    }
    if (!caseReferenceNumber.trim()) {
      errs.caseReferenceNumber = 'Case reference number is required';
    }
    if (sanctionedAmount === '' || Number(sanctionedAmount) <= 0) {
      errs.sanctionedAmount = 'Sanctioned amount must be greater than 0';
    }

    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      if (errs.customerName || errs.customerMobile) {
        setActiveTab('customer');
      } else if (errs.caseReferenceNumber || errs.sanctionedAmount) {
        setActiveTab('loan');
      }
      return;
    }

    // Block Service Tier change if any collateral has an ongoing assigned agency request
    for (let idx = 0; idx < collaterals.length; idx++) {
      const c = collaterals[idx];
      const origCol =
        application.collateralsList?.find((x) => x.collateralId === c.collateralId) ||
        (idx === 0 ? application.collateral : null);
      const origTierCode =
        origCol?.serviceTierCode || (idx === 0 ? application.serviceTierCode || '' : '');
      const ongoing = getOngoingRequestsForCollateral(c, idx);
      if (ongoing.length > 0 && (c.serviceTierCode || '') !== origTierCode) {
        setActiveTab('collateral');
        setActiveCollateralIdx(idx);
        setServiceTierAlert(
          'Charge Matrix Impact Alert: An agency is already assigned to this collateral with an active/ongoing request. Modifying the Service Tier will impact the charge matrix for the request, so cancellation or completion of the ongoing request is required before saving.'
        );
        return;
      }
    }

    const branchObj = branches.find((b) => b.branchCode === selectedBranchCode);
    const branchName = branchObj ? branchObj.branchName : application.branchName;

    const primaryCol = collaterals[0] || currentCol;
    const fullPrimaryAddress = [
      primaryCol.flatHouseNo,
      primaryCol.addressLine1,
      primaryCol.addressLine2,
      primaryCol.landmark,
      primaryCol.city,
      primaryCol.state,
      primaryCol.pinCode,
    ]
      .filter(Boolean)
      .join(', ');

    const nowTimeStr = new Date().toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });

    const updatedApp: ValuationApplication = {
      ...application,
      caseReferenceNumber: caseReferenceNumber.trim(),
      branchCode: selectedBranchCode,
      branchName,
      lastUpdatedAt: nowTimeStr,
      customer: {
        ...application.customer,
        name: customerName.trim(),
        mobile: customerMobile.trim(),
        email: customerEmail.trim() || application.customer?.email || '',
      },
      loan: {
        ...application.loan,
        loanAppNo: caseReferenceNumber.trim(),
        caseReferenceNumber: caseReferenceNumber.trim(),
        requestedAmount: Number(sanctionedAmount) || application.loan.requestedAmount,
        sanctionedAmount: Number(sanctionedAmount) || application.loan.sanctionedAmount,
        branchCode: selectedBranchCode,
        branchName,
      },
      collateralsList: collaterals.map((c) => ({
        ...c,
        propertyAddress:
          [c.flatHouseNo, c.addressLine1, c.addressLine2, c.landmark, c.city, c.state, c.pinCode]
            .filter(Boolean)
            .join(', ') || c.propertyAddress,
      })),
      collateral: {
        ...application.collateral,
        collateralNumber: primaryCol.collateralNumber || primaryCol.collateralId,
        propertyType: primaryCol.propertyType,
        serviceTierCode: primaryCol.serviceTierCode,
        serviceTierName: primaryCol.serviceTierName,
        flatHouseNo: primaryCol.flatHouseNo,
        addressLine1: primaryCol.addressLine1,
        addressLine2: primaryCol.addressLine2,
        propertyAddress: fullPrimaryAddress || application.collateral.propertyAddress,
        landmark: primaryCol.landmark,
        city: primaryCol.city,
        state: primaryCol.state,
        pinCode: primaryCol.pinCode,
        plotAreaSqFt: primaryCol.plotAreaSqFt,
        builtUpAreaSqFt: primaryCol.builtUpAreaSqFt,
        carpetAreaSqFt: primaryCol.carpetAreaSqFt,
        propertyUsage: primaryCol.propertyUsage as any,
      },
      serviceTierCode: primaryCol.serviceTierCode || '',
      serviceTierName: primaryCol.serviceTierName || '',
      auditLogs: [
        {
          id: `LOG-ADM-${Date.now()}`,
          timestamp: nowTimeStr,
          actor: currentUser ? currentUser.name : 'Bank Officer',
          actorRole: currentUser?.designation || 'Credit Operations Desk',
          action: 'Application Record Updated',
          details: `Application record updated: Borrower: ${customerName}, Case Ref: ${caseReferenceNumber}, Sanctioned: ₹${Number(
            sanctionedAmount
          ).toLocaleString('en-IN')}, Branch: ${branchName}.`,
        },
        ...(application.auditLogs || []),
      ],
    };

    // Address Change Warning on Active Cases
    const isActiveCase =
      application.currentStage !== 'ACCEPTED' && application.currentStage !== 'REVOKED';
    const addressChangeWarnings: AddressChangeWarningItem[] = [];

    if (isActiveCase) {
      collaterals.forEach((c, idx) => {
        const origCol =
          application.collateralsList?.find((x) => x.collateralId === c.collateralId) ||
          (idx === 0 ? application.collateral : null);

        const newAddr = [
          c.flatHouseNo,
          c.addressLine1,
          c.addressLine2,
          c.landmark,
          c.city,
          c.state,
          c.pinCode,
        ]
          .filter(Boolean)
          .join(', ')
          .trim();

        const oldAddr = (
          origCol?.propertyAddress ||
          [
            origCol?.flatHouseNo,
            origCol?.addressLine1,
            origCol?.addressLine2,
            origCol?.landmark,
            origCol?.city,
            origCol?.state,
            origCol?.pinCode,
          ]
            .filter(Boolean)
            .join(', ')
        ).trim();

        if (newAddr && oldAddr && newAddr.toLowerCase() !== oldAddr.toLowerCase()) {
          const activeAgencies = (origCol?.assignedVendors || [])
            .filter((v) => v.vendorStatus !== 'Cancelled' && (v as any).status !== 'CANCELLED')
            .map(
              (v) =>
                v.parentVendorName ||
                v.agencyName ||
                v.vendorName ||
                (v as any).firmName ||
                v.parentVendorId
            );

          if (activeAgencies.length > 0) {
            addressChangeWarnings.push({
              collateralId: c.collateralId,
              collateralNumber: c.collateralNumber || c.collateralId,
              oldAddress: oldAddr,
              newAddress: newAddr,
              activeAgencies,
            });
          }
        }
      });
    }

    if (addressChangeWarnings.length > 0) {
      setAddressWarningData({
        items: addressChangeWarnings,
        pendingUpdatedApp: updatedApp,
      });
      return;
    }

    onSave(updatedApp);
    onClose();
  };

  const handleConfirmAddressChange = () => {
    if (!addressWarningData) return;
    const { items, pendingUpdatedApp } = addressWarningData;

    const nowTimeStr = new Date().toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });

    const affectedColIds = new Set(items.map((i) => i.collateralId));
    const allCancelledAgencies: string[] = [];

    const updatedCollateralsList = (pendingUpdatedApp.collateralsList || []).map((col) => {
      if (affectedColIds.has(col.collateralId)) {
        const cancelledVendors: VendorAssignment[] = (col.assignedVendors || []).map((v) => {
          if (v.vendorStatus !== 'Cancelled' && (v as any).status !== 'CANCELLED') {
            const agencyName =
              v.parentVendorName || v.agencyName || v.vendorName || v.parentVendorId;
            if (!allCancelledAgencies.includes(agencyName)) {
              allCancelledAgencies.push(agencyName);
            }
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

    const primaryCol = updatedCollateralsList[0] || pendingUpdatedApp.collateral;
    const updatedPrimaryAssignedVendors = primaryCol.assignedVendors || [];

    const cancellationAuditLog: AuditLogItem = {
      id: `LOG-ADDR-${Date.now()}`,
      timestamp: nowTimeStr,
      actor: currentUser ? currentUser.name : 'Bank Officer',
      actorRole: currentUser?.designation || 'Credit Operations Desk',
      action: 'Property Address Changed on WIP - Agency Requests Cancelled',
      details: `Property address modified on WIP case for collateral(s): ${items
        .map((i) => i.collateralNumber)
        .join(', ')}. Existing agency request(s) raised to [${allCancelledAgencies.join(
        ', '
      )}] were automatically cancelled in compliance with bank policy. Fresh agency assignment is required.`,
    };

    const finalApp: ValuationApplication = {
      ...pendingUpdatedApp,
      collateralsList: updatedCollateralsList,
      collateral: {
        ...pendingUpdatedApp.collateral,
        assignedVendors: primaryCol.assignedVendors,
      },
      assignedVendors: updatedPrimaryAssignedVendors,
      currentStage: 'VENDOR_ASSIGNMENT_PENDING',
      auditLogs: [cancellationAuditLog, ...(pendingUpdatedApp.auditLogs || [])],
    };

    setAddressWarningData(null);
    onSave(finalApp);
    onClose();
  };

  return (
    <div
      id="modal-edit-valuation-record"
      className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="bg-white rounded-2xl max-w-3xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh] animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-700">
              <Building2 className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-900">Modify Valuation Record</h3>
                <span className="font-mono text-xs font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                  {application.id}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Update customer particulars, loan terms, and collateral specifications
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

        {/* Tab Navigation */}
        <div className="flex items-center gap-1 px-6 pt-3 border-b border-slate-200 bg-white">
          <button
            id="tab-edit-customer"
            type="button"
            onClick={() => setActiveTab('customer')}
            className={`flex items-center gap-2 px-3 py-2 border-b-2 text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'customer'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            <span>Borrower Details</span>
            {errors.customerName && <AlertCircle className="w-3 h-3 text-rose-500" />}
          </button>

          <button
            id="tab-edit-loan"
            type="button"
            onClick={() => setActiveTab('loan')}
            className={`flex items-center gap-2 px-3 py-2 border-b-2 text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'loan'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            <CreditCard className="w-3.5 h-3.5" />
            <span>Loan & Branch</span>
            {errors.sanctionedAmount && <AlertCircle className="w-3 h-3 text-rose-500" />}
          </button>

          <button
            id="tab-edit-collateral"
            type="button"
            onClick={() => setActiveTab('collateral')}
            className={`flex items-center gap-2 px-3 py-2 border-b-2 text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'collateral'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>Collateral Particulars ({collaterals.length})</span>
          </button>
        </div>

        {/* Content Body */}
        <form onSubmit={handleSave} className="p-6 overflow-y-auto space-y-4 flex-1">
          {/* TAB 1: CUSTOMER (Only current module fields) */}
          {activeTab === 'customer' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Borrower / Customer Full Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="edit-customer-name"
                    type="text"
                    value={customerName}
                    onChange={(e) => {
                      setCustomerName(e.target.value);
                      if (errors.customerName) setErrors((prev) => ({ ...prev, customerName: '' }));
                    }}
                    className={`w-full px-3 py-2 border rounded-lg text-xs font-medium focus:outline-hidden bg-white ${
                      errors.customerName
                        ? 'border-rose-400 bg-rose-50/40 ring-1 ring-rose-200'
                        : 'border-slate-200 focus:border-blue-500'
                    }`}
                  />
                  {errors.customerName && (
                    <p className="text-[11px] text-rose-600 font-medium mt-1">{errors.customerName}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Contact Mobile Number <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="edit-customer-mobile"
                    type="text"
                    value={customerMobile}
                    onChange={(e) => {
                      setCustomerMobile(e.target.value);
                      if (errors.customerMobile) setErrors((prev) => ({ ...prev, customerMobile: '' }));
                    }}
                    className={`w-full px-3 py-2 border rounded-lg text-xs font-medium focus:outline-hidden bg-white ${
                      errors.customerMobile
                        ? 'border-rose-400 bg-rose-50/40 ring-1 ring-rose-200'
                        : 'border-slate-200 focus:border-blue-500'
                    }`}
                  />
                  {errors.customerMobile && (
                    <p className="text-[11px] text-rose-600 font-medium mt-1">{errors.customerMobile}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Email Address</label>
                  <input
                    id="edit-customer-email"
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-medium focus:border-blue-500 focus:outline-hidden bg-white"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: LOAN & FACILITY (Only current module fields) */}
          {activeTab === 'loan' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    LOS Case Reference / Application No <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="edit-case-ref"
                    type="text"
                    value={caseReferenceNumber}
                    onChange={(e) => {
                      setCaseReferenceNumber(e.target.value.toUpperCase());
                      if (errors.caseReferenceNumber)
                        setErrors((prev) => ({ ...prev, caseReferenceNumber: '' }));
                    }}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono font-bold uppercase focus:border-blue-500 focus:outline-hidden bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Sanctioned / Requested Facility Amount (₹) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="edit-sanctioned-amount"
                    type="number"
                    value={sanctionedAmount}
                    onChange={(e) => {
                      setSanctionedAmount(e.target.value === '' ? '' : Number(e.target.value));
                      if (errors.sanctionedAmount)
                        setErrors((prev) => ({ ...prev, sanctionedAmount: '' }));
                    }}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-bold text-blue-900 focus:border-blue-500 focus:outline-hidden bg-white"
                  />
                  {errors.sanctionedAmount && (
                    <p className="text-[11px] text-rose-600 font-medium mt-1">{errors.sanctionedAmount}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Sourcing Bank Branch</label>
                  <select
                    id="edit-branch-code"
                    value={selectedBranchCode}
                    onChange={(e) => setSelectedBranchCode(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-medium focus:border-blue-500 focus:outline-hidden bg-white cursor-pointer"
                  >
                    {branches.map((b) => (
                      <option key={b.branchCode} value={b.branchCode}>
                        {b.branchName} ({b.branchCode})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: COLLATERAL */}
          {activeTab === 'collateral' && currentCol && (
            <div className="space-y-4">
              {/* Collateral Selector Bar & Add Collateral Action */}
              <div className="flex items-center justify-between gap-2 overflow-x-auto pb-2 border-b border-slate-200 flex-wrap">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {collaterals.map((c, i) => (
                    <button
                      key={c.collateralId || i}
                      type="button"
                      onClick={() => {
                        setActiveCollateralIdx(i);
                        setServiceTierAlert('');
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                        activeCollateralIdx === i
                          ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                          : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                      }`}
                    >
                      {c.collateralNumber || `COL-00${i + 1}`}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  id="btn-modal-add-another-collateral"
                  onClick={handleAddNewCollateral}
                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg shadow-2xs inline-flex items-center gap-1 cursor-pointer transition-colors shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>+ Register Collateral</span>
                </button>
              </div>

              {/* Collateral Details */}
              <div className="space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Collateral Number</label>
                    <input
                      id="edit-col-number"
                      type="text"
                      value={currentCol.collateralNumber || ''}
                      onChange={(e) =>
                        updateCurrentCollateral({ collateralNumber: e.target.value.toUpperCase() })
                      }
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono font-bold uppercase focus:border-blue-500 focus:outline-hidden bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Product Type / Property Category
                    </label>
                    <select
                      id="edit-col-property-type"
                      value={currentCol.propertyType}
                      onChange={(e) => updateCurrentCollateral({ propertyType: e.target.value as any })}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-semibold focus:border-blue-500 focus:outline-hidden bg-white cursor-pointer"
                    >
                      {PROPERTY_TYPES.map((pt) => (
                        <option key={pt} value={pt}>
                          {pt}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <Layers className="w-3.5 h-3.5 text-indigo-600" />
                        <span>Service Tier (Valuer)</span>
                      </span>
                      {currentColOngoingRequests.length > 0 && (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                          Agency Assigned ({currentColOngoingRequests.length} ongoing)
                        </span>
                      )}
                    </label>
                    <select
                      id="edit-col-service-tier"
                      value={currentCol.serviceTierCode || ''}
                      onChange={(e) => {
                        const selectedCode = e.target.value;
                        if (
                          currentColOngoingRequests.length > 0 &&
                          selectedCode !== (currentCol.serviceTierCode || '')
                        ) {
                          setServiceTierAlert(
                            'Charge Matrix Impact Alert: An agency is already assigned to this collateral with an active/ongoing request. Modifying the Service Tier will impact the charge matrix for the request, so cancellation or completion of the ongoing request is required before modifying.'
                          );
                          return;
                        }
                        const matchedTier = effectiveServiceTiers.find((t) => t.tierCode === selectedCode);
                        setServiceTierAlert('');
                        updateCurrentCollateral({
                          serviceTierCode: selectedCode,
                          serviceTierName: matchedTier?.tierName || '',
                        });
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
                      <div className="mt-2 p-2.5 bg-rose-50 border border-rose-300 rounded-lg flex items-start gap-2 text-[11px] text-rose-800 font-semibold">
                        <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                        <span>{serviceTierAlert}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Location & Address Section */}
                <div className="bg-slate-50/80 p-4 rounded-xl border border-slate-200 space-y-3">
                  <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-blue-600" />
                    <span>Property Location & Address</span>
                  </h4>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Flat / House / Unit / Premises No
                    </label>
                    <input
                      id="edit-col-flat-no"
                      type="text"
                      value={currentCol.flatHouseNo || ''}
                      onChange={(e) => updateCurrentCollateral({ flatHouseNo: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-medium focus:border-blue-500 focus:outline-hidden bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Address Line 1</label>
                    <input
                      id="edit-col-address-1"
                      type="text"
                      value={currentCol.addressLine1 || ''}
                      onChange={(e) => updateCurrentCollateral({ addressLine1: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-medium focus:border-blue-500 focus:outline-hidden bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Address Line 2</label>
                    <input
                      id="edit-col-address-2"
                      type="text"
                      value={currentCol.addressLine2 || ''}
                      onChange={(e) => updateCurrentCollateral({ addressLine2: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-medium focus:border-blue-500 focus:outline-hidden bg-white"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Landmark</label>
                      <input
                        id="edit-col-landmark"
                        type="text"
                        value={currentCol.landmark || ''}
                        onChange={(e) => updateCurrentCollateral({ landmark: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-medium focus:border-blue-500 focus:outline-hidden bg-white"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">City</label>
                      <input
                        id="edit-col-city"
                        type="text"
                        value={currentCol.city || ''}
                        onChange={(e) => updateCurrentCollateral({ city: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-medium focus:border-blue-500 focus:outline-hidden bg-white"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">State</label>
                      <input
                        id="edit-col-state"
                        type="text"
                        value={currentCol.state || ''}
                        onChange={(e) => updateCurrentCollateral({ state: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-medium focus:border-blue-500 focus:outline-hidden bg-white"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">PIN Code (6 digits)</label>
                      <input
                        id="edit-col-pincode"
                        type="text"
                        maxLength={6}
                        value={currentCol.pinCode || ''}
                        onChange={(e) => updateCurrentCollateral({ pinCode: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono font-bold focus:border-blue-500 focus:outline-hidden bg-white"
                      />
                    </div>
                  </div>
                </div>

                {/* Dimensions & Specifications */}
                <div className="bg-slate-50/80 p-4 rounded-xl border border-slate-200 space-y-3">
                  <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <Maximize2 className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Property Dimensions & Specifications</span>
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Built-Up Area (Sq.Ft)</label>
                      <input
                        id="edit-col-builtup"
                        type="number"
                        value={currentCol.builtUpAreaSqFt || ''}
                        onChange={(e) =>
                          updateCurrentCollateral({ builtUpAreaSqFt: Number(e.target.value) || 0 })
                        }
                        className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-medium focus:border-blue-500 focus:outline-hidden bg-white"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Carpet Area (Sq.Ft)</label>
                      <input
                        id="edit-col-carpet"
                        type="number"
                        value={currentCol.carpetAreaSqFt || ''}
                        onChange={(e) =>
                          updateCurrentCollateral({ carpetAreaSqFt: Number(e.target.value) || 0 })
                        }
                        className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-medium focus:border-blue-500 focus:outline-hidden bg-white"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Plot Area (Sq.Ft)</label>
                      <input
                        id="edit-col-plotarea"
                        type="number"
                        value={currentCol.plotAreaSqFt || ''}
                        onChange={(e) =>
                          updateCurrentCollateral({ plotAreaSqFt: Number(e.target.value) || 0 })
                        }
                        className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-medium focus:border-blue-500 focus:outline-hidden bg-white"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Property Usage</label>
                      <select
                        id="edit-col-usage"
                        value={currentCol.propertyUsage || 'Self-Occupied'}
                        onChange={(e) => updateCurrentCollateral({ propertyUsage: e.target.value })}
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

              </div>
            </div>
          )}

          {/* Footer Actions */}
          <div className="pt-4 border-t border-slate-200 flex items-center justify-between">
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
                id="btn-save-record-changes"
                type="submit"
                className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save Changes</span>
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* Address Change Warning Prompt on WIP Cases */}
      {addressWarningData && (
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
                onClick={() => setAddressWarningData(null)}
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

              <div className="space-y-3">
                <h4 className="font-bold text-slate-800 text-xs uppercase tracking-wider">
                  Affected Collateral Security & Agency Requests
                </h4>

                {addressWarningData.items.map((item) => (
                  <div
                    key={item.collateralId}
                    className="border border-slate-200 rounded-xl p-3.5 bg-slate-50/60 space-y-2.5"
                  >
                    <div className="flex items-center justify-between border-b border-slate-200/80 pb-2">
                      <span className="font-bold text-slate-900 font-mono text-xs">
                        Collateral: {item.collateralNumber}
                      </span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                        Address Changed
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                      <div className="p-2 rounded-lg bg-rose-50 border border-rose-200">
                        <span className="font-bold text-rose-900 block mb-0.5">Previous Address:</span>
                        <span className="text-rose-800 line-through">{item.oldAddress}</span>
                      </div>
                      <div className="p-2 rounded-lg bg-emerald-50 border border-emerald-200">
                        <span className="font-bold text-emerald-900 block mb-0.5">New Address:</span>
                        <span className="text-emerald-800 font-medium">{item.newAddress}</span>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-200/80">
                      <span className="font-bold text-slate-700 block mb-1">
                        Agencies to be Cancelled ({item.activeAgencies.length}):
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {item.activeAgencies.map((agency, aIdx) => (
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
                  </div>
                ))}
              </div>
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setAddressWarningData(null)}
                className="px-4 py-2 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 font-semibold text-xs cursor-pointer transition-colors"
              >
                Keep Previous Address / Go Back
              </button>

              <button
                type="button"
                id="btn-confirm-address-change-cancel-agency"
                onClick={handleConfirmAddressChange}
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
