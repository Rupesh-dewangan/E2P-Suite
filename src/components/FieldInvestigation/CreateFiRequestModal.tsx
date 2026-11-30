import React, { useState, useMemo, useEffect } from 'react';
import {
  X,
  Plus,
  Trash2,
  UserPlus,
  MapPin,
  Building2,
  ShieldCheck,
  Briefcase,
  CheckCircle2,
  User,
  Link2,
  AlertCircle,
  ExternalLink,
  RefreshCw,
  Database,
  Edit3,
} from 'lucide-react';
import {
  AgencyAgreement,
  BankBranch,
  FiAddressType,
  FiApplication,
  FiBorrower,
  FiBorrowerAddress,
  FiBorrowerRole,
  FiIntakeSource,
  FiVerificationUnit,
  LoanProduct,
  ParentVendor,
  Priority,
  ServiceTierMaster,
  UserProfile,
  ValuationApplication,
} from '../../types';
import {
  FI_ADDRESS_TYPE_LABELS,
  FI_BORROWER_ROLE_LABELS,
} from '../../utils/fiStatusHelpers';
import {
  getFiDefaultTierForAddressType,
  INITIAL_SERVICE_TIER_MASTERS,
} from '../../utils/tariffHelpers';
import { generateUniqueApplicationId } from '../../utils/collateralHelpers';

interface CreateFiRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  branches: BankBranch[];
  vendors?: ParentVendor[];
  agreements?: AgencyAgreement[];
  serviceTiers?: ServiceTierMaster[];
  currentUser: UserProfile | null;
  existingAppsCount: number;
  valuationApplications?: ValuationApplication[];
  existingFiApplications?: FiApplication[];
  preselectedAppId?: string | null;
  onOpenExistingFiCase?: (fiAppId: string) => void;
  onCreateFiApplication: (newApp: FiApplication) => void;
}

interface DraftAddress {
  addressId: string;
  addressType: FiAddressType;
  addressLine: string;
  landmark: string;
  city: string;
  state: string;
  pinCode: string;
  serviceBranchCode: string;
}

interface DraftBorrower {
  borrowerId: string;
  name: string;
  role: FiBorrowerRole;
  phone: string;
  email: string;
  panOrId: string;
  employerOrBusinessName: string;
  addresses: DraftAddress[];
}

