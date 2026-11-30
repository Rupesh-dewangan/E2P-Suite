import React, { useState, useMemo, useEffect } from 'react';
import {
  X,
  Users,
  Search,
  Building2,
  Check,
  AlertCircle,
  Clock,
  Briefcase,
  FileText,
  UserPlus,
  ShieldCheck,
  DollarSign,
  ChevronRight,
  Lock,
  Layers,
  Tag,
  Coins,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import {
  ValuationApplication,
  ParentVendor,
  VendorAssignment,
  BankBranch,
  UserProfile,
  ServiceTierMaster,
  InitiationCodeMaster,
  AgencyAgreement,
} from '../../types';
import {
  INITIAL_SERVICE_TIER_MASTERS,
  isVendorEmpanelledForTier,
  isApplicationApf,
  matchVendorTariffRate,
  checkVendorAgreementTariffEligibility,
  isValuerServiceTier,
  isValuerInitiationCode,
  isValuerAgency,
  isAgencyMappedToServiceBranch,
  getOngoingAgencyAssignments,
} from '../../utils/tariffHelpers';
import {
  getUserAssignedBranchCodes,
  hasAllBranchAccess,
} from '../../utils/branchAccess';
import { INITIAL_INITIATION_CODE_MASTERS } from '../../data/mockData';
import { INITIAL_AGENCY_AGREEMENTS } from '../../data/agreementData';
import {
  getAssignmentRequestId,
  deduplicateVendorAssignments,
  isAssignmentCancelled,
  isAssignmentClosed,
  isAssignmentWip,
  isAssignmentFinalAccepted,
} from '../../utils/statusHelpers';

interface AssignValuerModalProps {
  isOpen: boolean;
  onClose: () => void;
  application: ValuationApplication | null;
  applications?: ValuationApplication[];
  empanelledVendors: ParentVendor[];
  branches: BankBranch[];
  agencyAgreements?: AgencyAgreement[];
  serviceTiers?: ServiceTierMaster[];
  initiationCodes?: InitiationCodeMaster[];
  currentUser?: UserProfile | null;
  targetCollateralId?: string;
  onAssignValuers?: (
    appId: string,
    assignments: VendorAssignment[],
    collateralId?: string
  ) => void;
  onAssign?: (
    assignments: VendorAssignment[],
    collateralId?: string
  ) => void;
}

export const AssignValuerModal: React.FC<AssignValuerModalProps> = ({
  isOpen,
  onClose,
  application,
  applications = [],
  empanelledVendors,
  branches,
  agencyAgreements = INITIAL_AGENCY_AGREEMENTS,
  serviceTiers = INITIAL_SERVICE_TIER_MASTERS,
  initiationCodes = INITIAL_INITIATION_CODE_MASTERS,
  currentUser,
  targetCollateralId,
  onAssignValuers,
  onAssign,
}) => {
  const collateralsList = application?.collateralsList || [
    {
      collateralId: application?.collateralId || 'COL-001',
      collateralNumber: application?.collateral?.collateralNumber || 'COL-001',
      propertyType: application?.collateral?.propertyType || 'Residential Apartment',
      flatHouseNo: application?.collateral?.flatHouseNo || '',
      addressLine1: application?.collateral?.addressLine1 || application?.collateral?.propertyAddress || '',
      addressLine2: application?.collateral?.addressLine2 || '',
      propertyAddress: application?.collateral?.propertyAddress || '',
      city: application?.collateral?.city || 'Bengaluru',
      state: application?.collateral?.state || 'Karnataka',
      pinCode: application?.collateral?.pinCode || '',
      plotAreaSqFt: application?.collateral?.plotAreaSqFt || 0,
      builtUpAreaSqFt: application?.collateral?.builtUpAreaSqFt || 0,
      carpetAreaSqFt: application?.collateral?.carpetAreaSqFt || 0,
      assignedVendors: application?.assignedVendors || [],
    },
  ];

  const [selectedCollateralId, setSelectedCollateralId] = useState<string>(
    targetCollateralId || collateralsList[0]?.collateralId || 'ALL'
  );

  // Service Tier Category Selection State (Valuer agency type active tiers only, unselected by default)
  const availableServiceTiers = useMemo(() => {
    const pool = serviceTiers && serviceTiers.length > 0 ? serviceTiers : INITIAL_SERVICE_TIER_MASTERS;
    return pool.filter(isValuerServiceTier);
  }, [serviceTiers]);

  const currentTargetCol = useMemo(() => {
    return collateralsList.find((c) => c.collateralId === selectedCollateralId) || collateralsList[0];
  }, [collateralsList, selectedCollateralId]);

  const defaultTierCode = useMemo(() => {
    const isFirstCol = !currentTargetCol || currentTargetCol.collateralId === collateralsList[0]?.collateralId;
    const colTier =
      currentTargetCol?.serviceTierCode ||
      (isFirstCol ? application?.collateral?.serviceTierCode || application?.serviceTierCode : '');
    if (colTier && availableServiceTiers.some((t) => t.tierCode === colTier)) {
      return colTier;
    }
    return '';
  }, [currentTargetCol, collateralsList, application, availableServiceTiers]);

  const [selectedTierCode, setSelectedTierCode] = useState<string>(defaultTierCode);

  useEffect(() => {
    if (isOpen && application) {
      const isFirstCol = !currentTargetCol || currentTargetCol.collateralId === collateralsList[0]?.collateralId;
      const colTier =
        currentTargetCol?.serviceTierCode ||
        (isFirstCol ? application?.collateral?.serviceTierCode || application?.serviceTierCode : '');
      const code = colTier && availableServiceTiers.some((t) => t.tierCode === colTier) ? colTier : '';
      setSelectedTierCode(code);
    }
  }, [isOpen, application, currentTargetCol, collateralsList, availableServiceTiers]);

  const selectedTierObj = useMemo(() => {
    if (!selectedTierCode) return null;
    return availableServiceTiers.find((st) => st.tierCode === selectedTierCode) || null;
  }, [availableServiceTiers, selectedTierCode]);

  // Initiation Code Master Integration filtered strictly to "Valuer" agency type
  const activeInitiationCodes = useMemo(() => {
    const list = initiationCodes && initiationCodes.length > 0 ? initiationCodes : INITIAL_INITIATION_CODE_MASTERS;
    const seen = new Set<string>();
    return list.filter((item) => {
      if (!isValuerInitiationCode(item)) return false;
      const key = (item.code || item.id || '').trim().toUpperCase();
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [initiationCodes]);

  const [selectedInitiationCode, setSelectedInitiationCode] = useState<string>(
    () => activeInitiationCodes[0]?.code || 'NEW'
  );

  useEffect(() => {
    if (isOpen && application) {
      const fallbackCode = activeInitiationCodes[0]?.code || 'NEW';
      if (
        application.requestType === 'SUBSEQUENT' &&
        activeInitiationCodes.some((c) => c.code === 'SUBSEQUENT')
      ) {
        setSelectedInitiationCode('SUBSEQUENT');
      } else if (
        selectedTierObj?.initiationCode &&
        activeInitiationCodes.some((c) => c.code === selectedTierObj.initiationCode)
      ) {
        setSelectedInitiationCode(selectedTierObj.initiationCode);
      } else {
        setSelectedInitiationCode(fallbackCode);
      }
    }
  }, [isOpen, application, selectedTierObj, activeInitiationCodes]);

  useEffect(() => {
    if (isOpen) {
      if (targetCollateralId) {
        setSelectedCollateralId(targetCollateralId);
      } else if (collateralsList.length > 0) {
        setSelectedCollateralId(collateralsList[0].collateralId);
      }
    }
  }, [targetCollateralId, isOpen]);

  const originBranchCode = application.loan?.branchCode || application.branchCode || 'BLR-HSR';
  const effectiveBranchCode =
    currentTargetCol?.serviceBranchCode ||
    application.serviceBranchCode ||
    originBranchCode;
  const isCrossBranch = Boolean(
    currentTargetCol?.serviceBranchCode
      ? currentTargetCol.isCrossBranchService ||
          currentTargetCol.serviceBranchCode.toLowerCase() !== originBranchCode.toLowerCase()
      : application.isCrossBranchService ||
          (application.serviceBranchCode &&
            application.serviceBranchCode.toLowerCase() !== originBranchCode.toLowerCase())
  );
  const activeBranchCode = effectiveBranchCode;
  const currentBranch = branches.find((b) => b.branchCode === activeBranchCode);

  // Filter strictly to branch-mapped vendors
  const safeVendors = empanelledVendors || [];
  const [searchQuery, setSearchQuery] = useState('');

  // Check policy rule: Duplicate vendor selection prohibited between Initial Sanction and Subsequent Tranches
  const previousEngagedVendors = useMemo(() => {
    const map = new Map<string, string>();
    if (application.requestType === 'SUBSEQUENT') {
      (application.previousInitiations || []).forEach((prev) => {
        (prev.assignedVendors || []).forEach((v) => {
          if (v.parentVendorId) map.set(v.parentVendorId, prev.trancheNumber || 'Initial Sanction / Prior Tranche');
        });
      });
      if (application.previousAcceptedRequestId) {
        const parent = applications.find((a) => a.id === application.previousAcceptedRequestId);
        (parent?.assignedVendors || []).forEach((v) => {
          if (v.parentVendorId) map.set(v.parentVendorId, parent.trancheNumber || 'Initial Sanction');
        });
        if (parent?.vendor?.parentVendorId && parent.vendor.parentVendorId !== 'PENDING') {
          map.set(parent.vendor.parentVendorId, parent.trancheNumber || 'Initial Sanction');
        }
      }
    }
    return map;
  }, [application, applications]);

  // All existing assignments for the selected collateral (including cancelled for history and ID tracking)
  const collateralAllVendors = useMemo(() => {
    let rawList: VendorAssignment[] = [];
    if (selectedCollateralId === 'ALL') {
      rawList = application.assignedVendors || [];
    } else {
      const targetCol = collateralsList.find((c) => c.collateralId === selectedCollateralId);
      const colVendors = targetCol?.assignedVendors || [];
      const appVendors = (application.assignedVendors || []).filter(
        (v) => (v.collateralId || application.collateralId || 'COL-001') === selectedCollateralId
      );
      // Merge by assignmentId/requestId, with cancelled status taking precedence if cancelled in either
      const mergedMap = new Map<string, VendorAssignment>();
      [...colVendors, ...appVendors].forEach((v) => {
        const key = v.requestId || v.assignmentId || `${v.parentVendorId}-${v.collateralId}`;
        const existing = mergedMap.get(key);
        if (!existing) {
          mergedMap.set(key, v);
        } else {
          const isCanc = isAssignmentCancelled(existing) || isAssignmentCancelled(v);
          mergedMap.set(key, {
            ...existing,
            ...v,
            vendorStatus: isCanc ? 'Cancelled' : v.vendorStatus || existing.vendorStatus,
            isCancelled: isCanc,
          });
        }
      });
      rawList = Array.from(mergedMap.values());
    }
    return deduplicateVendorAssignments(rawList);
  }, [application.assignedVendors, collateralsList, selectedCollateralId, application.collateralId]);

  // Active (non-cancelled) assigned vendors for the selected collateral strictly
  const activeExistingVendors = useMemo(() => {
    return collateralAllVendors.filter((v) => !isAssignmentCancelled(v));
  }, [collateralAllVendors]);

  const ongoingCollateralAssignments = useMemo(() => {
    return getOngoingAgencyAssignments(collateralAllVendors);
  }, [collateralAllVendors]);

  // Agencies with an existing request on this collateral that has NOT completed Final Acceptance
  // (Assignment of same agency restricted until Final Acceptance is completed!)
  const pendingFinalAcceptanceVendors = useMemo(() => {
    return collateralAllVendors.filter((v) => !isAssignmentCancelled(v) && !isAssignmentFinalAccepted(v));
  }, [collateralAllVendors]);

  // Agencies that already have completed Final Acceptance on this collateral (Duplicate Assignment ALLOWED!)
  const finalAcceptedExistingVendors = useMemo(() => {
    return collateralAllVendors.filter((v) => !isAssignmentCancelled(v) && isAssignmentFinalAccepted(v));
  }, [collateralAllVendors]);

  // Agencies with cancelled requests on this collateral (Eligible for assignment)
  const cancelledExistingVendors = useMemo(() => {
    return collateralAllVendors.filter(isAssignmentCancelled);
  }, [collateralAllVendors]);

  // Set of parent vendor IDs with active requests pending Final Acceptance (Duplicate prohibited!)
  const pendingFinalAcceptanceVendorIds = useMemo(() => {
    return new Set(pendingFinalAcceptanceVendors.map((v) => v.parentVendorId || (v as any).vendorId));
  }, [pendingFinalAcceptanceVendors]);

  // Set of parent vendor IDs that have completed Final Acceptance (Duplicate allowed!)
  const finalAcceptedExistingVendorIds = useMemo(() => {
    return new Set(finalAcceptedExistingVendors.map((v) => v.parentVendorId || (v as any).vendorId));
  }, [finalAcceptedExistingVendors]);

  // Selected additional vendors for assignment (starts empty for assigning additional agency!)
  const [selectedVendorIds, setSelectedVendorIds] = useState<string[]>([]);

  // Reset selectedVendorIds whenever collateral selection switches
  useEffect(() => {
    setSelectedVendorIds([]);
    setErrorMsg('');
  }, [selectedCollateralId]);

  // Custom options
  const [customSlaHours, setCustomSlaHours] = useState<number>(selectedTierObj?.standardSlaHours || 24);

  // Update SLA when selected tier changes
  useEffect(() => {
    if (selectedTierObj?.standardSlaHours) {
      setCustomSlaHours(selectedTierObj.standardSlaHours);
    }
  }, [selectedTierObj]);

  const [assignmentNotes, setAssignmentNotes] = useState<string>(
    'Please conduct physical site inspection, verify site specifications against title deeds, and assess Fair Market Value & Realizable Value.'
  );
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [tariffAlertPopup, setTariffAlertPopup] = useState<{ title: string; message: string } | null>(null);

  const filteredVendors = useMemo(() => {
    const targetServiceBranch = (activeBranchCode || '').trim().toUpperCase();
    if (!targetServiceBranch) return [];

    const hasGlobalAccess = hasAllBranchAccess(currentUser);
    if (!hasGlobalAccess) {
      const userBranchSet = new Set(
        getUserAssignedBranchCodes(currentUser).map((c) => c.trim().toUpperCase())
      );
      if (!userBranchSet.has(targetServiceBranch)) {
        return [];
      }
    }

    return safeVendors.filter((v) => {
      if (v.status !== 'ACTIVE') return false;
      if (!isValuerAgency(v, agencyAgreements)) return false;
      // Only agencies strictly mapped to this collateral's Service Branch are visible
      if (!isAgencyMappedToServiceBranch(v, targetServiceBranch, agencyAgreements)) return false;

      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        v.agencyName.toLowerCase().includes(q) ||
        v.parentVendorId.toLowerCase().includes(q) ||
        (v.contactPerson && v.contactPerson.toLowerCase().includes(q)) ||
        (v.childAccounts &&
          v.childAccounts.some(
            (ch) =>
              ch.valuerName.toLowerCase().includes(q) ||
              ch.childId.toLowerCase().includes(q)
          ))
      );
    });
  }, [safeVendors, agencyAgreements, activeBranchCode, currentUser, searchQuery]);

  // Check policy rule: Only 1 subsequent valuation request can be active at a time for a particular collateral and vendor
  const getSubsequentConflict = (vendorId: string, agencyName: string) => {
    if (!applications || applications.length === 0) return null;
    return applications.find((a) => {
      if (a.id === application.id) return false;
      if (a.requestType !== 'SUBSEQUENT') return false;
      if (a.currentStage === 'COMPLETED') return false;

      // Check collateral matching
      const matchesCol =
        selectedCollateralId === 'ALL' ||
        a.collateralId === selectedCollateralId ||
        a.collateralsList?.some((c) => c.collateralId === selectedCollateralId);
      if (!matchesCol) return false;

      // Check vendor matching
      const matchesVendor =
        a.assignedVendors?.some(
          (v) =>
            v.parentVendorId === vendorId ||
            (v.agencyName && v.agencyName.toLowerCase() === agencyName.toLowerCase()) ||
            (v.vendorName && v.vendorName.toLowerCase() === agencyName.toLowerCase())
        ) ||
        a.vendor?.parentVendorId === vendorId ||
        (a.vendor?.agencyName && a.vendor?.agencyName.toLowerCase() === agencyName.toLowerCase());

      return Boolean(matchesVendor);
    });
  };

  const handleToggleVendor = (vendorId: string) => {
    setErrorMsg('');
    const vendorObj = safeVendors.find((v) => v.parentVendorId === vendorId);
    const agencyName = vendorObj?.agencyName || '';

    // Requirement: Assignment of same agency should be allowed only after once existing request "Final Acceptance" done.
    // Alert message in red color will show if any duplicate Agency Assignment tried before "Final Acceptance" of existing Request.
    if (pendingFinalAcceptanceVendorIds.has(vendorId)) {
      const existingV = pendingFinalAcceptanceVendors.find(
        (v) => (v.parentVendorId || (v as any).vendorId) === vendorId
      );
      const existingReqId = existingV
        ? getAssignmentRequestId(existingV, application.id, 0, application)
        : 'Active Request';
      const existingStatus = existingV?.vendorStatus || 'Active';
      setErrorMsg(
        `Duplicate Agency Assignment Restricted: ${agencyName} has an existing request (${existingReqId} • ${existingStatus}) pending Final Acceptance. Duplicate assignment of the same agency is only permitted after existing request "Final Acceptance" is completed.`
      );
      return;
    }

    if (!selectedTierCode || !selectedTierObj) {
      const msg = 'Service Tier Mandatory: Please select a Service Tier before assigning a request to an agency.';
      setErrorMsg(msg);
      setTariffAlertPopup({ title: 'Service Tier Mandatory', message: msg });
      return;
    }

    // Requirement 3: System has to validate the service tier present for selecting vendor then only allow to submit the request
    const isTierSupported = isVendorEmpanelledForTier(vendorObj, selectedTierCode);
    if (!isTierSupported) {
      const msg = `Service Tier Ineligible: ${agencyName} does not have the chosen Service Tier '${selectedTierObj.tierName}' assigned. System validation requires selecting an agency authorized for this service category tier.`;
      setErrorMsg(msg);
      setTariffAlertPopup({ title: 'Service Tier Ineligible', message: msg });
      return;
    }

    // Strict validation: Validate active agreed tariff matrix in agency master agreement
    const effectiveInit = selectedInitiationCode || selectedTierObj?.initiationCode || 'NEW';
    const tariffCheck = checkVendorAgreementTariffEligibility(
      vendorId,
      selectedTierCode,
      selectedTierObj?.tierName,
      effectiveInit,
      agencyAgreements,
      serviceTiers,
      initiationCodes,
      safeVendors
    );
    if (!tariffCheck.isEligible) {
      const msg =
        tariffCheck.reason ||
        `Tariff Matrix Missing: ${agencyName} has no agreed rate card in master agreement for ${selectedTierObj?.tierName} and Initiation Code ${effectiveInit}.`;
      setErrorMsg(msg);
      setTariffAlertPopup({
        title: 'Vendor Assignment Restricted: Charge Matrix Not Available',
        message: msg,
      });
      return;
    }

    // Check conflict: Only 1 subsequent valuation request can be active at a time for a particular collateral and vendor
    const conflict = application.requestType === 'SUBSEQUENT' ? getSubsequentConflict(vendorId, agencyName) : null;
    if (conflict) {
      setErrorMsg(
        `Policy Restriction: Only 1 subsequent valuation request can be active at a time for a particular collateral and vendor. Request ${conflict.id} is already active for this collateral with ${agencyName}.`
      );
      return;
    }

    setSelectedVendorIds((prev) => {
      if (prev.includes(vendorId)) {
        return prev.filter((id) => id !== vendorId);
      } else {
        return [...prev, vendorId];
      }
    });
  };

  const handleConfirmAssignment = () => {
    if (!selectedTierCode || !selectedTierObj) {
      setErrorMsg('Service Tier Mandatory: Please select a Service Tier before assigning a request to an agency.');
      return;
    }
    if (selectedVendorIds.length === 0) {
      setErrorMsg('Please select at least one additional empanelled valuation agency to assign.');
      return;
    }

    // Strict validation: Validate active agreed tariff matrix in master agreement for all selected vendors
    const effectiveInitCode = selectedInitiationCode || selectedTierObj?.initiationCode || selectedTierCode;
    const verifiedTariffByVendor = new Map<string, number>();
    for (const vId of selectedVendorIds) {
      const vObj = safeVendors.find((v) => v.parentVendorId === vId);
      const tCheck = checkVendorAgreementTariffEligibility(
        vId,
        selectedTierCode,
        selectedTierObj?.tierName,
        effectiveInitCode,
        agencyAgreements,
        serviceTiers,
        initiationCodes,
        safeVendors
      );
      if (!tCheck.isEligible) {
        setErrorMsg(
          tCheck.reason ||
            `Tariff Matrix Missing: ${vObj?.agencyName || 'Selected agency'} has no agreed rate card in master agreement for ${selectedTierObj?.tierName} and Initiation Code ${effectiveInitCode}.`
        );
        return;
      }
      if (typeof tCheck.tariffAmount === 'number' && tCheck.tariffAmount > 0) {
        verifiedTariffByVendor.set(vId, tCheck.tariffAmount);
      }
    }

    // Assignment of same agency should be allowed only after once existing request "Final Acceptance" done.
    // Alert message in red color will show if any duplicate Agency Assignment tried before "Final Acceptance" of existing Request.
    const pendingDuplicateSelected = selectedVendorIds.find((vId) => pendingFinalAcceptanceVendorIds.has(vId));
    if (pendingDuplicateSelected) {
      const vObj = safeVendors.find((v) => v.parentVendorId === pendingDuplicateSelected);
      const existingV = pendingFinalAcceptanceVendors.find(
        (v) => (v.parentVendorId || (v as any).vendorId) === pendingDuplicateSelected
      );
      const existingReqId = existingV
        ? getAssignmentRequestId(existingV, application.id, 0, application)
        : 'Active Request';
      const existingStatus = existingV?.vendorStatus || 'Active';
      setErrorMsg(
        `Duplicate Agency Assignment Restricted: ${vObj?.agencyName || pendingDuplicateSelected} has an existing request (${existingReqId} • ${existingStatus}) pending Final Acceptance. Duplicate assignment of the same agency is only permitted after existing request "Final Acceptance" is completed.`
      );
      return;
    }

    // Requirement 3: System has to validate the service tier present for selecting vendor then only allow to submit the request
    const ineligibleSelectedVendors = selectedVendorIds
      .map((vId) => safeVendors.find((v) => v.parentVendorId === vId))
      .filter((v) => !isVendorEmpanelledForTier(v, selectedTierCode));

    if (ineligibleSelectedVendors.length > 0) {
      setErrorMsg(
        `System Validation Blocked: Valuation agency '${ineligibleSelectedVendors[0]?.agencyName}' does not hold the chosen Service Tier '${selectedTierObj?.tierName || selectedTierCode}'. Assignment request cannot be submitted until all selected vendors possess the required service tier.`
      );
      return;
    }

    // Strict validation: Ensure selected agencies are currently empanelled and active
    const validAgencyIds = selectedVendorIds.filter((vId) =>
      safeVendors.some((sv) => sv.parentVendorId === vId && sv.status === 'ACTIVE')
    );
    if (validAgencyIds.length === 0) {
      setErrorMsg('Assignment Rejected: The selected valuation agency has been deleted or is no longer empanelled in the bank directory.');
      return;
    }

    const nowTimeStr = new Date().toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });

    const targetCol = collateralsList.find((c) => c.collateralId === selectedCollateralId) || collateralsList[0];
    if (targetCol.isCancelled || targetCol.status === 'CANCELLED') {
      setErrorMsg('Cannot assign valuer agency to a cancelled collateral security.');
      return;
    }

    const colNumber = targetCol.collateralNumber || targetCol.collateralId || 'COL-001';

    // Gather all existing assignments on this collateral to guarantee strictly unique sequential Request IDs
    const existingIds = new Set<string>();
    let maxExistingIndex = 0;

    const allExistingToScan = [
      ...(application.assignedVendors || []),
      ...(targetCol.assignedVendors || []),
      ...collateralAllVendors,
    ];

    allExistingToScan.forEach((asg) => {
      if (!asg) return;
      if (asg.assignmentId) existingIds.add(asg.assignmentId.trim());
      if (asg.requestId) existingIds.add(asg.requestId.trim());
      const rawReq = getAssignmentRequestId(asg, application.id);
      if (rawReq) existingIds.add(rawReq.trim());

      const idToCheck = rawReq || asg.requestId || asg.assignmentId || '';
      const m = idToCheck.match(/-(\d{1,3})$/);
      if (m) {
        const parsed = parseInt(m[1], 10);
        if (!isNaN(parsed) && parsed > maxExistingIndex) {
          maxExistingIndex = parsed;
        }
      }
    });

    let currentSeqNum = Math.max(maxExistingIndex, allExistingToScan.length);

    const assignments: VendorAssignment[] = selectedVendorIds.map((vId) => {
      const vendorObj = safeVendors.find((v) => v.parentVendorId === vId);
      const childObj =
        vendorObj?.childAccounts?.find((ch) => ch.mappedBranchCode === activeBranchCode) ||
        vendorObj?.childAccounts?.[0];

      const { rate: matchedRate } = matchVendorTariffRate(vendorObj, {
        serviceTierCode: selectedTierCode,
        serviceCategory: selectedTierObj.serviceCategory,
        collateral: targetCol as any,
      });

      const effectiveInitCode = selectedInitiationCode || selectedTierObj.initiationCode || selectedTierCode;

      // Find next strictly unused sequential Request ID
      let candidateId = '';
      do {
        currentSeqNum++;
        candidateId = getAssignmentRequestId(
          {
            collateralId: selectedCollateralId,
            initiationCode: effectiveInitCode,
          },
          application.id,
          currentSeqNum - 1,
          application
        );
      } while (existingIds.has(candidateId));

      existingIds.add(candidateId);
      const reqId = candidateId;

      const agreedAgreementFee = verifiedTariffByVendor.get(vId);

      return {
        assignmentId: reqId, // Unique Request ID
        requestId: reqId,
        collateralId: selectedCollateralId,
        parentVendorId: vendorObj?.parentVendorId || vId,
        vendorChildId: childObj?.childId,
        vendorName: vendorObj?.agencyName || 'Valuation Agency',
        agencyName: vendorObj?.agencyName || 'Valuation Agency',
        valuerName: childObj ? childObj.valuerName : vendorObj?.contactPerson || 'Lead Appraiser',
        valuerContact: childObj ? childObj.phone : vendorObj?.primaryPhone || '+91 98410 77219',
        valuerEmail: childObj ? childObj.email : vendorObj?.primaryEmail || 'valuer@agency.com',
        assignedDate: nowTimeStr,
        slaTargetHours: selectedTierObj.standardSlaHours || customSlaHours || vendorObj?.slaHours || 24,
        slaDeadline: `${selectedTierObj.standardSlaHours || customSlaHours || 24} Hours from Mandate Allocation`,
        vendorStatus: 'Assigned',
        serviceCategory: selectedTierObj.serviceCategory,
        serviceTierCode: selectedTierCode,
        serviceTierName: selectedTierObj.tierName,
        initiationCode: effectiveInitCode,
        requestSetRefNumber:
          application.previousInitiations?.find((p) => p.collateralId === selectedCollateralId)?.requestSetRefNumber ||
          application.previousInitiations?.[0]?.requestSetRefNumber ||
          `SET-VTR-${application.id.replace('APP-', '')}-01`,
        vendorFee: agreedAgreementFee ?? matchedRate?.agreedBaseFee ?? selectedTierObj.standardBaseFee ?? vendorObj?.baseFee ?? 7500,
        notes: `${assignmentNotes} [Target: Security ${colNumber} (${targetCol.propertyType})] [Initiation Code: ${effectiveInitCode}] [Service Tier: ${selectedTierObj.tierName}]`,
      };
    });

    if (typeof onAssignValuers === 'function') {
      onAssignValuers(application.id, assignments, selectedCollateralId);
    } else if (typeof onAssign === 'function') {
      onAssign(assignments, selectedCollateralId);
    }
    onClose();
  };

  if (!isOpen || !application) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-3xl overflow-hidden flex flex-col max-h-[92vh] animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50/80 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-600 text-white flex items-center justify-center shadow-xs">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-slate-900 text-base">
                  {activeExistingVendors.length > 0
                    ? 'Assign Additional Empanelled Agency'
                    : 'Mandate Empanelled Valuer(s)'}
                </h3>
                <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-blue-100 text-blue-800">
                  {application.id}
                </span>
                {application.caseReferenceNumber && (
                  <span className="text-[11px] font-mono text-purple-700 bg-purple-100/70 px-1.5 py-0.5 rounded">
                    Case: {application.caseReferenceNumber}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Applicant: <strong className="text-slate-800">{application.customer?.name}</strong> • Branch:{' '}
                <strong className="text-slate-800">{application.branchName || currentBranch?.branchName || activeBranchCode}</strong>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg hover:bg-slate-200/80 text-slate-500 hover:text-slate-700 flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1 text-xs">
          {/* Cross-Location Servicing Notice */}
          {isCrossBranch && (
            <div className="bg-purple-50 border border-purple-200 rounded-xl p-3.5 flex items-start gap-2.5 text-xs text-purple-900 shadow-2xs">
              <Building2 className="w-4 h-4 text-purple-700 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <span className="font-bold text-xs block">
                  Cross-Location Servicing: Serviced at {application.serviceBranchName || application.serviceBranchCode} ({application.serviceBranchCode})
                </span>
                <p className="text-[11px] text-purple-800 leading-relaxed">
                  Application originates from <strong>{application.branchName || application.loan?.branchName || application.branchCode}</strong> (Bangalore), and the property is located in Mumbai. The agencies listed below are empanelled with the <strong>{application.serviceBranchName || application.serviceBranchCode}</strong> location branch. Invoices and valuation fee approvals will be managed at the service branch level.
                </p>
              </div>
            </div>
          )}

          {/* 1. Target Collateral Security Selection */}
          <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5 uppercase tracking-wide">
                <Building2 className="w-4 h-4 text-blue-600" />
                <span>Target Collateral Security</span>
              </label>
              <span className="text-[11px] text-slate-500">
                {collateralsList.length} Registered Collateral{collateralsList.length > 1 ? 's' : ''}
              </span>
            </div>

            {collateralsList.length > 1 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedCollateralId('ALL')}
                  className={`p-2.5 rounded-lg border text-left cursor-pointer transition-all ${
                    selectedCollateralId === 'ALL'
                      ? 'bg-blue-50 border-blue-500 ring-1 ring-blue-300'
                      : 'bg-white border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <div className="font-bold text-slate-900 flex items-center justify-between">
                    <span>All Collaterals (Simultaneous Mandate)</span>
                    {selectedCollateralId === 'ALL' && <Check className="w-4 h-4 text-blue-600" />}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Assign selected agencies to all {collateralsList.length} securities
                  </div>
                </button>

                {collateralsList.map((col, cIdx) => (
                  <button
                    key={`${col.collateralId || 'col'}-${cIdx}`}
                    type="button"
                    onClick={() => setSelectedCollateralId(col.collateralId)}
                    className={`p-2.5 rounded-lg border text-left cursor-pointer transition-all ${
                      selectedCollateralId === col.collateralId
                        ? 'bg-blue-50 border-blue-500 ring-1 ring-blue-300'
                        : 'bg-white border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <div className="font-bold text-slate-900 flex items-center justify-between">
                      <span className="truncate">
                        {col.collateralNumber || col.collateralId}: {col.propertyType}
                      </span>
                      {selectedCollateralId === col.collateralId && <Check className="w-4 h-4 text-blue-600" />}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate mt-0.5">
                      {col.flatHouseNo ? `${col.flatHouseNo}, ` : ''}{col.city} ({col.builtUpAreaSqFt || 0} sq.ft)
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <div className="p-2.5 bg-white rounded-lg border border-slate-200 flex items-center justify-between">
                <div>
                  <div className="font-bold text-slate-900">
                    {collateralsList[0]?.collateralNumber || 'COL-001'}: {collateralsList[0]?.propertyType}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {collateralsList[0]?.flatHouseNo ? `${collateralsList[0].flatHouseNo}, ` : ''}
                    {collateralsList[0]?.addressLine1 || collateralsList[0]?.propertyAddress}, {collateralsList[0]?.city}
                  </div>
                </div>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                  {collateralsList[0]?.builtUpAreaSqFt || 0} Sq.Ft
                </span>
              </div>
            )}
          </div>

          {/* 2. Mandatory Initiation Code & Service Category Tier Selection */}
          <div className="bg-indigo-50/40 p-4 rounded-xl border border-indigo-200 space-y-3">
            <div>
              <label htmlFor="service-category-tier-select" className="text-xs font-bold text-indigo-950 flex items-center gap-1.5 uppercase tracking-wide">
                <Layers className="w-4 h-4 text-indigo-600" />
                <span>Initiation Code & Service Tier Master <span className="text-rose-500">*</span></span>
              </label>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Select the initiation code and service tier (e.g. New APF, New Non-APF, Desktop Valuation, Subsequent Revisit). The initiation code binds to the Request ID and agreements tariff schedule.
              </p>
            </div>

            {/* Initiation Code Master Selector (Requirement 2: Map initiation code with assign agency mandate) */}
            <div className="space-y-1.5">
              <span className="text-[11px] font-bold text-slate-700 block">Mandate Initiation Code Master:</span>
              <div className="grid grid-cols-3 gap-2">
                {activeInitiationCodes.map((initCode) => {
                  const isSelected = selectedInitiationCode === initCode.code;
                  return (
                    <button
                      key={initCode.id || initCode.code}
                      type="button"
                      onClick={() => {
                        const nextInit = initCode.code;
                        setSelectedInitiationCode(nextInit);
                        setErrorMsg('');
                        if (selectedTierCode && selectedTierObj && selectedVendorIds.length > 0) {
                          const invalidIds: string[] = [];
                          const invalidReasons: string[] = [];
                          selectedVendorIds.forEach((vId) => {
                            const tc = checkVendorAgreementTariffEligibility(
                              vId,
                              selectedTierCode,
                              selectedTierObj.tierName,
                              nextInit,
                              agencyAgreements,
                              serviceTiers,
                              initiationCodes,
                              safeVendors
                            );
                            if (!tc.isEligible) {
                              invalidIds.push(vId);
                              if (tc.reason) invalidReasons.push(tc.reason);
                            }
                          });
                          if (invalidIds.length > 0) {
                            setSelectedVendorIds((prev) => prev.filter((id) => !invalidIds.includes(id)));
                            const msg =
                              invalidReasons[0] ||
                              `Charge matrix not configured for selected agency with "${initCode.name}" and "${selectedTierObj.tierName}".`;
                            setErrorMsg(msg);
                            setTariffAlertPopup({
                              title: 'Vendor Assignment Restricted: Charge Matrix Not Available',
                              message: msg,
                            });
                          }
                        }
                      }}
                      className={`p-2 rounded-xl border text-left cursor-pointer transition-all ${
                        isSelected
                          ? 'bg-white border-indigo-600 ring-2 ring-indigo-500/20 shadow-xs'
                          : 'bg-white/80 border-slate-200 hover:bg-white text-slate-600'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className={`text-xs font-black ${isSelected ? 'text-indigo-900' : 'text-slate-800'}`}>
                          {initCode.name || initCode.codeName || initCode.code}
                        </span>
                        {isSelected && <Check className="w-3.5 h-3.5 text-indigo-600 stroke-[3]" />}
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5 truncate font-medium">
                        Code: <span className="font-mono font-bold text-slate-600">{initCode.code}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Dropdown Control */}
            <div className="relative">
              <select
                id="service-category-tier-select"
                value={selectedTierCode}
                onChange={(e) => {
                  const nextCode = e.target.value;
                  if (
                    ongoingCollateralAssignments.length > 0 &&
                    defaultTierCode &&
                    nextCode !== defaultTierCode
                  ) {
                    setErrorMsg(
                      'Charge Matrix Impact Alert: An agency is already assigned to this collateral with an ongoing request. Modifying the Service Tier will impact the charge matrix for the request, so cancellation or completion of the ongoing request is required before modifying.'
                    );
                    return;
                  }
                  setSelectedTierCode(nextCode);
                  setErrorMsg('');
                  const nextTierObj = availableServiceTiers.find((t) => t.tierCode === nextCode);
                  if (nextCode && nextTierObj && selectedVendorIds.length > 0) {
                    const effectiveInit = selectedInitiationCode || nextTierObj.initiationCode || 'NEW';
                    const invalidIds: string[] = [];
                    const invalidReasons: string[] = [];
                    selectedVendorIds.forEach((vId) => {
                      const tc = checkVendorAgreementTariffEligibility(
                        vId,
                        nextCode,
                        nextTierObj.tierName,
                        effectiveInit,
                        agencyAgreements,
                        serviceTiers,
                        initiationCodes,
                        safeVendors
                      );
                      if (!tc.isEligible) {
                        invalidIds.push(vId);
                        if (tc.reason) invalidReasons.push(tc.reason);
                      }
                    });
                    if (invalidIds.length > 0) {
                      setSelectedVendorIds((prev) => prev.filter((id) => !invalidIds.includes(id)));
                      const msg =
                        invalidReasons[0] ||
                        `Charge matrix not configured for selected agency with "${nextTierObj.tierName}".`;
                      setErrorMsg(msg);
                      setTariffAlertPopup({
                        title: 'Vendor Assignment Restricted: Charge Matrix Not Available',
                        message: msg,
                      });
                    }
                  }
                }}
                className={`w-full text-xs font-semibold bg-white border rounded-xl px-3.5 py-2.5 text-slate-900 shadow-2xs focus:outline-hidden focus:ring-2 focus:ring-indigo-500 cursor-pointer ${
                  !selectedTierCode ? 'border-amber-400 focus:border-amber-500' : 'border-indigo-300 focus:border-indigo-500'
                }`}
              >
                <option value="">-- Select Service Tier --</option>
                {availableServiceTiers.map((st) => (
                  <option key={st.tierCode || st.id} value={st.tierCode}>
                    {st.tierName}
                  </option>
                ))}
              </select>
              {!selectedTierCode && (
                <p className="text-[11px] font-semibold text-amber-700 mt-1.5">
                  Service Tier selection is mandatory before assigning a request to an agency.
                </p>
              )}
            </div>

            {/* Selected Service Tier Summary Card */}
            {selectedTierObj && (
              <div className="bg-white p-3 rounded-xl border border-indigo-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 shadow-2xs">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    {selectedTierObj.agencyTypeName && (
                      <span className="text-[10px] font-bold px-1.5 py-0.2 rounded border bg-purple-50 text-purple-800 border-purple-200">
                        {selectedTierObj.agencyTypeName}
                      </span>
                    )}
                    <span className="text-xs font-bold text-slate-900">
                      {selectedTierObj.tierName}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 line-clamp-1">
                    {selectedTierObj.description}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Existing Active Mandates on this Security */}
          {activeExistingVendors.length > 0 && (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5 uppercase tracking-wide">
                  <Building2 className="w-3.5 h-3.5 text-purple-600" />
                  <span>Currently Active Mandate(s) on Security ({activeExistingVendors.length})</span>
                </span>
                <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100 border border-emerald-200 px-2 py-0.5 rounded">
                  Active Requests Preserved
                </span>
              </div>
              <div className="space-y-1.5">
                {activeExistingVendors.map((v, i) => {
                  const reqId = getAssignmentRequestId(v, application.id, i, application);
                  return (
                    <div
                      key={`${v.assignmentId || v.requestId || 'mandate'}-${v.parentVendorId || 'pven'}-${i}`}
                      className="bg-white border border-slate-200 rounded-lg p-2.5 flex items-center justify-between gap-3 shadow-2xs"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-7 h-7 rounded-md bg-purple-100 text-purple-700 flex items-center justify-center shrink-0 font-bold text-xs">
                          #{i + 1}
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-slate-900 text-xs truncate">
                            {v.agencyName || v.vendorName}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            Lead Appraiser: <strong className="text-slate-700">{v.valuerName || 'Certified Valuer'}</strong> • Status: <span className="font-semibold text-slate-800">{v.vendorStatus}</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono font-bold text-sky-900 bg-sky-50 border border-sky-200 px-2 py-0.5 rounded text-[11px]">
                          {reqId}
                        </span>
                        <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                          Active Mandate
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 3. Empanelled Agencies Selection */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <label className="text-xs font-bold text-slate-900 flex items-center gap-1.5 uppercase tracking-wide">
                  <Users className="w-4 h-4 text-purple-600" />
                  <span>
                    {activeExistingVendors.length > 0
                      ? 'Select Additional Valuation Agency to Assign'
                      : 'Select Empanelled Valuation Agencies'}
                  </span>
                </label>
                <p className="text-[11px] text-slate-500">
                  {activeExistingVendors.length > 0
                    ? 'Select an additional empanelled agency for joint / dual valuation. System restricts assigning duplicate agency if an active request already exists.'
                    : 'Select 1 agency (Single Valuation), 2 agencies (Dual Valuation), or multiple agencies matching the selected service tier.'}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span
                  className={`text-xs font-bold px-2.5 py-1 rounded-lg border ${
                    selectedVendorIds.length > 1
                      ? 'bg-purple-100 text-purple-800 border-purple-300'
                      : selectedVendorIds.length === 1
                      ? 'bg-blue-100 text-blue-800 border-blue-300'
                      : 'bg-slate-100 text-slate-600 border-slate-200'
                  }`}
                >
                  {selectedVendorIds.length === 0
                    ? '0 Additional Selected'
                    : selectedVendorIds.length === 1
                    ? '1 Additional Agency'
                    : `${selectedVendorIds.length} Additional Agencies`}
                </span>
              </div>
            </div>

            {/* Filter Controls */}
            <div className="flex flex-col sm:flex-row items-center gap-2">
              <div className="relative flex-1 w-full">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Search by agency name, vendor code, valuer lead..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium focus:outline-hidden focus:border-purple-500"
                />
              </div>

              <div className="flex items-center gap-1.5 shrink-0 px-3 py-1.5 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-lg text-xs font-bold w-full sm:w-auto">
                <Building2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>Branch Mapped ({filteredVendors.length})</span>
              </div>
            </div>

            {/* Agencies List */}
            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {filteredVendors.length === 0 ? (
                <div className="p-8 text-center bg-amber-50/50 rounded-xl border border-amber-200">
                  <p className="text-xs font-bold text-amber-900 mb-1">No Active Empanelled Valuation Agencies</p>
                  <p className="text-[11px] text-amber-700">
                    {safeVendors.length === 0
                      ? 'All valuation agencies have been deleted or purged from the empanelment master. Please empanel agencies in User Access Management (UAM) before assigning cases.'
                      : `No active agencies are mapped to servicing branch '${activeBranchCode}'.`}
                  </p>
                </div>
              ) : (
                filteredVendors.map((v, vIdx) => {
                  const isSelected = selectedVendorIds.includes(v.parentVendorId);
                  const isMapped = isAgencyMappedToServiceBranch(v, activeBranchCode, agencyAgreements);
                  const child =
                    v.childAccounts?.find((ch) => ch.mappedBranchCode === activeBranchCode) ||
                    v.childAccounts?.[0];

                  const isDuplicatePrior = previousEngagedVendors.has(v.parentVendorId);
                  const priorTranche = previousEngagedVendors.get(v.parentVendorId);

                  const subsequentConflict =
                    application.requestType === 'SUBSEQUENT'
                      ? getSubsequentConflict(v.parentVendorId, v.agencyName)
                      : null;

                  // Check status for this agency on this collateral:
                  // Check status for this agency on this collateral:
                  // 1) Existing request pending Final Acceptance (Duplicate Assignment Restricted)
                  const isPendingFinalAcceptance = pendingFinalAcceptanceVendorIds.has(v.parentVendorId);
                  const existingPendingInfo = isPendingFinalAcceptance
                    ? pendingFinalAcceptanceVendors.find((av) => (av.parentVendorId || (av as any).vendorId) === v.parentVendorId)
                    : null;
                  const existingPendingReqId = existingPendingInfo
                    ? getAssignmentRequestId(existingPendingInfo, application.id, 0, application)
                    : '';

                  // 2) Existing request with Final Acceptance completed (Duplicate Assignment Permitted!)
                  const isFinalAcceptedOnCollateral = !isPendingFinalAcceptance && finalAcceptedExistingVendorIds.has(v.parentVendorId);
                  const existingAcceptedInfo = isFinalAcceptedOnCollateral
                    ? finalAcceptedExistingVendors.find((av) => (av.parentVendorId || (av as any).vendorId) === v.parentVendorId)
                    : null;
                  const existingAcceptedReqId = existingAcceptedInfo
                    ? getAssignmentRequestId(existingAcceptedInfo, application.id, 0, application)
                    : '';

                  // 3) Cancelled request (Previous request cancelled, no active/accepted mandate - ALLOWED!)
                  const existingCancelledInfo = !isPendingFinalAcceptance && !isFinalAcceptedOnCollateral
                    ? cancelledExistingVendors.find((av) => (av.parentVendorId || (av as any).vendorId) === v.parentVendorId)
                    : null;
                  const existingCancelledReqId = existingCancelledInfo
                    ? getAssignmentRequestId(existingCancelledInfo, application.id, 0, application)
                    : '';

                  // Restrict duplicate ONLY if there is an existing request pending Final Acceptance
                  const isActiveOnCollateral = isPendingFinalAcceptance;

                  // Requirement 3: System validates service tier presence and charge matrix eligibility for selected vendor
                  const isTierSelected = Boolean(selectedTierCode && selectedTierObj);
                  const isTierSupported = isTierSelected ? isVendorEmpanelledForTier(v, selectedTierCode) : false;
                  const effectiveInitForCard = selectedInitiationCode || selectedTierObj?.initiationCode || 'NEW';
                  const cardTariffCheck =
                    isTierSelected && isTierSupported
                      ? checkVendorAgreementTariffEligibility(
                          v.parentVendorId,
                          selectedTierCode,
                          selectedTierObj?.tierName,
                          effectiveInitForCard,
                          agencyAgreements,
                          serviceTiers,
                          initiationCodes,
                          safeVendors
                        )
                      : null;
                  const isTariffEligible = cardTariffCheck ? cardTariffCheck.isEligible : false;

                  const isBlocked =
                    Boolean(subsequentConflict) ||
                    !isTierSelected ||
                    !isTierSupported ||
                    !isTariffEligible ||
                    isActiveOnCollateral;

                  return (
                    <div
                      key={`${v.parentVendorId || 'vendor'}-${vIdx}`}
                      onClick={() => handleToggleVendor(v.parentVendorId)}
                      className={`p-3 rounded-xl border transition-all flex items-center justify-between gap-3 ${
                        isActiveOnCollateral
                          ? 'bg-red-50/40 border-red-200 hover:border-red-300 cursor-pointer'
                          : isBlocked && !isSelected
                          ? 'bg-slate-50/80 border-slate-200 opacity-75 hover:border-amber-300 cursor-pointer'
                          : isSelected
                          ? 'bg-purple-50/90 border-purple-400 ring-1 ring-purple-200 shadow-2xs cursor-pointer'
                          : 'bg-white border-slate-200 hover:border-purple-200 hover:bg-slate-50/50 cursor-pointer'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-5 h-5 rounded-md flex items-center justify-center border transition-colors shrink-0 ${
                            isActiveOnCollateral
                              ? 'bg-red-100 border-red-300 text-red-700'
                              : !isTierSelected
                              ? 'bg-amber-100 border-amber-300 text-amber-700'
                              : !isTierSupported || !isTariffEligible
                              ? 'bg-amber-100 border-amber-300 text-amber-700'
                              : isBlocked
                              ? 'bg-slate-200 border-slate-300 text-transparent'
                              : isSelected
                              ? 'bg-purple-600 border-purple-600 text-white'
                              : 'bg-white border-slate-300 text-transparent'
                          }`}
                        >
                          {isActiveOnCollateral ? (
                            <AlertCircle className="w-3.5 h-3.5" />
                          ) : !isTierSelected ? (
                            <AlertCircle className="w-3.5 h-3.5" />
                          ) : !isTierSupported || !isTariffEligible ? (
                            <X className="w-3.5 h-3.5 stroke-[3]" />
                          ) : (
                            <Check className="w-3.5 h-3.5 stroke-[3]" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs font-bold text-slate-900">{v.agencyName}</span>
                            <span className="text-[10px] font-mono text-purple-700 bg-purple-100/60 px-1.5 py-0.2 rounded font-semibold">
                              {v.parentVendorId}
                            </span>
                            <span
                              className={`text-[9px] font-extrabold px-1.5 py-0.2 rounded uppercase ${
                                isMapped
                                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                  : 'bg-slate-100 text-slate-600 border border-slate-200'
                              }`}
                            >
                              {isMapped ? 'Branch Mapped' : 'Pan-Bank'}
                            </span>

                            {/* Service Tier & Charge Matrix Eligibility Badge */}
                            {!isTierSelected ? (
                              <span className="text-[10px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.2 rounded flex items-center gap-0.5">
                                <AlertCircle className="w-3 h-3 text-amber-600" />
                                <span>Select Service Tier</span>
                              </span>
                            ) : !isTierSupported ? (
                              <span className="text-[10px] font-bold text-rose-700 bg-rose-50 border border-rose-200 px-1.5 py-0.2 rounded flex items-center gap-0.5">
                                <XCircle className="w-3 h-3 text-rose-600" />
                                <span>Tier Ineligible</span>
                              </span>
                            ) : !isTariffEligible ? (
                              <span className="text-[10px] font-bold text-rose-700 bg-rose-50 border border-rose-200 px-1.5 py-0.2 rounded flex items-center gap-0.5">
                                <XCircle className="w-3 h-3 text-rose-600" />
                                <span>Charge Matrix Missing</span>
                              </span>
                            ) : (
                              <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.2 rounded flex items-center gap-0.5">
                                <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                <span>
                                  Tariff Active: ₹{cardTariffCheck?.tariffAmount?.toLocaleString('en-IN')}
                                </span>
                              </span>
                            )}
                          </div>

                          {/* Active Request Pending Final Acceptance (Duplicate Assignment Restricted) */}
                          {isPendingFinalAcceptance && (
                            <div className="mt-1 flex items-center gap-1.5 text-[11px] font-bold text-red-700 bg-red-50 px-2 py-0.5 rounded border border-red-200">
                              <AlertCircle className="w-3.5 h-3.5 text-red-600 shrink-0" />
                              <span>
                                Existing Request Active ({existingPendingReqId} • {existingPendingInfo?.vendorStatus || 'Active'}) — Duplicate Assignment Restricted until Final Acceptance
                              </span>
                            </div>
                          )}

                          {/* Final Acceptance Done (Duplicate Assignment Permitted!) */}
                          {isFinalAcceptedOnCollateral && (
                            <div className="mt-1 flex items-center gap-1.5 text-[11px] font-semibold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                              <span>
                                Existing Request Final Acceptance Done ({existingAcceptedReqId}) • Duplicate Assignment Permitted
                              </span>
                            </div>
                          )}

                          {/* Cancelled Request Callout (Eligible for Re-Assignment!) */}
                          {existingCancelledInfo && !isActiveOnCollateral && !isFinalAcceptedOnCollateral && (
                            <div className="mt-1 flex items-center gap-1.5 text-[11px] font-semibold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                              <span>
                                Previous Request Cancelled ({existingCancelledReqId}) • No Active Request • Eligible for Re-Assignment
                              </span>
                            </div>
                          )}

                          {/* Service Tier Warning Callout */}
                          {!isActiveOnCollateral && isTierSelected && !isTierSupported && (
                            <div className="mt-1 flex items-center gap-1.5 text-[11px] font-semibold text-rose-800 bg-rose-50/80 px-2 py-0.5 rounded border border-rose-200">
                              <AlertCircle className="w-3 h-3 text-rose-600 shrink-0" />
                              <span>
                                Ineligible: Agency does NOT have '{selectedTierObj?.tierName}' assigned in master. Assignment blocked.
                              </span>
                            </div>
                          )}

                          {/* Charge Matrix Missing Warning Callout */}
                          {!isActiveOnCollateral && isTierSelected && isTierSupported && !isTariffEligible && (
                            <div className="mt-1 flex items-center gap-1.5 text-[11px] font-semibold text-rose-800 bg-rose-50/80 px-2 py-0.5 rounded border border-rose-200">
                              <AlertCircle className="w-3 h-3 text-rose-600 shrink-0" />
                              <span>
                                Restricted: Charge matrix not configured in master agreement for '{selectedTierObj?.tierName}' + '{cardTariffCheck?.serviceType || effectiveInitForCard}'.
                              </span>
                            </div>
                          )}

                          {/* Previously Engaged Agency Badge (Permitted for subsequent requests) */}
                          {!isActiveOnCollateral && isDuplicatePrior && (
                            <div className="mt-1 flex items-center gap-1.5 text-[11px] font-semibold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                              <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
                              <span>
                                ★ Previously Engaged in {priorTranche} • Eligible for Subsequent Request
                              </span>
                            </div>
                          )}

                          {/* Subsequent Conflict Badge */}
                          {!isActiveOnCollateral && subsequentConflict && (
                            <div className="mt-1 flex items-center gap-1.5 text-[11px] font-semibold text-rose-700 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                              <AlertCircle className="w-3 h-3 text-rose-600 shrink-0" />
                              <span>
                                Active Subsequent Request Conflict: Already active in {subsequentConflict.id} (
                                {subsequentConflict.trancheNumber || 'Tranche'}) for this collateral
                              </span>
                            </div>
                          )}

                          <div className="text-[11px] text-slate-500 mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5">
                            <span>
                              Lead Valuer:{' '}
                              <strong className="text-slate-700">
                                {child ? child.valuerName : v.contactPerson || 'Lead Appraiser'}
                              </strong>
                            </span>
                            <span>
                              SLA: <strong className="text-slate-700">{v.slaHours || 24}h</strong>
                            </span>
                            <span>
                              Base Fee:{' '}
                              <strong className="text-slate-700 font-mono">
                                ₹{(v.baseFee ?? 7500).toLocaleString('en-IN')}
                              </strong>
                            </span>
                            {/* Assigned Tiers for this Agency */}
                            {v.assignedServiceTiers && v.assignedServiceTiers.length > 0 && (
                              <span className="text-slate-400">
                                Agency Tiers: {v.assignedServiceTiers.join(', ')}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="shrink-0">
                        {isActiveOnCollateral ? (
                          <span className="text-[11px] font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-lg flex items-center gap-1">
                            <Lock className="w-3 h-3" />
                            Already Mandated
                          </span>
                        ) : !isTierSelected ? (
                          <span className="text-[11px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-lg">
                            Tier Required
                          </span>
                        ) : !isTierSupported ? (
                          <span className="text-[11px] font-bold text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-lg">
                            Ineligible
                          </span>
                        ) : isSelected ? (
                          <span className="text-xs font-bold text-purple-700 bg-purple-100/80 px-2.5 py-1 rounded-lg">
                            Selected
                          </span>
                        ) : (
                          <span className="text-xs font-medium text-slate-500 hover:text-purple-700 bg-slate-100 px-2.5 py-1 rounded-lg">
                            + Select
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {errorMsg && (
              <div className="p-3.5 bg-red-50 border-2 border-red-300 rounded-xl flex items-start gap-2.5 text-xs text-red-700 font-bold shadow-xs animate-in fade-in">
                <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                <span className="leading-snug">{errorMsg}</span>
              </div>
            )}
          </div>

          {/* 3. SLA & Operational Parameters */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Turnaround SLA Target (Hours)
              </label>
              <select
                value={customSlaHours}
                onChange={(e) => setCustomSlaHours(Number(e.target.value))}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-medium bg-white focus:outline-hidden focus:border-purple-500"
              >
                <option value={12}>12 Hours (Urgent Priority)</option>
                <option value={24}>24 Hours (Standard Retail SLA)</option>
                <option value={48}>48 Hours (High-Value / Complex)</option>
                <option value={72}>72 Hours (Outstation / Agricultural)</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Scope of Appraisal
              </label>
              <input
                type="text"
                value={assignmentNotes}
                onChange={(e) => setAssignmentNotes(e.target.value)}
                placeholder="Scope of physical inspection & site verification"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-medium bg-white focus:outline-hidden focus:border-purple-500"
              />
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50/80 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-bold text-slate-600 hover:text-slate-800 hover:bg-slate-200/60 rounded-xl cursor-pointer transition-colors"
            >
              Cancel
            </button>

            {selectedTierCode && selectedVendorIds.some((id) => !isVendorEmpanelledForTier(safeVendors.find((v) => v.parentVendorId === id), selectedTierCode)) && (
              <span className="text-[11px] font-bold text-rose-600 bg-rose-50 border border-rose-200 px-2.5 py-1 rounded-lg flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>Selected vendor lacks service tier</span>
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            {(() => {
              const hasTier = Boolean(selectedTierCode && selectedTierObj);
              const effectiveInitFooter = selectedInitiationCode || selectedTierObj?.initiationCode || 'NEW';
              const hasIneligible = hasTier && selectedVendorIds.some((id) => {
                const v = safeVendors.find((vend) => vend.parentVendorId === id);
                if (!isVendorEmpanelledForTier(v, selectedTierCode)) return true;
                return !checkVendorAgreementTariffEligibility(
                  id,
                  selectedTierCode,
                  selectedTierObj?.tierName,
                  effectiveInitFooter,
                  agencyAgreements,
                  serviceTiers,
                  initiationCodes,
                  safeVendors
                ).isEligible;
              });
              const isAllowed =
                hasTier &&
                !hasIneligible &&
                selectedVendorIds.length > 0;

              return (
                <button
                  type="button"
                  disabled={!isAllowed}
                  onClick={handleConfirmAssignment}
                  className={`px-5 py-2.5 text-xs font-bold rounded-xl flex items-center gap-1.5 transition-all w-full sm:w-auto justify-center ${
                    isAllowed
                      ? 'bg-purple-600 hover:bg-purple-700 text-white cursor-pointer shadow-sm'
                      : 'bg-slate-200 text-slate-400 cursor-not-allowed border border-slate-300'
                  }`}
                >
                  {isAllowed ? (
                    <Check className="w-4 h-4" />
                  ) : (
                    <Lock className="w-4 h-4" />
                  )}
                  <span>
                    {!hasTier
                      ? 'Select Service Tier to Assign'
                      : hasIneligible
                      ? `Validation Blocked: Charge Matrix Missing`
                      : activeExistingVendors.length > 0
                      ? `Confirm & Assign Additional Agency (${selectedVendorIds.length})`
                      : `Confirm & Dispatch Valuer Mandate (${selectedVendorIds.length})`}
                  </span>
                </button>
              );
            })()}
          </div>
        </div>
      </div>

      {/* Alert Popup Modal for Charge Matrix / Tariff Restriction */}
      {tariffAlertPopup && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-rose-200 w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-5 flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                <AlertCircle className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="font-bold text-slate-900 text-sm">{tariffAlertPopup.title}</h4>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                  {tariffAlertPopup.message}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTariffAlertPopup(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="px-5 py-3 bg-slate-50 border-t border-slate-100 flex justify-end">
              <button
                type="button"
                onClick={() => setTariffAlertPopup(null)}
                className="px-4 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer transition-colors"
              >
                OK, Understood
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
