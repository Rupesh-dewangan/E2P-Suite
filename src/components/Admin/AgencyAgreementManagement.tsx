import React, { useState, useMemo } from 'react';
import {
  FileSignature,
  Building2,
  Calendar,
  Clock,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Plus,
  Trash2,
  Edit3,
  Search,
  Filter,
  Eye,
  History,
  MapPin,
  DollarSign,
  ShieldAlert,
  ChevronRight,
  ChevronDown,
  ArrowLeft,
  X,
  Check,
  Download,
  Info,
  Layers,
  Sparkles,
  Save,
  RotateCcw,
  RefreshCw,
  ArrowRight,
} from 'lucide-react';
import {
  AgencyAgreement,
  AgencyAgreementWorkflowRequest,
  AgreementTariffItem,
  AgreementExtraChargeItem,
  AgreementStatus,
  BankBranch,
  AgencyTypeMaster,
  ParentVendor,
  UserProfile,
  ServiceTierMaster,
  ExtraChargeMaster,
  InitiationCodeMaster,
} from '../../types';
import { deriveAgreementStatus, INITIAL_EXTRA_CHARGE_MASTERS } from '../../data/agreementData';
import { INITIAL_INITIATION_CODE_MASTERS } from '../../data/mockData';
import {
  INITIAL_SERVICE_TIER_MASTERS,
  buildNextChargeMatrixVersion,
  getActiveChargeMatrixVersion,
  getAgreementChargeMatrixVersions,
  resolveInitiationTariffKey,
} from '../../utils/tariffHelpers';

interface AgencyAgreementManagementProps {
  agreements: AgencyAgreement[];
  workflowRequests?: AgencyAgreementWorkflowRequest[];
  branches: BankBranch[];
  agencyTypes: AgencyTypeMaster[];
  serviceTiers?: ServiceTierMaster[];
  extraChargeMasters?: ExtraChargeMaster[];
  initiationCodes?: InitiationCodeMaster[];
  vendors: ParentVendor[];
  currentUser: UserProfile | null;
  onSaveAgreement: (agreement: AgencyAgreement) => void;
  onDeleteAgreement?: (agreementId: string) => void;
  onAddExtraChargeMaster?: (charge: ExtraChargeMaster) => void;
  onUpdateExtraChargeMaster?: (charge: ExtraChargeMaster) => void;
  onInitiateLifecycleWorkflow?: (
    agreement: AgencyAgreement,
    requestType: 'RENEWAL' | 'AMENDMENT',
    reason?: string
  ) => void;
  onOpenWorkflowRequest?: (requestId: string) => void;
  onNavigateToAgreementRequests?: () => void;
}

const SERVICE_TYPES = ['New', 'Subsequent', 'Desktop'];