export const CreateFiRequestModal: React.FC<CreateFiRequestModalProps> = ({
  isOpen,
  onClose,
  branches,
  serviceTiers = INITIAL_SERVICE_TIER_MASTERS,
  currentUser,
  existingAppsCount,
  valuationApplications = [],
  existingFiApplications = [],
  preselectedAppId = null,
  onOpenExistingFiCase,
  onCreateFiApplication,
}) => {
  const activeBranches = useMemo(
    () => (branches || []).filter((b) => (b.status ?? 'ACTIVE') === 'ACTIVE'),
    [branches]
  );

  const defaultBranch = activeBranches[0] || {
    branchCode: 'BLR-HSR',
    branchName: 'Bengaluru - HSR Layout',
    city: 'Bengaluru',
    state: 'Karnataka',
  };

  const fiAppIdsSet = useMemo(
    () => new Set((existingFiApplications || []).map((f) => f.id)),
    [existingFiApplications]
  );

  const availableValuationApps = useMemo(() => {
    return (valuationApplications || []).filter((a) => !a.isRevoked);
  }, [valuationApplications]);

  const firstUninitiatedValApp = useMemo(() => {
    if (preselectedAppId) {
      return availableValuationApps.find((a) => a.id === preselectedAppId) || availableValuationApps[0];
    }
    return (
      availableValuationApps.find((a) => !fiAppIdsSet.has(a.id)) ||
      availableValuationApps[0]
    );
  }, [availableValuationApps, fiAppIdsSet, preselectedAppId]);

  const [intakeSource, setIntakeSource] = useState<FiIntakeSource>('LOS_API');
  const [selectedValAppId, setSelectedValAppId] = useState<string>(
    preselectedAppId || firstUninitiatedValApp?.id || ''
  );
  const [appPickerQuery, setAppPickerQuery] = useState<string>('');
  const [losFetchBanner, setLosFetchBanner] = useState<string | null>(null);

  const [loanAppNo, setLoanAppNo] = useState(
    `HL-2026-${String(9200 + existingAppsCount + 1)}`
  );
  const [loanProduct, setLoanProduct] = useState<LoanProduct | string>('Home Loan - Retail');
  const [loanAmount, setLoanAmount] = useState<string>('8500000');
  const [branchCode, setBranchCode] = useState<string>(
    currentUser?.branchCode && activeBranches.some((b) => b.branchCode === currentUser.branchCode)
      ? currentUser.branchCode
      : defaultBranch.branchCode
  );
  const [priority, setPriority] = useState<Priority>('HIGH');

  const createBlankBorrower = (br = defaultBranch): DraftBorrower => ({
    borrowerId: 'BOR-001',
    name: '',
    role: 'PRIMARY_APPLICANT',
    phone: '',
    email: '',
    panOrId: '',
    employerOrBusinessName: '',
    addresses: [
      {
        addressId: 'ADDR-001',
        addressType: 'RESIDENCE',
        addressLine: '',
        landmark: '',
        city: br.city || 'Bengaluru',
        state: br.state || 'Karnataka',
        pinCode: '',
        serviceBranchCode: br.branchCode,
      },
    ],
  });

  const [borrowers, setBorrowers] = useState<DraftBorrower[]>([createBlankBorrower()]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const applyValuationAppFromLosApi = (valApp?: ValuationApplication | null) => {
    if (!valApp) return;
    const loanObj = valApp.loan as any;
    const custObj = valApp.customer as any;
    const brCode = loanObj?.branchCode || valApp.branchCode || defaultBranch.branchCode;
    const brMatch = activeBranches.find((b) => b.branchCode === brCode) || defaultBranch;

    setLoanAppNo(loanObj?.loanAppNo || loanObj?.loanApplicationNo || valApp.id);
    setLoanProduct((loanObj?.loanProduct as LoanProduct) || 'Home Loan - Retail');
    setLoanAmount(String(loanObj?.requestedAmount || loanObj?.sanctionedAmount || 8500000));
    setBranchCode(brMatch.branchCode);
    setPriority(valApp.priority || 'HIGH');

    const primaryAddresses: DraftAddress[] = [
      {
        addressId: 'ADDR-001',
        addressType: 'RESIDENCE',
        addressLine: custObj?.address || '',
        landmark: valApp.collateral?.landmark || '',
        city: custObj?.city || brMatch.city || 'Bengaluru',
        state: valApp.collateral?.state || brMatch.state || 'Karnataka',
        pinCode: valApp.collateral?.pinCode || '',
        serviceBranchCode: brMatch.branchCode,
      },
    ];

    if (custObj?.employmentType === 'Business Owner' || custObj?.employmentType === 'Self-Employed') {
      primaryAddresses.push({
        addressId: 'ADDR-002',
        addressType: 'BUSINESS',
        addressLine: `${custObj?.name || 'Applicant'} Business Premises, Commercial Sector, ${custObj?.city || brMatch.city || 'Bengaluru'}`,
        landmark: 'Main Commercial Corridor',
        city: custObj?.city || brMatch.city || 'Bengaluru',
        state: brMatch.state || 'Karnataka',
        pinCode: valApp.collateral?.pinCode || '',
        serviceBranchCode: brMatch.branchCode,
      });
    }

    const initialBorrowers: DraftBorrower[] = [
      {
        borrowerId: 'BOR-001',
        name: custObj?.name || '',
        role: 'PRIMARY_APPLICANT',
        phone: custObj?.mobile || '',
        email: custObj?.email || '',
        panOrId: custObj?.panNumber || custObj?.pan || '',
        employerOrBusinessName: '',
        addresses: primaryAddresses,
      },
    ];

    if (Array.isArray(custObj?.coBorrowers) && custObj.coBorrowers.length > 0) {
      custObj.coBorrowers.forEach((rawCo: string, idx: number) => {
        const cleanName = String(rawCo || '').replace(/\s*\([^)]*\)\s*$/, '').trim();
        if (!cleanName) return;
        const bId = `BOR-${String(idx + 2).padStart(3, '0')}`;
        const aId = `ADDR-${String((idx + 2) * 10 + 1).padStart(3, '0')}`;
        initialBorrowers.push({
          borrowerId: bId,
          name: cleanName,
          role: 'CO_APPLICANT',
          phone: custObj?.mobile || '',
          email: '',
          panOrId: '',
          employerOrBusinessName: '',
          addresses: [
            {
              addressId: aId,
              addressType: 'RESIDENCE',
              addressLine: custObj?.address || '',
              landmark: valApp.collateral?.landmark || '',
              city: custObj?.city || brMatch.city || 'Bengaluru',
              state: brMatch.state || 'Karnataka',
              pinCode: valApp.collateral?.pinCode || '',
              serviceBranchCode: brMatch.branchCode,
            },
          ],
        });
      });
    }

    setBorrowers(initialBorrowers);
    const totalAddrCount = initialBorrowers.reduce((sum, b) => sum + b.addresses.length, 0);
    setLosFetchBanner(
      `Fetched ${initialBorrowers.length} borrower(s) & ${totalAddrCount} raw address(es) from ${valApp.sourceLosSystem || 'FinnOne Neo Retail'} LOS API for ${valApp.id}.`
    );
    setErrorMsg(null);
  };

  useEffect(() => {
    if (!isOpen) return;
    if (preselectedAppId) {
      setIntakeSource('LOS_API');
      setSelectedValAppId(preselectedAppId);
      const valApp = availableValuationApps.find((a) => a.id === preselectedAppId);
      if (valApp) applyValuationAppFromLosApi(valApp);
      return;
    }

    const targetId = firstUninitiatedValApp?.id || '';
    if (targetId) {
      setIntakeSource('LOS_API');
      setSelectedValAppId(targetId);
      const valApp = availableValuationApps.find((a) => a.id === targetId);
      if (valApp) applyValuationAppFromLosApi(valApp);
    } else {
      setIntakeSource('MANUAL');
      setSelectedValAppId('');
      setLosFetchBanner(null);
      setBorrowers([createBlankBorrower()]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, preselectedAppId]);

  const selectedValApp = useMemo(
    () =>
      intakeSource === 'LOS_API'
        ? availableValuationApps.find((a) => a.id === selectedValAppId) || null
        : null,
    [availableValuationApps, selectedValAppId, intakeSource]
  );

  const existingMatchedFiCase = useMemo(() => {
    if (!selectedValAppId || intakeSource !== 'LOS_API') return null;
    return (
      existingFiApplications.find(
        (f) => f.id === selectedValAppId || f.applicationId === selectedValAppId
      ) || null
    );
  }, [existingFiApplications, selectedValAppId, intakeSource]);

  const existingMatchedFiHasAssignments = useMemo(() => {
    if (!existingMatchedFiCase) return false;
    const unitAsgs = (existingMatchedFiCase.verificationUnits || []).flatMap(
      (u) => u.assignments || []
    );
    const addrAsgs = (existingMatchedFiCase.borrowers || []).flatMap((b) =>
      (b.addresses || []).flatMap((a) => a.assignments || [])
    );
    return [...unitAsgs, ...addrAsgs].some((a) => a.status !== 'Cancelled' && !a.isCancelled);
  }, [existingMatchedFiCase]);

  const filteredValuationApps = useMemo(() => {
    const q = appPickerQuery.trim().toLowerCase();
    if (!q) return availableValuationApps;
    return availableValuationApps.filter((a) => {
      const loanNo = (a.loan as any)?.loanAppNo || (a.loan as any)?.loanApplicationNo || '';
      return (
        a.id.toLowerCase().includes(q) ||
        (a.customer?.name || '').toLowerCase().includes(q) ||
        loanNo.toLowerCase().includes(q)
      );
    });
  }, [availableValuationApps, appPickerQuery]);

  const totalRawAddresses = useMemo(
    () => borrowers.reduce((sum, b) => sum + b.addresses.length, 0),
    [borrowers]
  );

  if (!isOpen) return null;

  const handleSwitchIntakeSource = (nextSource: FiIntakeSource) => {
    setIntakeSource(nextSource);
    setErrorMsg(null);
    if (nextSource === 'LOS_API') {
      const targetId = selectedValAppId || firstUninitiatedValApp?.id || '';
      setSelectedValAppId(targetId);
      const found = availableValuationApps.find((a) => a.id === targetId);
      if (found) applyValuationAppFromLosApi(found);
    } else {
      setLosFetchBanner(null);
      setLoanAppNo(`HL-2026-${String(9200 + existingAppsCount + 1)}`);
      setLoanProduct('Home Loan - Retail');
      setLoanAmount('8500000');
      setBorrowers([createBlankBorrower()]);
    }
  };

  const handleSelectValuationApp = (appId: string) => {
    setSelectedValAppId(appId);
    const found = availableValuationApps.find((a) => a.id === appId);
    if (found) {
      applyValuationAppFromLosApi(found);
    }
  };

  const handleAddBorrower = () => {
    const nextIdx = borrowers.length + 1;
    const selectedBr = activeBranches.find((b) => b.branchCode === branchCode) || defaultBranch;
    setBorrowers((prev) => [
      ...prev,
      {
        borrowerId: `BOR-${String(nextIdx).padStart(3, '0')}`,
        name: '',
        role: 'CO_APPLICANT',
        phone: '',
        email: '',
        panOrId: '',
        employerOrBusinessName: '',
        addresses: [
          {
            addressId: `ADDR-${String(nextIdx * 10 + 1).padStart(3, '0')}`,
            addressType: 'RESIDENCE',
            addressLine: '',
            landmark: '',
            city: selectedBr.city || 'Bengaluru',
            state: selectedBr.state || 'Karnataka',
            pinCode: '',
            serviceBranchCode: selectedBr.branchCode,
          },
        ],
      },
    ]);
  };

  const handleRemoveBorrower = (bIdx: number) => {
    if (borrowers.length <= 1) return;
    setBorrowers((prev) => prev.filter((_, idx) => idx !== bIdx));
  };

  const handleAddAddress = (bIdx: number) => {
    const selectedBr = activeBranches.find((b) => b.branchCode === branchCode) || defaultBranch;
    setBorrowers((prev) =>
      prev.map((b, idx) =>
        idx !== bIdx
          ? b
          : {
              ...b,
              addresses: [
                ...b.addresses,
                {
                  addressId: `ADDR-${Date.now().toString().slice(-4)}-${b.addresses.length + 1}`,
                  addressType: b.addresses.some((x) => x.addressType === 'RESIDENCE')
                    ? 'OFFICE'
                    : 'RESIDENCE',
                  addressLine: '',
                  landmark: '',
                  city: selectedBr.city || 'Bengaluru',
                  state: selectedBr.state || 'Karnataka',
                  pinCode: '',
                  serviceBranchCode: selectedBr.branchCode,
                },
              ],
            }
      )
    );
  };

  const handleRemoveAddress = (bIdx: number, aIdx: number) => {
    setBorrowers((prev) =>
      prev.map((b, idx) =>
        idx === bIdx && b.addresses.length > 1
          ? { ...b, addresses: b.addresses.filter((_, j) => j !== aIdx) }
          : b
      )
    );
  };

  const updateBorrowerField = (bIdx: number, field: keyof DraftBorrower, val: string) => {
    setBorrowers((prev) =>
      prev.map((b, idx) => (idx === bIdx ? { ...b, [field]: val } : b))
    );
  };

  const updateAddressField = (
    bIdx: number,
    aIdx: number,
    field: keyof DraftAddress,
    val: string
  ) => {
    setBorrowers((prev) =>
      prev.map((b, idx) => {
        if (idx !== bIdx) return b;
        return {
          ...b,
          addresses: b.addresses.map((a, j) => {
            if (j !== aIdx) return a;
            if (field === 'serviceBranchCode') {
              const br = activeBranches.find((item) => item.branchCode === val);
              return {
                ...a,
                serviceBranchCode: val,
                city: br?.city || a.city,
                state: br?.state || a.state,
              };
            }
            return { ...a, [field]: val };
          }),
        };
      })
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (existingMatchedFiCase && existingMatchedFiHasAssignments) {
      setErrorMsg(
        `An FI case already has active agency assignments for ${selectedValAppId}. Click "Open Existing FI Case" above to manage or add addresses.`
      );
      return;
    }

    if (!loanAppNo.trim()) {
      setErrorMsg('Please enter LOS Application Number or select a Valuation Application.');
      return;
    }

    for (let i = 0; i < borrowers.length; i++) {
      const b = borrowers[i];
      if (!b.name.trim() || !b.phone.trim()) {
        setErrorMsg(`Please enter Full Name and Mobile Number for Borrower #${i + 1}.`);
        return;
      }
      for (let j = 0; j < b.addresses.length; j++) {
        const addr = b.addresses[j];
        if (!addr.addressLine.trim() || !addr.city.trim()) {
          setErrorMsg(
            `Please enter Street Address and City for ${b.name} (${FI_ADDRESS_TYPE_LABELS[addr.addressType]}).`
          );
          return;
        }
      }
    }

    const canonicalAppId =
      selectedValApp?.id ||
      generateUniqueApplicationId(valuationApplications, existingFiApplications);
    const selectedBr = activeBranches.find((b) => b.branchCode === branchCode) || defaultBranch;
    const nowLabel = new Date().toLocaleString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });

    let unitSeq = 0;
    const directUnits: FiVerificationUnit[] = [];

    const finalBorrowers: FiBorrower[] = borrowers.map((b) => {
      const mappedAddresses: FiBorrowerAddress[] = b.addresses.map((addr) => {
        const srvBr =
          activeBranches.find((br) => br.branchCode === addr.serviceBranchCode) || selectedBr;
        const tierInfo = getFiDefaultTierForAddressType(addr.addressType, serviceTiers);
        const unitId = `UNIT-${String(++unitSeq).padStart(3, '0')}`;

        directUnits.push({
          unitId,
          addressType: addr.addressType,
          serviceTierCode: tierInfo.tierCode,
          serviceTierName: tierInfo.tierName,
          addressLine: addr.addressLine.trim(),
          landmark: addr.landmark.trim(),
          city: addr.city.trim(),
          state: addr.state.trim() || 'Karnataka',
          pinCode: addr.pinCode.trim(),
          serviceBranchCode: srvBr.branchCode,
          serviceBranchName: srvBr.branchName,
          linkedBorrowers: [
            {
              borrowerId: b.borrowerId,
              borrowerName: b.name.trim(),
              borrowerRole: b.role,
              phone: b.phone.trim(),
              addressId: addr.addressId,
              addressType: addr.addressType,
            },
          ],
          verificationCount: 1,
          assignments: [],
        });

        return {
          addressId: addr.addressId,
          verificationUnitId: unitId,
          intakeSource,
          losSyncedAt: intakeSource === 'LOS_API' ? nowLabel : undefined,
          linkingStatus: 'CONFIRMED',
          addressType: addr.addressType,
          serviceTierCode: tierInfo.tierCode,
          serviceTierName: tierInfo.tierName,
          addressLine: addr.addressLine.trim(),
          landmark: addr.landmark.trim(),
          city: addr.city.trim(),
          state: addr.state.trim() || 'Karnataka',
          pinCode: addr.pinCode.trim(),
          serviceBranchCode: srvBr.branchCode,
          serviceBranchName: srvBr.branchName,
          contactPersonAtSite: b.name.trim(),
          contactPhoneAtSite: b.phone.trim(),
          assignments: [],
        };
      });

      return {
        borrowerId: b.borrowerId,
        name: b.name.trim(),
        role: b.role,
        phone: b.phone.trim(),
        email: b.email.trim(),
        panOrId: b.panOrId.trim().toUpperCase(),
        employerOrBusinessName: b.employerOrBusinessName.trim(),
        addresses: mappedAddresses,
      };
    });

    const newApp: FiApplication = {
      id: canonicalAppId,
      applicationId: canonicalAppId,
      caseReferenceNumber: selectedValApp?.caseReferenceNumber || loanAppNo.trim(),
      loanAppNo: loanAppNo.trim(),
      loanProduct,
      loanAmount: Number(loanAmount) || 5000000,
      branchCode: selectedBr.branchCode,
      branchName: selectedBr.branchName,
      branchCity: selectedBr.city || 'Bengaluru',
      serviceBranchCode: selectedValApp?.serviceBranchCode || selectedBr.branchCode,
      serviceBranchName: selectedValApp?.serviceBranchName || selectedBr.branchName,
      isCrossBranchService: Boolean(
        selectedValApp?.isCrossBranchService ||
          (selectedValApp?.serviceBranchCode &&
            selectedValApp.serviceBranchCode !== selectedBr.branchCode)
      ),
      serviceBranchRoutingReason: selectedValApp?.serviceBranchRoutingReason,
      sourcingOfficer:
        (selectedValApp?.loan as any)?.sourcingOfficer || currentUser?.name || 'Bank Officer',
      sourcingOfficerContact:
        (selectedValApp?.loan as any)?.sourcingOfficerContact || currentUser?.phone || '+91 99001 22334',
      losStatus: selectedValApp?.losStatus || 'WIP',
      intakeSource,
      sourceLosSystem:
        intakeSource === 'LOS_API'
          ? selectedValApp?.sourceLosSystem || 'FinnOne Neo Retail'
          : undefined,
      losSyncedAt: intakeSource === 'LOS_API' ? nowLabel : undefined,
      priority,
      createdAt: nowLabel,
      lastUpdatedAt: nowLabel,
      currentStage: 'FI_INITIATED',
      slaStatus: 'WITHIN_SLA',
      borrowers: finalBorrowers,
      verificationUnits: directUnits,
      documents: [],
      queries: [],
      auditLogs: [
        {
          id: `FIAUD-${Date.now()}`,
          timestamp: nowLabel,
          actor: currentUser?.name || 'Bank Officer',
          actorRole: currentUser?.role || 'BRANCH_OPS',
          action:
            intakeSource === 'LOS_API'
              ? `Addresses Pulled from LOS API (${canonicalAppId})`
              : `Addresses Added Manually (${canonicalAppId})`,
          details: `Ingested ${finalBorrowers.length} borrower(s) into ${directUnits.length} verification unit(s) ready for immediate agency assignment.`,
        },
        ...(existingMatchedFiCase && !existingMatchedFiHasAssignments
          ? existingMatchedFiCase.auditLogs || []
          : []),
      ],
    };

    onCreateFiApplication(newApp);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white w-full max-w-4xl rounded-xl border border-slate-200 shadow-2xl flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-blue-600 text-white flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Initiate Field Investigation (FI) Request
              </h2>
              <p className="text-xs text-slate-500">
                Pull borrower addresses from LOS API or enter manually · Assign FI agencies directly per address
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5">
          {errorMsg && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs font-medium text-rose-700">
              {errorMsg}
            </div>
          )}

          {/* Workflow Stage Indicator */}
          <div className="grid grid-cols-3 border border-slate-200 rounded-lg divide-x divide-slate-200 bg-slate-50/70 text-xs">
            <div className="px-3.5 py-2.5 bg-blue-50/60">
              <div className="font-bold text-blue-700">1. Address Intake (Current)</div>
              <div className="text-[11px] text-slate-600 mt-0.5">LOS API fetch or manual entry</div>
            </div>
            <div className="px-3.5 py-2.5">
              <div className="font-semibold text-slate-700">2. Assign Agency &amp; Request ID</div>
              <div className="text-[11px] text-slate-500 mt-0.5">One Request ID per address</div>
            </div>
            <div className="px-3.5 py-2.5">
              <div className="font-semibold text-slate-700">3. Verify or Link at Submission</div>
              <div className="text-[11px] text-slate-500 mt-0.5">Agency verifies or links (₹0 fee)</div>
            </div>
          </div>

          {/* Intake Source Mode Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-3 border border-slate-200 rounded-lg p-3 bg-white">
            <div className="text-xs font-semibold text-slate-700">Address Intake Channel</div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleSwitchIntakeSource('LOS_API')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md border cursor-pointer transition-colors ${
                  intakeSource === 'LOS_API'
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Database className="w-3.5 h-3.5" />
                Pull from LOS API
              </button>
              <button
                type="button"
                onClick={() => handleSwitchIntakeSource('MANUAL')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md border cursor-pointer transition-colors ${
                  intakeSource === 'MANUAL'
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Edit3 className="w-3.5 h-3.5" />
                Manual Entry
              </button>
            </div>
          </div>

          {/* LOS API Application Picker */}
          {intakeSource === 'LOS_API' && (
            <div className="bg-blue-50/40 border border-blue-200 rounded-lg p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Link2 className="w-4 h-4 text-blue-600" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                    LOS API · Valuation Application Lookup
                  </h3>
                </div>
                {selectedValApp && (
                  <button
                    type="button"
                    onClick={() => applyValuationAppFromLosApi(selectedValApp)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold text-blue-700 bg-white hover:bg-blue-50 border border-blue-200 rounded-md cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" />
                    Re-fetch LOS Addresses
                  </button>
                )}
              </div>

              {availableValuationApps.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                  {!preselectedAppId && (
                    <div className="md:col-span-4">
                      <input
                        type="text"
                        placeholder="Filter APP ID, customer, loan no..."
                        value={appPickerQuery}
                        onChange={(e) => setAppPickerQuery(e.target.value)}
                        className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  )}
                  <div className={preselectedAppId ? 'md:col-span-12' : 'md:col-span-8'}>
                    <select
                      value={selectedValAppId}
                      disabled={Boolean(preselectedAppId)}
                      onChange={(e) => handleSelectValuationApp(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg font-medium text-slate-800 disabled:bg-slate-100"
                    >
                      {filteredValuationApps.map((app) => {
                        const alreadyHasFi = fiAppIdsSet.has(app.id);
                        const loanNo =
                          (app.loan as any)?.loanAppNo || (app.loan as any)?.loanApplicationNo || '';
                        return (
                          <option key={app.id} value={app.id}>
                            {app.id} — {app.customer?.name} ({loanNo || app.loan?.loanProduct}){' '}
                            {alreadyHasFi ? '[FI Case Active]' : ''}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                </div>
              )}

              {losFetchBanner && (!existingMatchedFiCase || !existingMatchedFiHasAssignments) && (
                <div className="text-[11px] font-medium text-emerald-700 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>{losFetchBanner}</span>
                </div>
              )}

              {existingMatchedFiCase && !existingMatchedFiHasAssignments && (
                <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs text-blue-900">
                    <AlertCircle className="w-4 h-4 text-blue-600 shrink-0" />
                    <span>
                      <strong>{existingMatchedFiCase.id}</strong> is staged for FI initiation (awaiting agency assignment). You can update borrower addresses below or open it directly.
                    </span>
                  </div>
                  {onOpenExistingFiCase && (
                    <button
                      type="button"
                      onClick={() => {
                        onOpenExistingFiCase(existingMatchedFiCase.id);
                        onClose();
                      }}
                      className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Open FI Case
                    </button>
                  )}
                </div>
              )}

              {existingMatchedFiCase && existingMatchedFiHasAssignments && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs text-amber-900">
                    <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>
                      <strong>{existingMatchedFiCase.id}</strong> already has an active Field Investigation workflow. Open it to add or manage verification units.
                    </span>
                  </div>
                  {onOpenExistingFiCase && (
                    <button
                      type="button"
                      onClick={() => {
                        onOpenExistingFiCase(existingMatchedFiCase.id);
                        onClose();
                      }}
                      className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700 rounded-lg cursor-pointer"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Open Existing FI Case
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Section 1: Loan Context */}
          <div className="bg-slate-50/70 border border-slate-200 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-3">
              <Building2 className="w-4 h-4 text-blue-600" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Loan &amp; Sourcing Context
              </h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  LOS Application No *
                </label>
                <input
                  type="text"
                  value={loanAppNo}
                  onChange={(e) => setLoanAppNo(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Loan Product
                </label>
                <select
                  value={loanProduct}
                  onChange={(e) => setLoanProduct(e.target.value as LoanProduct)}
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="Home Loan - Retail">Home Loan - Retail</option>
                  <option value="Loan Against Property (LAP)">Loan Against Property (LAP)</option>
                  <option value="SME Secured Term Loan">SME Secured Term Loan</option>
                  <option value="Commercial Real Estate Loan">Commercial Real Estate Loan</option>
                  <option value="Corporate Term Loan">Corporate Term Loan</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Loan Amount (INR)
                </label>
                <input
                  type="number"
                  value={loanAmount}
                  onChange={(e) => setLoanAmount(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 tabular-nums"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Branch
                  </label>
                  <select
                    value={branchCode}
                    onChange={(e) => setBranchCode(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {activeBranches.map((br) => (
                      <option key={br.branchCode} value={br.branchCode}>
                        {br.branchCode}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Priority
                  </label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as Priority)}
                    className="w-full px-2.5 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="LOW">LOW</option>
                    <option value="MEDIUM">MEDIUM</option>
                    <option value="HIGH">HIGH</option>
                    <option value="URGENT">URGENT</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Raw Borrowers & Addresses (No Agency / No Merge Here) */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <User className="w-4 h-4 text-blue-600" />
                <h3 className="text-sm font-bold text-slate-900">
                  Raw Borrowers &amp; Addresses ({borrowers.length} Borrower{borrowers.length > 1 ? 's' : ''} · {totalRawAddresses} Address{totalRawAddresses > 1 ? 'es' : ''})
                </h3>
              </div>
              <button
                type="button"
                onClick={handleAddBorrower}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" />
                Add Co-Applicant / Guarantor
              </button>
            </div>

            {borrowers.map((b, bIdx) => (
              <div
                key={b.borrowerId}
                className="border border-slate-200 rounded-lg bg-white overflow-hidden"
              >
                {/* Borrower Header */}
                <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-800">
                      Borrower #{bIdx + 1}
                    </span>
                    <span className="text-[11px] font-medium text-slate-500">
                      ({FI_BORROWER_ROLE_LABELS[b.role]})
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleAddAddress(bIdx)}
                      className="flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-md cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      Add Address
                    </button>
                    {borrowers.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveBorrower(bIdx)}
                        className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                        title="Remove Borrower"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Borrower Details */}
                <div className="p-4 grid grid-cols-1 md:grid-cols-5 gap-3 border-b border-slate-100">
                  <div className="md:col-span-2">
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Borrower Full Name *
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Rajesh Sharma"
                      value={b.name}
                      onChange={(e) => updateBorrowerField(bIdx, 'name', e.target.value)}
                      className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Applicant Role
                    </label>
                    <select
                      value={b.role}
                      onChange={(e) => updateBorrowerField(bIdx, 'role', e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="PRIMARY_APPLICANT">Primary Applicant</option>
                      <option value="CO_APPLICANT">Co-Applicant</option>
                      <option value="GUARANTOR">Guarantor</option>
                      <option value="DIRECTOR_PARTNER">Director / Partner</option>
                      <option value="TENANT">Tenant</option>
                      <option value="SELLER_LESSOR">Seller/Lessor</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Mobile Number *
                    </label>
                    <input
                      type="text"
                      placeholder="+91 98..."
                      value={b.phone}
                      onChange={(e) => updateBorrowerField(bIdx, 'phone', e.target.value)}
                      className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Employer / Business
                    </label>
                    <input
                      type="text"
                      placeholder="Company or Firm Name"
                      value={b.employerOrBusinessName}
                      onChange={(e) =>
                        updateBorrowerField(bIdx, 'employerOrBusinessName', e.target.value)
                      }
                      className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                {/* Raw Addresses */}
                <div className="p-4 space-y-3 bg-slate-50/40">
                  {b.addresses.map((addr, aIdx) => (
                    <div
                      key={addr.addressId}
                      className="p-3.5 border border-slate-200 rounded-lg bg-white space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-xs">
                          <MapPin className="w-3.5 h-3.5 text-blue-600" />
                          <span className="font-bold text-slate-800">
                            Address #{aIdx + 1} · {FI_ADDRESS_TYPE_LABELS[addr.addressType]}
                          </span>
                          <span className="text-[11px] text-emerald-700 font-medium">
                            · Ready for FI Assignment
                          </span>
                        </div>
                        {b.addresses.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveAddress(bIdx, aIdx)}
                            className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
                        <div className="md:col-span-3">
                          <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                            Address Type
                          </label>
                          <select
                            value={addr.addressType}
                            onChange={(e) =>
                              updateAddressField(bIdx, aIdx, 'addressType', e.target.value)
                            }
                            className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg"
                          >
                            <option value="RESIDENCE">Current Residence</option>
                            <option value="PERMANENT">Permanent Residence</option>
                            <option value="BUSINESS">Business Premises</option>
                            <option value="OFFICE">Office / Workplace</option>
                            <option value="FACTORY">Factory / Plant</option>
                            <option value="OTHER">Other Address</option>
                          </select>
                        </div>
                        <div className="md:col-span-5">
                          <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                            Full Street Address *
                          </label>
                          <input
                            type="text"
                            placeholder="House / Flat / Unit No, Building, Street"
                            value={addr.addressLine}
                            onChange={(e) =>
                              updateAddressField(bIdx, aIdx, 'addressLine', e.target.value)
                            }
                            className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg"
                          />
                        </div>
                        <div className="md:col-span-2">
                          <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                            City *
                          </label>
                          <input
                            type="text"
                            value={addr.city}
                            onChange={(e) =>
                              updateAddressField(bIdx, aIdx, 'city', e.target.value)
                            }
                            className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg"
                          />
                        </div>
                        <div className="md:col-span-2">
                          <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                            PIN Code
                          </label>
                          <input
                            type="text"
                            placeholder="560102"
                            value={addr.pinCode}
                            onChange={(e) =>
                              updateAddressField(bIdx, aIdx, 'pinCode', e.target.value)
                            }
                            className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg tabular-nums"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
                        <div className="md:col-span-7">
                          <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                            Landmark
                          </label>
                          <input
                            type="text"
                            placeholder="Near Metro / Main Road"
                            value={addr.landmark}
                            onChange={(e) =>
                              updateAddressField(bIdx, aIdx, 'landmark', e.target.value)
                            }
                            className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg"
                          />
                        </div>
                        <div className="md:col-span-5">
                          <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                            Service Branch
                          </label>
                          <select
                            value={addr.serviceBranchCode}
                            onChange={(e) =>
                              updateAddressField(
                                bIdx,
                                aIdx,
                                'serviceBranchCode',
                                e.target.value
                              )
                            }
                            className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg"
                          >
                            {activeBranches.map((br) => (
                              <option key={br.branchCode} value={br.branchCode}>
                                {br.branchCode} · {br.city}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </form>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3 shrink-0 rounded-b-xl">
          <div className="text-xs text-slate-600 flex items-center gap-1.5 tabular-nums">
            <Briefcase className="w-3.5 h-3.5 text-blue-600" />
            <span>
              <strong>{borrowers.length}</strong> Borrower{borrowers.length > 1 ? 's' : ''} ·{' '}
              <strong>{totalRawAddresses}</strong> Address Unit{totalRawAddresses > 1 ? 's' : ''} ·{' '}
              <span className="text-emerald-700 font-semibold">
                Ready for immediate FI Agency assignment
              </span>
            </span>
          </div>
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
              disabled={Boolean(existingMatchedFiCase)}
              onClick={handleSubmit}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 rounded-lg shadow-xs cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              Create FI Case
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
