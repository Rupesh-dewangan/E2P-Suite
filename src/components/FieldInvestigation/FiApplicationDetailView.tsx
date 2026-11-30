import React, { useState, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  Plus,
  UserPlus,
  CheckCircle2,
  Route,
  Eye,
  Ban,
  X,
  ExternalLink,
  RefreshCw,
  AlertCircle,
  AlertTriangle,
  Lock,
  MapPin,
  MoreVertical,
  ArrowLeftRight,
  MessageSquare,
  RotateCcw,
  FilePlus2,
  Trash2,
  Send,
} from 'lucide-react';
import {
  AgencyAgreement,
  ApplicationDocument,
  BankBranch,
  FiAddressType,
  FiApplication,
  FiAssignment,
  FiBorrower,
  FiBorrowerAddress,
  FiBorrowerRole,
  FiVerificationUnit,
  InitiationCodeMaster,
  ParentVendor,
  ServiceTierMaster,
  UserProfile,
} from '../../types';
import {
  deriveFiApplicationStage,
  FI_ADDRESS_TYPE_LABELS,
  FI_BORROWER_ROLE_LABELS,
  FI_REOPEN_REASONS,
  generateFiRequestId,
  getFiAssignmentStatusMeta,
  getFiStageMeta,
  getFiUnitActiveAssignment,
  getFiVerificationUnits,
  isFiAssignmentCancelled,
  isFiAssignmentClosed,
  isFiAssignmentLinkedZeroCharge,
} from '../../utils/fiStatusHelpers';
import {
  calculateFiVerificationFee,
  checkVendorAgreementTariffEligibility,
  getFiDefaultInitiationCode,
  getFiDefaultTierForAddressType,
  INITIAL_SERVICE_TIER_MASTERS,
  isFiInitiationCode,
  isFiServiceTier,
} from '../../utils/tariffHelpers';
import {
  getUserAssignedBranchCodes,
  isActionPermittedForFiServiceBranch,
  isFiApplicationAccessible,
} from '../../utils/branchAccess';
import { INITIAL_INITIATION_CODE_MASTERS } from '../../data/mockData';
import { RbacMatrixState, hasOperationalPermission } from '../../utils/rbac';
import { FiReportReviewModal } from './FiReportReviewModal';

interface FiApplicationDetailViewProps {
  application: FiApplication;
  currentUser: UserProfile | null;
  rbacMatrix?: RbacMatrixState;
  vendors: ParentVendor[];
  agreements: AgencyAgreement[];
  branches: BankBranch[];
  serviceTiers?: ServiceTierMaster[];
  initiationCodes?: InitiationCodeMaster[];
  onBack: () => void;
  onOpenValuationCase?: (appId: string) => void;
  onUpdateApplication: (updated: FiApplication) => void;
  onUpdateServiceBranch?: (
    appId: string,
    serviceBranchCode: string,
    serviceBranchName: string,
    reason: string,
    remarks?: string
  ) => void;
  onPreviewDocument?: (doc: ApplicationDocument) => void;
  readOnly?: boolean;
  onlyUnitsTab?: boolean;
}