export const AgencyAgreementManagement: React.FC<AgencyAgreementManagementProps> = ({
  agreements,
  workflowRequests = [],
  branches,
  agencyTypes,
  serviceTiers = [],
  extraChargeMasters = [],
  initiationCodes = INITIAL_INITIATION_CODE_MASTERS,
  vendors,
  currentUser,
  onSaveAgreement,
  onDeleteAgreement,
  onAddExtraChargeMaster,
  onUpdateExtraChargeMaster,
  onInitiateLifecycleWorkflow,
  onOpenWorkflowRequest,
  onNavigateToAgreementRequests,
}) => {
  // Navigation & View mode: 'LIST' | 'CREATE' | 'EDIT' | 'VIEW'
  const [viewMode, setViewMode] = useState<'LIST' | 'CREATE' | 'EDIT' | 'VIEW'>('LIST');
  const [selectedAgreement, setSelectedAgreement] = useState<AgencyAgreement | null>(null);
  const [selectedVersionNumber, setSelectedVersionNumber] = useState<number | null>(null);

  // Validation Alert Popup Modal State (short, clean, minimal alert popup)
  const [validationAlertPopup, setValidationAlertPopup] = useState<{
    title: string;
    message: string;
    type?: 'error' | 'warning' | 'info';
  } | null>(null);

  // Dynamic Service Types derived from Initiation Code Master (Requirement 1)
  const activeInitiationCodes = useMemo(() => {
    const list = initiationCodes && initiationCodes.length > 0 ? initiationCodes : INITIAL_INITIATION_CODE_MASTERS;
    return list.filter((c) => c.status === 'ACTIVE' || c.isActive === true);
  }, [initiationCodes]);

  // Search & Filters for List View
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | AgreementStatus>('ALL');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [expiryQuickFilter, setExpiryQuickFilter] = useState<
    'ALL' | 'ACTIVE' | 'EXPIRING_60' | 'EXPIRED'
  >('ALL');

  // Floating More Actions Menu State for List View
  const [openAgreementMenu, setOpenAgreementMenu] = useState<{
    agr: AgencyAgreement;
    top: number;
    left: number;
    openUpward: boolean;
  } | null>(null);

  // Trail / History Modal
  const [activeTrailModal, setActiveTrailModal] = useState<{
    title: string;
    type: 'TARIFF' | 'EXTRA';
    item: AgreementTariffItem | AgreementExtraChargeItem;
  } | null>(null);

  // In-app Delete Confirmation Modal State (replaces blocked window.confirm)
  const [agreementToDelete, setAgreementToDelete] = useState<{ id: string; agencyName: string } | null>(null);

  // Mandatory Justification Modal for Renewal / Amendment initiation
  const [lifecyclePromptModal, setLifecyclePromptModal] = useState<{
    agreement: AgencyAgreement;
    requestType: 'RENEWAL' | 'AMENDMENT';
    justification: string;
    error?: string;
  } | null>(null);

  // Active Agency Types from Agency Master (Requirement 3)
  const activeAgencyTypes = useMemo(() => {
    return agencyTypes.filter(
      (t) => t.isActive === true || (t.isActive === undefined && (t as any).status !== 'Inactive')
    );
  }, [agencyTypes]);

  // Baseline agreement snapshot for computing revision trail on save only (Requirement 1)
  const [baselineAgreement, setBaselineAgreement] = useState<AgencyAgreement | null>(null);

  // Branch multi-selection grid filter
  const [branchSearch, setBranchSearch] = useState('');
  const [branchRegionFilter, setBranchRegionFilter] = useState('ALL');

  // Auto-generate next Agreement ID
  const generateNewAgreementId = () => {
    const existingNums = agreements
      .map((a) => {
        const match = a.agreementId.match(/AGR-\d+-(\d+)/);
        return match ? parseInt(match[1], 10) : 0;
      })
      .filter((n) => !isNaN(n));
    const maxNum = existingNums.length > 0 ? Math.max(...existingNums) : 0;
    const nextSeq = String(maxNum + 1).padStart(3, '0');
    return `AGR-${new Date().getFullYear()}-${nextSeq}`;
  };

  // Blank agreement form for new record creation (Requirement 2: All fields blank)
  const createBlankAgreementForm = (): AgencyAgreement => ({
    agreementId: generateNewAgreementId(),
    agencyType: '',
    agencyTypeName: '',
    registrationNo: '',
    agencyName: '',
    agencyPrincipalName: '',
    mobileNo: '',
    emailId: '',
    contractStartDate: '',
    contractExpiryDate: '',
    status: 'Draft',
    serviceBranchCodes: [],
    serviceBranchNames: [],
    serviceGeoLimit: '' as any,
    tariffs: [],
    extraCharges: [],
    remarks: '',
  });

  // Form State
  const [formData, setFormData] = useState<AgencyAgreement>(createBlankAgreementForm);

  // Open Create Mode - all fields blank (Requirement 2)
  const handleOpenCreate = () => {
    setBaselineAgreement(null);
    setFormData(createBlankAgreementForm());
    setViewMode('CREATE');
  };

  // Open Edit Mode - capture baseline snapshot for revision auditing on save (Requirement 1)
  const handleOpenEdit = (agreement: AgencyAgreement) => {
    const liveStatus = deriveAgreementStatus(agreement.contractStartDate, agreement.contractExpiryDate);
    const deepSnapshot: AgencyAgreement = JSON.parse(JSON.stringify(agreement));
    setBaselineAgreement(deepSnapshot);
    setFormData({
      ...deepSnapshot,
      serviceBranchCodes: deepSnapshot.serviceBranchCodes || (deepSnapshot as any).mappedBranchCodes || [],
      serviceBranchNames: deepSnapshot.serviceBranchNames || [],
      tariffs: deepSnapshot.tariffs || [],
      extraCharges: deepSnapshot.extraCharges || [],
      status: liveStatus,
    });
    setViewMode('EDIT');
  };

  // Open View Mode
  const handleOpenView = (agreement: AgencyAgreement) => {
    const normalized: AgencyAgreement = {
      ...agreement,
      serviceBranchCodes: agreement.serviceBranchCodes || (agreement as any).mappedBranchCodes || [],
      serviceBranchNames: agreement.serviceBranchNames || [],
      tariffs: agreement.tariffs || [],
      extraCharges: agreement.extraCharges || [],
    };
    const activeVer = getActiveChargeMatrixVersion(normalized);
    setSelectedAgreement(normalized);
    setSelectedVersionNumber(activeVer.versionNumber);
    setViewMode('VIEW');
  };

  // When start or expiry date changes, auto-derive status
  const handleDateChange = (field: 'contractStartDate' | 'contractExpiryDate', val: string) => {
    const updated = { ...formData, [field]: val };
    const derived = deriveAgreementStatus(updated.contractStartDate, updated.contractExpiryDate);
    setFormData({
      ...updated,
      status: derived,
    });
  };

  // Quick autofill from existing Empanelled Vendor
  const handleSelectExistingVendor = (vendorId: string) => {
    if (!vendorId) return;
    const v = vendors.find((item) => item.parentVendorId === vendorId);
    if (!v) return;

    setFormData((prev) => ({
      ...prev,
      linkedVendorId: v.parentVendorId,
      agencyName: v.agencyName || prev.agencyName,
      registrationNo: v.ibbiFirmRegistration || v.corporateCin || prev.registrationNo,
      agencyPrincipalName: v.contactPerson || prev.agencyPrincipalName,
      mobileNo: v.primaryPhone || prev.mobileNo,
      emailId: v.primaryEmail || prev.emailId,
      agencyType: v.agencyType || prev.agencyType,
      agencyTypeName: v.agencyTypeName || prev.agencyTypeName,
      serviceBranchCodes:
        v.mappedBranchCodes && v.mappedBranchCodes.length > 0
          ? v.mappedBranchCodes
          : prev.serviceBranchCodes,
    }));
  };

  // Service Branch Multiple Selection Handlers
  const handleToggleBranch = (branchCode: string) => {
    setFormData((prev) => {
      const exists = prev.serviceBranchCodes.includes(branchCode);
      const nextCodes = exists
        ? prev.serviceBranchCodes.filter((c) => c !== branchCode)
        : [...prev.serviceBranchCodes, branchCode];

      const nextNames = branches
        .filter((b) => nextCodes.includes(b.branchCode))
        .map((b) => b.branchName);

      return {
        ...prev,
        serviceBranchCodes: nextCodes,
        serviceBranchNames: nextNames,
      };
    });
  };

  const handleSelectAllBranches = () => {
    const filteredCodes = filteredBranches.map((b) => b.branchCode);
    setFormData((prev) => {
      const mergedCodes = Array.from(new Set([...prev.serviceBranchCodes, ...filteredCodes]));
      const nextNames = branches
        .filter((b) => mergedCodes.includes(b.branchCode))
        .map((b) => b.branchName);

      return {
        ...prev,
        serviceBranchCodes: mergedCodes,
        serviceBranchNames: nextNames,
      };
    });
  };

  const handleClearAllBranches = () => {
    setFormData((prev) => ({
      ...prev,
      serviceBranchCodes: [],
      serviceBranchNames: [],
    }));
  };

  // Helper to determine effective agreement status (checking Inactive flag)
  const getAgreementStatus = (agr: AgencyAgreement): AgreementStatus => {
    if (agr.status === 'Inactive' || agr.isActive === false) {
      return 'Inactive';
    }
    return deriveAgreementStatus(agr.contractStartDate, agr.contractExpiryDate);
  };

  // Calendar days remaining until expiry (negative if already expired)
  const getDaysUntilExpiry = (expiryDate?: string): number | null => {
    if (!expiryDate) return null;
    const parsed = new Date(`${expiryDate}T00:00:00`);
    if (isNaN(parsed.getTime())) return null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return Math.ceil((parsed.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  };

  // Detect active in-progress Renewal or Amendment for this agreement to prevent duplicates
  const getActiveOpenLifecycleRequest = (
    agreementId?: string
  ): AgencyAgreementWorkflowRequest | null => {
    if (!agreementId) return null;
    return (
      workflowRequests.find(
        (r) =>
          r.workflowStatus === 'IN_PROGRESS' &&
          (r.requestType === 'RENEWAL' || r.requestType === 'AMENDMENT') &&
          (r.parentAgreementId === agreementId || r.generatedAgreementId === agreementId)
      ) || null
    );
  };

  // Helper to determine the selected agency / vendor object if linked
  const selectedAgencyVendor = useMemo(() => {
    if (formData.linkedVendorId) {
      return vendors.find((v) => v.parentVendorId === formData.linkedVendorId);
    }
    if (formData.agencyName) {
      return vendors.find(
        (v) => v.agencyName.trim().toLowerCase() === formData.agencyName.trim().toLowerCase()
      );
    }
    return null;
  }, [formData.linkedVendorId, formData.agencyName, vendors]);

  // Service Tiers dynamically linked with Service Tier Master - mapped to selected agency type
  const tierOptions = useMemo(() => {
    const activeTiers = (serviceTiers && serviceTiers.length > 0 ? serviceTiers : INITIAL_SERVICE_TIER_MASTERS).filter(
      (st) => st.isActive === true || (st.isActive === undefined && (st as any).status !== 'Inactive')
    );

    const targetAgencyType = (formData.agencyType || selectedAgencyVendor?.agencyType || '').trim().toUpperCase();
    const targetAgencyTypeName = (formData.agencyTypeName || '').trim().toUpperCase();

    // If an agency type is selected, strictly filter to mapped service tiers
    if (targetAgencyType) {
      let filtered = activeTiers.filter((st) => {
        const stTypeCode = (st.agencyTypeCode || '').trim().toUpperCase();
        const stTypeName = (st.agencyTypeName || '').trim().toUpperCase();
        if (stTypeCode === targetAgencyType || stTypeName === targetAgencyType) return true;
        if (targetAgencyTypeName && (stTypeCode === targetAgencyTypeName || stTypeName === targetAgencyTypeName)) return true;
        // Default fallback for legacy tiers without agencyTypeCode: compatible with VALUER
        if (!stTypeCode && !stTypeName && (targetAgencyType === 'VALUER' || targetAgencyType.includes('VAL'))) return true;
        return false;
      });

      // If the agency vendor has explicit assignedServiceTiers, prioritize those mapped tiers
      if (selectedAgencyVendor?.assignedServiceTiers && selectedAgencyVendor.assignedServiceTiers.length > 0) {
        const vendorAssigned = selectedAgencyVendor.assignedServiceTiers.map((t) => t.trim().toUpperCase());
        const agencyMapped = filtered.filter((st) =>
          vendorAssigned.some(
            (code) =>
              code === st.tierCode?.toUpperCase() ||
              code === st.tierName?.toUpperCase() ||
              st.tierCode?.toUpperCase().includes(code) ||
              code.includes(st.tierCode?.toUpperCase() || '')
          )
        );
        if (agencyMapped.length > 0) {
          filtered = agencyMapped;
        }
      }

      // Strictly return mapped tiers only (no fallback to activeTiers when agency type is chosen)
      return filtered.map((st) => ({
        value: st.tierName || st.tierCode,
        label: st.tierName,
        code: st.tierCode,
        category: st.serviceCategory,
      }));
    }

    return activeTiers.map((st) => ({
      value: st.tierName || st.tierCode,
      label: st.tierName,
      code: st.tierCode,
      category: st.serviceCategory,
    }));
  }, [serviceTiers, formData.agencyType, formData.agencyTypeName, selectedAgencyVendor]);

  // Extra Charges dynamically linked with Extra Charges & Surcharges Master - Active records only (Requirement 4)
  const effectiveExtraMasters = useMemo(() => {
    if (extraChargeMasters && extraChargeMasters.length > 0) {
      return extraChargeMasters.filter(
        (e) => e.isActive === true || (e.isActive === undefined && (e as any).status !== 'Inactive')
      );
    }
    return INITIAL_EXTRA_CHARGE_MASTERS.filter(
      (e) => e.isActive === true || (e.isActive === undefined && (e as any).status !== 'Inactive')
    );
  }, [extraChargeMasters]);

  // Extra Charges filtered strictly to agreement's selected agency type
  const applicableExtraMasters = useMemo(() => {
    const targetAgencyType = (formData.agencyType || selectedAgencyVendor?.agencyType || '').trim().toUpperCase();
    const targetAgencyTypeName = (formData.agencyTypeName || '').trim().toUpperCase();
    if (!targetAgencyType) return effectiveExtraMasters;

    const filtered = effectiveExtraMasters.filter((e) => {
      if (!e.mappedAgencyTypeCodes || e.mappedAgencyTypeCodes.length === 0) return false;
      return e.mappedAgencyTypeCodes.some((code) => {
        const c = code.trim().toUpperCase();
        return c === targetAgencyType || (targetAgencyTypeName && c === targetAgencyTypeName);
      });
    });

    // Strictly return only mapped extra charges (do not fall back to effectiveExtraMasters when agency type is chosen)
    return filtered;
  }, [effectiveExtraMasters, formData.agencyType, formData.agencyTypeName, selectedAgencyVendor]);

  // Initiation codes strictly mapped to agreement's selected agencyType
  const applicableInitiationCodes = useMemo(() => {
    const selectedTypeClean = (formData.agencyType || selectedAgencyVendor?.agencyType || '').trim().toUpperCase();
    const selectedTypeNameClean = (formData.agencyTypeName || '').trim().toUpperCase();
    if (!selectedTypeClean) return activeInitiationCodes;

    const filtered = activeInitiationCodes.filter((ic) => {
      const code = (ic.agencyTypeCode || '').trim().toUpperCase();
      const name = (ic.agencyTypeName || '').trim().toUpperCase();
      if (code === selectedTypeClean || name === selectedTypeClean) return true;
      if (selectedTypeNameClean && (code === selectedTypeNameClean || name === selectedTypeNameClean)) return true;
      // Backward compatibility for existing records where agencyTypeCode is not explicitly defined yet
      if (!code && !name && (selectedTypeClean === 'VALUER' || selectedTypeClean.includes('VAL'))) return true;
      return false;
    });
    return filtered;
  }, [activeInitiationCodes, formData.agencyType, formData.agencyTypeName, selectedAgencyVendor]);

  const effectiveServiceTypes = useMemo(() => {
    if (applicableInitiationCodes.length > 0) {
      const types = applicableInitiationCodes.map((c) => resolveInitiationTariffKey(c) || c.name || c.code);
      return Array.from(new Set(types));
    }
    return SERVICE_TYPES;
  }, [applicableInitiationCodes]);

  // Toggle agreement Active / Inactive flag
  const handleToggleAgreementStatus = (agr: AgencyAgreement) => {
    const isCurrentlyInactive = agr.status === 'Inactive' || agr.isActive === false;
    const newStatus: AgreementStatus = isCurrentlyInactive
      ? deriveAgreementStatus(agr.contractStartDate, agr.contractExpiryDate)
      : 'Inactive';

    const updated: AgencyAgreement = {
      ...agr,
      status: newStatus,
      isActive: isCurrentlyInactive,
      updatedAt: new Date().toISOString().split('T')[0],
      updatedBy: currentUser?.name || 'Bank Admin',
    };
    onSaveAgreement(updated);
  };

  // Tariff rate row operations with duplicate combination prevention (using effectiveServiceTypes)
  const handleAddTariffRow = () => {
    if (tierOptions.length === 0) {
      setValidationAlertPopup({
        title: 'Validation Alert',
        message: `No active service tiers are mapped to agency type "${formData.agencyTypeName || formData.agencyType || 'selected type'}".`,
        type: 'warning',
      });
      return;
    }
    const existingPairs = new Set(
      formData.tariffs.map((t) => `${t.serviceTier}___${t.serviceType}`)
    );
    let nextTier = '';
    let nextType = '';

    for (const tOpt of tierOptions) {
      for (const stype of effectiveServiceTypes) {
        if (!existingPairs.has(`${tOpt.value}___${stype}`)) {
          nextTier = tOpt.value;
          nextType = stype;
          break;
        }
      }
      if (nextTier) break;
    }

    if (!nextTier || !nextType) {
      // Pick first active tier if available, check uniqueness
      nextTier = tierOptions[0]?.value || '';
      nextType = effectiveServiceTypes[0] || 'New';
      const isDuplicate = formData.tariffs.some(
        (t) => t.serviceTier === nextTier && t.serviceType === nextType
      );
      if (isDuplicate) {
        setValidationAlertPopup({
          title: 'Duplicate Combination',
          message: 'All available combinations of active Service Tiers and Initiation Codes from the Master have already been added to this agreement.',
          type: 'warning',
        });
        return;
      }
    }

    const newTariff: AgreementTariffItem = {
      id: `TRF-${Date.now()}-${formData.tariffs.length + 1}`,
      serviceTier: nextTier,
      serviceType: nextType,
      charge: 5000,
      applicableFrom: formData.contractStartDate || new Date().toISOString().split('T')[0],
      status: 'Active',
      isActive: true,
      trail: [],
    };
    setFormData((prev) => ({
      ...prev,
      tariffs: [...prev.tariffs, newTariff],
    }));
  };

  // Toggle individual tariff rate Active / Inactive
  const handleToggleTariffStatus = (tariffId: string) => {
    setFormData((prev) => ({
      ...prev,
      tariffs: prev.tariffs.map((t) => {
        if (t.id === tariffId) {
          const isCurrentlyInactive = t.status === 'Inactive' || t.isActive === false;
          return {
            ...t,
            status: isCurrentlyInactive ? 'Active' : 'Inactive',
            isActive: isCurrentlyInactive,
          };
        }
        return t;
      }),
    }));
  };

  const handleRemoveTariffRow = (tariffId: string) => {
    setFormData((prev) => ({
      ...prev,
      tariffs: prev.tariffs.filter((t) => t.id !== tariffId),
    }));
  };

  const handleUpdateTariffField = (
    tariffId: string,
    field: keyof AgreementTariffItem,
    value: any
  ) => {
    // Check for duplicate combination when changing tier or type
    if (field === 'serviceTier' || field === 'serviceType') {
      const currentItem = formData.tariffs.find((t) => t.id === tariffId);
      if (currentItem) {
        const candidateTier = field === 'serviceTier' ? value : currentItem.serviceTier;
        const candidateType = field === 'serviceType' ? value : currentItem.serviceType;
        const isDuplicate = formData.tariffs.some(
          (t) => t.id !== tariffId && t.serviceTier === candidateTier && t.serviceType === candidateType
        );
        if (isDuplicate) {
          const matchedInit = activeInitiationCodes.find(
            (ic) => (resolveInitiationTariffKey(ic) || ic.name || ic.code) === candidateType
          );
          const initDisplayName = matchedInit?.name || candidateType;
          setValidationAlertPopup({
            title: 'Duplicate Combination',
            message: `The combination of Service Tier "${candidateTier}" and Initiation Code "${initDisplayName}" already exists in the tariff schedule. Duplicate combinations are not allowed.`,
            type: 'error',
          });
          return;
        }
      }
    }

    // Requirement 1: Audit trail updates only after saving the record, NOT on keystroke
    setFormData((prev) => {
      const updatedTariffs = prev.tariffs.map((t) => {
        if (t.id === tariffId) {
          return {
            ...t,
            [field]: field === 'charge' ? (Number(value) || 0) : value,
          };
        }
        return t;
      });
      return { ...prev, tariffs: updatedTariffs };
    });
  };

  // Extra Charges row operations linked with Master (strictly filtered by mapped agency type)
  const handleAddExtraChargeRow = () => {
    if (applicableExtraMasters.length === 0) {
      setValidationAlertPopup({
        title: 'Validation Alert',
        message: `No active extra charge items are mapped to agency type "${formData.agencyTypeName || formData.agencyType || 'selected type'}".`,
        type: 'warning',
      });
      return;
    }
    const firstMaster = applicableExtraMasters[0];
    const newExtra: AgreementExtraChargeItem = {
      id: `EXT-${Date.now()}-${formData.extraCharges.length + 1}`,
      chargeType: firstMaster.chargeCode,
      charge: firstMaster.defaultAmount,
      applicableFrom: formData.contractStartDate || new Date().toISOString().split('T')[0],
      notes: firstMaster.description || firstMaster.chargeName,
      status: 'Active',
      isActive: true,
      trail: [],
    };
    setFormData((prev) => ({
      ...prev,
      extraCharges: [...prev.extraCharges, newExtra],
    }));
  };

  // Toggle individual extra charge Active / Inactive
  const handleToggleExtraChargeStatus = (extraId: string) => {
    setFormData((prev) => ({
      ...prev,
      extraCharges: prev.extraCharges.map((e) => {
        if (e.id === extraId) {
          const isCurrentlyInactive = e.status === 'Inactive' || e.isActive === false;
          return {
            ...e,
            status: isCurrentlyInactive ? 'Active' : 'Inactive',
            isActive: isCurrentlyInactive,
          };
        }
        return e;
      }),
    }));
  };

  const handleRemoveExtraChargeRow = (extraId: string) => {
    setFormData((prev) => ({
      ...prev,
      extraCharges: prev.extraCharges.filter((e) => e.id !== extraId),
    }));
  };

  const handleUpdateExtraChargeField = (
    extraId: string,
    field: keyof AgreementExtraChargeItem,
    value: any
  ) => {
    // Requirement 1: Audit trail updates only after saving the record, NOT on keystroke
    setFormData((prev) => {
      const updatedExtra = prev.extraCharges.map((e) => {
        if (e.id === extraId) {
          // If changing chargeType, auto-fill default rate and notes from master if appropriate
          if (field === 'chargeType') {
            const prevMaster = effectiveExtraMasters.find((m) => m.chargeCode === e.chargeType);
            const matchedMaster = effectiveExtraMasters.find((m) => m.chargeCode === value);
            const notesWasDefault =
              !e.notes ||
              e.notes === prevMaster?.description ||
              e.notes === prevMaster?.chargeName;
            return {
              ...e,
              chargeType: value,
              charge: matchedMaster?.defaultAmount ?? e.charge,
              notes: notesWasDefault
                ? matchedMaster?.description || matchedMaster?.chargeName || ''
                : e.notes,
            };
          }
          return {
            ...e,
            [field]: field === 'charge' ? (Number(value) || 0) : value,
          };
        }
        return e;
      });
      return { ...prev, extraCharges: updatedExtra };
    });
  };

  // Form Submission
  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.agreementId.trim()) {
      setValidationAlertPopup({
        title: 'Validation Alert',
        message: 'Agreement ID is required.',
        type: 'error',
      });
      return;
    }
    if (!formData.agencyType) {
      setValidationAlertPopup({
        title: 'Validation Alert',
        message: 'Please select an Agency Type from Agency Master.',
        type: 'error',
      });
      return;
    }
    if (!formData.agencyName.trim()) {
      setValidationAlertPopup({
        title: 'Validation Alert',
        message: 'Agency Name is required.',
        type: 'error',
      });
      return;
    }
    if (!formData.registrationNo?.trim()) {
      setValidationAlertPopup({
        title: 'Validation Alert',
        message: 'Registration No / IBBI No is required.',
        type: 'error',
      });
      return;
    }
    if (!formData.contractStartDate || !formData.contractExpiryDate) {
      setValidationAlertPopup({
        title: 'Validation Alert',
        message: 'Contract Start Date and Expiry Date are required.',
        type: 'error',
      });
      return;
    }
    if (formData.serviceBranchCodes.length === 0) {
      setValidationAlertPopup({
        title: 'Validation Alert',
        message: 'Please select at least one Service Branch from Branch Master.',
        type: 'error',
      });
      return;
    }
    if (formData.tariffs.length === 0) {
      setValidationAlertPopup({
        title: 'Validation Alert',
        message: 'Please add at least one rate under Charges & Tariff Schedule.',
        type: 'error',
      });
      return;
    }

    // Validate uniqueness of tariff combinations
    const tariffCombinations = new Set<string>();
    for (const t of formData.tariffs) {
      const key = `${t.serviceTier}___${t.serviceType}`;
      if (tariffCombinations.has(key)) {
        const matchedInit = activeInitiationCodes.find(
          (ic) => (ic.serviceType || ic.name || ic.code) === t.serviceType
        );
        const initDisplayName = matchedInit?.name || t.serviceType;
        setValidationAlertPopup({
          title: 'Duplicate Combination',
          message: `Duplicate tariff combination detected: "${t.serviceTier} - ${initDisplayName}". Each combination of service tier and initiation code must be unique.`,
          type: 'error',
        });
        return;
      }
      tariffCombinations.add(key);
    }

    // Requirement 1: Compute revision audit trail on save only
    const finalTariffs = formData.tariffs.map((t, idx) => {
      if (baselineAgreement) {
        const baseTariff =
          baselineAgreement.tariffs?.find((bt) => bt.id === t.id) ||
          baselineAgreement.tariffs?.find(
            (bt) => bt.serviceTier === t.serviceTier && bt.serviceType === t.serviceType
          );

        if (baseTariff && Number(baseTariff.charge) !== Number(t.charge)) {
          const newTrailItem = {
            id: `TRL-${Date.now()}-${idx}-${Math.random().toString(36).substring(2, 6)}`,
            previousCharge: Number(baseTariff.charge),
            newCharge: Number(t.charge),
            effectiveFrom: t.applicableFrom || new Date().toISOString().split('T')[0],
            changedAt: new Date().toLocaleString(),
            changedBy: currentUser?.name || 'Authorized Bank Officer',
            reason: `Rate revised from ₹${Number(baseTariff.charge).toLocaleString('en-IN')} to ₹${Number(t.charge).toLocaleString('en-IN')}`,
          };
          return {
            ...t,
            trail: [newTrailItem, ...(baseTariff.trail || [])],
          };
        }
      }
      return t;
    });

    const finalExtraCharges = formData.extraCharges.map((extraItem, idx) => {
      if (baselineAgreement) {
        const baseExtra =
          baselineAgreement.extraCharges?.find((be) => be.id === extraItem.id) ||
          baselineAgreement.extraCharges?.find((be) => be.chargeType === extraItem.chargeType);

        if (baseExtra && Number(baseExtra.charge) !== Number(extraItem.charge)) {
          const newTrailItem = {
            id: `EXT-TRL-${Date.now()}-${idx}-${Math.random().toString(36).substring(2, 6)}`,
            previousCharge: Number(baseExtra.charge),
            newCharge: Number(extraItem.charge),
            effectiveFrom: extraItem.applicableFrom || new Date().toISOString().split('T')[0],
            changedAt: new Date().toLocaleString(),
            changedBy: currentUser?.name || 'Authorized Bank Officer',
            reason: `Extra fee revised from ₹${Number(baseExtra.charge)} to ₹${Number(extraItem.charge)}`,
          };
          return {
            ...extraItem,
            trail: [newTrailItem, ...(baseExtra.trail || [])],
          };
        }
      }
      return extraItem;
    });

    const liveStatus = formData.status === 'Inactive' || formData.isActive === false
      ? 'Inactive'
      : deriveAgreementStatus(formData.contractStartDate, formData.contractExpiryDate);
    const matchedType = activeAgencyTypes.find((t) => t.typeCode === formData.agencyType);
    const todayIso = new Date().toISOString().split('T')[0];
    const actorName = currentUser?.name || 'Bank Admin';

    // Version-controlled Charge Matrix snapshot on Create or commercial Amendment
    const hasCommercialChanges = !baselineAgreement
      ? true
      : JSON.stringify(
          (baselineAgreement.tariffs || []).map((t) => ({
            tier: t.serviceTier,
            type: t.serviceType,
            charge: Number(t.charge),
            from: t.applicableFrom,
            status: t.status || (t.isActive === false ? 'Inactive' : 'Active'),
          }))
        ) !==
          JSON.stringify(
            finalTariffs.map((t) => ({
              tier: t.serviceTier,
              type: t.serviceType,
              charge: Number(t.charge),
              from: t.applicableFrom,
              status: t.status || (t.isActive === false ? 'Inactive' : 'Active'),
            }))
          ) ||
        JSON.stringify(
          (baselineAgreement.extraCharges || []).map((e) => ({
            type: e.chargeType,
            charge: Number(e.charge),
            from: e.applicableFrom,
            status: e.status || (e.isActive === false ? 'Inactive' : 'Active'),
          }))
        ) !==
          JSON.stringify(
            finalExtraCharges.map((e) => ({
              type: e.chargeType,
              charge: Number(e.charge),
              from: e.applicableFrom,
              status: e.status || (e.isActive === false ? 'Inactive' : 'Active'),
            }))
          ) ||
        baselineAgreement.contractStartDate !== formData.contractStartDate ||
        baselineAgreement.contractExpiryDate !== formData.contractExpiryDate ||
        String(baselineAgreement.serviceGeoLimit || '') !== String(formData.serviceGeoLimit || '') ||
        JSON.stringify(baselineAgreement.serviceBranchCodes || []) !==
          JSON.stringify(formData.serviceBranchCodes || []);

    const existingVersions = baselineAgreement
      ? getAgreementChargeMatrixVersions(baselineAgreement)
      : [];
    const activeExistingVer = baselineAgreement
      ? getActiveChargeMatrixVersion(baselineAgreement)
      : null;

    let savedTariffs = finalTariffs;
    let savedExtraCharges = finalExtraCharges;
    let versionNumber = activeExistingVer?.versionNumber || 1;
    let versionLabel = activeExistingVer?.versionLabel || `v${versionNumber}.0`;
    let chargeMatrixVersions = existingVersions;
    let lastChangeType = baselineAgreement?.lastChangeType || 'NEW';

    if (hasCommercialChanges) {
      const changeType = baselineAgreement ? 'AMENDMENT' : 'NEW';
      const versioned = buildNextChargeMatrixVersion({
        existingAgreement: baselineAgreement || undefined,
        changeType,
        contractStartDate: formData.contractStartDate,
        contractExpiryDate: formData.contractExpiryDate,
        effectiveFrom: formData.contractStartDate || todayIso,
        serviceGeoLimit: formData.serviceGeoLimit,
        serviceBranchCodes: [...formData.serviceBranchCodes],
        serviceBranchNames: [...(formData.serviceBranchNames || [])],
        tariffs: finalTariffs,
        extraCharges: finalExtraCharges,
        approvedBy: actorName,
        remarks: baselineAgreement
          ? `Charge matrix / commercial terms amended directly by ${actorName}`
          : `Initial agreement charge matrix registered by ${actorName}`,
      });
      savedTariffs = versioned.stampedTariffs;
      savedExtraCharges = versioned.stampedExtraCharges;
      versionNumber = versioned.versionNumber;
      versionLabel = versioned.versionLabel;
      chargeMatrixVersions = versioned.chargeMatrixVersions;
      lastChangeType = changeType;
    }

    const savedRecord: AgencyAgreement = {
      ...formData,
      tariffs: savedTariffs,
      extraCharges: savedExtraCharges,
      currentVersion: versionNumber,
      currentVersionLabel: versionLabel,
      lastChangeType,
      chargeMatrixVersions,
      status: liveStatus,
      isActive: liveStatus !== 'Inactive',
      agencyTypeName: matchedType?.typeName || formData.agencyTypeName || formData.agencyType,
      updatedAt: todayIso,
      updatedBy: actorName,
      createdAt: formData.createdAt || todayIso,
      createdBy: formData.createdBy || actorName,
    };

    onSaveAgreement(savedRecord);
    setBaselineAgreement(null);
    setViewMode('LIST');
  };

  // Branch multi-selection filtered list
  const filteredBranches = useMemo(() => {
    return branches.filter((b) => {
      const matchSearch =
        !branchSearch ||
        b.branchName.toLowerCase().includes(branchSearch.toLowerCase()) ||
        b.branchCode.toLowerCase().includes(branchSearch.toLowerCase()) ||
        b.city.toLowerCase().includes(branchSearch.toLowerCase());
      const matchRegion =
        branchRegionFilter === 'ALL' || b.region === branchRegionFilter;
      return matchSearch && matchRegion;
    });
  }, [branches, branchSearch, branchRegionFilter]);

  const uniqueBranchRegions = useMemo(() => {
    const set = new Set<string>();
    branches.forEach((b) => {
      if (b.region) set.add(b.region);
    });
    return Array.from(set);
  }, [branches]);

  // Proactive expiry & renewal queue stats
  const expiryStats = useMemo(() => {
    let activeCount = 0;
    let expiring30Count = 0;
    let expiring60Count = 0;
    let expiredCount = 0;

    (agreements || []).forEach((agr) => {
      if (!agr) return;
      const st = getAgreementStatus(agr);
      if (st === 'Active' || st === 'Expiring Soon') activeCount += 1;
      if (st === 'Expired') {
        expiredCount += 1;
        return;
      }
      if (st === 'Inactive') return;
      const days = getDaysUntilExpiry(agr.contractExpiryDate);
      if (days !== null && days >= 0 && days <= 60) {
        expiring60Count += 1;
        if (days <= 30) expiring30Count += 1;
      }
    });

    return {
      total: (agreements || []).length,
      activeCount,
      expiring30Count,
      expiring60Count,
      expiredCount,
    };
  }, [agreements]);

  // Filtered Agreements for List View
  const filteredAgreements = useMemo(() => {
    return (agreements || []).filter((agr) => {
      if (!agr) return false;
      const currentStatus = getAgreementStatus(agr);
      const daysLeft = getDaysUntilExpiry(agr.contractExpiryDate);

      if (expiryQuickFilter === 'ACTIVE' && currentStatus !== 'Active' && currentStatus !== 'Expiring Soon') {
        return false;
      }
      if (
        expiryQuickFilter === 'EXPIRING_60' &&
        (currentStatus === 'Inactive' ||
          currentStatus === 'Expired' ||
          daysLeft === null ||
          daysLeft < 0 ||
          daysLeft > 60)
      ) {
        return false;
      }
      if (expiryQuickFilter === 'EXPIRED' && currentStatus !== 'Expired') {
        return false;
      }

      const matchesSearch =
        !searchQuery ||
        (agr.agreementId || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (agr.agencyName || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (agr.agencyPrincipalName || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (agr.registrationNo || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (agr.serviceBranchCodes || []).some((bc) => (bc || '').toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesStatus =
        statusFilter === 'ALL' || currentStatus === statusFilter;

      const matchesType =
        typeFilter === 'ALL' || agr.agencyType === typeFilter;

      return matchesSearch && matchesStatus && matchesType;
    });
  }, [agreements, searchQuery, statusFilter, typeFilter, expiryQuickFilter]);

  // Status Badge Helper (clean single-line semantic badge matching Valuation & Invoices)
  const renderStatusBadge = (status: AgreementStatus) => {
    switch (status) {
      case 'Active':
        return (
          <span className="inline-block text-[10px] font-bold px-2.5 py-0.5 rounded-full border bg-emerald-50 text-emerald-700 border-emerald-200 whitespace-nowrap">
            Active
          </span>
        );
      case 'Inactive':
        return (
          <span className="inline-block text-[10px] font-bold px-2.5 py-0.5 rounded-full border bg-slate-100 text-slate-600 border-slate-200 whitespace-nowrap">
            Inactive
          </span>
        );
      case 'Expiring Soon':
        return (
          <span className="inline-block text-[10px] font-bold px-2.5 py-0.5 rounded-full border bg-amber-50 text-amber-800 border-amber-200 whitespace-nowrap">
            Expiring Soon (&le;30d)
          </span>
        );
      case 'Expired':
        return (
          <span className="inline-block text-[10px] font-bold px-2.5 py-0.5 rounded-full border bg-rose-50 text-rose-700 border-rose-200 whitespace-nowrap">
            Expired
          </span>
        );
      case 'Pending Effective':
        return (
          <span className="inline-block text-[10px] font-bold px-2.5 py-0.5 rounded-full border bg-blue-50 text-blue-700 border-blue-200 whitespace-nowrap">
            Pending Effective
          </span>
        );
      default:
        return (
          <span className="inline-block text-[10px] font-bold px-2.5 py-0.5 rounded-full border bg-slate-100 text-slate-600 border-slate-200 whitespace-nowrap">
            Draft
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* ---------------------------------------------------- */}
      {/* 1. MINIMAL PAGE HEADER                               */}
      {/* ---------------------------------------------------- */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-slate-900 tracking-tight">
            Agreement Register
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Active agency contracts, validity tracking, and workflow-governed Charges Matrix versions
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {viewMode !== 'LIST' ? (
            <button
              type="button"
              onClick={() => setViewMode('LIST')}
              className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-50 border border-slate-200 inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>All Agreements</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                if (onNavigateToAgreementRequests) {
                  onNavigateToAgreementRequests();
                }
              }}
              className="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Agreement Request</span>
            </button>
          )}
        </div>
      </div>

      {/* ---------------------------------------------------- */}
      {/* 2. LIST VIEW: Separate Search/Filter Card + Grid     */}
      {/* ---------------------------------------------------- */}
      {viewMode === 'LIST' && (
        <div className="space-y-4">
          {/* Proactive Expiry Alert Banner */}
          {(expiryStats.expiring60Count > 0 || expiryStats.expiredCount > 0) && (
            <div className="bg-amber-50/60 border border-amber-200/80 rounded-xl px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-center gap-2 text-xs text-amber-950">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>
                  <span className="font-semibold">Renewal Attention:</span>{' '}
                  {expiryStats.expiring60Count > 0 && (
                    <>
                      <span className="font-semibold tabular-nums">{expiryStats.expiring60Count}</span> agreement
                      {expiryStats.expiring60Count === 1 ? '' : 's'} expiring within 60 days
                      {expiryStats.expiring30Count > 0
                        ? ` (${expiryStats.expiring30Count} within 30 days)`
                        : ''}
                    </>
                  )}
                  {expiryStats.expiring60Count > 0 && expiryStats.expiredCount > 0 ? ' · ' : ''}
                  {expiryStats.expiredCount > 0 && (
                    <>
                      <span className="font-semibold text-rose-700 tabular-nums">{expiryStats.expiredCount}</span>{' '}
                      expired
                    </>
                  )}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {expiryStats.expiring60Count > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setStatusFilter('ALL');
                      setExpiryQuickFilter('EXPIRING_60');
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white hover:bg-amber-50 text-amber-900 border border-amber-300 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span>Review Expiring ({expiryStats.expiring60Count})</span>
                  </button>
                )}
                {expiryStats.expiredCount > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setStatusFilter('ALL');
                      setExpiryQuickFilter('EXPIRED');
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span>Expired ({expiryStats.expiredCount})</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Separate Search & Filter Bar */}
          <div className="bg-white p-3.5 rounded-xl border border-slate-200 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              {/* Quick Expiry Queue Tabs */}
              <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 flex-wrap">
                <button
                  type="button"
                  onClick={() => setExpiryQuickFilter('ALL')}
                  className={`px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                    expiryQuickFilter === 'ALL'
                      ? 'bg-white text-slate-900 shadow-2xs font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  All ({expiryStats.total})
                </button>
                <button
                  type="button"
                  onClick={() => setExpiryQuickFilter('ACTIVE')}
                  className={`px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                    expiryQuickFilter === 'ACTIVE'
                      ? 'bg-white text-slate-900 shadow-2xs font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Active ({expiryStats.activeCount})
                </button>
                <button
                  type="button"
                  onClick={() => setExpiryQuickFilter('EXPIRING_60')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                    expiryQuickFilter === 'EXPIRING_60'
                      ? 'bg-white text-amber-800 shadow-2xs font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>Expiring &le; 60d ({expiryStats.expiring60Count})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setExpiryQuickFilter('EXPIRED')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                    expiryQuickFilter === 'EXPIRED'
                      ? 'bg-white text-rose-700 shadow-2xs font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>Expired ({expiryStats.expiredCount})</span>
                </button>
              </div>

              <div className="flex items-center gap-2.5 flex-wrap">
                <div className="relative w-64">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="Search ID, agency, principal..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-8 pr-7 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-blue-500 bg-slate-50 focus:bg-white transition-colors"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                      title="Clear search"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Status Filter */}
                <select
                  aria-label="Filter by status"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as any)}
                  className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white text-slate-700 font-medium focus:outline-hidden focus:ring-1 focus:ring-blue-500 cursor-pointer"
                >
                  <option value="ALL">All Statuses</option>
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                  <option value="Expiring Soon">Expiring Soon</option>
                  <option value="Expired">Expired</option>
                  <option value="Pending Effective">Pending Effective</option>
                </select>

                {/* Agency Type Filter */}
                <select
                  aria-label="Filter by agency type"
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                  className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white text-slate-700 font-medium focus:outline-hidden focus:ring-1 focus:ring-blue-500 cursor-pointer"
                >
                  <option value="ALL">All Agency Types</option>
                  {activeAgencyTypes.map((t) => (
                    <option key={t.typeCode} value={t.typeCode}>
                      {t.typeName}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Unified Single-Row Data Grid Card */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50/90 text-[11px] font-semibold text-slate-500 uppercase tracking-wider border-b border-slate-200 whitespace-nowrap">
                    <th className="py-2.5 px-3">Agreement ID</th>
                    <th className="py-2.5 px-3">Agency Name</th>
                    <th className="py-2.5 px-3">Agency Type</th>
                    <th className="py-2.5 px-3">Principal</th>
                    <th className="py-2.5 px-3">Validity Period</th>
                    <th className="py-2.5 px-3 text-center">Branches</th>
                    <th className="py-2.5 px-3 text-center">Status</th>
                    <th className="py-2.5 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredAgreements.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-slate-400">
                        No agency agreements found matching the selected filter criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredAgreements.map((agr) => {
                      const derived = getAgreementStatus(agr);
                      const daysLeft = getDaysUntilExpiry(agr.contractExpiryDate);
                      const openLifecycleReq = getActiveOpenLifecycleRequest(agr.agreementId);
                      const isRenewalPriority =
                        derived !== 'Inactive' &&
                        (derived === 'Expired' || (daysLeft !== null && daysLeft <= 60));
                      const bCodes = agr.serviceBranchCodes || (agr as any).mappedBranchCodes || [];
                      const bNames = agr.serviceBranchNames || [];
                      const branchTooltip =
                        bNames.length > 0
                          ? bNames.join(', ')
                          : bCodes.length > 0
                          ? bCodes.join(', ')
                          : 'No branches mapped';
                      const isMenuOpen = openAgreementMenu?.agr.agreementId === agr.agreementId;

                      return (
                        <tr
                          key={agr.agreementId}
                          className={`hover:bg-slate-50/80 transition-colors whitespace-nowrap ${
                            derived === 'Expired'
                              ? 'bg-rose-50/25'
                              : isRenewalPriority
                              ? 'bg-amber-50/25'
                              : ''
                          }`}
                        >
                          {/* Agreement ID & Active Matrix Version */}
                          <td className="py-2.5 px-3">
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleOpenView(agr)}
                                className="font-mono font-bold text-blue-700 hover:text-blue-900 hover:underline cursor-pointer focus:outline-hidden"
                                title="View full agreement summary & charge matrix versions"
                              >
                                {agr.agreementId}
                              </button>
                              <span
                                className="font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200"
                                title={`Active Charge Matrix Version (${getAgreementChargeMatrixVersions(agr).length} total version${getAgreementChargeMatrixVersions(agr).length === 1 ? '' : 's'})`}
                              >
                                {getActiveChargeMatrixVersion(agr).versionLabel}
                              </span>
                            </div>
                          </td>

                          {/* Agency Name */}
                          <td className="py-2.5 px-3">
                            <div
                              className="font-semibold text-slate-900 max-w-[200px] truncate"
                              title={agr.agencyName}
                            >
                              {agr.agencyName}
                            </div>
                          </td>

                          {/* Agency Type (Unboxed clean text) */}
                          <td className="py-2.5 px-3 text-slate-600">
                            {agr.agencyTypeName || agr.agencyType}
                          </td>

                          {/* Principal */}
                          <td className="py-2.5 px-3 text-slate-700">
                            {agr.agencyPrincipalName || '—'}
                          </td>

                          {/* Validity Period with proactive remaining days indicator */}
                          <td className="py-2.5 px-3 text-slate-600 tabular-nums">
                            <span>
                              {agr.contractStartDate}{' '}
                              <span className="text-slate-400">to</span> {agr.contractExpiryDate}
                            </span>
                            {derived !== 'Inactive' && daysLeft !== null && daysLeft <= 60 && (
                              <span
                                className={`ml-1.5 text-[10px] font-semibold ${
                                  daysLeft < 0 ? 'text-rose-600' : 'text-amber-700'
                                }`}
                              >
                                {daysLeft < 0
                                  ? `(${Math.abs(daysLeft)}d overdue)`
                                  : `(${daysLeft}d left)`}
                              </span>
                            )}
                          </td>

                          {/* Service Branches */}
                          <td className="py-2.5 px-3 text-center">
                            <span
                              className="text-slate-600 font-medium tabular-nums"
                              title={branchTooltip}
                            >
                              {bCodes.length} {bCodes.length === 1 ? 'Branch' : 'Branches'}
                            </span>
                          </td>

                          {/* Status */}
                          <td className="py-2.5 px-3 text-center">
                            {renderStatusBadge(derived)}
                          </td>

                          {/* Actions: 1-Click Renew / Open Request + More Dropdown */}
                          <td className="py-2.5 px-3 text-right">
                            <div className="inline-flex items-center justify-end gap-1.5">
                              {openLifecycleReq && onOpenWorkflowRequest ? (
                                <button
                                  type="button"
                                  onClick={() => onOpenWorkflowRequest(openLifecycleReq.requestId)}
                                  className="px-2 py-1 text-[11px] font-semibold rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 inline-flex items-center gap-1 transition-colors cursor-pointer"
                                  title={`Open in-progress ${openLifecycleReq.requestType === 'RENEWAL' ? 'Renewal' : 'Amendment'} (${openLifecycleReq.requestId})`}
                                >
                                  <span>
                                    {openLifecycleReq.requestType === 'RENEWAL'
                                      ? 'Renewal Open'
                                      : 'Amend Open'}
                                  </span>
                                  <ArrowRight className="w-3 h-3" />
                                </button>
                              ) : isRenewalPriority && onInitiateLifecycleWorkflow ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setLifecyclePromptModal({
                                      agreement: agr,
                                      requestType: 'RENEWAL',
                                      justification: '',
                                    })
                                  }
                                  className="px-2.5 py-1 text-[11px] font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white inline-flex items-center gap-1 transition-colors cursor-pointer"
                                  title="Initiate 1-click agreement renewal"
                                >
                                  <RefreshCw className="w-3 h-3" />
                                  <span>Renew</span>
                                </button>
                              ) : null}

                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (isMenuOpen) {
                                    setOpenAgreementMenu(null);
                                    return;
                                  }
                                  const rect = e.currentTarget.getBoundingClientRect();
                                  const openUpward = window.innerHeight - rect.bottom < 200;
                                  setOpenAgreementMenu({
                                    agr,
                                    top: openUpward ? rect.top - 4 : rect.bottom + 4,
                                    left: Math.min(rect.right - 208, window.innerWidth - 220),
                                    openUpward,
                                  });
                                }}
                                className={`px-2.5 py-1 text-xs font-semibold rounded-lg border inline-flex items-center gap-1 transition-colors cursor-pointer ${
                                  isMenuOpen
                                    ? 'bg-slate-200 border-slate-300 text-slate-900'
                                    : 'bg-white hover:bg-slate-100 border-slate-200 text-slate-700'
                                }`}
                                title="More Actions"
                              >
                                <span>More</span>
                                <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Floating More Actions Menu */}
          {openAgreementMenu && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setOpenAgreementMenu(null)}
              />
              <div
                style={{
                  top: openAgreementMenu.top,
                  left: openAgreementMenu.left,
                  transform: openAgreementMenu.openUpward ? 'translateY(-100%)' : 'none',
                }}
                className="fixed w-48 bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 z-50 text-left animate-in fade-in zoom-in-95 duration-100"
              >
                <button
                  type="button"
                  onClick={() => {
                    handleOpenView(openAgreementMenu.agr);
                    setOpenAgreementMenu(null);
                  }}
                  className="w-full text-left px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5 text-blue-600" />
                  <span>View Summary</span>
                </button>

                {onInitiateLifecycleWorkflow && (() => {
                  const openReq = getActiveOpenLifecycleRequest(openAgreementMenu.agr.agreementId);
                  if (openReq) {
                    return (
                      <>
                        <div className="my-1 border-t border-slate-100" />
                        <button
                          type="button"
                          onClick={() => {
                            onOpenWorkflowRequest?.(openReq.requestId);
                            setOpenAgreementMenu(null);
                          }}
                          className="w-full text-left px-3.5 py-2 text-xs font-semibold text-amber-800 bg-amber-50/70 hover:bg-amber-100/80 flex items-center gap-2 cursor-pointer"
                        >
                          <ArrowRight className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                          <span className="truncate">
                            Open {openReq.requestType === 'RENEWAL' ? 'Renewal' : 'Amend'} (
                            {openReq.requestId})
                          </span>
                        </button>
                        <div className="my-1 border-t border-slate-100" />
                      </>
                    );
                  }
                  return (
                    <>
                      <div className="my-1 border-t border-slate-100" />
                      <button
                        type="button"
                        onClick={() => {
                          setLifecyclePromptModal({
                            agreement: openAgreementMenu.agr,
                            requestType: 'RENEWAL',
                            justification: '',
                          });
                          setOpenAgreementMenu(null);
                        }}
                        className="w-full text-left px-3.5 py-2 text-xs font-medium text-emerald-700 hover:bg-emerald-50 flex items-center gap-2 cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Renew Agreement</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setLifecyclePromptModal({
                            agreement: openAgreementMenu.agr,
                            requestType: 'AMENDMENT',
                            justification: '',
                          });
                          setOpenAgreementMenu(null);
                        }}
                        className="w-full text-left px-3.5 py-2 text-xs font-medium text-indigo-700 hover:bg-indigo-50 flex items-center gap-2 cursor-pointer"
                      >
                        <Layers className="w-3.5 h-3.5 text-indigo-600" />
                        <span>Amend Agreement</span>
                      </button>
                      <div className="my-1 border-t border-slate-100" />
                    </>
                  );
                })()}

                <button
                  type="button"
                  onClick={() => {
                    handleToggleAgreementStatus(openAgreementMenu.agr);
                    setOpenAgreementMenu(null);
                  }}
                  className="w-full text-left px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                >
                  {getAgreementStatus(openAgreementMenu.agr) === 'Inactive' ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Mark Active</span>
                    </>
                  ) : (
                    <>
                      <AlertCircle className="w-3.5 h-3.5 text-slate-500" />
                      <span>Mark Inactive</span>
                    </>
                  )}
                </button>

                {onDeleteAgreement && (
                  <>
                    <div className="my-1 border-t border-slate-100" />
                    <button
                      type="button"
                      onClick={() => {
                        setAgreementToDelete({
                          id: openAgreementMenu.agr.agreementId,
                          agencyName: openAgreementMenu.agr.agencyName,
                        });
                        setOpenAgreementMenu(null);
                      }}
                      className="w-full text-left px-3.5 py-2 text-xs font-medium text-rose-700 hover:bg-rose-50 flex items-center gap-2 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                      <span>Delete Agreement</span>
                    </button>
                  </>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* 4. CREATE / EDIT FORM (Div 1 through Div 6)         */}
      {/* ---------------------------------------------------- */}
      {(viewMode === 'CREATE' || viewMode === 'EDIT') && (
        <form onSubmit={handleSave} className="space-y-6">
          {/* Quick Empanelled Vendor Linker */}
          {viewMode === 'CREATE' && vendors.length > 0 && (
            <div className="bg-blue-50/70 border border-blue-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Building2 className="w-4 h-4 text-blue-600 shrink-0" />
                <div>
                  <span className="text-xs font-bold text-blue-900 block">
                    Fast-Track: Populate from Empanelled Vendor Master
                  </span>
                  <span className="text-[11px] text-blue-700">
                    Select an existing agency to automatically auto-fill Agency Name, Registration No, Principal, Mobile and Branches.
                  </span>
                </div>
              </div>
              <select
                onChange={(e) => handleSelectExistingVendor(e.target.value)}
                defaultValue=""
                className="px-3 py-1.5 text-xs bg-white border border-blue-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-semibold text-slate-700 cursor-pointer"
              >
                <option value="">-- Select Existing Empanelled Agency --</option>
                {vendors.map((v) => (
                  <option key={v.parentVendorId} value={v.parentVendorId}>
                    {v.agencyName} ({v.parentVendorId})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* AGENCY INFORMATION */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-5">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-blue-100 text-blue-800 font-black text-xs flex items-center justify-center">
                  1
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">Agency Information</h3>
                  <p className="text-xs text-slate-400">Institutional registration, type classification, and principal contact details</p>
                </div>
              </div>
              <span className="text-xs font-mono font-bold text-blue-700 bg-blue-50 border border-blue-200 px-3 py-1 rounded-md">
                {formData.agreementId || 'AGR-AUTO'}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Agreement ID */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Agreement ID
                </label>
                <input
                  type="text"
                  readOnly
                  value={formData.agreementId}
                  className="w-full px-3.5 py-2 text-xs font-mono font-bold bg-slate-100 border border-slate-200 rounded-xl text-slate-700 cursor-not-allowed"
                />
              </div>

              {/* Agency Type (Requirement 3: Linked with Agency Master, Active only) */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Agency Type <span className="text-rose-500">*</span>
                </label>
                <select
                  value={formData.agencyType}
                  onChange={(e) => {
                    const matched = activeAgencyTypes.find((t) => t.typeCode === e.target.value);
                    setFormData({
                      ...formData,
                      agencyType: e.target.value,
                      agencyTypeName: matched?.typeName || e.target.value,
                    });
                  }}
                  className="w-full px-3.5 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 font-medium text-slate-800 cursor-pointer"
                  required
                >
                  <option value="">-- Select Agency Type --</option>
                  {activeAgencyTypes.map((t) => (
                    <option key={t.typeCode} value={t.typeCode}>
                      {t.typeName}
                    </option>
                  ))}
                </select>
              </div>

              {/* Registration No */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Registration / IBBI No <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. IBBI/RV-E/02/2020/118 or BCI/KAR/4421"
                  value={formData.registrationNo}
                  onChange={(e) => setFormData({ ...formData, registrationNo: e.target.value })}
                  className="w-full px-3.5 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 font-medium text-slate-800"
                  required
                />
              </div>

              {/* Agency Name */}
              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Agency Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. CBRE South Asia Pvt Ltd"
                  value={formData.agencyName}
                  onChange={(e) => setFormData({ ...formData, agencyName: e.target.value })}
                  className="w-full px-3.5 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 font-medium text-slate-800"
                  required
                />
              </div>

              {/* Agency Principal Name */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Agency Principal Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. Rajeshwar Singhania"
                  value={formData.agencyPrincipalName}
                  onChange={(e) => setFormData({ ...formData, agencyPrincipalName: e.target.value })}
                  className="w-full px-3.5 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 font-medium text-slate-800"
                  required
                />
              </div>

              {/* Mobile No */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Mobile Number <span className="text-rose-500">*</span>
                </label>
                <input
                  type="tel"
                  placeholder="e.g. +91 98450 12345"
                  value={formData.mobileNo}
                  onChange={(e) => setFormData({ ...formData, mobileNo: e.target.value })}
                  className="w-full px-3.5 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 font-medium text-slate-800"
                  required
                />
              </div>

              {/* Email Address */}
              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Email Address <span className="text-rose-500">*</span>
                </label>
                <input
                  type="email"
                  placeholder="e.g. contracts@cbre-india.com"
                  value={formData.emailId}
                  onChange={(e) => setFormData({ ...formData, emailId: e.target.value })}
                  className="w-full px-3.5 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 font-medium text-slate-800"
                  required
                />
              </div>
            </div>
          </div>

          {/* AGREEMENT VALIDITY */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-5">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-800 font-black text-xs flex items-center justify-center">
                  2
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">Agreement Validity</h3>
                  <p className="text-xs text-slate-400">Term start, expiry date, and real-time auto-derived agreement state</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-500">Live Status:</span>
                {renderStatusBadge(formData.status)}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
              {/* Contract Start Date */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Contract Start Date <span className="text-rose-500">*</span>
                </label>
                <input
                  type="date"
                  value={formData.contractStartDate}
                  onChange={(e) => handleDateChange('contractStartDate', e.target.value)}
                  className="w-full px-3.5 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 font-medium text-slate-800 cursor-pointer"
                  required
                />
              </div>

              {/* Contract Expiry Date */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Contract Expiry Date <span className="text-rose-500">*</span>
                </label>
                <input
                  type="date"
                  value={formData.contractExpiryDate}
                  onChange={(e) => handleDateChange('contractExpiryDate', e.target.value)}
                  className="w-full px-3.5 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 font-medium text-slate-800 cursor-pointer"
                  required
                />
              </div>

              {/* Status */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Status
                </label>
                <div className="px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between">
                  <span className="font-bold text-slate-800">{formData.status}</span>
                  {renderStatusBadge(formData.status)}
                </div>
              </div>
            </div>
          </div>

          {/* SERVICE BRANCHES */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-slate-100 pb-3 mb-4 gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-amber-100 text-amber-800 font-black text-xs flex items-center justify-center">
                  3
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">Service Branches</h3>
                  <p className="text-xs text-slate-400">
                    Select service branches mapped from <strong>Branch Master</strong>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-md">
                  {formData.serviceBranchCodes.length} Selected of {branches.length}
                </span>
                <button
                  type="button"
                  onClick={handleSelectAllBranches}
                  className="px-2.5 py-1 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer transition-colors"
                >
                  Select All Filtered
                </button>
                <button
                  type="button"
                  onClick={handleClearAllBranches}
                  className="px-2.5 py-1 text-xs font-bold text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer transition-colors"
                >
                  Clear Selection
                </button>
              </div>
            </div>

            {/* Branch Search & Region Filters */}
            <div className="flex flex-col sm:flex-row items-center gap-2.5 mb-3">
              <div className="relative flex-1 w-full">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search branch code, name, city..."
                  value={branchSearch}
                  onChange={(e) => setBranchSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 font-medium"
                />
              </div>

              <select
                value={branchRegionFilter}
                onChange={(e) => setBranchRegionFilter(e.target.value)}
                className="w-full sm:w-auto px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-medium cursor-pointer"
              >
                <option value="ALL">All Regions</option>
                {uniqueBranchRegions.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            {/* Multiple Selection Grid */}
            <div className="border border-slate-200 rounded-xl overflow-hidden max-h-64 overflow-y-auto custom-scrollbar">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 text-slate-700 font-bold uppercase tracking-wider text-[10px] sticky top-0 z-10 border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3 w-12 text-center">Select</th>
                    <th className="py-2.5 px-3">Branch Code</th>
                    <th className="py-2.5 px-3">Branch Name</th>
                    <th className="py-2.5 px-3">City / State</th>
                    <th className="py-2.5 px-3">Region / Zone</th>
                    <th className="py-2.5 px-3 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {filteredBranches.map((branch) => {
                    const isSelected = formData.serviceBranchCodes.includes(branch.branchCode);
                    return (
                      <tr
                        key={branch.branchCode}
                        onClick={() => handleToggleBranch(branch.branchCode)}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-blue-50/70 hover:bg-blue-50' : 'hover:bg-slate-50'
                        }`}
                      >
                        <td className="py-2 px-3 text-center" onClick={(e) => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => handleToggleBranch(branch.branchCode)}
                            className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 cursor-pointer"
                          />
                        </td>
                        <td className="py-2 px-3 font-mono font-bold text-slate-900">
                          {branch.branchCode}
                        </td>
                        <td className="py-2 px-3 font-semibold text-slate-800">
                          {branch.branchName}
                        </td>
                        <td className="py-2 px-3 text-slate-600">
                          {branch.city}, {branch.state}
                        </td>
                        <td className="py-2 px-3 text-slate-500">
                          {branch.region}
                        </td>
                        <td className="py-2 px-3 text-center">
                          <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                            Active
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Selected Summary Chips */}
            {formData.serviceBranchCodes.length > 0 && (
              <div className="mt-3 flex items-center gap-1.5 flex-wrap">
                <span className="text-[11px] font-bold text-slate-500">Mapped:</span>
                {formData.serviceBranchCodes.map((code) => (
                  <span
                    key={code}
                    className="inline-flex items-center gap-1 text-[11px] font-bold bg-blue-100 text-blue-800 px-2 py-0.5 rounded-md"
                  >
                    <span>{code}</span>
                    <button
                      type="button"
                      onClick={() => handleToggleBranch(code)}
                      className="hover:text-blue-950 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* CHARGES AND TARIFF */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-100 pb-3 mb-4 gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-indigo-100 text-indigo-800 font-black text-xs flex items-center justify-center">
                  4
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">Charges & Tariff Schedule</h3>
                  <p className="text-xs text-slate-400">
                    Agreed fee structure by service tier and initiation code with revision history (unique combinations enforced)
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleAddTariffRow}
                className="px-3 py-1.5 text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg flex items-center gap-1.5 cursor-pointer transition-colors w-fit"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Tariff Rate</span>
              </button>
            </div>

            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 text-slate-700 font-bold uppercase tracking-wider text-[10px] border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3">Service Tier</th>
                    <th className="py-2.5 px-3">Initiation Code</th>
                    <th className="py-2.5 px-3">Agreed Fee (₹)</th>
                    <th className="py-2.5 px-3 text-center">Audit Trail</th>
                    <th className="py-2.5 px-3 text-center">Status / Flag</th>
                    <th className="py-2.5 px-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {formData.tariffs.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-400">
                        <p className="text-xs font-semibold text-slate-600 mb-1">No tariff rates configured for this agreement.</p>
                        <p className="text-[11px] text-slate-400 mb-3">Click &ldquo;Add Tariff Rate&rdquo; above to add specific tier and initiation code pricing.</p>
                        <button
                          type="button"
                          onClick={handleAddTariffRow}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add Tariff Rate</span>
                        </button>
                      </td>
                    </tr>
                  ) : (
                    formData.tariffs.map((t) => {
                      const isInactive = t.status === 'Inactive' || t.isActive === false;
                      return (
                        <tr key={t.id} className={`transition-colors ${isInactive ? 'bg-slate-50/60 opacity-80' : 'hover:bg-slate-50/70'}`}>
                          {/* Service Tier (Linked with Service Tier Master - Active Only) */}
                          <td className="py-2.5 px-3">
                            {(() => {
                              const matchedTier = tierOptions.find(
                                (opt) => opt.value === t.serviceTier || opt.code === t.serviceTier || opt.label === t.serviceTier
                              );
                              const currentTierVal = matchedTier?.value || t.serviceTier;
                              const currentTierDisplayName =
                                matchedTier?.label ||
                                serviceTiers.find((st) => st.tierCode === t.serviceTier || st.tierName === t.serviceTier)?.tierName ||
                                t.serviceTier;

                              return (
                                <select
                                  value={currentTierVal}
                                  onChange={(e) => handleUpdateTariffField(t.id, 'serviceTier', e.target.value)}
                                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 font-semibold text-slate-800 cursor-pointer"
                                >
                                  {tierOptions.length === 0 ? (
                                    <option value="" disabled>
                                      No service tiers mapped to {formData.agencyTypeName || formData.agencyType || 'selected agency type'}
                                    </option>
                                  ) : (
                                    tierOptions.map((tOpt) => (
                                      <option key={tOpt.value} value={tOpt.value}>
                                        {tOpt.label}
                                      </option>
                                    ))
                                  )}
                                  {currentTierVal && !tierOptions.some((tOpt) => tOpt.value === currentTierVal) && (
                                    <option value={currentTierVal}>
                                      {currentTierDisplayName}
                                    </option>
                                  )}
                                </select>
                              );
                            })()}
                          </td>

                        {/* Initiation Code - Linked with Initiation Code Master (Filtered to selected Agency Type) */}
                        <td className="py-2.5 px-3">
                          <select
                            value={t.serviceType}
                            onChange={(e) => handleUpdateTariffField(t.id, 'serviceType', e.target.value)}
                            className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 font-semibold text-slate-800 cursor-pointer"
                          >
                            {applicableInitiationCodes.map((ic) => {
                              const val = resolveInitiationTariffKey(ic) || ic.name || ic.code;
                              const displayName = ic.name || ic.codeName || ic.serviceType || ic.code;
                              return (
                                <option key={ic.id || ic.code} value={val}>
                                  {displayName}
                                </option>
                              );
                            })}
                            {t.serviceType &&
                              !applicableInitiationCodes.some((ic) => (resolveInitiationTariffKey(ic) || ic.name || ic.code) === t.serviceType) && (
                                <option value={t.serviceType}>
                                  {activeInitiationCodes.find((ic) => (resolveInitiationTariffKey(ic) || ic.name || ic.code) === t.serviceType)?.name || t.serviceType}
                                </option>
                              )}
                          </select>
                        </td>

                        {/* Agreed Fee */}
                        <td className="py-2.5 px-3">
                          <div className="relative">
                            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold">
                              ₹
                            </span>
                            <input
                              type="number"
                              min="0"
                              step="100"
                              value={t.charge}
                              onChange={(e) => handleUpdateTariffField(t.id, 'charge', e.target.value)}
                              className="w-full pl-7 pr-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 font-bold text-slate-900"
                              required
                            />
                          </div>
                        </td>

                        {/* Audit Trail */}
                        <td className="py-2.5 px-3 text-center">
                          <button
                            type="button"
                            onClick={() =>
                              setActiveTrailModal({
                                title: `${t.serviceTier} - ${t.serviceType} Tariff Rate Trail`,
                                type: 'TARIFF',
                                item: t,
                              })
                            }
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer transition-colors ${
                              t.trail && t.trail.length > 0
                                ? 'bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100'
                                : 'bg-slate-50 text-slate-400 border border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            <History className="w-3 h-3" />
                            <span>{t.trail?.length || 0} Revisions</span>
                          </button>
                        </td>

                        {/* Active / Inactive Toggle Flag */}
                        <td className="py-2.5 px-3 text-center">
                          <button
                            type="button"
                            onClick={() => handleToggleTariffStatus(t.id)}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                              isInactive
                                ? 'bg-slate-100 text-slate-500 border-slate-300 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-300'
                                : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-slate-100 hover:text-slate-600 hover:border-slate-300'
                            }`}
                            title={
                              isInactive
                                ? 'Tariff rate is Inactive. Click to mark Active'
                                : 'Tariff rate is Active. Click to mark Inactive'
                            }
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                isInactive ? 'bg-slate-400' : 'bg-emerald-500'
                              }`}
                            />
                            <span>{isInactive ? 'Inactive' : 'Active'}</span>
                          </button>
                        </td>

                        {/* Delete Row Button */}
                        <td className="py-2.5 px-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleRemoveTariffRow(t.id)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                            title="Delete Tariff Rate"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
              </table>
            </div>
          </div>

          {/* SERVICE GEO LIMIT */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-teal-100 text-teal-800 font-black text-xs flex items-center justify-center">
                  5
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">Service Geo Limit</h3>
                  <p className="text-xs text-slate-400">Territorial radius and municipal boundary limit for standard appraisal fees</p>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Service Geo Limit (KM) <span className="text-rose-500">*</span>
              </label>
              <div className="relative max-w-xs">
                <input
                  type="number"
                  min="0"
                  step="1"
                  placeholder="25"
                  value={
                    formData.serviceGeoLimit !== undefined &&
                    formData.serviceGeoLimit !== null &&
                    formData.serviceGeoLimit !== ('' as any)
                      ? typeof formData.serviceGeoLimit === 'number'
                        ? formData.serviceGeoLimit
                        : parseInt(String(formData.serviceGeoLimit).replace(/\D+/g, ''), 10) || ''
                      : ''
                  }
                  onChange={(e) => {
                    const numVal = e.target.value === '' ? ('' as any) : Number(e.target.value);
                    setFormData({ ...formData, serviceGeoLimit: numVal });
                  }}
                  className="w-full pl-3.5 pr-12 py-2.5 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/20 font-bold text-slate-800"
                  required
                />
                <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                  KM
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                Standard inspection territory radial limit in kilometers from servicing branch office.
              </p>

              {/* Quick Presets */}
              <div className="mt-2.5 flex items-center gap-2 flex-wrap">
                <span className="text-[11px] font-bold text-slate-400">Quick Presets:</span>
                {[15, 25, 35, 50, 75].map((presetKm) => (
                  <button
                    key={presetKm}
                    type="button"
                    onClick={() => setFormData({ ...formData, serviceGeoLimit: presetKm })}
                    className="text-[10px] font-semibold text-teal-700 bg-teal-50 hover:bg-teal-100 border border-teal-200 px-2 py-0.5 rounded cursor-pointer transition-colors"
                  >
                    {presetKm} KM
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* EXTRA CHARGES */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-100 pb-3 mb-4 gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-rose-100 text-rose-800 font-black text-xs flex items-center justify-center">
                  6
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">Extra Charges & Surcharges</h3>
                  <p className="text-xs text-slate-400">
                    Out of Geo Limit (OGL) per KM charges and other approved allowances with audit trail
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleAddExtraChargeRow}
                className="px-3 py-1.5 text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg flex items-center gap-1.5 cursor-pointer transition-colors w-fit"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Extra Charge</span>
              </button>
            </div>

            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 text-slate-700 font-bold uppercase tracking-wider text-[10px] border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3">Charge Type</th>
                    <th className="py-2.5 px-3">Charge (₹)</th>
                    <th className="py-2.5 px-3">Description / Conditions</th>
                    <th className="py-2.5 px-3 text-center">Audit Trail</th>
                    <th className="py-2.5 px-3 text-center">Status / Flag</th>
                    <th className="py-2.5 px-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {formData.extraCharges.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-6 text-center text-slate-400">
                        No extra charges defined. Click &ldquo;Add Extra Charge&rdquo; to add OGL or other surcharges.
                      </td>
                    </tr>
                  ) : (
                    formData.extraCharges.map((e) => {
                      const isInactive = e.status === 'Inactive' || e.isActive === false;
                      return (
                        <tr key={e.id} className={`transition-colors ${isInactive ? 'bg-slate-50/60 opacity-80' : 'hover:bg-slate-50/70'}`}>
                          {/* Charge Type (Linked with Extra Charges & Surcharges Master - Active & Agency-Type Mapped) */}
                          <td className="py-2.5 px-3">
                            <select
                              value={e.chargeType}
                              onChange={(ev) => handleUpdateExtraChargeField(e.id, 'chargeType', ev.target.value)}
                              className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-rose-500 font-semibold text-slate-800 cursor-pointer"
                            >
                              {applicableExtraMasters.length === 0 ? (
                                <option value="" disabled>
                                  No charge types mapped to {formData.agencyTypeName || formData.agencyType || 'selected agency type'}
                                </option>
                              ) : (
                                applicableExtraMasters.map((m) => (
                                  <option key={m.id || m.chargeCode} value={m.chargeCode}>
                                    {m.chargeName}
                                  </option>
                                ))
                              )}
                              {e.chargeType &&
                                !applicableExtraMasters.some((m) => m.chargeCode === e.chargeType) && (
                                  <option value={e.chargeType}>
                                    {effectiveExtraMasters.find((m) => m.chargeCode === e.chargeType)?.chargeName ||
                                      (e.chargeType === 'OGL' ? 'Out of Geo Limit' : e.chargeType)}
                                  </option>
                                )}
                            </select>
                          </td>

                          {/* Charge */}
                          <td className="py-2.5 px-3">
                            <div className="relative">
                              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold">
                                ₹
                              </span>
                              <input
                                type="number"
                                min="0"
                                step="5"
                                value={e.charge}
                                onChange={(ev) => handleUpdateExtraChargeField(e.id, 'charge', ev.target.value)}
                                className="w-full pl-7 pr-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-rose-500 font-bold text-slate-900"
                                required
                              />
                            </div>
                          </td>

                          {/* Description */}
                          <td className="py-2.5 px-3">
                            <input
                              type="text"
                              placeholder="e.g. Per KM round-trip beyond geo limit"
                              value={e.notes || ''}
                              onChange={(ev) => handleUpdateExtraChargeField(e.id, 'notes', ev.target.value)}
                              className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-rose-500 font-medium text-slate-800"
                            />
                          </td>

                          {/* Audit Trail */}
                          <td className="py-2.5 px-3 text-center">
                            <button
                              type="button"
                              onClick={() =>
                                setActiveTrailModal({
                                  title: `${e.chargeType} Extra Charge Trail`,
                                  type: 'EXTRA',
                                  item: e,
                                })
                              }
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer transition-colors ${
                                e.trail && e.trail.length > 0
                                  ? 'bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100'
                                  : 'bg-slate-50 text-slate-400 border border-slate-200 hover:bg-slate-100'
                              }`}
                            >
                              <History className="w-3 h-3" />
                              <span>{e.trail?.length || 0} Revisions</span>
                            </button>
                          </td>

                          {/* Active / Inactive Toggle Flag */}
                          <td className="py-2.5 px-3 text-center">
                            <button
                              type="button"
                              onClick={() => handleToggleExtraChargeStatus(e.id)}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                                isInactive
                                  ? 'bg-slate-100 text-slate-500 border-slate-300 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-300'
                                  : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-slate-100 hover:text-slate-600 hover:border-slate-300'
                              }`}
                              title={
                                isInactive
                                  ? 'Extra charge is Inactive. Click to mark Active'
                                  : 'Extra charge is Active. Click to mark Inactive'
                              }
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  isInactive ? 'bg-slate-400' : 'bg-emerald-500'
                                }`}
                              />
                              <span>{isInactive ? 'Inactive' : 'Active'}</span>
                            </button>
                          </td>

                          {/* Delete Row Button */}
                          <td className="py-2.5 px-3 text-right">
                            <button
                              type="button"
                              onClick={() => handleRemoveExtraChargeRow(e.id)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                              title="Delete Extra Charge"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* FORM ACTION BUTTONS */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setViewMode('LIST')}
              className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 border border-slate-200 cursor-pointer transition-all"
            >
              Cancel
            </button>

            <div className="flex items-center gap-3">
              <button
                type="submit"
                className="px-6 py-2.5 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 shadow-md shadow-blue-500/20 flex items-center gap-2 cursor-pointer transition-all"
              >
                <Save className="w-4 h-4" />
                <span>{viewMode === 'CREATE' ? 'Save & Execute Agreement' : 'Save Agreement Updates'}</span>
              </button>
            </div>
          </div>
        </form>
      )}

      {/* ---------------------------------------------------- */}
      {/* 5. VIEW FULL AGREEMENT MODAL / DRAWER                */}
      {/* ---------------------------------------------------- */}
      {viewMode === 'VIEW' && selectedAgreement && (() => {
        const matrixVersions = getAgreementChargeMatrixVersions(selectedAgreement);
        const activeVersion = getActiveChargeMatrixVersion(selectedAgreement);
        const inspectedVersion =
          matrixVersions.find((v) => v.versionNumber === selectedVersionNumber) || activeVersion;
        const isViewingActiveVersion = inspectedVersion.status === 'ACTIVE';

        return (
        <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap text-xs">
                <span className="font-mono font-semibold text-blue-700 tabular-nums">
                  {selectedAgreement.agreementId}
                </span>
                <span className="text-slate-300">·</span>
                <span className="font-mono font-medium text-slate-600 tabular-nums">
                  {activeVersion.versionLabel} Active Matrix
                </span>
                <span className="text-slate-300">·</span>
                {renderStatusBadge(
                  getAgreementStatus(selectedAgreement)
                )}
              </div>
              <h3 className="text-lg font-semibold text-slate-900 mt-1">{selectedAgreement.agencyName}</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Principal: {selectedAgreement.agencyPrincipalName} · Reg: {selectedAgreement.registrationNo}
              </p>
            </div>

            <div className="flex items-center gap-2 flex-wrap shrink-0">
              {onInitiateLifecycleWorkflow && (() => {
                const openReq = getActiveOpenLifecycleRequest(selectedAgreement.agreementId);
                if (openReq) {
                  return (
                    <button
                      type="button"
                      onClick={() => onOpenWorkflowRequest?.(openReq.requestId)}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium text-amber-900 bg-amber-50 hover:bg-amber-100 border border-amber-200 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <span>
                        Open {openReq.requestType === 'RENEWAL' ? 'Renewal' : 'Amendment'} ({openReq.requestId})
                      </span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  );
                }
                return (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setLifecyclePromptModal({
                          agreement: selectedAgreement,
                          requestType: 'RENEWAL',
                          justification: '',
                        })
                      }
                      className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Renew Agreement</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setLifecyclePromptModal({
                          agreement: selectedAgreement,
                          requestType: 'AMENDMENT',
                          justification: '',
                        })
                      }
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <Layers className="w-3.5 h-3.5" />
                      <span>Amend Agreement</span>
                    </button>
                  </>
                );
              })()}
              <button
                type="button"
                onClick={() => setViewMode('LIST')}
                className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 bg-white hover:bg-slate-50 border border-slate-200 cursor-pointer whitespace-nowrap"
              >
                Close
              </button>
            </div>
          </div>

          {/* Flat 3-Column Summary Strip */}
          <div className="grid grid-cols-1 md:grid-cols-3 rounded-xl border border-slate-200 bg-slate-50/40 divide-y md:divide-y-0 md:divide-x divide-slate-200 text-xs">
            <div className="p-4 space-y-1.5">
              <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                Agency &amp; Validity
              </div>
              <div className="text-slate-700">
                <span className="text-slate-500">Type:</span>{' '}
                <span className="font-medium text-slate-900">{selectedAgreement.agencyTypeName || selectedAgreement.agencyType}</span>
              </div>
              <div className="text-slate-700">
                <span className="text-slate-500">Contact:</span> {selectedAgreement.mobileNo} · {selectedAgreement.emailId}
              </div>
              <div className="text-slate-700 tabular-nums">
                <span className="text-slate-500">Validity:</span>{' '}
                <span className="font-mono font-medium text-slate-900">
                  {selectedAgreement.contractStartDate} &rarr; {selectedAgreement.contractExpiryDate}
                </span>
              </div>
            </div>

            <div className="p-4 space-y-1.5">
              <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                Branches &amp; Geo Limit
              </div>
              <div className="text-slate-700">
                <span className="text-slate-500">Mapped Branches:</span>{' '}
                <span className="font-medium text-slate-900 tabular-nums">
                  {(selectedAgreement.serviceBranchCodes || (selectedAgreement as any).mappedBranchCodes || []).length}
                </span>
              </div>
              <div className="text-[11px] font-mono text-slate-700 leading-relaxed">
                {(selectedAgreement.serviceBranchCodes || (selectedAgreement as any).mappedBranchCodes || []).join(', ') || '—'}
              </div>
              <div className="text-slate-700 tabular-nums">
                <span className="text-slate-500">Geo Limit:</span>{' '}
                <span className="font-medium text-slate-900">
                  {typeof selectedAgreement.serviceGeoLimit === 'number' ? `${selectedAgreement.serviceGeoLimit} KM` : selectedAgreement.serviceGeoLimit}
                </span>
              </div>
            </div>

            <div className="p-4 space-y-1.5">
              <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                Versioned Charges Matrix
              </div>
              <div className="text-slate-700 tabular-nums">
                <span className="text-slate-500">Active Version:</span>{' '}
                <span className="font-mono font-semibold text-slate-900">{activeVersion.versionLabel}</span>{' '}
                <span className="text-slate-500">({matrixVersions.length} total)</span>
              </div>
              <div className="text-slate-700 tabular-nums">
                <span className="text-slate-500">Tariff Rows:</span> {activeVersion.tariffs.length} ·{' '}
                <span className="text-slate-500">Extra Charges:</span> {activeVersion.extraCharges.length}
              </div>
              {activeVersion.extraCharges.length > 0 && (
                <div className="text-slate-700 tabular-nums">
                  <span className="text-slate-500">
                    {effectiveExtraMasters.find((m) => m.chargeCode === activeVersion.extraCharges[0].chargeType)?.chargeName || activeVersion.extraCharges[0].chargeType}:
                  </span>{' '}
                  <span className="font-mono font-semibold text-slate-900">₹{activeVersion.extraCharges[0].charge}</span>
                </div>
              )}
            </div>
          </div>

          {/* Charge Matrix Version Control Switcher */}
          <div className="pt-2 border-t border-slate-100 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-semibold text-slate-900">
                  Charge Matrix Version History
                </span>
                <span className="text-[11px] text-slate-500">
                  Defined at Verification stage · billing uses ACTIVE matrix (initiate Renewal or Amendment to revise rates)
                </span>
              </div>
              {!isViewingActiveVersion && (
                <button
                  type="button"
                  onClick={() => setSelectedVersionNumber(activeVersion.versionNumber)}
                  className="text-[11px] font-medium text-blue-600 hover:underline cursor-pointer self-start sm:self-auto"
                >
                  Return to Active ({activeVersion.versionLabel})
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {matrixVersions.map((ver) => {
                const isSelected = ver.versionNumber === inspectedVersion.versionNumber;
                const isActive = ver.status === 'ACTIVE';
                return (
                  <button
                    key={ver.versionNumber}
                    type="button"
                    onClick={() => setSelectedVersionNumber(ver.versionNumber)}
                    className={`px-3 py-1.5 rounded-lg border text-left transition-colors cursor-pointer ${
                      isSelected
                        ? isActive
                          ? 'bg-emerald-50 border-emerald-400 text-emerald-900 shadow-2xs'
                          : 'bg-amber-50 border-amber-400 text-amber-900 shadow-2xs'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-bold">
                      <span className="font-mono">{ver.versionLabel}</span>
                      <span
                        className={`text-[9px] uppercase tracking-wide px-1.5 py-0.5 rounded font-bold ${
                          isActive
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {isActive ? 'ACTIVE' : 'SUPERSEDED'}
                      </span>
                      <span className="text-[10px] font-medium text-slate-500">
                        {ver.changeType === 'RENEWAL'
                          ? 'Renewal'
                          : ver.changeType === 'AMENDMENT'
                          ? 'Amendment'
                          : 'Initial'}
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-500 mt-0.5 font-mono">
                      Eff. {ver.effectiveFrom}
                      {ver.effectiveTo ? ` → ${ver.effectiveTo}` : ' → Present'}
                    </div>
                  </button>
                );
              })}
            </div>

            <div
              className={`px-3 py-2 rounded-lg border text-[11px] flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 ${
                isViewingActiveVersion
                  ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                  : 'bg-amber-50/80 border-amber-200 text-amber-900'
              }`}
            >
              <div>
                <span className="font-bold">
                  {isViewingActiveVersion
                    ? `Live Applicable Matrix (${inspectedVersion.versionLabel})`
                    : `Historical Snapshot (${inspectedVersion.versionLabel} — Superseded)`}
                </span>
                {' · '}
                <span>
                  Term: <span className="font-mono">{inspectedVersion.contractStartDate} → {inspectedVersion.contractExpiryDate}</span>
                </span>
                {inspectedVersion.workflowRequestId && (
                  <span>
                    {' · '}Workflow: <span className="font-mono font-semibold">{inspectedVersion.workflowRequestId}</span>
                  </span>
                )}
              </div>
              <div className="text-[10px] opacity-80">
                Approved by {inspectedVersion.approvedBy} ({inspectedVersion.approvedAt})
              </div>
            </div>
          </div>

          {/* Tariffs Table */}
          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-4 py-2.5 bg-slate-100 font-bold text-xs text-slate-800 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span>Agreed Tariff Matrix</span>
                <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-700">
                  {inspectedVersion.versionLabel}
                </span>
              </div>
              <span className="text-[11px] text-slate-500 font-normal">
                {isViewingActiveVersion
                  ? 'Applicable across mapped service branches'
                  : 'Read-only archived rate schedule'}
              </span>
            </div>
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-bold text-[10px] uppercase border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-4">Service Tier</th>
                  <th className="py-2.5 px-4">Initiation Code</th>
                  <th className="py-2.5 px-4">Agreed Charge (₹)</th>
                  <th className="py-2.5 px-4 text-center">Status</th>
                  <th className="py-2.5 px-4 text-center">Revisions Trail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {inspectedVersion.tariffs.map((t) => {
                  const isInactive = t.status === 'Inactive' || t.isActive === false;
                  const matchedInit = activeInitiationCodes.find(
                    (ic) => (ic.serviceType || ic.name || ic.code) === t.serviceType
                  );
                  const initDisplayName = matchedInit?.name || matchedInit?.codeName || t.serviceType;
                  const matchedTier = serviceTiers.find(
                    (st) => st.tierCode === t.serviceTier || st.tierName === t.serviceTier
                  );
                  const tierDisplayName = matchedTier?.tierName || t.serviceTier;
                  return (
                    <tr key={t.id} className={isInactive ? 'bg-slate-50/60 opacity-80' : ''}>
                      <td className="py-2.5 px-4 font-bold text-slate-900">{tierDisplayName}</td>
                      <td className="py-2.5 px-4 font-semibold text-slate-700">{initDisplayName}</td>
                      <td className="py-2.5 px-4 font-bold text-blue-700">₹{t.charge.toLocaleString('en-IN')}</td>
                      <td className="py-2.5 px-4 text-center">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold ${
                            isInactive
                              ? 'bg-slate-100 text-slate-600 border border-slate-200'
                              : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          }`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${isInactive ? 'bg-slate-400' : 'bg-emerald-500'}`} />
                          {isInactive ? 'Inactive' : 'Active'}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-center">
                        <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                          {t.trail?.length || 0} revisions recorded
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Extra Charges Table */}
          {inspectedVersion.extraCharges && inspectedVersion.extraCharges.length > 0 && (
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-4 py-2.5 bg-slate-100 font-bold text-xs text-slate-800 border-b border-slate-200 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span>Extra Charges & Surcharges</span>
                  <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-700">
                    {inspectedVersion.versionLabel}
                  </span>
                </div>
                <span className="text-[11px] text-slate-500 font-normal">Out of Geo Limit and allowance schedule</span>
              </div>
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 font-bold text-[10px] uppercase border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-4">Charge Type</th>
                    <th className="py-2.5 px-4">Charge (₹)</th>
                    <th className="py-2.5 px-4">Description / Conditions</th>
                    <th className="py-2.5 px-4 text-center">Status</th>
                    <th className="py-2.5 px-4 text-center">Revisions Trail</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {inspectedVersion.extraCharges.map((e) => {
                    const isInactive = e.status === 'Inactive' || e.isActive === false;
                    const matchedExtra = effectiveExtraMasters.find((m) => m.chargeCode === e.chargeType);
                    const extraDisplayName = matchedExtra?.chargeName || (e.chargeType === 'OGL' ? 'Out of Geo Limit' : e.chargeType);
                    return (
                      <tr key={e.id} className={isInactive ? 'bg-slate-50/60 opacity-80' : ''}>
                        <td className="py-2.5 px-4 font-bold text-slate-900">
                          {extraDisplayName}
                        </td>
                        <td className="py-2.5 px-4 font-bold text-rose-700">₹{e.charge.toLocaleString('en-IN')}</td>
                        <td className="py-2.5 px-4 text-slate-600">{e.notes || '—'}</td>
                        <td className="py-2.5 px-4 text-center">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold ${
                              isInactive
                                ? 'bg-slate-100 text-slate-600 border border-slate-200'
                                : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            }`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${isInactive ? 'bg-slate-400' : 'bg-emerald-500'}`} />
                            {isInactive ? 'Inactive' : 'Active'}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 text-center">
                          <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                            {e.trail?.length || 0} revisions recorded
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
        );
      })()}

      {/* ---------------------------------------------------- */}
      {/* 6. TRAIL / AUDIT MODAL (Maintain Trail)              */}
      {/* ---------------------------------------------------- */}
      {activeTrailModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white w-full max-w-lg rounded-xl border border-slate-200 shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
            {/* Sticky Header */}
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0 bg-white">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
                  <History className="w-4.5 h-4.5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-slate-900 leading-tight truncate">
                    {activeTrailModal.title}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5 truncate">
                    Historical rate revision and authorization trail
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveTrailModal(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
                title="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-3">
              {activeTrailModal.item.trail && activeTrailModal.item.trail.length > 0 ? (
                activeTrailModal.item.trail.map((tItem, idx) => (
                  <div
                    key={tItem.id || idx}
                    className="p-3.5 rounded-lg border border-slate-200 bg-slate-50 space-y-1.5 text-xs"
                  >
                    <div className="flex items-center justify-between font-semibold">
                      <span className="text-slate-900">
                        ₹{tItem.previousCharge.toLocaleString('en-IN')} &rarr;{' '}
                        <span className="text-blue-700">₹{tItem.newCharge.toLocaleString('en-IN')}</span>
                      </span>
                      <span className="text-[11px] text-slate-500 font-normal">{tItem.changedAt}</span>
                    </div>
                    <div className="text-[11px] text-slate-600">
                      <strong className="font-semibold text-slate-700">Effective From:</strong> {tItem.effectiveFrom}
                    </div>
                    <div className="text-[11px] text-slate-600">
                      <strong className="font-semibold text-slate-700">Authorized By:</strong> {tItem.changedBy}
                    </div>
                    {tItem.reason && (
                      <div className="text-[11px] text-slate-600 italic bg-white p-2.5 rounded-lg border border-slate-200">
                        &ldquo;{tItem.reason}&rdquo;
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <div className="text-center py-8 text-slate-400 text-xs">
                  <Clock className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                  <p className="font-semibold text-slate-700">No previous revisions</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Current agreed rate is active as of effective date.
                  </p>
                </div>
              )}
            </div>

            {/* Sticky Footer */}
            <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-end shrink-0">
              <button
                type="button"
                onClick={() => setActiveTrailModal(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors cursor-pointer"
              >
                Close Audit Trail
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mandatory Justification Modal for Renewal / Amendment */}
      {lifecyclePromptModal && (() => {
        const { agreement, requestType, justification, error } = lifecyclePromptModal;
        const activeVer = getActiveChargeMatrixVersion(agreement);
        const isRenewal = requestType === 'RENEWAL';
        const handleConfirmLaunch = () => {
          if (!justification.trim()) {
            setLifecyclePromptModal({
              ...lifecyclePromptModal,
              error: `Please provide a business justification before initiating this ${
                isRenewal ? 'Renewal' : 'Amendment'
              } transaction.`,
            });
            return;
          }
          onInitiateLifecycleWorkflow?.(agreement, requestType, justification.trim());
          setLifecyclePromptModal(null);
        };

        return (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-white w-full max-w-lg rounded-2xl border border-slate-200 shadow-2xl overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      isRenewal
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                    }`}
                  >
                    {isRenewal ? <RefreshCw className="w-4 h-4" /> : <Layers className="w-4 h-4" />}
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Initiate Agreement {isRenewal ? 'Renewal' : 'Amendment'}
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      {agreement.agreementId} · {activeVer.versionLabel} &rarr; v{activeVer.versionNumber + 1}.0 · Starts at NCM Approval
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setLifecyclePromptModal(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 space-y-4">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                  <div className="font-bold text-slate-900">{agreement.agencyName}</div>
                  <div className="text-[11px] text-slate-600 font-mono">
                    Current Validity: {agreement.contractStartDate} &rarr; {agreement.contractExpiryDate} •{' '}
                    {activeVer.tariffs.length} active tariff(s)
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Generates a tracked workflow transaction routed directly to{' '}
                    <span className="font-semibold text-slate-700">Stage 2: NCM Approval</span> &rarr; Verification (Charges &amp; Checklist) &rarr; Legal Concurrence &rarr; Execution &rarr; Legal Review.
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-800 mb-1.5">
                    {isRenewal ? 'Renewal Justification *' : 'Amendment Justification *'}
                  </label>
                  <textarea
                    rows={3}
                    value={justification}
                    onChange={(e) =>
                      setLifecyclePromptModal({
                        ...lifecyclePromptModal,
                        justification: e.target.value,
                        error: undefined,
                      })
                    }
                    placeholder={
                      isRenewal
                        ? 'Specify reason for renewal, expected tenure extension, and any commercial rate or SLA changes...'
                        : 'Specify exact scope of amendment (tariff revision, extra charges update, branch addition, or geo-limit change)...'
                    }
                    className={`w-full px-3 py-2 text-xs bg-white border rounded-xl focus:outline-hidden ${
                      error
                        ? 'border-rose-400 focus:border-rose-500'
                        : 'border-slate-200 focus:border-blue-500'
                    }`}
                  />
                  {error && (
                    <p className="text-[11px] text-rose-600 font-medium mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{error}</span>
                    </p>
                  )}
                </div>
              </div>

              <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setLifecyclePromptModal(null)}
                  className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmLaunch}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-white text-xs font-semibold cursor-pointer ${
                    isRenewal
                      ? 'bg-emerald-600 hover:bg-emerald-700'
                      : 'bg-indigo-600 hover:bg-indigo-700'
                  }`}
                >
                  {isRenewal ? <RefreshCw className="w-3.5 h-3.5" /> : <Layers className="w-3.5 h-3.5" />}
                  <span>Submit &amp; Route to NCM Approval</span>
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* In-app Delete Confirmation Modal (100% reliable in iFrames) */}
      {agreementToDelete && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white w-full max-w-md rounded-xl border border-slate-200 shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
            {/* Sticky Header */}
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0 bg-white">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center shrink-0">
                  <Trash2 className="w-4.5 h-4.5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-slate-900 leading-tight truncate">
                    Delete Agency Agreement
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5 truncate">
                    This action cannot be undone
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAgreementToDelete(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
                title="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-6">
              <p className="text-xs text-slate-600 leading-relaxed">
                Are you sure you want to permanently delete agreement{' '}
                <strong className="text-slate-900 font-semibold font-mono">[{agreementToDelete.id}]</strong> for{' '}
                <strong className="text-slate-900 font-semibold">{agreementToDelete.agencyName}</strong>? All mapped tariffs and branch allocations will be removed.
              </p>
            </div>

            {/* Sticky Footer */}
            <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between shrink-0">
              <button
                type="button"
                onClick={() => setAgreementToDelete(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (onDeleteAgreement) {
                    onDeleteAgreement(agreementToDelete.id);
                  }
                  setAgreementToDelete(null);
                }}
                className="px-5 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-xs transition-colors cursor-pointer inline-flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Agreement</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Validation Alert Popup Modal */}
      {validationAlertPopup && (
        <div
          id="modal-validation-alert-popup"
          className="fixed inset-0 z-60 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setValidationAlertPopup(null)}
        >
          <div
            className="bg-white w-full max-w-md rounded-xl border border-slate-200 shadow-2xl flex flex-col max-h-[90vh] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Sticky Header */}
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0 bg-white">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border ${
                    validationAlertPopup.type === 'warning'
                      ? 'bg-amber-50 text-amber-600 border-amber-200'
                      : 'bg-rose-50 text-rose-600 border-rose-200'
                  }`}
                >
                  {validationAlertPopup.type === 'warning' ? (
                    <AlertTriangle className="w-4.5 h-4.5" />
                  ) : (
                    <AlertCircle className="w-4.5 h-4.5" />
                  )}
                </div>
                <div className="min-w-0">
                  <h4 className="text-base font-bold text-slate-900 leading-tight truncate">
                    {validationAlertPopup.title}
                  </h4>
                  <p className="text-xs text-slate-500 mt-0.5 truncate">
                    {validationAlertPopup.type === 'warning' ? 'Validation Warning' : 'Validation Error'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setValidationAlertPopup(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
                title="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-6">
              <p className="text-xs text-slate-600 leading-relaxed">
                {validationAlertPopup.message}
              </p>
            </div>

            {/* Sticky Footer */}
            <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-end shrink-0">
              <button
                type="button"
                id="btn-dismiss-validation-alert"
                onClick={() => setValidationAlertPopup(null)}
                className="px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs transition-colors cursor-pointer"
              >
                OK
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
