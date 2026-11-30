import React, { useState, useMemo } from 'react';
import {
  X,
  Building2,
  ChevronRight,
  Sparkles,
  AlertTriangle,
  AlertCircle,
  Plus,
  ShieldCheck,
  Check,
  CheckCircle2,
} from 'lucide-react';
import {
  ValuationApplication,
  PropertyType,
  LoanProduct,
  BankBranch,
  ParentVendor,
  UserProfile,
  CollateralEntry,
  WorkflowStage,
  AuditLogItem,
  ServiceTierMaster,
  FiApplication,
} from '../../types';
import {
  INITIAL_PROPERTY_TYPE_MASTERS,
  INITIAL_SERVICE_TIER_MASTERS,
  isValuerServiceTier,
} from '../../utils/tariffHelpers';
import {
  generateUniqueCaseReferenceNumber,
  isCaseReferenceNumberUnique,
  generateUniqueCollateralNumber,
  generateUniqueApplicationId,
} from '../../utils/collateralHelpers';
import {
  getUserAssignedBranchCodes,
  hasAllBranchAccess,
} from '../../utils/branchAccess';

interface CreateValuationModalProps {
  branches: BankBranch[];
  empanelledVendors: ParentVendor[];
  serviceTiers?: ServiceTierMaster[];
  existingApplications?: ValuationApplication[];
  existingFiApplications?: FiApplication[];
  currentUser?: UserProfile | null;
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (newApp: Partial<ValuationApplication>) => void;
  onOpenAddCollateral?: (appId: string) => void;
}

interface ModalCollateralItem {
  id: string;
  propertyType: PropertyType;
  serviceTierCode?: string;
  serviceTierName?: string;
  flatHouseNo: string;
  addressLine1: string;
  addressLine2: string;
  landmark: string;
  city: string;
  state: string;
  pinCode: string;
  builtUpArea: number | '';
  plotArea: number | '';
}

const MOBILE_REGEX = /^(\+91[\-\s]?)?[6789]\d{9}$/;
const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const PIN_REGEX = /^[1-9][0-9]{5}$/;

const createEmptyCollateral = (id: string): ModalCollateralItem => ({
  id,
  propertyType: 'Residential Apartment',
  serviceTierCode: '',
  serviceTierName: '',
  flatHouseNo: '',
  addressLine1: '',
  addressLine2: '',
  landmark: '',
  city: '',
  state: '',
  pinCode: '',
  builtUpArea: '',
  plotArea: '',
});