export const FiApplicationDetailView: React.FC<FiApplicationDetailViewProps> = ({
  application,
  currentUser,
  rbacMatrix,
  vendors,
  agreements,
  branches,
  serviceTiers = INITIAL_SERVICE_TIER_MASTERS,
  initiationCodes = INITIAL_INITIATION_CODE_MASTERS,
  onBack,
  onOpenValuationCase,
  onUpdateApplication,
  onUpdateServiceBranch,
  readOnly = false,
  onlyUnitsTab = false,
}) => {
  const canCreateOrAssign = !readOnly && hasOperationalPermission(currentUser, 'createFiRequest', rbacMatrix);
  const canApproveFi = !readOnly && hasOperationalPermission(currentUser, 'approveFiReport', rbacMatrix);

  const isVendorUser =
    currentUser?.role === 'VENDOR_PARENT_ADMIN' ||
    currentUser?.role === 'VENDOR_FIELD_VALUER' ||
    currentUser?.userType === 'VENDOR_USER';
  const isBankUser = !isVendorUser;

  const isAccessible = isFiApplicationAccessible(application, currentUser);
  const branchActionAuth = isActionPermittedForFiServiceBranch(application, currentUser, branches);
  const isServiceBranchActionAllowed = branchActionAuth.allowed;

  const activeServiceBranchCode =
    application.serviceBranchCode ||
    application.branchCode ||
    branchActionAuth.serviceBranchCode ||
    'BLR-HSR';
  const activeServiceBranchObj = branches.find(
    (b) => b.branchCode.toLowerCase() === activeServiceBranchCode.toLowerCase()
  );
  const activeServiceBranchName =
    application.serviceBranchName ||
    activeServiceBranchObj?.branchName ||
    application.branchName ||
    activeServiceBranchCode;

  const [activeTab, setActiveTab] = useState<'BORROWERS' | 'UNITS' | 'AUDIT'>(
    onlyUnitsTab ? 'UNITS' : 'BORROWERS'
  );
  const [unitBranchReallocateTarget, setUnitBranchReallocateTarget] =
    useState<FiVerificationUnit | null>(null);
  const [targetUnitServiceBranchCode, setTargetUnitServiceBranchCode] = useState<string>('');
  const [unitBranchReallocateReason, setUnitBranchReallocateReason] = useState<string>(
    'Physical address falls under target branch jurisdiction'
  );
  const [openActionMenu, setOpenActionMenu] = useState<{
    unitId: string;
    unit: FiVerificationUnit;
    activeAsg?: FiAssignment;
    hasActive: boolean;
    borrower: FiBorrower;
    address: FiBorrowerAddress;
    hasReport: boolean;
    isClosed: boolean;
    top: number;
    left: number;
    openUpward: boolean;
  } | null>(null);
  const [reallocateReason, setReallocateReason] = useState<string>(
    'Reallocating request to another empanelled FI agency'
  );

  const canonicalUnits = useMemo(() => getFiVerificationUnits(application), [application]);

  // Helper to resolve primary borrower & address objects for a canonical unit
  const resolvePrimaryForUnit = (unit: FiVerificationUnit): { borrower: FiBorrower; address: FiBorrowerAddress } => {
    const primaryRef = unit.linkedBorrowers[0];
    const borrower =
      (application.borrowers || []).find((b) => b.borrowerId === primaryRef?.borrowerId) ||
      application.borrowers?.[0] || {
        borrowerId: 'BOR-001',
        name: 'Primary Borrower',
        role: 'PRIMARY_APPLICANT' as FiBorrowerRole,
        phone: '',
        addresses: [],
      };
    const address =
      borrower.addresses.find((a) => a.addressId === primaryRef?.addressId) ||
      ({
        addressId: primaryRef?.addressId || unit.unitId,
        verificationUnitId: unit.unitId,
        addressType: unit.addressType,
        serviceTierCode: unit.serviceTierCode,
        serviceTierName: unit.serviceTierName,
        addressLine: unit.addressLine,
        landmark: unit.landmark,
        city: unit.city,
        state: unit.state,
        pinCode: unit.pinCode,
        serviceBranchCode: unit.serviceBranchCode,
        serviceBranchName: unit.serviceBranchName,
        assignments: unit.assignments,
      } as FiBorrowerAddress);
    return { borrower, address };
  };

  // FI Master Service Tiers & Initiation Codes (Valuation Assignment Parity)
  const fiServiceTiers = useMemo(() => {
    const pool = serviceTiers && serviceTiers.length > 0 ? serviceTiers : INITIAL_SERVICE_TIER_MASTERS;
    return pool.filter(isFiServiceTier);
  }, [serviceTiers]);

  const activeFiInitiationCodes = useMemo(() => {
    const pool =
      initiationCodes && initiationCodes.length > 0
        ? initiationCodes
        : INITIAL_INITIATION_CODE_MASTERS;
    const fiOnly = pool.filter(isFiInitiationCode);
    if (fiOnly.length > 0) return fiOnly;
    return INITIAL_INITIATION_CODE_MASTERS.filter(isFiInitiationCode);
  }, [initiationCodes]);

  const defaultFiTier = useMemo(
    () => getFiDefaultTierForAddressType('RESIDENCE', serviceTiers),
    [serviceTiers]
  );

  const defaultFiInitiation = useMemo(
    () => getFiDefaultInitiationCode(activeFiInitiationCodes),
    [activeFiInitiationCodes]
  );

  // Modal & Single-dropdown Agency Selection state per physical verification unit
  const [assignModalState, setAssignModalState] = useState<{
    unitIds: string[];
    mode: 'ASSIGN' | 'REALLOCATE' | 'NEW_REQUEST';
    unitSnapshots?: FiVerificationUnit[];
  } | null>(null);
  const [selectedVendorByUnit, setSelectedVendorByUnit] = useState<Record<string, string>>({});
  const [stagedVendorByUnit, setStagedVendorByUnit] = useState<Record<string, string>>({});
  const [stagedWaiveOffByUnit, setStagedWaiveOffByUnit] = useState<Record<string, boolean>>({});
  const [validationAlertPopup, setValidationAlertPopup] = useState<{
    title: string;
    message: string;
    type?: 'error' | 'warning' | 'info';
  } | null>(null);

  useEffect(() => {
    setStagedVendorByUnit({});
    setStagedWaiveOffByUnit({});
    setSelectedVendorByUnit({});
    setAssignModalState(null);
  }, [application.id]);

  const [reviewTarget, setReviewTarget] = useState<{
    unit: FiVerificationUnit;
    borrower: FiBorrower;
    address: FiBorrowerAddress;
    assignment: FiAssignment;
  } | null>(null);

  const [journeyTarget, setJourneyTarget] = useState<FiAssignment | null>(null);

  const [remarkModalTarget, setRemarkModalTarget] = useState<{
    requestId: string;
    borrowerName: string;
    addressType: string;
    agencyName: string;
    submittedAt?: string;
    remark: string;
  } | null>(null);

  const [reopenUnitTarget, setReopenUnitTarget] = useState<{
    borrowerId: string;
    addressId: string;
    assignmentId: string;
    requestId: string;
    agencyName: string;
  } | null>(null);
  const [reopenUnitReason, setReopenUnitReason] = useState<string>(FI_REOPEN_REASONS[0]);
  const [reopenUnitRemarks, setReopenUnitRemarks] = useState<string>('');

  const [acceptUnitTarget, setAcceptUnitTarget] = useState<{
    borrowerId: string;
    addressId: string;
    assignmentId: string;
    requestId: string;
    agencyName: string;
    outcomeLabel: string;
  } | null>(null);
  const [acceptUnitRemarks, setAcceptUnitRemarks] = useState<string>('');

  // Subsequent Add Borrower / Add Address Modal
  const [addAddressBorrowerId, setAddAddressBorrowerId] = useState<string | null>(null);
  const [newAddrType, setNewAddrType] = useState<FiAddressType>('RESIDENCE');
  const [newAddrLine, setNewAddrLine] = useState('');
  const [newAddrLandmark, setNewAddrLandmark] = useState('');
  const [newAddrCity, setNewAddrCity] = useState(application.branchCity || 'Bengaluru');
  const [newAddrPin, setNewAddrPin] = useState('');
  const [newAddrBranchCode, setNewAddrBranchCode] = useState(activeServiceBranchCode);

  const [isAddBorrowerOpen, setIsAddBorrowerOpen] = useState(false);
  const [newBorName, setNewBorName] = useState('');
  const [newBorRole, setNewBorRole] = useState<FiBorrowerRole>('CO_APPLICANT');
  const [newBorPhone, setNewBorPhone] = useState('');

  const activeBranches = useMemo(
    () => (branches || []).filter((b) => (b.status ?? 'ACTIVE') === 'ACTIVE'),
    [branches]
  );

  const derivedStage = deriveFiApplicationStage(application);
  const stageMeta = getFiStageMeta(derivedStage);

  const stats = useMemo(() => {
    const activeUnits = canonicalUnits.filter((u) => !u.isCancelled);
    let closedUnits = 0;
    let waivedOffUnits = 0;
    let totalFee = 0;
    let totalVerifications = 0;
    let linkedAtSubmission = 0;
    activeUnits.forEach((unit) => {
      totalVerifications += Math.max(1, unit.verificationCount || unit.linkedBorrowers.length || 1);
      if (unit.isWaivedOff) {
        closedUnits += 1;
        waivedOffUnits += 1;
        return;
      }
      const active = getFiUnitActiveAssignment(unit);
      if (active && !isFiAssignmentCancelled(active)) {
        const isZeroLinked = isFiAssignmentLinkedZeroCharge(active);
        if (isZeroLinked) {
          linkedAtSubmission += 1;
        } else {
          totalFee += active.vendorFee || 0;
        }
        if (isFiAssignmentClosed(active)) closedUnits += 1;
      }
    });
    const totalAddressEntries = (application.borrowers || []).reduce(
      (sum, b) => sum + (b.addresses || []).filter((a) => !a.isCancelled).length,
      0
    );
    const mergedLinks = Math.max(0, totalAddressEntries - activeUnits.length) + linkedAtSubmission;
    return {
      totalUnits: activeUnits.length,
      closedUnits,
      waivedOffUnits,
      totalFee,
      totalVerifications,
      mergedLinks,
      linkedAtSubmission,
    };
  }, [canonicalUnits, application.borrowers]);

  const nowStamp = () =>
    new Date().toLocaleString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });

  // Sync canonical units' assignments & Request IDs back into every linked borrower address type
  const syncBorrowersWithUnits = (
    borrowers: FiBorrower[],
    units: FiVerificationUnit[]
  ): FiBorrower[] => {
    return borrowers.map((b) => ({
      ...b,
      addresses: b.addresses.map((addr) => {
        const unit =
          units.find((u) => addr.verificationUnitId && u.unitId === addr.verificationUnitId) ||
          units.find((u) => u.linkedBorrowers.some((lb) => lb.addressId === addr.addressId));
        if (!unit) return addr;
        const unitActive = getFiUnitActiveAssignment(unit);
        const hasValidActive = Boolean(unitActive && !isFiAssignmentCancelled(unitActive));
        if (addr.isMergedAddress) {
          return {
            ...addr,
            verificationUnitId: unit.unitId,
            isReportAccepted: unit.isReportAccepted,
            isWaivedOff: unit.isWaivedOff,
            waivedOffAt: unit.waivedOffAt,
            waivedOffBy: unit.waivedOffBy,
            requestId: hasValidActive ? unitActive!.requestId : undefined,
            assignedAgencyName: hasValidActive ? unitActive!.agencyName : undefined,
          };
        }
        return {
          ...addr,
          verificationUnitId: unit.unitId,
          isReportAccepted: unit.isReportAccepted,
          isWaivedOff: unit.isWaivedOff,
          waivedOffAt: unit.waivedOffAt,
          waivedOffBy: unit.waivedOffBy,
          requestId: hasValidActive ? unitActive!.requestId : undefined,
          assignedAgencyName: hasValidActive ? unitActive!.agencyName : undefined,
          assignments: unit.assignments,
        };
      }),
    }));
  };

  const getBranchMappedFiAgencies = (branchCode: string): ParentVendor[] => {
    const activeFiVendors = (vendors || []).filter(
      (v) =>
        v.status === 'ACTIVE' &&
        ((v.agencyType || '').toUpperCase() === 'FI' ||
          (v.agencyTypeName || '').toLowerCase().includes('field investigation'))
    );
    const branchList = activeFiVendors.filter(
      (v) =>
        (v.mappedBranchCodes || []).includes(branchCode) ||
        (v.childAccounts || []).some((ch) => ch.mappedBranchCode === branchCode) ||
        ((v as any).branchAllocations || []).some((b: any) => b.branchCode === branchCode)
    );
    const candidateList = branchList.length > 0 ? branchList : activeFiVendors;
    const seen = new Set<string>();
    return candidateList.filter((v) => {
      const id = v.parentVendorId;
      if (!id || seen.has(id)) return false;
      seen.add(id);
      return true;
    });
  };

  const getAutoUnitAssignContext = (unit: FiVerificationUnit) => {
    const resolvedTier = getFiDefaultTierForAddressType(unit.addressType, serviceTiers);
    const matchedTier =
      fiServiceTiers.find((t) => t.tierCode === resolvedTier.tierCode) || fiServiceTiers[0];
    const serviceTierCode = matchedTier?.tierCode || resolvedTier.tierCode;
    const serviceTierName = matchedTier?.tierName || resolvedTier.tierName;
    const resolvedInit = getFiDefaultInitiationCode(activeFiInitiationCodes);
    const initiationCode = resolvedInit.code;
    const initiationCodeName = resolvedInit.name;
    return { serviceTierCode, matchedTier, serviceTierName, initiationCode, initiationCodeName };
  };

  const validateAgencyForUnit = (unit: FiVerificationUnit, vendorId: string) => {
    const agency = vendors.find((ev) => ev.parentVendorId === vendorId);
    if (agency && (agency.agreementStatus === 'EXPIRED' || agency.agreementStatus === 'SUSPENDED')) {
      return {
        valid: false as const,
        title: 'Agreement Expired: Assignment Prohibited',
        message: `Agreement for "${agency.agencyName}" has expired or is suspended. New request assignment is prohibited.`,
        type: 'error' as const,
      };
    }

    // Duplicate Agency Assignment Restricted until existing request Final Acceptance is completed
    const existingAgencyRequests = (unit.assignments || []).filter(
      (v) => v.parentVendorId === vendorId
    );
    const pendingFinalAcceptanceReq = existingAgencyRequests.find(
      (v) => !isFiAssignmentCancelled(v) && !isFiAssignmentClosed(v)
    );
    if (pendingFinalAcceptanceReq) {
      const reqId = pendingFinalAcceptanceReq.requestId || pendingFinalAcceptanceReq.assignmentId || 'Active Request';
      const st = pendingFinalAcceptanceReq.status || 'In Progress';
      return {
        valid: false as const,
        title: 'Duplicate Agency Assignment Restricted',
        message: `"${agency?.agencyName || 'This agency'}" has an existing request (${reqId} • ${st}) pending Final Acceptance. Duplicate assignment of the same agency is only permitted after existing request "Final Acceptance" is completed.`,
        type: 'error' as const,
      };
    }

    const { serviceTierCode, matchedTier, serviceTierName, initiationCode } = getAutoUnitAssignContext(unit);
    const tariffCheck = checkVendorAgreementTariffEligibility(
      vendorId,
      serviceTierCode,
      serviceTierName,
      initiationCode,
      agreements,
      serviceTiers,
      activeFiInitiationCodes,
      vendors
    );
    if (!tariffCheck.isEligible) {
      return {
        valid: false as const,
        title: 'Vendor Assignment Restricted: Tariff Matrix Not Found',
        message:
          tariffCheck.reason ||
          `No applicable agreed tariff matrix was found in ${tariffCheck.agencyName}'s agreement for ${tariffCheck.serviceTierName} (${tariffCheck.serviceTierCode}) with initiation code "${initiationCode}".`,
        type: 'error' as const,
      };
    }

    const verificationCount = Math.max(1, unit.verificationCount || unit.linkedBorrowers.length || 1);
    const tierInfo = getFiDefaultTierForAddressType(unit.addressType, serviceTiers);
    const baseVisitFee = tariffCheck.tariffAmount ?? tierInfo.standardFee;
    const feeCalc = calculateFiVerificationFee(baseVisitFee, verificationCount, 0);

    return {
      valid: true as const,
      agency,
      serviceTierCode,
      matchedTier,
      serviceTierName,
      initiationCode,
      tariffCheck,
      feeCalc,
      verificationCount,
    };
  };

  const handleSelectUnitAgency = (unit: FiVerificationUnit, vendorId: string) => {
    if (!vendorId) {
      setSelectedVendorByUnit((prev) => ({ ...prev, [unit.unitId]: '' }));
      return;
    }
    const validation = validateAgencyForUnit(unit, vendorId);
    if (!validation.valid) {
      setValidationAlertPopup({
        title: validation.title,
        message: validation.message,
        type: validation.type,
      });
      setSelectedVendorByUnit((prev) => ({ ...prev, [unit.unitId]: '' }));
      return;
    }
    setSelectedVendorByUnit((prev) => ({ ...prev, [unit.unitId]: vendorId }));
  };

  const getUnitServiceBranchCode = (unit: FiVerificationUnit): string =>
    unit.serviceBranchCode || activeServiceBranchCode;

  const getUnitServiceBranchName = (unit: FiVerificationUnit): string => {
    const code = getUnitServiceBranchCode(unit);
    const matched = branches.find((b) => b.branchCode.toLowerCase() === code.toLowerCase());
    return matched?.branchName || unit.serviceBranchName || activeServiceBranchName || code;
  };

  const isUnitServiceBranchActionAllowed = (unit: FiVerificationUnit): boolean => {
    if (isVendorUser) return true;
    const assigned = getUserAssignedBranchCodes(currentUser).map((c) => c.trim().toLowerCase());
    if (assigned.includes('all')) return true;
    return assigned.includes(getUnitServiceBranchCode(unit).trim().toLowerCase());
  };

  const ensureServiceBranchAllowed = (): boolean => {
    if (isServiceBranchActionAllowed) return true;
    setValidationAlertPopup({
      title: 'Action Restricted to Servicing Branch',
      message:
        branchActionAuth.reason ||
        `This action can only be executed by officers assigned to the Service Branch (${activeServiceBranchName} [${activeServiceBranchCode}]).`,
      type: 'warning',
    });
    return false;
  };

  const ensureUnitServiceBranchAllowed = (unit: FiVerificationUnit): boolean => {
    if (isUnitServiceBranchActionAllowed(unit)) return true;
    const unitBrCode = getUnitServiceBranchCode(unit);
    const unitBrName = getUnitServiceBranchName(unit);
    setValidationAlertPopup({
      title: 'Action Restricted to Unit Servicing Branch',
      message: `Unit ${unit.unitId} is routed to Servicing Branch ${unitBrName} (${unitBrCode}). This action can only be executed by officers assigned to ${unitBrCode}.`,
      type: 'warning',
    });
    return false;
  };

  const hasUnitGeneratedRequestId = (unit: FiVerificationUnit): boolean => {
    const active = getFiUnitActiveAssignment(unit);
    return Boolean(active && !isFiAssignmentCancelled(active) && active.requestId?.trim());
  };

  const handleToggleWaiveOff = (unit: FiVerificationUnit, checked: boolean) => {
    if (unit.isWaivedOff || hasUnitGeneratedRequestId(unit)) return;
    if (!canCreateOrAssign) return;
    if (!ensureUnitServiceBranchAllowed(unit)) return;

    setStagedWaiveOffByUnit((prev) => {
      const next = { ...prev };
      if (checked) {
        next[unit.unitId] = true;
      } else {
        delete next[unit.unitId];
      }
      return next;
    });

    if (checked) {
      // Freeze agency assignment and clear any previously staged agency for this row
      setStagedVendorByUnit((prev) => {
        if (!prev[unit.unitId]) return prev;
        const next = { ...prev };
        delete next[unit.unitId];
        return next;
      });
    }
  };

  const openAssignAgencyModal = (
    unitIds: string[],
    mode: 'ASSIGN' | 'REALLOCATE' | 'NEW_REQUEST' = 'ASSIGN',
    unitSnapshots?: FiVerificationUnit[]
  ) => {
    const baseUnits = canonicalUnits.length > 0 ? canonicalUnits : unitSnapshots || [];
    const requestedUnits = unitIds
      .map((id) => baseUnits.find((u) => u.unitId === id))
      .filter((u): u is FiVerificationUnit => Boolean(u));
    const eligibleUnits = requestedUnits.filter(
      (u) => !u.isWaivedOff && !stagedWaiveOffByUnit[u.unitId]
    );
    if (requestedUnits.length > 0 && eligibleUnits.length === 0) {
      setValidationAlertPopup({
        title: 'Agency Assignment Frozen (Waived Off)',
        message:
          'Agency assignment is frozen for requests marked as Waive Off. Uncheck Waive Off before assigning an agency.',
        type: 'warning',
      });
      return;
    }
    const restrictedUnit = eligibleUnits.find((u) => !isUnitServiceBranchActionAllowed(u));
    if (restrictedUnit) {
      ensureUnitServiceBranchAllowed(restrictedUnit);
      return;
    }
    if (eligibleUnits.length === 0 && !ensureServiceBranchAllowed()) return;

    const eligibleIds = eligibleUnits.length > 0 ? eligibleUnits.map((u) => u.unitId) : unitIds;
    const nextSelections: Record<string, string> = {};
    eligibleIds.forEach((id) => {
      nextSelections[id] = mode === 'ASSIGN' ? stagedVendorByUnit[id] || '' : '';
    });
    if (mode === 'REALLOCATE') {
      setReallocateReason('Reallocating request to another empanelled FI agency');
    }
    setSelectedVendorByUnit(nextSelections);
    setAssignModalState({ unitIds: eligibleIds, mode, unitSnapshots });
  };

  const handleSubmitAssignModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignModalState) return;

    const baseUnits =
      canonicalUnits.length > 0 ? canonicalUnits : assignModalState.unitSnapshots || [];
    const targetUnits = assignModalState.unitIds
      .map((id) => baseUnits.find((u) => u.unitId === id))
      .filter((u): u is FiVerificationUnit => Boolean(u));

    const unitsWithSelection = targetUnits.filter(
      (u) =>
        Boolean(selectedVendorByUnit[u.unitId]) &&
        !u.isWaivedOff &&
        !stagedWaiveOffByUnit[u.unitId]
    );
    if (unitsWithSelection.length === 0) {
      setValidationAlertPopup({
        title: 'Agency Selection Required',
        message: 'Please select an FI agency for at least one verification unit before confirming.',
        type: 'warning',
      });
      return;
    }

    // Standard ASSIGN mode stages the validated agency locally without generating Request ID
    // or submitting to the agency until the officer clicks the external Submit button.
    if (assignModalState.mode === 'ASSIGN') {
      const validatedSelections: Record<string, string> = {};
      for (const unit of unitsWithSelection) {
        const vendorId = selectedVendorByUnit[unit.unitId];
        const validation = validateAgencyForUnit(unit, vendorId);
        if (!validation.valid) {
          setValidationAlertPopup({
            title: validation.title,
            message: validation.message,
            type: validation.type,
          });
          return;
        }
        validatedSelections[unit.unitId] = vendorId;
      }

      setStagedVendorByUnit((prev) => ({
        ...prev,
        ...validatedSelections,
      }));
      setSelectedVendorByUnit({});
      setAssignModalState(null);
      return;
    }

    const ts = nowStamp();
    const newAuditEntries: NonNullable<FiApplication['auditLogs']> = [];
    const assignmentByUnitId = new Map<string, FiAssignment>();
    const existingReqIds = new Set(
      baseUnits.flatMap((bu) => (bu.assignments || []).map((a) => a.requestId))
    );

    for (const unit of unitsWithSelection) {
      const vendorId = selectedVendorByUnit[unit.unitId];
      const validation = validateAgencyForUnit(unit, vendorId);
      if (!validation.valid) {
        setValidationAlertPopup({
          title: validation.title,
          message: validation.message,
          type: validation.type,
        });
        return;
      }

      const {
        agency,
        serviceTierCode,
        matchedTier,
        initiationCode,
        tariffCheck,
        feeCalc,
        verificationCount,
      } = validation;

      const unitIdx = Math.max(
        0,
        baseUnits.findIndex((u) => u.unitId === unit.unitId)
      );
      let seq = (unit.assignments?.length || 0) + 1;
      let reqId = generateFiRequestId(application.id, unitIdx, seq);
      while (existingReqIds.has(reqId)) {
        seq += 1;
        reqId = generateFiRequestId(application.id, unitIdx, seq);
      }
      existingReqIds.add(reqId);
      const { borrower, address } = resolvePrimaryForUnit(unit);
      const linkedBorrowers =
        unit.linkedBorrowers && unit.linkedBorrowers.length > 0
          ? unit.linkedBorrowers
          : [
              {
                borrowerId: borrower.borrowerId,
                borrowerName: borrower.name,
                borrowerRole: borrower.role,
                phone: borrower.phone,
                addressId: address.addressId,
                addressType: address.addressType,
              },
            ];

      const unitBranchCode = getUnitServiceBranchCode(unit);
      const childObj =
        agency?.childAccounts?.find((ch) => ch.mappedBranchCode === unitBranchCode) ||
        agency?.childAccounts?.[0];
      const slaHours = matchedTier?.standardSlaHours || agency?.slaHours || 24;
      const mappedReqType: 'INITIAL' | 'SUBSEQUENT' | 'REWORK' =
        assignModalState.mode === 'REALLOCATE'
          ? 'REWORK'
          : assignModalState.mode === 'NEW_REQUEST' ||
            (unit.assignments?.length || 0) > 0 ||
            initiationCode.toUpperCase().includes('REVISIT')
          ? 'SUBSEQUENT'
          : 'INITIAL';

      const newAssignment: FiAssignment = {
        assignmentId: `FI-ASG-${Date.now().toString().slice(-6)}-${unitIdx + 1}`,
        requestId: reqId,
        verificationUnitId: unit.unitId,
        borrowerId: borrower.borrowerId,
        addressId: address.addressId,
        linkedBorrowers,
        verificationCount,
        baseVisitFee: feeCalc.baseVisitFee,
        perAdditionalVerificationFee: feeCalc.perAdditionalVerificationFee,
        extraVerificationFeeTotal: feeCalc.extraVerificationFeeTotal,
        parentVendorId: agency?.parentVendorId || vendorId,
        agencyName: agency?.agencyName || 'FI Agency',
        vendorChildId: childObj?.childId,
        investigatorName: childObj?.valuerName || agency?.contactPerson || 'Lead Field Investigator',
        investigatorContact: childObj?.phone || agency?.primaryPhone || '',
        investigatorEmail: childObj?.email || agency?.primaryEmail || '',
        requestType: mappedReqType,
        initiationCode,
        serviceTierCode: tariffCheck.serviceTierCode || serviceTierCode,
        serviceTierName: tariffCheck.serviceTierName || validation.serviceTierName,
        assignedAt: ts,
        assignedBy: currentUser?.name || 'Bank Officer',
        slaTargetHours: slaHours,
        status: 'Assigned',
        vendorFee: feeCalc.totalFee,
        serviceGeoLimitKm: agency?.serviceGeoLimitKm || 25,
        cycleNumber: 1,
        currentReportVersion: 'V1',
        journeyMilestones: [
          {
            stage: 'INITIATED' as const,
            title:
              assignModalState.mode === 'REALLOCATE'
                ? 'FI Request Reallocated'
                : assignModalState.mode === 'NEW_REQUEST'
                ? 'New FI Request Initiated'
                : 'FI Verification Unit Mandate Initiated',
            description: `Mandate ${reqId} covers ${verificationCount} borrower verification(s) (${initiationCode})`,
            timestamp: ts,
            actor: currentUser?.name || 'Bank Officer',
            actorRole: currentUser?.role || 'BRANCH_OPS',
            status: 'COMPLETED' as const,
          },
          {
            stage: 'INITIATED' as const,
            title: `Assigned to ${agency?.agencyName || 'FI Agency'}`,
            description: `Allocated ${reqId} · Fee ₹${feeCalc.totalFee.toLocaleString('en-IN')} (${verificationCount} verif.)`,
            timestamp: ts,
            actor: currentUser?.name || 'Bank Officer',
            actorRole: currentUser?.role || 'BRANCH_OPS',
            status: 'COMPLETED' as const,
          },
        ],
      };

      assignmentByUnitId.set(unit.unitId, newAssignment);
      newAuditEntries.push({
        id: `FIAUD-${Date.now()}-${unitIdx + 1}`,
        timestamp: ts,
        actor: currentUser?.name || 'Bank Officer',
        actorRole: currentUser?.role || 'BRANCH_OPS',
        action:
          assignModalState.mode === 'REALLOCATE'
            ? 'FI Request Reallocated'
            : assignModalState.mode === 'NEW_REQUEST'
            ? 'New FI Request Initiated'
            : 'FI Agency Assigned',
        details: `${
          assignModalState.mode === 'REALLOCATE'
            ? `Reallocated ${unit.unitId} (${reallocateReason.trim() || 'Reallocated'}) to`
            : assignModalState.mode === 'NEW_REQUEST'
            ? `Initiated new request on ${unit.unitId} for`
            : 'Assigned'
        } ${agency?.agencyName || vendorId} (${reqId}) covering ${linkedBorrowers.map((l) => l.borrowerName).join(' + ')} (Agreed Tariff: ₹${feeCalc.totalFee.toLocaleString('en-IN')}).`,
      });
    }

    const updatedUnits = baseUnits.map((u) => {
      const newAsg = assignmentByUnitId.get(u.unitId);
      if (!newAsg) return u;
      const previous =
        assignModalState.mode === 'REALLOCATE'
          ? (u.assignments || []).map((existing) =>
              !isFiAssignmentCancelled(existing) && !isFiAssignmentClosed(existing)
                ? {
                    ...existing,
                    status: 'Cancelled' as const,
                    isCancelled: true,
                    cancelledAt: ts,
                    cancelledBy: currentUser?.name || 'Bank Officer',
                    cancellationReason:
                      reallocateReason.trim() || 'Reallocated to another FI Agency',
                  }
                : existing
            )
          : u.assignments || [];
      return {
        ...u,
        serviceBranchCode: getUnitServiceBranchCode(u),
        serviceBranchName: getUnitServiceBranchName(u),
        serviceTierCode: newAsg.serviceTierCode,
        serviceTierName: newAsg.serviceTierName,
        isReportAccepted: false,
        assignments: [...previous, newAsg],
      };
    });

    const updatedBorrowers = syncBorrowersWithUnits(application.borrowers, updatedUnits);

    const nextApp: FiApplication = {
      ...application,
      borrowers: updatedBorrowers,
      verificationUnits: updatedUnits,
      lastUpdatedAt: ts,
      auditLogs: [...newAuditEntries, ...(application.auditLogs || [])],
    };
    nextApp.currentStage = deriveFiApplicationStage(nextApp);
    onUpdateApplication(nextApp);

    setSelectedVendorByUnit({});
    setAssignModalState(null);
  };

  // External Submit handler: processes ONLY eligible rows without a generated Request ID
  // (1) rows where a new agency is staged -> generates FIV-... Request ID & submits to agency
  // (2) rows where Waive Off checkbox is checked -> transitions status to "Waived Off"
  const handleSubmitPendingUnits = () => {
    const eligibleAgencyUnits = canonicalUnits.filter(
      (u) =>
        !u.isCancelled &&
        !u.isWaivedOff &&
        !stagedWaiveOffByUnit[u.unitId] &&
        !hasUnitGeneratedRequestId(u) &&
        Boolean(stagedVendorByUnit[u.unitId]) &&
        isUnitServiceBranchActionAllowed(u)
    );

    const eligibleWaiveOffUnits = canonicalUnits.filter(
      (u) =>
        !u.isCancelled &&
        !u.isWaivedOff &&
        Boolean(stagedWaiveOffByUnit[u.unitId]) &&
        !hasUnitGeneratedRequestId(u) &&
        isUnitServiceBranchActionAllowed(u)
    );

    if (eligibleAgencyUnits.length === 0 && eligibleWaiveOffUnits.length === 0) {
      setValidationAlertPopup({
        title: 'No Eligible Requests to Submit',
        message:
          'Only rows with a newly assigned agency (and no generated Request ID yet) or rows marked Waive Off are eligible for submission.',
        type: 'info',
      });
      return;
    }

    const ts = nowStamp();
    const newAuditEntries: NonNullable<FiApplication['auditLogs']> = [];
    const assignmentByUnitId = new Map<string, FiAssignment>();
    const waivedOffUnitIds = new Set<string>();
    const existingReqIds = new Set(
      canonicalUnits.flatMap((bu) => (bu.assignments || []).map((a) => a.requestId))
    );

    for (const unit of eligibleAgencyUnits) {
      const vendorId = stagedVendorByUnit[unit.unitId];
      const validation = validateAgencyForUnit(unit, vendorId);
      if (!validation.valid) {
        setValidationAlertPopup({
          title: validation.title,
          message: validation.message,
          type: validation.type,
        });
        return;
      }

      const {
        agency,
        serviceTierCode,
        matchedTier,
        initiationCode,
        tariffCheck,
        feeCalc,
        verificationCount,
      } = validation;

      const unitIdx = Math.max(
        0,
        canonicalUnits.findIndex((u) => u.unitId === unit.unitId)
      );
      let seq = (unit.assignments?.length || 0) + 1;
      let reqId = generateFiRequestId(application.id, unitIdx, seq);
      while (existingReqIds.has(reqId)) {
        seq += 1;
        reqId = generateFiRequestId(application.id, unitIdx, seq);
      }
      existingReqIds.add(reqId);

      const { borrower, address } = resolvePrimaryForUnit(unit);
      const linkedBorrowers =
        unit.linkedBorrowers && unit.linkedBorrowers.length > 0
          ? unit.linkedBorrowers
          : [
              {
                borrowerId: borrower.borrowerId,
                borrowerName: borrower.name,
                borrowerRole: borrower.role,
                phone: borrower.phone,
                addressId: address.addressId,
                addressType: address.addressType,
              },
            ];

      const unitBranchCode = getUnitServiceBranchCode(unit);
      const childObj =
        agency?.childAccounts?.find((ch) => ch.mappedBranchCode === unitBranchCode) ||
        agency?.childAccounts?.[0];
      const slaHours = matchedTier?.standardSlaHours || agency?.slaHours || 24;
      const mappedReqType: 'INITIAL' | 'SUBSEQUENT' | 'REWORK' =
        (unit.assignments?.length || 0) > 0 ||
        Boolean(unit.clonedFromUnitId) ||
        initiationCode.toUpperCase().includes('REVISIT')
          ? 'SUBSEQUENT'
          : 'INITIAL';

      const newAssignment: FiAssignment = {
        assignmentId: `FI-ASG-${Date.now().toString().slice(-6)}-${unitIdx + 1}`,
        requestId: reqId,
        verificationUnitId: unit.unitId,
        borrowerId: borrower.borrowerId,
        addressId: address.addressId,
        linkedBorrowers,
        verificationCount,
        baseVisitFee: feeCalc.baseVisitFee,
        perAdditionalVerificationFee: feeCalc.perAdditionalVerificationFee,
        extraVerificationFeeTotal: feeCalc.extraVerificationFeeTotal,
        parentVendorId: agency?.parentVendorId || vendorId,
        agencyName: agency?.agencyName || 'FI Agency',
        vendorChildId: childObj?.childId,
        investigatorName: childObj?.valuerName || agency?.contactPerson || 'Lead Field Investigator',
        investigatorContact: childObj?.phone || agency?.primaryPhone || '',
        investigatorEmail: childObj?.email || agency?.primaryEmail || '',
        requestType: mappedReqType,
        initiationCode,
        serviceTierCode: tariffCheck.serviceTierCode || serviceTierCode,
        serviceTierName: tariffCheck.serviceTierName || validation.serviceTierName,
        assignedAt: ts,
        assignedBy: currentUser?.name || 'Bank Officer',
        slaTargetHours: slaHours,
        status: 'Assigned',
        vendorFee: feeCalc.totalFee,
        serviceGeoLimitKm: agency?.serviceGeoLimitKm || 25,
        cycleNumber: 1,
        currentReportVersion: 'V1',
        journeyMilestones: [
          {
            stage: 'INITIATED' as const,
            title: 'FI Verification Unit Mandate Initiated',
            description: `Mandate ${reqId} covers ${verificationCount} borrower verification(s) (${initiationCode})`,
            timestamp: ts,
            actor: currentUser?.name || 'Bank Officer',
            actorRole: currentUser?.role || 'BRANCH_OPS',
            status: 'COMPLETED' as const,
          },
          {
            stage: 'INITIATED' as const,
            title: `Assigned to ${agency?.agencyName || 'FI Agency'}`,
            description: `Submitted ${reqId} · Fee ₹${feeCalc.totalFee.toLocaleString('en-IN')} (${verificationCount} verif.)`,
            timestamp: ts,
            actor: currentUser?.name || 'Bank Officer',
            actorRole: currentUser?.role || 'BRANCH_OPS',
            status: 'COMPLETED' as const,
          },
        ],
      };

      assignmentByUnitId.set(unit.unitId, newAssignment);
      newAuditEntries.push({
        id: `FIAUD-${Date.now()}-A${unitIdx + 1}`,
        timestamp: ts,
        actor: currentUser?.name || 'Bank Officer',
        actorRole: currentUser?.role || 'BRANCH_OPS',
        action: 'FI Agency Assigned & Submitted',
        details: `Submitted ${unit.unitId} to ${agency?.agencyName || vendorId} (${reqId}) covering ${linkedBorrowers.map((l) => l.borrowerName).join(' + ')} (Agreed Tariff: ₹${feeCalc.totalFee.toLocaleString('en-IN')}).`,
      });
    }

    eligibleWaiveOffUnits.forEach((unit, idx) => {
      waivedOffUnitIds.add(unit.unitId);
      const borrowerSummary = unit.linkedBorrowers.map((lb) => lb.borrowerName).join(' + ');
      newAuditEntries.push({
        id: `FIAUD-${Date.now()}-W${idx + 1}`,
        timestamp: ts,
        actor: currentUser?.name || 'Bank Officer',
        actorRole: currentUser?.role || 'BRANCH_OPS',
        action: 'FI Request Waived Off',
        details: `Waived off physical verification unit ${unit.unitId} (${FI_ADDRESS_TYPE_LABELS[unit.addressType]}) for ${borrowerSummary} (${getUnitServiceBranchCode(unit)}). No agency assigned.`,
      });
    });

    const updatedUnits = canonicalUnits.map((u) => {
      if (waivedOffUnitIds.has(u.unitId)) {
        return {
          ...u,
          isWaivedOff: true,
          waivedOffAt: ts,
          waivedOffBy: currentUser?.name || 'Bank Officer',
          isReportAccepted: false,
        };
      }
      const newAsg = assignmentByUnitId.get(u.unitId);
      if (!newAsg) return u;
      return {
        ...u,
        serviceBranchCode: getUnitServiceBranchCode(u),
        serviceBranchName: getUnitServiceBranchName(u),
        serviceTierCode: newAsg.serviceTierCode,
        serviceTierName: newAsg.serviceTierName,
        isReportAccepted: false,
        assignments: [...(u.assignments || []), newAsg],
      };
    });

    const updatedBorrowers = syncBorrowersWithUnits(application.borrowers, updatedUnits);

    const nextApp: FiApplication = {
      ...application,
      borrowers: updatedBorrowers,
      verificationUnits: updatedUnits,
      lastUpdatedAt: ts,
      auditLogs: [...newAuditEntries, ...(application.auditLogs || [])],
    };
    nextApp.currentStage = deriveFiApplicationStage(nextApp);
    onUpdateApplication(nextApp);

    setStagedVendorByUnit((prev) => {
      const next = { ...prev };
      assignmentByUnitId.forEach((_, uId) => {
        delete next[uId];
      });
      waivedOffUnitIds.forEach((uId) => {
        delete next[uId];
      });
      return next;
    });
    setStagedWaiveOffByUnit((prev) => {
      const next = { ...prev };
      waivedOffUnitIds.forEach((uId) => {
        delete next[uId];
      });
      return next;
    });
  };

  const handleCancelMandate = (unitId: string, assignmentId: string) => {
    const targetUnit = canonicalUnits.find((u) => u.unitId === unitId);
    if (targetUnit) {
      if (!ensureUnitServiceBranchAllowed(targetUnit)) return;
    } else if (!ensureServiceBranchAllowed()) {
      return;
    }
    const ts = nowStamp();
    const updatedUnits = canonicalUnits.map((u) =>
      u.unitId !== unitId
        ? u
        : {
            ...u,
            assignments: u.assignments.map((asg) =>
              asg.assignmentId !== assignmentId
                ? asg
                : {
                    ...asg,
                    status: 'Cancelled' as const,
                    isCancelled: true,
                    cancelledAt: ts,
                    cancelledBy: currentUser?.name || 'Bank Officer',
                    cancellationReason: 'Cancelled by Bank Operations',
                  }
            ),
          }
    );

    const updatedBorrowers = syncBorrowersWithUnits(application.borrowers, updatedUnits);

    const nextApp: FiApplication = {
      ...application,
      borrowers: updatedBorrowers,
      verificationUnits: updatedUnits,
      lastUpdatedAt: ts,
      auditLogs: [
        {
          id: `FIAUD-${Date.now()}`,
          timestamp: ts,
          actor: currentUser?.name || 'Bank Officer',
          actorRole: currentUser?.role || 'BRANCH_OPS',
          action: 'FI Mandate Cancelled',
          details: `Cancelled active FI assignment ${assignmentId} on verification unit ${unitId}.`,
        },
        ...(application.auditLogs || []),
      ],
    };
    nextApp.currentStage = deriveFiApplicationStage(nextApp);
    onUpdateApplication(nextApp);
  };

  const handleAcceptAndClose = (
    _borrowerId: string,
    addressId: string,
    assignmentId: string,
    remarks: string
  ) => {
    const unitMatchesByAsg = canonicalUnits.some((u) =>
      u.assignments.some((asg) => asg.assignmentId === assignmentId)
    );
    const targetUnit = unitMatchesByAsg
      ? canonicalUnits.find((u) => u.assignments.some((asg) => asg.assignmentId === assignmentId))
      : canonicalUnits.find((u) => u.linkedBorrowers.some((lb) => lb.addressId === addressId));
    if (targetUnit) {
      if (!ensureUnitServiceBranchAllowed(targetUnit)) return;
    } else if (!ensureServiceBranchAllowed()) {
      return;
    }
    const ts = nowStamp();
    const updatedUnits = canonicalUnits.map((u) => {
      const hasAsg = u.assignments.some((asg) => asg.assignmentId === assignmentId);
      if (unitMatchesByAsg ? !hasAsg : !u.linkedBorrowers.some((lb) => lb.addressId === addressId)) {
        return u;
      }
      return {
        ...u,
        isReportAccepted: true,
        assignments: u.assignments.map((asg) => {
          if (asg.assignmentId !== assignmentId) return asg;
          return {
            ...asg,
            status: 'Accepted' as const,
            isAccepted: true,
            acceptedAt: ts,
            acceptedBy: currentUser?.name || 'Bank Reviewer',
            journeyMilestones: [
              ...(asg.journeyMilestones || []),
              {
                stage: 'BANK_APPROVED' as const,
                title: 'FI Report Accepted & Closed',
                description: remarks || 'Accepted and closed by Bank reviewer',
                timestamp: ts,
                actor: currentUser?.name || 'Bank Reviewer',
                actorRole: currentUser?.role || 'CREDIT_RISK_MANAGER',
                status: 'COMPLETED' as const,
              },
            ],
          };
        }),
      };
    });

    const updatedBorrowers = syncBorrowersWithUnits(application.borrowers, updatedUnits);

    const nextApp: FiApplication = {
      ...application,
      borrowers: updatedBorrowers,
      verificationUnits: updatedUnits,
      lastUpdatedAt: ts,
      auditLogs: [
        {
          id: `FIAUD-${Date.now()}`,
          timestamp: ts,
          actor: currentUser?.name || 'Bank Reviewer',
          actorRole: currentUser?.role || 'CREDIT_RISK_MANAGER',
          action: 'FI Report Accepted & Closed',
          details: `Accepted consolidated FI report for ${assignmentId} (${remarks}). Mandate eligible for INV/FI billing.`,
        },
        ...(application.auditLogs || []),
      ],
    };
    nextApp.currentStage = deriveFiApplicationStage(nextApp);
    onUpdateApplication(nextApp);
  };

  const handleReopenReport = (
    borrowerId: string,
    addressId: string,
    assignmentId: string,
    reasonCategory: string,
    remarks: string
  ) => {
    const targetUnit = canonicalUnits.find((u) =>
      u.assignments.some((asg) => asg.assignmentId === assignmentId)
    );
    if (targetUnit) {
      if (!ensureUnitServiceBranchAllowed(targetUnit)) return;
    } else if (!ensureServiceBranchAllowed()) {
      return;
    }
    const ts = nowStamp();
    const updatedUnits = canonicalUnits.map((u) => {
      const hasAsg = u.assignments.some((asg) => asg.assignmentId === assignmentId);
      if (!hasAsg) return u;
      return {
        ...u,
        isReportAccepted: false,
        assignments: u.assignments.map((asg) => {
          if (asg.assignmentId !== assignmentId) return asg;
          const nextCycle = (asg.cycleNumber || 1) + 1;
          const prevVer = asg.currentReportVersion || 'V1';
          const reopenRec = {
            id: `FIREOP-${Date.now()}`,
            reopenId: `REOPEN-${asg.requestId}-C${nextCycle}`,
            requestId: asg.requestId,
            applicationId: application.id,
            borrowerId,
            addressId,
            verificationUnitId: u.unitId,
            cycleNumber: nextCycle,
            reasonCategory,
            remarks,
            reopenedByName: currentUser?.name || 'Bank Reviewer',
            reopenedByRole: currentUser?.role || 'CREDIT_RISK_MANAGER',
            reopenedAt: ts,
            previousOutcome: asg.assessment?.outcome,
            previousVersionLabel: prevVer,
            targetAgencyId: asg.parentVendorId,
            targetAgencyName: asg.agencyName,
          };
          return {
            ...asg,
            status: 'Reopened' as const,
            isAccepted: false,
            cycleNumber: nextCycle,
            reopenHistory: [...(asg.reopenHistory || []), reopenRec],
            journeyMilestones: [
              ...(asg.journeyMilestones || []),
              {
                stage: 'QUERY_REVERTED' as const,
                title: `Reopened (${reasonCategory})`,
                description: remarks || reasonCategory,
                timestamp: ts,
                actor: currentUser?.name || 'Bank Reviewer',
                actorRole: currentUser?.role || 'CREDIT_RISK_MANAGER',
                status: 'REVERTED' as const,
              },
            ],
          };
        }),
      };
    });

    const updatedBorrowers = syncBorrowersWithUnits(application.borrowers, updatedUnits);

    const nextApp: FiApplication = {
      ...application,
      borrowers: updatedBorrowers,
      verificationUnits: updatedUnits,
      lastUpdatedAt: ts,
      auditLogs: [
        {
          id: `FIAUD-${Date.now()}`,
          timestamp: ts,
          actor: currentUser?.name || 'Bank Reviewer',
          actorRole: currentUser?.role || 'CREDIT_RISK_MANAGER',
          action: 'FI Report Reopened',
          details: `Reopened ${assignmentId} (${reasonCategory}): ${remarks}`,
        },
        ...(application.auditLogs || []),
      ],
    };
    nextApp.currentStage = deriveFiApplicationStage(nextApp);
    onUpdateApplication(nextApp);
  };

  const handleSyncLosDeltaAddress = () => {
    if (!ensureServiceBranchAllowed()) return;
    const ts = nowStamp();
    const firstBorrower = application.borrowers?.[0];
    if (!firstBorrower) return;
    const newAddrId = `ADDR-LOS-${Date.now().toString().slice(-4)}`;
    const hasOffice = firstBorrower.addresses.some((a) => a.addressType === 'OFFICE' || a.addressType === 'BUSINESS');
    const addrType: FiAddressType = hasOffice ? 'PERMANENT' : 'OFFICE';
    const tierInfo = getFiDefaultTierForAddressType(addrType, serviceTiers);
    const nextUnitId = `UNIT-${String(canonicalUnits.length + 1).padStart(3, '0')}`;
    const addressLine = hasOffice
      ? firstBorrower.addresses[0]?.addressLine || '14, Residency Road, Central Block'
      : `Tech Chambers Annex, 4th Floor, ${application.branchCity || 'Bengaluru'}`;
    const landmark = hasOffice ? firstBorrower.addresses[0]?.landmark || 'Main Avenue' : 'Near Metro Interchange';
    const city = application.branchCity || 'Bengaluru';
    const state = firstBorrower.addresses[0]?.state || 'Karnataka';
    const pinCode = firstBorrower.addresses[0]?.pinCode || '560001';

    const deltaAddr: FiBorrowerAddress = {
      addressId: newAddrId,
      verificationUnitId: nextUnitId,
      intakeSource: 'LOS_API',
      losSyncedAt: ts,
      linkingStatus: 'CONFIRMED',
      addressType: addrType,
      serviceTierCode: tierInfo.tierCode,
      serviceTierName: tierInfo.tierName,
      addressLine,
      landmark,
      city,
      state,
      pinCode,
      serviceBranchCode: activeServiceBranchCode,
      serviceBranchName: activeServiceBranchName,
      contactPersonAtSite: firstBorrower.name,
      contactPhoneAtSite: firstBorrower.phone,
      assignments: [],
    };

    const newUnit: FiVerificationUnit = {
      unitId: nextUnitId,
      addressType: addrType,
      serviceTierCode: tierInfo.tierCode,
      serviceTierName: tierInfo.tierName,
      addressLine,
      landmark,
      city,
      state,
      pinCode,
      serviceBranchCode: activeServiceBranchCode,
      serviceBranchName: activeServiceBranchName,
      linkedBorrowers: [
        {
          borrowerId: firstBorrower.borrowerId,
          borrowerName: firstBorrower.name,
          borrowerRole: firstBorrower.role,
          phone: firstBorrower.phone,
          addressId: newAddrId,
          addressType: addrType,
        },
      ],
      verificationCount: 1,
      assignments: [],
    };

    const nextUnits = [...canonicalUnits, newUnit];
    const nextApp: FiApplication = {
      ...application,
      borrowers: application.borrowers.map((b, idx) =>
        idx === 0 ? { ...b, addresses: [...b.addresses, deltaAddr] } : b
      ),
      verificationUnits: nextUnits,
      lastUpdatedAt: ts,
      auditLogs: [
        {
          id: `FIAUD-${Date.now()}`,
          timestamp: ts,
          actor: currentUser?.name || 'LOS-API-Gateway',
          actorRole: currentUser?.role || 'BRANCH_OPS',
          action: 'LOS Delta Address Synced',
          details: `Pulled ${FI_ADDRESS_TYPE_LABELS[addrType]} address for ${firstBorrower.name} from LOS API as ${nextUnitId}, ready for FI agency assignment.`,
        },
        ...(application.auditLogs || []),
      ],
    };
    nextApp.currentStage = deriveFiApplicationStage(nextApp);
    onUpdateApplication(nextApp);
  };

  const handleAddSubsequentAddress = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ensureServiceBranchAllowed()) return;
    if (!addAddressBorrowerId || !newAddrLine.trim()) return;
    const targetBorrower = application.borrowers.find((b) => b.borrowerId === addAddressBorrowerId);
    if (!targetBorrower) return;
    const ts = nowStamp();
    const newAddressId = `ADDR-${Date.now().toString().slice(-5)}`;
    const nextUnitId = `UNIT-${String(canonicalUnits.length + 1).padStart(3, '0')}`;
    const br = activeBranches.find((b) => b.branchCode === newAddrBranchCode) || {
      branchCode: application.branchCode,
      branchName: application.branchName,
      city: application.branchCity,
      state: 'Karnataka',
    };
    const tierInfo = getFiDefaultTierForAddressType(newAddrType, serviceTiers);

    const newAddr: FiBorrowerAddress = {
      addressId: newAddressId,
      verificationUnitId: nextUnitId,
      intakeSource: 'MANUAL',
      linkingStatus: 'CONFIRMED',
      addressType: newAddrType,
      serviceTierCode: tierInfo.tierCode,
      serviceTierName: tierInfo.tierName,
      addressLine: newAddrLine.trim(),
      landmark: newAddrLandmark.trim(),
      city: newAddrCity.trim() || br.city,
      state: br.state || 'Karnataka',
      pinCode: newAddrPin.trim(),
      serviceBranchCode: br.branchCode,
      serviceBranchName: br.branchName,
      contactPersonAtSite: targetBorrower.name,
      contactPhoneAtSite: targetBorrower.phone,
      assignments: [],
    };

    const newUnit: FiVerificationUnit = {
      unitId: nextUnitId,
      addressType: newAddrType,
      serviceTierCode: tierInfo.tierCode,
      serviceTierName: tierInfo.tierName,
      addressLine: newAddr.addressLine,
      landmark: newAddr.landmark,
      city: newAddr.city,
      state: newAddr.state,
      pinCode: newAddr.pinCode,
      serviceBranchCode: newAddr.serviceBranchCode,
      serviceBranchName: newAddr.serviceBranchName,
      linkedBorrowers: [
        {
          borrowerId: targetBorrower.borrowerId,
          borrowerName: targetBorrower.name,
          borrowerRole: targetBorrower.role,
          phone: targetBorrower.phone,
          addressId: newAddressId,
          addressType: newAddrType,
        },
      ],
      verificationCount: 1,
      assignments: [],
    };

    const nextUnits = [...canonicalUnits, newUnit];
    const nextApp: FiApplication = {
      ...application,
      borrowers: application.borrowers.map((b) =>
        b.borrowerId === addAddressBorrowerId
          ? { ...b, addresses: [...b.addresses, newAddr] }
          : b
      ),
      verificationUnits: nextUnits,
      lastUpdatedAt: ts,
      auditLogs: [
        {
          id: `FIAUD-${Date.now()}`,
          timestamp: ts,
          actor: currentUser?.name || 'Bank Officer',
          actorRole: currentUser?.role || 'BRANCH_OPS',
          action: 'Subsequent Address Added',
          details: `Added ${FI_ADDRESS_TYPE_LABELS[newAddrType]} (${newAddr.addressLine}) for ${targetBorrower.name} as ${nextUnitId}, ready for FI agency assignment.`,
        },
        ...(application.auditLogs || []),
      ],
    };
    nextApp.currentStage = deriveFiApplicationStage(nextApp);
    onUpdateApplication(nextApp);
    setAddAddressBorrowerId(null);
    setNewAddrLine('');
    setNewAddrLandmark('');
    setNewAddrPin('');
  };

  const handleAddSubsequentBorrower = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ensureServiceBranchAllowed()) return;
    if (!newBorName.trim() || !newBorPhone.trim()) return;
    const ts = nowStamp();
    const newBor: FiBorrower = {
      borrowerId: `BOR-${Date.now().toString().slice(-5)}`,
      name: newBorName.trim(),
      role: newBorRole,
      phone: newBorPhone.trim(),
      addresses: [],
    };
    const nextApp: FiApplication = {
      ...application,
      borrowers: [...application.borrowers, newBor],
      verificationUnits: canonicalUnits,
      lastUpdatedAt: ts,
      auditLogs: [
        {
          id: `FIAUD-${Date.now()}`,
          timestamp: ts,
          actor: currentUser?.name || 'Bank Officer',
          actorRole: currentUser?.role || 'BRANCH_OPS',
          action: 'Borrower Added to FI Case',
          details: `Added ${newBor.name} (${FI_BORROWER_ROLE_LABELS[newBor.role]}) to ${application.id}.`,
        },
        ...(application.auditLogs || []),
      ],
    };
    onUpdateApplication(nextApp);
    setIsAddBorrowerOpen(false);
    setNewBorName('');
    setNewBorPhone('');
  };

  const openUnitBranchReallocateModal = (unit: FiVerificationUnit) => {
    if (unit.isWaivedOff || stagedWaiveOffByUnit[unit.unitId]) return;
    if (!ensureUnitServiceBranchAllowed(unit)) return;
    const currentBranch = getUnitServiceBranchCode(unit);
    const firstAlternative = activeBranches.find(
      (b) => b.branchCode.toLowerCase() !== currentBranch.toLowerCase()
    );
    setTargetUnitServiceBranchCode(firstAlternative?.branchCode || currentBranch);
    setUnitBranchReallocateReason('Physical address falls under target branch jurisdiction');
    setUnitBranchReallocateTarget(unit);
  };

  const handleConfirmUnitBranchReallocation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!unitBranchReallocateTarget || !targetUnitServiceBranchCode) return;
    if (unitBranchReallocateTarget.isWaivedOff || stagedWaiveOffByUnit[unitBranchReallocateTarget.unitId]) return;
    if (!ensureUnitServiceBranchAllowed(unitBranchReallocateTarget)) return;
    const targetBranch =
      activeBranches.find((b) => b.branchCode === targetUnitServiceBranchCode) ||
      branches.find((b) => b.branchCode === targetUnitServiceBranchCode);
    if (!targetBranch) return;

    const unit = unitBranchReallocateTarget;
    const prevBranchCode = getUnitServiceBranchCode(unit);
    if (prevBranchCode.toLowerCase() === targetBranch.branchCode.toLowerCase()) {
      setUnitBranchReallocateTarget(null);
      return;
    }

    const ts = nowStamp();
    const updatedUnits = canonicalUnits.map((u) =>
      u.unitId !== unit.unitId
        ? u
        : {
            ...u,
            serviceBranchCode: targetBranch.branchCode,
            serviceBranchName: targetBranch.branchName,
          }
    );

    const linkedAddressIds = new Set(unit.linkedBorrowers.map((lb) => lb.addressId));
    const updatedBorrowers = (application.borrowers || []).map((b) => ({
      ...b,
      addresses: (b.addresses || []).map((addr) =>
        addr.verificationUnitId === unit.unitId ||
        (!addr.verificationUnitId && linkedAddressIds.has(addr.addressId))
          ? {
              ...addr,
              serviceBranchCode: targetBranch.branchCode,
              serviceBranchName: targetBranch.branchName,
            }
          : addr
      ),
    }));

    const uniqueBranches = Array.from(
      new Set(updatedUnits.map((u) => u.serviceBranchCode || activeServiceBranchCode))
    );
    const originCode = application.branchCode || 'BLR-HSR';
    const allUnitsShareSingleBranch = uniqueBranches.length === 1;
    const nextAppServiceBranchCode = allUnitsShareSingleBranch
      ? uniqueBranches[0]
      : activeServiceBranchCode;
    const nextAppServiceBranchObj = branches.find(
      (b) => b.branchCode.toLowerCase() === nextAppServiceBranchCode.toLowerCase()
    );
    const nextAppServiceBranchName = allUnitsShareSingleBranch
      ? nextAppServiceBranchObj?.branchName || targetBranch.branchName
      : activeServiceBranchName;
    const isCross = updatedUnits.some(
      (u) => (u.serviceBranchCode || originCode).toLowerCase() !== originCode.toLowerCase()
    );

    const nextApp: FiApplication = {
      ...application,
      serviceBranchCode: nextAppServiceBranchCode,
      serviceBranchName: nextAppServiceBranchName,
      isCrossBranchService: isCross,
      serviceBranchRoutingReason: unitBranchReallocateReason.trim() || 'Unit Service Branch Reallocation',
      serviceBranchAssignedAt: ts,
      serviceBranchAssignedBy: currentUser?.name || 'Bank Officer',
      verificationUnits: updatedUnits,
      borrowers: updatedBorrowers,
      lastUpdatedAt: ts,
      auditLogs: [
        {
          id: `FIAUD-${Date.now()}`,
          timestamp: ts,
          actor: currentUser?.name || 'Bank Officer',
          actorRole: currentUser?.role || 'BRANCH_OPS',
          action: 'Unit Reallocated to Service Branch',
          details: `Reallocated ${unit.unitId} (${FI_ADDRESS_TYPE_LABELS[unit.addressType]}) from ${prevBranchCode} to ${targetBranch.branchName} (${targetBranch.branchCode}). Reason: ${
            unitBranchReallocateReason.trim() || 'Cross-location servicing'
          }.`,
        },
        ...(application.auditLogs || []),
      ],
    };
    nextApp.currentStage = deriveFiApplicationStage(nextApp);
    onUpdateApplication(nextApp);
    // Clear any staged agency from the previous servicing branch
    setStagedVendorByUnit((prev) => {
      if (!prev[unit.unitId]) return prev;
      const next = { ...prev };
      delete next[unit.unitId];
      return next;
    });
    setUnitBranchReallocateTarget(null);
  };

  const handleCreateNewRequestRow = (sourceUnit: FiVerificationUnit) => {
    if (!ensureUnitServiceBranchAllowed(sourceUnit)) return;

    const existingUnitIds = new Set(canonicalUnits.map((u) => u.unitId));
    let seqNum = canonicalUnits.length + 1;
    let nextUnitId = `UNIT-${String(seqNum).padStart(3, '0')}`;
    while (existingUnitIds.has(nextUnitId)) {
      seqNum += 1;
      nextUnitId = `UNIT-${String(seqNum).padStart(3, '0')}`;
    }

    const ts = nowStamp();
    const unitBranchCode = getUnitServiceBranchCode(sourceUnit);
    const unitBranchName = getUnitServiceBranchName(sourceUnit);
    const tierInfo = getFiDefaultTierForAddressType(sourceUnit.addressType, serviceTiers);
    const newUnit: FiVerificationUnit = {
      unitId: nextUnitId,
      addressType: sourceUnit.addressType,
      serviceTierCode: tierInfo.tierCode,
      serviceTierName: tierInfo.tierName,
      addressLine: sourceUnit.addressLine,
      landmark: sourceUnit.landmark,
      city: sourceUnit.city,
      state: sourceUnit.state,
      pinCode: sourceUnit.pinCode,
      serviceBranchCode: unitBranchCode,
      serviceBranchName: unitBranchName,
      linkedBorrowers: sourceUnit.linkedBorrowers.map((lb) => ({ ...lb })),
      verificationCount: Math.max(
        1,
        sourceUnit.verificationCount || sourceUnit.linkedBorrowers.length || 1
      ),
      isReportAccepted: false,
      clonedFromUnitId: sourceUnit.unitId,
      assignments: [],
    };

    const updatedUnits = [...canonicalUnits, newUnit];
    const borrowerSummary = sourceUnit.linkedBorrowers.map((lb) => lb.borrowerName).join(', ');

    const nextApp: FiApplication = {
      ...application,
      verificationUnits: updatedUnits,
      lastUpdatedAt: ts,
      auditLogs: [
        {
          id: `FIAUD-${Date.now()}`,
          timestamp: ts,
          actor: currentUser?.name || 'Bank Officer',
          actorRole: currentUser?.role || 'BRANCH_OPS',
          action: 'New FI Request Row Created',
          details: `Created new unassigned request row (${nextUnitId}) from ${sourceUnit.unitId} for ${borrowerSummary} · ${FI_ADDRESS_TYPE_LABELS[sourceUnit.addressType]} (${unitBranchCode}).`,
        },
        ...(application.auditLogs || []),
      ],
    };
    nextApp.currentStage = deriveFiApplicationStage(nextApp);
    onUpdateApplication(nextApp);
  };

  const isDeletableNewRequestRow = (unit: FiVerificationUnit): boolean => {
    if (unit.isWaivedOff) return false;
    if ((unit.assignments || []).length > 0) return false;
    if (unit.clonedFromUnitId) return true;
    const linkedAddrIds = new Set(unit.linkedBorrowers.map((lb) => lb.addressId));
    const isExplicitlyOwnedByBorrowerAddr = (application.borrowers || []).some((b) =>
      (b.addresses || []).some((a) => a.verificationUnitId === unit.unitId)
    );
    const hasAnotherUnitWithSameAddress = canonicalUnits.some(
      (other) =>
        other.unitId !== unit.unitId &&
        other.linkedBorrowers.some((olb) => linkedAddrIds.has(olb.addressId))
    );
    return !isExplicitlyOwnedByBorrowerAddr && hasAnotherUnitWithSameAddress;
  };

  const handleDeleteNewRequestRow = (unit: FiVerificationUnit) => {
    if (!ensureUnitServiceBranchAllowed(unit)) return;
    if (!isDeletableNewRequestRow(unit)) {
      setValidationAlertPopup({
        title: 'Row Deletion Restricted',
        message:
          'Only newly created request rows without an assigned FI agency can be deleted.',
        type: 'warning',
      });
      return;
    }

    const ts = nowStamp();
    const updatedUnits = canonicalUnits.filter((u) => u.unitId !== unit.unitId);
    const borrowerSummary = unit.linkedBorrowers.map((lb) => lb.borrowerName).join(', ');
    const unitBranchCode = getUnitServiceBranchCode(unit);

    const nextApp: FiApplication = {
      ...application,
      verificationUnits: updatedUnits,
      lastUpdatedAt: ts,
      auditLogs: [
        {
          id: `FIAUD-${Date.now()}`,
          timestamp: ts,
          actor: currentUser?.name || 'Bank Officer',
          actorRole: currentUser?.role || 'BRANCH_OPS',
          action: 'New FI Request Row Deleted',
          details: `Deleted unassigned new request row (${unit.unitId}) for ${borrowerSummary} · ${FI_ADDRESS_TYPE_LABELS[unit.addressType]} (${unitBranchCode}) before agency assignment.`,
        },
        ...(application.auditLogs || []),
      ],
    };
    nextApp.currentStage = deriveFiApplicationStage(nextApp);
    onUpdateApplication(nextApp);
    setStagedVendorByUnit((prev) => {
      if (!prev[unit.unitId]) return prev;
      const next = { ...prev };
      delete next[unit.unitId];
      return next;
    });
    setStagedWaiveOffByUnit((prev) => {
      if (!prev[unit.unitId]) return prev;
      const next = { ...prev };
      delete next[unit.unitId];
      return next;
    });
  };

  if (isBankUser && !isAccessible) {
    return (
      <div className="p-8 max-w-xl mx-auto text-center bg-white rounded-2xl border border-slate-200 shadow-sm mt-8 space-y-4">
        <div className="w-14 h-14 bg-rose-50 text-rose-600 rounded-full flex items-center justify-center mx-auto border border-rose-200">
          <Lock className="w-7 h-7" />
        </div>
        <h2 className="text-xl font-bold text-slate-800">Branch Access Restricted</h2>
        <p className="text-sm text-slate-600 leading-relaxed">
          You do not have authorization to view this FI application. As a bank officer, your profile is restricted to your assigned branches:
          <strong className="text-slate-900 block mt-1 font-mono">
            {getUserAssignedBranchCodes(currentUser).join(', ')}
          </strong>
        </p>
        <div className="p-3 bg-slate-50 rounded-lg text-xs text-slate-600 border border-slate-200 inline-block text-left">
          <div>
            • Origin Branch: <strong>{application.branchName} ({application.branchCode})</strong>
          </div>
          <div>
            • Service Branch: <strong>{activeServiceBranchName} ({activeServiceBranchCode})</strong>
          </div>
        </div>
        <div>
          <button
            type="button"
            onClick={onBack}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg cursor-pointer inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Return to FI Worklist</span>
          </button>
        </div>
      </div>
    );
  }

  const hasAnyActionableUnit = canonicalUnits.some((u) => isUnitServiceBranchActionAllowed(u));
  const distinctUnitBranches = Array.from(
    new Set(canonicalUnits.map((u) => getUnitServiceBranchCode(u)).filter(Boolean))
  );

  return (
    <div className="p-6 max-w-[1440px] mx-auto space-y-5">
      {/* Compact Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          {!readOnly && (
            <button
              type="button"
              onClick={onBack}
              className="mt-0.5 p-2 text-slate-600 hover:text-slate-900 bg-white hover:bg-slate-50 rounded-lg border border-slate-200 cursor-pointer transition-colors"
              title="Back to FI Worklist"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-mono font-semibold text-blue-700 tabular-nums">{application.id}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">LOS {application.loanAppNo}</span>
              <span aria-hidden="true">·</span>
              <span className={`font-semibold ${stageMeta.color}`}>{stageMeta.label}</span>
            </div>
            <h1 className="text-lg font-bold text-slate-900 tracking-tight mt-0.5">
              {application.borrowers?.[0]?.name || 'FI Application'}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              {application.loanProduct} · Origin: {application.branchName} ({application.branchCode}) · Servicing: {activeServiceBranchName} ({activeServiceBranchCode})
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {!readOnly && onOpenValuationCase && (
            <button
              type="button"
              onClick={() => onOpenValuationCase(application.id)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg cursor-pointer whitespace-nowrap transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5 text-slate-500" />
              View Valuation Case
            </button>
          )}
          {canCreateOrAssign && (
            <>
              <button
                type="button"
                disabled={!isServiceBranchActionAllowed}
                onClick={handleSyncLosDeltaAddress}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border rounded-lg whitespace-nowrap transition-colors ${
                  isServiceBranchActionAllowed
                    ? 'text-slate-700 bg-white hover:bg-slate-50 border-slate-200 cursor-pointer'
                    : 'text-slate-400 bg-slate-50 border-slate-200 cursor-not-allowed'
                }`}
                title={
                  isServiceBranchActionAllowed
                    ? 'Pull latest borrower address update from LOS API'
                    : `Action frozen: Restricted to Servicing Branch (${activeServiceBranchCode})`
                }
              >
                {!isServiceBranchActionAllowed ? (
                  <Lock className="w-3.5 h-3.5 text-slate-400" />
                ) : (
                  <RefreshCw className="w-3.5 h-3.5 text-blue-600" />
                )}
                Sync LOS Delta
              </button>
              <button
                type="button"
                disabled={!isServiceBranchActionAllowed}
                onClick={() => {
                  if (!ensureServiceBranchAllowed()) return;
                  setIsAddBorrowerOpen(true);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors ${
                  isServiceBranchActionAllowed
                    ? 'text-white bg-blue-600 hover:bg-blue-700 cursor-pointer'
                    : 'text-slate-400 bg-slate-100 border border-slate-200 cursor-not-allowed'
                }`}
                title={
                  isServiceBranchActionAllowed
                    ? 'Add Co-Applicant or Guarantor'
                    : `Action frozen: Restricted to Servicing Branch (${activeServiceBranchCode})`
                }
              >
                {!isServiceBranchActionAllowed ? (
                  <Lock className="w-3.5 h-3.5" />
                ) : (
                  <UserPlus className="w-3.5 h-3.5" />
                )}
                Add Borrower
              </button>
            </>
          )}
        </div>
      </div>

      {/* Cross-branch view-only / unit-scope notice for bank officers */}
      {!readOnly &&
        isBankUser &&
        (!isServiceBranchActionAllowed ||
          canonicalUnits.some((u) => !isUnitServiceBranchActionAllowed(u))) && (
          <div className="px-4 py-2.5 bg-amber-50 border border-amber-200 rounded-lg flex items-center justify-between gap-3 text-xs text-amber-900">
            <div className="flex items-center gap-2">
              <Lock className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                {hasAnyActionableUnit ? (
                  <>
                    <strong>Unit-Level Servicing Scope:</strong> Actions are permitted only for units routed to your assigned branch ({getUserAssignedBranchCodes(currentUser).join(', ')}). Units reallocated to another Servicing Branch are visible for tracking and frozen for actions.
                  </>
                ) : (
                  <>
                    <strong>View-Only Access (Actions Frozen):</strong> This request is visible to both Origin ({application.branchCode}) and Servicing Branch ({activeServiceBranchCode}), but all actions are allowed for Servicing Branch{' '}
                    <strong>{activeServiceBranchName} ({activeServiceBranchCode})</strong> only and frozen for other branches.
                  </>
                )}
              </span>
            </div>
          </div>
        )}

      {/* Clean 4-Column Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-lg divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        <div className="px-4 py-3">
          <div className="text-[11px] font-medium text-slate-500">Physical Units</div>
          <div className="text-sm font-bold text-slate-900 tabular-nums mt-0.5">
            {stats.closedUnits} / {stats.totalUnits} Closed
          </div>
          <div className="text-[11px] text-slate-500 tabular-nums mt-0.5">
            {stats.totalVerifications} borrower verification{stats.totalVerifications === 1 ? '' : 's'}
            {stats.waivedOffUnits > 0 ? ` · ${stats.waivedOffUnits} waived off` : ''}
          </div>
        </div>
        <div className="px-4 py-3">
          <div className="text-[11px] font-medium text-slate-500">Servicing Branch</div>
          <div className="text-sm font-bold text-slate-900 mt-0.5 truncate" title={activeServiceBranchName}>
            {distinctUnitBranches.length > 1 ? 'Multi-Branch Servicing' : activeServiceBranchName}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
            {distinctUnitBranches.length > 1
              ? distinctUnitBranches.join(', ')
              : `${activeServiceBranchCode} · ${
                  application.isCrossBranchService ? 'Cross-Branch Servicing' : 'Local Servicing'
                }`}
          </div>
        </div>
        <div className="px-4 py-3">
          <div className="text-[11px] font-medium text-slate-500">Sanctioned / Applied Loan</div>
          <div className="text-sm font-bold text-slate-900 tabular-nums mt-0.5">
            ₹{(application.loanAmount / 100000).toFixed(2)} Lakhs
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5 truncate">
            Origin: {application.branchCode} · {application.branchCity}
          </div>
        </div>
        <div className="px-4 py-3">
          <div className="text-[11px] font-medium text-slate-500">Committed FI Fees</div>
          <div className="text-sm font-bold text-slate-900 tabular-nums mt-0.5">
            ₹{stats.totalFee.toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
            {stats.linkedAtSubmission > 0
              ? `${defaultFiTier.tierName} · ${stats.linkedAtSubmission} linked (₹0)`
              : `${defaultFiTier.tierName} · ${defaultFiInitiation.name}`}
          </div>
        </div>
      </div>

      {/* Clean Underline Tab Navigation */}
      <div className="border-b border-slate-200 flex flex-wrap gap-6">
        {(onlyUnitsTab
          ? [{ id: 'UNITS', label: `Physical Verification Units (${canonicalUnits.length})` }]
          : [
              { id: 'BORROWERS', label: `Borrowers & Address Mapping (${application.borrowers?.length || 0})` },
              { id: 'UNITS', label: `Physical Verification Units (${canonicalUnits.length})` },
              { id: 'AUDIT', label: `Audit Trail (${application.auditLogs?.length || 0})` },
            ]
        ).map((tab) => {
          const active = (onlyUnitsTab ? 'UNITS' : activeTab) === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as any)}
              className={`pb-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'border-blue-600 text-blue-700'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab 1: Borrowers & Address Request Mapping */}
      {!onlyUnitsTab && activeTab === 'BORROWERS' && (
        <div className="space-y-6">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-900">
                Borrowers &amp; Address Request Mapping ({application.borrowers?.length || 0})
              </h2>
              <p className="text-xs text-slate-500">
                Borrower profiles and mapped address locations
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-semibold text-slate-500">
                      <th className="py-2.5 px-3 whitespace-nowrap">Borrower</th>
                      <th className="py-2.5 px-3 whitespace-nowrap">Role</th>
                      <th className="py-2.5 px-3 whitespace-nowrap">Address Type</th>
                      <th className="py-2.5 px-3 whitespace-nowrap">Source</th>
                      <th className="py-2.5 px-3">Address</th>
                      <th className="py-2.5 px-3 whitespace-nowrap">Service Branch</th>
                      {canCreateOrAssign && (
                        <th className="py-2.5 px-3 text-right whitespace-nowrap">Action</th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(application.borrowers || []).map((borrower) => {
                      const addrs = borrower.addresses || [];
                      if (addrs.length === 0) {
                        return (
                          <tr key={borrower.borrowerId} className="hover:bg-slate-50/70">
                            <td className="py-3 px-3 whitespace-nowrap font-semibold text-slate-900">
                              {borrower.name}
                            </td>
                            <td className="py-3 px-3 whitespace-nowrap text-slate-600">
                              {FI_BORROWER_ROLE_LABELS[borrower.role]}
                            </td>
                            <td colSpan={4} className="py-3 px-3 text-slate-400">
                              No addresses added yet — click + Add Address to add.
                            </td>
                            {canCreateOrAssign && (
                              <td className="py-3 px-3 text-right whitespace-nowrap">
                                <button
                                  type="button"
                                  disabled={!isServiceBranchActionAllowed}
                                  onClick={() => {
                                    if (!ensureServiceBranchAllowed()) return;
                                    setNewAddrBranchCode(activeServiceBranchCode);
                                    setAddAddressBorrowerId(borrower.borrowerId);
                                  }}
                                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold border rounded-md ${
                                    isServiceBranchActionAllowed
                                      ? 'text-slate-700 bg-white hover:bg-slate-50 border-slate-200 cursor-pointer'
                                      : 'text-slate-400 bg-slate-50 border-slate-200 cursor-not-allowed'
                                  }`}
                                >
                                  <Plus className="w-3 h-3 text-emerald-600" />
                                  Add Address
                                </button>
                              </td>
                            )}
                          </tr>
                        );
                      }

                      return addrs.map((addr, idx) => {
                        const linkedUnit = canonicalUnits.find(
                          (u) =>
                            u.unitId === addr.verificationUnitId ||
                            u.linkedBorrowers.some((lb) => lb.addressId === addr.addressId)
                        );
                        const addrBranchCode =
                          linkedUnit?.serviceBranchCode ||
                          addr.serviceBranchCode ||
                          activeServiceBranchCode;

                        return (
                          <tr
                            key={`${borrower.borrowerId}-${addr.addressId}`}
                            className="hover:bg-slate-50/70"
                          >
                            <td className="py-3 px-3 whitespace-nowrap">
                              {idx === 0 ? (
                                <span className="font-semibold text-slate-900">{borrower.name}</span>
                              ) : (
                                <span className="text-slate-400">↳ {borrower.name}</span>
                              )}
                            </td>
                            <td className="py-3 px-3 whitespace-nowrap text-slate-600">
                              {idx === 0 ? FI_BORROWER_ROLE_LABELS[borrower.role] : '—'}
                            </td>
                            <td className="py-3 px-3 whitespace-nowrap font-medium text-slate-800">
                              {FI_ADDRESS_TYPE_LABELS[addr.addressType]}
                            </td>
                            <td className="py-3 px-3 whitespace-nowrap text-slate-500">
                              {addr.intakeSource === 'LOS_API' ? 'LOS API' : 'Manual'}
                            </td>
                            <td className="py-3 px-3 min-w-[220px] max-w-[320px] text-slate-700 leading-snug">
                              {addr.addressLine}, {addr.city} {addr.pinCode}
                            </td>
                            <td className="py-3 px-3 whitespace-nowrap font-mono text-[11px] font-semibold text-slate-700">
                              {addrBranchCode}
                            </td>
                            {canCreateOrAssign && (
                              <td className="py-3 px-3 text-right whitespace-nowrap">
                                {idx === 0 && (
                                  <button
                                    type="button"
                                    disabled={!isServiceBranchActionAllowed}
                                    onClick={() => {
                                      if (!ensureServiceBranchAllowed()) return;
                                      setNewAddrBranchCode(activeServiceBranchCode);
                                      setAddAddressBorrowerId(borrower.borrowerId);
                                    }}
                                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold border rounded-md ${
                                      isServiceBranchActionAllowed
                                        ? 'text-slate-700 bg-white hover:bg-slate-50 border-slate-200 cursor-pointer'
                                        : 'text-slate-400 bg-slate-50 border-slate-200 cursor-not-allowed'
                                    }`}
                                  >
                                    <Plus className="w-3 h-3 text-emerald-600" />
                                    Add Address
                                  </button>
                                )}
                              </td>
                            )}
                          </tr>
                        );
                      });
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Physical Verification Units & Agency Assignment */}
      {activeTab === 'UNITS' && (
        <div className="space-y-4">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-slate-900">
                  Physical Verification Units ({canonicalUnits.length})
                </h2>
                <span className="text-xs text-slate-400">·</span>
                <span className="text-xs text-slate-500">
                  Servicing Branch:{' '}
                  <strong className="text-slate-700">
                    {distinctUnitBranches.length > 1
                      ? distinctUnitBranches.join(', ')
                      : `${activeServiceBranchName} (${activeServiceBranchCode})`}
                  </strong>
                </span>
              </div>
              {canCreateOrAssign &&
                canonicalUnits.some((u) => {
                  const a = getFiUnitActiveAssignment(u);
                  return !u.isWaivedOff && (!a || isFiAssignmentCancelled(a));
                }) && (() => {
                  const actionableUnassignedIds = canonicalUnits
                    .filter((u) => {
                      const a = getFiUnitActiveAssignment(u);
                      return (
                        !u.isWaivedOff &&
                        !stagedWaiveOffByUnit[u.unitId] &&
                        (!a || isFiAssignmentCancelled(a)) &&
                        isUnitServiceBranchActionAllowed(u)
                      );
                    })
                    .map((u) => u.unitId);
                  const canBulkAssign = actionableUnassignedIds.length > 0;
                  return (
                    <button
                      type="button"
                      disabled={!canBulkAssign}
                      onClick={() => {
                        if (!canBulkAssign) {
                          const firstUnassigned = canonicalUnits.find((u) => {
                            const a = getFiUnitActiveAssignment(u);
                            return !u.isWaivedOff && !stagedWaiveOffByUnit[u.unitId] && (!a || isFiAssignmentCancelled(a));
                          });
                          if (firstUnassigned) ensureUnitServiceBranchAllowed(firstUnassigned);
                          return;
                        }
                        openAssignAgencyModal(actionableUnassignedIds, 'ASSIGN');
                      }}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap ${
                        canBulkAssign
                          ? 'text-white bg-blue-600 hover:bg-blue-700 cursor-pointer'
                          : 'text-slate-400 bg-slate-100 border border-slate-200 cursor-not-allowed'
                      }`}
                    >
                      {!canBulkAssign ? (
                        <Lock className="w-3.5 h-3.5" />
                      ) : (
                        <UserPlus className="w-3.5 h-3.5" />
                      )}
                      Assign Agencies
                    </button>
                  );
                })()}
            </div>

            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-semibold text-slate-500">
                      <th className="py-2.5 px-3 whitespace-nowrap">Role</th>
                      <th className="py-2.5 px-3 whitespace-nowrap">Borrower</th>
                      <th className="py-2.5 px-3 whitespace-nowrap">Address Type</th>
                      <th className="py-2.5 px-3">Address</th>
                      <th className="py-2.5 px-3 whitespace-nowrap">Service Branch</th>
                      <th className="py-2.5 px-3 whitespace-nowrap">Request ID</th>
                      <th className="py-2.5 px-3 whitespace-nowrap">Agency</th>
                      <th className="py-2.5 px-3 whitespace-nowrap">Initiated On</th>
                      <th className="py-2.5 px-3 whitespace-nowrap">Report Submission Date</th>
                      <th className="py-2.5 px-3 whitespace-nowrap">Status</th>
                      <th className="py-2.5 px-3 whitespace-nowrap">Outcome</th>
                      <th className="py-2.5 px-3 whitespace-nowrap">Remark</th>
                      <th className="py-2.5 px-3 text-center whitespace-nowrap">Waive Off</th>
                      {!readOnly && (
                        <th className="py-2.5 px-3 text-right whitespace-nowrap">Actions</th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {canonicalUnits.length === 0 ? (
                      <tr>
                        <td colSpan={readOnly ? 13 : 14} className="px-4 py-8 text-center text-xs text-slate-500">
                          No physical verification units found. Add a borrower address above to initiate FI.
                        </td>
                      </tr>
                    ) : (
                      canonicalUnits.map((unit) => {
                        const { borrower, address } = resolvePrimaryForUnit(unit);
                        const activeAsg = getFiUnitActiveAssignment(unit);
                        const hasActive = Boolean(activeAsg && !isFiAssignmentCancelled(activeAsg));
                        const isWaivedOff = Boolean(unit.isWaivedOff);
                        const isStagedWaiveOff = !isWaivedOff && Boolean(stagedWaiveOffByUnit[unit.unitId]);
                        const isWaiveChecked = isWaivedOff || isStagedWaiveOff;
                        const stagedVendorId =
                          !hasActive && !isWaiveChecked ? stagedVendorByUnit[unit.unitId] || '' : '';
                        const stagedVendorObj = stagedVendorId
                          ? vendors.find((v) => v.parentVendorId === stagedVendorId)
                          : undefined;
                        const statusMeta = activeAsg ? getFiAssignmentStatusMeta(activeAsg.status) : null;
                        const isClosed = isFiAssignmentClosed(activeAsg);
                        const hasReport = Boolean(activeAsg?.assessment) && !isWaivedOff;
                        const isLinkedZero = Boolean(hasActive && !isWaivedOff && isFiAssignmentLinkedZeroCharge(activeAsg));
                        const unitBranchCode = getUnitServiceBranchCode(unit);
                        const unitBranchName = getUnitServiceBranchName(unit);
                        const unitActionAllowed = isUnitServiceBranchActionAllowed(unit);
                        const canToggleWaiveOff =
                          canCreateOrAssign &&
                          !isWaivedOff &&
                          !hasActive &&
                          unitActionAllowed;
                        const isAssignFrozenByWaive = isWaiveChecked;
                        const canClickAssign = unitActionAllowed && !isAssignFrozenByWaive;
                        const hasHistoricalAssignments = (unit.assignments || []).length > 0;
                        const canOpenMore =
                          Boolean(hasActive && activeAsg) ||
                          canCreateOrAssign ||
                          hasHistoricalAssignments;
                        const isMenuOpen = openActionMenu?.unitId === unit.unitId;
                        const reportSubmissionDate =
                          activeAsg?.reportSubmittedAt ||
                          activeAsg?.assessment?.submittedAt ||
                          activeAsg?.journeyMilestones?.find((jm) => jm.stage === 'REPORT_SUBMITTED')
                            ?.timestamp;
                        const reportRemark = activeAsg?.assessment?.investigatorRemarks?.trim();

                        return (
                          <tr key={unit.unitId} className="hover:bg-slate-50/60 transition-colors">
                            <td className="py-3 px-3 whitespace-nowrap text-slate-600">
                              {Array.from(
                                new Set(
                                  unit.linkedBorrowers.map(
                                    (lb) => FI_BORROWER_ROLE_LABELS[lb.borrowerRole]
                                  )
                                )
                              ).join(', ')}
                            </td>

                            <td className="py-3 px-3 whitespace-nowrap font-medium text-slate-900">
                              {unit.linkedBorrowers.map((lb) => lb.borrowerName).join(', ')}
                            </td>

                            <td className="py-3 px-3 whitespace-nowrap font-medium text-slate-900">
                              {FI_ADDRESS_TYPE_LABELS[unit.addressType]}
                            </td>

                            <td className="py-3 px-3 min-w-[200px] max-w-[270px] text-slate-700 leading-snug">
                              {unit.addressLine}, {unit.city} {unit.pinCode}
                            </td>

                            <td
                              className="py-3 px-3 whitespace-nowrap font-mono text-[11px] font-semibold text-slate-700"
                              title={unitBranchName}
                            >
                              {unitBranchCode}
                            </td>

                            <td className="py-3 px-3 whitespace-nowrap">
                              {hasActive && activeAsg && !isWaivedOff ? (
                                <span className="font-mono font-semibold text-blue-700 tabular-nums">
                                  {activeAsg.requestId}
                                </span>
                              ) : (
                                <span className="text-slate-400">—</span>
                              )}
                            </td>

                            <td className="py-3 px-3 whitespace-nowrap">
                              {isWaivedOff ? (
                                <span className="text-slate-400">—</span>
                              ) : hasActive && activeAsg ? (
                                <span className="font-medium text-slate-900">{activeAsg.agencyName}</span>
                              ) : stagedVendorId ? (
                                <div className="inline-flex items-center gap-1.5">
                                  <span className="font-medium text-blue-700">
                                    {stagedVendorObj?.agencyName || stagedVendorId}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setStagedVendorByUnit((prev) => {
                                        const next = { ...prev };
                                        delete next[unit.unitId];
                                        return next;
                                      })
                                    }
                                    className="text-slate-400 hover:text-rose-600 cursor-pointer"
                                    title="Clear selected agency before submit"
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                </div>
                              ) : (
                                <span className="text-slate-400">Unassigned</span>
                              )}
                            </td>

                            <td className="py-3 px-3 whitespace-nowrap text-slate-600 tabular-nums">
                              {hasActive && activeAsg && !isWaivedOff ? activeAsg.assignedAt : '—'}
                            </td>

                            <td className="py-3 px-3 whitespace-nowrap text-slate-600 tabular-nums">
                              {hasActive && !isWaivedOff && reportSubmissionDate ? reportSubmissionDate : '—'}
                            </td>

                            <td className="py-3 px-3 whitespace-nowrap">
                              {isWaivedOff ? (
                                <span className="font-semibold text-slate-500">Waived Off</span>
                              ) : isStagedWaiveOff ? (
                                <span className="font-semibold text-slate-600">Pending Waive Off</span>
                              ) : stagedVendorId ? (
                                <span className="font-semibold text-blue-700">Ready to Submit</span>
                              ) : (
                                <span
                                  className={`font-semibold ${
                                    statusMeta ? statusMeta.color : 'text-amber-700'
                                  }`}
                                >
                                  {statusMeta ? statusMeta.label : 'Unassigned'}
                                </span>
                              )}
                            </td>

                            <td className="py-3 px-3 whitespace-nowrap">
                              {isWaivedOff ? (
                                <span className="text-slate-400">—</span>
                              ) : isLinkedZero && activeAsg ? (
                                <span className="font-semibold text-indigo-700 tabular-nums">
                                  Linked → {activeAsg.linkedToRequestId || activeAsg.assessment?.linkedToRequestId}
                                </span>
                              ) : activeAsg?.assessment ? (
                                <span
                                  className={`font-semibold ${
                                    activeAsg.assessment.outcome === 'POSITIVE'
                                      ? 'text-emerald-700'
                                      : activeAsg.assessment.outcome === 'NEGATIVE'
                                      ? 'text-rose-700'
                                      : 'text-amber-700'
                                  }`}
                                >
                                  {activeAsg.assessment.outcome}
                                </span>
                              ) : (
                                <span className="text-slate-400">—</span>
                              )}
                            </td>

                            <td className="py-3 px-3 whitespace-nowrap">
                              {hasActive && !isWaivedOff && activeAsg && reportRemark ? (
                                <button
                                  type="button"
                                  title={reportRemark}
                                  onClick={() =>
                                    setRemarkModalTarget({
                                      requestId: activeAsg.requestId,
                                      borrowerName: unit.linkedBorrowers
                                        .map((lb) => lb.borrowerName)
                                        .join(', '),
                                      addressType: FI_ADDRESS_TYPE_LABELS[unit.addressType],
                                      agencyName: activeAsg.agencyName,
                                      submittedAt: reportSubmissionDate,
                                      remark: reportRemark,
                                    })
                                  }
                                  className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 hover:text-blue-800 hover:underline cursor-pointer whitespace-nowrap"
                                >
                                  <MessageSquare className="w-3.5 h-3.5 shrink-0" />
                                  View Remark
                                </button>
                              ) : (
                                <span className="text-slate-400">—</span>
                              )}
                            </td>

                            {/* Waive Off Column: Only checkbox required against each request */}
                            <td className="py-3 px-3 text-center whitespace-nowrap">
                              <input
                                type="checkbox"
                                checked={isWaiveChecked}
                                disabled={!canToggleWaiveOff}
                                aria-label={`Waive off ${unit.unitId}`}
                                title={
                                  isWaivedOff
                                    ? `Waived Off${unit.waivedOffAt ? ` on ${unit.waivedOffAt}` : ''}`
                                    : hasActive
                                    ? 'Locked: Request ID already generated'
                                    : !unitActionAllowed
                                    ? `Frozen: Service Branch (${unitBranchCode}) only`
                                    : isStagedWaiveOff
                                    ? 'Checked for Waive Off — click Submit below to apply'
                                    : 'Check to waive off this request and freeze agency assignment'
                                }
                                onChange={(e) => {
                                  if (readOnly) return;
                                  handleToggleWaiveOff(unit, e.target.checked);
                                }}
                                className={`w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 align-middle ${
                                  canToggleWaiveOff
                                    ? 'cursor-pointer'
                                    : 'cursor-not-allowed opacity-55'
                                }`}
                              />
                            </td>

                            {!readOnly && (
                            <td className="py-3 px-3 text-right whitespace-nowrap">
                              <div className="inline-flex items-center justify-end gap-1.5">
                                {canCreateOrAssign && !hasActive && (
                                  <button
                                    type="button"
                                    disabled={!canClickAssign}
                                    onClick={() => openAssignAgencyModal([unit.unitId], 'ASSIGN')}
                                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold rounded-md whitespace-nowrap ${
                                      canClickAssign
                                        ? 'text-white bg-blue-600 hover:bg-blue-700 cursor-pointer'
                                        : 'text-slate-400 bg-slate-100 border border-slate-200 cursor-not-allowed'
                                    }`}
                                    title={
                                      isAssignFrozenByWaive
                                        ? 'Frozen: Waive Off is enabled for this request'
                                        : unitActionAllowed
                                        ? stagedVendorId
                                          ? `Change selected FI Agency (${unitBranchCode})`
                                          : `Assign FI Agency (${unitBranchCode})`
                                        : `Frozen: Action allowed only for Servicing Branch (${unitBranchCode})`
                                    }
                                  >
                                    {!canClickAssign ? (
                                      <Lock className="w-3 h-3" />
                                    ) : (
                                      <UserPlus className="w-3 h-3" />
                                    )}
                                    {!unitActionAllowed
                                      ? 'Frozen'
                                      : stagedVendorId && !isAssignFrozenByWaive
                                      ? 'Change Agency'
                                      : 'Assign Agency'}
                                  </button>
                                )}
                                {hasActive && !isWaivedOff && activeAsg && hasReport && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setReviewTarget({
                                        unit,
                                        borrower,
                                        address,
                                        assignment: activeAsg,
                                      })
                                    }
                                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold rounded-md cursor-pointer whitespace-nowrap ${
                                      isClosed || !unitActionAllowed
                                        ? 'text-slate-700 bg-white hover:bg-slate-50 border border-slate-200'
                                        : 'text-white bg-indigo-600 hover:bg-indigo-700'
                                    }`}
                                    title={
                                      !unitActionAllowed && !isClosed
                                        ? `View-only: Approval actions frozen for non-service branch (${unitBranchCode})`
                                        : undefined
                                    }
                                  >
                                    {!unitActionAllowed && !isClosed ? (
                                      <Lock className="w-3 h-3 text-slate-400" />
                                    ) : (
                                      <Eye className="w-3 h-3" />
                                    )}
                                    {isClosed || !unitActionAllowed ? 'View' : 'Review'}
                                  </button>
                                )}
                                {canOpenMore && (
                                  <button
                                    type="button"
                                    id={`btn-fi-more-${unit.unitId}`}
                                    aria-haspopup="true"
                                    aria-expanded={isMenuOpen}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      if (isMenuOpen) {
                                        setOpenActionMenu(null);
                                        return;
                                      }
                                      const rect = e.currentTarget.getBoundingClientRect();
                                      const menuWidth = 256;
                                      const menuEstHeight = 340;
                                      const spaceBelow = window.innerHeight - rect.bottom;
                                      const openUpward =
                                        spaceBelow < menuEstHeight && rect.top > menuEstHeight;
                                      const top = openUpward ? rect.top - 6 : rect.bottom + 6;
                                      let left = rect.right - menuWidth;
                                      if (left < 10) left = 10;
                                      if (left + menuWidth > window.innerWidth - 10) {
                                        left = window.innerWidth - menuWidth - 10;
                                      }
                                      setOpenActionMenu({
                                        unitId: unit.unitId,
                                        unit,
                                        activeAsg,
                                        hasActive,
                                        borrower,
                                        address,
                                        hasReport,
                                        isClosed,
                                        top,
                                        left,
                                        openUpward,
                                      });
                                    }}
                                    className={`p-1.5 rounded-md border transition-colors cursor-pointer inline-flex items-center justify-center ${
                                      isMenuOpen
                                        ? 'bg-slate-900 text-white border-slate-900'
                                        : 'bg-white hover:bg-slate-100 text-slate-600 hover:text-slate-900 border-slate-200'
                                    }`}
                                    title="More options"
                                  >
                                    <MoreVertical className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </td>
                            )}
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* External Submit Action Bar — Outside the Physical Verification Units table container */}
          {canCreateOrAssign && (() => {
            const eligibleAgencyCount = canonicalUnits.filter(
              (u) =>
                !u.isCancelled &&
                !u.isWaivedOff &&
                !stagedWaiveOffByUnit[u.unitId] &&
                !hasUnitGeneratedRequestId(u) &&
                Boolean(stagedVendorByUnit[u.unitId]) &&
                isUnitServiceBranchActionAllowed(u)
            ).length;
            const eligibleWaiveCount = canonicalUnits.filter(
              (u) =>
                !u.isCancelled &&
                !u.isWaivedOff &&
                Boolean(stagedWaiveOffByUnit[u.unitId]) &&
                !hasUnitGeneratedRequestId(u) &&
                isUnitServiceBranchActionAllowed(u)
            ).length;
            const totalEligible = eligibleAgencyCount + eligibleWaiveCount;
            const canSubmitNow = totalEligible > 0;

            const summaryParts: string[] = [];
            if (eligibleAgencyCount > 0) {
              summaryParts.push(
                `${eligibleAgencyCount} new agency assignment${eligibleAgencyCount === 1 ? '' : 's'}`
              );
            }
            if (eligibleWaiveCount > 0) {
              summaryParts.push(
                `${eligibleWaiveCount} waive-off request${eligibleWaiveCount === 1 ? '' : 's'}`
              );
            }

            return (
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <p className="text-xs text-slate-500">
                  {totalEligible > 0 ? (
                    <>
                      <span className="font-semibold text-slate-800">
                        {summaryParts.join(' · ')}
                      </span>{' '}
                      ready to submit. Only eligible rows without a generated Request ID will be submitted.
                    </>
                  ) : (
                    'Select an agency or mark Waive Off on unassigned rows without a Request ID, then click Submit.'
                  )}
                </p>
                <div className="flex items-center gap-2 shrink-0">
                  {totalEligible > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setStagedVendorByUnit({});
                        setStagedWaiveOffByUnit({});
                      }}
                      className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg cursor-pointer transition-colors"
                    >
                      Clear Selections
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={!canSubmitNow}
                    onClick={handleSubmitPendingUnits}
                    className={`inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                      canSubmitNow
                        ? 'bg-blue-600 hover:bg-blue-700 text-white cursor-pointer shadow-xs'
                        : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
                    }`}
                    title={
                      totalEligible === 0
                        ? 'Assign a new agency or check Waive Off on an eligible row first'
                        : 'Submit eligible agency assignments and waive-off requests'
                    }
                  >
                    <Send className="w-3.5 h-3.5" />
                    Submit
                  </button>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* Tab 3: Audit Trail */}
      {activeTab === 'AUDIT' && (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-4 py-3.5 border-b border-slate-200">
            <h3 className="text-sm font-bold text-slate-900">Chronological FI Audit Trail</h3>
          </div>
          <div className="divide-y divide-slate-100">
            {(application.auditLogs || []).map((log) => (
              <div key={log.id} className="px-4 py-3 flex items-start justify-between gap-4 text-xs">
                <div>
                  <div className="font-semibold text-slate-900">{log.action}</div>
                  <div className="text-slate-600 mt-0.5">{log.details}</div>
                </div>
                <div className="text-right shrink-0 text-[11px] text-slate-500 tabular-nums">
                  <div className="font-medium text-slate-700">{log.actor}</div>
                  <div>{log.timestamp}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Review FI Report Modal */}
      {reviewTarget && (
        <FiReportReviewModal
          isOpen={Boolean(reviewTarget)}
          onClose={() => setReviewTarget(null)}
          borrower={reviewTarget.borrower}
          address={reviewTarget.address}
          unit={reviewTarget.unit}
          assignment={reviewTarget.assignment}
          canApprove={canApproveFi && isUnitServiceBranchActionAllowed(reviewTarget.unit)}
          onAcceptAndClose={handleAcceptAndClose}
          onReopenReport={handleReopenReport}
        />
      )}

      {/* Journey Milestones Modal */}
      {journeyTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-xl border border-slate-200 shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">FI Request Journey Trail</h3>
                <p className="text-xs text-blue-700 font-semibold tabular-nums">
                  {journeyTarget.requestId} · {journeyTarget.agencyName}
                </p>
              </div>
              <button
                onClick={() => setJourneyTarget(null)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 max-h-[65vh] overflow-y-auto">
              {(journeyTarget.journeyMilestones || []).map((m, idx) => (
                <div key={idx} className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900">{m.title}</span>
                    <span className="text-[11px] text-slate-500">{m.timestamp}</span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    By {m.actor} ({m.actorRole})
                  </div>
                  {m.description && <div className="text-[11px] text-slate-700 mt-1">{m.description}</div>}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Subsequent Add Address Modal */}
      {addAddressBorrowerId && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleAddSubsequentAddress}
            className="bg-white w-full max-w-md rounded-xl border border-slate-200 shadow-2xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Add Borrower Address</h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Creates a new verification unit ready for FI agency assignment
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAddAddressBorrowerId(null)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Address Type
                </label>
                <select
                  value={newAddrType}
                  onChange={(e) => setNewAddrType(e.target.value as FiAddressType)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                >
                  <option value="RESIDENCE">Current Residence</option>
                  <option value="PERMANENT">Permanent Residence</option>
                  <option value="BUSINESS">Business Premises</option>
                  <option value="OFFICE">Office / Workplace</option>
                  <option value="FACTORY">Factory / Plant</option>
                  <option value="OTHER">Other Address</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Full Street Address *
                </label>
                <input
                  type="text"
                  required
                  value={newAddrLine}
                  onChange={(e) => setNewAddrLine(e.target.value)}
                  placeholder="Unit, Building, Street"
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Landmark
                </label>
                <input
                  type="text"
                  value={newAddrLandmark}
                  onChange={(e) => setNewAddrLandmark(e.target.value)}
                  placeholder="Near Metro / Main Road"
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    City *
                  </label>
                  <input
                    type="text"
                    required
                    value={newAddrCity}
                    onChange={(e) => setNewAddrCity(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    PIN Code
                  </label>
                  <input
                    type="text"
                    value={newAddrPin}
                    onChange={(e) => setNewAddrPin(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Service Branch
                </label>
                <select
                  value={newAddrBranchCode}
                  onChange={(e) => setNewAddrBranchCode(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                >
                  {activeBranches.map((br) => (
                    <option key={br.branchCode} value={br.branchCode}>
                      {br.branchName}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAddAddressBorrowerId(null)}
                className="px-3 py-1.5 text-xs font-semibold text-slate-700 border border-slate-200 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
              >
                Add Address
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add Borrower Modal */}
      {isAddBorrowerOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleAddSubsequentBorrower}
            className="bg-white w-full max-w-md rounded-xl border border-slate-200 shadow-2xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Add Co-Applicant / Guarantor</h3>
              <button
                type="button"
                onClick={() => setIsAddBorrowerOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={newBorName}
                  onChange={(e) => setNewBorName(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Role
                </label>
                <select
                  value={newBorRole}
                  onChange={(e) => setNewBorRole(e.target.value as FiBorrowerRole)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                >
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
                  required
                  value={newBorPhone}
                  onChange={(e) => setNewBorPhone(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsAddBorrowerOpen(false)}
                className="px-3 py-1.5 text-xs font-semibold text-slate-700 border border-slate-200 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
              >
                Add Borrower
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Assign / Reallocate FI Agency Modal */}
      {assignModalState && (() => {
        const baseUnits =
          canonicalUnits.length > 0 ? canonicalUnits : assignModalState.unitSnapshots || [];
        const modalUnits = assignModalState.unitIds
          .map((id) => baseUnits.find((u) => u.unitId === id))
          .filter((u): u is FiVerificationUnit => Boolean(u));
        const selectedCount = modalUnits.filter((u) => Boolean(selectedVendorByUnit[u.unitId])).length;
        const isReallocate = assignModalState.mode === 'REALLOCATE';
        const isNewRequest = assignModalState.mode === 'NEW_REQUEST';

        const modalBranchList = Array.from(
          new Set(modalUnits.map((u) => getUnitServiceBranchCode(u)))
        ).join(', ');

        return (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
            <form
              onSubmit={handleSubmitAssignModal}
              className="bg-white w-full max-w-2xl rounded-xl border border-slate-200 shadow-2xl overflow-hidden"
            >
              <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    {isReallocate
                      ? 'Reallocate FI Request'
                      : isNewRequest
                      ? 'Create New FI Request'
                      : 'Assign FI Agency'}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {isReallocate
                      ? `Cancel the current mandate and allocate a new FI agency mapped to Servicing Branch (${modalBranchList || activeServiceBranchCode}).`
                      : isNewRequest
                      ? `Initiate a new Request ID on the same verification record under Servicing Branch (${modalBranchList || activeServiceBranchCode}).`
                      : `Select an FI agency mapped to Servicing Branch (${modalBranchList || activeServiceBranchCode}). Confirm selection here, then click Submit below the table to generate Request IDs and send to agency.`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setAssignModalState(null);
                    setSelectedVendorByUnit({});
                  }}
                  className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="divide-y divide-slate-100 max-h-[60vh] overflow-y-auto">
                {modalUnits.map((unit) => {
                  const unitBranchCode = getUnitServiceBranchCode(unit);
                  const branchMappedAgencies = getBranchMappedFiAgencies(unitBranchCode);
                  const selectedVendorId = selectedVendorByUnit[unit.unitId] || '';
                  const selectedValidation = selectedVendorId
                    ? validateAgencyForUnit(unit, selectedVendorId)
                    : null;
                  const verifCount = Math.max(
                    1,
                    unit.verificationCount || unit.linkedBorrowers.length || 1
                  );
                  const currentAsg = getFiUnitActiveAssignment(unit);

                  return (
                    <div
                      key={unit.unitId}
                      className="px-5 py-4 space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 text-xs">
                            <span className="font-mono font-bold text-indigo-700 tabular-nums">
                              {unit.unitId}
                            </span>
                            <span className="text-slate-300">·</span>
                            <span className="font-semibold text-slate-900">
                              {FI_ADDRESS_TYPE_LABELS[unit.addressType]}
                            </span>
                          </div>
                          <div className="text-xs text-slate-600 mt-0.5 leading-snug">
                            {unit.addressLine}, {unit.city} {unit.pinCode}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-1">
                            {unit.linkedBorrowers.map((lb) => lb.borrowerName).join(', ')} ({verifCount} verif.)
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            Auto-mapped: <span className="font-semibold text-slate-700">{defaultFiTier.tierName}</span> ·{' '}
                            <span className="font-semibold text-slate-700">{defaultFiInitiation.name}</span>
                          </div>
                          {isReallocate && currentAsg && !isFiAssignmentCancelled(currentAsg) && (
                            <div className="text-[11px] text-amber-700 font-medium mt-1 tabular-nums">
                              Replacing {currentAsg.requestId} ({currentAsg.agencyName})
                            </div>
                          )}
                        </div>

                        <div className="sm:w-[250px] shrink-0 space-y-1">
                          <label className="block text-[11px] font-semibold text-slate-600">
                            Agency Name ({unitBranchCode})
                          </label>
                          <select
                            value={selectedVendorId}
                            onChange={(e) => handleSelectUnitAgency(unit, e.target.value)}
                            className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                          >
                            <option value="">-- Select Agency --</option>
                            {branchMappedAgencies.map((ev, evIdx) => (
                              <option
                                key={`${ev.parentVendorId}-${evIdx}`}
                                value={ev.parentVendorId}
                              >
                                {ev.agencyName || (ev as any).name}
                              </option>
                            ))}
                          </select>
                          {selectedValidation?.valid && (
                            <div className="text-[11px] text-emerald-700 font-medium tabular-nums">
                              Agreed Tariff ({selectedValidation.serviceTierName}): ₹{selectedValidation.feeCalc.totalFee.toLocaleString('en-IN')}
                            </div>
                          )}
                        </div>
                      </div>

                      {isReallocate && (
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Reallocation Reason
                          </label>
                          <input
                            type="text"
                            value={reallocateReason}
                            onChange={(e) => setReallocateReason(e.target.value)}
                            placeholder="Reason for cancelling current mandate and reallocating..."
                            className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg text-slate-800"
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3">
                <span className="text-[11px] text-slate-500">
                  {isReallocate || isNewRequest ? (
                    <>
                      Request ID (<span className="font-mono">FIV-...</span>) generated on assignment &amp; synced to address types
                    </>
                  ) : (
                    <>
                      Request ID (<span className="font-mono">FIV-...</span>) will be generated when you click Submit below the table
                    </>
                  )}
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setAssignModalState(null);
                      setSelectedVendorByUnit({});
                    }}
                    className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={selectedCount === 0}
                    className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors ${
                      selectedCount === 0
                        ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                        : 'bg-blue-600 hover:bg-blue-700 text-white cursor-pointer'
                    }`}
                  >
                    {isReallocate
                      ? 'Reallocate & Generate Request ID'
                      : isNewRequest
                      ? 'Create New Request ID'
                      : 'Confirm Agency Selection'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        );
      })()}

      {/* More Options Dropdown Menu (Portal) */}
      {openActionMenu &&
        createPortal(
          (() => {
            const menuUnitActionAllowed = isUnitServiceBranchActionAllowed(openActionMenu.unit);
            const menuUnitBranchCode = getUnitServiceBranchCode(openActionMenu.unit);
            const isMenuUnitWaivedOff = Boolean(openActionMenu.unit.isWaivedOff);
            const isMenuUnitStagedWaive =
              !isMenuUnitWaivedOff && Boolean(stagedWaiveOffByUnit[openActionMenu.unitId]);
            return (
              <>
                <div
                  className="fixed inset-0 z-40 bg-transparent"
                  onClick={() => setOpenActionMenu(null)}
                />
                <div
                  style={{
                    position: 'fixed',
                    top: openActionMenu.top,
                    left: openActionMenu.left,
                    transform: openActionMenu.openUpward ? 'translateY(-100%)' : 'none',
                  }}
                  className="z-50 w-64 bg-white border border-slate-200 rounded-xl shadow-2xl py-1 overflow-hidden divide-y divide-slate-100"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="px-3 py-1.5 bg-slate-50 flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                      Unit Actions
                    </span>
                    <span className="font-mono text-[10px] font-bold text-blue-700 tabular-nums">
                      {isMenuUnitWaivedOff
                        ? 'WAIVED OFF'
                        : openActionMenu.activeAsg?.requestId || menuUnitBranchCode}
                    </span>
                  </div>
                  {isMenuUnitWaivedOff && (
                    <div className="px-3 py-1.5 bg-slate-50 text-[10px] font-medium text-slate-600 flex items-center gap-1.5">
                      <Lock className="w-3 h-3 text-slate-400 shrink-0" />
                      <span>Waived Off · Ineligible for Reopen, Reallocate, Accept, View Report</span>
                    </div>
                  )}
                  {!menuUnitActionAllowed && !isMenuUnitWaivedOff && (
                    <div className="px-3 py-1.5 bg-amber-50 text-[10px] font-medium text-amber-800 flex items-center gap-1.5">
                      <Lock className="w-3 h-3 text-amber-600 shrink-0" />
                      <span>Frozen · Service Branch ({menuUnitBranchCode}) only</span>
                    </div>
                  )}
                  <div className="py-1">
                    {/* 1. Reallocate Request: Enabled ONLY before agency assignment; inactive if agency already assigned or waived off */}
                    {canCreateOrAssign && (() => {
                      const canReallocateBeforeAssign =
                        !openActionMenu.hasActive &&
                        !isMenuUnitWaivedOff &&
                        !isMenuUnitStagedWaive &&
                        menuUnitActionAllowed;
                      return (
                        <button
                          type="button"
                          disabled={!canReallocateBeforeAssign}
                          onClick={() => {
                            if (!canReallocateBeforeAssign) return;
                            const targetUnit = openActionMenu.unit;
                            setOpenActionMenu(null);
                            openUnitBranchReallocateModal(targetUnit);
                          }}
                          className={`w-full text-left px-3 py-2 transition-colors flex items-center gap-2.5 ${
                            canReallocateBeforeAssign
                              ? 'hover:bg-purple-50/70 cursor-pointer'
                              : 'opacity-50 cursor-not-allowed bg-slate-50/40'
                          }`}
                        >
                          {canReallocateBeforeAssign ? (
                            <ArrowLeftRight className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                          ) : (
                            <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          )}
                          <div>
                            <div className="text-xs font-semibold text-slate-800">
                              Reallocate Request
                            </div>
                            <div className="text-[10px] text-slate-500">
                              {isMenuUnitWaivedOff
                                ? 'Ineligible · Request waived off'
                                : isMenuUnitStagedWaive
                                ? 'Frozen · Waive Off is checked'
                                : openActionMenu.hasActive
                                ? 'Not active · Agency already assigned'
                                : menuUnitActionAllowed
                                ? 'Route unit to another service branch'
                                : `Frozen · Service Branch ${menuUnitBranchCode} only`}
                            </div>
                          </div>
                        </button>
                      );
                    })()}

                    {/* 2. Create New Request: Creates a new unassigned row with the same record */}
                    {canCreateOrAssign && (
                      <button
                        type="button"
                        disabled={!menuUnitActionAllowed}
                        onClick={() => {
                          if (!menuUnitActionAllowed) return;
                          const targetUnit = openActionMenu.unit;
                          setOpenActionMenu(null);
                          handleCreateNewRequestRow(targetUnit);
                        }}
                        className={`w-full text-left px-3 py-2 transition-colors flex items-center gap-2.5 ${
                          menuUnitActionAllowed
                            ? 'hover:bg-blue-50/70 cursor-pointer'
                            : 'opacity-50 cursor-not-allowed bg-slate-50/40'
                        }`}
                      >
                        {menuUnitActionAllowed ? (
                          <FilePlus2 className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                        ) : (
                          <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        )}
                        <div>
                          <div className="text-xs font-semibold text-slate-800">
                            Create New Request
                          </div>
                          <div className="text-[10px] text-slate-500">
                            {menuUnitActionAllowed
                              ? 'Add new unassigned row with same record'
                              : `Frozen · Service Branch ${menuUnitBranchCode} only`}
                          </div>
                        </div>
                      </button>
                    )}

                    {/* Review / View Report (ineligible when waived off) */}
                    {!isMenuUnitWaivedOff &&
                      openActionMenu.hasActive &&
                      openActionMenu.activeAsg &&
                      openActionMenu.hasReport && (
                        <button
                          type="button"
                          onClick={() => {
                            const target = openActionMenu;
                            setOpenActionMenu(null);
                            setReviewTarget({
                              unit: target.unit,
                              borrower: target.borrower,
                              address: target.address,
                              assignment: target.activeAsg!,
                            });
                          }}
                          className="w-full text-left px-3 py-2 hover:bg-indigo-50/70 transition-colors flex items-center gap-2.5 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                          <div>
                            <div className="text-xs font-semibold text-slate-800">
                              {openActionMenu.isClosed || !menuUnitActionAllowed
                                ? 'View Report'
                                : 'Review Report'}
                            </div>
                            <div className="text-[10px] text-slate-500">
                              {menuUnitActionAllowed
                                ? 'Inspect submission & outcome'
                                : 'Read-only inspection'}
                            </div>
                          </div>
                        </button>
                      )}

                    {/* 3. Reopen: Enabled before Acceptance; Disabled after Acceptance; Ineligible if Waived Off */}
                    {!isMenuUnitWaivedOff &&
                      openActionMenu.hasActive &&
                      openActionMenu.activeAsg &&
                      openActionMenu.hasReport &&
                      canApproveFi && (() => {
                        const canReopenUnit = menuUnitActionAllowed && !openActionMenu.isClosed;
                        return (
                          <button
                            type="button"
                            disabled={!canReopenUnit}
                            onClick={() => {
                              if (!canReopenUnit) return;
                              const target = openActionMenu;
                              setOpenActionMenu(null);
                              setReopenUnitReason(FI_REOPEN_REASONS[0]);
                              setReopenUnitRemarks('');
                              setReopenUnitTarget({
                                borrowerId: target.borrower.borrowerId,
                                addressId: target.address.addressId,
                                assignmentId: target.activeAsg!.assignmentId,
                                requestId: target.activeAsg!.requestId,
                                agencyName: target.activeAsg!.agencyName,
                              });
                            }}
                            className={`w-full text-left px-3 py-2 transition-colors flex items-center gap-2.5 ${
                              canReopenUnit
                                ? 'hover:bg-amber-50/70 cursor-pointer'
                                : 'opacity-50 cursor-not-allowed bg-slate-50/40'
                            }`}
                          >
                            {canReopenUnit ? (
                              <RotateCcw className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                            ) : (
                              <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            )}
                            <div>
                              <div className="text-xs font-semibold text-slate-800">Reopen</div>
                              <div className="text-[10px] text-slate-500">
                                {openActionMenu.isClosed
                                  ? 'Disabled · Report already accepted'
                                  : menuUnitActionAllowed
                                  ? 'Send back for re-verification'
                                  : `Frozen · Service Branch ${menuUnitBranchCode} only`}
                              </div>
                            </div>
                          </button>
                        );
                      })()}

                    {/* 4. Accept: Final acceptance (Disabled after acceptance; Ineligible if Waived Off) */}
                    {!isMenuUnitWaivedOff &&
                      openActionMenu.hasActive &&
                      openActionMenu.activeAsg &&
                      openActionMenu.hasReport &&
                      canApproveFi && (() => {
                        const canAcceptUnit = menuUnitActionAllowed && !openActionMenu.isClosed;
                        const asg = openActionMenu.activeAsg!;
                        const outcomeText = isFiAssignmentLinkedZeroCharge(asg)
                          ? `Linked → ${asg.linkedToRequestId || asg.assessment?.linkedToRequestId} (₹0)`
                          : asg.assessment?.outcome || 'SUBMITTED';
                        return (
                          <button
                            type="button"
                            disabled={!canAcceptUnit}
                            onClick={() => {
                              if (!canAcceptUnit) return;
                              const target = openActionMenu;
                              setOpenActionMenu(null);
                              setAcceptUnitRemarks('');
                              setAcceptUnitTarget({
                                borrowerId: target.borrower.borrowerId,
                                addressId: target.address.addressId,
                                assignmentId: asg.assignmentId,
                                requestId: asg.requestId,
                                agencyName: asg.agencyName,
                                outcomeLabel: outcomeText,
                              });
                            }}
                            className={`w-full text-left px-3 py-2 transition-colors flex items-center gap-2.5 ${
                              canAcceptUnit
                                ? 'hover:bg-emerald-50/70 cursor-pointer'
                                : 'opacity-50 cursor-not-allowed bg-slate-50/40'
                            }`}
                          >
                            {canAcceptUnit ? (
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            ) : (
                              <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            )}
                            <div>
                              <div className="text-xs font-semibold text-slate-800">Accept</div>
                              <div className="text-[10px] text-slate-500">
                                {openActionMenu.isClosed
                                  ? 'Final acceptance completed'
                                  : menuUnitActionAllowed
                                  ? 'Final acceptance & close request'
                                  : `Frozen · Service Branch ${menuUnitBranchCode} only`}
                              </div>
                            </div>
                          </button>
                        );
                      })()}

                    {/* 5. Request Trail: As is (only when an assignment exists) */}
                    {!isMenuUnitWaivedOff && openActionMenu.activeAsg && (
                      <button
                        type="button"
                        onClick={() => {
                          const asg = openActionMenu.activeAsg!;
                          setOpenActionMenu(null);
                          setJourneyTarget(asg);
                        }}
                        className="w-full text-left px-3 py-2 hover:bg-slate-50 transition-colors flex items-center gap-2.5 cursor-pointer"
                      >
                        <Route className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                        <div>
                          <div className="text-xs font-semibold text-slate-800">Request Trail</div>
                          <div className="text-[10px] text-slate-500">Timeline &amp; milestone log</div>
                        </div>
                      </button>
                    )}

                    {/* 6. Cancel Mandate: Can ONLY be cancelled before acknowledgement by agency */}
                    {!isMenuUnitWaivedOff &&
                      openActionMenu.hasActive &&
                      openActionMenu.activeAsg &&
                      canCreateOrAssign &&
                      !openActionMenu.isClosed && (() => {
                        const isBeforeAgencyAck =
                          openActionMenu.activeAsg!.status === 'Assigned' ||
                          openActionMenu.activeAsg!.status === 'Initiated';
                        const canCancelUnit = menuUnitActionAllowed && isBeforeAgencyAck;
                        return (
                          <button
                            type="button"
                            disabled={!canCancelUnit}
                            onClick={() => {
                              if (!canCancelUnit) return;
                              const uId = openActionMenu.unitId;
                              const asgId = openActionMenu.activeAsg!.assignmentId;
                              setOpenActionMenu(null);
                              handleCancelMandate(uId, asgId);
                            }}
                            className={`w-full text-left px-3 py-2 transition-colors flex items-center gap-2.5 ${
                              canCancelUnit
                                ? 'hover:bg-rose-50/70 cursor-pointer'
                                : 'opacity-50 cursor-not-allowed bg-slate-50/40'
                            }`}
                          >
                            {canCancelUnit ? (
                              <Ban className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                            ) : (
                              <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            )}
                            <div>
                              <div
                                className={`text-xs font-semibold ${
                                  canCancelUnit ? 'text-rose-700' : 'text-slate-700'
                                }`}
                              >
                                Cancel Mandate
                              </div>
                              <div
                                className={`text-[10px] ${
                                  canCancelUnit ? 'text-rose-500' : 'text-slate-500'
                                }`}
                              >
                                {!isBeforeAgencyAck
                                  ? 'Locked · Already acknowledged by agency'
                                  : menuUnitActionAllowed
                                  ? 'Revoke before agency acknowledgement'
                                  : `Frozen · Service Branch ${menuUnitBranchCode} only`}
                              </div>
                            </div>
                          </button>
                        );
                      })()}

                    {/* 7. Delete Row: Available for newly created request rows before agency assignment or waive-off */}
                    {canCreateOrAssign &&
                      isDeletableNewRequestRow(openActionMenu.unit) && (
                        <button
                          type="button"
                          disabled={!menuUnitActionAllowed}
                          onClick={() => {
                            if (!menuUnitActionAllowed) return;
                            const targetUnit = openActionMenu.unit;
                            setOpenActionMenu(null);
                            handleDeleteNewRequestRow(targetUnit);
                          }}
                          className={`w-full text-left px-3 py-2 transition-colors flex items-center gap-2.5 ${
                            menuUnitActionAllowed
                              ? 'hover:bg-rose-50/70 cursor-pointer'
                              : 'opacity-50 cursor-not-allowed bg-slate-50/40'
                          }`}
                        >
                          {menuUnitActionAllowed ? (
                            <Trash2 className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                          ) : (
                            <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          )}
                          <div>
                            <div
                              className={`text-xs font-semibold ${
                                menuUnitActionAllowed ? 'text-rose-700' : 'text-slate-700'
                              }`}
                            >
                              Delete Row
                            </div>
                            <div
                              className={`text-[10px] ${
                                menuUnitActionAllowed ? 'text-rose-500' : 'text-slate-500'
                              }`}
                            >
                              {menuUnitActionAllowed
                                ? 'Remove unassigned request row'
                                : `Frozen · Service Branch ${menuUnitBranchCode} only`}
                            </div>
                          </div>
                        </button>
                      )}
                  </div>
                </div>
              </>
            );
          })(),
          document.body
        )}

      {/* Reallocate Unit to Service Branch Modal (Before Agency Assignment) */}
      {unitBranchReallocateTarget && (() => {
        const currentBranchCode = getUnitServiceBranchCode(unitBranchReallocateTarget);
        const currentBranchName = getUnitServiceBranchName(unitBranchReallocateTarget);
        const isSameBranch =
          targetUnitServiceBranchCode.toLowerCase() === currentBranchCode.toLowerCase();

        return (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
            <form
              onSubmit={handleConfirmUnitBranchReallocation}
              className="bg-white w-full max-w-lg rounded-xl border border-slate-200 shadow-2xl overflow-hidden"
            >
              <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Reallocate Unit to Service Branch
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Route {unitBranchReallocateTarget.unitId} ({FI_ADDRESS_TYPE_LABELS[unitBranchReallocateTarget.addressType]}) so the target Servicing Branch can assign an agency and action it.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setUnitBranchReallocateTarget(null)}
                  className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 space-y-4">
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-bold text-indigo-700 tabular-nums">
                      {unitBranchReallocateTarget.unitId}
                    </span>
                    <span className="text-slate-500">
                      Current Branch: <strong className="text-slate-800">{currentBranchName} ({currentBranchCode})</strong>
                    </span>
                  </div>
                  <div className="text-slate-700">
                    {unitBranchReallocateTarget.addressLine}, {unitBranchReallocateTarget.city}{' '}
                    {unitBranchReallocateTarget.pinCode}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Borrowers: {unitBranchReallocateTarget.linkedBorrowers.map((lb) => lb.borrowerName).join(', ')}
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Target Servicing Branch *
                  </label>
                  <select
                    required
                    value={targetUnitServiceBranchCode}
                    onChange={(e) => setTargetUnitServiceBranchCode(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                  >
                    {activeBranches.map((br) => (
                      <option key={br.branchCode} value={br.branchCode}>
                        {br.branchName} ({br.branchCode}) — {br.city}
                        {br.branchCode.toLowerCase() === currentBranchCode.toLowerCase()
                          ? ' [Current]'
                          : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Reallocation Reason
                  </label>
                  <input
                    type="text"
                    value={unitBranchReallocateReason}
                    onChange={(e) => setUnitBranchReallocateReason(e.target.value)}
                    placeholder="Specify reason for reallocating to another Service Branch..."
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg text-slate-800"
                  />
                </div>
              </div>

              <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setUnitBranchReallocateTarget(null)}
                  className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSameBranch || !targetUnitServiceBranchCode}
                  className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors ${
                    isSameBranch || !targetUnitServiceBranchCode
                      ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                      : 'bg-purple-600 hover:bg-purple-700 text-white cursor-pointer'
                  }`}
                >
                  Reallocate to Service Branch
                </button>
              </div>
            </form>
          </div>
        );
      })()}

      {/* Validation Alert Popup Modal (Same template as Valuation Agency Assignment) */}
      {validationAlertPopup && (
        <div
          id="modal-fi-validation-alert-popup"
          className="fixed inset-0 z-60 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150"
          onClick={() => setValidationAlertPopup(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 p-5 space-y-4 animate-in fade-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3.5">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  validationAlertPopup.type === 'warning'
                    ? 'bg-amber-50 text-amber-600 border border-amber-200'
                    : 'bg-rose-50 text-rose-600 border border-rose-200'
                }`}
              >
                {validationAlertPopup.type === 'warning' ? (
                  <AlertTriangle className="w-5 h-5 text-amber-600" />
                ) : (
                  <AlertCircle className="w-5 h-5 text-rose-600" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="text-sm font-bold text-slate-900 leading-snug">
                  {validationAlertPopup.title}
                </h4>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                  {validationAlertPopup.message}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setValidationAlertPopup(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-md cursor-pointer transition-colors"
                title="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-100">
              <button
                type="button"
                id="btn-dismiss-fi-validation-alert"
                onClick={() => setValidationAlertPopup(null)}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-lg shadow-2xs transition-colors cursor-pointer"
              >
                OK
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Compact Remark Detail Modal */}
      {remarkModalTarget && (
        <div
          className="fixed inset-0 z-60 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setRemarkModalTarget(null)}
        >
          <div
            className="bg-white rounded-xl max-w-lg w-full shadow-2xl border border-slate-200 p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="font-mono text-xs font-bold text-blue-700 tabular-nums">
                  {remarkModalTarget.requestId}
                </div>
                <h4 className="text-sm font-bold text-slate-900 mt-0.5">
                  {remarkModalTarget.borrowerName} · {remarkModalTarget.addressType}
                </h4>
                <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                  Agency: {remarkModalTarget.agencyName}
                  {remarkModalTarget.submittedAt
                    ? ` · Submitted ${remarkModalTarget.submittedAt}`
                    : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRemarkModalTarget(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-md cursor-pointer"
                title="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 text-xs text-slate-800 leading-relaxed whitespace-pre-wrap">
              {remarkModalTarget.remark}
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setRemarkModalTarget(null)}
                className="px-4 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reopen FI Report Modal */}
      {reopenUnitTarget && (
        <div
          className="fixed inset-0 z-60 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setReopenUnitTarget(null)}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!reopenUnitRemarks.trim()) return;
              handleReopenReport(
                reopenUnitTarget.borrowerId,
                reopenUnitTarget.addressId,
                reopenUnitTarget.assignmentId,
                reopenUnitReason,
                reopenUnitRemarks.trim()
              );
              setReopenUnitTarget(null);
            }}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-xl max-w-md w-full shadow-2xl border border-slate-200 p-5 space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="font-mono text-xs font-bold text-amber-700 tabular-nums">
                  {reopenUnitTarget.requestId}
                </div>
                <h4 className="text-sm font-bold text-slate-900 mt-0.5">
                  Reopen Report for Re-Verification
                </h4>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Agency: {reopenUnitTarget.agencyName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReopenUnitTarget(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-md cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Reopen Reason Category
              </label>
              <select
                value={reopenUnitReason}
                onChange={(e) => setReopenUnitReason(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-800"
              >
                {FI_REOPEN_REASONS.map((reason) => (
                  <option key={reason} value={reason}>
                    {reason}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Re-Verification Instructions *
              </label>
              <textarea
                required
                rows={3}
                value={reopenUnitRemarks}
                onChange={(e) => setReopenUnitRemarks(e.target.value)}
                placeholder="Specify findings or details required from the FI agency..."
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-800"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReopenUnitTarget(null)}
                className="px-3.5 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!reopenUnitRemarks.trim()}
                className="px-4 py-1.5 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700 disabled:bg-slate-300 rounded-lg cursor-pointer"
              >
                Reopen Request
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Final Acceptance Confirmation Modal */}
      {acceptUnitTarget && (
        <div
          className="fixed inset-0 z-60 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setAcceptUnitTarget(null)}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleAcceptAndClose(
                acceptUnitTarget.borrowerId,
                acceptUnitTarget.addressId,
                acceptUnitTarget.assignmentId,
                acceptUnitRemarks.trim() || 'FI Report reviewed and accepted.'
              );
              setAcceptUnitTarget(null);
            }}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-xl max-w-md w-full shadow-2xl border border-slate-200 p-5 space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="font-mono text-xs font-bold text-emerald-700 tabular-nums">
                  {acceptUnitTarget.requestId}
                </div>
                <h4 className="text-sm font-bold text-slate-900 mt-0.5">
                  Final Acceptance &amp; Close Mandate
                </h4>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Agency: {acceptUnitTarget.agencyName} · Outcome: {acceptUnitTarget.outcomeLabel}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAcceptUnitTarget(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-md cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Final Acceptance Remarks
              </label>
              <textarea
                rows={2}
                value={acceptUnitRemarks}
                onChange={(e) => setAcceptUnitRemarks(e.target.value)}
                placeholder="Optional credit review & final acceptance remarks..."
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-800"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAcceptUnitTarget(null)}
                className="px-3.5 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Confirm Final Acceptance
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