export const CreateValuationModal: React.FC<CreateValuationModalProps> = ({
  branches,
  serviceTiers = [],
  existingApplications = [],
  existingFiApplications = [],
  currentUser,
  isOpen,
  onClose,
  onSubmit,
  onOpenAddCollateral,
}) => {
  const [activeStep, setActiveStep] = useState<1 | 2>(1);
  const [createdAppResult, setCreatedAppResult] = useState<ValuationApplication | null>(null);

  const effectiveServiceTiers = useMemo(() => {
    const pool = serviceTiers && serviceTiers.length > 0 ? serviceTiers : INITIAL_SERVICE_TIER_MASTERS;
    return pool.filter(isValuerServiceTier);
  }, [serviceTiers]);

  const safeBranches = branches || [];

  const activeBranches = useMemo(
    () => safeBranches.filter((b) => (b.status ?? 'ACTIVE') === 'ACTIVE'),
    [safeBranches]
  );

  const userAssignedBranchCodes = useMemo(
    () => getUserAssignedBranchCodes(currentUser),
    [currentUser]
  );
  const hasAllScope = hasAllBranchAccess(currentUser);

  const permittedSourcingBranches = useMemo(() => {
    if (hasAllScope) return activeBranches;
    const lower = userAssignedBranchCodes.map((c) => c.toLowerCase());
    const filtered = activeBranches.filter((b) => lower.includes(b.branchCode.toLowerCase()));
    return filtered.length > 0 ? filtered : activeBranches;
  }, [activeBranches, hasAllScope, userAssignedBranchCodes]);

  const [selectedBranchCode, setSelectedBranchCode] = useState(() => {
    if (currentUser?.branchCode && permittedSourcingBranches.some((b) => b.branchCode === currentUser.branchCode)) {
      return currentUser.branchCode;
    }
    return permittedSourcingBranches[0]?.branchCode || '';
  });

  React.useEffect(() => {
    if (permittedSourcingBranches.length > 0) {
      const isCurrentActive = permittedSourcingBranches.some((b) => b.branchCode === selectedBranchCode);
      if (!isCurrentActive) {
        setSelectedBranchCode(permittedSourcingBranches[0].branchCode);
      }
    }
  }, [permittedSourcingBranches, selectedBranchCode]);

  // Facility Reference State
  const [caseReferenceNumber, setCaseReferenceNumber] = useState('');
  const [loanProduct, setLoanProduct] = useState<LoanProduct>('Home Loan - Retail');
  const [sanctionedAmount, setSanctionedAmount] = useState<number | ''>('');

  // Borrower / Primary Applicant State
  const [customerName, setCustomerName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [customerType, setCustomerType] = useState<'Individual' | 'Corporate'>('Individual');

  // Multi-Collateral State (Collateral Number is generated strictly upon saving)
  const [collaterals, setCollaterals] = useState<ModalCollateralItem[]>([createEmptyCollateral('COL-1')]);
  const [activeCollateralIndex, setActiveCollateralIndex] = useState(0);

  // Validation error state
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Reset form cleanly whenever modal opens
  React.useEffect(() => {
    if (isOpen) {
      setCaseReferenceNumber('');
      setLoanProduct('Home Loan - Retail');
      setCustomerName('');
      setMobile('');
      setEmail('');
      setCustomerType('Individual');
      setSanctionedAmount('');
      setActiveStep(1);
      setCreatedAppResult(null);
      setCollaterals([createEmptyCollateral('COL-1')]);
      setActiveCollateralIndex(0);
      setErrors({});
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const currentBranchObj = safeBranches.find((b) => b.branchCode === selectedBranchCode);

  const handleFillSampleData = () => {
    if (permittedSourcingBranches.some((b) => b.branchCode === 'BLR-HSR')) {
      setSelectedBranchCode('BLR-HSR');
    }
    const sampleCrn = generateUniqueCaseReferenceNumber(existingApplications, 'LOS-CRN');
    setCaseReferenceNumber(sampleCrn);
    setCustomerName('Aniket Deshmukh');
    setMobile('9845122334');
    setEmail('aniket.d@techlead.org');
    setSanctionedAmount(14000000);

    setCollaterals([
      {
        id: 'COL-1',
        propertyType: 'Residential Apartment',
        serviceTierCode: effectiveServiceTiers[0]?.tierCode || '',
        serviceTierName: effectiveServiceTiers[0]?.tierName || '',
        flatHouseNo: 'Flat 402, 4th Floor',
        addressLine1: 'Oakwood Greens, 19th Main Road',
        addressLine2: 'Sector 2, HSR Layout',
        landmark: 'Near BDA Complex & Central Park',
        city: 'Bengaluru',
        state: 'Karnataka',
        pinCode: '560102',
        builtUpArea: 1950,
        plotArea: 2400,
      },
    ]);
    setActiveCollateralIndex(0);
    setErrors({});
  };

  const handleResetForm = () => {
    setCaseReferenceNumber('');
    setLoanProduct('Home Loan - Retail');
    setCustomerName('');
    setMobile('');
    setEmail('');
    setCustomerType('Individual');
    setSanctionedAmount('');
    setActiveStep(1);
    setCreatedAppResult(null);
    setCollaterals([createEmptyCollateral('COL-1')]);
    setActiveCollateralIndex(0);
    setErrors({});
  };

  const handleAddCollateral = () => {
    const newIndex = collaterals.length + 1;
    setCollaterals((prev) => [...prev, createEmptyCollateral(`COL-${newIndex}`)]);
    setActiveCollateralIndex(collaterals.length);
  };

  const handleRemoveCollateral = (idx: number) => {
    if (collaterals.length <= 1) return;
    const updated = collaterals.filter((_, i) => i !== idx);
    setCollaterals(updated);
    if (activeCollateralIndex >= updated.length) {
      setActiveCollateralIndex(updated.length - 1);
    }
  };

  const updateActiveCollateral = (fields: Partial<ModalCollateralItem>) => {
    setCollaterals((prev) =>
      prev.map((c, i) => (i === activeCollateralIndex ? { ...c, ...fields } : c))
    );
  };

  const validateStep1 = (): { isValid: boolean; errs: Record<string, string> } => {
    const errs: Record<string, string> = {};

    if (!caseReferenceNumber.trim()) {
      errs.caseReferenceNumber = 'Case Reference Number is mandatory';
    } else if (!isCaseReferenceNumberUnique(caseReferenceNumber.trim(), existingApplications)) {
      errs.caseReferenceNumber = `Case Reference Number '${caseReferenceNumber.trim()}' is already in use. Case Reference Number must be unique across all applications.`;
    }

    if (!customerName.trim()) {
      errs.customerName = 'Borrower / Property Owner full name is required';
    } else if (customerName.trim().length < 3) {
      errs.customerName = 'Name must be at least 3 characters';
    } else if (!/^[a-zA-Z\s.']{3,60}$/.test(customerName.trim())) {
      errs.customerName = 'Please enter a valid name (alphabets only)';
    }

    const cleanMobile = mobile.replace(/[\s\-]/g, '');
    if (!cleanMobile) {
      errs.mobile = 'Mobile number is required';
    } else if (!MOBILE_REGEX.test(cleanMobile)) {
      errs.mobile = 'Enter valid 10-digit Indian mobile number (e.g. 9845122334)';
    }

    if (email.trim() && !EMAIL_REGEX.test(email.trim())) {
      errs.email = 'Please enter a valid email address';
    }

    const selectedBranch = activeBranches.find((b) => b.branchCode === selectedBranchCode);
    if (!selectedBranch || (selectedBranch.status ?? 'ACTIVE') !== 'ACTIVE') {
      errs.branchCode = 'Valuation requests can only be initiated in ACTIVE bank branches. Please select an active branch.';
    }

    return { isValid: Object.keys(errs).length === 0, errs };
  };

  const validateStep2 = (): { isValid: boolean; errs: Record<string, string>; invalidColIndex: number } => {
    const errs: Record<string, string> = {};
    let firstInvalidIndex = -1;

    collaterals.forEach((col, idx) => {
      const prefix = `col_${idx}_`;

      if (!col.flatHouseNo.trim()) {
        errs[`${prefix}flatHouseNo`] = 'Flat/House/Unit number is required';
        if (firstInvalidIndex === -1) firstInvalidIndex = idx;
      }

      if (!col.addressLine1.trim()) {
        errs[`${prefix}addressLine1`] = 'Address Line 1 is required';
        if (firstInvalidIndex === -1) firstInvalidIndex = idx;
      } else if (col.addressLine1.trim().length < 5) {
        errs[`${prefix}addressLine1`] = 'Please enter a valid address (min 5 chars)';
        if (firstInvalidIndex === -1) firstInvalidIndex = idx;
      }

      if (!col.city.trim()) {
        errs[`${prefix}city`] = 'City is required';
        if (firstInvalidIndex === -1) firstInvalidIndex = idx;
      }

      if (!col.state.trim()) {
        errs[`${prefix}state`] = 'State is required';
        if (firstInvalidIndex === -1) firstInvalidIndex = idx;
      }

      if (!col.pinCode.trim()) {
        errs[`${prefix}pinCode`] = 'PIN code is required';
        if (firstInvalidIndex === -1) firstInvalidIndex = idx;
      } else if (!PIN_REGEX.test(col.pinCode.trim())) {
        errs[`${prefix}pinCode`] = 'Enter valid 6-digit postal PIN code';
        if (firstInvalidIndex === -1) firstInvalidIndex = idx;
      }

      if (col.builtUpArea === '' || Number(col.builtUpArea) <= 0) {
        errs[`${prefix}builtUpArea`] = 'Built-up area must be greater than 0 Sq.Ft';
        if (firstInvalidIndex === -1) firstInvalidIndex = idx;
      }
    });

    return {
      isValid: Object.keys(errs).length === 0,
      errs,
      invalidColIndex: firstInvalidIndex,
    };
  };

  const handleNextStep = () => {
    if (activeStep === 1) {
      const { isValid, errs } = validateStep1();
      setErrors(errs);
      if (!isValid) return;
      setActiveStep(2);
    }
  };

  const handleCompleteSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const step1Check = validateStep1();
    const step2Check = validateStep2();

    if (!step1Check.isValid) {
      setErrors(step1Check.errs);
      setActiveStep(1);
      return;
    }

    if (!step2Check.isValid) {
      setErrors(step2Check.errs);
      setActiveStep(2);
      if (step2Check.invalidColIndex !== -1) {
        setActiveCollateralIndex(step2Check.invalidColIndex);
      }
      return;
    }

    const activeBranchMatch = activeBranches.find((b) => b.branchCode === selectedBranchCode);
    if (!activeBranchMatch || (activeBranchMatch.status ?? 'ACTIVE') !== 'ACTIVE') {
      setErrors((prev) => ({
        ...prev,
        branchCode: 'Request initiation is prohibited: Valuation requests can only be initiated in ACTIVE bank branches.',
      }));
      setActiveStep(1);
      return;
    }

    const randomAppId = generateUniqueApplicationId(existingApplications, existingFiApplications);
    const nowTimeStr = new Date().toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });

    const initialApplicationStage: WorkflowStage = 'VENDOR_ASSIGNMENT_PENDING';

    // Generate guaranteed unique Collateral Numbers strictly upon saving
    const generatedSoFar: { collateralNumber?: string }[] = [];
    const builtCollateralsList: CollateralEntry[] = collaterals.map((c, colIdx) => {
      const colId = `COL-${String(colIdx + 1).padStart(3, '0')}`;
      const generatedCollateralNumber = generateUniqueCollateralNumber(existingApplications, generatedSoFar);
      generatedSoFar.push({ collateralNumber: generatedCollateralNumber });

      const numBuiltUp = Number(c.builtUpArea) || 0;
      const numPlot = Number(c.plotArea) || numBuiltUp;
      const fullAddr = [
        c.flatHouseNo,
        c.addressLine1,
        c.addressLine2,
        c.landmark,
        c.city,
        c.state,
        c.pinCode,
      ]
        .filter(Boolean)
        .join(', ');

      return {
        collateralId: colId,
        collateralNumber: generatedCollateralNumber,
        propertyType: c.propertyType,
        serviceTierCode: c.serviceTierCode || '',
        serviceTierName: c.serviceTierName || '',
        flatHouseNo: c.flatHouseNo.trim(),
        addressLine1: c.addressLine1.trim(),
        addressLine2: c.addressLine2.trim(),
        propertyAddress: fullAddr,
        landmark: c.landmark.trim(),
        city: c.city.trim(),
        state: c.state.trim(),
        pinCode: c.pinCode.trim(),
        plotAreaSqFt: numPlot,
        builtUpAreaSqFt: numBuiltUp,
        carpetAreaSqFt: Math.round(numBuiltUp * 0.85),
        assignmentType: 'PENDING_ASSIGNMENT' as any,
        assignedVendors: [],
        valuationStatus: 'Pending Assignment' as any,
        status: 'ACTIVE',
        isCancelled: false,
      };
    });

    const primaryCol = builtCollateralsList[0];
    const numSanc = Number(sanctionedAmount) || 10000000;

    const auditLogs: AuditLogItem[] = [
      {
        id: `LOG-${Date.now()}-INIT`,
        timestamp: nowTimeStr,
        actor: currentUser ? currentUser.name : 'Anand Murthy',
        actorRole: currentUser?.designation || 'Branch Operations User',
        action: 'Valuation Request Initiated & Collateral Registered',
        stageFrom: undefined,
        stageTo: initialApplicationStage,
        details: `Initial Sanction valuation application initiated for Case Ref: ${caseReferenceNumber.trim()} with ${builtCollateralsList.length} collateral security(ies) (${builtCollateralsList.map((col) => col.collateralNumber).join(', ')}). Product Type: ${loanProduct} (Sanctioned: ₹${numSanc.toLocaleString('en-IN')}). Valuer allocation pending from desk.`,
      },
    ];

    const newApp: Partial<ValuationApplication> = {
      id: randomAppId,
      caseReferenceNumber: caseReferenceNumber.trim(),
      branchCode: selectedBranchCode,
      branchName: currentBranchObj ? currentBranchObj.branchName : 'Bengaluru - HSR Layout',
      serviceBranchCode: selectedBranchCode,
      serviceBranchName: currentBranchObj ? currentBranchObj.branchName : 'Bengaluru - HSR Layout',
      isCrossBranchService: false,
      collateralId: primaryCol.collateralId,
      assignmentType: 'PENDING_ASSIGNMENT' as any,
      assignedVendors: [],
      vendor: {
        assignmentId: 'PENDING',
        parentVendorId: 'PENDING',
        vendorName: 'Pending Allocation',
        agencyName: 'Pending Allocation',
        valuerName: 'Pending Allocation',
        valuerContact: '',
        valuerEmail: '',
        assignedDate: nowTimeStr,
        slaTargetHours: 24,
        slaDeadline: '24 Hours from Mandate Allocation',
        vendorStatus: 'Assigned',
        vendorFee: 7500,
      } as any,
      collateralsList: builtCollateralsList,
      customer: {
        id: `CUST-${Math.floor(Math.random() * 90000) + 10000}`,
        name: customerName.trim(),
        customerType,
        mobile: mobile.trim(),
        email: email.trim() || `${customerName.trim().toLowerCase().replace(/\s+/g, '.')}@gmail.com`,
        address: '',
        city: primaryCol.city,
        employmentType: 'Salaried',
      },
      loan: {
        loanAppNo: caseReferenceNumber.trim(),
        caseReferenceNumber: caseReferenceNumber.trim(),
        loanProduct,
        requestedAmount: numSanc,
        sanctionedAmount: numSanc,
        tenureMonths: 240,
        interestRate: 8.45,
        proposedEmi: Math.round(numSanc * 0.0086),
        sourcingOfficer: currentUser ? currentUser.name : 'Anand Murthy',
        sourcingOfficerContact: currentUser?.phone || '+91 99001 22334',
        branchName: currentBranchObj ? currentBranchObj.branchName : 'Bengaluru - HSR Layout',
        branchCode: selectedBranchCode,
        branchCity: primaryCol.city,
        branchManager: (currentBranchObj && currentBranchObj.branchManager) || 'Branch Operations Desk',
      },
      collateral: {
        collateralId: primaryCol.collateralId,
        collateralNumber: primaryCol.collateralNumber,
        propertyType: primaryCol.propertyType,
        serviceTierCode: primaryCol.serviceTierCode,
        serviceTierName: primaryCol.serviceTierName,
        flatHouseNo: primaryCol.flatHouseNo,
        addressLine1: primaryCol.addressLine1,
        addressLine2: primaryCol.addressLine2,
        propertyAddress: primaryCol.propertyAddress,
        landmark: primaryCol.landmark,
        city: primaryCol.city,
        state: primaryCol.state,
        pinCode: primaryCol.pinCode,
        plotAreaSqFt: primaryCol.plotAreaSqFt,
        builtUpAreaSqFt: primaryCol.builtUpAreaSqFt,
        carpetAreaSqFt: primaryCol.carpetAreaSqFt,
        constructionQuality: 'Class A (Premium)',
        ageOfBuildingYears: 2,
        numberOfFloors: 4,
        propertyUsage: 'Self-Occupied',
        financials: {
          fairMarketValue: 0,
          realizableValue: 0,
          distressValue: 0,
          governmentGuidanceValue: 0,
          ratePerSqFt: 0,
          marketability: 'High',
        },
        photos: [],
      },
      currentStage: initialApplicationStage,
      losStatus: 'WIP',
      slaStatus: 'WITHIN_SLA',
      tatHoursElapsed: 0,
      tatMaxAllowedHours: 24,
      priority: 'MEDIUM',
      createdAt: nowTimeStr,
      lastUpdatedAt: nowTimeStr,
      hasException: false,
      documents: [],
      queries: [],
      auditLogs,
    };

    const fullCreatedApp = newApp as ValuationApplication;
    onSubmit(newApp);
    setCreatedAppResult(fullCreatedApp);
  };

  const activeCol = collaterals[activeCollateralIndex] || collaterals[0];
  const activeColPrefix = `col_${activeCollateralIndex}_`;
  const selectedBranchObj = activeBranches.find((b) => b.branchCode === selectedBranchCode);

  const generatedNumbersList = createdAppResult?.collateralsList?.length
    ? createdAppResult.collateralsList.map((c) => c.collateralNumber).filter(Boolean)
    : createdAppResult?.collateral?.collateralNumber
    ? [createdAppResult.collateral.collateralNumber]
    : [];

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white w-full max-w-3xl rounded-xl border border-slate-200 shadow-2xl flex flex-col max-h-[92vh] overflow-hidden">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0 bg-white">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {createdAppResult ? 'Valuation Request Created' : 'Initiate Initial Sanction Valuation Request'}
              </h2>
              <p className="text-xs text-slate-500">
                {createdAppResult
                  ? 'Application registered and collateral number(s) generated'
                  : 'Capture borrower facility details and register collateral security particulars'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!createdAppResult && (
              <>
                <button
                  type="button"
                  onClick={handleFillSampleData}
                  className="px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:text-blue-700 bg-white hover:bg-blue-50 border border-slate-200 hover:border-blue-200 rounded-lg transition-colors cursor-pointer"
                  title="Prefill with sample data"
                >
                  Demo Sample
                </button>
                <button
                  type="button"
                  onClick={handleResetForm}
                  className="px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors cursor-pointer"
                  title="Clear all fields"
                >
                  Clear
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {createdAppResult ? (
          <>
            {/* Success Screen */}
            <div className="p-8 space-y-5 overflow-y-auto flex-1 flex flex-col items-center justify-center text-center">
              <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6" />
              </div>

              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                  Initial Sanction Request Initiated
                </p>
                <h3 className="text-lg font-bold text-slate-900 mt-1 font-mono tabular-nums">
                  {createdAppResult.id}
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Case Ref{' '}
                  <span className="font-mono font-semibold text-slate-800">
                    {createdAppResult.caseReferenceNumber || createdAppResult.loan?.caseReferenceNumber}
                  </span>{' '}
                  · {createdAppResult.customer?.name}
                </p>
              </div>

              <div className="w-full max-w-md border border-slate-200 rounded-lg divide-y divide-slate-200 text-left text-xs bg-white">
                <div className="px-4 py-2.5 flex items-center justify-between gap-4">
                  <span className="text-slate-500">Product Type</span>
                  <span className="font-semibold text-slate-900">{createdAppResult.loan?.loanProduct}</span>
                </div>
                <div className="px-4 py-2.5 flex items-center justify-between gap-4">
                  <span className="text-slate-500">Sourcing Branch</span>
                  <span className="font-semibold text-slate-900">{createdAppResult.branchName}</span>
                </div>
                <div className="px-4 py-2.5 flex items-center justify-between gap-4">
                  <span className="text-slate-500">
                    {generatedNumbersList.length > 1 ? 'Generated Collateral Numbers' : 'Generated Collateral Number'}
                  </span>
                  <span className="font-mono font-bold text-blue-700 tabular-nums text-right">
                    {generatedNumbersList.join(', ')}
                  </span>
                </div>
                <div className="px-4 py-2.5 flex items-center justify-between gap-4">
                  <span className="text-slate-500">Workflow Status</span>
                  <span className="font-semibold text-slate-800">Vendor Assignment Pending</span>
                </div>
              </div>
            </div>

            <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between shrink-0">
              <button
                type="button"
                id="btn-modal-add-another-collateral"
                onClick={() => {
                  const targetId = createdAppResult.id;
                  onClose();
                  if (onOpenAddCollateral) {
                    onOpenAddCollateral(targetId);
                  }
                }}
                className="px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Another Collateral</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                Done &amp; View Application
              </button>
            </div>
          </>
        ) : (
          <>
            {/* Step Indicator Grid (matches CreateFiRequestModal project template) */}
            <div className="grid grid-cols-2 border-b border-slate-200 divide-x divide-slate-200 bg-slate-50/70 text-xs shrink-0">
              {[
                {
                  step: 1 as const,
                  title: '1. Customer & Loan Details',
                  subtitle: 'Sourcing branch, facility reference & borrower info',
                },
                {
                  step: 2 as const,
                  title: '2. Collaterals & Property Details',
                  subtitle: 'Property type, service tier, address & dimensions',
                },
              ].map((s) => {
                const isActive = activeStep === s.step;
                const isCompleted = activeStep > s.step;
                return (
                  <button
                    key={s.step}
                    type="button"
                    onClick={() => {
                      if (s.step < activeStep) setActiveStep(s.step);
                    }}
                    className={`px-6 py-2.5 text-left transition-colors flex items-center gap-2.5 ${
                      isActive
                        ? 'bg-blue-50/60 cursor-default'
                        : isCompleted
                        ? 'hover:bg-slate-100 cursor-pointer'
                        : 'cursor-not-allowed'
                    }`}
                  >
                    <div
                      className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 ${
                        isActive
                          ? 'bg-blue-600 text-white'
                          : isCompleted
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-200 text-slate-500'
                      }`}
                    >
                      {isCompleted ? <Check className="w-3 h-3" /> : s.step}
                    </div>
                    <div className="min-w-0">
                      <div
                        className={`font-bold truncate ${
                          isActive ? 'text-blue-700' : isCompleted ? 'text-slate-800' : 'text-slate-500'
                        }`}
                      >
                        {s.title}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate hidden sm:block">{s.subtitle}</div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Scrollable Form Body */}
            <form
              id="create-valuation-form"
              onSubmit={handleCompleteSubmit}
              className="flex-1 overflow-y-auto p-6 space-y-6"
            >
              {/* Global Error Banner */}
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

              {/* STEP 1: Customer & Loan Details */}
              {activeStep === 1 && (
                <div className="space-y-6">
                  {activeBranches.length === 0 && (
                    <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-800 flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                      <div>
                        <strong className="font-bold">Request Initiation Prohibited:</strong> No ACTIVE bank branches
                        currently exist in the system. Please activate a branch in Branch Master before initiating
                        requests.
                      </div>
                    </div>
                  )}

                  {/* Section: Sourcing Branch */}
                  <div className="space-y-2.5">
                    <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Sourcing Branch
                    </h3>
                    <div>
                      <select
                        value={selectedBranchCode}
                        onChange={(e) => {
                          setSelectedBranchCode(e.target.value);
                          if (errors.branchCode) setErrors((prev) => ({ ...prev, branchCode: '' }));
                        }}
                        disabled={permittedSourcingBranches.length === 0}
                        className={`w-full px-3 py-2 border rounded-lg text-xs font-medium text-slate-800 focus:outline-hidden bg-white cursor-pointer ${
                          errors.branchCode
                            ? 'border-rose-400 bg-rose-50/40'
                            : 'border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15'
                        }`}
                      >
                        {permittedSourcingBranches.length === 0 ? (
                          <option value="">No Assigned Active Branches Available</option>
                        ) : (
                          permittedSourcingBranches.map((b) => (
                            <option key={b.branchCode} value={b.branchCode}>
                              {b.branchName} ({b.branchCode}) — {b.city || 'City'}, {b.state || 'State'}
                            </option>
                          ))
                        )}
                      </select>

                      {errors.branchCode && (
                        <p className="text-[11px] text-rose-600 font-medium mt-1 flex items-center gap-1">
                          <AlertCircle className="w-3 h-3 shrink-0" />
                          <span>{errors.branchCode}</span>
                        </p>
                      )}

                      {selectedBranchObj && (
                        <p className="text-[11px] text-slate-500 mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                          <span>{selectedBranchObj.region || selectedBranchObj.regionCode || 'South Zone'}</span>
                          <span className="text-slate-300">·</span>
                          <span>{selectedBranchObj.state || selectedBranchObj.stateCode || 'Karnataka'}</span>
                          <span className="text-slate-300">·</span>
                          <span>{selectedBranchObj.city || selectedBranchObj.cityCode || 'Bengaluru'}</span>
                          {selectedBranchObj.pincode && (
                            <>
                              <span className="text-slate-300">·</span>
                              <span className="font-mono tabular-nums">PIN {selectedBranchObj.pincode}</span>
                            </>
                          )}
                          <span className="text-slate-300">·</span>
                          <span className="font-semibold text-emerald-700">Active Branch</span>
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Section: Facility Reference Details */}
                  <div className="border-t border-slate-200 pt-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        Facility Reference Details
                      </h3>
                      <button
                        type="button"
                        onClick={() => {
                          const autoCrn = generateUniqueCaseReferenceNumber(existingApplications, 'CRN');
                          setCaseReferenceNumber(autoCrn);
                          if (errors.caseReferenceNumber) {
                            setErrors((prev) => ({ ...prev, caseReferenceNumber: '' }));
                          }
                        }}
                        className="text-[11px] font-semibold text-blue-600 hover:text-blue-800 inline-flex items-center gap-1 cursor-pointer"
                        title="Auto-generate a guaranteed unique Case Reference Number"
                      >
                        <Sparkles className="w-3 h-3" />
                        <span>Auto-Generate Unique CRN</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Case Reference Number <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. CRN-2026-8921"
                          value={caseReferenceNumber}
                          onChange={(e) => {
                            setCaseReferenceNumber(e.target.value);
                            if (errors.caseReferenceNumber) {
                              setErrors((prev) => ({ ...prev, caseReferenceNumber: '' }));
                            }
                          }}
                          className={`w-full px-3 py-2 border rounded-lg text-xs font-mono font-semibold focus:outline-hidden bg-white ${
                            errors.caseReferenceNumber
                              ? 'border-rose-400 bg-rose-50/40'
                              : 'border-slate-200 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15'
                          }`}
                        />
                        {errors.caseReferenceNumber && (
                          <p className="text-[11px] text-rose-600 font-medium mt-1 flex items-center gap-1">
                            <AlertCircle className="w-3 h-3 shrink-0" />
                            <span>{errors.caseReferenceNumber}</span>
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Product Type <span className="text-rose-500">*</span>
                        </label>
                        <select
                          value={loanProduct}
                          onChange={(e) => setLoanProduct(e.target.value as LoanProduct)}
                          className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-medium text-slate-800 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 focus:outline-hidden bg-white cursor-pointer"
                        >
                          <option value="Home Loan - Retail">Home Loan - Retail</option>
                          <option value="Loan Against Property (LAP)">Loan Against Property (LAP)</option>
                          <option value="Commercial Real Estate Loan">Commercial Real Estate Loan</option>
                          <option value="Builder Construction Finance">Builder Construction Finance</option>
                          <option value="SME Secured Term Loan">SME Secured Term Loan</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Proposed Facility Amount (₹)
                        </label>
                        <input
                          type="number"
                          placeholder="e.g. 14000000"
                          value={sanctionedAmount}
                          onChange={(e) => {
                            const v = e.target.value === '' ? '' : Number(e.target.value);
                            setSanctionedAmount(v);
                          }}
                          className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-medium tabular-nums text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 focus:outline-hidden bg-white"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Section: Borrower Details */}
                  <div className="border-t border-slate-200 pt-5 space-y-3">
                    <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Borrower Details
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Borrower Full Name <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Aniket Deshmukh"
                          value={customerName}
                          onChange={(e) => {
                            setCustomerName(e.target.value);
                            if (errors.customerName) setErrors((prev) => ({ ...prev, customerName: '' }));
                          }}
                          className={`w-full px-3 py-2 border rounded-lg text-xs font-medium focus:outline-hidden bg-white ${
                            errors.customerName
                              ? 'border-rose-400 bg-rose-50/40'
                              : 'border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15'
                          }`}
                        />
                        {errors.customerName && (
                          <p className="text-[11px] text-rose-600 font-medium mt-1 flex items-center gap-1">
                            <AlertCircle className="w-3 h-3 shrink-0" />
                            <span>{errors.customerName}</span>
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Applicant Category <span className="text-rose-500">*</span>
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          {(['Individual', 'Corporate'] as const).map((t) => (
                            <button
                              key={t}
                              type="button"
                              onClick={() => setCustomerType(t)}
                              className={`py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                                customerType === t
                                  ? 'bg-blue-600 text-white border-blue-600'
                                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                              }`}
                            >
                              {t}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Mobile Number (10 digits) <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="tel"
                          maxLength={10}
                          placeholder="e.g. 9845122334"
                          value={mobile}
                          onChange={(e) => {
                            setMobile(e.target.value);
                            if (errors.mobile) setErrors((prev) => ({ ...prev, mobile: '' }));
                          }}
                          className={`w-full px-3 py-2 border rounded-lg text-xs font-medium tabular-nums focus:outline-hidden bg-white ${
                            errors.mobile
                              ? 'border-rose-400 bg-rose-50/40'
                              : 'border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15'
                          }`}
                        />
                        {errors.mobile && (
                          <p className="text-[11px] text-rose-600 font-medium mt-1 flex items-center gap-1">
                            <AlertCircle className="w-3 h-3 shrink-0" />
                            <span>{errors.mobile}</span>
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address</label>
                        <input
                          type="email"
                          placeholder="e.g. aniket.d@techlead.org"
                          value={email}
                          onChange={(e) => {
                            setEmail(e.target.value);
                            if (errors.email) setErrors((prev) => ({ ...prev, email: '' }));
                          }}
                          className={`w-full px-3 py-2 border rounded-lg text-xs font-medium focus:outline-hidden bg-white ${
                            errors.email
                              ? 'border-rose-400 bg-rose-50/40'
                              : 'border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15'
                          }`}
                        />
                        {errors.email && (
                          <p className="text-[11px] text-rose-600 font-medium mt-1 flex items-center gap-1">
                            <AlertCircle className="w-3 h-3 shrink-0" />
                            <span>{errors.email}</span>
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 2: Collaterals & Property Details */}
              {activeStep === 2 && (
                <div className="space-y-6">
                  {/* Collateral Tabs Bar (Clean labels, no pre-generated collateral number, no category badge) */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
                    <div className="flex items-center gap-2 overflow-x-auto">
                      {collaterals.map((col, idx) => {
                        const hasErr = Object.keys(errors).some((k) => k.startsWith(`col_${idx}_`));
                        const isSelected = activeCollateralIndex === idx;
                        return (
                          <button
                            key={col.id}
                            type="button"
                            onClick={() => setActiveCollateralIndex(idx)}
                            className={`px-3 py-1.5 rounded-md text-xs font-semibold border transition-colors inline-flex items-center gap-1.5 cursor-pointer ${
                              isSelected
                                ? 'bg-blue-600 text-white border-blue-600'
                                : hasErr
                                ? 'bg-rose-50 text-rose-700 border-rose-300'
                                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                            }`}
                          >
                            <Building2 className="w-3.5 h-3.5" />
                            <span>Collateral {idx + 1}</span>
                            {hasErr && (
                              <AlertCircle
                                className={`w-3 h-3 ${isSelected ? 'text-rose-200' : 'text-rose-500'}`}
                              />
                            )}
                            {collaterals.length > 1 && (
                              <span
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleRemoveCollateral(idx);
                                }}
                                className={`p-0.5 ml-0.5 rounded ${
                                  isSelected ? 'hover:bg-blue-700 text-blue-100' : 'hover:bg-slate-200 text-slate-400'
                                }`}
                                title="Remove this collateral"
                              >
                                <X className="w-3 h-3" />
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={handleAddCollateral}
                      className="px-3 py-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors shrink-0 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5 text-blue-600" />
                      <span>Add Another Collateral</span>
                    </button>
                  </div>

                  {/* Section: Property Classification */}
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        Collateral {activeCollateralIndex + 1} · Classification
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
                          value={activeCol.propertyType}
                          onChange={(e) => updateActiveCollateral({ propertyType: e.target.value as PropertyType })}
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
                          value={activeCol.serviceTierCode || ''}
                          onChange={(e) => {
                            const selectedCode = e.target.value;
                            const matchedTier = effectiveServiceTiers.find((t) => t.tierCode === selectedCode);
                            updateActiveCollateral({
                              serviceTierCode: selectedCode,
                              serviceTierName: matchedTier?.tierName || '',
                            });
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
                        placeholder="e.g. Flat 402, 4th Floor, Tower B, Wing 1"
                        value={activeCol.flatHouseNo}
                        onChange={(e) => {
                          updateActiveCollateral({ flatHouseNo: e.target.value });
                          if (errors[`${activeColPrefix}flatHouseNo`]) {
                            setErrors((prev) => ({ ...prev, [`${activeColPrefix}flatHouseNo`]: '' }));
                          }
                        }}
                        className={`w-full px-3 py-2 border rounded-lg text-xs font-medium focus:outline-hidden bg-white ${
                          errors[`${activeColPrefix}flatHouseNo`]
                            ? 'border-rose-400 bg-rose-50/40'
                            : 'border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15'
                        }`}
                      />
                      {errors[`${activeColPrefix}flatHouseNo`] && (
                        <p className="text-[11px] text-rose-600 font-medium mt-1 flex items-center gap-1">
                          <AlertCircle className="w-3 h-3 shrink-0" />
                          <span>{errors[`${activeColPrefix}flatHouseNo`]}</span>
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Address Line 1 (Street / Society / Building Name) <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Oakwood Greens, 19th Main Road, Behind Forum Mall"
                        value={activeCol.addressLine1}
                        onChange={(e) => {
                          updateActiveCollateral({ addressLine1: e.target.value });
                          if (errors[`${activeColPrefix}addressLine1`]) {
                            setErrors((prev) => ({ ...prev, [`${activeColPrefix}addressLine1`]: '' }));
                          }
                        }}
                        className={`w-full px-3 py-2 border rounded-lg text-xs font-medium focus:outline-hidden bg-white ${
                          errors[`${activeColPrefix}addressLine1`]
                            ? 'border-rose-400 bg-rose-50/40'
                            : 'border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15'
                        }`}
                      />
                      {errors[`${activeColPrefix}addressLine1`] && (
                        <p className="text-[11px] text-rose-600 font-medium mt-1 flex items-center gap-1">
                          <AlertCircle className="w-3 h-3 shrink-0" />
                          <span>{errors[`${activeColPrefix}addressLine1`]}</span>
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Address Line 2 (Locality / Sector / Suburb)
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Sector 2, HSR Layout, Koramangala Extension"
                        value={activeCol.addressLine2}
                        onChange={(e) => updateActiveCollateral({ addressLine2: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-medium focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 focus:outline-hidden bg-white"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Landmark / Proximity
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Near BDA Complex"
                          value={activeCol.landmark}
                          onChange={(e) => updateActiveCollateral({ landmark: e.target.value })}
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
                          value={activeCol.city}
                          onChange={(e) => {
                            updateActiveCollateral({ city: e.target.value });
                            if (errors[`${activeColPrefix}city`]) {
                              setErrors((prev) => ({ ...prev, [`${activeColPrefix}city`]: '' }));
                            }
                          }}
                          className={`w-full px-3 py-2 border rounded-lg text-xs font-medium focus:outline-hidden bg-white ${
                            errors[`${activeColPrefix}city`]
                              ? 'border-rose-400 bg-rose-50/40'
                              : 'border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15'
                          }`}
                        />
                        {errors[`${activeColPrefix}city`] && (
                          <p className="text-[11px] text-rose-600 font-medium mt-1 flex items-center gap-1">
                            <AlertCircle className="w-3 h-3 shrink-0" />
                            <span>{errors[`${activeColPrefix}city`]}</span>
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
                          value={activeCol.state}
                          onChange={(e) => {
                            updateActiveCollateral({ state: e.target.value });
                            if (errors[`${activeColPrefix}state`]) {
                              setErrors((prev) => ({ ...prev, [`${activeColPrefix}state`]: '' }));
                            }
                          }}
                          className={`w-full px-3 py-2 border rounded-lg text-xs font-medium focus:outline-hidden bg-white ${
                            errors[`${activeColPrefix}state`]
                              ? 'border-rose-400 bg-rose-50/40'
                              : 'border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15'
                          }`}
                        />
                        {errors[`${activeColPrefix}state`] && (
                          <p className="text-[11px] text-rose-600 font-medium mt-1 flex items-center gap-1">
                            <AlertCircle className="w-3 h-3 shrink-0" />
                            <span>{errors[`${activeColPrefix}state`]}</span>
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          PIN Code (6 digits) <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          maxLength={6}
                          placeholder="e.g. 560102"
                          value={activeCol.pinCode}
                          onChange={(e) => {
                            updateActiveCollateral({ pinCode: e.target.value });
                            if (errors[`${activeColPrefix}pinCode`]) {
                              setErrors((prev) => ({ ...prev, [`${activeColPrefix}pinCode`]: '' }));
                            }
                          }}
                          className={`w-full px-3 py-2 border rounded-lg text-xs font-mono font-semibold tabular-nums focus:outline-hidden bg-white ${
                            errors[`${activeColPrefix}pinCode`]
                              ? 'border-rose-400 bg-rose-50/40'
                              : 'border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15'
                          }`}
                        />
                        {errors[`${activeColPrefix}pinCode`] && (
                          <p className="text-[11px] text-rose-600 font-medium mt-1 flex items-center gap-1">
                            <AlertCircle className="w-3 h-3 shrink-0" />
                            <span>{errors[`${activeColPrefix}pinCode`]}</span>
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
                          placeholder="e.g. 1850"
                          value={activeCol.builtUpArea}
                          onChange={(e) => {
                            const v = e.target.value === '' ? '' : Number(e.target.value);
                            updateActiveCollateral({ builtUpArea: v });
                            if (errors[`${activeColPrefix}builtUpArea`]) {
                              setErrors((prev) => ({ ...prev, [`${activeColPrefix}builtUpArea`]: '' }));
                            }
                          }}
                          className={`w-full px-3 py-2 border rounded-lg text-xs font-medium tabular-nums focus:outline-hidden bg-white ${
                            errors[`${activeColPrefix}builtUpArea`]
                              ? 'border-rose-400 bg-rose-50/40'
                              : 'border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15'
                          }`}
                        />
                        {errors[`${activeColPrefix}builtUpArea`] && (
                          <p className="text-[11px] text-rose-600 font-medium mt-1 flex items-center gap-1">
                            <AlertCircle className="w-3 h-3 shrink-0" />
                            <span>{errors[`${activeColPrefix}builtUpArea`]}</span>
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Plot / Land Area (Sq.Ft) (Optional)
                        </label>
                        <input
                          type="number"
                          placeholder="e.g. 2400"
                          value={activeCol.plotArea}
                          onChange={(e) => {
                            const v = e.target.value === '' ? '' : Number(e.target.value);
                            updateActiveCollateral({ plotArea: v });
                          }}
                          className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-medium tabular-nums focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 focus:outline-hidden bg-white"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </form>

            {/* Sticky Footer Controls */}
            <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between shrink-0">
              {activeStep > 1 ? (
                <button
                  type="button"
                  onClick={() => setActiveStep(1)}
                  className="px-4 py-2 bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 font-semibold text-xs rounded-lg transition-colors cursor-pointer"
                >
                  Back
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 font-semibold text-xs rounded-lg transition-colors cursor-pointer"
                >
                  Cancel
                </button>
              )}

              {activeStep === 1 ? (
                <button
                  type="button"
                  onClick={handleNextStep}
                  disabled={activeBranches.length === 0}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold text-xs rounded-lg transition-colors cursor-pointer inline-flex items-center gap-1.5"
                >
                  <span>Next Step</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              ) : (
                <button
                  type="submit"
                  form="create-valuation-form"
                  disabled={activeBranches.length === 0}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold text-xs rounded-lg transition-colors cursor-pointer inline-flex items-center gap-1.5"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>Create Application &amp; Register Collateral</span>
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
