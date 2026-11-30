import React, { useState, useMemo, useEffect } from 'react';
import {
  Plus,
  Search,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Scale,
  FileCheck2,
  FileText,
  Building2,
  MapPin,
  AlertCircle,
  AlertTriangle,
  RotateCcw,
  XCircle,
  Sparkles,
  Upload,
  Trash2,
  Check,
  ExternalLink,
  History,
  UserCheck,
  Landmark,
  Stamp,
  BadgeCheck,
  X,
  Lock,
  Settings,
  ClipboardCheck,
  Edit3,
  RefreshCw,
  Plug,
  Play,
  Eye,
  Copy,
  Download,
  Loader2,
  Globe,
  FileSignature,
  Layers,
  ChevronDown,
} from 'lucide-react';
import {
  AgencyAgreement,
  AgencyAgreementWorkflowRequest,
  AgencyAgreementWorkflowStage,
  AgencyIdentificationItem,
  AgreementDraftChecklistMasterItem,
  AgreementExtraChargeItem,
  AgreementTariffItem,
  AgreementTemplateMaster,
  AgreementVerificationCheckConfig,
  AgreementWorkflowDraftDoc,
  AgreementWorkflowRcuDetails,
  AgreementWorkflowVerificationItem,
  AgencyTypeMaster,
  BankBranch,
  ExtraChargeMaster,
  InitiationCodeMaster,
  ServiceTierMaster,
  UserProfile,
} from '../../types';
import {
  AGREEMENT_WORKFLOW_STAGES,
  IDENTIFICATION_DOC_TYPES,
  IDENTIFICATION_PURPOSE_OPTIONS,
  INITIAL_AGREEMENT_TEMPLATES,
  INITIAL_DRAFT_DOC_CHECKLIST_MASTER,
  INITIAL_VERIFICATION_CHECK_CONFIGS,
  LEGAL_DRAFT_TEMPLATES,
  POA_DOC_TYPES,
  POI_DOC_TYPES,
  buildDraftAgreementDocumentText,
  buildDraftDocumentsFromMaster,
  buildIdentificationRowsFromKyc,
  buildVerificationItemsFromConfig,
  createDefaultKycChecklist,
  createLifecycleWorkflowRequestFromAgreement,
  deriveRcuDetailsFromWorkflow,
  findDefaultTemplateForRequest,
  generateNextWorkflowRequestId,
  getWorkflowStageIndex,
  getWorkflowStageMeta,
  mapStageToStepperKey,
  normalizeWorkflowStage,
  renderAgreementTemplate,
  syncKycFieldsFromIdentifications,
} from '../../data/agreementWorkflowData';
import { INITIAL_INITIATION_CODE_MASTERS } from '../../data/mockData';
import {
  INITIAL_SERVICE_TIER_MASTERS,
  getActiveChargeMatrixVersion,
  getAgreementChargeMatrixVersions,
  resolveInitiationTariffKey,
} from '../../utils/tariffHelpers';
import { INITIAL_EXTRA_CHARGE_MASTERS } from '../../data/agreementData';
import { RbacMatrixState, hasOperationalPermission } from '../../utils/rbac';

interface AgencyAgreementWorkflowViewProps {
  workflowRequests: AgencyAgreementWorkflowRequest[];
  agreements: AgencyAgreement[];
  branches: BankBranch[];
  agencyTypes: AgencyTypeMaster[];
  serviceTiers?: ServiceTierMaster[];
  extraChargeMasters?: ExtraChargeMaster[];
  initiationCodes?: InitiationCodeMaster[];
  currentUser: UserProfile | null;
  rbacMatrix: RbacMatrixState;
  draftDocChecklistMaster: AgreementDraftChecklistMasterItem[];
  onSaveDraftDocChecklistMaster: (items: AgreementDraftChecklistMasterItem[]) => void;
  verificationCheckConfigs?: AgreementVerificationCheckConfig[];
  onSaveVerificationCheckConfigs?: (configs: AgreementVerificationCheckConfig[]) => void;
  agreementTemplates?: AgreementTemplateMaster[];
  onSaveWorkflowRequest: (request: AgencyAgreementWorkflowRequest, toastMsg?: string) => void;
  onDeleteWorkflowRequest: (requestId: string) => void;
  onCompleteExecutionAndCreateAgreement: (request: AgencyAgreementWorkflowRequest) => string;
  onNavigateToAgreementRegister: () => void;
  onSwitchUser?: () => void;
  initialOpenRequestId?: string | null;
  onConsumeInitialOpenRequestId?: () => void;
}

const CONSTITUTION_OPTIONS: Array<{
  value: AgencyAgreementWorkflowRequest['constitutionType'];
  label: string;
}> = [
  { value: 'PRIVATE_LIMITED', label: 'Private Limited Company' },
  { value: 'PUBLIC_LIMITED', label: 'Public Limited Company' },
  { value: 'LLP', label: 'Limited Liability Partnership (LLP)' },
  { value: 'PARTNERSHIP', label: 'Partnership Firm' },
  { value: 'PROPRIETORSHIP', label: 'Sole Proprietorship' },
];

const DRAFT_DOC_CATEGORIES: Array<{
  value: AgreementDraftChecklistMasterItem['category'];
  label: string;
  badgeClass: string;
}> = [
  { value: 'LEGAL_MSA', label: 'Legal / MSA', badgeClass: 'bg-purple-50 text-purple-700 border-purple-200' },
  { value: 'COMMERCIAL_TARIFF', label: 'Commercial / Tariff', badgeClass: 'bg-blue-50 text-blue-700 border-blue-200' },
  { value: 'COMPLIANCE', label: 'Compliance', badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { value: 'SIGNATORY', label: 'Signatory Auth', badgeClass: 'bg-amber-50 text-amber-700 border-amber-200' },
  { value: 'OTHER', label: 'Other', badgeClass: 'bg-slate-100 text-slate-700 border-slate-200' },
];

const VERIFICATION_CATEGORIES: Array<{
  value: AgreementVerificationCheckConfig['category'];
  label: string;
  badgeClass: string;
}> = [
  { value: 'KYC_API', label: 'KYC API', badgeClass: 'bg-sky-50 text-sky-700 border-sky-200' },
  { value: 'TAX_COMPLIANCE', label: 'Tax / ITR', badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  { value: 'RISK_RCU', label: 'Risk / RCU', badgeClass: 'bg-amber-50 text-amber-800 border-amber-200' },
  { value: 'BANK_VERIFY', label: 'Bank Verify', badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { value: 'CUSTOM', label: 'Custom', badgeClass: 'bg-slate-100 text-slate-700 border-slate-200' },
];

const PAYLOAD_SOURCE_OPTIONS: Array<{
  value: NonNullable<AgreementVerificationCheckConfig['payloadSourceField']>;
  label: string;
}> = [
  { value: 'entityPan', label: 'Entity PAN (from Request Gen KYC)' },
  { value: 'gstin', label: 'GSTIN (from Request Gen KYC)' },
  { value: 'udyamNumber', label: 'UDYAM Reg No (from Request Gen KYC)' },
  { value: 'cinOrFirmRegNo', label: 'CIN / LLPIN / Reg No' },
  { value: 'bankAccountNo', label: 'Bank Account / IFSC' },
  { value: 'custom', label: 'Manual / Custom Identifier' },
];

function getVerificationCategoryMeta(cat: AgreementVerificationCheckConfig['category']) {
  return VERIFICATION_CATEGORIES.find((c) => c.value === cat) || VERIFICATION_CATEGORIES[4];
}

const CMR_RANKS = ['CMR-1', 'CMR-2', 'CMR-3', 'CMR-4', 'CMR-5', 'CMR-6', 'CMR-7', 'CMR-8', 'CMR-9', 'CMR-10'];

function formatNow(): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const min = String(now.getMinutes()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd} ${hh}:${min}`;
}

function todayIso(): string {
  return new Date().toISOString().split('T')[0];
}

function addYearsIso(baseIso: string, years: number): string {
  const d = new Date(baseIso || todayIso());
  d.setFullYear(d.getFullYear() + years);
  d.setDate(d.getDate() - 1);
  return d.toISOString().split('T')[0];
}

function getCategoryMeta(cat: AgreementDraftChecklistMasterItem['category']) {
  return DRAFT_DOC_CATEGORIES.find((c) => c.value === cat) || DRAFT_DOC_CATEGORIES[4];
}

function createEmptyLegalReview() {
  return {
    legalReviewRefNo: '',
    reviewerName: '',
    decision: 'PENDING' as const,
    stampDutyVerified: false,
    signaturesVerified: false,
    annexuresAndTariffVerified: false,
    draftChecklistVerified: false,
    remarks: '',
  };
}

export const AgencyAgreementWorkflowView: React.FC<AgencyAgreementWorkflowViewProps> = ({
  workflowRequests,
  agreements,
  branches,
  agencyTypes,
  serviceTiers = [],
  extraChargeMasters = [],
  initiationCodes = INITIAL_INITIATION_CODE_MASTERS,
  currentUser,
  rbacMatrix,
  draftDocChecklistMaster,
  onSaveDraftDocChecklistMaster,
  verificationCheckConfigs = INITIAL_VERIFICATION_CHECK_CONFIGS,
  onSaveVerificationCheckConfigs,
  agreementTemplates = INITIAL_AGREEMENT_TEMPLATES,
  onSaveWorkflowRequest,
  onDeleteWorkflowRequest,
  onCompleteExecutionAndCreateAgreement,
  onNavigateToAgreementRegister,
  onSwitchUser,
  initialOpenRequestId,
  onConsumeInitialOpenRequestId,
}) => {
  const [viewMode, setViewMode] = useState<'LIST' | 'CREATE' | 'DETAIL'>('LIST');
  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(null);
  const [activeInspectStage, setActiveInspectStage] =
    useState<AgencyAgreementWorkflowStage>('REQUEST_GENERATION');
  const [legalDraftViewMode, setLegalDraftViewMode] = useState<'PREVIEW' | 'EDIT'>('PREVIEW');

  // List filters
  const [searchQuery, setSearchQuery] = useState('');
  const [stageFilter, setStageFilter] = useState<'ALL' | AgencyAgreementWorkflowStage>('ALL');
  const [statusFilter, setStatusFilter] = useState<
    'ALL' | 'DRAFTED' | 'SENT_BACK' | 'APPROVAL_PENDING' | 'ACTIVATED' | 'REJECTED' | 'SUPERSEDED'
  >('ALL');
  const [actionScopeFilter, setActionScopeFilter] = useState<'ALL' | 'PENDING_MY_ACTION'>('PENDING_MY_ACTION');
  const [deleteTarget, setDeleteTarget] = useState<{ requestId: string; agencyName: string } | null>(null);
  const [alertModal, setAlertModal] = useState<{ title: string; message: string } | null>(null);
  const [makerRejectModal, setMakerRejectModal] = useState<{
    mode: 'CREATE' | 'DETAIL';
    stageLabel: string;
    reason: string;
    error?: string;
  } | null>(null);
  const [sendBackModal, setSendBackModal] = useState<{
    source:
      | 'NCM_APPROVER'
      | 'VERIFICATION_RECO'
      | 'COMMITTEE_APPROVER'
      | 'LEGAL_DRAFT_RECO'
      | 'LEGAL_APPROVER'
      | 'EXECUTION_RECO'
      | 'LEGAL_SIGNOFF_APPROVER';
    fromLabel: string;
    targetLabel: string;
    justification: string;
    error?: string;
  } | null>(null);
  const [auditModalRequest, setAuditModalRequest] = useState<AgencyAgreementWorkflowRequest | null>(null);
  const [openRowActionMenu, setOpenRowActionMenu] = useState<{
    req: AgencyAgreementWorkflowRequest;
    isSuperseded: boolean;
    isRoleRestricted: boolean;
    historyCount: number;
    top: number;
    left: number;
    openUpward: boolean;
  } | null>(null);
  const [branchSearch, setBranchSearch] = useState('');

  // Renew / Amend Executed Agreement Picker Modal
  const [isRenewAmendModalOpen, setIsRenewAmendModalOpen] = useState(false);
  const [renewAmendSearch, setRenewAmendSearch] = useState('');
  const [renewAmendMode, setRenewAmendMode] = useState<'RENEWAL' | 'AMENDMENT'>('RENEWAL');
  const [renewAmendSelectedAgreementId, setRenewAmendSelectedAgreementId] = useState<string>('');
  const [renewAmendReason, setRenewAmendReason] = useState('');
  const [renewAmendError, setRenewAmendError] = useState<string | null>(null);

  // Working form copy for CREATE or DETAIL editing
  const [draftReq, setDraftReq] = useState<AgencyAgreementWorkflowRequest | null>(null);

  // Configurable Draft Checklist Master Modal state
  const [isChecklistConfigOpen, setIsChecklistConfigOpen] = useState(false);
  const [workingChecklistMaster, setWorkingChecklistMaster] = useState<AgreementDraftChecklistMasterItem[]>(
    []
  );
  const [editingMasterItemId, setEditingMasterItemId] = useState<string | null>(null);
  const [cfgDocName, setCfgDocName] = useState('');
  const [cfgCategory, setCfgCategory] =
    useState<AgreementDraftChecklistMasterItem['category']>('LEGAL_MSA');
  const [cfgMandatory, setCfgMandatory] = useState(true);
  const [cfgAgencyTypes, setCfgAgencyTypes] = useState<string[]>(['ALL']);
  const [cfgDescription, setCfgDescription] = useState('');

  // Configurable Verification Checks & API Modal state (Stage 4)
  const [isVerificationConfigOpen, setIsVerificationConfigOpen] = useState(false);
  const [workingVerConfigs, setWorkingVerConfigs] = useState<AgreementVerificationCheckConfig[]>([]);
  const [editingVerConfigId, setEditingVerConfigId] = useState<string | null>(null);
  const [verCode, setVerCode] = useState('');
  const [verName, setVerName] = useState('');
  const [verCategory, setVerCategory] =
    useState<AgreementVerificationCheckConfig['category']>('KYC_API');
  const [verMode, setVerMode] =
    useState<AgreementVerificationCheckConfig['executionMode']>('API');
  const [verProvider, setVerProvider] = useState('');
  const [verEndpoint, setVerEndpoint] = useState('');
  const [verMethod, setVerMethod] = useState<'POST' | 'GET'>('POST');
  const [verAuthType, setVerAuthType] =
    useState<AgreementVerificationCheckConfig['authType']>('API_KEY');
  const [verTimeoutMs, setVerTimeoutMs] = useState('10000');
  const [verSourceField, setVerSourceField] =
    useState<NonNullable<AgreementVerificationCheckConfig['payloadSourceField']>>('entityPan');
  const [verActionLabel, setVerActionLabel] = useState('');
  const [verAgencyTypes, setVerAgencyTypes] = useState<string[]>(['ALL']);
  const [verMandatory, setVerMandatory] = useState(true);
  const [verDescription, setVerDescription] = useState('');
  const [runningCheckIds, setRunningCheckIds] = useState<Record<string, boolean>>({});

  // Legal Draft Copy Preview Modal state
  const [isDraftPreviewOpen, setIsDraftPreviewOpen] = useState(false);
  const [draftCopied, setDraftCopied] = useState(false);

  // Inline row-wise Identification Details addition state (Stage 1)
  const [newIdPurpose, setNewIdPurpose] =
    useState<AgencyIdentificationItem['purpose']>('REGISTRATION');
  const [newIdDocType, setNewIdDocType] = useState<string>('CIN / LLPIN / Firm Registration');
  const [newIdCustomType, setNewIdCustomType] = useState('');
  const [newIdNumber, setNewIdNumber] = useState('');
  const [newIdFileName, setNewIdFileName] = useState('');

  // Stage 3: Add additional identification check inline state
  const [addVerIdType, setAddVerIdType] = useState('Shop & Establishment License');
  const [addVerCustomIdType, setAddVerCustomIdType] = useState('');
  const [addVerIdNumber, setAddVerIdNumber] = useState('');
  const [addVerMode, setAddVerMode] = useState<'API' | 'MANUAL'>('API');

  // Stage 2: Modal form states for clean & minimal Due Diligence screen
  const [isAddIdCheckModalOpen, setIsAddIdCheckModalOpen] = useState(false);
  const [docFormModal, setDocFormModal] = useState<{
    mode: 'ADD' | 'EDIT';
    docId?: string;
    docName?: string;
    masterItemId: string;
    customName: string;
    documentNumber: string;
    fileName: string;
    uploadDate: string;
    status: AgreementWorkflowDraftDoc['status'];
    error?: string;
  } | null>(null);
  const [rcuFormModal, setRcuFormModal] = useState<{
    rcuRefNumber: string;
    rcuAgencyName: string;
    reportStatus: AgreementWorkflowRcuDetails['reportStatus'];
    reportFileName: string;
    remarks: string;
    error?: string;
  } | null>(null);

  // Stage 3: Add more document as per checklist inline state
  const [addDocMasterId, setAddDocMasterId] = useState<string>('');
  const [addDocCustomName, setAddDocCustomName] = useState('');
  const [addDocRefNo, setAddDocRefNo] = useState('');
  const [addDocFileName, setAddDocFileName] = useState('');

  // RBAC permissions for role-gated stages & Stage 1 NCM Recommendation
  const canActionNcm = hasOperationalPermission(currentUser, 'agreementNcmApproval', rbacMatrix);
  const canActionLegal = hasOperationalPermission(currentUser, 'agreementLegalConcurrence', rbacMatrix);
  const isDedicatedNcmOnly =
    canActionNcm && !canActionLegal && currentUser?.role !== 'BANK_ADMIN';
  const isDedicatedLegalOnly =
    canActionLegal && !canActionNcm && currentUser?.role !== 'BANK_ADMIN';
  const canInitiateAndRunCibil = !isDedicatedNcmOnly && !isDedicatedLegalOnly;

  // Stage 1 sub-phase helper (Maker: Initiator / Credit Manager -> Checker: NCM Authority)
  // Only routes to NCM Authority once the Maker explicitly clicks Submit (never on CIBIL pull or Save Draft).
  const isPendingNcmRecommendation = (req: AgencyAgreementWorkflowRequest): boolean => {
    if (req.workflowStatus !== 'IN_PROGRESS') return false;
    if (normalizeWorkflowStage(req.currentStage) !== 'REQUEST_GENERATION') return false;
    return req.ncmRecommendation?.submittedForRecommendation === true;
  };

  // Stage 3 sub-phase helper (Maker: Initiator / Credit Manager -> Checker: Legal Team)
  // Only routes to Legal Team once the Maker explicitly clicks Submit (never on Draft Generate or Save Draft).
  const isPendingLegalDraftAuth = (req: AgencyAgreementWorkflowRequest): boolean => {
    if (req.workflowStatus !== 'IN_PROGRESS') return false;
    if (normalizeWorkflowStage(req.currentStage) !== 'LEGAL_CONCURRENCE') return false;
    return req.legalConcurrence?.submittedForLegalAuth === true;
  };

  const effectiveChecklistMaster = useMemo(
    () =>
      draftDocChecklistMaster && draftDocChecklistMaster.length > 0
        ? draftDocChecklistMaster
        : INITIAL_DRAFT_DOC_CHECKLIST_MASTER,
    [draftDocChecklistMaster]
  );

  const effectiveVerificationConfigs = useMemo(
    () =>
      verificationCheckConfigs && verificationCheckConfigs.length > 0
        ? verificationCheckConfigs
        : INITIAL_VERIFICATION_CHECK_CONFIGS,
    [verificationCheckConfigs]
  );

  const effectiveTemplates = useMemo(() => {
    const list =
      agreementTemplates && agreementTemplates.length > 0
        ? agreementTemplates
        : INITIAL_AGREEMENT_TEMPLATES;
    const active = list.filter((t) => t.isActive !== false);
    return active.length > 0 ? active : list;
  }, [agreementTemplates]);

  const activeBranches = useMemo(
    () => branches.filter((b) => (b.status ?? 'ACTIVE') === 'ACTIVE'),
    [branches]
  );

  const activeAgencyTypes = useMemo(
    () =>
      agencyTypes.filter(
        (t) => t.isActive === true || (t.isActive === undefined && (t as any).status !== 'Inactive')
      ),
    [agencyTypes]
  );

  const effectiveServiceTiers = useMemo(() => {
    const list = serviceTiers && serviceTiers.length > 0 ? serviceTiers : INITIAL_SERVICE_TIER_MASTERS;
    return list.filter((t) => t.isActive !== false);
  }, [serviceTiers]);

  const effectiveInitiationCodes = useMemo(() => {
    const list =
      initiationCodes && initiationCodes.length > 0
        ? initiationCodes
        : INITIAL_INITIATION_CODE_MASTERS;
    return list.filter((c) => c.status === 'ACTIVE' || c.isActive === true);
  }, [initiationCodes]);

  const effectiveExtraCharges = useMemo(() => {
    const list =
      extraChargeMasters && extraChargeMasters.length > 0
        ? extraChargeMasters
        : INITIAL_EXTRA_CHARGE_MASTERS;
    return list.filter((c) => c.isActive !== false);
  }, [extraChargeMasters]);

  // Agency-Type Filtered Billing Masters (100% Inline with Agreement Register & Billing Process)
  const applicableTierOptions = useMemo(() => {
    const targetAgencyType = (draftReq?.agencyType || '').trim().toUpperCase();
    const targetAgencyTypeName = (draftReq?.agencyTypeName || '').trim().toUpperCase();
    if (!targetAgencyType) {
      return effectiveServiceTiers.map((st) => ({
        value: st.tierName || st.tierCode,
        label: st.tierName,
        code: st.tierCode,
        defaultFee: st.standardBaseFee || 5000,
      }));
    }
    const filtered = effectiveServiceTiers.filter((st) => {
      const stCode = (st.agencyTypeCode || '').trim().toUpperCase();
      const stName = (st.agencyTypeName || '').trim().toUpperCase();
      if (stCode === targetAgencyType || stName === targetAgencyType) return true;
      if (targetAgencyTypeName && (stCode === targetAgencyTypeName || stName === targetAgencyTypeName))
        return true;
      if (!stCode && !stName && (targetAgencyType === 'VALUER' || targetAgencyType.includes('VAL')))
        return true;
      return false;
    });
    return filtered.map((st) => ({
      value: st.tierName || st.tierCode,
      label: st.tierName,
      code: st.tierCode,
      defaultFee: st.standardBaseFee || 5000,
    }));
  }, [effectiveServiceTiers, draftReq?.agencyType, draftReq?.agencyTypeName]);

  const applicableInitiationCodes = useMemo(() => {
    const selectedTypeClean = (draftReq?.agencyType || '').trim().toUpperCase();
    const selectedTypeNameClean = (draftReq?.agencyTypeName || '').trim().toUpperCase();
    if (!selectedTypeClean) return effectiveInitiationCodes;
    return effectiveInitiationCodes.filter((ic) => {
      const code = (ic.agencyTypeCode || '').trim().toUpperCase();
      const name = (ic.agencyTypeName || '').trim().toUpperCase();
      if (code === selectedTypeClean || name === selectedTypeClean) return true;
      if (selectedTypeNameClean && (code === selectedTypeNameClean || name === selectedTypeNameClean))
        return true;
      if (!code && !name && (selectedTypeClean === 'VALUER' || selectedTypeClean.includes('VAL')))
        return true;
      return false;
    });
  }, [effectiveInitiationCodes, draftReq?.agencyType, draftReq?.agencyTypeName]);

  const applicableServiceTypeKeys = useMemo(() => {
    if (applicableInitiationCodes.length > 0) {
      return Array.from(
        new Set(applicableInitiationCodes.map((c) => resolveInitiationTariffKey(c) || c.name || c.code))
      );
    }
    return ['New', 'Subsequent', 'Desktop'];
  }, [applicableInitiationCodes]);

  const applicableExtraMasters = useMemo(() => {
    const targetAgencyType = (draftReq?.agencyType || '').trim().toUpperCase();
    const targetAgencyTypeName = (draftReq?.agencyTypeName || '').trim().toUpperCase();
    if (!targetAgencyType) return effectiveExtraCharges;
    return effectiveExtraCharges.filter((e) => {
      if (!e.mappedAgencyTypeCodes || e.mappedAgencyTypeCodes.length === 0) return false;
      return e.mappedAgencyTypeCodes.some((code) => {
        const c = code.trim().toUpperCase();
        return c === targetAgencyType || (targetAgencyTypeName && c === targetAgencyTypeName);
      });
    });
  }, [effectiveExtraCharges, draftReq?.agencyType, draftReq?.agencyTypeName]);

  const getEffectiveRequestVersion = (req: AgencyAgreementWorkflowRequest): number => {
    if (typeof req.targetVersionNumber === 'number' && req.targetVersionNumber > 0) {
      return req.targetVersionNumber;
    }
    if (req.requestType === 'RENEWAL' || req.requestType === 'AMENDMENT') {
      return (req.baseVersionNumber || 1) + 1;
    }
    return 1;
  };

  const getSupersededInfo = (
    req: AgencyAgreementWorkflowRequest
  ): { supersedingRequest: AgencyAgreementWorkflowRequest | null; activeVersionNumber: number } | null => {
    const agrId = req.generatedAgreementId || req.parentAgreementId;
    if (!agrId) return null;
    const reqVer = getEffectiveRequestVersion(req);

    const completedSiblings = workflowRequests
      .filter(
        (other) =>
          other.requestId !== req.requestId &&
          other.workflowStatus === 'COMPLETED' &&
          (other.generatedAgreementId === agrId || other.parentAgreementId === agrId)
      )
      .sort((a, b) => {
        const verDiff = getEffectiveRequestVersion(b) - getEffectiveRequestVersion(a);
        if (verDiff !== 0) return verDiff;
        const timeDiff = (b.agreementCreatedAt || b.requestedAt || '').localeCompare(
          a.agreementCreatedAt || a.requestedAt || ''
        );
        if (timeDiff !== 0) return timeDiff;
        return b.requestId.localeCompare(a.requestId);
      });

    const latestCompleted = completedSiblings[0] || null;
    if (latestCompleted) {
      const latestVer = getEffectiveRequestVersion(latestCompleted);
      if (latestVer > reqVer) {
        return { supersedingRequest: latestCompleted, activeVersionNumber: latestVer };
      }
      if (req.workflowStatus !== 'COMPLETED' && latestVer >= reqVer) {
        return { supersedingRequest: latestCompleted, activeVersionNumber: latestVer };
      }
      if (
        latestVer === reqVer &&
        req.workflowStatus === 'COMPLETED' &&
        (latestCompleted.agreementCreatedAt || '') > (req.agreementCreatedAt || '')
      ) {
        return { supersedingRequest: latestCompleted, activeVersionNumber: latestVer };
      }
    }

    const liveAgr = agreements.find((a) => a.agreementId === agrId);
    if (liveAgr) {
      const liveVer = getActiveChargeMatrixVersion(liveAgr).versionNumber;
      if (liveVer > reqVer || (req.workflowStatus !== 'COMPLETED' && liveVer >= reqVer)) {
        return { supersedingRequest: latestCompleted, activeVersionNumber: liveVer };
      }
    }

    return null;
  };

  // Prevent duplicate open Renewals / Amendments for the same Agreement ID
  const getActiveOpenLifecycleRequest = (
    agreementId?: string
  ): AgencyAgreementWorkflowRequest | null => {
    if (!agreementId) return null;
    return (
      workflowRequests.find(
        (r) =>
          r.workflowStatus === 'IN_PROGRESS' &&
          (r.requestType === 'RENEWAL' || r.requestType === 'AMENDMENT') &&
          (r.parentAgreementId === agreementId || r.generatedAgreementId === agreementId) &&
          !getSupersededInfo(r)
      ) || null
    );
  };

  // Role-aware queue check for "Pending My Action" filter tab (4-Tab Maker-Checker)
  // Unsubmitted draft cases stay visible in the Maker/creator's Pending Tasks and never enter Checker queues.
  const isPendingMyAction = (req: AgencyAgreementWorkflowRequest): boolean => {
    if (req.workflowStatus !== 'IN_PROGRESS') return false;
    if (getSupersededInfo(req)) return false;
    const stage = normalizeWorkflowStage(req.currentStage);
    if (stage === 'AGREEMENT_CREATED') return false;
    const isCreatorDraftOwner = Boolean(
      currentUser?.name &&
        req.requestedBy &&
        req.requestedBy.trim().toLowerCase() === currentUser.name.trim().toLowerCase()
    );
    const canSeeMakerDraft = canInitiateAndRunCibil || isCreatorDraftOwner;
    // Tab 1: Initiation & CIBIL (Maker Draft -> Checker: NCM Authority)
    if (stage === 'REQUEST_GENERATION') {
      return isPendingNcmRecommendation(req) ? canActionNcm : canSeeMakerDraft;
    }
    // Tab 2: Verification (Maker Draft -> Checker: Committee Approval)
    if (stage === 'VERIFICATION') return canSeeMakerDraft;
    if (stage === 'COMMITTEE_APPROVAL') return canActionNcm;
    // Tab 3: Legal Drafting (Maker Draft -> Checker: Legal Team)
    if (stage === 'LEGAL_CONCURRENCE') {
      return isPendingLegalDraftAuth(req) ? canActionLegal : canSeeMakerDraft;
    }
    // Tab 4: Execution (Maker Draft -> Checker: Legal Team)
    if (stage === 'EXECUTION') return canSeeMakerDraft;
    if (stage === 'LEGAL_REVIEW') return canActionLegal;
    return false;
  };

  const pendingMyActionCount = useMemo(
    () => workflowRequests.filter((req) => isPendingMyAction(req)).length,
    [workflowRequests, agreements, canActionNcm, canActionLegal, currentUser?.role]
  );

  const getRequestTypeDisplay = (req: AgencyAgreementWorkflowRequest) => {
    if (req.requestType === 'RENEWAL') {
      return {
        label: 'Renewal',
        className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      };
    }
    if (req.requestType === 'AMENDMENT') {
      return {
        label: 'Amendment',
        className: 'bg-indigo-50 text-indigo-700 border-indigo-200',
      };
    }
    return {
      label: 'New',
      className: 'bg-slate-100 text-slate-700 border-slate-200',
    };
  };

  const getStageTrackingStatus = (
    req: AgencyAgreementWorkflowRequest
  ): {
    code: 'DRAFTED' | 'SENT_BACK' | 'APPROVAL_PENDING' | 'ACTIVATED' | 'REJECTED' | 'SUPERSEDED';
    label: string;
    detail: string;
    dotClass: string;
    textClass: string;
  } => {
    const supersededInfo = getSupersededInfo(req);
    if (supersededInfo) {
      return {
        code: 'SUPERSEDED',
        label: 'Superseded',
        detail: `Superseded by v${supersededInfo.activeVersionNumber}.0`,
        dotClass: 'bg-slate-400',
        textClass: 'text-slate-500',
      };
    }
    if (
      req.workflowStatus === 'COMPLETED' ||
      normalizeWorkflowStage(req.currentStage) === 'AGREEMENT_CREATED'
    ) {
      return {
        code: 'ACTIVATED',
        label: 'Activated',
        detail: 'Agreement activated and published to register',
        dotClass: 'bg-emerald-500',
        textClass: 'text-emerald-700',
      };
    }
    if (req.workflowStatus === 'REJECTED') {
      return {
        code: 'REJECTED',
        label: 'Rejected',
        detail: 'Request rejected and closed',
        dotClass: 'bg-rose-500',
        textClass: 'text-rose-700',
      };
    }
    const normalized = normalizeWorkflowStage(req.currentStage);
    const latestHistory =
      req.stageHistory && req.stageHistory.length > 0
        ? req.stageHistory[req.stageHistory.length - 1]
        : null;
    const isSentBackPendingRework = latestHistory?.decision === 'SENT_BACK';

    if (normalized === 'REQUEST_GENERATION') {
      if (isPendingNcmRecommendation(req)) {
        return {
          code: 'APPROVAL_PENDING',
          label: 'Approval Pending',
          detail: 'Pending NCM Authority approval',
          dotClass: 'bg-amber-500',
          textClass: 'text-amber-700',
        };
      }
      return isSentBackPendingRework
        ? {
            code: 'SENT_BACK',
            label: 'Sent Back',
            detail: 'Returned to Recommender for rework',
            dotClass: 'bg-amber-500',
            textClass: 'text-amber-700',
          }
        : {
            code: 'DRAFTED',
            label: 'Drafted',
            detail: 'Saved by Recommender · Pending submission',
            dotClass: 'bg-slate-400',
            textClass: 'text-slate-700',
          };
    }
    if (normalized === 'COMMITTEE_APPROVAL') {
      return {
        code: 'APPROVAL_PENDING',
        label: 'Approval Pending',
        detail: 'Pending Committee Authority approval',
        dotClass: 'bg-amber-500',
        textClass: 'text-amber-700',
      };
    }
    if (normalized === 'LEGAL_CONCURRENCE') {
      if (isPendingLegalDraftAuth(req)) {
        return {
          code: 'APPROVAL_PENDING',
          label: 'Approval Pending',
          detail: 'Pending Legal Team vetting & lock',
          dotClass: 'bg-amber-500',
          textClass: 'text-amber-700',
        };
      }
      return isSentBackPendingRework
        ? {
            code: 'SENT_BACK',
            label: 'Sent Back',
            detail: 'Returned to Recommender for revision',
            dotClass: 'bg-amber-500',
            textClass: 'text-amber-700',
          }
        : {
            code: 'DRAFTED',
            label: 'Drafted',
            detail: 'Contract draft in progress by Recommender',
            dotClass: 'bg-slate-400',
            textClass: 'text-slate-700',
          };
    }
    if (normalized === 'LEGAL_REVIEW') {
      return {
        code: 'APPROVAL_PENDING',
        label: 'Approval Pending',
        detail: 'Pending Final Legal Sign-Off',
        dotClass: 'bg-amber-500',
        textClass: 'text-amber-700',
      };
    }
    return isSentBackPendingRework
      ? {
          code: 'SENT_BACK',
          label: 'Sent Back',
          detail: 'Returned to Recommender for rework',
          dotClass: 'bg-amber-500',
          textClass: 'text-amber-700',
        }
      : {
          code: 'DRAFTED',
          label: 'Drafted',
          detail: 'In progress by Recommender · Pending submission',
          dotClass: 'bg-slate-400',
          textClass: 'text-slate-700',
        };
  };

  const filteredRequests = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return workflowRequests.filter((req) => {
      if (actionScopeFilter === 'PENDING_MY_ACTION' && !isPendingMyAction(req)) return false;
      const normalizedStage = normalizeWorkflowStage(req.currentStage);
      if (stageFilter !== 'ALL' && mapStageToStepperKey(normalizedStage) !== stageFilter) return false;
      if (statusFilter !== 'ALL' && getStageTrackingStatus(req).code !== statusFilter) return false;
      if (!q) return true;
      const typeLabel =
        req.requestType === 'RENEWAL'
          ? 'renewal'
          : req.requestType === 'AMENDMENT'
          ? 'amendment'
          : 'new agreement';
      return (
        req.requestId.toLowerCase().includes(q) ||
        typeLabel.includes(q) ||
        req.agencyName.toLowerCase().includes(q) ||
        req.agencyPrincipalName.toLowerCase().includes(q) ||
        (req.agencyTypeName || '').toLowerCase().includes(q) ||
        (req.generatedAgreementId || '').toLowerCase().includes(q) ||
        (req.parentAgreementId || '').toLowerCase().includes(q) ||
        (req.kycDetails?.entityPan || '').toLowerCase().includes(q)
      );
    });
  }, [
    workflowRequests,
    agreements,
    searchQuery,
    stageFilter,
    statusFilter,
    actionScopeFilter,
    canActionNcm,
    canActionLegal,
    currentUser?.role,
  ]);

  const normalizeWorkflowRequest = (
    raw: AgencyAgreementWorkflowRequest
  ): AgencyAgreementWorkflowRequest => {
    const deepCopy: AgencyAgreementWorkflowRequest = JSON.parse(JSON.stringify(raw));
    deepCopy.currentStage = normalizeWorkflowStage(deepCopy.currentStage);
    deepCopy.kycDetails = {
      entityPan: '',
      gstin: '',
      cinOrFirmRegNo: '',
      udyamNumber: '',
      principalPan: '',
      poiDocType: POI_DOC_TYPES[0],
      poiFileName: '',
      poaDocType: POA_DOC_TYPES[0],
      poaFileName: '',
      bankName: '',
      bankAccountNo: '',
      ifscCode: '',
      beneficiaryName: '',
      checklist: createDefaultKycChecklist(),
      ...(deepCopy.kycDetails || {}),
    };
    deepCopy.ncmRecommendation = {
      submittedForRecommendation: deepCopy.ncmRecommendation?.submittedForRecommendation,
      submittedForRecommendationAt: deepCopy.ncmRecommendation?.submittedForRecommendationAt,
      submittedForRecommendationBy: deepCopy.ncmRecommendation?.submittedForRecommendationBy,
      recommendedBy:
        deepCopy.ncmRecommendation?.recommendedBy ||
        (deepCopy.ncmApproval?.decision === 'APPROVED' ? deepCopy.ncmApproval?.approverName || '' : ''),
      recommendationStatus:
        deepCopy.ncmRecommendation?.recommendationStatus ||
        (deepCopy.ncmApproval?.decision === 'APPROVED' ? 'RECOMMENDED' : 'PENDING'),
      suggestedMaxFeeCap:
        deepCopy.ncmRecommendation?.suggestedMaxFeeCap ?? deepCopy.ncmApproval?.approvedMaxFeeCap,
      remarks: deepCopy.ncmRecommendation?.remarks || deepCopy.ncmApproval?.remarks || '',
      recommendedAt: deepCopy.ncmRecommendation?.recommendedAt,
    };
    deepCopy.verificationDetails = {
      ...(deepCopy.verificationDetails || {}),
      checks: buildVerificationItemsFromConfig(effectiveVerificationConfigs, deepCopy),
    };
    deepCopy.committeeApproval = {
      committeeRefNo:
        deepCopy.committeeApproval?.committeeRefNo || deepCopy.ncmApproval?.approvalRefNo || '',
      committeeName:
        deepCopy.committeeApproval?.committeeName || 'Empanelment & Vendor Approval Committee',
      meetingDate: deepCopy.committeeApproval?.meetingDate || todayIso(),
      chairpersonName:
        deepCopy.committeeApproval?.chairpersonName || deepCopy.ncmApproval?.approverName || '',
      committeeMembers:
        deepCopy.committeeApproval?.committeeMembers ||
        'NCM, Head - Collateral Ops, Credit Risk Representative',
      decision: deepCopy.committeeApproval?.decision || deepCopy.ncmApproval?.decision || 'PENDING',
      approvedMaxFeeCap:
        deepCopy.committeeApproval?.approvedMaxFeeCap ?? deepCopy.ncmApproval?.approvedMaxFeeCap,
      conditions: deepCopy.committeeApproval?.conditions || deepCopy.ncmApproval?.conditions || '',
      remarks: deepCopy.committeeApproval?.remarks || deepCopy.ncmApproval?.remarks || '',
      decidedAt: deepCopy.committeeApproval?.decidedAt || deepCopy.ncmApproval?.decidedAt,
    };
    const matchedTemplate = findDefaultTemplateForRequest(effectiveTemplates, deepCopy);
    deepCopy.legalConcurrence = {
      draftTemplateId: deepCopy.legalConcurrence?.draftTemplateId || matchedTemplate?.id,
      draftTemplateName:
        deepCopy.legalConcurrence?.draftTemplateName ||
        matchedTemplate?.templateName ||
        (deepCopy.agencyType === 'FI' ? LEGAL_DRAFT_TEMPLATES[1] : LEGAL_DRAFT_TEMPLATES[0]),
      governingJurisdiction:
        deepCopy.legalConcurrence?.governingJurisdiction ||
        [deepCopy.city, deepCopy.state].filter(Boolean).join(', ') ||
        'Mumbai, Maharashtra',
      ...deepCopy.legalConcurrence,
    };
    deepCopy.draftFinal = {
      ...deepCopy.draftFinal,
      draftDocuments: buildDraftDocumentsFromMaster(
        effectiveChecklistMaster,
        deepCopy.agencyType,
        deepCopy.draftFinal?.draftDocuments || []
      ),
    };
    deepCopy.legalReview = {
      ...createEmptyLegalReview(),
      ...(deepCopy.legalReview || {}),
    };
    return deepCopy;
  };

  const createBlankWorkflowRequest = (): AgencyAgreementWorkflowRequest => {
    const start = todayIso();
    const expiry = addYearsIso(start, 2);
    const defaultBranch =
      activeBranches.find((b) => b.branchCode === currentUser?.branchCode) || activeBranches[0];
    const defaultAgencyType = activeAgencyTypes[0];
    const agencyTypeCode = defaultAgencyType?.typeCode || 'VALUER';

    const blank: AgencyAgreementWorkflowRequest = {
      requestId: generateNextWorkflowRequestId(workflowRequests),
      currentStage: 'REQUEST_GENERATION',
      workflowStatus: 'IN_PROGRESS',
      agencyType: agencyTypeCode,
      agencyTypeName: defaultAgencyType?.typeName || 'Valuer',
      agencyName: '',
      constitutionType: 'PRIVATE_LIMITED',
      registrationNo: '',
      agencyPrincipalName: '',
      mobileNo: '',
      emailId: '',
      registeredAddress: '',
      city: '',
      state: '',
      pincode: '',
      initiatingBranchCode: defaultBranch?.branchCode || 'BLR-HSR',
      initiatingBranchName: defaultBranch?.branchName || 'Bangalore - HSR Layout Hub',
      serviceBranchCodes: defaultBranch ? [defaultBranch.branchCode] : [],
      serviceBranchNames: defaultBranch ? [defaultBranch.branchName] : [],
      serviceGeoLimit: 'Within 25 KM radius from servicing branch municipal boundary',
      proposedStartDate: start,
      proposedExpiryDate: expiry,
      businessJustification: '',
      requestedBy: currentUser?.name || 'Bank Admin',
      requestedAt: formatNow(),
      kycDetails: {
        entityPan: '',
        gstin: '',
        cinOrFirmRegNo: '',
        udyamNumber: '',
        principalPan: '',
        poiDocType: POI_DOC_TYPES[0],
        poiFileName: '',
        poaDocType: POA_DOC_TYPES[0],
        poaFileName: '',
        bankName: '',
        bankAccountNo: '',
        ifscCode: '',
        beneficiaryName: '',
        checklist: createDefaultKycChecklist(),
        kycRemarks: '',
      },
      cibilDetails: {
        cibilRefNumber: '',
        commercialCmrRank: '',
        principalCibilScore: '',
        rbiCautionListStatus: 'PENDING',
        ibaCautionListStatus: 'PENDING',
        bureauOutcome: 'PENDING',
        remarks: '',
      },
      ncmRecommendation: {
        submittedForRecommendation: false,
        recommendedBy: '',
        recommendationStatus: 'PENDING',
        suggestedMaxFeeCap: 15000,
        remarks: '',
      },
      ncmApproval: {
        approvalRefNo: '',
        approverName: '',
        approverDesignation: 'Empanelment Committee',
        decision: 'PENDING',
        approvedMaxFeeCap: 15000,
        conditions: '',
        remarks: '',
      },
      verificationDetails: {
        checks: [],
        remarks: '',
      },
      committeeApproval: {
        committeeRefNo: '',
        committeeName: 'Empanelment & Vendor Approval Committee',
        meetingDate: start,
        chairpersonName: '',
        committeeMembers: 'NCM, Head - Collateral Ops, Credit Risk Representative',
        decision: 'PENDING',
        approvedMaxFeeCap: 15000,
        conditions: '',
        remarks: '',
      },
      legalConcurrence: {
        legalRefNo: '',
        legalCounselName: '',
        decision: 'PENDING',
        constitutionVetted: false,
        indemnityClauseVetted: false,
        rbiOutsourcingCompliant: false,
        stampDutyJurisdictionConfirmed: false,
        draftTemplateName:
          agencyTypeCode === 'FI' ? LEGAL_DRAFT_TEMPLATES[1] : LEGAL_DRAFT_TEMPLATES[0],
        governingJurisdiction: '',
        deviationNotes: '',
        remarks: '',
      },
      draftFinal: {
        draftVersion: 'v1.0-FINAL',
        draftDocumentName: '',
        contractStartDate: start,
        contractExpiryDate: expiry,
        finalServiceGeoLimit: 'Within 25 KM radius from servicing branch municipal boundary',
        tariffs: [],
        extraCharges: [
          {
            id: `WEXT-${Date.now()}`,
            chargeType: 'OGL',
            charge: 25,
            applicableFrom: start,
            notes: 'Per KM beyond agreed branch geo limit',
            trail: [],
          },
        ],
        draftDocuments: buildDraftDocumentsFromMaster(effectiveChecklistMaster, agencyTypeCode, []),
        agencyDraftAccepted: false,
        bankDraftVerified: false,
        remarks: '',
      },
      executionDetails: {
        executionMode: 'E_STAMP_ESIGN',
        stampPaperNumber: '',
        stampDutyAmount: 500,
        executionDate: '',
        agencySignatoryName: '',
        agencySignedDate: '',
        bankSignatoryName: currentUser?.name || '',
        bankSignatoryDesignation: currentUser?.designation || 'VP - Credit Operations',
        bankCounterSignedDate: '',
        executedDocumentName: '',
        remarks: '',
      },
      legalReview: createEmptyLegalReview(),
      stageHistory: [],
    };
    blank.verificationDetails = {
      checks: buildVerificationItemsFromConfig(effectiveVerificationConfigs, blank),
      remarks: '',
    };
    return blank;
  };

  const handleOpenCreate = () => {
    setDraftReq(createBlankWorkflowRequest());
    setBranchSearch('');
    setViewMode('CREATE');
  };

  const handleOpenDetail = (req: AgencyAgreementWorkflowRequest) => {
    const normalized = normalizeWorkflowRequest(req);
    setSelectedRequestId(req.requestId);
    setDraftReq(normalized);
    setActiveInspectStage(mapStageToStepperKey(normalized.currentStage));
    setLegalDraftViewMode('PREVIEW');
    setBranchSearch('');
    setViewMode('DETAIL');
  };

  useEffect(() => {
    if (!initialOpenRequestId) return;
    const target = workflowRequests.find((r) => r.requestId === initialOpenRequestId);
    if (target) {
      handleOpenDetail(target);
      onConsumeInitialOpenRequestId?.();
    }
  }, [initialOpenRequestId, workflowRequests]);

  const handleLaunchRenewalOrAmendment = (
    agreement: AgencyAgreement,
    mode: 'RENEWAL' | 'AMENDMENT',
    reason?: string
  ) => {
    const existingOpen = getActiveOpenLifecycleRequest(agreement.agreementId);
    if (existingOpen) {
      const existingTypeLabel = existingOpen.requestType === 'RENEWAL' ? 'Renewal' : 'Amendment';
      setRenewAmendError(
        `${agreement.agreementId} already has an open ${existingTypeLabel} request (${existingOpen.requestId}). Complete or close it before initiating another.`
      );
      return;
    }
    const trimmedReason = (reason || '').trim();
    if (!trimmedReason) {
      setRenewAmendError(
        `Please enter a mandatory business justification before initiating this ${
          mode === 'RENEWAL' ? 'Renewal' : 'Amendment'
        } transaction.`
      );
      return;
    }
    const newReq = createLifecycleWorkflowRequestFromAgreement({
      agreement,
      requestType: mode,
      existingWorkflows: workflowRequests,
      draftChecklistMaster: effectiveChecklistMaster,
      verificationConfigs: effectiveVerificationConfigs,
      requestedBy: currentUser?.name || 'Bank Officer',
      requestedByRole: currentUser?.role || 'BANK_ADMIN',
      reason: trimmedReason,
    });
    const modeLabel = mode === 'RENEWAL' ? 'Renewal' : 'Amendment';
    onSaveWorkflowRequest(
      newReq,
      `${modeLabel} request ${newReq.requestId} initiated for ${agreement.agreementId} (v${newReq.baseVersionNumber}.0 → v${newReq.targetVersionNumber}.0) and routed directly to Verification & Commercials.`
    );
    setIsRenewAmendModalOpen(false);
    setRenewAmendReason('');
    setRenewAmendError(null);
    handleOpenDetail(newReq);
  };

  const handleOpenRenewAmendModal = (
    defaultMode: 'RENEWAL' | 'AMENDMENT' = 'RENEWAL',
    presetAgreementId?: string
  ) => {
    setRenewAmendMode(defaultMode);
    setRenewAmendSearch('');
    setRenewAmendReason('');
    setRenewAmendError(null);
    const firstEligible =
      agreements.find((a) => !getActiveOpenLifecycleRequest(a.agreementId)) || agreements[0];
    setRenewAmendSelectedAgreementId(presetAgreementId || firstEligible?.agreementId || '');
    setIsRenewAmendModalOpen(true);
  };

  // =========================================================================
  // CONFIGURABLE DRAFT DOCUMENT CHECKLIST MASTER HANDLERS
  // =========================================================================
  const handleOpenChecklistConfig = () => {
    setWorkingChecklistMaster(JSON.parse(JSON.stringify(effectiveChecklistMaster)));
    setEditingMasterItemId(null);
    setCfgDocName('');
    setCfgCategory('LEGAL_MSA');
    setCfgMandatory(true);
    setCfgAgencyTypes(['ALL']);
    setCfgDescription('');
    setIsChecklistConfigOpen(true);
  };

  const handleToggleCfgAgencyType = (code: string) => {
    if (code === 'ALL') {
      setCfgAgencyTypes(['ALL']);
      return;
    }
    setCfgAgencyTypes((prev) => {
      const withoutAll = prev.filter((c) => c !== 'ALL');
      if (withoutAll.includes(code)) {
        const next = withoutAll.filter((c) => c !== code);
        return next.length === 0 ? ['ALL'] : next;
      }
      return [...withoutAll, code];
    });
  };

  const handleEditMasterChecklistItem = (item: AgreementDraftChecklistMasterItem) => {
    setEditingMasterItemId(item.id);
    setCfgDocName(item.docName);
    setCfgCategory(item.category);
    setCfgMandatory(item.mandatory);
    setCfgAgencyTypes(
      item.applicableAgencyTypes && item.applicableAgencyTypes.length > 0
        ? item.applicableAgencyTypes
        : ['ALL']
    );
    setCfgDescription(item.description || '');
  };

  const handleAddOrUpdateMasterChecklistItem = () => {
    if (!cfgDocName.trim()) {
      setAlertModal({
        title: 'Document Name Required',
        message: 'Please enter a document name for the draft checklist item.',
      });
      return;
    }
    if (editingMasterItemId) {
      setWorkingChecklistMaster((prev) =>
        prev.map((item) =>
          item.id === editingMasterItemId
            ? {
                ...item,
                docName: cfgDocName.trim(),
                category: cfgCategory,
                mandatory: cfgMandatory,
                applicableAgencyTypes: cfgAgencyTypes.length > 0 ? cfgAgencyTypes : ['ALL'],
                description: cfgDescription.trim() || undefined,
              }
            : item
        )
      );
      setEditingMasterItemId(null);
    } else {
      const newItem: AgreementDraftChecklistMasterItem = {
        id: `DRF-CHK-${String(Date.now()).slice(-5)}`,
        docName: cfgDocName.trim(),
        category: cfgCategory,
        mandatory: cfgMandatory,
        applicableAgencyTypes: cfgAgencyTypes.length > 0 ? cfgAgencyTypes : ['ALL'],
        description: cfgDescription.trim() || undefined,
        isActive: true,
      };
      setWorkingChecklistMaster((prev) => [...prev, newItem]);
    }
    setCfgDocName('');
    setCfgCategory('LEGAL_MSA');
    setCfgMandatory(true);
    setCfgAgencyTypes(['ALL']);
    setCfgDescription('');
  };

  const handleSaveChecklistConfig = () => {
    onSaveDraftDocChecklistMaster(workingChecklistMaster);
    // Immediately synchronize open request's draftDocuments with the updated master checklist
    if (draftReq) {
      setDraftReq({
        ...draftReq,
        draftFinal: {
          ...draftReq.draftFinal,
          draftDocuments: buildDraftDocumentsFromMaster(
            workingChecklistMaster,
            draftReq.agencyType,
            draftReq.draftFinal.draftDocuments || []
          ),
        },
      });
    }
    setIsChecklistConfigOpen(false);
  };

  // =========================================================================
  // CONFIGURABLE VERIFICATION CHECKS & API MASTER HANDLERS (STAGE 4)
  // =========================================================================
  const resetVerConfigForm = () => {
    setEditingVerConfigId(null);
    setVerCode('');
    setVerName('');
    setVerCategory('KYC_API');
    setVerMode('API');
    setVerProvider('');
    setVerEndpoint('');
    setVerMethod('POST');
    setVerAuthType('API_KEY');
    setVerTimeoutMs('10000');
    setVerSourceField('entityPan');
    setVerActionLabel('');
    setVerAgencyTypes(['ALL']);
    setVerMandatory(true);
    setVerDescription('');
  };

  const handleOpenVerificationConfig = () => {
    setWorkingVerConfigs(JSON.parse(JSON.stringify(effectiveVerificationConfigs)));
    resetVerConfigForm();
    setIsVerificationConfigOpen(true);
  };

  const handleToggleVerAgencyType = (code: string) => {
    if (code === 'ALL') {
      setVerAgencyTypes(['ALL']);
      return;
    }
    setVerAgencyTypes((prev) => {
      const withoutAll = prev.filter((c) => c !== 'ALL');
      if (withoutAll.includes(code)) {
        const next = withoutAll.filter((c) => c !== code);
        return next.length === 0 ? ['ALL'] : next;
      }
      return [...withoutAll, code];
    });
  };

  const handleEditVerConfigItem = (cfg: AgreementVerificationCheckConfig) => {
    setEditingVerConfigId(cfg.id);
    setVerCode(cfg.checkCode);
    setVerName(cfg.checkName);
    setVerCategory(cfg.category);
    setVerMode(cfg.executionMode);
    setVerProvider(cfg.providerName);
    setVerEndpoint(cfg.apiEndpoint);
    setVerMethod(cfg.httpMethod);
    setVerAuthType(cfg.authType);
    setVerTimeoutMs(String(cfg.timeoutMs || 10000));
    setVerSourceField(cfg.payloadSourceField || 'entityPan');
    setVerActionLabel(cfg.actionLabel || '');
    setVerAgencyTypes(
      cfg.applicableAgencyTypes && cfg.applicableAgencyTypes.length > 0
        ? cfg.applicableAgencyTypes
        : ['ALL']
    );
    setVerMandatory(cfg.mandatory);
    setVerDescription(cfg.description || '');
  };

  const handleAddOrUpdateVerConfigItem = () => {
    if (!verCode.trim() || !verName.trim()) {
      setAlertModal({
        title: 'Check Code & Name Required',
        message: 'Please provide both a Check Code (e.g., PAN, GST, UDYAM, ITR, RCU) and Check Name.',
      });
      return;
    }
    if (verMode !== 'MANUAL' && !verEndpoint.trim()) {
      setAlertModal({
        title: 'API Endpoint Required',
        message: 'Please configure an API Endpoint URL for API / Workflow API verification checks.',
      });
      return;
    }
    const normalizedCode = verCode.trim().toUpperCase().replace(/\s+/g, '_');
    const parsedTimeout = Math.max(1000, parseInt(verTimeoutMs, 10) || 10000);
    const defaultAction =
      verActionLabel.trim() ||
      (verMode === 'WORKFLOW_API' ? `Initiate ${normalizedCode}` : `Validate ${normalizedCode}`);

    if (editingVerConfigId) {
      setWorkingVerConfigs((prev) =>
        prev.map((item) =>
          item.id === editingVerConfigId
            ? {
                ...item,
                checkCode: normalizedCode,
                checkName: verName.trim(),
                category: verCategory,
                executionMode: verMode,
                providerName: verProvider.trim() || 'Configured Verification API',
                apiEndpoint: verEndpoint.trim() || 'manual://verification',
                httpMethod: verMethod,
                authType: verAuthType,
                timeoutMs: parsedTimeout,
                payloadSourceField: verSourceField,
                actionLabel: defaultAction,
                applicableAgencyTypes: verAgencyTypes.length > 0 ? verAgencyTypes : ['ALL'],
                mandatory: verMandatory,
                description: verDescription.trim() || undefined,
              }
            : item
        )
      );
    } else {
      const newCfg: AgreementVerificationCheckConfig = {
        id: `VER-${normalizedCode}-${String(Date.now()).slice(-4)}`,
        checkCode: normalizedCode,
        checkName: verName.trim(),
        category: verCategory,
        executionMode: verMode,
        providerName: verProvider.trim() || 'Configured Verification API',
        apiEndpoint: verEndpoint.trim() || 'manual://verification',
        httpMethod: verMethod,
        authType: verAuthType,
        timeoutMs: parsedTimeout,
        payloadSourceField: verSourceField,
        actionLabel: defaultAction,
        applicableAgencyTypes: verAgencyTypes.length > 0 ? verAgencyTypes : ['ALL'],
        mandatory: verMandatory,
        isActive: true,
        description: verDescription.trim() || undefined,
      };
      setWorkingVerConfigs((prev) => [...prev, newCfg]);
    }
    resetVerConfigForm();
  };

  const handleSaveVerificationConfig = () => {
    if (onSaveVerificationCheckConfigs) {
      onSaveVerificationCheckConfigs(workingVerConfigs);
    }
    if (draftReq) {
      setDraftReq({
        ...draftReq,
        verificationDetails: {
          ...(draftReq.verificationDetails || {}),
          checks: buildVerificationItemsFromConfig(workingVerConfigs, draftReq),
        },
      });
    }
    setIsVerificationConfigOpen(false);
  };

  const handleToggleServiceBranch = (branchCode: string) => {
    if (!draftReq) return;
    const exists = draftReq.serviceBranchCodes.includes(branchCode);
    const nextCodes = exists
      ? draftReq.serviceBranchCodes.filter((c) => c !== branchCode)
      : [...draftReq.serviceBranchCodes, branchCode];
    const nextNames = branches
      .filter((b) => nextCodes.includes(b.branchCode))
      .map((b) => b.branchName);
    setDraftReq({
      ...draftReq,
      serviceBranchCodes: nextCodes,
      serviceBranchNames: nextNames,
    });
  };

  const handleUpdateIdentificationRow = (
    rowId: string,
    patch: Partial<AgencyIdentificationItem>
  ) => {
    if (!draftReq) return;
    const currentRows = buildIdentificationRowsFromKyc(draftReq.kycDetails);
    const nextRows = currentRows.map((row) => (row.id === rowId ? { ...row, ...patch } : row));
    setDraftReq({
      ...draftReq,
      kycDetails: syncKycFieldsFromIdentifications(draftReq.kycDetails, nextRows),
    });
  };

  const handleDeleteIdentificationRow = (rowId: string) => {
    if (!draftReq) return;
    const currentRows = buildIdentificationRowsFromKyc(draftReq.kycDetails);
    const nextRows = currentRows.filter((row) => row.id !== rowId);
    setDraftReq({
      ...draftReq,
      kycDetails: syncKycFieldsFromIdentifications(draftReq.kycDetails, nextRows),
    });
  };

  const handleAddIdentificationRow = () => {
    if (!draftReq) return;
    const trimmedDoc =
      newIdDocType === '__OTHER__' ? newIdCustomType.trim() : newIdDocType.trim();
    const trimmedNo = newIdNumber.trim().toUpperCase();
    if (!trimmedDoc) {
      setAlertModal({
        title: 'Document Type Required',
        message: 'Please select or enter an Identification Document Type before adding.',
      });
      return;
    }
    if (!trimmedNo) {
      setAlertModal({
        title: 'Identification Number Required',
        message: 'Please enter the Identification / Document Number before adding.',
      });
      return;
    }
    const currentRows = buildIdentificationRowsFromKyc(draftReq.kycDetails);
    const nextRow: AgencyIdentificationItem = {
      id: `ID-${Date.now()}`,
      purpose: newIdPurpose,
      docType: trimmedDoc,
      idNumber: trimmedNo,
      fileName: newIdFileName.trim(),
    };
    const nextRows = [...currentRows, nextRow];
    setDraftReq({
      ...draftReq,
      kycDetails: syncKycFieldsFromIdentifications(draftReq.kycDetails, nextRows),
    });
    setNewIdCustomType('');
    setNewIdNumber('');
    setNewIdFileName('');
  };

  const validateStage1 = (req: AgencyAgreementWorkflowRequest): string | null => {
    if (!req.agencyType) return 'Please select an Agency Type.';
    if (!req.agencyName.trim()) return 'Please enter the Agency Legal Name.';
    if (!req.agencyPrincipalName.trim())
      return 'Please enter the Principal / Authorized Signatory Name.';
    if (!req.mobileNo.trim()) return 'Please enter the Agency Mobile Number.';
    if (!req.emailId.trim()) return 'Please enter the Agency Corporate Email ID.';
    const rows = buildIdentificationRowsFromKyc(req.kycDetails);
    const synced = syncKycFieldsFromIdentifications(req.kycDetails, rows);
    if (!synced.entityPan?.trim())
      return 'Please capture the Agency Entity PAN (POI identification row) before proceeding.';
    return null;
  };

  const validateCibilCheck = (req: AgencyAgreementWorkflowRequest): string | null => {
    const cibil = req.cibilDetails;
    if (!cibil?.cibilRefNumber?.trim()) {
      return 'Please trigger a CIBIL Pull or enter the CIBIL Control / Reference Number before submitting for NCM Recommendation.';
    }
    if (!cibil.commercialCmrRank || !cibil.principalCibilScore?.trim()) {
      return 'Please capture both Commercial CMR Rank and Principal CIBIL Score before submitting for NCM Recommendation.';
    }
    if (!cibil.bureauOutcome || cibil.bureauOutcome === 'PENDING') {
      return 'Please select a CIBIL Bureau Outcome (Favorable, Conditional, or Adverse) before submitting for NCM Recommendation.';
    }
    return null;
  };

  const buildSyncedBasicKyc = (req: AgencyAgreementWorkflowRequest) => {
    const now = formatNow();
    const actor = currentUser?.name || 'Empanelment Desk';
    const rows = buildIdentificationRowsFromKyc(req.kycDetails);
    const kyc = syncKycFieldsFromIdentifications(req.kycDetails, rows);
    return {
      ...kyc,
      beneficiaryName: kyc.beneficiaryName || req.agencyName,
      kycCompletedBy: actor,
      kycCompletedAt: now,
      checklist: rows.map((row) => ({
        id: row.id,
        docType: `${row.purpose} — ${row.docType}`,
        documentNumber: row.idNumber,
        fileName: row.fileName || '',
        status: (row.fileName || row.idNumber ? 'COLLECTED' : 'PENDING') as
          | 'COLLECTED'
          | 'PENDING',
        mandatory: Boolean(row.mandatory),
      })),
    };
  };

  const handleCreateSubmit = (submitForRecommendation: boolean) => {
    if (!draftReq) return;
    if (submitForRecommendation) {
      const err = validateStage1(draftReq);
      if (err) {
        setAlertModal({ title: 'Incomplete Request & Identification Details', message: err });
        return;
      }
      const cibilErr = validateCibilCheck(draftReq);
      if (cibilErr) {
        setAlertModal({ title: 'CIBIL Check Required', message: cibilErr });
        return;
      }
    } else if (!draftReq.agencyName.trim()) {
      setAlertModal({
        title: 'Agency Name Required',
        message: 'Please enter at least the Agency Legal Name before saving a draft.',
      });
      return;
    }

    const actor = currentUser?.name || 'Bank Officer';
    const actorRole = currentUser?.role || 'BANK_ADMIN';
    const now = formatNow();
    const syncedKyc = buildSyncedBasicKyc(draftReq);
    const reco = draftReq.ncmRecommendation || {
      recommendedBy: '',
      recommendationStatus: 'PENDING' as const,
      suggestedMaxFeeCap: 15000,
      remarks: '',
    };

    const finalized: AgencyAgreementWorkflowRequest = {
      ...draftReq,
      currentStage: 'REQUEST_GENERATION',
      workflowStatus: 'IN_PROGRESS',
      requestedBy: actor,
      requestedAt: now,
      kycDetails: syncedKyc,
      cibilDetails: {
        ...draftReq.cibilDetails,
        initiatedAt:
          draftReq.cibilDetails.initiatedAt ||
          (draftReq.cibilDetails.cibilRefNumber ? now : undefined),
        initiatedBy:
          draftReq.cibilDetails.initiatedBy ||
          (draftReq.cibilDetails.cibilRefNumber ? actor : undefined),
      },
      ncmRecommendation: {
        ...reco,
        submittedForRecommendation: submitForRecommendation,
        submittedForRecommendationAt: submitForRecommendation ? now : undefined,
        submittedForRecommendationBy: submitForRecommendation ? actor : undefined,
        recommendedBy: '',
        recommendationStatus: 'PENDING',
        recommendedAt: undefined,
      },
      ncmApproval: {
        ...draftReq.ncmApproval,
        approvedMaxFeeCap: reco.suggestedMaxFeeCap ?? draftReq.ncmApproval.approvedMaxFeeCap,
      },
      verificationDetails: {
        checks: buildVerificationItemsFromConfig(effectiveVerificationConfigs, {
          ...draftReq,
          kycDetails: syncedKyc,
        }),
        remarks: draftReq.verificationDetails?.remarks || '',
      },
      committeeApproval: {
        ...(draftReq.committeeApproval || {
          committeeRefNo: '',
          committeeName: 'Empanelment & Vendor Approval Committee',
          meetingDate: todayIso(),
          chairpersonName: '',
          committeeMembers: 'NCM, Head - Collateral Ops, Credit Risk Representative',
          decision: 'PENDING' as const,
        }),
        approvedMaxFeeCap:
          reco.suggestedMaxFeeCap ?? draftReq.committeeApproval?.approvedMaxFeeCap ?? 15000,
      },
      legalConcurrence: {
        ...draftReq.legalConcurrence,
        submittedForLegalAuth: false,
        draftTemplateName:
          draftReq.legalConcurrence.draftTemplateName ||
          (draftReq.agencyType === 'FI' ? LEGAL_DRAFT_TEMPLATES[1] : LEGAL_DRAFT_TEMPLATES[0]),
        governingJurisdiction:
          draftReq.legalConcurrence.governingJurisdiction ||
          [draftReq.city, draftReq.state].filter(Boolean).join(', ') ||
          'Mumbai, Maharashtra',
      },
      draftFinal: {
        ...draftReq.draftFinal,
        finalServiceGeoLimit: draftReq.serviceGeoLimit,
        draftDocuments: buildDraftDocumentsFromMaster(
          effectiveChecklistMaster,
          draftReq.agencyType,
          draftReq.draftFinal.draftDocuments || []
        ),
      },
      executionDetails: {
        ...draftReq.executionDetails,
        agencySignatoryName: draftReq.agencyPrincipalName,
      },
      legalReview: createEmptyLegalReview(),
      stageHistory: [
        {
          id: `STG-${Date.now()}`,
          stage: 'REQUEST_GENERATION',
          action: submitForRecommendation
            ? `Initiation & CIBIL Completed (${draftReq.cibilDetails.commercialCmrRank} / Score ${draftReq.cibilDetails.principalCibilScore}) — Submitted for NCM Authority Approval`
            : 'Agreement Request Saved as Draft (Pending Submission)',
          actor,
          actorRole,
          timestamp: now,
          decision: submitForRecommendation ? 'ADVANCED' : 'CREATED',
          remarks:
            draftReq.cibilDetails.remarks ||
            draftReq.businessJustification ||
            `Draft created for ${draftReq.agencyName}.`,
        },
      ],
    };

    onSaveWorkflowRequest(
      finalized,
      submitForRecommendation
        ? `Request ${finalized.requestId} submitted for NCM Authority approval.`
        : `Request ${finalized.requestId} saved as Draft in your Pending Tasks.`
    );
    setSelectedRequestId(finalized.requestId);
    setDraftReq(finalized);
    setActiveInspectStage(mapStageToStepperKey(finalized.currentStage));
    setViewMode('DETAIL');
  };

  const commitUpdate = (
    updated: AgencyAgreementWorkflowRequest,
    logStage: AgencyAgreementWorkflowStage,
    action: string,
    decision: 'ADVANCED' | 'APPROVED' | 'SENT_BACK' | 'REJECTED' | 'SAVED' | 'CREATED',
    remarks: string,
    toastMsg: string
  ) => {
    const supersededCheck = getSupersededInfo(updated);
    if (supersededCheck) {
      setAlertModal({
        title: 'Previous Request Locked',
        message: `A newer agreement version (v${supersededCheck.activeVersionNumber}.0${
          supersededCheck.supersedingRequest
            ? ` via ${supersededCheck.supersedingRequest.requestId}`
            : ''
        }) has already been completed. No actions are allowed on this previous request.`,
      });
      return;
    }
    const actor = currentUser?.name || 'Bank Officer';
    const actorRole = currentUser?.role || 'BANK_ADMIN';
    const nextReq: AgencyAgreementWorkflowRequest = {
      ...updated,
      stageHistory: [
        ...(updated.stageHistory || []),
        {
          id: `STG-${Date.now()}`,
          stage: logStage,
          action,
          actor,
          actorRole,
          timestamp: formatNow(),
          decision,
          remarks,
        },
      ],
    };
    onSaveWorkflowRequest(nextReq, toastMsg);
    setDraftReq(nextReq);
    setActiveInspectStage(mapStageToStepperKey(nextReq.currentStage));
  };

  // Stage 1A (Initiator): Complete Initiation & CIBIL -> Submit for Authorized NCM Recommendation (remains inside Stage 1)
  const handleSubmitStage1ForRecommendation = () => {
    if (!draftReq) return;
    const err = validateStage1(draftReq);
    if (err) {
      setAlertModal({ title: 'Incomplete Request & Identification Details', message: err });
      return;
    }
    const cibilErr = validateCibilCheck(draftReq);
    if (cibilErr) {
      setAlertModal({ title: 'CIBIL Check Required', message: cibilErr });
      return;
    }

    const syncedKyc = buildSyncedBasicKyc(draftReq);
    const cibil = draftReq.cibilDetails;
    const now = formatNow();
    const actor = currentUser?.name || 'Initiator';
    const reco = draftReq.ncmRecommendation || {
      recommendedBy: '',
      recommendationStatus: 'PENDING' as const,
      suggestedMaxFeeCap: draftReq.ncmApproval?.approvedMaxFeeCap || 15000,
      remarks: '',
    };

    const updated: AgencyAgreementWorkflowRequest = {
      ...draftReq,
      currentStage: 'REQUEST_GENERATION',
      workflowStatus: 'IN_PROGRESS',
      kycDetails: syncedKyc,
      cibilDetails: {
        ...cibil,
        initiatedAt: cibil.initiatedAt || now,
        initiatedBy: cibil.initiatedBy || actor,
      },
      ncmRecommendation: {
        ...reco,
        submittedForRecommendation: true,
        submittedForRecommendationAt: now,
        submittedForRecommendationBy: actor,
        recommendationStatus: 'PENDING',
      },
    };
    commitUpdate(
      updated,
      'REQUEST_GENERATION',
      `Initiation & CIBIL Completed (${cibil.commercialCmrRank} / Score ${cibil.principalCibilScore}) — Submitted for NCM Recommendation`,
      'ADVANCED',
      cibil.remarks ||
        updated.businessJustification ||
        `PAN ${syncedKyc.entityPan}, CIBIL Ref ${cibil.cibilRefNumber}, Outcome: ${cibil.bureauOutcome}.`,
      `${updated.requestId} submitted for NCM Recommendation and routed to the Authorized NCM role's queue.`
    );
  };

  // Stage 1B (Authorized NCM Role Only): Record NCM Recommendation -> Advance to Stage 2 (Verification) or Send Back / Reject
  const handleNcmRecommendationDecision = (action: 'RECOMMEND' | 'SEND_BACK' | 'REJECT') => {
    if (!draftReq) return;
    if (!canActionNcm) {
      setAlertModal({
        title: 'Role-Based Access Restricted',
        message:
          'Only the authorized NCM / Credit Risk Approver role can record NCM Recommendation on Request & CIBIL Review.',
      });
      return;
    }

    const actor = currentUser?.name || 'NCM Reviewer';
    const now = formatNow();
    const reco = draftReq.ncmRecommendation || {
      submittedForRecommendation: true,
      recommendedBy: actor,
      recommendationStatus: 'PENDING' as const,
      suggestedMaxFeeCap: draftReq.ncmApproval?.approvedMaxFeeCap || 15000,
      remarks: '',
    };

    if (action === 'SEND_BACK') {
      if (!(reco.remarks || '').trim()) {
        setAlertModal({
          title: 'Remarks Mandatory',
          message:
            'Please enter NCM review remarks explaining what the Initiator needs to update before sending back.',
        });
        return;
      }
      const updated: AgencyAgreementWorkflowRequest = {
        ...draftReq,
        currentStage: 'REQUEST_GENERATION',
        workflowStatus: 'IN_PROGRESS',
        ncmRecommendation: {
          ...reco,
          submittedForRecommendation: false,
          recommendationStatus: 'PENDING',
          recommendedBy: (reco.recommendedBy || actor).trim(),
          recommendedAt: now,
        },
      };
      commitUpdate(
        updated,
        'REQUEST_GENERATION',
        'NCM Returned Request to Initiator for Profile / CIBIL Clarification',
        'SENT_BACK',
        reco.remarks || 'Returned to Initiator for clarification.',
        `${updated.requestId} returned to Initiator for Profile / CIBIL updates.`
      );
      return;
    }

    if (action === 'REJECT') {
      if (!(reco.remarks || '').trim()) {
        setAlertModal({
          title: 'Rejection Remarks Mandatory',
          message:
            'Please enter NCM remarks explaining why this request is Not Recommended / Rejected.',
        });
        return;
      }
      const updated: AgencyAgreementWorkflowRequest = {
        ...draftReq,
        currentStage: 'REQUEST_GENERATION',
        workflowStatus: 'REJECTED',
        ncmRecommendation: {
          ...reco,
          submittedForRecommendation: true,
          recommendationStatus: 'NOT_RECOMMENDED',
          recommendedBy: (reco.recommendedBy || actor).trim(),
          recommendedAt: now,
        },
      };
      commitUpdate(
        updated,
        'REQUEST_GENERATION',
        'Not Recommended by NCM — Request Closed',
        'REJECTED',
        reco.remarks || 'Not recommended after CIBIL & profile review.',
        `${updated.requestId} marked as Not Recommended / Rejected by NCM.`
      );
      return;
    }

    // action === 'RECOMMEND' -> Validate Initiation & CIBIL, then advance to Stage 2: VERIFICATION
    const err = validateStage1(draftReq);
    if (err) {
      setAlertModal({ title: 'Incomplete Request & Identification Details', message: err });
      return;
    }
    const cibilErr = validateCibilCheck(draftReq);
    if (cibilErr) {
      setAlertModal({ title: 'CIBIL Check Incomplete', message: cibilErr });
      return;
    }
    if (reco.recommendationStatus === 'NOT_RECOMMENDED') {
      setAlertModal({
        title: 'Cannot Advance as Not Recommended',
        message:
          'Select "Recommended" or "Conditional" to proceed to Verification, or click "Reject" to close this request.',
      });
      return;
    }

    const finalRecoStatus: 'RECOMMENDED' | 'CONDITIONAL' =
      reco.recommendationStatus === 'CONDITIONAL' ? 'CONDITIONAL' : 'RECOMMENDED';
    const effectiveRecommender = (reco.recommendedBy || actor).trim();
    const syncedKyc = buildSyncedBasicKyc(draftReq);
    const cibil = draftReq.cibilDetails;

    const updated: AgencyAgreementWorkflowRequest = {
      ...draftReq,
      currentStage: 'VERIFICATION',
      workflowStatus: 'IN_PROGRESS',
      kycDetails: syncedKyc,
      cibilDetails: {
        ...cibil,
        initiatedAt: cibil.initiatedAt || now,
        initiatedBy: cibil.initiatedBy || draftReq.requestedBy || 'Initiator',
      },
      ncmRecommendation: {
        ...reco,
        submittedForRecommendation: true,
        recommendedBy: effectiveRecommender,
        recommendationStatus: finalRecoStatus,
        recommendedAt: now,
      },
      ncmApproval: {
        ...draftReq.ncmApproval,
        approvedMaxFeeCap: reco.suggestedMaxFeeCap ?? draftReq.ncmApproval.approvedMaxFeeCap,
      },
      committeeApproval: {
        ...(draftReq.committeeApproval || {
          committeeRefNo: '',
          committeeName: 'Empanelment & Vendor Approval Committee',
          meetingDate: todayIso(),
          chairpersonName: '',
          committeeMembers: 'NCM, Head - Collateral Ops, Credit Risk Representative',
          decision: 'PENDING' as const,
        }),
        approvedMaxFeeCap:
          reco.suggestedMaxFeeCap ?? draftReq.committeeApproval?.approvedMaxFeeCap ?? 15000,
      },
      verificationDetails: {
        ...(draftReq.verificationDetails || {}),
        checks: buildVerificationItemsFromConfig(effectiveVerificationConfigs, {
          ...draftReq,
          kycDetails: syncedKyc,
        }),
      },
      draftFinal: {
        ...draftReq.draftFinal,
        finalServiceGeoLimit: draftReq.draftFinal.finalServiceGeoLimit || draftReq.serviceGeoLimit,
        draftDocuments: buildDraftDocumentsFromMaster(
          effectiveChecklistMaster,
          draftReq.agencyType,
          draftReq.draftFinal.draftDocuments || []
        ),
      },
    };
    commitUpdate(
      updated,
      'REQUEST_GENERATION',
      `NCM Recommendation Recorded (${finalRecoStatus === 'CONDITIONAL' ? 'Conditional' : 'Recommended'} by ${effectiveRecommender}) — Advanced to Verification`,
      'APPROVED',
      reco.remarks ||
        `CIBIL ${cibil.commercialCmrRank} / Score ${cibil.principalCibilScore} (${cibil.bureauOutcome}) reviewed and recommended for KYC/RCU verification.`,
      `${updated.requestId} recommended by NCM and moved to Stage 2: Verification & Commercials.`
    );
  };

  const handleSimulateCibilPull = () => {
    if (!draftReq) return;
    const suffix = String(Math.floor(10000 + Math.random() * 89999));
    setDraftReq({
      ...draftReq,
      ncmRecommendation: {
        ...(draftReq.ncmRecommendation || {
          recommendedBy: '',
          recommendationStatus: 'PENDING' as const,
          suggestedMaxFeeCap: draftReq.ncmApproval?.approvedMaxFeeCap || 15000,
          remarks: '',
        }),
        submittedForRecommendation: draftReq.ncmRecommendation?.submittedForRecommendation === true,
      },
      cibilDetails: {
        ...draftReq.cibilDetails,
        cibilRefNumber: `CIBIL-COM-${new Date().getFullYear()}-${suffix}`,
        initiatedAt: formatNow(),
        initiatedBy: currentUser?.name || 'Credit Risk Officer',
        commercialCmrRank: 'CMR-2',
        principalCibilScore: '788',
        rbiCautionListStatus: 'CLEAR',
        ibaCautionListStatus: 'CLEAR',
        bureauOutcome: 'FAVORABLE',
        reportFileName: `CIBIL_Report_${draftReq.requestId}.pdf`,
        remarks:
          draftReq.cibilDetails.remarks ||
          'Commercial CMR-2 rank verified; principal bureau score strong; RBI & IBA caution lists clear.',
      },
    });
  };

  // Stage 3: Committee Approval (Post-Verification) -> Approved proceeds to Stage 4: Legal Drafting & Concurrence
  const handleCommitteeDecision = (decision: 'APPROVED' | 'SENT_BACK' | 'REJECTED') => {
    if (!draftReq) return;
    if (!canActionNcm) {
      setAlertModal({
        title: 'Role-Based Access Restricted',
        message:
          'Only authorized Empanelment Committee / Credit Approver (CREDIT_RISK_MANAGER) users can action Committee Approval.',
      });
      return;
    }
    const committee = draftReq.committeeApproval || {
      committeeRefNo: draftReq.ncmApproval?.approvalRefNo || '',
      committeeName: 'Empanelment & Vendor Approval Committee',
      meetingDate: todayIso(),
      chairpersonName: draftReq.ncmApproval?.approverName || '',
      committeeMembers: 'NCM, Head - Collateral Ops, Credit Risk Representative',
      decision: 'PENDING' as const,
      approvedMaxFeeCap: draftReq.ncmApproval?.approvedMaxFeeCap,
      conditions: draftReq.ncmApproval?.conditions || '',
      remarks: draftReq.ncmApproval?.remarks || '',
    };
    const effectiveChair = (committee.chairpersonName || currentUser?.name || '').trim();
    if (!effectiveChair) {
      setAlertModal({
        title: 'Committee Approver Required',
        message: 'Please enter the Committee Chairperson / Approving Authority name.',
      });
      return;
    }
    if (decision === 'APPROVED' && !committee.committeeRefNo.trim()) {
      setAlertModal({
        title: 'Committee Resolution Ref Required',
        message: 'Please provide a Committee Approval / Resolution Reference Number.',
      });
      return;
    }
    if ((decision === 'SENT_BACK' || decision === 'REJECTED') && !(committee.remarks || '').trim()) {
      setAlertModal({
        title: 'Committee Remarks Mandatory',
        message: `Please enter Committee remarks explaining why this request is being ${
          decision === 'REJECTED' ? 'rejected' : 'returned to Verification'
        }.`,
      });
      return;
    }

    const nextStage: AgencyAgreementWorkflowStage =
      decision === 'APPROVED'
        ? 'LEGAL_CONCURRENCE'
        : decision === 'SENT_BACK'
        ? 'VERIFICATION'
        : 'COMMITTEE_APPROVAL';

    const now = formatNow();
    const defaultTpl = findDefaultTemplateForRequest(effectiveTemplates, draftReq);
    const updated: AgencyAgreementWorkflowRequest = {
      ...draftReq,
      currentStage: nextStage,
      workflowStatus: decision === 'REJECTED' ? 'REJECTED' : 'IN_PROGRESS',
      committeeApproval: {
        ...committee,
        chairpersonName: effectiveChair,
        decision,
        decidedAt: now,
      },
      ncmApproval: {
        ...draftReq.ncmApproval,
        approvalRefNo: committee.committeeRefNo || draftReq.ncmApproval.approvalRefNo,
        approverName: effectiveChair,
        approverDesignation: committee.committeeName || 'Empanelment Committee',
        decision,
        approvedMaxFeeCap: committee.approvedMaxFeeCap ?? draftReq.ncmApproval.approvedMaxFeeCap,
        conditions: committee.conditions || draftReq.ncmApproval.conditions,
        remarks: committee.remarks || draftReq.ncmApproval.remarks,
        decidedAt: now,
      },
      legalConcurrence: {
        ...draftReq.legalConcurrence,
        submittedForLegalAuth: false,
        legalRefNo:
          draftReq.legalConcurrence.legalRefNo ||
          `LGL-CON-${new Date().getFullYear()}-${String(Math.floor(100 + Math.random() * 899))}`,
        draftTemplateId: draftReq.legalConcurrence.draftTemplateId || defaultTpl?.id,
        draftTemplateName:
          draftReq.legalConcurrence.draftTemplateName ||
          defaultTpl?.templateName ||
          (draftReq.agencyType === 'FI' ? LEGAL_DRAFT_TEMPLATES[1] : LEGAL_DRAFT_TEMPLATES[0]),
        governingJurisdiction:
          draftReq.legalConcurrence.governingJurisdiction ||
          [draftReq.city, draftReq.state].filter(Boolean).join(', ') ||
          'Mumbai, Maharashtra',
      },
    };

    commitUpdate(
      updated,
      'COMMITTEE_APPROVAL',
      decision === 'APPROVED'
        ? `Committee Approval Granted (${committee.committeeRefNo}) — Proceed to Legal Drafting & Vetting`
        : decision === 'SENT_BACK'
        ? 'Committee Authority Sent Back Request to Due Diligence (Recommender)'
        : 'Request Rejected by Empanelment Committee',
      decision,
      committee.remarks || committee.conditions || 'Committee decision recorded.',
      decision === 'APPROVED'
        ? `${updated.requestId} approved by Committee Authority and routed to Legal Drafting & Vetting.`
        : decision === 'SENT_BACK'
        ? `${updated.requestId} sent back to Due Diligence & Approval (Recommender).`
        : `${updated.requestId} marked as Rejected by Committee Authority.`
    );
  };

  // Stage 4: Post-NCM Verification (API Configurable Checks: PAN, GST, UDYAM, ITR, RCU, etc.)
  const handleUpdateVerificationItem = (
    itemId: string,
    patch: Partial<AgreementWorkflowVerificationItem>
  ) => {
    if (!draftReq) return;
    const currentChecks = buildVerificationItemsFromConfig(effectiveVerificationConfigs, draftReq);
    const nextChecks = currentChecks.map((chk) =>
      chk.id === itemId
        ? {
            ...chk,
            ...patch,
            verifiedBy:
              patch.status && patch.status !== 'PENDING'
                ? currentUser?.name || chk.verifiedBy || 'Verification Officer'
                : chk.verifiedBy,
            verifiedAt:
              patch.status && patch.status !== 'PENDING' ? formatNow() : chk.verifiedAt,
          }
        : chk
    );
    setDraftReq({
      ...draftReq,
      verificationDetails: {
        ...(draftReq.verificationDetails || {}),
        checks: nextChecks,
      },
    });
  };

  const buildSimulatedApiResult = (
    item: AgreementWorkflowVerificationItem,
    agencyName: string
  ): Partial<AgreementWorkflowVerificationItem> => {
    const code = (item.checkCode || '').toUpperCase();
    const rand = String(Math.floor(100000 + Math.random() * 899999));
    const now = formatNow();
    const actor = currentUser?.name || 'Verification Officer';
    const val = item.inputValue || 'N/A';

    if (code === 'RCU' || item.executionMode === 'WORKFLOW_API') {
      return {
        status: 'INITIATED',
        apiRefId: `RCU-${new Date().getFullYear()}-${rand}`,
        httpStatusCode: 200,
        responseSummary: `RCU Case Triggered for ${agencyName} (${val}) — Screening ticket active in MyBank RCU Hub`,
        verifiedBy: actor,
        verifiedAt: now,
      };
    }
    if (code === 'PAN') {
      return {
        status: 'VERIFIED',
        apiRefId: `NSDL-PAN-${rand}`,
        httpStatusCode: 200,
        responseSummary: `VALID • Active PAN (${val}) matched with legal entity ${agencyName}`,
        verifiedBy: actor,
        verifiedAt: now,
      };
    }
    if (code === 'GST') {
      return {
        status: 'VERIFIED',
        apiRefId: `GSTN-${rand}`,
        httpStatusCode: 200,
        responseSummary: `ACTIVE • Regular GSTIN (${val}) verified; recent GSTR-3B return status compliant`,
        verifiedBy: actor,
        verifiedAt: now,
      };
    }
    if (code === 'UDYAM') {
      return {
        status: 'VERIFIED',
        apiRefId: `UDYAM-${rand}`,
        httpStatusCode: 200,
        responseSummary: `VERIFIED • Active MSME Udyam registration (${val}) confirmed on NIC registry`,
        verifiedBy: actor,
        verifiedAt: now,
      };
    }
    if (code === 'ITR') {
      return {
        status: 'VERIFIED',
        apiRefId: `ITD-ITR-${rand}`,
        httpStatusCode: 200,
        responseSummary: `COMPLIANT • Last 2 AY ITR filings confirmed for ${val}; Section 206AB non-specified`,
        verifiedBy: actor,
        verifiedAt: now,
      };
    }
    return {
      status: 'VERIFIED',
      apiRefId: `API-${code.slice(0, 6)}-${rand}`,
      httpStatusCode: 200,
      responseSummary: `200 OK • Verified via ${item.providerName} (${val})`,
      verifiedBy: actor,
      verifiedAt: now,
    };
  };

  const handleRunSingleVerificationApi = (item: AgreementWorkflowVerificationItem) => {
    if (!draftReq) return;
    if (!item.inputValue.trim() && item.executionMode !== 'MANUAL') {
      setAlertModal({
        title: 'Identifier Value Required',
        message: `Please enter the ${item.checkCode} identifier value before calling ${item.providerName}.`,
      });
      return;
    }
    setRunningCheckIds((prev) => ({ ...prev, [item.id]: true }));
    window.setTimeout(() => {
      setDraftReq((prev) => {
        if (!prev) return prev;
        const currentChecks = buildVerificationItemsFromConfig(effectiveVerificationConfigs, prev);
        const result = buildSimulatedApiResult(item, prev.agencyName);
        return {
          ...prev,
          verificationDetails: {
            ...(prev.verificationDetails || {}),
            checks: currentChecks.map((c) => (c.id === item.id ? { ...c, ...result } : c)),
          },
        };
      });
      setRunningCheckIds((prev) => {
        const next = { ...prev };
        delete next[item.id];
        return next;
      });
    }, 350);
  };

  const handleAddAdditionalVerificationId = () => {
    if (!draftReq) return;
    const resolvedName =
      addVerIdType === '__OTHER__' ? addVerCustomIdType.trim() : addVerIdType.trim();
    const trimmedNo = addVerIdNumber.trim().toUpperCase();
    if (!resolvedName) {
      setAlertModal({
        title: 'Identification Type Required',
        message: 'Please select or specify an additional identification type before adding.',
      });
      return;
    }
    if (!trimmedNo) {
      setAlertModal({
        title: 'Identifier Value Required',
        message: `Please enter the identification / registration number for ${resolvedName}.`,
      });
      return;
    }
    const code =
      resolvedName
        .replace(/[^A-Za-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '')
        .toUpperCase()
        .slice(0, 12) || 'OTHER_ID';
    const currentChecks = buildVerificationItemsFromConfig(effectiveVerificationConfigs, draftReq);
    const newItem: AgreementWorkflowVerificationItem = {
      id: `CUSTOM-ID-${Date.now()}`,
      configId: `CUSTOM-ID-${Date.now()}`,
      checkCode: code,
      checkName: resolvedName,
      category: 'CUSTOM',
      executionMode: addVerMode,
      providerName: addVerMode === 'API' ? 'Registry / KYC Gateway' : 'Manual Document Check',
      apiEndpoint:
        addVerMode === 'API'
          ? `https://kyc-gateway.mybank.in/v2/id/${code.toLowerCase()}/verify`
          : 'Manual Verification',
      httpMethod: 'POST',
      actionLabel: addVerMode === 'API' ? `Validate ${code}` : 'Verify Manually',
      mandatory: false,
      inputValue: trimmedNo,
      status: 'PENDING',
    };
    setDraftReq({
      ...draftReq,
      verificationDetails: {
        ...(draftReq.verificationDetails || {}),
        checks: [...currentChecks, newItem],
      },
    });
    setAddVerCustomIdType('');
    setAddVerIdNumber('');
  };

  const handleRemoveCustomVerificationCheck = (checkId: string) => {
    if (!draftReq) return;
    const currentChecks = buildVerificationItemsFromConfig(effectiveVerificationConfigs, draftReq);
    setDraftReq({
      ...draftReq,
      verificationDetails: {
        ...(draftReq.verificationDetails || {}),
        checks: currentChecks.filter((c) => c.id !== checkId),
      },
    });
  };

  const handleUpdateRcuDetails = (patch: Partial<AgreementWorkflowRcuDetails>) => {
    if (!draftReq) return;
    const currentRcu = deriveRcuDetailsFromWorkflow(draftReq);
    const currentChecks = buildVerificationItemsFromConfig(effectiveVerificationConfigs, draftReq);
    setDraftReq({
      ...draftReq,
      verificationDetails: {
        ...(draftReq.verificationDetails || {}),
        checks: currentChecks,
        rcuDetails: {
          ...currentRcu,
          ...patch,
        },
      },
    });
  };

  const handleInitiateRcu = () => {
    if (!draftReq) return;
    const currentRcu = deriveRcuDetailsFromWorkflow(draftReq);
    const refNo =
      currentRcu.rcuRefNumber?.trim() ||
      `RCU-${new Date().getFullYear()}-${String(Math.floor(1000 + Math.random() * 8999))}`;
    handleUpdateRcuDetails({
      rcuRefNumber: refNo,
      rcuAgencyName: currentRcu.rcuAgencyName || 'Internal RCU Desk',
      initiatedAt: formatNow(),
      initiatedBy: currentUser?.name || 'Verification Officer',
      reportStatus: currentRcu.reportStatus === 'PENDING' ? 'INITIATED' : currentRcu.reportStatus,
    });
  };

  const handleSaveRcuReport = () => {
    if (!draftReq) return;
    const currentRcu = deriveRcuDetailsFromWorkflow(draftReq);
    if (
      (currentRcu.reportStatus === 'POSITIVE' ||
        currentRcu.reportStatus === 'REFER' ||
        currentRcu.reportStatus === 'NEGATIVE') &&
      !currentRcu.reportFileName?.trim()
    ) {
      setAlertModal({
        title: 'RCU Report File Required',
        message: 'Please upload the RCU report file before saving the RCU report.',
      });
      return;
    }
    const now = formatNow();
    const actor = currentUser?.name || 'Verification Officer';
    const savedRcu: AgreementWorkflowRcuDetails = {
      ...currentRcu,
      rcuRefNumber:
        currentRcu.rcuRefNumber?.trim() ||
        `RCU-${new Date().getFullYear()}-${String(Math.floor(1000 + Math.random() * 8999))}`,
      reportSavedAt: now,
      reportSavedBy: actor,
    };
    const currentChecks = buildVerificationItemsFromConfig(effectiveVerificationConfigs, draftReq);
    const updated: AgencyAgreementWorkflowRequest = {
      ...draftReq,
      verificationDetails: {
        ...(draftReq.verificationDetails || {}),
        checks: currentChecks,
        rcuDetails: savedRcu,
      },
    };
    commitUpdate(
      updated,
      'VERIFICATION',
      `RCU Report Saved (${savedRcu.reportStatus}${savedRcu.reportFileName ? ` • ${savedRcu.reportFileName}` : ''})`,
      'SAVED',
      savedRcu.remarks || `RCU screening report (${savedRcu.rcuRefNumber}) saved with status ${savedRcu.reportStatus}.`,
      `RCU report saved (${savedRcu.reportStatus}) for ${draftReq.requestId}.`
    );
  };

  const handleRunAllVerificationApis = () => {
    if (!draftReq) return;
    const currentChecks = buildVerificationItemsFromConfig(effectiveVerificationConfigs, draftReq).filter(
      (c) => c.category !== 'RISK_RCU' && c.checkCode !== 'RCU'
    );
    const runnable = currentChecks.filter(
      (c) =>
        c.status !== 'VERIFIED' &&
        c.status !== 'WAIVED' &&
        (c.inputValue.trim() || c.executionMode === 'WORKFLOW_API')
    );
    if (runnable.length === 0) {
      setAlertModal({
        title: 'No Pending Checks Ready',
        message:
          'All applicable statutory checks are already verified/waived, or missing input values (e.g., PAN / GSTIN / UDYAM).',
      });
      return;
    }
    const flags: Record<string, boolean> = {};
    runnable.forEach((c) => {
      flags[c.id] = true;
    });
    setRunningCheckIds(flags);

    window.setTimeout(() => {
      setDraftReq((prev) => {
        if (!prev) return prev;
        const latestChecks = buildVerificationItemsFromConfig(effectiveVerificationConfigs, prev);
        const updatedChecks = latestChecks.map((chk) => {
          if (!flags[chk.id]) return chk;
          const result = buildSimulatedApiResult(chk, prev.agencyName);
          return { ...chk, ...result };
        });
        return {
          ...prev,
          verificationDetails: {
            ...(prev.verificationDetails || {}),
            checks: updatedChecks,
          },
        };
      });
      setRunningCheckIds({});
    }, 450);
  };

  const handleAdvanceFromVerification = () => {
    if (!draftReq) return;
    if (!canInitiateAndRunCibil) {
      setAlertModal({
        title: 'Recommender Role Required',
        message:
          'Only the Recommender (Credit Manager) can complete Due Diligence & Commercials and submit for Committee Approval.',
      });
      return;
    }
    const allChecks = buildVerificationItemsFromConfig(effectiveVerificationConfigs, draftReq);
    const statutoryChecks = allChecks.filter(
      (c) => c.category !== 'RISK_RCU' && c.checkCode !== 'RCU'
    );
    const pendingMandatory = statutoryChecks.filter(
      (chk) => chk.mandatory && chk.status !== 'VERIFIED' && chk.status !== 'WAIVED'
    );
    if (pendingMandatory.length > 0) {
      setAlertModal({
        title: 'Mandatory Verifications Incomplete',
        message: `All mandatory KYC / statutory checks must be Verified (or Waived) before proceeding to Committee Approval. Pending: ${pendingMandatory
          .map((c) => `${c.checkName} (${c.status})`)
          .join(', ')}.`,
      });
      return;
    }

    const rcu = deriveRcuDetailsFromWorkflow(draftReq);
    if (
      rcu.reportStatus === 'PENDING' ||
      rcu.reportStatus === 'INITIATED' ||
      rcu.reportStatus === 'NEGATIVE'
    ) {
      setAlertModal({
        title: 'RCU Clearance Required',
        message: `Please complete the separate RCU section (Report Status must be Positive / Clear, Refer / Conditional, or Waived) before proceeding to Committee Approval. Current status: ${rcu.reportStatus}.`,
      });
      return;
    }
    if (
      (rcu.reportStatus === 'POSITIVE' || rcu.reportStatus === 'REFER') &&
      !rcu.reportFileName?.trim()
    ) {
      setAlertModal({
        title: 'RCU Report Not Saved',
        message: 'Please upload and save the RCU screening report in the RCU section before proceeding to Committee Approval.',
      });
      return;
    }

    if (!draftReq.draftFinal.tariffs || draftReq.draftFinal.tariffs.length === 0) {
      setAlertModal({
        title: 'Tariff Schedule Required',
        message: 'Please add at least one agreed service tariff in the Charges Matrix before proceeding to Committee Approval.',
      });
      return;
    }

    const draftDocs = buildDraftDocumentsFromMaster(
      effectiveChecklistMaster,
      draftReq.agencyType,
      draftReq.draftFinal.draftDocuments || []
    );
    const pendingMandatoryDraftDocs = draftDocs.filter(
      (doc) => doc.mandatory && doc.status === 'PENDING'
    );
    if (pendingMandatoryDraftDocs.length > 0) {
      setAlertModal({
        title: 'Mandatory Checklist Documents Pending',
        message: `Please collect or verify all mandatory checklist documents mapped to ${
          draftReq.agencyTypeName || draftReq.agencyType
        } before proceeding (${pendingMandatoryDraftDocs.map((d) => d.docName).join(', ')}).`,
      });
      return;
    }

    const syncedChecks = allChecks.map((chk) =>
      chk.category === 'RISK_RCU' || chk.checkCode === 'RCU'
        ? {
            ...chk,
            apiRefId: rcu.rcuRefNumber || chk.apiRefId,
            status: (rcu.reportStatus === 'WAIVED' ? 'WAIVED' : 'VERIFIED') as AgreementWorkflowVerificationItem['status'],
            responseSummary: `RCU ${rcu.reportStatus}${rcu.reportFileName ? ` • ${rcu.reportFileName}` : ''}`,
          }
        : chk
    );

    const maxProposedTariff =
      draftReq.draftFinal.tariffs && draftReq.draftFinal.tariffs.length > 0
        ? Math.max(...draftReq.draftFinal.tariffs.map((t) => Number(t.charge) || 0))
        : 15000;
    const existingCommittee = draftReq.committeeApproval;

    const updated: AgencyAgreementWorkflowRequest = {
      ...draftReq,
      currentStage: 'COMMITTEE_APPROVAL',
      workflowStatus: 'IN_PROGRESS',
      verificationDetails: {
        ...(draftReq.verificationDetails || {}),
        checks: syncedChecks,
        rcuDetails: {
          ...rcu,
          reportSavedAt: rcu.reportSavedAt || formatNow(),
          reportSavedBy: rcu.reportSavedBy || currentUser?.name || 'Verification Officer',
        },
        completedBy: currentUser?.name || 'Verification Officer',
        completedAt: formatNow(),
      },
      draftFinal: {
        ...draftReq.draftFinal,
        draftDocuments: draftDocs,
      },
      committeeApproval: {
        committeeRefNo:
          existingCommittee?.committeeRefNo ||
          `COM-APR-${new Date().getFullYear()}-${String(Math.floor(100 + Math.random() * 899))}`,
        committeeName:
          existingCommittee?.committeeName || 'Empanelment & Vendor Approval Committee',
        meetingDate: existingCommittee?.meetingDate || todayIso(),
        chairpersonName: existingCommittee?.chairpersonName || '',
        committeeMembers:
          existingCommittee?.committeeMembers ||
          'NCM, Head - Collateral Ops, Credit Risk Representative',
        decision: 'PENDING',
        approvedMaxFeeCap:
          existingCommittee?.approvedMaxFeeCap ??
          draftReq.ncmRecommendation?.suggestedMaxFeeCap ??
          maxProposedTariff,
        conditions: existingCommittee?.conditions || '',
        remarks: existingCommittee?.remarks || '',
      },
    };
    commitUpdate(
      updated,
      'VERIFICATION',
      `Due Diligence, RCU (${rcu.reportStatus}), Charges (${draftReq.draftFinal.tariffs.length} Tariffs) & Checklist (${draftDocs.filter((d) => d.status !== 'PENDING').length}/${draftDocs.length} Docs) Submitted — Pending Committee Approval`,
      'ADVANCED',
      updated.verificationDetails?.remarks ||
        'KYC/RCU verifications, versioned charges matrix, and mandatory document checklist completed by Recommender.',
      `${updated.requestId} submitted for Committee Authority approval.`
    );
  };

  // Step 3A / 3B: Legal Drafting — Merge Predefined Template with Request Variables
  const handleGenerateLegalDraftCopy = (templateIdOverride?: string) => {
    if (!draftReq) return;
    if (!canInitiateAndRunCibil && !canActionLegal) {
      setAlertModal({
        title: 'Role-Based Access Restricted',
        message:
          'Only Initiator (Credit Manager) or Legal Team users can generate and merge the Agreement Draft Copy.',
      });
      return;
    }
    const chosenTemplate =
      (templateIdOverride
        ? effectiveTemplates.find((t) => t.id === templateIdOverride)
        : undefined) ||
      (draftReq.legalConcurrence.draftTemplateId
        ? effectiveTemplates.find((t) => t.id === draftReq.legalConcurrence.draftTemplateId)
        : undefined) ||
      effectiveTemplates.find(
        (t) => t.templateName === draftReq.legalConcurrence.draftTemplateName
      ) ||
      findDefaultTemplateForRequest(effectiveTemplates, draftReq) ||
      effectiveTemplates[0];

    const year = new Date().getFullYear();
    const rand = String(Math.floor(100 + Math.random() * 899));
    const draftRefNo = draftReq.legalConcurrence.generatedDraftRefNo || `DFT-${year}-${rand}`;
    const nextDraftVer = (draftReq.legalConcurrence.draftVersionNumber || 0) + 1;
    const safeAgency = draftReq.agencyName
      .replace(/[^a-zA-Z0-9]+/g, '_')
      .replace(/^_|_$/g, '')
      .slice(0, 26);
    const fileName = `MyBank_${safeAgency || draftReq.requestId}_${
      chosenTemplate?.templateCode || 'MSA'
    }_v${nextDraftVer}_${draftRefNo}.pdf`;
    const templateName =
      chosenTemplate?.templateName ||
      draftReq.legalConcurrence.draftTemplateName ||
      (draftReq.agencyType === 'FI' ? LEGAL_DRAFT_TEMPLATES[1] : LEGAL_DRAFT_TEMPLATES[0]);
    const jurisdiction =
      draftReq.legalConcurrence.governingJurisdiction ||
      [draftReq.city, draftReq.state].filter(Boolean).join(', ') ||
      'Mumbai, Maharashtra';
    const actor =
      (draftReq.legalConcurrence.legalCounselName || currentUser?.name || 'Legal Counsel').trim();
    const now = formatNow();

    const mergeContextReq: AgencyAgreementWorkflowRequest = {
      ...draftReq,
      legalConcurrence: {
        ...draftReq.legalConcurrence,
        draftTemplateId: chosenTemplate?.id,
        draftTemplateName: templateName,
        governingJurisdiction: jurisdiction,
        generatedDraftRefNo: draftRefNo,
        draftVersionNumber: nextDraftVer,
      },
    };

    const mergedBody = chosenTemplate
      ? renderAgreementTemplate(chosenTemplate.bodyTemplate, mergeContextReq)
      : buildDraftAgreementDocumentText(mergeContextReq, effectiveTemplates);

    setDraftReq({
      ...draftReq,
      legalConcurrence: {
        ...draftReq.legalConcurrence,
        draftTemplateId: chosenTemplate?.id,
        draftTemplateName: templateName,
        draftVersionNumber: nextDraftVer,
        standardMergedContent: mergedBody,
        vettedDraftContent: mergedBody,
        hasClauseDeviation: false,
        draftLocked: false,
        governingJurisdiction: jurisdiction,
        generatedDraftRefNo: draftRefNo,
        generatedDraftCopyName: fileName,
        generatedDraftAt: now,
        generatedDraftBy: actor,
        generatedDraftSummary: `${templateName} (v${nextDraftVer}) merged with live request data & charges matrix (${jurisdiction} jurisdiction).`,
      },
      draftFinal: {
        ...draftReq.draftFinal,
        draftDocumentName: fileName,
      },
      executionDetails: {
        ...draftReq.executionDetails,
        sourceDraftRefNo: draftRefNo,
        sourceDraftDocumentName: fileName,
      },
    });
  };

  const handleResetDraftToStandardTemplate = () => {
    if (!draftReq || !draftReq.legalConcurrence.standardMergedContent) return;
    setDraftReq({
      ...draftReq,
      legalConcurrence: {
        ...draftReq.legalConcurrence,
        vettedDraftContent: draftReq.legalConcurrence.standardMergedContent,
        hasClauseDeviation: false,
      },
    });
  };

  // Step 3A: Initiator (Credit Manager) submits merged Agreement Draft for Step 3B Legal Team Authorization
  const handleSubmitLegalDraftForAuth = () => {
    if (!draftReq) return;
    if (!canInitiateAndRunCibil) {
      setAlertModal({
        title: 'Initiator Role Required',
        message:
          'Only the Initiator (Credit Manager) can prepare and submit the Legal Draft for Legal Team authorization.',
      });
      return;
    }
    const legal = draftReq.legalConcurrence;
    if (!legal.generatedDraftCopyName || !legal.generatedDraftRefNo) {
      setAlertModal({
        title: 'Draft Not Generated Yet',
        message:
          'Please click "Generate & Merge Draft" from the predefined Agreement Template before submitting for Legal Team authorization.',
      });
      return;
    }
    const nowStamp = formatNow();
    const actor = currentUser?.name || 'Credit Manager';
    const updated: AgencyAgreementWorkflowRequest = {
      ...draftReq,
      currentStage: 'LEGAL_CONCURRENCE',
      workflowStatus: 'IN_PROGRESS',
      legalConcurrence: {
        ...legal,
        submittedForLegalAuth: true,
        submittedForLegalAuthAt: nowStamp,
        submittedForLegalAuthBy: actor,
        decision: 'PENDING',
      },
    };
    commitUpdate(
      updated,
      'LEGAL_CONCURRENCE',
      `Legal Draft ${legal.generatedDraftRefNo} (${legal.draftTemplateName || 'Standard MSA'}) Prepared by Credit Manager — Submitted for Legal Team Authorization`,
      'ADVANCED',
      legal.remarks || 'Draft merged from template and routed to Legal Team for vetting and concurrence.',
      `${updated.requestId} draft submitted for Legal Team approval.`
    );
  };

  const handleLegalDecision = (decision: 'CONCURRED' | 'CLARIFICATION_REQUIRED' | 'REJECTED') => {
    if (!draftReq) return;
    if (!canActionLegal) {
      setAlertModal({
        title: 'Role-Based Access Restricted',
        message:
          'Only authorized Legal Team (LEGAL_TECHNICAL_OFFICER) users can authorize Legal Drafting & Concurrence.',
      });
      return;
    }
    const legal = draftReq.legalConcurrence;
    const effectiveCounsel = (legal.legalCounselName || currentUser?.name || '').trim();
    if (!effectiveCounsel) {
      setAlertModal({
        title: 'Legal Counsel Required',
        message: 'Please enter the reviewing Bank Legal Counsel name.',
      });
      return;
    }
    if (decision === 'CONCURRED') {
      if (!legal.legalRefNo.trim()) {
        setAlertModal({
          title: 'Legal Ref No Required',
          message: 'Please provide the Legal Concurrence Reference Number.',
        });
        return;
      }
      if (!legal.generatedDraftCopyName || !legal.generatedDraftRefNo) {
        setAlertModal({
          title: 'Execution Draft Copy Not Generated',
          message:
            'Please click "Generate & Merge Draft" from the predefined Agreement Template before authorizing Legal Concurrence.',
        });
        return;
      }
      if (
        !legal.constitutionVetted ||
        !legal.indemnityClauseVetted ||
        !legal.rbiOutsourcingCompliant ||
        !legal.stampDutyJurisdictionConfirmed
      ) {
        setAlertModal({
          title: 'Legal Vetting Checklist Incomplete',
          message:
            'All 4 mandatory Legal Vetting checks must be confirmed before authorizing Legal Concurrence.',
        });
        return;
      }
    } else if (!(legal.remarks || '').trim()) {
      setAlertModal({
        title: 'Legal Remarks Required',
        message: 'Please enter Legal remarks explaining the revision request or rejection.',
      });
      return;
    }

    const nextStage: AgencyAgreementWorkflowStage =
      decision === 'CONCURRED' ? 'EXECUTION' : 'LEGAL_CONCURRENCE';

    const draftFileName =
      legal.generatedDraftCopyName ||
      draftReq.draftFinal.draftDocumentName ||
      `MyBank_${draftReq.agencyName.replace(/[^a-zA-Z0-9]+/g, '_').slice(0, 28)}_MSA_DRAFT.pdf`;

    const finalStandard =
      legal.standardMergedContent || buildDraftAgreementDocumentText(draftReq, effectiveTemplates);
    const finalVetted = legal.vettedDraftContent || finalStandard;
    const computedClauseDeviation =
      Boolean(finalStandard && finalVetted.trim() !== finalStandard.trim()) ||
      Boolean((legal.deviationNotes || '').trim());
    const nowStamp = formatNow();

    const updated: AgencyAgreementWorkflowRequest = {
      ...draftReq,
      currentStage: nextStage,
      workflowStatus: decision === 'REJECTED' ? 'REJECTED' : 'IN_PROGRESS',
      legalConcurrence: {
        ...legal,
        submittedForLegalAuth: decision === 'CLARIFICATION_REQUIRED' ? false : true,
        legalCounselName: effectiveCounsel,
        decision,
        concurredAt: nowStamp,
        standardMergedContent: finalStandard,
        vettedDraftContent: finalVetted,
        hasClauseDeviation: computedClauseDeviation,
        draftLocked: decision === 'CONCURRED',
        draftLockedAt: decision === 'CONCURRED' ? nowStamp : legal.draftLockedAt,
        draftLockedBy: decision === 'CONCURRED' ? effectiveCounsel : legal.draftLockedBy,
      },
      draftFinal: {
        ...draftReq.draftFinal,
        draftDocumentName: draftFileName,
        draftDocuments: buildDraftDocumentsFromMaster(
          effectiveChecklistMaster,
          draftReq.agencyType,
          draftReq.draftFinal.draftDocuments || []
        ),
      },
      executionDetails: {
        ...draftReq.executionDetails,
        sourceDraftRefNo: legal.generatedDraftRefNo || draftReq.executionDetails.sourceDraftRefNo,
        sourceDraftDocumentName: draftFileName,
        agencySignatoryName:
          draftReq.executionDetails.agencySignatoryName || draftReq.agencyPrincipalName,
        bankSignatoryName: draftReq.executionDetails.bankSignatoryName || currentUser?.name || '',
        executionDate: draftReq.executionDetails.executionDate || todayIso(),
        agencySignedDate: draftReq.executionDetails.agencySignedDate || todayIso(),
        bankCounterSignedDate: draftReq.executionDetails.bankCounterSignedDate || todayIso(),
      },
    };

    commitUpdate(
      updated,
      'LEGAL_CONCURRENCE',
      decision === 'CONCURRED'
        ? `Legal Concurrence Approved (${legal.legalRefNo}) & Draft ${legal.generatedDraftRefNo} Locked (${
            computedClauseDeviation ? 'Clause Deviation Logged' : 'Zero Deviation'
          }) — Routed to Execution & Activation`
        : decision === 'CLARIFICATION_REQUIRED'
        ? 'Legal Team Sent Back Draft to Recommender for Revision'
        : 'Legal Team Rejected Agreement Request',
      decision === 'CONCURRED'
        ? 'APPROVED'
        : decision === 'CLARIFICATION_REQUIRED'
        ? 'SENT_BACK'
        : 'REJECTED',
      legal.remarks ||
        legal.deviationNotes ||
        (computedClauseDeviation
          ? 'Legal vetting completed with tracked clause edits; vetted draft frozen for execution.'
          : 'Standard template vetted with zero clause deviation; draft frozen for execution.'),
      decision === 'CONCURRED'
        ? `${updated.requestId} approved by Legal Team with locked Draft ${legal.generatedDraftRefNo} and moved to Execution & Activation.`
        : decision === 'CLARIFICATION_REQUIRED'
        ? `${updated.requestId} sent back to Recommender for draft revision.`
        : `${updated.requestId} rejected by Legal Team.`
    );
  };

  // Inline Billing-Aligned Tariff Matrix Handlers (Matches Agreement Register & Billing Rules)
  const handleAddDraftTariffRow = () => {
    if (!draftReq) return;
    if (applicableTierOptions.length === 0) {
      setAlertModal({
        title: 'No Service Tiers Mapped',
        message: `No active Service Tiers are mapped to agency type "${draftReq.agencyTypeName || draftReq.agencyType}". Configure tiers in Masters Config first.`,
      });
      return;
    }
    const existingTariffs = draftReq.draftFinal.tariffs || [];
    const existingPairs = new Set(
      existingTariffs.map((t) => `${t.serviceTier}___${t.serviceType}`)
    );
    let nextTier = '';
    let nextType = '';
    let defaultFee = 5000;

    for (const tOpt of applicableTierOptions) {
      for (const stype of applicableServiceTypeKeys) {
        if (!existingPairs.has(`${tOpt.value}___${stype}`)) {
          nextTier = tOpt.value;
          nextType = stype;
          defaultFee = tOpt.defaultFee || 5000;
          break;
        }
      }
      if (nextTier) break;
    }

    if (!nextTier || !nextType) {
      setAlertModal({
        title: 'All Combinations Added',
        message:
          'All available combinations of active Service Tiers and Initiation Codes for this agency type have already been added.',
      });
      return;
    }

    const item: AgreementTariffItem = {
      id: `WTRF-${Date.now()}-${existingTariffs.length + 1}`,
      serviceTier: nextTier,
      serviceType: nextType,
      charge: defaultFee,
      applicableFrom: draftReq.draftFinal.contractStartDate || todayIso(),
      status: 'Active',
      isActive: true,
      trail: [],
    };
    setDraftReq({
      ...draftReq,
      draftFinal: {
        ...draftReq.draftFinal,
        tariffs: [...existingTariffs, item],
      },
    });
  };

  const handleUpdateDraftTariffField = (
    tariffId: string,
    field: keyof AgreementTariffItem,
    value: any
  ) => {
    if (!draftReq) return;
    const tariffs = draftReq.draftFinal.tariffs || [];
    if (field === 'serviceTier' || field === 'serviceType') {
      const current = tariffs.find((t) => t.id === tariffId);
      if (current) {
        const candidateTier = field === 'serviceTier' ? value : current.serviceTier;
        const candidateType = field === 'serviceType' ? value : current.serviceType;
        const isDuplicate = tariffs.some(
          (t) => t.id !== tariffId && t.serviceTier === candidateTier && t.serviceType === candidateType
        );
        if (isDuplicate) {
          setAlertModal({
            title: 'Duplicate Combination',
            message: `The combination "${candidateTier}" + "${candidateType}" already exists in the Agreed Tariff Matrix. Duplicate combinations are not allowed.`,
          });
          return;
        }
      }
    }
    setDraftReq({
      ...draftReq,
      draftFinal: {
        ...draftReq.draftFinal,
        tariffs: tariffs.map((t) =>
          t.id === tariffId
            ? { ...t, [field]: field === 'charge' ? Number(value) || 0 : value }
            : t
        ),
      },
    });
  };

  const handleToggleDraftTariffStatus = (tariffId: string) => {
    if (!draftReq) return;
    setDraftReq({
      ...draftReq,
      draftFinal: {
        ...draftReq.draftFinal,
        tariffs: (draftReq.draftFinal.tariffs || []).map((t) => {
          if (t.id !== tariffId) return t;
          const isCurrentlyInactive = t.status === 'Inactive' || t.isActive === false;
          return {
            ...t,
            status: isCurrentlyInactive ? 'Active' : 'Inactive',
            isActive: isCurrentlyInactive,
          };
        }),
      },
    });
  };

  const handleRemoveDraftTariff = (id: string) => {
    if (!draftReq) return;
    setDraftReq({
      ...draftReq,
      draftFinal: {
        ...draftReq.draftFinal,
        tariffs: (draftReq.draftFinal.tariffs || []).filter((t) => t.id !== id),
      },
    });
  };

  // Inline Billing-Aligned Extra Charges Handlers (Matches Agreement Register)
  const handleAddDraftExtraChargeRow = () => {
    if (!draftReq) return;
    const pool = applicableExtraMasters.length > 0 ? applicableExtraMasters : effectiveExtraCharges;
    if (pool.length === 0) {
      setAlertModal({
        title: 'No Extra Charges Mapped',
        message: `No active extra charges are mapped to "${draftReq.agencyTypeName || draftReq.agencyType}".`,
      });
      return;
    }
    const existing = draftReq.draftFinal.extraCharges || [];
    const usedCodes = new Set(existing.map((e) => e.chargeType));
    const nextMaster = pool.find((m) => !usedCodes.has(m.chargeCode)) || pool[0];
    const item: AgreementExtraChargeItem = {
      id: `WEXT-${Date.now()}-${existing.length + 1}`,
      chargeType: nextMaster.chargeCode,
      charge: nextMaster.defaultAmount || 25,
      applicableFrom: draftReq.draftFinal.contractStartDate || todayIso(),
      notes: nextMaster.description || nextMaster.chargeName,
      status: 'Active',
      isActive: true,
      trail: [],
    };
    setDraftReq({
      ...draftReq,
      draftFinal: {
        ...draftReq.draftFinal,
        extraCharges: [...existing, item],
      },
    });
  };

  const handleUpdateDraftExtraChargeField = (
    extraId: string,
    field: keyof AgreementExtraChargeItem,
    value: any
  ) => {
    if (!draftReq) return;
    setDraftReq({
      ...draftReq,
      draftFinal: {
        ...draftReq.draftFinal,
        extraCharges: (draftReq.draftFinal.extraCharges || []).map((e) =>
          e.id === extraId
            ? { ...e, [field]: field === 'charge' ? Number(value) || 0 : value }
            : e
        ),
      },
    });
  };

  const handleToggleDraftExtraChargeStatus = (extraId: string) => {
    if (!draftReq) return;
    setDraftReq({
      ...draftReq,
      draftFinal: {
        ...draftReq.draftFinal,
        extraCharges: (draftReq.draftFinal.extraCharges || []).map((e) => {
          if (e.id !== extraId) return e;
          const isCurrentlyInactive = e.status === 'Inactive' || e.isActive === false;
          return {
            ...e,
            status: isCurrentlyInactive ? 'Active' : 'Inactive',
            isActive: isCurrentlyInactive,
          };
        }),
      },
    });
  };

  const handleRemoveDraftExtraCharge = (id: string) => {
    if (!draftReq) return;
    setDraftReq({
      ...draftReq,
      draftFinal: {
        ...draftReq.draftFinal,
        extraCharges: (draftReq.draftFinal.extraCharges || []).filter((e) => e.id !== id),
      },
    });
  };

  const handleUpdateDraftDocument = (
    docId: string,
    patch: Partial<AgreementWorkflowDraftDoc>
  ) => {
    if (!draftReq) return;
    const currentDocs = buildDraftDocumentsFromMaster(
      effectiveChecklistMaster,
      draftReq.agencyType,
      draftReq.draftFinal.draftDocuments || []
    );
    const today = todayIso();
    const updatedDocs = currentDocs.map((doc) => {
      if (doc.id !== docId) return doc;
      const nextFileName = patch.fileName !== undefined ? patch.fileName : doc.fileName;
      const nextStatus = patch.status !== undefined ? patch.status : doc.status;
      const autoUploadDate =
        patch.uploadDate !== undefined
          ? patch.uploadDate
          : patch.fileName
          ? today
          : nextStatus !== 'PENDING' && !doc.uploadDate
          ? today
          : doc.uploadDate;
      return {
        ...doc,
        ...patch,
        fileName: nextFileName,
        uploadDate: autoUploadDate,
        collectedBy:
          patch.status && patch.status !== 'PENDING'
            ? currentUser?.name || doc.collectedBy || 'Contracts Officer'
            : doc.collectedBy,
        collectedAt:
          patch.status && patch.status !== 'PENDING'
            ? formatNow()
            : doc.collectedAt,
      };
    });
    setDraftReq({
      ...draftReq,
      draftFinal: {
        ...draftReq.draftFinal,
        draftDocuments: updatedDocs,
      },
    });
  };

  const handleAddChecklistDocument = () => {
    if (!draftReq) return;
    const activeItems = effectiveChecklistMaster.filter((m) => m.isActive);
    const selectedMasterId = addDocMasterId || activeItems[0]?.id || '__CUSTOM__';
    const matchedMaster = activeItems.find((m) => m.id === selectedMasterId);
    const resolvedDocName =
      selectedMasterId === '__CUSTOM__'
        ? addDocCustomName.trim()
        : matchedMaster?.docName || '';
    if (!resolvedDocName) {
      setAlertModal({
        title: 'Document Selection Required',
        message: 'Please select a checklist document or enter a custom document name to add.',
      });
      return;
    }
    const currentDocs = buildDraftDocumentsFromMaster(
      effectiveChecklistMaster,
      draftReq.agencyType,
      draftReq.draftFinal.draftDocuments || []
    );
    const hasFile = Boolean(addDocFileName.trim());
    const newDoc: AgreementWorkflowDraftDoc = {
      id: `ADD-DOC-${Date.now()}`,
      masterItemId: matchedMaster?.id,
      docName: resolvedDocName,
      category: matchedMaster?.category || 'OTHER',
      mandatory: false,
      isAdditional: true,
      documentNumber: addDocRefNo.trim(),
      fileName: addDocFileName.trim(),
      uploadDate: hasFile ? todayIso() : undefined,
      status: hasFile ? 'COLLECTED' : 'PENDING',
      collectedBy: hasFile ? currentUser?.name || 'Verification Officer' : undefined,
      collectedAt: hasFile ? formatNow() : undefined,
    };
    setDraftReq({
      ...draftReq,
      draftFinal: {
        ...draftReq.draftFinal,
        draftDocuments: [...currentDocs, newDoc],
      },
    });
    setAddDocCustomName('');
    setAddDocRefNo('');
    setAddDocFileName('');
  };

  const handleRemoveAdditionalDraftDocument = (docId: string) => {
    if (!draftReq) return;
    const currentDocs = buildDraftDocumentsFromMaster(
      effectiveChecklistMaster,
      draftReq.agencyType,
      draftReq.draftFinal.draftDocuments || []
    );
    setDraftReq({
      ...draftReq,
      draftFinal: {
        ...draftReq.draftFinal,
        draftDocuments: currentDocs.filter((d) => d.id !== docId),
      },
    });
  };

  const validateStage5Execution = (req: AgencyAgreementWorkflowRequest): string | null => {
    const df = req.draftFinal;
    const ex = req.executionDetails;
    if (!df.contractStartDate || !df.contractExpiryDate) {
      return 'Please confirm Contract Start Date and Expiry Date under Agreement Details.';
    }
    if (df.contractExpiryDate <= df.contractStartDate) {
      return 'Contract Expiry Date must be later than the Contract Start Date.';
    }
    if (!req.serviceBranchCodes || req.serviceBranchCodes.length === 0) {
      return 'Please select at least one Service Branch before completing Execution.';
    }
    if (!ex.stampPaperNumber.trim()) {
      return 'Please enter the E-Stamp / Stamp Paper / Franking Certificate Number.';
    }
    if (!ex.executionDate || !ex.agencySignatoryName.trim() || !ex.bankSignatoryName.trim()) {
      return 'Please provide Execution Date, Agency Signatory Name, and Bank Signatory Name.';
    }
    if (!ex.executedDocumentName.trim()) {
      return 'Please attach or enter the counter-signed Executed Agreement document filename.';
    }
    return null;
  };

  // Step 4A: Execution Capture (Credit Manager) -> routes to Step 4B Legal Team Sign-Off (status LEGAL_REVIEW)
  const handleSubmitExecutionToLegalReview = () => {
    if (!draftReq) return;
    if (!canInitiateAndRunCibil) {
      setAlertModal({
        title: 'Recommender Role Required',
        message:
          'Only the Recommender (Credit Manager) can complete Execution capture and submit for Legal Team approval.',
      });
      return;
    }
    const validationErr = validateStage5Execution(draftReq);
    if (validationErr) {
      setAlertModal({
        title: 'Execution Details Incomplete',
        message: validationErr,
      });
      return;
    }

    const df = draftReq.draftFinal;
    const ex = draftReq.executionDetails;
    const existingLegalReview = draftReq.legalReview || createEmptyLegalReview();
    const nowStamp = formatNow();
    const actor = currentUser?.name || 'Credit Manager';
    const updated: AgencyAgreementWorkflowRequest = {
      ...draftReq,
      currentStage: 'LEGAL_REVIEW',
      workflowStatus: 'IN_PROGRESS',
      draftFinal: {
        ...df,
        finalizedBy: df.finalizedBy || actor,
        finalizedAt: df.finalizedAt || nowStamp,
      },
      executionDetails: {
        ...ex,
        executedBy: actor,
        executedAt: nowStamp,
      },
      legalReview: {
        ...existingLegalReview,
        legalReviewRefNo:
          existingLegalReview.legalReviewRefNo ||
          `LGL-REV-${new Date().getFullYear()}-${String(Math.floor(100 + Math.random() * 899))}`,
        decision: 'PENDING',
      },
    };

    commitUpdate(
      updated,
      'EXECUTION',
      `Execution Captured (${draftReq.serviceBranchCodes.length} Branch(es) • ${ex.executionMode.replace(/_/g, ' ')} • Stamp ${ex.stampPaperNumber}) — Submitted for Legal Team Sign-Off`,
      'ADVANCED',
      ex.remarks ||
        `Counter-signed by ${ex.bankSignatoryName} and ${ex.agencySignatoryName}. Pending Final Legal Sign-Off.`,
      `${updated.requestId} execution captured and submitted for Final Legal Sign-Off.`
    );
  };

  // Stage 5 Fast-Track Activation (for zero-deviation standard Renewals & Amendments)
  const handleFastTrackActivateAgreement = () => {
    if (!draftReq) return;
    const isEligibleLifecycle =
      draftReq.requestType === 'RENEWAL' || draftReq.requestType === 'AMENDMENT';
    if (!isEligibleLifecycle || draftReq.legalConcurrence.hasClauseDeviation) {
      setAlertModal({
        title: 'Fast-Track Not Eligible',
        message:
          'Fast-track activation is only available for standard zero-deviation Renewal or Amendment requests. Please submit for Final Legal Sign-Off.',
      });
      return;
    }
    const validationErr = validateStage5Execution(draftReq);
    if (validationErr) {
      setAlertModal({
        title: 'Execution Details Incomplete',
        message: validationErr,
      });
      return;
    }

    const now = formatNow();
    const actor = currentUser?.name || 'Bank Officer';
    const df = draftReq.draftFinal;
    const ex = draftReq.executionDetails;
    const targetVerLabel = `v${
      draftReq.targetVersionNumber || (draftReq.baseVersionNumber || 1) + 1
    }.0`;
    const baseVerLabel = `v${draftReq.baseVersionNumber || 1}.0`;
    const lifecycleLabel = draftReq.requestType === 'RENEWAL' ? 'Renewal' : 'Amendment';

    const readyReq: AgencyAgreementWorkflowRequest = {
      ...draftReq,
      draftFinal: {
        ...df,
        finalizedBy: df.finalizedBy || actor,
        finalizedAt: df.finalizedAt || now,
      },
      executionDetails: {
        ...ex,
        executedBy: actor,
        executedAt: now,
      },
      legalReview: {
        legalReviewRefNo: `FAST-TRACK-${new Date().getFullYear()}`,
        reviewerName: draftReq.legalConcurrence.legalCounselName || actor,
        decision: 'APPROVED',
        reviewedAt: now,
        stampDutyVerified: true,
        signaturesVerified: true,
        annexuresAndTariffVerified: true,
        draftChecklistVerified: true,
        remarks: `Zero-deviation standard ${lifecycleLabel.toLowerCase()} template fast-tracked directly to activation upon execution capture.`,
      },
    };

    const generatedAgreementId = onCompleteExecutionAndCreateAgreement(readyReq);
    const completedReq: AgencyAgreementWorkflowRequest = {
      ...readyReq,
      currentStage: 'AGREEMENT_CREATED',
      workflowStatus: 'COMPLETED',
      generatedAgreementId,
      agreementCreatedAt: now,
      agreementCreatedBy: actor,
      stageHistory: [
        ...(readyReq.stageHistory || []),
        {
          id: `STG-${Date.now()}-FT`,
          stage: 'EXECUTION',
          action: `Execution Captured & Fast-Track Activated (${generatedAgreementId} ${targetVerLabel} LIVE, ${baseVerLabel} Superseded)`,
          actor,
          actorRole: currentUser?.role || 'BANK_ADMIN',
          timestamp: now,
          decision: 'CREATED',
          remarks: `Standard zero-deviation ${lifecycleLabel} executed (${ex.stampPaperNumber}) and activated directly in Agreement Register.`,
        },
      ],
    };

    onSaveWorkflowRequest(
      completedReq,
      `Fast-Track Activation complete! ${lifecycleLabel} ${targetVerLabel} is now ACTIVE on ${generatedAgreementId} (${baseVerLabel} archived).`
    );
    setDraftReq(completedReq);
    setActiveInspectStage('EXECUTION');
  };

  // Stage 5B: Final Legal Sign-Off (Role-Gated for Legal Team) -> Approving activates Agreement ID
  const handleLegalReviewDecision = (decision: 'APPROVED' | 'SENT_BACK' | 'REJECTED') => {
    if (!draftReq) return;
    if (!canActionLegal) {
      setAlertModal({
        title: 'Role-Based Access Restricted',
        message:
          'Only authorized Legal Team (LEGAL_TECHNICAL_OFFICER) users can action post-execution Final Legal Sign-Off.',
      });
      return;
    }
    const lr = draftReq.legalReview || createEmptyLegalReview();
    const effectiveReviewer = (lr.reviewerName || currentUser?.name || '').trim();
    if (!effectiveReviewer) {
      setAlertModal({
        title: 'Reviewer Name Required',
        message: 'Please enter the reviewing Bank Legal Officer name.',
      });
      return;
    }

    if (decision === 'APPROVED') {
      if (!lr.legalReviewRefNo.trim()) {
        setAlertModal({
          title: 'Legal Review Ref No Required',
          message: 'Please enter the Legal Review Reference Number.',
        });
        return;
      }
      if (
        !lr.stampDutyVerified ||
        !lr.signaturesVerified ||
        !lr.annexuresAndTariffVerified ||
        !lr.draftChecklistVerified
      ) {
        setAlertModal({
          title: 'Post-Execution Legal Verification Incomplete',
          message:
            'Please verify all 4 mandatory post-execution legal checks before activating the Agreement ID.',
        });
        return;
      }

      const reviewedReq: AgencyAgreementWorkflowRequest = {
        ...draftReq,
        legalReview: {
          ...lr,
          reviewerName: effectiveReviewer,
          decision: 'APPROVED',
          reviewedAt: formatNow(),
        },
      };

      const generatedAgreementId = onCompleteExecutionAndCreateAgreement(reviewedReq);
      const now = formatNow();
      const isLifecycleUpdate =
        reviewedReq.requestType === 'RENEWAL' || reviewedReq.requestType === 'AMENDMENT';
      const targetVerLabel = `v${
        reviewedReq.targetVersionNumber || (reviewedReq.baseVersionNumber || 1) + 1
      }.0`;
      const baseVerLabel = `v${reviewedReq.baseVersionNumber || 1}.0`;
      const lifecycleLabel =
        reviewedReq.requestType === 'RENEWAL'
          ? 'Renewal'
          : reviewedReq.requestType === 'AMENDMENT'
          ? 'Amendment'
          : 'New Agreement';

      const completedReq: AgencyAgreementWorkflowRequest = {
        ...reviewedReq,
        currentStage: 'AGREEMENT_CREATED',
        workflowStatus: 'COMPLETED',
        generatedAgreementId,
        agreementCreatedAt: now,
        agreementCreatedBy: currentUser?.name || 'System Registry',
        stageHistory: [
          ...(reviewedReq.stageHistory || []),
          {
            id: `STG-${Date.now()}-LR`,
            stage: 'LEGAL_REVIEW',
            action: `Post-Execution Legal Sign-Off Approved (${lr.legalReviewRefNo})`,
            actor: effectiveReviewer,
            actorRole: currentUser?.role || 'LEGAL_TECHNICAL_OFFICER',
            timestamp: now,
            decision: 'APPROVED',
            remarks:
              lr.remarks ||
              'Executed agreement, stamp duty certificate, signatories, tariffs, and draft checklist verified.',
          },
          {
            id: `STG-${Date.now()}-AGR`,
            stage: 'AGREEMENT_CREATED',
            action: isLifecycleUpdate
              ? `${lifecycleLabel} Activated on ${generatedAgreementId} (${targetVerLabel} LIVE, ${baseVerLabel} Superseded)`
              : `Agreement ID ${generatedAgreementId} Created & Published to Register (v1.0 LIVE)`,
            actor: currentUser?.name || 'System Registry',
            actorRole: currentUser?.role || 'LEGAL_TECHNICAL_OFFICER',
            timestamp: now,
            decision: 'CREATED',
            remarks: isLifecycleUpdate
              ? `${lifecycleLabel} completed for ${generatedAgreementId}. Charge Matrix ${targetVerLabel} is now ACTIVE with ${reviewedReq.draftFinal.tariffs.length} tariff(s).`
              : `Live Agency Agreement ${generatedAgreementId} issued post Legal Sign-Off with ${reviewedReq.draftFinal.tariffs.length} agreed tariff(s) (v1.0).`,
          },
        ],
      };

      onSaveWorkflowRequest(
        completedReq,
        isLifecycleUpdate
          ? `Final Legal Sign-Off approved! ${lifecycleLabel} ${targetVerLabel} is now ACTIVE on ${generatedAgreementId} (${baseVerLabel} archived).`
          : `Final Legal Sign-Off approved! Agreement ID ${generatedAgreementId} (v1.0) has been generated and published to Agreement Register.`
      );
      setDraftReq(completedReq);
      setActiveInspectStage('EXECUTION');
      return;
    }

    if (!(lr.remarks || '').trim()) {
      setAlertModal({
        title: 'Legal Review Remarks Required',
        message: `Please enter remarks explaining why the executed agreement is being ${
          decision === 'REJECTED' ? 'rejected' : 'returned to Execution'
        }.`,
      });
      return;
    }

    const nextStage: AgencyAgreementWorkflowStage =
      decision === 'SENT_BACK' ? 'EXECUTION' : 'LEGAL_REVIEW';

    const updated: AgencyAgreementWorkflowRequest = {
      ...draftReq,
      currentStage: nextStage,
      workflowStatus: decision === 'REJECTED' ? 'REJECTED' : 'IN_PROGRESS',
      legalReview: {
        ...lr,
        reviewerName: effectiveReviewer,
        decision,
        reviewedAt: formatNow(),
      },
    };

    commitUpdate(
      updated,
      'LEGAL_REVIEW',
      decision === 'SENT_BACK'
        ? 'Legal Review Returned Agreement to Execution for Rectification'
        : 'Executed Agreement Rejected during Post-Execution Legal Review',
      decision,
      lr.remarks || 'Legal review observations recorded.',
      decision === 'SENT_BACK'
        ? `${updated.requestId} sent back to Execution & Activation (Recommender) for rectification.`
        : `${updated.requestId} rejected during Legal Review.`
    );
  };

  const handleSaveCurrentStageOnly = () => {
    if (!draftReq) return;
    const normalized = normalizeWorkflowStage(draftReq.currentStage);
    let nextReq: AgencyAgreementWorkflowRequest = draftReq;
    if (normalized === 'REQUEST_GENERATION' && !isPendingNcmRecommendation(draftReq)) {
      nextReq = {
        ...draftReq,
        ncmRecommendation: {
          ...(draftReq.ncmRecommendation || {
            recommendedBy: '',
            recommendationStatus: 'PENDING' as const,
            suggestedMaxFeeCap: draftReq.ncmApproval?.approvedMaxFeeCap || 15000,
            remarks: '',
          }),
          submittedForRecommendation: false,
        },
      };
    } else if (normalized === 'LEGAL_CONCURRENCE' && !isPendingLegalDraftAuth(draftReq)) {
      nextReq = {
        ...draftReq,
        legalConcurrence: {
          ...draftReq.legalConcurrence,
          submittedForLegalAuth: false,
        },
      };
    }
    commitUpdate(
      nextReq,
      nextReq.currentStage,
      `Saved draft at ${getWorkflowStageMeta(nextReq.currentStage).label}`,
      'SAVED',
      'Draft saved without submission; remains in Pending Tasks.',
      `Draft saved for ${nextReq.requestId} — visible in Pending Tasks.`
    );
  };

  const openMakerRejectModal = (mode: 'CREATE' | 'DETAIL', stageLabel: string, defaultReason = '') => {
    setMakerRejectModal({
      mode,
      stageLabel,
      reason: defaultReason,
      error: undefined,
    });
  };

  const handleConfirmMakerReject = () => {
    if (!draftReq || !makerRejectModal) return;
    const trimmedReason = makerRejectModal.reason.trim();
    if (!trimmedReason) {
      setMakerRejectModal({
        ...makerRejectModal,
        error: 'Please enter rejection remarks before confirming.',
      });
      return;
    }

    const actor = currentUser?.name || 'Credit Manager';
    const actorRole = currentUser?.role || 'BANK_ADMIN';
    const now = formatNow();

    if (makerRejectModal.mode === 'CREATE') {
      if (!draftReq.agencyName.trim()) {
        setMakerRejectModal(null);
        setViewMode('LIST');
        setDraftReq(null);
        return;
      }
      const syncedKyc = buildSyncedBasicKyc(draftReq);
      const rejectedNew: AgencyAgreementWorkflowRequest = {
        ...draftReq,
        currentStage: 'REQUEST_GENERATION',
        workflowStatus: 'REJECTED',
        requestedBy: actor,
        requestedAt: now,
        kycDetails: syncedKyc,
        stageHistory: [
          {
            id: `STG-${Date.now()}`,
            stage: 'REQUEST_GENERATION',
            action: 'Request Rejected by Recommender at Initiation & Screening',
            actor,
            actorRole,
            timestamp: now,
            decision: 'REJECTED',
            remarks: trimmedReason,
          },
        ],
      };
      onSaveWorkflowRequest(
        rejectedNew,
        `Request ${rejectedNew.requestId} marked as Rejected by Recommender.`
      );
      setSelectedRequestId(rejectedNew.requestId);
      setDraftReq(rejectedNew);
      setActiveInspectStage('REQUEST_GENERATION');
      setViewMode('DETAIL');
      setMakerRejectModal(null);
      return;
    }

    const updated: AgencyAgreementWorkflowRequest = {
      ...draftReq,
      workflowStatus: 'REJECTED',
    };
    commitUpdate(
      updated,
      draftReq.currentStage,
      `Request Rejected by Recommender at ${makerRejectModal.stageLabel}`,
      'REJECTED',
      trimmedReason,
      `${updated.requestId} rejected by Recommender at ${makerRejectModal.stageLabel}.`
    );
    setMakerRejectModal(null);
  };

  const openSendBackModal = (
    source:
      | 'NCM_APPROVER'
      | 'VERIFICATION_RECO'
      | 'COMMITTEE_APPROVER'
      | 'LEGAL_DRAFT_RECO'
      | 'LEGAL_APPROVER'
      | 'EXECUTION_RECO'
      | 'LEGAL_SIGNOFF_APPROVER',
    fromLabel: string,
    targetLabel: string,
    defaultJustification = ''
  ) => {
    setSendBackModal({
      source,
      fromLabel,
      targetLabel,
      justification: defaultJustification,
      error: undefined,
    });
  };

  const handleConfirmSendBack = () => {
    if (!draftReq || !sendBackModal) return;
    const trimmed = sendBackModal.justification.trim();
    if (!trimmed) {
      setSendBackModal({
        ...sendBackModal,
        error: 'Justification is mandatory before sending this request back.',
      });
      return;
    }

    const actor = currentUser?.name || 'Authorized Officer';
    const now = formatNow();
    const { source, fromLabel, targetLabel } = sendBackModal;

    if (source === 'NCM_APPROVER' || source === 'VERIFICATION_RECO') {
      const reco = draftReq.ncmRecommendation || {
        submittedForRecommendation: false,
        recommendedBy: actor,
        recommendationStatus: 'PENDING' as const,
        suggestedMaxFeeCap: draftReq.ncmApproval?.approvedMaxFeeCap || 15000,
        remarks: '',
      };
      const updated: AgencyAgreementWorkflowRequest = {
        ...draftReq,
        currentStage: 'REQUEST_GENERATION',
        workflowStatus: 'IN_PROGRESS',
        ncmRecommendation: {
          ...reco,
          submittedForRecommendation: false,
          recommendationStatus: 'PENDING',
          recommendedBy: source === 'NCM_APPROVER' ? (reco.recommendedBy || actor).trim() : reco.recommendedBy,
          recommendedAt: source === 'NCM_APPROVER' ? now : reco.recommendedAt,
          remarks: trimmed,
        },
      };
      commitUpdate(
        updated,
        source === 'NCM_APPROVER' ? 'REQUEST_GENERATION' : 'VERIFICATION',
        `Sent Back from ${fromLabel} to ${targetLabel}`,
        'SENT_BACK',
        trimmed,
        `${updated.requestId} sent back to ${targetLabel}.`
      );
      setSendBackModal(null);
      return;
    }

    if (source === 'COMMITTEE_APPROVER' || source === 'LEGAL_DRAFT_RECO') {
      const committee = draftReq.committeeApproval || {
        committeeRefNo: draftReq.ncmApproval?.approvalRefNo || '',
        committeeName: 'Empanelment & Vendor Approval Committee',
        meetingDate: todayIso(),
        chairpersonName: draftReq.ncmApproval?.approverName || actor,
        committeeMembers: 'NCM, Head - Collateral Ops, Credit Risk Representative',
        decision: 'PENDING' as const,
        approvedMaxFeeCap: draftReq.ncmApproval?.approvedMaxFeeCap,
        conditions: draftReq.ncmApproval?.conditions || '',
        remarks: draftReq.ncmApproval?.remarks || '',
      };
      const updated: AgencyAgreementWorkflowRequest = {
        ...draftReq,
        currentStage: 'VERIFICATION',
        workflowStatus: 'IN_PROGRESS',
        committeeApproval: {
          ...committee,
          chairpersonName: (committee.chairpersonName || actor).trim(),
          decision: source === 'COMMITTEE_APPROVER' ? 'SENT_BACK' : 'PENDING',
          remarks: trimmed,
          decidedAt: now,
        },
        ncmApproval: {
          ...draftReq.ncmApproval,
          decision: source === 'COMMITTEE_APPROVER' ? 'SENT_BACK' : draftReq.ncmApproval.decision,
          remarks: trimmed,
          decidedAt: now,
        },
        legalConcurrence: {
          ...draftReq.legalConcurrence,
          submittedForLegalAuth: false,
        },
      };
      commitUpdate(
        updated,
        source === 'COMMITTEE_APPROVER' ? 'COMMITTEE_APPROVAL' : 'LEGAL_CONCURRENCE',
        `Sent Back from ${fromLabel} to ${targetLabel}`,
        'SENT_BACK',
        trimmed,
        `${updated.requestId} sent back to ${targetLabel}.`
      );
      setSendBackModal(null);
      return;
    }

    if (source === 'LEGAL_APPROVER' || source === 'EXECUTION_RECO') {
      const legal = draftReq.legalConcurrence;
      const updated: AgencyAgreementWorkflowRequest = {
        ...draftReq,
        currentStage: 'LEGAL_CONCURRENCE',
        workflowStatus: 'IN_PROGRESS',
        legalConcurrence: {
          ...legal,
          submittedForLegalAuth: false,
          legalCounselName:
            source === 'LEGAL_APPROVER'
              ? (legal.legalCounselName || actor).trim()
              : legal.legalCounselName,
          decision: 'CLARIFICATION_REQUIRED',
          draftLocked: false,
          concurredAt: now,
          remarks: trimmed,
        },
      };
      commitUpdate(
        updated,
        source === 'LEGAL_APPROVER' ? 'LEGAL_CONCURRENCE' : 'EXECUTION',
        `Sent Back from ${fromLabel} to ${targetLabel}`,
        'SENT_BACK',
        trimmed,
        `${updated.requestId} sent back to ${targetLabel}.`
      );
      setSendBackModal(null);
      return;
    }

    // LEGAL_SIGNOFF_APPROVER -> Execution & Activation (Recommender)
    const lr = draftReq.legalReview || createEmptyLegalReview();
    const updated: AgencyAgreementWorkflowRequest = {
      ...draftReq,
      currentStage: 'EXECUTION',
      workflowStatus: 'IN_PROGRESS',
      legalReview: {
        ...lr,
        reviewerName: (lr.reviewerName || actor).trim(),
        decision: 'SENT_BACK',
        remarks: trimmed,
        reviewedAt: now,
      },
    };
    commitUpdate(
      updated,
      'LEGAL_REVIEW',
      `Sent Back from ${fromLabel} to ${targetLabel}`,
      'SENT_BACK',
      trimmed,
      `${updated.requestId} sent back to ${targetLabel}.`
    );
    setSendBackModal(null);
  };

  const renderSendBackModal = () => {
    if (!sendBackModal) return null;
    return (
      <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full p-6 space-y-4">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
              <RotateCcw className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-900">Send Back for Rework</h4>
              <p className="text-xs text-slate-500 mt-0.5">
                Return from <span className="font-medium text-slate-700">{sendBackModal.fromLabel}</span> to{' '}
                <span className="font-medium text-slate-700">{sendBackModal.targetLabel}</span>.
              </p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Justification / Rework Instructions *
            </label>
            <textarea
              rows={3}
              value={sendBackModal.justification}
              onChange={(e) =>
                setSendBackModal({
                  ...sendBackModal,
                  justification: e.target.value,
                  error: undefined,
                })
              }
              placeholder="Specify what needs to be clarified, updated, or rectified..."
              className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-400"
            />
            {sendBackModal.error && (
              <p className="text-[11px] text-rose-600 font-medium mt-1">{sendBackModal.error}</p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setSendBackModal(null)}
              className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmSendBack}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Confirm Send Back</span>
            </button>
          </div>
        </div>
      </div>
    );
  };

  const renderMakerRejectModal = () => {
    if (!makerRejectModal) return null;
    return (
      <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full p-6 space-y-4">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
              <XCircle className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-900">Reject Agreement Request</h4>
              <p className="text-xs text-slate-500 mt-0.5">
                {makerRejectModal.stageLabel} · Enter remarks to reject and close this request.
              </p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Rejection Remarks *
            </label>
            <textarea
              rows={3}
              value={makerRejectModal.reason}
              onChange={(e) =>
                setMakerRejectModal({
                  ...makerRejectModal,
                  reason: e.target.value,
                  error: undefined,
                })
              }
              placeholder="Specify reason for rejecting this request..."
              className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-400"
            />
            {makerRejectModal.error && (
              <p className="text-[11px] text-rose-600 font-medium mt-1">{makerRejectModal.error}</p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setMakerRejectModal(null)}
              className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmMakerReject}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
            >
              <XCircle className="w-3.5 h-3.5" />
              <span>Confirm Reject</span>
            </button>
          </div>
        </div>
      </div>
    );
  };

  // =========================================================================
  // STEP 2A CLEAN MODAL HANDLERS (ID CHECK, DOCUMENT, RCU, TARIFF, EXTRA CHARGE)
  // =========================================================================
  const handleSubmitAddIdCheckModal = () => {
    const resolvedName =
      addVerIdType === '__OTHER__' ? addVerCustomIdType.trim() : addVerIdType.trim();
    if (!resolvedName || !addVerIdNumber.trim()) {
      handleAddAdditionalVerificationId();
      return;
    }
    handleAddAdditionalVerificationId();
    setIsAddIdCheckModalOpen(false);
  };

  const openAddDocModal = () => {
    if (!draftReq) return;
    const activeItems = effectiveChecklistMaster.filter((m) => m.isActive);
    const mapped = activeItems.filter(
      (m) =>
        !m.applicableAgencyTypes ||
        m.applicableAgencyTypes.length === 0 ||
        m.applicableAgencyTypes.includes('ALL') ||
        m.applicableAgencyTypes.includes(draftReq.agencyType)
    );
    setDocFormModal({
      mode: 'ADD',
      masterItemId: mapped[0]?.id || activeItems[0]?.id || '__CUSTOM__',
      customName: '',
      documentNumber: '',
      fileName: '',
      uploadDate: todayIso(),
      status: 'PENDING',
    });
  };

  const openEditDocModal = (doc: AgreementWorkflowDraftDoc) => {
    setDocFormModal({
      mode: 'EDIT',
      docId: doc.id,
      docName: doc.docName,
      masterItemId: doc.masterItemId || '__CUSTOM__',
      customName: doc.docName,
      documentNumber: doc.documentNumber || '',
      fileName: doc.fileName || '',
      uploadDate: doc.uploadDate || todayIso(),
      status: doc.status,
    });
  };

  const handleSaveDocFormModal = () => {
    if (!draftReq || !docFormModal) return;
    if (docFormModal.mode === 'EDIT' && docFormModal.docId) {
      handleUpdateDraftDocument(docFormModal.docId, {
        documentNumber: docFormModal.documentNumber.trim(),
        fileName: docFormModal.fileName.trim(),
        uploadDate: docFormModal.uploadDate || todayIso(),
        status: docFormModal.status,
      });
      setDocFormModal(null);
      return;
    }

    const activeItems = effectiveChecklistMaster.filter((m) => m.isActive);
    const matchedMaster = activeItems.find((m) => m.id === docFormModal.masterItemId);
    const resolvedDocName =
      docFormModal.masterItemId === '__CUSTOM__'
        ? docFormModal.customName.trim()
        : matchedMaster?.docName || '';
    if (!resolvedDocName) {
      setDocFormModal({
        ...docFormModal,
        error: 'Please select a document or enter a custom document name.',
      });
      return;
    }

    const currentDocs = buildDraftDocumentsFromMaster(
      effectiveChecklistMaster,
      draftReq.agencyType,
      draftReq.draftFinal.draftDocuments || []
    );
    const hasFile = Boolean(docFormModal.fileName.trim());
    const finalStatus =
      docFormModal.status !== 'PENDING'
        ? docFormModal.status
        : hasFile
        ? 'COLLECTED'
        : 'PENDING';
    const newDoc: AgreementWorkflowDraftDoc = {
      id: `ADD-DOC-${Date.now()}`,
      masterItemId: matchedMaster?.id,
      docName: resolvedDocName,
      category: matchedMaster?.category || 'OTHER',
      mandatory: false,
      isAdditional: true,
      documentNumber: docFormModal.documentNumber.trim(),
      fileName: docFormModal.fileName.trim(),
      uploadDate: hasFile || finalStatus !== 'PENDING' ? docFormModal.uploadDate || todayIso() : undefined,
      status: finalStatus,
      collectedBy:
        hasFile || finalStatus !== 'PENDING'
          ? currentUser?.name || 'Verification Officer'
          : undefined,
      collectedAt: hasFile || finalStatus !== 'PENDING' ? formatNow() : undefined,
    };
    setDraftReq({
      ...draftReq,
      draftFinal: {
        ...draftReq.draftFinal,
        draftDocuments: [...currentDocs, newDoc],
      },
    });
    setDocFormModal(null);
  };

  const openRcuFormModal = () => {
    if (!draftReq) return;
    const currentRcu = deriveRcuDetailsFromWorkflow(draftReq);
    setRcuFormModal({
      rcuRefNumber: currentRcu.rcuRefNumber || '',
      rcuAgencyName: currentRcu.rcuAgencyName || 'MyBank RCU Screening Hub',
      reportStatus: currentRcu.reportStatus || 'PENDING',
      reportFileName: currentRcu.reportFileName || '',
      remarks: currentRcu.remarks || '',
    });
  };

  const handleSaveRcuFormModal = () => {
    if (!draftReq || !rcuFormModal) return;
    if (
      (rcuFormModal.reportStatus === 'POSITIVE' ||
        rcuFormModal.reportStatus === 'REFER' ||
        rcuFormModal.reportStatus === 'NEGATIVE') &&
      !rcuFormModal.reportFileName.trim()
    ) {
      setRcuFormModal({
        ...rcuFormModal,
        error: 'Please upload the RCU report file before saving this report status.',
      });
      return;
    }
    const currentRcu = deriveRcuDetailsFromWorkflow(draftReq);
    const now = formatNow();
    const actor = currentUser?.name || 'Verification Officer';
    const savedRcu: AgreementWorkflowRcuDetails = {
      ...currentRcu,
      rcuRefNumber:
        rcuFormModal.rcuRefNumber.trim() ||
        `RCU-${new Date().getFullYear()}-${String(Math.floor(1000 + Math.random() * 8999))}`,
      rcuAgencyName: rcuFormModal.rcuAgencyName.trim() || 'Internal RCU Desk',
      reportStatus: rcuFormModal.reportStatus,
      reportFileName: rcuFormModal.reportFileName.trim(),
      remarks: rcuFormModal.remarks.trim(),
      reportSavedAt: now,
      reportSavedBy: actor,
    };
    const currentChecks = buildVerificationItemsFromConfig(effectiveVerificationConfigs, draftReq);
    const updated: AgencyAgreementWorkflowRequest = {
      ...draftReq,
      verificationDetails: {
        ...(draftReq.verificationDetails || {}),
        checks: currentChecks,
        rcuDetails: savedRcu,
      },
    };
    commitUpdate(
      updated,
      'VERIFICATION',
      `RCU Report Saved (${savedRcu.reportStatus}${savedRcu.reportFileName ? ` · ${savedRcu.reportFileName}` : ''})`,
      'SAVED',
      savedRcu.remarks || `RCU screening report (${savedRcu.rcuRefNumber}) saved with status ${savedRcu.reportStatus}.`,
      `RCU report saved (${savedRcu.reportStatus}) for ${draftReq.requestId}.`
    );
    setRcuFormModal(null);
  };

  const renderStep2FormModals = () => {
    if (!draftReq) return null;
    const activeMasterItems = effectiveChecklistMaster.filter((m) => m.isActive);
    const mappedDocItems = activeMasterItems.filter(
      (m) =>
        !m.applicableAgencyTypes ||
        m.applicableAgencyTypes.length === 0 ||
        m.applicableAgencyTypes.includes('ALL') ||
        m.applicableAgencyTypes.includes(draftReq.agencyType)
    );
    const otherDocItems = activeMasterItems.filter(
      (m) => !mappedDocItems.some((mi) => mi.id === m.id)
    );

    return (
      <>
        {/* 1. Add Identification Check Modal */}
        {isAddIdCheckModalOpen && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl border border-slate-200 shadow-xl max-w-md w-full overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-semibold text-slate-900">Add Identification Check</h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Add a supplementary license or statutory verification item.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAddIdCheckModalOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-5 space-y-3.5 text-xs">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Identification Type *</label>
                  <select
                    value={addVerIdType}
                    onChange={(e) => setAddVerIdType(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
                  >
                    <option value="Shop & Establishment License">Shop &amp; Establishment License</option>
                    <option value="Trade License">Trade License</option>
                    <option value="IBBI Valuation Registration">IBBI Valuation Registration</option>
                    <option value="PASARA Security License">PASARA Security License</option>
                    <option value="IEC (Import Export Code)">IEC (Import Export Code)</option>
                    <option value="Professional Tax Registration">Professional Tax Registration</option>
                    <option value="ISO Certification">ISO Certification</option>
                    <option value="TAN (Tax Deduction Account No)">TAN (Tax Deduction Account No)</option>
                    <option value="__OTHER__">Other (Custom Type)...</option>
                  </select>
                </div>
                {addVerIdType === '__OTHER__' && (
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">Custom Type Name *</label>
                    <input
                      type="text"
                      value={addVerCustomIdType}
                      onChange={(e) => setAddVerCustomIdType(e.target.value)}
                      placeholder="e.g., RERA Empanelment Certificate"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
                    />
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">ID / Registration No. *</label>
                    <input
                      type="text"
                      value={addVerIdNumber}
                      onChange={(e) => setAddVerIdNumber(e.target.value.toUpperCase())}
                      placeholder="e.g., MH/MUM/2026/001"
                      className="w-full px-3 py-2 font-mono uppercase bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">Verification Mode</label>
                    <select
                      value={addVerMode}
                      onChange={(e) => setAddVerMode(e.target.value as 'API' | 'MANUAL')}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
                    >
                      <option value="API">API Validation</option>
                      <option value="MANUAL">Manual Review</option>
                    </select>
                  </div>
                </div>
              </div>
              <div className="px-5 py-3.5 border-t border-slate-100 bg-slate-50/50 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddIdCheckModalOpen(false)}
                  className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSubmitAddIdCheckModal}
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
                >
                  Add Check
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 2. Add / Update Checklist Document Modal */}
        {docFormModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl border border-slate-200 shadow-xl max-w-md w-full overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-semibold text-slate-900">
                    {docFormModal.mode === 'EDIT' ? 'Update Document' : 'Add Checklist Document'}
                  </h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {docFormModal.mode === 'EDIT'
                      ? docFormModal.docName
                      : 'Select from checklist master or attach a custom document.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDocFormModal(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-5 space-y-3.5 text-xs">
                {docFormModal.mode === 'ADD' && (
                  <>
                    <div>
                      <label className="block font-medium text-slate-700 mb-1">Document *</label>
                      <select
                        value={docFormModal.masterItemId}
                        onChange={(e) =>
                          setDocFormModal({ ...docFormModal, masterItemId: e.target.value, error: undefined })
                        }
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
                      >
                        {mappedDocItems.length > 0 && (
                          <optgroup label={`Checklist (${draftReq.agencyTypeName || draftReq.agencyType})`}>
                            {mappedDocItems.map((m) => (
                              <option key={m.id} value={m.id}>
                                {m.docName}
                              </option>
                            ))}
                          </optgroup>
                        )}
                        {otherDocItems.length > 0 && (
                          <optgroup label="Other Configured Checklist Items">
                            {otherDocItems.map((m) => (
                              <option key={m.id} value={m.id}>
                                {m.docName}
                              </option>
                            ))}
                          </optgroup>
                        )}
                        <option value="__CUSTOM__">Other / Custom Document...</option>
                      </select>
                    </div>
                    {docFormModal.masterItemId === '__CUSTOM__' && (
                      <div>
                        <label className="block font-medium text-slate-700 mb-1">Custom Document Name *</label>
                        <input
                          type="text"
                          value={docFormModal.customName}
                          onChange={(e) =>
                            setDocFormModal({ ...docFormModal, customName: e.target.value, error: undefined })
                          }
                          placeholder="e.g., Board Resolution Copy"
                          className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
                        />
                      </div>
                    )}
                  </>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">Reference No</label>
                    <input
                      type="text"
                      value={docFormModal.documentNumber}
                      onChange={(e) =>
                        setDocFormModal({ ...docFormModal, documentNumber: e.target.value })
                      }
                      placeholder="Optional ref no"
                      className="w-full px-3 py-2 font-mono bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">Upload Date</label>
                    <input
                      type="date"
                      value={docFormModal.uploadDate}
                      onChange={(e) =>
                        setDocFormModal({ ...docFormModal, uploadDate: e.target.value })
                      }
                      className="w-full px-3 py-2 font-mono tabular-nums bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1">Attachment</label>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-slate-700 truncate">
                      {docFormModal.fileName || <span className="text-slate-400">No file selected</span>}
                    </div>
                    <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-medium cursor-pointer shrink-0">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{docFormModal.fileName ? 'Replace' : 'Upload'}</span>
                      <input
                        type="file"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) {
                            setDocFormModal({
                              ...docFormModal,
                              fileName: f.name,
                              uploadDate: docFormModal.uploadDate || todayIso(),
                              status: docFormModal.status === 'PENDING' ? 'COLLECTED' : docFormModal.status,
                            });
                          }
                        }}
                      />
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1">Status</label>
                  <select
                    value={docFormModal.status}
                    onChange={(e) =>
                      setDocFormModal({
                        ...docFormModal,
                        status: e.target.value as AgreementWorkflowDraftDoc['status'],
                      })
                    }
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
                  >
                    <option value="PENDING">Pending</option>
                    <option value="COLLECTED">Collected</option>
                    <option value="VERIFIED">Verified</option>
                  </select>
                </div>

                {docFormModal.error && (
                  <p className="text-[11px] font-medium text-rose-600">{docFormModal.error}</p>
                )}
              </div>
              <div className="px-5 py-3.5 border-t border-slate-100 bg-slate-50/50 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setDocFormModal(null)}
                  className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveDocFormModal}
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
                >
                  {docFormModal.mode === 'EDIT' ? 'Save Changes' : 'Add Document'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 3. RCU Screening Report Modal */}
        {rcuFormModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl border border-slate-200 shadow-xl max-w-lg w-full overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-semibold text-slate-900">RCU Screening Report</h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Update Risk Containment Unit verification status, report file, and observations.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setRcuFormModal(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-5 space-y-3.5 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">RCU Reference No</label>
                    <input
                      type="text"
                      value={rcuFormModal.rcuRefNumber}
                      onChange={(e) =>
                        setRcuFormModal({ ...rcuFormModal, rcuRefNumber: e.target.value.toUpperCase() })
                      }
                      placeholder="RCU-2026-XXXX"
                      className="w-full px-3 py-2 font-mono bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">RCU Agency / Desk</label>
                    <input
                      type="text"
                      value={rcuFormModal.rcuAgencyName}
                      onChange={(e) =>
                        setRcuFormModal({ ...rcuFormModal, rcuAgencyName: e.target.value })
                      }
                      placeholder="Internal RCU Desk"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">Report Status *</label>
                    <select
                      value={rcuFormModal.reportStatus}
                      onChange={(e) =>
                        setRcuFormModal({
                          ...rcuFormModal,
                          reportStatus: e.target.value as AgreementWorkflowRcuDetails['reportStatus'],
                          error: undefined,
                        })
                      }
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg font-medium focus:outline-hidden focus:border-blue-500"
                    >
                      <option value="PENDING">Pending</option>
                      <option value="INITIATED">Initiated</option>
                      <option value="POSITIVE">Positive / Clear</option>
                      <option value="REFER">Refer / Conditional</option>
                      <option value="NEGATIVE">Negative / Adverse</option>
                      <option value="WAIVED">Waived</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">RCU Report File</label>
                    <div className="flex items-center gap-1.5">
                      <div className="flex-1 min-w-0 px-2.5 py-2 rounded-lg bg-slate-50 border border-slate-200 text-slate-700 truncate">
                        {rcuFormModal.reportFileName || <span className="text-slate-400">No file</span>}
                      </div>
                      <label className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-medium cursor-pointer shrink-0">
                        <Upload className="w-3.5 h-3.5" />
                        <input
                          type="file"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) {
                              setRcuFormModal({
                                ...rcuFormModal,
                                reportFileName: f.name,
                                error: undefined,
                              });
                            }
                          }}
                        />
                      </label>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1">Screening Observations</label>
                  <textarea
                    rows={3}
                    value={rcuFormModal.remarks}
                    onChange={(e) => setRcuFormModal({ ...rcuFormModal, remarks: e.target.value })}
                    placeholder="Field visit findings, document authenticity checks, or exception remarks..."
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
                  />
                </div>

                {rcuFormModal.error && (
                  <p className="text-[11px] font-medium text-rose-600">{rcuFormModal.error}</p>
                )}
              </div>
              <div className="px-5 py-3.5 border-t border-slate-100 bg-slate-50/50 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRcuFormModal(null)}
                  className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveRcuFormModal}
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
                >
                  Save RCU Report
                </button>
              </div>
            </div>
          </div>
        )}
      </>
    );
  };

  // Helper badge styling for stages
  const getStageBadgeClass = (stage: AgencyAgreementWorkflowStage, status: string) => {
    if (status === 'REJECTED') return 'bg-rose-50 text-rose-700 border-rose-200';
    switch (normalizeWorkflowStage(stage)) {
      case 'REQUEST_GENERATION':
        return 'bg-slate-100 text-slate-700 border-slate-200';
      case 'CIBIL_INITIATION':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'NCM_APPROVAL':
      case 'COMMITTEE_APPROVAL':
        return 'bg-indigo-50 text-indigo-700 border-indigo-200';
      case 'VERIFICATION':
        return 'bg-teal-50 text-teal-700 border-teal-200';
      case 'LEGAL_CONCURRENCE':
        return 'bg-purple-50 text-purple-700 border-purple-200';
      case 'DRAFT_FINAL':
        return 'bg-cyan-50 text-cyan-700 border-cyan-200';
      case 'EXECUTION':
        return 'bg-orange-50 text-orange-700 border-orange-200';
      case 'LEGAL_REVIEW':
        return 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200';
      case 'AGREEMENT_CREATED':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  // Reusable RBAC Role-Gate Banner (Compact & Minimal)
  const renderRoleGateBanner = (
    stageTitle: string,
    requiredRoleText: string,
    suggestedPersonaHint: string
  ) => (
    <div className="rounded-lg border border-amber-200/90 bg-amber-50/50 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="flex items-start gap-2.5 min-w-0">
        <Lock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
        <div className="text-xs leading-relaxed">
          <div className="font-semibold text-amber-950">
            View only &middot; <span className="font-normal text-amber-900">Your role:</span>{' '}
            <span className="font-mono text-[11px]">{currentUser?.role || 'UNKNOWN'}</span>
          </div>
          <p className="text-amber-900/90 mt-0.5">
            <span className="font-medium">{stageTitle}</span> requires{' '}
            <span className="font-medium">{requiredRoleText}</span>. {suggestedPersonaHint}
          </p>
        </div>
      </div>
      {onSwitchUser && (
        <button
          type="button"
          onClick={onSwitchUser}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-300 bg-white hover:bg-amber-50 text-amber-900 text-xs font-medium shrink-0 whitespace-nowrap transition-colors cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Switch Persona</span>
        </button>
      )}
    </div>
  );

  // Reusable Branch Selector for Create / Stage 1 / Execution
  const renderBranchMultiSelect = (disabled = false) => {
    if (!draftReq) return null;
    const q = branchSearch.trim().toLowerCase();
    const list = activeBranches.filter(
      (b) =>
        !q ||
        b.branchName.toLowerCase().includes(q) ||
        b.branchCode.toLowerCase().includes(q) ||
        (b.city || '').toLowerCase().includes(q)
    );
    return (
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-medium text-slate-700 flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-slate-400" />
            <span>Service Branches</span>
            <span className="text-slate-400 tabular-nums">
              ({draftReq.serviceBranchCodes.length} selected)
            </span>
          </div>
          {!disabled && (
            <div className="relative w-56">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
              <input
                type="text"
                value={branchSearch}
                onChange={(e) => setBranchSearch(e.target.value)}
                placeholder="Filter branches..."
                className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
              />
            </div>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-44 overflow-y-auto custom-scrollbar pr-1">
          {list.map((b) => {
            const selected = draftReq.serviceBranchCodes.includes(b.branchCode);
            return (
              <button
                key={b.branchCode}
                type="button"
                disabled={disabled}
                onClick={() => handleToggleServiceBranch(b.branchCode)}
                className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg border text-left text-xs transition-colors ${
                  selected
                    ? 'bg-blue-50/70 border-blue-300 text-blue-950 font-medium'
                    : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                } ${disabled ? 'opacity-70 cursor-default' : 'cursor-pointer'}`}
              >
                <div className="truncate">
                  <div className="truncate">{b.branchName}</div>
                  <div className="text-[11px] font-mono text-slate-400">{b.branchCode}</div>
                </div>
                {selected && <Check className="w-3.5 h-3.5 text-blue-600 shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  // =========================================================================
  // REUSABLE MODALS: AUDIT TRAIL MODAL & CONFIGURABLE DRAFT CHECKLIST MODAL
  // =========================================================================
  const renderAuditTrailModal = () => {
    if (!auditModalRequest) return null;
    const history = [...(auditModalRequest.stageHistory || [])].reverse();
    const currentMeta = getWorkflowStageMeta(auditModalRequest.currentStage);

    return (
      <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
                <History className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-sm font-bold text-slate-900">Execution Audit Trail</h3>
                  <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                    {auditModalRequest.requestId}
                  </span>
                  <span
                    className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${getStageBadgeClass(
                      auditModalRequest.currentStage,
                      auditModalRequest.workflowStatus
                    )}`}
                  >
                    {currentMeta.stepNumber}. {currentMeta.label}
                  </span>
                </div>
                <p className="text-xs text-slate-500 truncate mt-0.5">
                  {auditModalRequest.agencyName} • {history.length} recorded event(s)
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setAuditModalRequest(null)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 transition-colors cursor-pointer"
              title="Close Audit Trail"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-5 overflow-y-auto custom-scrollbar space-y-3 flex-1">
            {history.length === 0 ? (
              <div className="text-center py-10 text-xs text-slate-500">
                No audit events logged for this request yet.
              </div>
            ) : (
              history.map((log, index) => {
                const stMeta = getWorkflowStageMeta(log.stage);
                const decisionBadge =
                  log.decision === 'APPROVED' || log.decision === 'CREATED'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : log.decision === 'REJECTED'
                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                    : log.decision === 'SENT_BACK'
                    ? 'bg-amber-50 text-amber-700 border-amber-200'
                    : 'bg-blue-50 text-blue-700 border-blue-200';
                return (
                  <div
                    key={log.id || `${log.timestamp}-${index}`}
                    className="relative pl-6 pb-3 last:pb-0 border-l-2 border-slate-200 ml-2"
                  >
                    <span className="w-3 h-3 rounded-full bg-blue-600 ring-4 ring-white border border-blue-200 absolute -left-[7px] top-1" />
                    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700">
                            {stMeta.stepNumber}. {stMeta.label}
                          </span>
                          {log.decision && (
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded border ${decisionBadge}`}
                            >
                              {log.decision.replace(/_/g, ' ')}
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] font-mono text-slate-500">{log.timestamp}</span>
                      </div>
                      <div className="text-xs font-bold text-slate-900 mt-1.5">{log.action}</div>
                      {log.remarks && (
                        <p className="text-xs text-slate-600 mt-1 leading-relaxed">{log.remarks}</p>
                      )}
                      <div className="text-[11px] text-slate-500 mt-2 flex items-center gap-1.5">
                        <UserCheck className="w-3.5 h-3.5 text-slate-400" />
                        <span>
                          By <strong className="text-slate-700">{log.actor}</strong> ({log.actorRole})
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
            <span className="text-[11px] text-slate-500">
              Chronological stage governance trail (latest first)
            </span>
            <button
              type="button"
              onClick={() => setAuditModalRequest(null)}
              className="px-4 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    );
  };

  const renderChecklistConfigModal = () => {
    if (!isChecklistConfigOpen) return null;
    return (
      <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-4xl max-h-[88vh] flex flex-col overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-cyan-600 text-white flex items-center justify-center">
                <Settings className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Configure Verification Document Checklist Master
                </h3>
                <p className="text-xs text-slate-500">
                  Add, edit, or toggle mandatory documents collected during Due Diligence
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsChecklistConfigOpen(false)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-5 overflow-y-auto custom-scrollbar space-y-5 flex-1">
            {/* Add / Edit Form */}
            <div className="rounded-xl border border-cyan-200 bg-cyan-50/40 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-xs font-bold text-cyan-900 uppercase tracking-wider">
                  {editingMasterItemId ? 'Edit Checklist Item' : 'Add New Checklist Document'}
                </div>
                {editingMasterItemId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingMasterItemId(null);
                      setCfgDocName('');
                      setCfgDescription('');
                      setCfgCategory('LEGAL_MSA');
                      setCfgMandatory(true);
                      setCfgAgencyTypes(['ALL']);
                    }}
                    className="text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="md:col-span-2">
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Document Name *
                  </label>
                  <input
                    type="text"
                    value={cfgDocName}
                    onChange={(e) => setCfgDocName(e.target.value)}
                    placeholder="e.g., Signed SLA & Penalty Schedule Annexure"
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Category
                  </label>
                  <select
                    value={cfgCategory}
                    onChange={(e) =>
                      setCfgCategory(
                        e.target.value as AgreementDraftChecklistMasterItem['category']
                      )
                    }
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-cyan-500"
                  >
                    {DRAFT_DOC_CATEGORIES.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
                <div className="md:col-span-2">
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Description / Verification Guidance
                  </label>
                  <input
                    type="text"
                    value={cfgDescription}
                    onChange={(e) => setCfgDescription(e.target.value)}
                    placeholder="Short verification guidance shown to Contracts & Ops"
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-cyan-500"
                  />
                </div>
                <label className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={cfgMandatory}
                    onChange={(e) => setCfgMandatory(e.target.checked)}
                    className="rounded border-slate-300 text-cyan-600 focus:ring-cyan-500"
                  />
                  <span>Mandatory before Execution</span>
                </label>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1.5">
                  Applicable Agency Types
                </label>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleToggleCfgAgencyType('ALL')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                      cfgAgencyTypes.includes('ALL')
                        ? 'bg-cyan-600 text-white border-cyan-600'
                        : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    All Agency Types
                  </button>
                  {activeAgencyTypes.map((at) => {
                    const active =
                      !cfgAgencyTypes.includes('ALL') && cfgAgencyTypes.includes(at.typeCode);
                    return (
                      <button
                        key={at.typeCode}
                        type="button"
                        onClick={() => handleToggleCfgAgencyType(at.typeCode)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                          active
                            ? 'bg-cyan-600 text-white border-cyan-600'
                            : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        {at.typeName} ({at.typeCode})
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleAddOrUpdateMasterChecklistItem}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{editingMasterItemId ? 'Update Item' : 'Add to Checklist Master'}</span>
                </button>
              </div>
            </div>

            {/* Existing Checklist Items Table */}
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                      <th className="py-2.5 px-3">Document &amp; Category</th>
                      <th className="py-2.5 px-3">Agency Scope</th>
                      <th className="py-2.5 px-3 text-center">Mandatory</th>
                      <th className="py-2.5 px-3 text-center">Active</th>
                      <th className="py-2.5 px-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {workingChecklistMaster.map((item) => {
                      const catMeta = getCategoryMeta(item.category);
                      return (
                        <tr
                          key={item.id}
                          className={item.isActive ? 'bg-white' : 'bg-slate-50/70 opacity-65'}
                        >
                          <td className="py-2.5 px-3">
                            <div className="font-semibold text-slate-900">{item.docName}</div>
                            <div className="flex items-center gap-2 mt-1 flex-wrap">
                              <span
                                className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border ${catMeta.badgeClass}`}
                              >
                                {catMeta.label}
                              </span>
                              {item.description && (
                                <span className="text-[11px] text-slate-500">{item.description}</span>
                              )}
                            </div>
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="flex flex-wrap gap-1">
                              {(item.applicableAgencyTypes || ['ALL']).map((code) => (
                                <span
                                  key={code}
                                  className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200"
                                >
                                  {code}
                                </span>
                              ))}
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <button
                              type="button"
                              onClick={() =>
                                setWorkingChecklistMaster((prev) =>
                                  prev.map((m) =>
                                    m.id === item.id ? { ...m, mandatory: !m.mandatory } : m
                                  )
                                )
                              }
                              className={`px-2 py-0.5 rounded text-[10px] font-bold border cursor-pointer ${
                                item.mandatory
                                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                                  : 'bg-slate-100 text-slate-600 border-slate-200'
                              }`}
                            >
                              {item.mandatory ? 'Mandatory' : 'Optional'}
                            </button>
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <button
                              type="button"
                              onClick={() =>
                                setWorkingChecklistMaster((prev) =>
                                  prev.map((m) =>
                                    m.id === item.id ? { ...m, isActive: !m.isActive } : m
                                  )
                                )
                              }
                              className={`px-2 py-0.5 rounded text-[10px] font-bold border cursor-pointer ${
                                item.isActive
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : 'bg-slate-100 text-slate-500 border-slate-200'
                              }`}
                            >
                              {item.isActive ? 'Active' : 'Disabled'}
                            </button>
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleEditMasterChecklistItem(item)}
                                className="p-1.5 rounded-lg text-slate-500 hover:text-blue-700 hover:bg-blue-50 cursor-pointer"
                                title="Edit item"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setWorkingChecklistMaster((prev) =>
                                    prev.filter((m) => m.id !== item.id)
                                  )
                                }
                                className="p-1.5 rounded-lg text-slate-500 hover:text-rose-700 hover:bg-rose-50 cursor-pointer"
                                title="Remove item"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
            <span className="text-xs text-slate-500">
              {workingChecklistMaster.filter((i) => i.isActive).length} active document item(s) configured
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsChecklistConfigOpen(false)}
                className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveChecklistConfig}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-2xs cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Save Checklist Configuration</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // Reusable Row-Wise Identification Details Grid (Flat Hairline Section)
  const renderBasicAgencyKycSection = (disabled = false) => {
    if (!draftReq) return null;
    const rows = buildIdentificationRowsFromKyc(draftReq.kycDetails);

    return (
      <div className="pt-6 border-t border-slate-100 space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h4 className="text-sm font-semibold text-slate-900">
            Identification Details (POI / POA)
          </h4>
          <span className="text-xs text-slate-500">
            API validations (PAN, GST, UDYAM, ITR &amp; RCU) run during Due Diligence
          </span>
        </div>

        <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs min-w-[720px]">
              <thead>
                <tr className="bg-slate-50/70 border-b border-slate-200 text-[11px] font-medium text-slate-500">
                  <th className="py-2.5 px-3 w-40">Category</th>
                  <th className="py-2.5 px-3 w-60">Document Type *</th>
                  <th className="py-2.5 px-3 w-52">Identification / Ref No. *</th>
                  <th className="py-2.5 px-3">Attachment</th>
                  {!disabled && <th className="py-2.5 px-3 w-16 text-right">Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/40">
                    <td className="py-2 px-3">
                      <select
                        disabled={disabled}
                        value={row.purpose}
                        onChange={(e) =>
                          handleUpdateIdentificationRow(row.id, {
                            purpose: e.target.value as AgencyIdentificationItem['purpose'],
                          })
                        }
                        className="w-full px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-lg disabled:bg-slate-50 disabled:text-slate-600 focus:outline-hidden focus:border-blue-500"
                      >
                        {IDENTIFICATION_PURPOSE_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-2 px-3">
                      <select
                        disabled={disabled}
                        value={
                          IDENTIFICATION_DOC_TYPES.includes(row.docType) ? row.docType : row.docType
                        }
                        onChange={(e) =>
                          handleUpdateIdentificationRow(row.id, { docType: e.target.value })
                        }
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg disabled:bg-slate-50 disabled:text-slate-600 focus:outline-hidden focus:border-blue-500"
                      >
                        {!IDENTIFICATION_DOC_TYPES.includes(row.docType) && (
                          <option value={row.docType}>{row.docType}</option>
                        )}
                        {IDENTIFICATION_DOC_TYPES.map((dt) => (
                          <option key={dt} value={dt}>
                            {dt}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-2 px-3">
                      <input
                        disabled={disabled}
                        type="text"
                        value={row.idNumber || ''}
                        onChange={(e) =>
                          handleUpdateIdentificationRow(row.id, {
                            idNumber: e.target.value.toUpperCase(),
                          })
                        }
                        placeholder={
                          row.purpose === 'POI'
                            ? 'AABCC8412K'
                            : row.purpose === 'POA'
                            ? '27AABCC8412K1Z5'
                            : 'Enter ID / Reg No.'
                        }
                        className="w-full px-2.5 py-1.5 text-xs font-mono uppercase bg-white border border-slate-200 rounded-lg disabled:bg-slate-50 disabled:text-slate-600 focus:outline-hidden focus:border-blue-500"
                      />
                    </td>
                    <td className="py-2 px-3">
                      <div className="flex items-center gap-1.5">
                        <input
                          disabled={disabled}
                          type="text"
                          value={row.fileName || ''}
                          onChange={(e) =>
                            handleUpdateIdentificationRow(row.id, { fileName: e.target.value })
                          }
                          placeholder="document.pdf"
                          className="flex-1 min-w-0 px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg disabled:bg-slate-50 disabled:text-slate-600 focus:outline-hidden focus:border-blue-500"
                        />
                        {!disabled && (
                          <label
                            className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-500 hover:text-slate-800 cursor-pointer shrink-0 transition-colors"
                            title="Upload document"
                          >
                            <Upload className="w-3.5 h-3.5" />
                            <input
                              type="file"
                              className="hidden"
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (f) {
                                  handleUpdateIdentificationRow(row.id, { fileName: f.name });
                                }
                              }}
                            />
                          </label>
                        )}
                      </div>
                    </td>
                    {!disabled && (
                      <td className="py-2 px-3 text-right">
                        {row.mandatory ? (
                          <span className="text-[11px] text-slate-400">Required</span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleDeleteIdentificationRow(row.id)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                            title="Remove identification row"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>

              {!disabled && (
                <tfoot>
                  <tr className="bg-slate-50/70 border-t border-slate-200">
                    <td className="py-2.5 px-3">
                      <select
                        value={newIdPurpose}
                        onChange={(e) =>
                          setNewIdPurpose(e.target.value as AgencyIdentificationItem['purpose'])
                        }
                        className="w-full px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
                      >
                        {IDENTIFICATION_PURPOSE_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="space-y-1.5">
                        <select
                          value={newIdDocType}
                          onChange={(e) => setNewIdDocType(e.target.value)}
                          className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
                        >
                          {IDENTIFICATION_DOC_TYPES.map((dt) => (
                            <option key={dt} value={dt}>
                              {dt}
                            </option>
                          ))}
                          <option value="__OTHER__">Other (Custom Type)</option>
                        </select>
                        {newIdDocType === '__OTHER__' && (
                          <input
                            type="text"
                            value={newIdCustomType}
                            onChange={(e) => setNewIdCustomType(e.target.value)}
                            placeholder="Specify document type"
                            className="w-full px-2.5 py-1.5 text-xs bg-white border border-blue-300 rounded-lg focus:outline-hidden focus:border-blue-500"
                          />
                        )}
                      </div>
                    </td>
                    <td className="py-2.5 px-3">
                      <input
                        type="text"
                        value={newIdNumber}
                        onChange={(e) => setNewIdNumber(e.target.value.toUpperCase())}
                        placeholder="ID / CIN / UDYAM No."
                        className="w-full px-2.5 py-1.5 text-xs font-mono uppercase bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
                      />
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={newIdFileName}
                          onChange={(e) => setNewIdFileName(e.target.value)}
                          placeholder="Attach file (optional)"
                          className="flex-1 min-w-0 px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
                        />
                        <label
                          className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-500 hover:text-slate-800 cursor-pointer shrink-0"
                          title="Upload document"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <input
                            type="file"
                            className="hidden"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) setNewIdFileName(f.name);
                            }}
                          />
                        </label>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <button
                        type="button"
                        onClick={handleAddIdentificationRow}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-xs font-medium cursor-pointer whitespace-nowrap"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add</span>
                      </button>
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>
      </div>
    );
  };

  // Reusable CIBIL Check section (Flat Hairline Section — Clean & Minimal)
  const renderCibilCheckSection = (disabled = false) => {
    if (!draftReq) return null;
    const cibil = draftReq.cibilDetails;
    return (
      <div className="pt-6 border-t border-slate-100 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div>
            <h4 className="text-sm font-semibold text-slate-900">
              CIBIL Commercial &amp; Caution Screening
            </h4>
            <p className="text-xs text-slate-500 mt-0.5">
              Bureau inquiry for Entity PAN{' '}
              <span className="font-mono font-medium text-slate-700">
                {draftReq.kycDetails.entityPan || 'Pending PAN'}
              </span>
            </p>
          </div>
          {!disabled && (
            <button
              type="button"
              onClick={handleSimulateCibilPull}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs font-medium shrink-0 whitespace-nowrap transition-colors cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 text-blue-600" />
              <span>Run CIBIL Pull</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              CIBIL Reference No *
            </label>
            <input
              disabled={disabled}
              type="text"
              value={cibil.cibilRefNumber}
              onChange={(e) =>
                setDraftReq({
                  ...draftReq,
                  cibilDetails: { ...cibil, cibilRefNumber: e.target.value },
                })
              }
              placeholder="CIBIL-COM-2026-XXXXX"
              className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg disabled:bg-slate-50 disabled:text-slate-600 focus:outline-hidden focus:border-blue-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Commercial CMR Rank *
            </label>
            <select
              disabled={disabled}
              value={cibil.commercialCmrRank}
              onChange={(e) =>
                setDraftReq({
                  ...draftReq,
                  cibilDetails: { ...cibil, commercialCmrRank: e.target.value },
                })
              }
              className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg disabled:bg-slate-50 disabled:text-slate-600 focus:outline-hidden focus:border-blue-500"
            >
              <option value="">Select CMR Rank</option>
              {CMR_RANKS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Principal CIBIL Score *
            </label>
            <input
              disabled={disabled}
              type="text"
              value={cibil.principalCibilScore}
              onChange={(e) =>
                setDraftReq({
                  ...draftReq,
                  cibilDetails: { ...cibil, principalCibilScore: e.target.value },
                })
              }
              placeholder="e.g., 785"
              className="w-full px-3 py-2 text-xs font-mono tabular-nums bg-white border border-slate-200 rounded-lg disabled:bg-slate-50 disabled:text-slate-600 focus:outline-hidden focus:border-blue-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              RBI Caution List
            </label>
            <select
              disabled={disabled}
              value={cibil.rbiCautionListStatus}
              onChange={(e) =>
                setDraftReq({
                  ...draftReq,
                  cibilDetails: { ...cibil, rbiCautionListStatus: e.target.value as any },
                })
              }
              className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg disabled:bg-slate-50 disabled:text-slate-600 focus:outline-hidden focus:border-blue-500"
            >
              <option value="PENDING">Pending</option>
              <option value="CLEAR">Clear (No Adverse Hit)</option>
              <option value="ADVERSE_FLAG">Adverse Flag Found</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              IBA Caution List
            </label>
            <select
              disabled={disabled}
              value={cibil.ibaCautionListStatus}
              onChange={(e) =>
                setDraftReq({
                  ...draftReq,
                  cibilDetails: { ...cibil, ibaCautionListStatus: e.target.value as any },
                })
              }
              className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg disabled:bg-slate-50 disabled:text-slate-600 focus:outline-hidden focus:border-blue-500"
            >
              <option value="PENDING">Pending</option>
              <option value="CLEAR">Clear (No Adverse Hit)</option>
              <option value="ADVERSE_FLAG">Adverse Flag Found</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Overall Bureau Outcome *
            </label>
            <select
              disabled={disabled}
              value={cibil.bureauOutcome}
              onChange={(e) =>
                setDraftReq({
                  ...draftReq,
                  cibilDetails: { ...cibil, bureauOutcome: e.target.value as any },
                })
              }
              className="w-full px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg disabled:bg-slate-50 disabled:text-slate-600 focus:outline-hidden focus:border-blue-500"
            >
              <option value="PENDING">Pending</option>
              <option value="FAVORABLE">Favorable — Clear Bureau Profile</option>
              <option value="CONDITIONAL">Conditional — Subject to Verification</option>
              <option value="ADVERSE">Adverse — Escalate</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          <input
            disabled={disabled}
            type="text"
            value={cibil.reportFileName || ''}
            onChange={(e) =>
              setDraftReq({
                ...draftReq,
                cibilDetails: { ...cibil, reportFileName: e.target.value },
              })
            }
            placeholder="CIBIL_Report.pdf"
            className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg disabled:bg-slate-50 disabled:text-slate-600 focus:outline-hidden focus:border-blue-500"
          />
          <input
            disabled={disabled}
            type="text"
            value={cibil.remarks || ''}
            onChange={(e) =>
              setDraftReq({
                ...draftReq,
                cibilDetails: { ...cibil, remarks: e.target.value },
              })
            }
            placeholder="Bureau screening remarks..."
            className="md:col-span-2 px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg disabled:bg-slate-50 disabled:text-slate-600 focus:outline-hidden focus:border-blue-500"
          />
        </div>
      </div>
    );
  };

  // Stage 1B: Role-Gated NCM Recommendation (Flat Hairline Section — Clean & Minimal)
  const renderNcmRecommendationSection = (
    disabled: boolean,
    context: 'CREATE' | 'STAGE1A' | 'STAGE1B' | 'COMPLETED'
  ) => {
    if (!draftReq) return null;
    const reco = draftReq.ncmRecommendation || {
      submittedForRecommendation: false,
      recommendedBy: '',
      recommendationStatus: 'PENDING' as const,
      suggestedMaxFeeCap: 15000,
      remarks: '',
    };
    const effectiveRecommendedBy =
      reco.recommendedBy || (!disabled && canActionNcm ? currentUser?.name || '' : '');

    const recoStatusText =
      reco.recommendationStatus === 'RECOMMENDED'
        ? 'Recommended'
        : reco.recommendationStatus === 'CONDITIONAL'
        ? 'Conditional'
        : reco.recommendationStatus === 'NOT_RECOMMENDED'
        ? 'Not Recommended'
        : context === 'STAGE1B'
        ? 'Awaiting NCM Review'
        : 'Pending Submission';

    const recoStatusColor =
      reco.recommendationStatus === 'RECOMMENDED'
        ? 'text-emerald-700'
        : reco.recommendationStatus === 'CONDITIONAL'
        ? 'text-amber-700'
        : reco.recommendationStatus === 'NOT_RECOMMENDED'
        ? 'text-rose-700'
        : context === 'STAGE1B'
        ? 'text-blue-700'
        : 'text-slate-500';

    return (
      <div className="pt-6 border-t border-slate-100 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h4 className="text-sm font-semibold text-slate-900">
                NCM Recommendation
              </h4>
              <span className="text-xs text-slate-400">&middot;</span>
              <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                <Lock className="w-3 h-3 text-slate-400" />
                <span>Authorized NCM Role</span>
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              {context === 'CREATE' || context === 'STAGE1A'
                ? 'Unlocked for the authorized NCM role once Initiation & CIBIL are submitted.'
                : context === 'STAGE1B'
                ? 'Review CIBIL outcome and record recommendation to proceed to Verification.'
                : 'Recorded NCM recommendation prior to Verification & Commercials.'}
            </p>
          </div>
          <span className={`text-xs font-semibold shrink-0 ${recoStatusColor}`}>
            {recoStatusText}
          </span>
        </div>

        {(context === 'CREATE' || context === 'STAGE1A') && disabled ? (
          <div className="px-3.5 py-3 rounded-lg bg-slate-50 border border-slate-200/80 flex items-center gap-2 text-xs text-slate-600">
            <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span>
              Actioned by <span className="font-medium text-slate-800">Authorized NCM / Credit Approver</span> after you submit Initiation &amp; CIBIL.
            </span>
          </div>
        ) : (
          <div className="space-y-3.5">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Recommendation Status *
                </label>
                <select
                  disabled={disabled}
                  value={reco.recommendationStatus}
                  onChange={(e) =>
                    setDraftReq({
                      ...draftReq,
                      ncmRecommendation: {
                        ...reco,
                        recommendedBy: effectiveRecommendedBy,
                        recommendationStatus: e.target.value as any,
                        recommendedAt: formatNow(),
                      },
                    })
                  }
                  className="w-full px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg disabled:bg-slate-50 disabled:text-slate-600 focus:outline-hidden focus:border-blue-500"
                >
                  <option value="PENDING">Pending NCM Recommendation</option>
                  <option value="RECOMMENDED">Recommended — Proceed to Verification</option>
                  <option value="CONDITIONAL">Conditional — Verify with Observations</option>
                  <option value="NOT_RECOMMENDED">Not Recommended — Reject</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Recommended By (NCM) *
                </label>
                <input
                  disabled={disabled}
                  type="text"
                  value={effectiveRecommendedBy}
                  onChange={(e) =>
                    setDraftReq({
                      ...draftReq,
                      ncmRecommendation: {
                        ...reco,
                        recommendedBy: e.target.value,
                      },
                    })
                  }
                  placeholder="e.g., Priya Nair"
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg disabled:bg-slate-50 disabled:text-slate-600 focus:outline-hidden focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Indicative Max Fee Cap (₹)
                </label>
                <input
                  disabled={disabled}
                  type="number"
                  value={reco.suggestedMaxFeeCap ?? ''}
                  onChange={(e) =>
                    setDraftReq({
                      ...draftReq,
                      ncmRecommendation: {
                        ...reco,
                        suggestedMaxFeeCap: Number(e.target.value) || 0,
                      },
                    })
                  }
                  placeholder="15000"
                  className="w-full px-3 py-2 text-xs font-mono tabular-nums bg-white border border-slate-200 rounded-lg disabled:bg-slate-50 disabled:text-slate-600 focus:outline-hidden focus:border-blue-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Recommendation Remarks
              </label>
              <input
                disabled={disabled}
                type="text"
                value={reco.remarks || ''}
                onChange={(e) =>
                  setDraftReq({
                    ...draftReq,
                    ncmRecommendation: {
                      ...reco,
                      recommendedBy: effectiveRecommendedBy,
                      remarks: e.target.value,
                    },
                  })
                }
                placeholder="Clean CIBIL CMR-2 & strong regional credentials; recommended for verification..."
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg disabled:bg-slate-50 disabled:text-slate-600 focus:outline-hidden focus:border-blue-500"
              />
            </div>
          </div>
        )}
      </div>
    );
  };

  // Configurable Post-NCM Verification & API Endpoints Modal
  const renderVerificationConfigModal = () => {
    if (!isVerificationConfigOpen) return null;
    return (
      <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-teal-600 text-white flex items-center justify-center">
                <Plug className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Configure Verification Checks &amp; API Endpoints
                </h3>
                <p className="text-xs text-slate-500">
                  Customize post-NCM KYC &amp; risk verifications (PAN, GST, UDYAM, ITR, RCU) and API integration settings
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsVerificationConfigOpen(false)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-5 overflow-y-auto custom-scrollbar space-y-5 flex-1">
            {/* Add / Edit Check & API Form */}
            <div className="rounded-xl border border-teal-200 bg-teal-50/40 p-4 space-y-3.5">
              <div className="flex items-center justify-between">
                <div className="text-xs font-bold text-teal-900 uppercase tracking-wider">
                  {editingVerConfigId ? 'Edit Verification Check & API' : 'Add Custom Verification Check / API'}
                </div>
                {editingVerConfigId && (
                  <button
                    type="button"
                    onClick={resetVerConfigForm}
                    className="text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Check Code *
                  </label>
                  <input
                    type="text"
                    value={verCode}
                    onChange={(e) => setVerCode(e.target.value.toUpperCase())}
                    placeholder="e.g., PAN, GST, UDYAM, ITR, RCU"
                    className="w-full px-3 py-2 text-xs font-mono uppercase bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-teal-500"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Check Display Name *
                  </label>
                  <input
                    type="text"
                    value={verName}
                    onChange={(e) => setVerName(e.target.value)}
                    placeholder="e.g., MCA Director & DIN Verification"
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-teal-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Category
                  </label>
                  <select
                    value={verCategory}
                    onChange={(e) =>
                      setVerCategory(e.target.value as AgreementVerificationCheckConfig['category'])
                    }
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-teal-500"
                  >
                    {VERIFICATION_CATEGORIES.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Execution Mode
                  </label>
                  <select
                    value={verMode}
                    onChange={(e) =>
                      setVerMode(
                        e.target.value as AgreementVerificationCheckConfig['executionMode']
                      )
                    }
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg"
                  >
                    <option value="API">Sync Validation API</option>
                    <option value="WORKFLOW_API">Async / Workflow API (RCU)</option>
                    <option value="MANUAL">Manual Verification</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Provider / Gateway
                  </label>
                  <input
                    type="text"
                    value={verProvider}
                    onChange={(e) => setVerProvider(e.target.value)}
                    placeholder="e.g., NSDL / Perfios / RCU Hub"
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    HTTP Method
                  </label>
                  <select
                    value={verMethod}
                    onChange={(e) => setVerMethod(e.target.value as 'POST' | 'GET')}
                    className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg"
                  >
                    <option value="POST">POST</option>
                    <option value="GET">GET</option>
                  </select>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    API Endpoint URL *
                  </label>
                  <input
                    type="text"
                    value={verEndpoint}
                    onChange={(e) => setVerEndpoint(e.target.value)}
                    placeholder="https://api.mybank.internal/kyc/v2/..."
                    className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Auth Mechanism
                  </label>
                  <select
                    value={verAuthType}
                    onChange={(e) =>
                      setVerAuthType(
                        e.target.value as AgreementVerificationCheckConfig['authType']
                      )
                    }
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg"
                  >
                    <option value="API_KEY">API Key Header</option>
                    <option value="BEARER_TOKEN">Bearer Token</option>
                    <option value="OAUTH2">OAuth 2.0 Client</option>
                    <option value="HMAC_SIGNATURE">HMAC Signature</option>
                    <option value="NONE">None / Internal</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Payload Source Field
                  </label>
                  <select
                    value={verSourceField}
                    onChange={(e) => setVerSourceField(e.target.value as any)}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg"
                  >
                    {PAYLOAD_SOURCE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Action Button Label
                  </label>
                  <input
                    type="text"
                    value={verActionLabel}
                    onChange={(e) => setVerActionLabel(e.target.value)}
                    placeholder="e.g., Validate PAN / Initiate RCU"
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Timeout (ms)
                  </label>
                  <input
                    type="number"
                    value={verTimeoutMs}
                    onChange={(e) => setVerTimeoutMs(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-center">
                <div className="md:col-span-2">
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Applicable Agency Types
                  </label>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleToggleVerAgencyType('ALL')}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                        verAgencyTypes.includes('ALL')
                          ? 'bg-teal-600 text-white border-teal-600'
                          : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      All Agency Types
                    </button>
                    {activeAgencyTypes.map((at) => {
                      const active =
                        !verAgencyTypes.includes('ALL') && verAgencyTypes.includes(at.typeCode);
                      return (
                        <button
                          key={at.typeCode}
                          type="button"
                          onClick={() => handleToggleVerAgencyType(at.typeCode)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                            active
                              ? 'bg-teal-600 text-white border-teal-600'
                              : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          {at.typeName}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <label className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer mt-4 md:mt-0">
                  <input
                    type="checkbox"
                    checked={verMandatory}
                    onChange={(e) => setVerMandatory(e.target.checked)}
                    className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                  />
                  <span>Mandatory before Legal</span>
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <input
                  type="text"
                  value={verDescription}
                  onChange={(e) => setVerDescription(e.target.value)}
                  placeholder="Optional verification description or SOP notes..."
                  className="flex-1 min-w-[240px] px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg"
                />
                <button
                  type="button"
                  onClick={handleAddOrUpdateVerConfigItem}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold cursor-pointer shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{editingVerConfigId ? 'Update Check & API' : 'Add Verification Check'}</span>
                </button>
              </div>
            </div>

            {/* Configured Verification Checks Table */}
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                      <th className="py-2.5 px-3">Check &amp; Mode</th>
                      <th className="py-2.5 px-3">API Endpoint &amp; Auth</th>
                      <th className="py-2.5 px-3 text-center">Mandatory</th>
                      <th className="py-2.5 px-3 text-center">Active</th>
                      <th className="py-2.5 px-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {workingVerConfigs.map((cfg) => {
                      const catMeta = getVerificationCategoryMeta(cfg.category);
                      return (
                        <tr
                          key={cfg.id}
                          className={cfg.isActive ? 'bg-white' : 'bg-slate-50/70 opacity-65'}
                        >
                          <td className="py-2.5 px-3">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-800 border border-slate-200">
                                {cfg.checkCode}
                              </span>
                              <span className="font-semibold text-slate-900">{cfg.checkName}</span>
                            </div>
                            <div className="flex items-center gap-2 mt-1 flex-wrap">
                              <span
                                className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border ${catMeta.badgeClass}`}
                              >
                                {catMeta.label}
                              </span>
                              <span className="text-[10px] text-slate-500">{cfg.providerName}</span>
                            </div>
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="font-mono text-[11px] text-slate-700 break-all">
                              <span className="font-bold text-teal-700 mr-1">{cfg.httpMethod}</span>
                              {cfg.apiEndpoint}
                            </div>
                            <div className="text-[10px] text-slate-500 mt-0.5 font-mono">
                              Auth: {cfg.authType} • Timeout: {cfg.timeoutMs}ms • Action: {cfg.actionLabel || cfg.checkCode}
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <button
                              type="button"
                              onClick={() =>
                                setWorkingVerConfigs((prev) =>
                                  prev.map((m) =>
                                    m.id === cfg.id ? { ...m, mandatory: !m.mandatory } : m
                                  )
                                )
                              }
                              className={`px-2 py-0.5 rounded text-[10px] font-bold border cursor-pointer ${
                                cfg.mandatory
                                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                                  : 'bg-slate-100 text-slate-600 border-slate-200'
                              }`}
                            >
                              {cfg.mandatory ? 'Mandatory' : 'Optional'}
                            </button>
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <button
                              type="button"
                              onClick={() =>
                                setWorkingVerConfigs((prev) =>
                                  prev.map((m) =>
                                    m.id === cfg.id ? { ...m, isActive: !m.isActive } : m
                                  )
                                )
                              }
                              className={`px-2 py-0.5 rounded text-[10px] font-bold border cursor-pointer ${
                                cfg.isActive
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : 'bg-slate-100 text-slate-500 border-slate-200'
                              }`}
                            >
                              {cfg.isActive ? 'Active' : 'Disabled'}
                            </button>
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleEditVerConfigItem(cfg)}
                                className="p-1.5 rounded-lg text-slate-500 hover:text-blue-700 hover:bg-blue-50 cursor-pointer"
                                title="Edit check & API"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setWorkingVerConfigs((prev) =>
                                    prev.filter((m) => m.id !== cfg.id)
                                  )
                                }
                                className="p-1.5 rounded-lg text-slate-500 hover:text-rose-700 hover:bg-rose-50 cursor-pointer"
                                title="Remove check"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
            <span className="text-xs text-slate-500">
              {workingVerConfigs.filter((i) => i.isActive).length} active verification check(s) configured
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsVerificationConfigOpen(false)}
                className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveVerificationConfig}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold shadow-2xs cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Save Verification APIs</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // Legal-Generated Execution Draft Copy Preview & Clause Editor Modal
  const renderDraftPreviewModal = (allowClauseEdit = false) => {
    if (!isDraftPreviewOpen || !draftReq) return null;
    const legal = draftReq.legalConcurrence;
    const draftText =
      legal.vettedDraftContent ||
      legal.standardMergedContent ||
      buildDraftAgreementDocumentText(draftReq, effectiveTemplates);
    const fileName =
      legal.generatedDraftCopyName ||
      draftReq.executionDetails.sourceDraftDocumentName ||
      draftReq.draftFinal.draftDocumentName ||
      `${draftReq.requestId}_MSA_Draft.txt`;
    const isDraftLocked = Boolean(legal.draftLocked);
    const hasDeviation = Boolean(legal.hasClauseDeviation);
    const canEditClausesInModal = allowClauseEdit && !isDraftLocked;

    const handleCopyDraft = () => {
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(draftText).catch(() => {});
      }
      setDraftCopied(true);
      window.setTimeout(() => setDraftCopied(false), 2000);
    };

    const handleDownloadDraft = () => {
      const blob = new Blob([draftText], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName.replace(/\.pdf$/i, '.txt');
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    };

    return (
      <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-4xl max-h-[88vh] flex flex-col overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3 bg-white">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap text-xs">
                <h3 className="text-sm font-semibold text-slate-900">Agreement Draft</h3>
                {legal.generatedDraftRefNo && (
                  <>
                    <span className="text-slate-300">&middot;</span>
                    <span className="font-mono font-medium text-slate-700 tabular-nums">
                      {legal.generatedDraftRefNo}
                      {legal.draftVersionNumber ? ` v${legal.draftVersionNumber}` : ''}
                    </span>
                  </>
                )}
                <span className="text-slate-300">&middot;</span>
                <span
                  className={`font-medium ${
                    hasDeviation ? 'text-amber-700' : 'text-emerald-700'
                  }`}
                >
                  {hasDeviation ? 'Clause Deviation Logged' : 'Standard · Zero Deviation'}
                </span>
                {isDraftLocked && (
                  <>
                    <span className="text-slate-300">&middot;</span>
                    <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                      <Lock className="w-3 h-3" />
                      <span>Locked</span>
                    </span>
                  </>
                )}
              </div>
              <p className="text-xs text-slate-500 truncate mt-0.5">{fileName}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {canEditClausesInModal && (
                <div className="inline-flex rounded-lg bg-slate-100 p-0.5">
                  <button
                    type="button"
                    onClick={() => setLegalDraftViewMode('PREVIEW')}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-medium cursor-pointer transition-colors ${
                      legalDraftViewMode === 'PREVIEW'
                        ? 'bg-white text-slate-900 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Preview
                  </button>
                  <button
                    type="button"
                    onClick={() => setLegalDraftViewMode('EDIT')}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-medium cursor-pointer transition-colors ${
                      legalDraftViewMode === 'EDIT'
                        ? 'bg-white text-slate-900 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Edit Clauses
                  </button>
                </div>
              )}
              <button
                type="button"
                onClick={() => setIsDraftPreviewOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="p-5 overflow-y-auto custom-scrollbar flex-1 bg-slate-50/50">
            {legalDraftViewMode === 'EDIT' && canEditClausesInModal ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span>
                    Any modifications relative to the standard template are automatically tracked as Clause Deviations.
                  </span>
                  <span className="font-mono tabular-nums">{draftText.length} chars</span>
                </div>
                <textarea
                  rows={20}
                  value={draftText}
                  onChange={(e) => {
                    const nextText = e.target.value;
                    const stdText = legal.standardMergedContent || '';
                    const modified = Boolean(stdText && nextText.trim() !== stdText.trim());
                    setDraftReq({
                      ...draftReq,
                      legalConcurrence: {
                        ...legal,
                        vettedDraftContent: nextText,
                        hasClauseDeviation: modified,
                      },
                    });
                  }}
                  className="w-full p-4 text-[11px] leading-relaxed font-mono bg-white border border-slate-200 rounded-xl focus:outline-hidden focus:border-blue-500"
                />
              </div>
            ) : (
              <pre className="bg-white border border-slate-200 rounded-xl p-5 text-[11px] leading-relaxed font-mono text-slate-800 whitespace-pre-wrap">
                {draftText}
              </pre>
            )}
          </div>

          <div className="px-5 py-3 border-t border-slate-200 bg-white flex items-center justify-between flex-wrap gap-2">
            <span className="text-[11px] text-slate-500">
              {isDraftLocked
                ? `Locked by ${legal.draftLockedBy || 'Legal Counsel'} on ${legal.draftLockedAt || '—'}`
                : 'Merged from standard agreement template with verified request variables'}
            </span>
            <div className="flex items-center gap-2">
              {canEditClausesInModal && hasDeviation && legal.standardMergedContent && (
                <button
                  type="button"
                  onClick={handleResetDraftToStandardTemplate}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Standard</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleCopyDraft}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>{draftCopied ? 'Copied' : 'Copy'}</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadDraft}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download</span>
              </button>
              <button
                type="button"
                onClick={() => setIsDraftPreviewOpen(false)}
                className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // Shared Renew / Amend Executed Agreement Modal (with mandatory User Justification)
  const renderRenewAmendModal = () => {
    if (!isRenewAmendModalOpen) return null;
    return (
      <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-2xl w-full overflow-hidden flex flex-col max-h-[88vh]">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Initiate Agreement Renewal or Amendment
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Creates a tracked transaction routed directly to Stage 2: Verification &amp; Commercials before Committee Approval.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setIsRenewAmendModalOpen(false);
                setRenewAmendError(null);
              }}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-5 space-y-4 overflow-y-auto">
            {/* Action Type Toggle */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setRenewAmendMode('RENEWAL');
                  setRenewAmendError(null);
                }}
                className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                  renewAmendMode === 'RENEWAL'
                    ? 'bg-emerald-50 border-emerald-400 text-emerald-950'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-2 text-xs font-bold">
                  <RefreshCw className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Agreement Renewal</span>
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  Extend validity period &amp; activate next charge matrix version.
                </p>
              </button>
              <button
                type="button"
                onClick={() => {
                  setRenewAmendMode('AMENDMENT');
                  setRenewAmendError(null);
                }}
                className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                  renewAmendMode === 'AMENDMENT'
                    ? 'bg-indigo-50 border-indigo-400 text-indigo-950'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-2 text-xs font-bold">
                  <Layers className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Agreement Amendment</span>
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  Revise tariffs, extra charges, or branches mid-term with version control.
                </p>
              </button>
            </div>

            {/* Search Executed Agreements */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Select Executed Agreement *
              </label>
              <div className="relative mb-2">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={renewAmendSearch}
                  onChange={(e) => setRenewAmendSearch(e.target.value)}
                  placeholder="Filter by Agreement ID, agency name, or type..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-hidden focus:border-blue-500"
                />
              </div>
              <div className="border border-slate-200 rounded-xl divide-y divide-slate-100 max-h-48 overflow-y-auto">
                {agreements
                  .filter((agr) => {
                    const q = renewAmendSearch.trim().toLowerCase();
                    if (!q) return true;
                    return (
                      agr.agreementId.toLowerCase().includes(q) ||
                      agr.agencyName.toLowerCase().includes(q) ||
                      (agr.agencyTypeName || agr.agencyType).toLowerCase().includes(q)
                    );
                  })
                  .map((agr) => {
                    const activeVer = getActiveChargeMatrixVersion(agr);
                    const openReq = getActiveOpenLifecycleRequest(agr.agreementId);
                    const isSelected = renewAmendSelectedAgreementId === agr.agreementId;
                    return (
                      <div
                        key={agr.agreementId}
                        onClick={() => {
                          if (!openReq) {
                            setRenewAmendSelectedAgreementId(agr.agreementId);
                            if (renewAmendError) setRenewAmendError(null);
                          }
                        }}
                        className={`w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-3 transition-colors ${
                          openReq
                            ? 'bg-amber-50/40'
                            : isSelected
                            ? 'bg-blue-50/80 cursor-pointer'
                            : 'bg-white hover:bg-slate-50 cursor-pointer'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono text-xs font-bold text-blue-700">
                              {agr.agreementId}
                            </span>
                            <span className="font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                              {activeVer.versionLabel} &rarr; v{activeVer.versionNumber + 1}.0
                            </span>
                            <span className="text-[11px] text-slate-500">
                              {agr.agencyTypeName || agr.agencyType}
                            </span>
                            {openReq && (
                              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-200">
                                Open {openReq.requestType === 'RENEWAL' ? 'Renewal' : 'Amendment'}:{' '}
                                {openReq.requestId}
                              </span>
                            )}
                          </div>
                          <div className="text-xs font-semibold text-slate-900 truncate mt-0.5">
                            {agr.agencyName}
                          </div>
                          <div className="text-[11px] text-slate-500 font-mono">
                            Validity: {agr.contractStartDate} &rarr; {agr.contractExpiryDate} •{' '}
                            {activeVer.tariffs.length} tariff(s)
                          </div>
                        </div>
                        {openReq ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setIsRenewAmendModalOpen(false);
                              setRenewAmendError(null);
                              handleOpenDetail(openReq);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white hover:bg-amber-100 text-amber-800 border border-amber-300 text-[11px] font-semibold shrink-0 cursor-pointer"
                          >
                            <span>Open Request</span>
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        ) : (
                          <div
                            className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                              isSelected
                                ? 'border-blue-600 bg-blue-600 text-white'
                                : 'border-slate-300'
                            }`}
                          >
                            {isSelected && <Check className="w-2.5 h-2.5" />}
                          </div>
                        )}
                      </div>
                    );
                  })}
              </div>
              {(() => {
                const selectedOpenReq = getActiveOpenLifecycleRequest(
                  renewAmendSelectedAgreementId
                );
                if (!selectedOpenReq) return null;
                return (
                  <div className="mt-2.5 p-3 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between gap-3">
                    <div className="text-xs text-amber-900">
                      <span className="font-semibold">{renewAmendSelectedAgreementId}</span> already
                      has an in-progress{' '}
                      <span className="font-semibold">
                        {selectedOpenReq.requestType === 'RENEWAL' ? 'Renewal' : 'Amendment'}
                      </span>{' '}
                      (<span className="font-mono font-bold">{selectedOpenReq.requestId}</span>).
                      Duplicate requests are blocked until it completes.
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setIsRenewAmendModalOpen(false);
                        setRenewAmendError(null);
                        handleOpenDetail(selectedOpenReq);
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold shrink-0 cursor-pointer"
                    >
                      <span>Open {selectedOpenReq.requestId}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })()}
            </div>

            {/* Mandatory Business Justification */}
            <div>
              <label className="block text-xs font-semibold text-slate-800 mb-1">
                {renewAmendMode === 'RENEWAL'
                  ? 'Renewal Business Justification *'
                  : 'Amendment Scope & Justification *'}
              </label>
              <textarea
                rows={3}
                value={renewAmendReason}
                onChange={(e) => {
                  setRenewAmendReason(e.target.value);
                  if (renewAmendError) setRenewAmendError(null);
                }}
                placeholder={
                  renewAmendMode === 'RENEWAL'
                    ? 'Required: State reason for renewal, tenure extension, and proposed commercial/tariff updates...'
                    : 'Required: State exact scope of amendment (tariff revision, extra charge change, branch mapping update)...'
                }
                className={`w-full px-3 py-2 text-xs bg-white border rounded-xl focus:outline-hidden ${
                  renewAmendError
                    ? 'border-rose-400 focus:border-rose-500'
                    : 'border-slate-200 focus:border-blue-500'
                }`}
              />
              {renewAmendError && (
                <p className="text-[11px] text-rose-600 font-medium mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{renewAmendError}</span>
                </p>
              )}
              <p className="text-[11px] text-slate-500 mt-1">
                Starts directly at <span className="font-semibold text-slate-700">Stage 2: Verification &amp; Commercials</span> (Stage 1 Initiation &amp; Recommendation recorded automatically with your justification before routing to Committee Approval).
              </p>
            </div>
          </div>

          <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setIsRenewAmendModalOpen(false);
                setRenewAmendError(null);
              }}
              className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={
                !renewAmendSelectedAgreementId ||
                Boolean(getActiveOpenLifecycleRequest(renewAmendSelectedAgreementId))
              }
              onClick={() => {
                const targetAgr = agreements.find(
                  (a) => a.agreementId === renewAmendSelectedAgreementId
                );
                if (targetAgr) {
                  handleLaunchRenewalOrAmendment(targetAgr, renewAmendMode, renewAmendReason);
                }
              }}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-white text-xs font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                renewAmendMode === 'RENEWAL'
                  ? 'bg-emerald-600 hover:bg-emerald-700'
                  : 'bg-indigo-600 hover:bg-indigo-700'
              }`}
            >
              {renewAmendMode === 'RENEWAL' ? (
                <RefreshCw className="w-3.5 h-3.5" />
              ) : (
                <Layers className="w-3.5 h-3.5" />
              )}
              <span>
                Submit &amp; Route to Verification
              </span>
            </button>
          </div>
        </div>
      </div>
    );
  };

  // =========================================================================
  // VIEW 1: EXTERNAL LIST / PIPELINE WORKBENCH
  // =========================================================================
  if (viewMode === 'LIST') {
    const getMinimalStageTextClass = (stage: AgencyAgreementWorkflowStage, status: string) => {
      const normalized = normalizeWorkflowStage(stage);
      if (status === 'REJECTED') return 'text-rose-700';
      if (status === 'COMPLETED' || normalized === 'AGREEMENT_CREATED') return 'text-emerald-700';
      if (normalized === 'COMMITTEE_APPROVAL' || normalized === 'NCM_APPROVAL')
        return 'text-indigo-700';
      if (normalized === 'VERIFICATION') return 'text-teal-700';
      if (normalized === 'LEGAL_CONCURRENCE' || normalized === 'LEGAL_REVIEW')
        return 'text-purple-700';
      if (normalized === 'EXECUTION') return 'text-amber-700';
      return 'text-slate-800';
    };

    return (
      <div className="space-y-4">
        {/* Clean Minimal Action Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 tracking-tight">
              Agreement Requests
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              {filteredRequests.length} of {workflowRequests.length} request
              {workflowRequests.length === 1 ? '' : 's'}
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={onNavigateToAgreementRegister}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileCheck2 className="w-3.5 h-3.5 text-slate-500" />
              <span>Agreement Register</span>
            </button>
            <button
              type="button"
              onClick={() => handleOpenRenewAmendModal('RENEWAL')}
              disabled={agreements.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
              title="Initiate Renewal or Amendment for an already executed Agreement"
            >
              <RefreshCw className="w-3.5 h-3.5 text-slate-500" />
              <span>Renew / Amend</span>
            </button>
            <button
              id="btn-new-agreement-workflow-request"
              type="button"
              onClick={handleOpenCreate}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Request</span>
            </button>
          </div>
        </div>

        {/* Minimal Single-Elevation Data Grid */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 flex-wrap flex-1">
              {/* Role-Aware Queue Scope Toggle */}
              <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 border border-slate-200/80 shrink-0">
                <button
                  type="button"
                  onClick={() => setActionScopeFilter('PENDING_MY_ACTION')}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                    actionScopeFilter === 'PENDING_MY_ACTION'
                      ? 'bg-white text-slate-900 shadow-2xs font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>Action Queue</span>
                  <span
                    className={`text-[11px] font-semibold tabular-nums ${
                      pendingMyActionCount > 0 ? 'text-blue-600' : 'text-slate-400'
                    }`}
                  >
                    {pendingMyActionCount}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setActionScopeFilter('ALL')}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                    actionScopeFilter === 'ALL'
                      ? 'bg-white text-slate-900 shadow-2xs font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>All Requests</span>
                  <span className="text-[11px] text-slate-400 tabular-nums">
                    {workflowRequests.length}
                  </span>
                </button>
              </div>

              <div className="relative flex-1 min-w-[200px] max-w-sm">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search request ID, agency, or agreement ID..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50/70 border border-slate-200 rounded-lg text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-hidden focus:border-blue-500 transition-colors"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <select
                aria-label="Filter by workflow stage"
                value={stageFilter}
                onChange={(e) => setStageFilter(e.target.value as any)}
                className="px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-hidden focus:border-blue-500"
              >
                <option value="ALL">All Stages</option>
                {AGREEMENT_WORKFLOW_STAGES.map((st) => (
                  <option key={st.key} value={st.key}>
                    {st.shortLabel}
                  </option>
                ))}
              </select>
              <select
                aria-label="Filter by request status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as any)}
                className="px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-hidden focus:border-blue-500"
              >
                <option value="ALL">All Statuses</option>
                <option value="DRAFTED">Drafted</option>
                <option value="SENT_BACK">Sent Back</option>
                <option value="APPROVAL_PENDING">Approval Pending</option>
                <option value="ACTIVATED">Activated</option>
                <option value="REJECTED">Rejected</option>
                <option value="SUPERSEDED">Superseded</option>
              </select>
              {(stageFilter !== 'ALL' ||
                statusFilter !== 'ALL' ||
                searchQuery.trim() !== '') && (
                <button
                  type="button"
                  onClick={() => {
                    setStageFilter('ALL');
                    setStatusFilter('ALL');
                    setSearchQuery('');
                  }}
                  className="text-xs font-medium text-slate-500 hover:text-slate-800 px-1.5 py-1 cursor-pointer whitespace-nowrap"
                >
                  Reset
                </button>
              )}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/50 text-xs font-medium text-slate-500">
                  <th className="py-2.5 px-3 whitespace-nowrap">Request</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">Request Date</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">Request Type</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">Agency</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">Agency Type</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">Stage</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">Status</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">Agreement ID</th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredRequests.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-12 text-center text-slate-500">
                      <p>
                        {actionScopeFilter === 'PENDING_MY_ACTION' &&
                        workflowRequests.length > 0 &&
                        stageFilter === 'ALL' &&
                        statusFilter === 'ALL' &&
                        searchQuery.trim() === ''
                          ? 'No requests are currently pending your action.'
                          : 'No workflow requests match your current filters.'}
                      </p>
                      {actionScopeFilter === 'PENDING_MY_ACTION' &&
                        workflowRequests.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setActionScopeFilter('ALL')}
                            className="mt-3 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
                          >
                            <span>View All Requests ({workflowRequests.length})</span>
                          </button>
                        )}
                      {workflowRequests.length === 0 && (
                        <button
                          type="button"
                          onClick={handleOpenCreate}
                          className="mt-3 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>New Request</span>
                        </button>
                      )}
                    </td>
                  </tr>
                ) : (
                  filteredRequests.map((req) => {
                    const meta = getWorkflowStageMeta(req.currentStage);
                    const supersededInfo = getSupersededInfo(req);
                    const isSuperseded = Boolean(supersededInfo);
                    const reqTypeMeta = getRequestTypeDisplay(req);
                    const normalizedStage = normalizeWorkflowStage(req.currentStage);
                    const isStage1PendingReco = isPendingNcmRecommendation(req);
                    const isStage3PendingLegalAuth = isPendingLegalDraftAuth(req);
                    const isRoleRestrictedForCurrentUser =
                      !isSuperseded &&
                      req.workflowStatus === 'IN_PROGRESS' &&
                      !isPendingMyAction(req);
                    const historyCount = (req.stageHistory || []).length;
                    const displayAgreementId = req.generatedAgreementId || req.parentAgreementId;
                    const isMenuOpen = openRowActionMenu?.req.requestId === req.requestId;
                    const trackingStatus = getStageTrackingStatus(req);
                    const stageDisplayLabel = meta.shortLabel;

                    return (
                      <tr
                        key={req.requestId}
                        className={`hover:bg-slate-50/70 transition-colors ${
                          isSuperseded ? 'bg-slate-50/40' : ''
                        }`}
                      >
                        <td className="py-3 px-3 align-middle whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => handleOpenDetail(req)}
                            className="font-mono font-semibold text-blue-700 hover:text-blue-900 hover:underline tabular-nums cursor-pointer focus:outline-hidden"
                            title="Open request details"
                          >
                            {req.requestId}
                          </button>
                        </td>
                        <td className="py-3 px-3 align-middle whitespace-nowrap text-slate-600 tabular-nums">
                          {req.requestedAt?.split(' ')[0] || req.requestedAt || '—'}
                        </td>
                        <td className="py-3 px-3 align-middle whitespace-nowrap">
                          <span
                            className={`text-xs font-medium ${
                              req.requestType === 'RENEWAL'
                                ? 'text-emerald-700'
                                : req.requestType === 'AMENDMENT'
                                ? 'text-indigo-700'
                                : 'text-slate-600'
                            }`}
                          >
                            {reqTypeMeta.label}
                          </span>
                        </td>
                        <td className="py-3 px-3 align-middle">
                          <div
                            className="font-medium text-slate-900 max-w-[210px] truncate"
                            title={req.agencyName}
                          >
                            {req.agencyName}
                          </div>
                        </td>
                        <td className="py-3 px-3 align-middle whitespace-nowrap text-slate-600">
                          {req.agencyTypeName || req.agencyType || '—'}
                        </td>
                        <td className="py-3 px-3 align-middle whitespace-nowrap">
                          <div
                            className={`font-medium flex items-center gap-1.5 ${
                              isSuperseded ? 'text-slate-500' : 'text-slate-700'
                            }`}
                            title={
                              isSuperseded
                                ? 'Superseded · Read-Only'
                                : isRoleRestrictedForCurrentUser
                                ? 'Role-gated stage'
                                : meta.label
                            }
                          >
                            {(isRoleRestrictedForCurrentUser || isSuperseded) && (
                              <Lock className="w-3 h-3 text-slate-400 shrink-0" />
                            )}
                            <span>{stageDisplayLabel}</span>
                          </div>
                        </td>
                        <td className="py-3 px-3 align-middle whitespace-nowrap">
                          <div
                            className={`inline-flex items-center gap-1.5 font-medium ${trackingStatus.textClass}`}
                            title={trackingStatus.detail}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full shrink-0 ${trackingStatus.dotClass}`}
                            />
                            <span>{trackingStatus.label}</span>
                          </div>
                        </td>
                        <td className="py-3 px-3 align-middle whitespace-nowrap">
                          {displayAgreementId ? (
                            <span
                              className={`font-mono tabular-nums ${
                                req.generatedAgreementId
                                  ? 'font-semibold text-emerald-700'
                                  : 'text-slate-700'
                              }`}
                            >
                              {displayAgreementId}
                            </span>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="py-3 px-3 align-middle text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (isMenuOpen) {
                                setOpenRowActionMenu(null);
                                return;
                              }
                              const rect = e.currentTarget.getBoundingClientRect();
                              const openUpward = window.innerHeight - rect.bottom < 170;
                              setOpenRowActionMenu({
                                req,
                                isSuperseded,
                                isRoleRestricted: isRoleRestrictedForCurrentUser,
                                historyCount,
                                top: openUpward ? rect.top - 4 : rect.bottom + 4,
                                left: Math.min(rect.right - 192, window.innerWidth - 204),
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
        {openRowActionMenu && (
          <>
            <div
              className="fixed inset-0 z-40"
              onClick={() => setOpenRowActionMenu(null)}
            />
            <div
              style={{
                top: openRowActionMenu.top,
                left: openRowActionMenu.left,
                transform: openRowActionMenu.openUpward ? 'translateY(-100%)' : 'none',
              }}
              className="fixed w-48 bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 z-50 text-left"
            >
              {(() => {
                const isReadOnlyRow =
                  openRowActionMenu.req.workflowStatus === 'COMPLETED' ||
                  openRowActionMenu.isRoleRestricted ||
                  openRowActionMenu.isSuperseded;
                return (
                  <button
                    type="button"
                    onClick={() => {
                      handleOpenDetail(openRowActionMenu.req);
                      setOpenRowActionMenu(null);
                    }}
                    className={`w-full text-left px-3.5 py-2 text-xs font-medium hover:bg-slate-50 flex items-center gap-2 cursor-pointer ${
                      isReadOnlyRow ? 'text-slate-700' : 'text-blue-700'
                    }`}
                  >
                    {isReadOnlyRow ? (
                      <Eye className="w-3.5 h-3.5 text-slate-500" />
                    ) : (
                      <ArrowRight className="w-3.5 h-3.5 text-blue-600" />
                    )}
                    <span>{isReadOnlyRow ? 'Inspect Request' : 'Process Request'}</span>
                  </button>
                );
              })()}

              <button
                type="button"
                onClick={() => {
                  setAuditModalRequest(openRowActionMenu.req);
                  setOpenRowActionMenu(null);
                }}
                className="w-full text-left px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center justify-between gap-2 cursor-pointer"
              >
                <span className="inline-flex items-center gap-2">
                  <History className="w-3.5 h-3.5 text-slate-500" />
                  <span>Audit Trail</span>
                </span>
                <span className="text-[11px] font-mono text-slate-500 tabular-nums">
                  ({openRowActionMenu.historyCount})
                </span>
              </button>

              {openRowActionMenu.req.workflowStatus !== 'COMPLETED' &&
                !openRowActionMenu.isSuperseded && (
                  <>
                    <div className="my-1 border-t border-slate-100" />
                    <button
                      type="button"
                      onClick={() => {
                        setDeleteTarget({
                          requestId: openRowActionMenu.req.requestId,
                          agencyName: openRowActionMenu.req.agencyName,
                        });
                        setOpenRowActionMenu(null);
                      }}
                      className="w-full text-left px-3.5 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 flex items-center gap-2 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                      <span>Delete Request</span>
                    </button>
                  </>
                )}
            </div>
          </>
        )}

        {/* Modals */}
        {renderAuditTrailModal()}
        {renderChecklistConfigModal()}
        {renderVerificationConfigModal()}
        {renderRenewAmendModal()}

        {deleteTarget && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full p-6 space-y-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Delete Workflow Request?</h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Remove <span className="font-mono font-bold text-slate-700">{deleteTarget.requestId}</span> ({deleteTarget.agencyName}) from the Agreement Execution pipeline? This action cannot be undone.
                  </p>
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setDeleteTarget(null)}
                  className="px-3.5 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onDeleteWorkflowRequest(deleteTarget.requestId);
                    setDeleteTarget(null);
                  }}
                  className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
                >
                  Delete Request
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // VIEW 2: STAGE 1 CREATE NEW REQUEST (CLEAN & MINIMAL SINGLE-ELEVATION FORM)
  // =========================================================================
  if (viewMode === 'CREATE' && draftReq) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <button
            type="button"
            onClick={() => setViewMode('LIST')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Agreement Requests</span>
          </button>
          <span className="text-xs text-slate-500 tabular-nums">
            Initiation &amp; Screening &middot;{' '}
            <span className="font-mono font-medium text-slate-800">{draftReq.requestId}</span>
          </span>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100">
            <h2 className="text-base font-semibold text-slate-900">
              New Agreement Request
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Capture agency profile, identification details (POI / POA), and CIBIL screening before submitting for NCM recommendation.
            </p>
          </div>

          <div className="p-6 space-y-6">
            {/* Agency Profile */}
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-slate-900">Agency Profile</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Agency Type *
                  </label>
                  <select
                    value={draftReq.agencyType}
                    onChange={(e) => {
                      const found = activeAgencyTypes.find((t) => t.typeCode === e.target.value);
                      setDraftReq({
                        ...draftReq,
                        agencyType: e.target.value,
                        agencyTypeName: found?.typeName || e.target.value,
                      });
                    }}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
                  >
                    {activeAgencyTypes.map((t) => (
                      <option key={t.typeCode} value={t.typeCode}>
                        {t.typeName} ({t.typeCode})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Agency Legal Name *
                  </label>
                  <input
                    type="text"
                    value={draftReq.agencyName}
                    onChange={(e) => setDraftReq({ ...draftReq, agencyName: e.target.value })}
                    placeholder="e.g., Cushman & Wakefield India Valuation Pvt Ltd"
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Constitution Type *
                  </label>
                  <select
                    value={draftReq.constitutionType}
                    onChange={(e) =>
                      setDraftReq({
                        ...draftReq,
                        constitutionType: e.target.value as any,
                      })
                    }
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
                  >
                    {CONSTITUTION_OPTIONS.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    IBBI / Statutory Reg No
                  </label>
                  <input
                    type="text"
                    value={draftReq.registrationNo}
                    onChange={(e) => setDraftReq({ ...draftReq, registrationNo: e.target.value })}
                    placeholder="e.g., IBBI/RV-E/02/2023/612"
                    className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Principal / Signatory *
                  </label>
                  <input
                    type="text"
                    value={draftReq.agencyPrincipalName}
                    onChange={(e) =>
                      setDraftReq({ ...draftReq, agencyPrincipalName: e.target.value })
                    }
                    placeholder="Full name of signing partner / director"
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Mobile Number *
                  </label>
                  <input
                    type="text"
                    value={draftReq.mobileNo}
                    onChange={(e) => setDraftReq({ ...draftReq, mobileNo: e.target.value })}
                    placeholder="+91 98XXXXXXXX"
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Corporate Email ID *
                  </label>
                  <input
                    type="email"
                    value={draftReq.emailId}
                    onChange={(e) => setDraftReq({ ...draftReq, emailId: e.target.value })}
                    placeholder="empanelment@agency.in"
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Initiating Branch
                  </label>
                  <select
                    value={draftReq.initiatingBranchCode}
                    onChange={(e) => {
                      const b = activeBranches.find((br) => br.branchCode === e.target.value);
                      setDraftReq({
                        ...draftReq,
                        initiatingBranchCode: e.target.value,
                        initiatingBranchName: b?.branchName || e.target.value,
                      });
                    }}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
                  >
                    {activeBranches.map((b) => (
                      <option key={b.branchCode} value={b.branchCode}>
                        {b.branchName} ({b.branchCode})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Registered Office Address
                  </label>
                  <input
                    type="text"
                    value={draftReq.registeredAddress}
                    onChange={(e) => setDraftReq({ ...draftReq, registeredAddress: e.target.value })}
                    placeholder="Street, Building, Floor, Locality"
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">City</label>
                  <input
                    type="text"
                    value={draftReq.city}
                    onChange={(e) => setDraftReq({ ...draftReq, city: e.target.value })}
                    placeholder="Mumbai / Bengaluru"
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">State</label>
                    <input
                      type="text"
                      value={draftReq.state}
                      onChange={(e) => setDraftReq({ ...draftReq, state: e.target.value })}
                      placeholder="Karnataka"
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Pincode</label>
                    <input
                      type="text"
                      value={draftReq.pincode}
                      onChange={(e) => setDraftReq({ ...draftReq, pincode: e.target.value })}
                      placeholder="560001"
                      className="w-full px-3 py-2 text-xs font-mono tabular-nums bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>
            </div>

            {renderBasicAgencyKycSection(false)}

            {renderCibilCheckSection(false)}

            <div className="pt-6 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Proposed Service Geo-Limit
                </label>
                <input
                  type="text"
                  value={draftReq.serviceGeoLimit}
                  onChange={(e) =>
                    setDraftReq({ ...draftReq, serviceGeoLimit: e.target.value })
                  }
                  placeholder="Within 25 KM radius from servicing branch"
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Business Justification
                </label>
                <input
                  type="text"
                  value={draftReq.businessJustification}
                  onChange={(e) =>
                    setDraftReq({ ...draftReq, businessJustification: e.target.value })
                  }
                  placeholder="Business volume, SLA need, and branch coverage rationale..."
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
                />
              </div>
            </div>

            {renderNcmRecommendationSection(true, 'CREATE')}
          </div>

          <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/40 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => openMakerRejectModal('CREATE', 'Initiation & Screening')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-rose-200 bg-white text-rose-700 hover:bg-rose-50 text-xs font-medium cursor-pointer"
            >
              <XCircle className="w-3.5 h-3.5" />
              <span>Reject</span>
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleCreateSubmit(false)}
                className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 text-xs font-medium cursor-pointer"
              >
                Save Draft
              </button>
              <button
                type="button"
                onClick={() => handleCreateSubmit(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                <span>Submit</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {renderMakerRejectModal()}

        {alertModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full p-6 space-y-4">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-sm font-bold text-slate-900">{alertModal.title}</h4>
                  <p className="text-xs text-slate-600 mt-1">{alertModal.message}</p>
                </div>
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setAlertModal(null)}
                  className="px-4 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold cursor-pointer"
                >
                  OK
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // VIEW 3: WORKFLOW DETAIL WORKSPACE (FULL-WIDTH, ARROW PROGRESS TABS, NO AUDIT SIDEBAR)
  // =========================================================================
  if (!draftReq) return null;

  const currentStageIdx = getWorkflowStageIndex(draftReq.currentStage);
  const activeStepperStage = mapStageToStepperKey(draftReq.currentStage);
  const inspectedMeta = getWorkflowStageMeta(activeInspectStage);
  const draftSupersededInfo = getSupersededInfo(draftReq);
  const isDraftSuperseded = Boolean(draftSupersededInfo);
  const draftRequestVersion = getEffectiveRequestVersion(draftReq);
  const draftReqTypeMeta = getRequestTypeDisplay(draftReq);
  const draftAgreementId = draftReq.generatedAgreementId || draftReq.parentAgreementId;

  const isStageCompleted = (stage: AgencyAgreementWorkflowStage) =>
    getWorkflowStageIndex(stage) < currentStageIdx || draftReq.workflowStatus === 'COMPLETED';
  const isStageActive = (stage: AgencyAgreementWorkflowStage) =>
    !isDraftSuperseded &&
    draftReq.currentStage === stage &&
    draftReq.workflowStatus !== 'COMPLETED';
  const isStepperStageActive = (stage: AgencyAgreementWorkflowStage) =>
    !isDraftSuperseded &&
    activeStepperStage === stage &&
    draftReq.workflowStatus !== 'COMPLETED';
  const isStageLocked = (stage: AgencyAgreementWorkflowStage) =>
    getWorkflowStageIndex(stage) > currentStageIdx && draftReq.workflowStatus !== 'COMPLETED';

  // Role-gated Maker-Checker editability across all 4 tabs
  // (All automatically locked if superseded by a newer completed version)
  const isDraftPendingNcmReco = isPendingNcmRecommendation(draftReq);
  const isDraftPendingLegalAuth = isPendingLegalDraftAuth(draftReq);
  const canEditStage1Initiation =
    isStageActive('REQUEST_GENERATION') && !isDraftPendingNcmReco && canInitiateAndRunCibil;
  const canEditStage1NcmReco =
    isStageActive('REQUEST_GENERATION') && isDraftPendingNcmReco && canActionNcm;
  const canEditVerificationCapture =
    isStageActive('VERIFICATION') && canInitiateAndRunCibil;
  const canEditCommittee = isStageActive('COMMITTEE_APPROVAL') && canActionNcm;
  const canEditLegalDraftInitiator =
    isStageActive('LEGAL_CONCURRENCE') && !isDraftPendingLegalAuth && canInitiateAndRunCibil;
  const canEditLegalConcurrence =
    isStageActive('LEGAL_CONCURRENCE') && isDraftPendingLegalAuth && canActionLegal;
  const canEditExecutionCapture = isStageActive('EXECUTION') && canInitiateAndRunCibil;
  const canEditLegalReview = isStageActive('LEGAL_REVIEW') && canActionLegal;
  // Used inside Step 2A (Verification data entry) to lock inputs once submitted to Step 2B Committee Approval or viewed by non-initiator
  const isInspectedReadOnly = !canEditVerificationCapture;
  // Used by Stage Header to indicate viewing a historical completed tab
  const isStageSnapshotReadOnly = !isStepperStageActive(activeInspectStage);

  const hydratedVerificationChecks = buildVerificationItemsFromConfig(
    effectiveVerificationConfigs,
    draftReq
  );
  const statutoryVerificationChecks = hydratedVerificationChecks.filter(
    (c) => c.category !== 'RISK_RCU' && c.checkCode !== 'RCU'
  );
  const mandatoryVerChecks = statutoryVerificationChecks.filter((c) => c.mandatory);
  const completedMandatoryVerChecks = mandatoryVerChecks.filter(
    (c) => c.status === 'VERIFIED' || c.status === 'WAIVED'
  );
  const currentRcuDetails = deriveRcuDetailsFromWorkflow(draftReq);

  const hydratedDraftDocs = buildDraftDocumentsFromMaster(
    effectiveChecklistMaster,
    draftReq.agencyType,
    draftReq.draftFinal?.draftDocuments || []
  );
  const mandatoryDraftDocs = hydratedDraftDocs.filter((d) => d.mandatory);
  const collectedMandatoryDraftDocs = mandatoryDraftDocs.filter((d) => d.status !== 'PENDING');
  const legalReviewData = draftReq.legalReview || createEmptyLegalReview();

  return (
    <div className="space-y-4">
      {/* Minimal Request Summary Header (Zero Pill Sandwiches) */}
      <div className="bg-white border border-slate-200 rounded-xl px-5 py-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3.5 min-w-0">
          <button
            type="button"
            onClick={() => {
              setViewMode('LIST');
              setSelectedRequestId(null);
            }}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-600 hover:text-slate-900 shrink-0 whitespace-nowrap transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Requests</span>
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono font-semibold text-blue-700 text-sm tabular-nums">
                {draftReq.requestId}
              </span>
              <span className="text-slate-300">&middot;</span>
              <h2 className="text-sm font-semibold text-slate-900 truncate">
                {draftReq.agencyName}
              </h2>
            </div>
            <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5 flex-wrap tabular-nums">
              <span
                className={`font-medium ${
                  draftReq.requestType === 'RENEWAL'
                    ? 'text-emerald-700'
                    : draftReq.requestType === 'AMENDMENT'
                    ? 'text-indigo-700'
                    : 'text-slate-600'
                }`}
              >
                {draftReqTypeMeta.label}
              </span>
              <span>&middot;</span>
              <span>{draftReq.agencyTypeName || draftReq.agencyType}</span>
              {draftAgreementId && (
                <>
                  <span>&middot;</span>
                  <span className="font-mono text-slate-700">
                    {draftAgreementId}{' '}
                    {draftReq.requestType === 'RENEWAL' || draftReq.requestType === 'AMENDMENT'
                      ? `(v${draftReq.baseVersionNumber || 1}.0 → v${draftRequestVersion}.0)`
                      : `(v${draftRequestVersion}.0)`}
                  </span>
                </>
              )}
              <span>&middot;</span>
              <span>Principal: {draftReq.agencyPrincipalName}</span>
              {draftReq.kycDetails?.entityPan && (
                <>
                  <span>&middot;</span>
                  <span className="font-mono">PAN: {draftReq.kycDetails.entityPan}</span>
                </>
              )}
              <span>&middot;</span>
              <span>
                By {draftReq.requestedBy} ({draftReq.requestedAt})
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 text-xs font-medium shrink-0 whitespace-nowrap">
          {isDraftSuperseded ? (
            <span className="inline-flex items-center gap-1.5 text-slate-600">
              <Lock className="w-3.5 h-3.5 text-slate-400" />
              <span>Superseded by v{draftSupersededInfo?.activeVersionNumber}.0</span>
            </span>
          ) : draftReq.workflowStatus === 'COMPLETED' ? (
            <span className="inline-flex items-center gap-1.5 text-emerald-700 font-semibold">
              <CheckCircle2 className="w-4 h-4" />
              <span>Agreement Activated</span>
            </span>
          ) : draftReq.workflowStatus === 'REJECTED' ? (
            <span className="inline-flex items-center gap-1.5 text-rose-700 font-semibold">
              <XCircle className="w-4 h-4" />
              <span>Rejected</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-slate-700">
              <span className="w-2 h-2 rounded-full bg-blue-600 shrink-0" />
              <span>
                {isDraftPendingNcmReco
                  ? 'Pending NCM Approval'
                  : draftReq.currentStage === 'COMMITTEE_APPROVAL'
                  ? 'Pending Committee Approval'
                  : draftReq.currentStage === 'LEGAL_CONCURRENCE'
                  ? isDraftPendingLegalAuth
                    ? 'Pending Legal Vetting'
                    : 'Legal Drafting & Vetting · Draft'
                  : draftReq.currentStage === 'LEGAL_REVIEW'
                  ? 'Pending Final Legal Sign-Off'
                  : `${getWorkflowStageMeta(draftReq.currentStage).shortLabel} · Draft`}
              </span>
            </span>
          )}
        </div>
      </div>

      {/* Superseded / Version-Locked Governance Notice */}
      {isDraftSuperseded && draftSupersededInfo && (
        <div className="bg-amber-50/60 border border-amber-200 rounded-lg px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2 text-xs text-amber-950">
            <Lock className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
            <span>
              <span className="font-semibold">Locked (Read-Only): </span>
              Version{' '}
              <span className="font-mono font-semibold">
                v{draftSupersededInfo.activeVersionNumber}.0
              </span>
              {draftSupersededInfo.supersedingRequest
                ? ` (${draftSupersededInfo.supersedingRequest.requestId})`
                : ''}{' '}
              is now active for <span className="font-mono">{draftAgreementId}</span>.
            </span>
          </div>
          {draftSupersededInfo.supersedingRequest && (
            <button
              type="button"
              onClick={() => handleOpenDetail(draftSupersededInfo.supersedingRequest!)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-300 bg-white hover:bg-amber-50 text-amber-900 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Open {draftSupersededInfo.supersedingRequest.requestId}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}

      {/* Clean Minimal 4-Step Maker-Checker Progress Rail */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
        <div className="grid grid-cols-4 min-w-[640px] divide-x divide-slate-100">
          {AGREEMENT_WORKFLOW_STAGES.map((st) => {
            const completed = isStageCompleted(st.key);
            const active = isStepperStageActive(st.key);
            const locked = isStageLocked(st.key);
            const inspected = activeInspectStage === st.key;

            return (
              <button
                key={st.key}
                type="button"
                disabled={locked}
                title={`${st.stepNumber}. ${st.label}`}
                onClick={() => !locked && setActiveInspectStage(st.key)}
                className={`relative px-3.5 py-3 flex items-center justify-center gap-2 text-xs whitespace-nowrap transition-colors border-b-2 ${
                  inspected
                    ? 'border-blue-600 bg-slate-50/70 text-slate-900 font-semibold'
                    : active
                    ? 'border-transparent text-blue-700 font-medium hover:bg-slate-50/50'
                    : completed
                    ? 'border-transparent text-slate-700 font-medium hover:bg-slate-50/50'
                    : 'border-transparent text-slate-400 font-normal'
                } ${locked ? 'cursor-not-allowed' : 'cursor-pointer'}`}
              >
                {completed ? (
                  <span className="w-5 h-5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center shrink-0">
                    <Check className="w-3 h-3" />
                  </span>
                ) : active ? (
                  <span className="w-5 h-5 rounded-full bg-blue-600 text-white text-[11px] font-semibold tabular-nums flex items-center justify-center shrink-0">
                    {st.stepNumber}
                  </span>
                ) : (
                  <span className="w-5 h-5 rounded-full border border-slate-200 text-slate-400 text-[11px] font-medium tabular-nums flex items-center justify-center shrink-0">
                    {st.stepNumber}
                  </span>
                )}
                <span className="truncate">{st.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Single-Elevation Stage Workspace */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden w-full">
        {/* Clean Minimal Stage Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-3 flex-wrap">
          <div>
            <div className="text-[11px] font-medium text-slate-500 flex items-center gap-1.5 flex-wrap">
              <span>{inspectedMeta.ownerTeam}</span>
              {isDraftSuperseded ? (
                <>
                  <span>&middot;</span>
                  <span className="text-amber-700">Superseded (Read-Only)</span>
                </>
              ) : isStageSnapshotReadOnly && draftReq.workflowStatus !== 'COMPLETED' ? (
                <>
                  <span>&middot;</span>
                  <span>Completed Snapshot (Read-Only)</span>
                </>
              ) : null}
            </div>
            <h3 className="text-base font-semibold text-slate-900 mt-0.5">{inspectedMeta.label}</h3>
            <p className="text-xs text-slate-500 mt-0.5">{inspectedMeta.description}</p>
          </div>
          {!isDraftSuperseded && activeInspectStage !== activeStepperStage && (
            <button
              type="button"
              onClick={() => setActiveInspectStage(activeStepperStage)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-blue-700 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Go to {getWorkflowStageMeta(draftReq.currentStage).shortLabel}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Stage Body */}
        <div className="p-6 space-y-6">
          {/* Sent Back Justification Banner (shown when latest action returned the request for rework) */}
          {(() => {
            const latestEvt =
              draftReq.stageHistory && draftReq.stageHistory.length > 0
                ? draftReq.stageHistory[draftReq.stageHistory.length - 1]
                : null;
            if (
              draftReq.workflowStatus !== 'IN_PROGRESS' ||
              !latestEvt ||
              latestEvt.decision !== 'SENT_BACK' ||
              activeInspectStage !== activeStepperStage
            ) {
              return null;
            }
            return (
              <div className="rounded-lg border border-amber-200 bg-amber-50/60 px-4 py-3 flex items-start gap-2.5 text-xs">
                <RotateCcw className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <div className="font-semibold text-amber-950">
                    Sent Back for Rework &middot;{' '}
                    <span className="font-normal text-amber-800">
                      by {latestEvt.actor} ({latestEvt.timestamp})
                    </span>
                  </div>
                  <p className="text-amber-900 mt-0.5 leading-relaxed">
                    {latestEvt.remarks || latestEvt.action}
                  </p>
                </div>
              </div>
            );
          })()}
          {/* STAGE 1: REQUEST GENERATION */}
          {activeInspectStage === 'REQUEST_GENERATION' && (
            <div className="space-y-6">
              {/* Minimal Inline Sub-Step Status Strip (No Pill Boxes) */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100 text-xs">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span
                    className={`inline-flex items-center gap-1.5 font-medium ${
                      isDraftPendingNcmReco || isStageCompleted('REQUEST_GENERATION')
                        ? 'text-emerald-700'
                        : 'text-blue-700 font-semibold'
                    }`}
                  >
                    {isDraftPendingNcmReco || isStageCompleted('REQUEST_GENERATION') ? (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    ) : (
                      <Clock className="w-3.5 h-3.5" />
                    )}
                    <span>Initiation &amp; Bureau Check (Recommender)</span>
                  </span>
                  <span className="text-slate-300">/</span>
                  <span
                    className={`inline-flex items-center gap-1.5 font-medium ${
                      isStageCompleted('REQUEST_GENERATION')
                        ? 'text-emerald-700'
                        : isDraftPendingNcmReco
                        ? 'text-blue-700 font-semibold'
                        : 'text-slate-400'
                    }`}
                  >
                    {isStageCompleted('REQUEST_GENERATION') ? (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    ) : (
                      <Lock className="w-3 h-3" />
                    )}
                    <span>NCM Authority (Approver)</span>
                  </span>
                </div>
                {draftReq.ncmRecommendation?.submittedForRecommendationBy && (
                  <span className="text-xs text-slate-500 tabular-nums">
                    Submitted by{' '}
                    <span className="font-medium text-slate-700">
                      {draftReq.ncmRecommendation.submittedForRecommendationBy}
                    </span>
                    {draftReq.ncmRecommendation.submittedForRecommendationAt
                      ? ` · ${draftReq.ncmRecommendation.submittedForRecommendationAt}`
                      : ''}
                  </span>
                )}
              </div>

              {isStageActive('REQUEST_GENERATION') && isDraftPendingNcmReco && !canActionNcm &&
                renderRoleGateBanner(
                  'NCM Authority (Approver)',
                  'NCM Authority / Credit Approver (CREDIT_RISK_MANAGER)',
                  'Switch persona to Priya Nair (Chief Credit Approver) to approve NCM Recommendation and advance to Due Diligence.'
                )}

              {isStageActive('REQUEST_GENERATION') && !isDraftPendingNcmReco && !canInitiateAndRunCibil &&
                renderRoleGateBanner(
                  'Initiation & Bureau Check (Recommender)',
                  'Recommender / Credit Manager (BANK_ADMIN / BRANCH_OPS)',
                  'NCM Authority approval unlocks automatically once the Recommender submits.'
                )}

              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Agency Type *
                    </label>
                    <select
                      disabled={!canEditStage1Initiation}
                      value={draftReq.agencyType}
                      onChange={(e) => {
                        const found = activeAgencyTypes.find((t) => t.typeCode === e.target.value);
                        setDraftReq({
                          ...draftReq,
                          agencyType: e.target.value,
                          agencyTypeName: found?.typeName || e.target.value,
                        });
                      }}
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg disabled:bg-slate-50 disabled:text-slate-600 focus:outline-hidden focus:border-blue-500"
                    >
                      {activeAgencyTypes.map((t) => (
                        <option key={t.typeCode} value={t.typeCode}>
                          {t.typeName} ({t.typeCode})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Agency Legal Name *
                    </label>
                    <input
                      disabled={!canEditStage1Initiation}
                      type="text"
                      value={draftReq.agencyName}
                      onChange={(e) => setDraftReq({ ...draftReq, agencyName: e.target.value })}
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg disabled:bg-slate-50 disabled:text-slate-600 focus:outline-hidden focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Constitution
                    </label>
                    <select
                      disabled={!canEditStage1Initiation}
                      value={draftReq.constitutionType}
                      onChange={(e) =>
                        setDraftReq({ ...draftReq, constitutionType: e.target.value as any })
                      }
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg disabled:bg-slate-50 disabled:text-slate-600 focus:outline-hidden focus:border-blue-500"
                    >
                      {CONSTITUTION_OPTIONS.map((c) => (
                        <option key={c.value} value={c.value}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Principal / Signatory *
                    </label>
                    <input
                      disabled={!canEditStage1Initiation}
                      type="text"
                      value={draftReq.agencyPrincipalName}
                      onChange={(e) =>
                        setDraftReq({ ...draftReq, agencyPrincipalName: e.target.value })
                      }
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg disabled:bg-slate-50 disabled:text-slate-600 focus:outline-hidden focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      IBBI / Statutory Reg No
                    </label>
                    <input
                      disabled={!canEditStage1Initiation}
                      type="text"
                      value={draftReq.registrationNo}
                      onChange={(e) =>
                        setDraftReq({ ...draftReq, registrationNo: e.target.value })
                      }
                      className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg disabled:bg-slate-50 disabled:text-slate-600 focus:outline-hidden focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Mobile No *
                    </label>
                    <input
                      disabled={!canEditStage1Initiation}
                      type="text"
                      value={draftReq.mobileNo}
                      onChange={(e) => setDraftReq({ ...draftReq, mobileNo: e.target.value })}
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg disabled:bg-slate-50 disabled:text-slate-600 focus:outline-hidden focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Email ID *
                    </label>
                    <input
                      disabled={!canEditStage1Initiation}
                      type="email"
                      value={draftReq.emailId}
                      onChange={(e) => setDraftReq({ ...draftReq, emailId: e.target.value })}
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg disabled:bg-slate-50 disabled:text-slate-600 focus:outline-hidden focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Service Geo-Limit
                    </label>
                    <input
                      disabled={!canEditStage1Initiation}
                      type="text"
                      value={draftReq.serviceGeoLimit}
                      onChange={(e) =>
                        setDraftReq({ ...draftReq, serviceGeoLimit: e.target.value })
                      }
                      placeholder="Within 25 KM radius"
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg disabled:bg-slate-50 disabled:text-slate-600 focus:outline-hidden focus:border-blue-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="md:col-span-2">
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Registered Office Address
                    </label>
                    <input
                      disabled={!canEditStage1Initiation}
                      type="text"
                      value={draftReq.registeredAddress}
                      onChange={(e) =>
                        setDraftReq({ ...draftReq, registeredAddress: e.target.value })
                      }
                      placeholder="Street, Building, Floor, Locality"
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg disabled:bg-slate-50 disabled:text-slate-600 focus:outline-hidden focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">City</label>
                    <input
                      disabled={!canEditStage1Initiation}
                      type="text"
                      value={draftReq.city}
                      onChange={(e) => setDraftReq({ ...draftReq, city: e.target.value })}
                      placeholder="Mumbai / Bengaluru"
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg disabled:bg-slate-50 disabled:text-slate-600 focus:outline-hidden focus:border-blue-500"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">State</label>
                      <input
                        disabled={!canEditStage1Initiation}
                        type="text"
                        value={draftReq.state}
                        onChange={(e) => setDraftReq({ ...draftReq, state: e.target.value })}
                        placeholder="Karnataka"
                        className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg disabled:bg-slate-50 disabled:text-slate-600 focus:outline-hidden focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Pincode
                      </label>
                      <input
                        disabled={!canEditStage1Initiation}
                        type="text"
                        value={draftReq.pincode}
                        onChange={(e) => setDraftReq({ ...draftReq, pincode: e.target.value })}
                        placeholder="560001"
                        className="w-full px-3 py-2 text-xs font-mono tabular-nums bg-white border border-slate-200 rounded-lg disabled:bg-slate-50 disabled:text-slate-600 focus:outline-hidden focus:border-blue-500"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {renderBasicAgencyKycSection(!canEditStage1Initiation)}

              {renderCibilCheckSection(!canEditStage1Initiation)}

              <div className="pt-6 border-t border-slate-100">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Business Justification
                </label>
                <textarea
                  disabled={!canEditStage1Initiation}
                  rows={2}
                  value={draftReq.businessJustification}
                  onChange={(e) =>
                    setDraftReq({ ...draftReq, businessJustification: e.target.value })
                  }
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg disabled:bg-slate-50 disabled:text-slate-600 focus:outline-hidden focus:border-blue-500"
                />
              </div>

              {renderNcmRecommendationSection(
                !canEditStage1NcmReco,
                isStageCompleted('REQUEST_GENERATION')
                  ? 'COMPLETED'
                  : isDraftPendingNcmReco
                  ? 'STAGE1B'
                  : 'STAGE1A'
              )}

              {/* Recommender Actions (Reject / Save Draft / Submit) */}
              {canEditStage1Initiation && (
                <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      openMakerRejectModal(
                        'DETAIL',
                        'Initiation & Screening',
                        draftReq.cibilDetails?.remarks || ''
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-rose-200 bg-white text-rose-700 hover:bg-rose-50 text-xs font-medium cursor-pointer whitespace-nowrap"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>Reject</span>
                  </button>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleSaveCurrentStageOnly}
                      className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                    >
                      Save Draft
                    </button>
                    <button
                      type="button"
                      onClick={handleSubmitStage1ForRecommendation}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                    >
                      <span>Submit</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}

              {/* Approver Actions (Send Back / Reject / Approve) */}
              {canEditStage1NcmReco && (
                <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        openSendBackModal(
                          'NCM_APPROVER',
                          'NCM Authority (Approver)',
                          'Initiation & Screening (Recommender)',
                          draftReq.ncmRecommendation?.remarks || ''
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-amber-200 bg-white text-amber-800 hover:bg-amber-50 text-xs font-medium cursor-pointer whitespace-nowrap"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Send Back</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleNcmRecommendationDecision('REJECT')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-rose-200 bg-white text-rose-700 hover:bg-rose-50 text-xs font-medium cursor-pointer whitespace-nowrap"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Reject</span>
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleNcmRecommendationDecision('RECOMMEND')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Approve</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* STAGE 2: VERIFICATION & BILLING-LINKED COMMERCIALS MATRIX */}
          {activeInspectStage === 'VERIFICATION' && (() => {
            const targetVerLabel = `v${
              draftReq.targetVersionNumber ||
              (draftReq.requestType && draftReq.requestType !== 'NEW'
                ? (draftReq.baseVersionNumber || 1) + 1
                : 1)
            }.0`;
            const rawGeoVal =
              draftReq.draftFinal.finalServiceGeoLimit !== undefined &&
              draftReq.draftFinal.finalServiceGeoLimit !== ''
                ? draftReq.draftFinal.finalServiceGeoLimit
                : draftReq.serviceGeoLimit;
            const parsedGeoKm =
              typeof rawGeoVal === 'number'
                ? rawGeoVal
                : parseInt(String(rawGeoVal || '').replace(/\D+/g, ''), 10) || '';
            const feeCap =
              draftReq.committeeApproval?.approvedMaxFeeCap ||
              draftReq.ncmRecommendation?.suggestedMaxFeeCap ||
              draftReq.ncmApproval.approvedMaxFeeCap ||
              0;
            const rcuStatusMeta =
              currentRcuDetails.reportStatus === 'POSITIVE'
                ? { label: 'Positive / Clear', cls: 'text-emerald-700' }
                : currentRcuDetails.reportStatus === 'REFER' ||
                  currentRcuDetails.reportStatus === 'WAIVED'
                ? {
                    label: currentRcuDetails.reportStatus === 'REFER' ? 'Refer / Conditional' : 'Waived',
                    cls: 'text-amber-700',
                  }
                : currentRcuDetails.reportStatus === 'NEGATIVE'
                ? { label: 'Negative / Adverse', cls: 'text-rose-700' }
                : currentRcuDetails.reportStatus === 'INITIATED'
                ? { label: 'Initiated', cls: 'text-blue-700' }
                : { label: 'Pending', cls: 'text-slate-500' };

            const isAwaitingCommitteeApproval = isStageActive('COMMITTEE_APPROVAL');
            const isStep2AComplete =
              isAwaitingCommitteeApproval || isStageCompleted('VERIFICATION');
            const showCommitteeSection =
              isAwaitingCommitteeApproval ||
              isStageCompleted('VERIFICATION') ||
              Boolean(
                draftReq.committeeApproval?.committeeRefNo ||
                  (draftReq.committeeApproval?.decision &&
                    draftReq.committeeApproval.decision !== 'PENDING')
              );

            return (
            <div className="space-y-7">
              {/* Minimal Inline Sub-Step Status Strip (2A Maker / 2B Checker) */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100 text-xs">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span
                    className={`inline-flex items-center gap-1.5 font-medium ${
                      isStep2AComplete ? 'text-emerald-700' : 'text-blue-700 font-semibold'
                    }`}
                  >
                    {isStep2AComplete ? (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    ) : (
                      <Clock className="w-3.5 h-3.5" />
                    )}
                    <span>Due Diligence &amp; Commercials (Recommender)</span>
                  </span>
                  <span className="text-slate-300">/</span>
                  <span
                    className={`inline-flex items-center gap-1.5 font-medium ${
                      isStageCompleted('VERIFICATION')
                        ? 'text-emerald-700'
                        : isAwaitingCommitteeApproval
                        ? 'text-blue-700 font-semibold'
                        : 'text-slate-400'
                    }`}
                  >
                    {isStageCompleted('VERIFICATION') ? (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    ) : (
                      <Lock className="w-3 h-3" />
                    )}
                    <span>Committee Authority (Approver)</span>
                  </span>
                </div>
                {draftReq.verificationDetails?.completedBy && (
                  <span className="text-xs text-slate-500 tabular-nums">
                    Submitted by{' '}
                    <span className="font-medium text-slate-700">
                      {draftReq.verificationDetails.completedBy}
                    </span>
                    {draftReq.verificationDetails.completedAt
                      ? ` · ${draftReq.verificationDetails.completedAt}`
                      : ''}
                  </span>
                )}
              </div>

              {isStageActive('VERIFICATION') && !canInitiateAndRunCibil &&
                renderRoleGateBanner(
                  'Due Diligence & Commercials (Recommender)',
                  'Recommender / Credit Manager (BANK_ADMIN / BRANCH_OPS)',
                  'Committee Authority approval unlocks automatically once the Recommender submits verification and charges.'
                )}

              {/* 1. Statutory & KYC Verification (Clean 5-Column Table — API Provider/Endpoint Configured in System Masters) */}
              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="text-sm font-semibold text-slate-900">
                      KYC &amp; Identification Verification
                    </h4>
                    <span className="text-xs text-slate-300">&middot;</span>
                    <span
                      className={`text-xs font-medium tabular-nums ${
                        completedMandatoryVerChecks.length === mandatoryVerChecks.length
                          ? 'text-emerald-700'
                          : 'text-slate-500'
                      }`}
                    >
                      {completedMandatoryVerChecks.length}/{mandatoryVerChecks.length} mandatory verified
                    </span>
                  </div>
                  {!isInspectedReadOnly && (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setIsAddIdCheckModalOpen(true)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium whitespace-nowrap cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5 text-blue-600" />
                        <span>Add Check</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleRunAllVerificationApis}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium whitespace-nowrap cursor-pointer"
                      >
                        <Play className="w-3 h-3" />
                        <span>Run All</span>
                      </button>
                    </div>
                  )}
                </div>

                <div className="border border-slate-200 rounded-xl overflow-x-auto bg-white">
                  <table className="w-full text-left border-collapse text-xs min-w-[680px]">
                    <thead>
                      <tr className="bg-slate-50/70 border-b border-slate-200 text-[11px] font-medium text-slate-500">
                        <th className="py-2.5 px-3.5">Check</th>
                        <th className="py-2.5 px-3 w-48">Identifier</th>
                        <th className="py-2.5 px-3 w-36">Action</th>
                        <th className="py-2.5 px-3">Response / Ref</th>
                        <th className="py-2.5 px-3 w-32">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {statutoryVerificationChecks.map((chk) => {
                        const isRunning = Boolean(runningCheckIds[chk.id]);
                        const isCustomAdded = chk.id.startsWith('CUSTOM-ID-');
                        return (
                          <tr key={chk.id} className="align-middle hover:bg-slate-50/40">
                            <td className="py-2.5 px-3.5">
                              <div className="font-medium text-slate-900 flex items-center gap-1.5">
                                <span>{chk.checkName}</span>
                                {chk.mandatory && <span className="text-rose-500">*</span>}
                                {isCustomAdded && !isInspectedReadOnly && (
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveCustomVerificationCheck(chk.id)}
                                    className="ml-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                                    title="Remove additional check"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                )}
                              </div>
                              <div className="text-[11px] font-mono text-slate-400">
                                {chk.checkCode}
                              </div>
                            </td>
                            <td className="py-2.5 px-3">
                              {isInspectedReadOnly ? (
                                <span className="font-mono text-slate-700">
                                  {chk.inputValue || '—'}
                                </span>
                              ) : (
                                <input
                                  type="text"
                                  value={chk.inputValue || ''}
                                  onChange={(e) =>
                                    handleUpdateVerificationItem(chk.id, {
                                      inputValue: e.target.value.toUpperCase(),
                                    })
                                  }
                                  placeholder={`Enter ${chk.checkCode}...`}
                                  className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
                                />
                              )}
                            </td>
                            <td className="py-2.5 px-3">
                              <button
                                type="button"
                                disabled={isInspectedReadOnly || isRunning}
                                onClick={() => handleRunSingleVerificationApi(chk)}
                                className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-50 text-slate-700 text-xs font-medium whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
                              >
                                {isRunning ? (
                                  <>
                                    <Loader2 className="w-3 h-3 animate-spin text-blue-600" />
                                    <span>Validating...</span>
                                  </>
                                ) : (
                                  <>
                                    <Play className="w-3 h-3 text-blue-600" />
                                    <span>{chk.actionLabel || 'Validate'}</span>
                                  </>
                                )}
                              </button>
                            </td>
                            <td className="py-2.5 px-3 max-w-[240px]">
                              {chk.apiRefId || chk.responseSummary ? (
                                <div className="space-y-0.5">
                                  {chk.apiRefId && (
                                    <div className="text-[11px] font-mono text-slate-600 truncate">
                                      {chk.apiRefId}
                                    </div>
                                  )}
                                  {chk.responseSummary && (
                                    <div className="text-[11px] text-slate-500 leading-snug truncate" title={chk.responseSummary}>
                                      {chk.responseSummary}
                                    </div>
                                  )}
                                </div>
                              ) : (
                                <span className="text-slate-400">—</span>
                              )}
                            </td>
                            <td className="py-2.5 px-3">
                              {isInspectedReadOnly ? (
                                <span
                                  className={`font-medium ${
                                    chk.status === 'VERIFIED'
                                      ? 'text-emerald-700'
                                      : chk.status === 'INITIATED'
                                      ? 'text-blue-700'
                                      : chk.status === 'FAILED'
                                      ? 'text-rose-700'
                                      : chk.status === 'WAIVED'
                                      ? 'text-amber-700'
                                      : 'text-slate-500'
                                  }`}
                                >
                                  {chk.status === 'VERIFIED'
                                    ? 'Verified'
                                    : chk.status === 'INITIATED'
                                    ? 'Initiated'
                                    : chk.status === 'FAILED'
                                    ? 'Failed'
                                    : chk.status === 'WAIVED'
                                    ? 'Waived'
                                    : 'Pending'}
                                </span>
                              ) : (
                                <select
                                  value={chk.status}
                                  onChange={(e) =>
                                    handleUpdateVerificationItem(chk.id, {
                                      status: e.target.value as AgreementWorkflowVerificationItem['status'],
                                    })
                                  }
                                  className={`w-full px-2 py-1.5 rounded-lg border text-xs font-medium ${
                                    chk.status === 'VERIFIED'
                                      ? 'bg-emerald-50/70 border-emerald-200 text-emerald-700'
                                      : chk.status === 'INITIATED'
                                      ? 'bg-blue-50/70 border-blue-200 text-blue-700'
                                      : chk.status === 'FAILED'
                                      ? 'bg-rose-50/70 border-rose-200 text-rose-700'
                                      : chk.status === 'WAIVED'
                                      ? 'bg-amber-50/70 border-amber-200 text-amber-800'
                                      : 'bg-white border-slate-200 text-slate-600'
                                  }`}
                                >
                                  <option value="PENDING">Pending</option>
                                  <option value="INITIATED">Initiated</option>
                                  <option value="VERIFIED">Verified</option>
                                  <option value="FAILED">Failed</option>
                                  <option value="WAIVED">Waived</option>
                                </select>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* 2. Document Checklist (Moved before RCU — Clean Table with Add/Update Modal Form) */}
              <div className="pt-6 border-t border-slate-100 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="text-sm font-semibold text-slate-900">Document Checklist</h4>
                    <span className="text-xs text-slate-300">&middot;</span>
                    <span className="text-xs text-slate-500">
                      {draftReq.agencyTypeName || draftReq.agencyType}
                    </span>
                    <span className="text-xs text-slate-300">&middot;</span>
                    <span
                      className={`text-xs font-medium tabular-nums ${
                        collectedMandatoryDraftDocs.length === mandatoryDraftDocs.length
                          ? 'text-emerald-700'
                          : 'text-amber-700'
                      }`}
                    >
                      {collectedMandatoryDraftDocs.length}/{mandatoryDraftDocs.length} mandatory
                    </span>
                  </div>
                  {!isInspectedReadOnly && (
                    <button
                      type="button"
                      onClick={openAddDocModal}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium whitespace-nowrap cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5 text-blue-600" />
                      <span>Add Document</span>
                    </button>
                  )}
                </div>

                <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs min-w-[680px]">
                      <thead>
                        <tr className="bg-slate-50/70 border-b border-slate-200 text-[11px] font-medium text-slate-500">
                          <th className="py-2.5 px-3.5">Document</th>
                          <th className="py-2.5 px-3 w-36">Ref No</th>
                          <th className="py-2.5 px-3 w-52">File</th>
                          <th className="py-2.5 px-3 w-28">Date</th>
                          <th className="py-2.5 px-3 w-28">Status</th>
                          {!isInspectedReadOnly && <th className="py-2.5 px-3 w-24 text-right">Action</th>}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {hydratedDraftDocs.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="py-6 text-center text-slate-400">
                              No checklist documents mapped to this agency type.
                            </td>
                          </tr>
                        ) : (
                          hydratedDraftDocs.map((doc) => (
                            <tr key={doc.id} className="hover:bg-slate-50/40">
                              <td className="py-2.5 px-3.5 font-medium text-slate-900">
                                <span>{doc.docName}</span>
                                {doc.mandatory && (
                                  <span className="text-rose-500 ml-1" title="Mandatory">
                                    *
                                  </span>
                                )}
                              </td>
                              <td className="py-2.5 px-3 font-mono text-slate-600">
                                {doc.documentNumber || <span className="text-slate-400 font-sans">—</span>}
                              </td>
                              <td className="py-2.5 px-3">
                                {doc.fileName ? (
                                  <div
                                    className="flex items-center gap-1.5 text-slate-700 max-w-[200px]"
                                    title={doc.fileName}
                                  >
                                    <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                    <span className="truncate">{doc.fileName}</span>
                                  </div>
                                ) : (
                                  <span className="text-slate-400">—</span>
                                )}
                              </td>
                              <td className="py-2.5 px-3 font-mono text-slate-500 tabular-nums whitespace-nowrap">
                                {doc.uploadDate || '—'}
                              </td>
                              <td className="py-2.5 px-3 whitespace-nowrap">
                                <span
                                  className={`font-medium ${
                                    doc.status === 'VERIFIED'
                                      ? 'text-emerald-700'
                                      : doc.status === 'COLLECTED'
                                      ? 'text-blue-700'
                                      : 'text-slate-500'
                                  }`}
                                >
                                  {doc.status === 'VERIFIED'
                                    ? 'Verified'
                                    : doc.status === 'COLLECTED'
                                    ? 'Collected'
                                    : 'Pending'}
                                </span>
                              </td>
                              {!isInspectedReadOnly && (
                                <td className="py-2.5 px-3 text-right whitespace-nowrap">
                                  <div className="inline-flex items-center gap-1">
                                    <label
                                      className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 cursor-pointer"
                                      title={doc.fileName ? 'Replace file' : 'Upload file'}
                                    >
                                      <Upload className="w-3.5 h-3.5" />
                                      <input
                                        type="file"
                                        className="hidden"
                                        onChange={(e) => {
                                          const f = e.target.files?.[0];
                                          if (f) {
                                            handleUpdateDraftDocument(doc.id, {
                                              fileName: f.name,
                                              uploadDate: todayIso(),
                                              status: doc.status === 'PENDING' ? 'COLLECTED' : doc.status,
                                            });
                                          }
                                        }}
                                      />
                                    </label>
                                    <button
                                      type="button"
                                      onClick={() => openEditDocModal(doc)}
                                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                                      title="Update document details"
                                    >
                                      <Edit3 className="w-3.5 h-3.5" />
                                    </button>
                                    {doc.isAdditional && (
                                      <button
                                        type="button"
                                        onClick={() => handleRemoveAdditionalDraftDocument(doc.id)}
                                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                                        title="Remove document"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    )}
                                  </div>
                                </td>
                              )}
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* 3. Risk Containment Unit (RCU) Screening (After Document Checklist — Compact Summary + Modal Form) */}
              <div className="pt-6 border-t border-slate-100 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="text-sm font-semibold text-slate-900">
                      Risk Containment Unit (RCU) Screening
                    </h4>
                    <span className="text-xs text-slate-300">&middot;</span>
                    <span className={`text-xs font-semibold ${rcuStatusMeta.cls}`}>
                      {rcuStatusMeta.label}
                    </span>
                  </div>
                  {!isInspectedReadOnly && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleInitiateRcu}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium cursor-pointer whitespace-nowrap"
                      >
                        <Play className="w-3 h-3 text-blue-600" />
                        <span>{currentRcuDetails.rcuRefNumber ? 'Re-Initiate RCU' : 'Initiate RCU'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={openRcuFormModal}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs font-medium cursor-pointer whitespace-nowrap"
                      >
                        <Edit3 className="w-3.5 h-3.5 text-slate-500" />
                        <span>Update RCU Report</span>
                      </button>
                    </div>
                  )}
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50/40 px-4 py-3.5 space-y-2.5 text-xs">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div>
                      <div className="text-[11px] text-slate-500">RCU Reference</div>
                      <div className="font-mono font-medium text-slate-900 mt-0.5">
                        {currentRcuDetails.rcuRefNumber || '—'}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-500">Agency / Desk</div>
                      <div className="font-medium text-slate-900 mt-0.5 truncate">
                        {currentRcuDetails.rcuAgencyName || '—'}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-500">Report File</div>
                      <div className="font-medium text-slate-800 mt-0.5 truncate" title={currentRcuDetails.reportFileName || ''}>
                        {currentRcuDetails.reportFileName || <span className="text-slate-400 font-normal">Not uploaded</span>}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-500">Last Updated</div>
                      <div className="text-slate-700 mt-0.5 tabular-nums truncate">
                        {currentRcuDetails.reportSavedAt
                          ? `${currentRcuDetails.reportSavedAt.split(' ')[0]}${currentRcuDetails.reportSavedBy ? ` · ${currentRcuDetails.reportSavedBy}` : ''}`
                          : '—'}
                      </div>
                    </div>
                  </div>
                  {currentRcuDetails.remarks && (
                    <div className="pt-2 border-t border-slate-200/70 text-slate-600">
                      <span className="text-slate-400 mr-1.5">Observations:</span>
                      <span>{currentRcuDetails.remarks}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* 4. Billing-Linked Charges Matrix (Inline Row-Level Selection; Effective Date follows Agreement Effective Date) */}
              <div className="pt-6 border-t border-slate-100 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="text-sm font-semibold text-slate-900">
                        Charges Matrix &amp; Billing Schedule
                      </h4>
                      <span className="text-xs text-slate-300">&middot;</span>
                      <span className="text-xs font-mono font-medium text-slate-700">
                        {targetVerLabel}
                      </span>
                      {feeCap > 0 && (
                        <>
                          <span className="text-xs text-slate-300">&middot;</span>
                          <span className="text-xs text-slate-500 tabular-nums">
                            Fee Cap: ₹{feeCap.toLocaleString('en-IN')}
                          </span>
                        </>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Effective date automatically follows the Agreement Effective Date.
                    </p>
                  </div>
                  {!isInspectedReadOnly && (
                    <button
                      type="button"
                      onClick={handleAddDraftTariffRow}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5 text-blue-600" />
                      <span>Add Tariff</span>
                    </button>
                  )}
                </div>

                {/* Agreed Tariff Schedule Table (Inline Row-Level Selection) */}
                <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs min-w-[600px]">
                      <thead>
                        <tr className="bg-slate-50/70 border-b border-slate-200 text-[11px] font-medium text-slate-500">
                          <th className="py-2.5 px-3.5">Service Tier</th>
                          <th className="py-2.5 px-3">Initiation Code</th>
                          <th className="py-2.5 px-3 w-36">Agreed Fee (₹)</th>
                          <th className="py-2.5 px-3 w-24 text-center">Status</th>
                          {!isInspectedReadOnly && <th className="py-2.5 px-3 w-16 text-right">Action</th>}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {(draftReq.draftFinal.tariffs || []).length === 0 ? (
                          <tr>
                            <td colSpan={isInspectedReadOnly ? 4 : 5} className="py-6 text-center text-slate-400">
                              No tariff rates defined for {draftReq.agencyTypeName || draftReq.agencyType} yet.
                            </td>
                          </tr>
                        ) : (
                          draftReq.draftFinal.tariffs.map((t) => {
                            const isInactive = t.status === 'Inactive' || t.isActive === false;
                            const matchedTier = applicableTierOptions.find(
                              (opt) =>
                                opt.value === t.serviceTier ||
                                opt.code === t.serviceTier ||
                                opt.label === t.serviceTier
                            );
                            const currentTierVal = matchedTier?.value || t.serviceTier;
                            const currentTierDisplay =
                              matchedTier?.label ||
                              effectiveServiceTiers.find(
                                (st) => st.tierCode === t.serviceTier || st.tierName === t.serviceTier
                              )?.tierName ||
                              t.serviceTier;
                            const matchedInit = effectiveInitiationCodes.find(
                              (ic) => (resolveInitiationTariffKey(ic) || ic.name || ic.code) === t.serviceType
                            );
                            const initDisplayName = matchedInit?.name || matchedInit?.codeName || t.serviceType;

                            return (
                              <tr
                                key={t.id}
                                className={isInactive ? 'bg-slate-50/50 opacity-75' : 'hover:bg-slate-50/40'}
                              >
                                <td className="py-2 px-3.5">
                                  {isInspectedReadOnly ? (
                                    <span className="font-medium text-slate-900">{currentTierDisplay}</span>
                                  ) : (
                                    <select
                                      value={currentTierVal}
                                      onChange={(e) =>
                                        handleUpdateDraftTariffField(t.id, 'serviceTier', e.target.value)
                                      }
                                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg font-medium text-slate-800 focus:outline-hidden focus:border-blue-500 cursor-pointer"
                                    >
                                      {applicableTierOptions.map((opt) => (
                                        <option key={opt.value} value={opt.value}>
                                          {opt.label}
                                        </option>
                                      ))}
                                      {currentTierVal &&
                                        !applicableTierOptions.some((o) => o.value === currentTierVal) && (
                                          <option value={currentTierVal}>{currentTierDisplay}</option>
                                        )}
                                    </select>
                                  )}
                                </td>
                                <td className="py-2 px-3">
                                  {isInspectedReadOnly ? (
                                    <span className="text-slate-600">{initDisplayName}</span>
                                  ) : (
                                    <select
                                      value={t.serviceType}
                                      onChange={(e) =>
                                        handleUpdateDraftTariffField(t.id, 'serviceType', e.target.value)
                                      }
                                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg font-medium text-slate-800 focus:outline-hidden focus:border-blue-500 cursor-pointer"
                                    >
                                      {applicableInitiationCodes.map((ic) => {
                                        const val = resolveInitiationTariffKey(ic) || ic.name || ic.code;
                                        const displayName =
                                          ic.name || ic.codeName || ic.serviceType || ic.code;
                                        return (
                                          <option key={ic.id || ic.code} value={val}>
                                            {displayName}
                                          </option>
                                        );
                                      })}
                                      {t.serviceType &&
                                        !applicableInitiationCodes.some(
                                          (ic) =>
                                            (resolveInitiationTariffKey(ic) || ic.name || ic.code) ===
                                            t.serviceType
                                        ) && <option value={t.serviceType}>{initDisplayName}</option>}
                                    </select>
                                  )}
                                </td>
                                <td className="py-2 px-3">
                                  {isInspectedReadOnly ? (
                                    <span className="font-mono font-semibold text-slate-900 tabular-nums">
                                      ₹{t.charge.toLocaleString('en-IN')}
                                    </span>
                                  ) : (
                                    <div className="relative">
                                      <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 font-medium">
                                        ₹
                                      </span>
                                      <input
                                        type="number"
                                        min="0"
                                        step="100"
                                        value={t.charge}
                                        onChange={(e) =>
                                          handleUpdateDraftTariffField(t.id, 'charge', e.target.value)
                                        }
                                        className="w-full pl-6 pr-2.5 py-1.5 text-xs font-mono font-semibold tabular-nums bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-hidden focus:border-blue-500"
                                      />
                                    </div>
                                  )}
                                </td>
                                <td className="py-2 px-3 text-center">
                                  {isInspectedReadOnly ? (
                                    <span
                                      className={`font-medium ${
                                        isInactive ? 'text-slate-400' : 'text-emerald-700'
                                      }`}
                                    >
                                      {isInactive ? 'Inactive' : 'Active'}
                                    </span>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => handleToggleDraftTariffStatus(t.id)}
                                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer ${
                                        isInactive
                                          ? 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200'
                                          : 'bg-emerald-50/70 text-emerald-700 border-emerald-200 hover:bg-slate-50 hover:text-slate-600 hover:border-slate-200'
                                      }`}
                                    >
                                      <span
                                        className={`w-1.5 h-1.5 rounded-full ${
                                          isInactive ? 'bg-slate-400' : 'bg-emerald-500'
                                        }`}
                                      />
                                      <span>{isInactive ? 'Inactive' : 'Active'}</span>
                                    </button>
                                  )}
                                </td>
                                {!isInspectedReadOnly && (
                                  <td className="py-2 px-3 text-right whitespace-nowrap">
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveDraftTariff(t.id)}
                                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                                      title="Remove tariff rate"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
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

                {/* Compact Service Geo Limit (KM) */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3 px-4 rounded-xl border border-slate-200 bg-slate-50/40">
                  <div className="text-xs">
                    <span className="font-semibold text-slate-900">Service Geo Limit (KM)</span>
                    <span className="text-slate-400 mx-1.5">&middot;</span>
                    <span className="text-slate-500">Radius before OGL surcharges apply</span>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <div className="relative w-24">
                      <input
                        disabled={isInspectedReadOnly}
                        type="number"
                        min="0"
                        step="1"
                        placeholder="25"
                        value={parsedGeoKm}
                        onChange={(e) => {
                          const v = e.target.value;
                          const formatted = v === '' ? '' : `${Number(v)} KM`;
                          setDraftReq({
                            ...draftReq,
                            serviceGeoLimit: formatted,
                            draftFinal: {
                              ...draftReq.draftFinal,
                              finalServiceGeoLimit: formatted,
                            },
                          });
                        }}
                        className="w-full pl-2.5 pr-8 py-1.5 text-xs font-mono font-semibold tabular-nums bg-white border border-slate-200 rounded-lg disabled:bg-slate-50 disabled:text-slate-600 focus:outline-hidden focus:border-blue-500"
                      />
                      <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[11px] text-slate-400">
                        KM
                      </span>
                    </div>
                    {!isInspectedReadOnly && (
                      <div className="flex items-center gap-1">
                        {[15, 25, 35, 50, 75].map((km) => (
                          <button
                            key={km}
                            type="button"
                            onClick={() =>
                              setDraftReq({
                                ...draftReq,
                                serviceGeoLimit: `${km} KM`,
                                draftFinal: {
                                  ...draftReq.draftFinal,
                                  finalServiceGeoLimit: `${km} KM`,
                                },
                              })
                            }
                            className={`px-2 py-1 rounded-md text-[11px] font-medium border transition-colors cursor-pointer tabular-nums ${
                              Number(parsedGeoKm) === km
                                ? 'bg-blue-50 border-blue-200 text-blue-700'
                                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                            }`}
                          >
                            {km}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Extra Charges & OGL Surcharges Table (Inline Row-Level Selection) */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h5 className="text-xs font-semibold text-slate-800">
                      Extra Charges &amp; Out-of-Geo-Limit (OGL) Surcharges
                    </h5>
                    {!isInspectedReadOnly && (
                      <button
                        type="button"
                        onClick={handleAddDraftExtraChargeRow}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium cursor-pointer whitespace-nowrap"
                      >
                        <Plus className="w-3.5 h-3.5 text-blue-600" />
                        <span>Add Extra Charge</span>
                      </button>
                    )}
                  </div>

                  <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs min-w-[600px]">
                        <thead>
                          <tr className="bg-slate-50/70 border-b border-slate-200 text-[11px] font-medium text-slate-500">
                            <th className="py-2.5 px-3.5">Charge Type</th>
                            <th className="py-2.5 px-3 w-32">Rate (₹)</th>
                            <th className="py-2.5 px-3">Conditions</th>
                            <th className="py-2.5 px-3 w-24 text-center">Status</th>
                            {!isInspectedReadOnly && <th className="py-2.5 px-3 w-16 text-right">Action</th>}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {(draftReq.draftFinal.extraCharges || []).length === 0 ? (
                            <tr>
                              <td colSpan={isInspectedReadOnly ? 4 : 5} className="py-5 text-center text-slate-400">
                                No extra charges configured.
                              </td>
                            </tr>
                          ) : (
                            draftReq.draftFinal.extraCharges.map((ec) => {
                              const isInactive = ec.status === 'Inactive' || ec.isActive === false;
                              const extraPool =
                                applicableExtraMasters.length > 0
                                  ? applicableExtraMasters
                                  : effectiveExtraCharges;
                              const matchedMaster = effectiveExtraCharges.find(
                                (m) => m.chargeCode === ec.chargeType
                              );
                              const displayName =
                                matchedMaster?.chargeName ||
                                (ec.chargeType === 'OGL' ? 'Out of Geo Limit' : ec.chargeType);

                              return (
                                <tr
                                  key={ec.id}
                                  className={isInactive ? 'bg-slate-50/50 opacity-75' : 'hover:bg-slate-50/40'}
                                >
                                  <td className="py-2 px-3.5">
                                    {isInspectedReadOnly ? (
                                      <span className="font-medium text-slate-900">{displayName}</span>
                                    ) : (
                                      <select
                                        value={ec.chargeType}
                                        onChange={(e) =>
                                          handleUpdateDraftExtraChargeField(
                                            ec.id,
                                            'chargeType',
                                            e.target.value
                                          )
                                        }
                                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg font-medium text-slate-800 focus:outline-hidden focus:border-blue-500 cursor-pointer"
                                      >
                                        {extraPool.map((m) => (
                                          <option key={m.id || m.chargeCode} value={m.chargeCode}>
                                            {m.chargeName}
                                          </option>
                                        ))}
                                        {ec.chargeType &&
                                          !extraPool.some((m) => m.chargeCode === ec.chargeType) && (
                                            <option value={ec.chargeType}>{displayName}</option>
                                          )}
                                      </select>
                                    )}
                                  </td>
                                  <td className="py-2 px-3">
                                    {isInspectedReadOnly ? (
                                      <span className="font-mono font-semibold text-slate-900 tabular-nums">
                                        ₹{ec.charge.toLocaleString('en-IN')}
                                      </span>
                                    ) : (
                                      <div className="relative">
                                        <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 font-medium">
                                          ₹
                                        </span>
                                        <input
                                          type="number"
                                          min="0"
                                          step="5"
                                          value={ec.charge}
                                          onChange={(e) =>
                                            handleUpdateDraftExtraChargeField(
                                              ec.id,
                                              'charge',
                                              e.target.value
                                            )
                                          }
                                          className="w-full pl-6 pr-2.5 py-1.5 text-xs font-mono font-semibold tabular-nums bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-hidden focus:border-blue-500"
                                        />
                                      </div>
                                    )}
                                  </td>
                                  <td className="py-2 px-3">
                                    {isInspectedReadOnly ? (
                                      <span className="text-slate-600">{ec.notes || '—'}</span>
                                    ) : (
                                      <input
                                        type="text"
                                        placeholder="e.g., Per KM beyond geo limit"
                                        value={ec.notes || ''}
                                        onChange={(e) =>
                                          handleUpdateDraftExtraChargeField(
                                            ec.id,
                                            'notes',
                                            e.target.value
                                          )
                                        }
                                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-hidden focus:border-blue-500"
                                      />
                                    )}
                                  </td>
                                  <td className="py-2 px-3 text-center">
                                    {isInspectedReadOnly ? (
                                      <span
                                        className={`font-medium ${
                                          isInactive ? 'text-slate-400' : 'text-emerald-700'
                                        }`}
                                      >
                                        {isInactive ? 'Inactive' : 'Active'}
                                      </span>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => handleToggleDraftExtraChargeStatus(ec.id)}
                                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer ${
                                          isInactive
                                            ? 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200'
                                            : 'bg-emerald-50/70 text-emerald-700 border-emerald-200 hover:bg-slate-50 hover:text-slate-600 hover:border-slate-200'
                                        }`}
                                      >
                                        <span
                                          className={`w-1.5 h-1.5 rounded-full ${
                                            isInactive ? 'bg-slate-400' : 'bg-emerald-500'
                                          }`}
                                        />
                                        <span>{isInactive ? 'Inactive' : 'Active'}</span>
                                      </button>
                                    )}
                                  </td>
                                  {!isInspectedReadOnly && (
                                    <td className="py-2 px-3 text-right whitespace-nowrap">
                                      <button
                                        type="button"
                                        onClick={() => handleRemoveDraftExtraCharge(ec.id)}
                                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                                        title="Remove extra charge"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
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
              </div>

              <div className="pt-4 border-t border-slate-100">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Verification &amp; Commercials Summary Remarks
                </label>
                <textarea
                  disabled={isInspectedReadOnly}
                  rows={2}
                  value={draftReq.verificationDetails?.overallRemarks || ''}
                  onChange={(e) =>
                    setDraftReq({
                      ...draftReq,
                      verificationDetails: {
                        ...(draftReq.verificationDetails || { checks: hydratedVerificationChecks }),
                        checks: hydratedVerificationChecks,
                        overallRemarks: e.target.value,
                      },
                    })
                  }
                  placeholder="Enter PAN/GST/UDYAM/ITR/RCU observations, tariff notes, or exception waivers..."
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg disabled:bg-slate-50 disabled:text-slate-600 focus:outline-hidden focus:border-blue-500"
                />
              </div>

              {!isInspectedReadOnly && (
                <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        openSendBackModal(
                          'VERIFICATION_RECO',
                          'Due Diligence & Approval (Recommender)',
                          'Initiation & Screening (Recommender)',
                          draftReq.verificationDetails?.overallRemarks || ''
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-amber-200 bg-white text-amber-800 hover:bg-amber-50 text-xs font-medium cursor-pointer whitespace-nowrap"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Send Back</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        openMakerRejectModal(
                          'DETAIL',
                          'Due Diligence & Approval',
                          draftReq.verificationDetails?.overallRemarks || ''
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-rose-200 bg-white text-rose-700 hover:bg-rose-50 text-xs font-medium cursor-pointer whitespace-nowrap"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Reject</span>
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleSaveCurrentStageOnly}
                      className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                    >
                      Save Draft
                    </button>
                    <button
                      type="button"
                      onClick={handleAdvanceFromVerification}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                    >
                      <span>Submit</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}

              {/* COMMITTEE AUTHORITY APPROVAL (APPROVER) */}
              {(() => {
                const committee = draftReq.committeeApproval || {
                  committeeRefNo: draftReq.ncmApproval?.approvalRefNo || '',
                  committeeName: 'Empanelment & Vendor Approval Committee',
                  meetingDate: todayIso(),
                  chairpersonName: draftReq.ncmApproval?.approverName || '',
                  committeeMembers: 'NCM, Head - Collateral Ops, Credit Risk Representative',
                  decision: draftReq.ncmApproval?.decision || ('PENDING' as const),
                  approvedMaxFeeCap:
                    draftReq.ncmRecommendation?.suggestedMaxFeeCap ??
                    draftReq.ncmApproval?.approvedMaxFeeCap ??
                    15000,
                  conditions: draftReq.ncmApproval?.conditions || '',
                  remarks: draftReq.ncmApproval?.remarks || '',
                };
                const maxProposedFee =
                  draftReq.draftFinal.tariffs && draftReq.draftFinal.tariffs.length > 0
                    ? Math.max(...draftReq.draftFinal.tariffs.map((t) => Number(t.charge) || 0))
                    : 0;

                if (!showCommitteeSection) {
                  return (
                    <div className="pt-6 border-t border-slate-200">
                      <div className="px-4 py-3 rounded-lg border border-slate-200 bg-slate-50/60 flex items-center justify-between gap-3 flex-wrap text-xs">
                        <div className="flex items-center gap-2 text-slate-700">
                          <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="font-semibold text-slate-900">
                            Committee Authority (Approver)
                          </span>
                          <span className="text-slate-400">&middot;</span>
                          <span className="text-slate-500">
                            Unlocks for Committee Approval Authority once Due Diligence &amp; Charges Matrix are submitted by the Recommender.
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                }

                return (
                  <div className="pt-6 border-t border-slate-200 space-y-5">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div>
                        <h4 className="text-sm font-semibold text-slate-900">
                          Committee Approval
                        </h4>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Approver review of KYC/RCU outcome, billing-linked charges matrix, and fee cap before Legal Drafting.
                        </p>
                      </div>
                      <span
                        className={`text-xs font-medium ${
                          isStageCompleted('VERIFICATION')
                            ? 'text-emerald-700'
                            : isAwaitingCommitteeApproval
                            ? 'text-blue-700'
                            : 'text-slate-500'
                        }`}
                      >
                        {isStageCompleted('VERIFICATION')
                          ? 'Committee Approved'
                          : isAwaitingCommitteeApproval
                          ? 'Awaiting Committee Approval'
                          : committee.decision}
                      </span>
                    </div>

                    {isAwaitingCommitteeApproval &&
                      !canActionNcm &&
                      renderRoleGateBanner(
                        'Committee Authority (Approver)',
                        'Committee Approval Authority (CREDIT_RISK_MANAGER)',
                        'Switch persona to Priya Nair (Chief Credit Risk Approver) to review verified KYC/RCU & charges matrix and approve for Legal Drafting.'
                      )}

                    {/* Renewal / Amendment Justification Strip */}
                    {(draftReq.requestType === 'RENEWAL' || draftReq.requestType === 'AMENDMENT') && (
                      <div className="px-4 py-3 rounded-lg border border-slate-200 bg-slate-50/60 text-xs space-y-1">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <div className="flex items-center gap-2 font-semibold text-slate-900">
                            <span>
                              {draftReq.requestType === 'RENEWAL'
                                ? 'Renewal Justification'
                                : 'Amendment Justification'}
                            </span>
                            {draftReq.parentAgreementId && (
                              <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                                {draftReq.parentAgreementId} · v{draftReq.baseVersionNumber || 1}.0 &rarr; v
                                {draftReq.targetVersionNumber || (draftReq.baseVersionNumber || 1) + 1}.0
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] text-slate-500">
                            Initiated by {draftReq.requestedBy} · {draftReq.requestedAt}
                          </span>
                        </div>
                        <p className="text-xs leading-relaxed text-slate-700">
                          {draftReq.amendmentReason || draftReq.businessJustification}
                        </p>
                      </div>
                    )}

                    {/* Pre-Legal Verification & Commercials Dossier Strip */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span className="text-xs font-semibold text-slate-900">
                          Verified Dossier Summary
                        </span>
                        {draftReq.ncmRecommendation?.recommendationStatus && (
                          <span className="text-[11px] text-slate-500">
                            NCM Authority:{' '}
                            <span className="font-semibold text-slate-800">
                              {draftReq.ncmRecommendation.recommendationStatus}
                            </span>
                            {draftReq.ncmRecommendation.recommendedBy
                              ? ` (${draftReq.ncmRecommendation.recommendedBy})`
                              : ''}
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-2 lg:grid-cols-5 rounded-xl border border-slate-200 bg-slate-50/40 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 text-xs">
                        <div className="p-3">
                          <div className="text-[11px] font-medium text-slate-500">Entity PAN &amp; CIBIL</div>
                          <div className="font-mono font-semibold text-slate-900 mt-0.5 tabular-nums">
                            {draftReq.kycDetails.entityPan || '—'}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                            {draftReq.cibilDetails.commercialCmrRank || 'N/A'} · Score{' '}
                            {draftReq.cibilDetails.principalCibilScore || 'N/A'}
                          </div>
                        </div>
                        <div className="p-3">
                          <div className="text-[11px] font-medium text-slate-500">KYC Verification</div>
                          <div className="font-semibold text-emerald-700 mt-0.5 tabular-nums">
                            {completedMandatoryVerChecks.length}/{mandatoryVerChecks.length} Mandatory
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                            {statutoryVerificationChecks.length} total checks
                          </div>
                        </div>
                        <div className="p-3">
                          <div className="text-[11px] font-medium text-slate-500">RCU Screening</div>
                          <div className="font-semibold text-emerald-700 mt-0.5">
                            {currentRcuDetails.reportStatus}
                          </div>
                          <div className="text-[11px] text-slate-500 truncate mt-0.5">
                            {currentRcuDetails.reportFileName || currentRcuDetails.rcuRefNumber || '—'}
                          </div>
                        </div>
                        <div className="p-3">
                          <div className="text-[11px] font-medium text-slate-500">Charges Matrix</div>
                          <div className="font-semibold text-slate-900 mt-0.5 tabular-nums">
                            {draftReq.draftFinal.tariffs.length} Tariff(s) ·{' '}
                            {draftReq.draftFinal.extraCharges.length} Extra
                          </div>
                          <div className="text-[11px] text-slate-500 font-mono mt-0.5 tabular-nums">
                            Max ₹{maxProposedFee.toLocaleString('en-IN')}
                          </div>
                        </div>
                        <div className="p-3">
                          <div className="text-[11px] font-medium text-slate-500">Documents</div>
                          <div className="font-semibold text-emerald-700 mt-0.5 tabular-nums">
                            {collectedMandatoryDraftDocs.length}/{mandatoryDraftDocs.length} Mandatory
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                            {hydratedDraftDocs.length} mapped items
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Committee Resolution Inputs */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Committee Resolution Ref No *
                        </label>
                        <input
                          disabled={!canEditCommittee}
                          type="text"
                          value={committee.committeeRefNo}
                          onChange={(e) =>
                            setDraftReq({
                              ...draftReq,
                              committeeApproval: { ...committee, committeeRefNo: e.target.value },
                            })
                          }
                          placeholder="COM-APR-2026-XXX"
                          className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:bg-slate-50 disabled:text-slate-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Committee Name
                        </label>
                        <input
                          disabled={!canEditCommittee}
                          type="text"
                          value={committee.committeeName}
                          onChange={(e) =>
                            setDraftReq({
                              ...draftReq,
                              committeeApproval: { ...committee, committeeName: e.target.value },
                            })
                          }
                          placeholder="Empanelment & Vendor Approval Committee"
                          className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:bg-slate-50 disabled:text-slate-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Meeting / Decision Date *
                        </label>
                        <input
                          disabled={!canEditCommittee}
                          type="date"
                          value={committee.meetingDate}
                          onChange={(e) =>
                            setDraftReq({
                              ...draftReq,
                              committeeApproval: { ...committee, meetingDate: e.target.value },
                            })
                          }
                          className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:bg-slate-50 disabled:text-slate-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Committee Chairperson / Approver *
                        </label>
                        <input
                          disabled={!canEditCommittee}
                          type="text"
                          value={
                            committee.chairpersonName ||
                            (canEditCommittee ? currentUser?.name || '' : '')
                          }
                          onChange={(e) =>
                            setDraftReq({
                              ...draftReq,
                              committeeApproval: { ...committee, chairpersonName: e.target.value },
                            })
                          }
                          placeholder="e.g., Priya Nair (Chief Credit Risk Approver)"
                          className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:bg-slate-50 disabled:text-slate-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Committee Quorum / Members
                        </label>
                        <input
                          disabled={!canEditCommittee}
                          type="text"
                          value={committee.committeeMembers || ''}
                          onChange={(e) =>
                            setDraftReq({
                              ...draftReq,
                              committeeApproval: { ...committee, committeeMembers: e.target.value },
                            })
                          }
                          placeholder="NCM, Head - Collateral Ops, Credit Risk Rep"
                          className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:bg-slate-50 disabled:text-slate-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Sanctioned Max Per-Case Fee Cap (₹)
                        </label>
                        <input
                          disabled={!canEditCommittee}
                          type="number"
                          value={committee.approvedMaxFeeCap ?? ''}
                          onChange={(e) =>
                            setDraftReq({
                              ...draftReq,
                              committeeApproval: {
                                ...committee,
                                approvedMaxFeeCap: Number(e.target.value) || 0,
                              },
                            })
                          }
                          className="w-full px-3 py-2 text-xs font-mono tabular-nums bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:bg-slate-50 disabled:text-slate-500"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Sanction Conditions / SLA Covenants
                      </label>
                      <input
                        disabled={!canEditCommittee}
                        type="text"
                        value={committee.conditions || ''}
                        onChange={(e) =>
                          setDraftReq({
                            ...draftReq,
                            committeeApproval: { ...committee, conditions: e.target.value },
                          })
                        }
                        placeholder="e.g., Standard 48-hour SLA, quarterly audit, tariff valid for 2 years..."
                        className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:bg-slate-50 disabled:text-slate-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Committee Minutes / Remarks
                      </label>
                      <textarea
                        disabled={!canEditCommittee}
                        rows={2}
                        value={committee.remarks || ''}
                        onChange={(e) =>
                          setDraftReq({
                            ...draftReq,
                            committeeApproval: { ...committee, remarks: e.target.value },
                          })
                        }
                        placeholder="Enter committee resolution notes, tariff sanction observations, or clarification points..."
                        className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:bg-slate-50 disabled:text-slate-500"
                      />
                    </div>

                    {canEditCommittee && (
                      <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              openSendBackModal(
                                'COMMITTEE_APPROVER',
                                'Committee Authority (Approver)',
                                'Due Diligence & Approval (Recommender)',
                                committee.remarks || ''
                              )
                            }
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-amber-200 bg-white text-amber-800 hover:bg-amber-50 text-xs font-medium cursor-pointer whitespace-nowrap"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Send Back</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCommitteeDecision('REJECTED')}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-rose-200 bg-white text-rose-700 text-xs font-medium hover:bg-rose-50 cursor-pointer whitespace-nowrap"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Reject</span>
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleCommitteeDecision('APPROVED')}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Approve</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
            );
          })()}

          {/* LEGAL DRAFTING & VETTING (CLEAN & MINIMAL — RECOMMENDER -> LEGAL APPROVER) */}
          {activeInspectStage === 'LEGAL_CONCURRENCE' && (() => {
            const legal = draftReq.legalConcurrence;
            const selectedTemplate =
              (legal.draftTemplateId
                ? effectiveTemplates.find((t) => t.id === legal.draftTemplateId)
                : undefined) ||
              effectiveTemplates.find((t) => t.templateName === legal.draftTemplateName) ||
              findDefaultTemplateForRequest(effectiveTemplates, draftReq) ||
              effectiveTemplates[0];
            const hasGeneratedDraft = Boolean(
              legal.generatedDraftCopyName || legal.vettedDraftContent
            );
            const isDraftLocked = Boolean(legal.draftLocked);
            const hasDeviation = Boolean(legal.hasClauseDeviation);
            const canModifyDraftTemplate =
              (canEditLegalDraftInitiator || canEditLegalConcurrence) && !isDraftLocked;
            const isDraftPrepComplete =
              isDraftPendingLegalAuth || isStageCompleted('LEGAL_CONCURRENCE');
            const showLegalAuthSection =
              isDraftPendingLegalAuth ||
              isStageCompleted('LEGAL_CONCURRENCE') ||
              (legal.decision && legal.decision !== 'PENDING');

            return (
            <div className="space-y-6">
              {/* Clean Inline Sub-Phase Strip (Recommender / Approver) */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100 text-xs">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span
                    className={`inline-flex items-center gap-1.5 font-medium ${
                      isDraftPrepComplete ? 'text-emerald-700' : 'text-blue-700 font-semibold'
                    }`}
                  >
                    {isDraftPrepComplete ? (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    ) : (
                      <Clock className="w-3.5 h-3.5" />
                    )}
                    <span>Contract Draft Preparation (Recommender)</span>
                  </span>
                  <span className="text-slate-300">/</span>
                  <span
                    className={`inline-flex items-center gap-1.5 font-medium ${
                      isStageCompleted('LEGAL_CONCURRENCE')
                        ? 'text-emerald-700'
                        : isDraftPendingLegalAuth
                        ? 'text-blue-700 font-semibold'
                        : 'text-slate-400'
                    }`}
                  >
                    {isStageCompleted('LEGAL_CONCURRENCE') ? (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    ) : (
                      <Lock className="w-3 h-3" />
                    )}
                    <span>Legal Vetting &amp; Lock (Approver)</span>
                  </span>
                </div>
                {legal.submittedForLegalAuthBy && (
                  <span className="text-xs text-slate-500 tabular-nums">
                    Submitted by{' '}
                    <span className="font-medium text-slate-700">
                      {legal.submittedForLegalAuthBy}
                    </span>
                    {legal.submittedForLegalAuthAt ? ` · ${legal.submittedForLegalAuthAt}` : ''}
                  </span>
                )}
              </div>

              {isStageActive('LEGAL_CONCURRENCE') &&
                !isDraftPendingLegalAuth &&
                !canInitiateAndRunCibil &&
                renderRoleGateBanner(
                  'Contract Draft Preparation (Recommender)',
                  'Recommender / Credit Manager (BANK_ADMIN / BRANCH_OPS)',
                  'Legal Team approval unlocks automatically once the Recommender merges and submits the draft.'
                )}

              {/* 1. Agreement Template & Draft (Clean Single-Row Controls + Document Strip) */}
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-semibold text-slate-900">
                      Agreement Template &amp; Draft
                    </h4>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Select standard template and merge verified KYC, branches, and charges matrix.
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5 text-xs shrink-0">
                    {isDraftLocked && (
                      <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                        <Lock className="w-3.5 h-3.5" />
                        <span>Locked for Execution</span>
                      </span>
                    )}
                    {hasGeneratedDraft && (
                      <span
                        className={`inline-flex items-center gap-1 font-medium ${
                          hasDeviation ? 'text-amber-700' : 'text-emerald-700'
                        }`}
                      >
                        {hasDeviation ? (
                          <AlertTriangle className="w-3.5 h-3.5" />
                        ) : (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        )}
                        <span>{hasDeviation ? 'Clause Deviation' : 'Standard Template'}</span>
                      </span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                  <div className="md:col-span-6">
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Agreement Template *
                    </label>
                    <select
                      disabled={!canModifyDraftTemplate}
                      value={selectedTemplate?.id || ''}
                      onChange={(e) => {
                        const nextTpl = effectiveTemplates.find((t) => t.id === e.target.value);
                        setDraftReq({
                          ...draftReq,
                          legalConcurrence: {
                            ...legal,
                            draftTemplateId: nextTpl?.id,
                            draftTemplateName: nextTpl?.templateName || legal.draftTemplateName,
                          },
                        });
                      }}
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 disabled:bg-slate-50 disabled:text-slate-500"
                    >
                      {effectiveTemplates.map((tpl) => (
                        <option key={tpl.id} value={tpl.id}>
                          {tpl.templateName} ({tpl.version})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="md:col-span-3">
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Governing Jurisdiction
                    </label>
                    <input
                      disabled={!canModifyDraftTemplate}
                      type="text"
                      value={legal.governingJurisdiction || 'Mumbai, Maharashtra'}
                      onChange={(e) =>
                        setDraftReq({
                          ...draftReq,
                          legalConcurrence: {
                            ...legal,
                            governingJurisdiction: e.target.value,
                          },
                        })
                      }
                      placeholder="Mumbai, Maharashtra"
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 disabled:bg-slate-50 disabled:text-slate-500"
                    />
                  </div>
                  <div className="md:col-span-3">
                    {canModifyDraftTemplate && (
                      <button
                        type="button"
                        onClick={() => handleGenerateLegalDraftCopy(selectedTemplate?.id)}
                        className="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs font-medium cursor-pointer whitespace-nowrap"
                      >
                        <FileSignature className="w-3.5 h-3.5 text-blue-600" />
                        <span>{hasGeneratedDraft ? 'Re-Merge Draft' : 'Generate Draft'}</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Compact Single-Row Merged Agreement Draft Strip (Preview & Edit Clauses open in Modal) */}
                {hasGeneratedDraft ? (
                  <div className="px-4 py-3 rounded-xl border border-slate-200 bg-slate-50/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <FileText className="w-4 h-4 text-slate-500 shrink-0" />
                      <div className="min-w-0 text-xs">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono font-semibold text-slate-900 tabular-nums">
                            {legal.generatedDraftRefNo || 'DRAFT'}
                          </span>
                          <span className="text-slate-300">&middot;</span>
                          <span className="font-mono text-slate-500 tabular-nums">
                            v{legal.draftVersionNumber || 1}
                          </span>
                          <span className="text-slate-300">&middot;</span>
                          <span className="font-medium text-slate-800 truncate max-w-[280px]">
                            {legal.generatedDraftCopyName}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                          {legal.generatedDraftAt ? `Generated ${legal.generatedDraftAt}` : 'Ready for review'}
                          {' · '}
                          {draftReq.draftFinal.tariffs.length} tariff(s) merged
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 flex-wrap">
                      <button
                        type="button"
                        onClick={() => {
                          setLegalDraftViewMode('PREVIEW');
                          setIsDraftPreviewOpen(true);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium cursor-pointer whitespace-nowrap"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Preview Draft</span>
                      </button>
                      {canEditLegalConcurrence && !isDraftLocked && (
                        <button
                          type="button"
                          onClick={() => {
                            setLegalDraftViewMode('EDIT');
                            setIsDraftPreviewOpen(true);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium cursor-pointer whitespace-nowrap"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit Clauses</span>
                        </button>
                      )}
                      {canEditLegalConcurrence &&
                        !isDraftLocked &&
                        hasDeviation &&
                        legal.standardMergedContent && (
                          <button
                            type="button"
                            onClick={handleResetDraftToStandardTemplate}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 text-xs font-medium cursor-pointer whitespace-nowrap"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>Reset</span>
                          </button>
                        )}
                    </div>
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/40 px-4 py-3.5 text-xs text-slate-500">
                    Click <span className="font-medium text-slate-800">Generate Draft</span> to merge{' '}
                    <span className="font-medium text-slate-700">{selectedTemplate?.templateName}</span> with{' '}
                    {draftReq.agencyName}&apos;s verified KYC and {draftReq.draftFinal.tariffs.length} tariff rate(s).
                  </div>
                )}

                {canEditLegalDraftInitiator && (
                  <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          openSendBackModal(
                            'LEGAL_DRAFT_RECO',
                            'Legal Drafting & Vetting (Recommender)',
                            'Due Diligence & Approval (Recommender)',
                            legal.remarks || ''
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-amber-200 bg-white text-amber-800 hover:bg-amber-50 text-xs font-medium cursor-pointer whitespace-nowrap"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Send Back</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          openMakerRejectModal(
                            'DETAIL',
                            'Legal Drafting & Vetting',
                            legal.remarks || ''
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-rose-200 bg-white text-rose-700 hover:bg-rose-50 text-xs font-medium cursor-pointer whitespace-nowrap"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Reject</span>
                      </button>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleSaveCurrentStageOnly}
                        className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                      >
                        Save Draft
                      </button>
                      <button
                        type="button"
                        onClick={handleSubmitLegalDraftForAuth}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        <span>Submit</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* 2. Legal Vetting & Concurrence (Approver) */}
              {!showLegalAuthSection ? (
                <div className="pt-5 border-t border-slate-100">
                  <div className="px-4 py-3 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center gap-2 text-xs text-slate-600">
                    <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="font-semibold text-slate-900">Legal Vetting &amp; Concurrence (Approver)</span>
                    <span className="text-slate-300">&middot;</span>
                    <span className="text-slate-500">
                      Unlocks for Legal Team once the Recommender submits the merged agreement draft.
                    </span>
                  </div>
                </div>
              ) : (
                <div className="pt-6 border-t border-slate-100 space-y-5">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div>
                      <h4 className="text-sm font-semibold text-slate-900">
                        Legal Vetting &amp; Concurrence
                      </h4>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Confirm statutory compliance and lock the agreement draft for execution.
                      </p>
                    </div>
                    <span
                      className={`text-xs font-medium ${
                        isStageCompleted('LEGAL_CONCURRENCE')
                          ? 'text-emerald-700'
                          : isDraftPendingLegalAuth
                          ? 'text-blue-700'
                          : 'text-slate-500'
                      }`}
                    >
                      {isStageCompleted('LEGAL_CONCURRENCE')
                        ? 'Approved & Locked'
                        : isDraftPendingLegalAuth
                        ? 'Awaiting Legal Approval'
                        : legal.decision}
                    </span>
                  </div>

                  {isStageActive('LEGAL_CONCURRENCE') &&
                    isDraftPendingLegalAuth &&
                    !canActionLegal &&
                    renderRoleGateBanner(
                      'Legal Vetting & Concurrence (Approver)',
                      'Legal Team (LEGAL_TECHNICAL_OFFICER)',
                      'Switch persona to Deepak Saxena (Legal & Technical Officer) to vet clauses and approve Legal Concurrence.'
                    )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Legal Concurrence Ref No *
                      </label>
                      <input
                        disabled={!canEditLegalConcurrence}
                        type="text"
                        value={legal.legalRefNo}
                        onChange={(e) =>
                          setDraftReq({
                            ...draftReq,
                            legalConcurrence: {
                              ...legal,
                              legalRefNo: e.target.value,
                            },
                          })
                        }
                        placeholder="LGL-CON-2026-XXX"
                        className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 disabled:bg-slate-50 disabled:text-slate-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Legal Counsel *
                      </label>
                      <input
                        disabled={!canEditLegalConcurrence}
                        type="text"
                        value={
                          legal.legalCounselName ||
                          (canEditLegalConcurrence ? currentUser?.name || '' : '')
                        }
                        onChange={(e) =>
                          setDraftReq({
                            ...draftReq,
                            legalConcurrence: {
                              ...legal,
                              legalCounselName: e.target.value,
                            },
                          })
                        }
                        placeholder="e.g., Deepak Saxena"
                        className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 disabled:bg-slate-50 disabled:text-slate-500"
                      />
                    </div>
                  </div>

                  {/* Clean Single-Elevation Compliance Checklist */}
                  <div className="space-y-2">
                    <div className="text-xs font-medium text-slate-700">
                      Compliance Verification *
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
                      {[
                        {
                          key: 'constitutionVetted' as const,
                          label: 'Entity Constitution, Board Resolution & Signatory Authority Vetted',
                        },
                        {
                          key: 'indemnityClauseVetted' as const,
                          label: 'Indemnity, Liability Cap & Confidentiality Clauses Vetted',
                        },
                        {
                          key: 'rbiOutsourcingCompliant' as const,
                          label: 'RBI Outsourcing of Financial Services Guidelines Compliant',
                        },
                        {
                          key: 'stampDutyJurisdictionConfirmed' as const,
                          label: 'Jurisdiction, Arbitration & Stamp Duty Schedule Confirmed',
                        },
                      ].map((chk) => (
                        <label
                          key={chk.key}
                          className={`flex items-center gap-3 px-4 py-2.5 text-xs transition-colors ${
                            legal[chk.key] ? 'text-slate-900 font-medium' : 'text-slate-600'
                          } ${!canEditLegalConcurrence ? 'cursor-default opacity-80' : 'cursor-pointer hover:bg-slate-50/70'}`}
                        >
                          <input
                            disabled={!canEditLegalConcurrence}
                            type="checkbox"
                            checked={legal[chk.key]}
                            onChange={(e) =>
                              setDraftReq({
                                ...draftReq,
                                legalConcurrence: {
                                  ...legal,
                                  [chk.key]: e.target.checked,
                                },
                              })
                            }
                            className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                          />
                          <span>{chk.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Clause Deviation Notes {hasDeviation ? '(Deviations Logged)' : '(Optional)'}
                      </label>
                      <input
                        disabled={!canEditLegalConcurrence}
                        type="text"
                        value={legal.deviationNotes || ''}
                        onChange={(e) =>
                          setDraftReq({
                            ...draftReq,
                            legalConcurrence: {
                              ...legal,
                              deviationNotes: e.target.value,
                            },
                          })
                        }
                        placeholder="None — Standard agreement template accepted."
                        className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 disabled:bg-slate-50 disabled:text-slate-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Legal Remarks
                      </label>
                      <input
                        disabled={!canEditLegalConcurrence}
                        type="text"
                        value={legal.remarks || ''}
                        onChange={(e) =>
                          setDraftReq({
                            ...draftReq,
                            legalConcurrence: {
                              ...legal,
                              remarks: e.target.value,
                            },
                          })
                        }
                        placeholder="Enter legal concurrence observations..."
                        className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 disabled:bg-slate-50 disabled:text-slate-500"
                      />
                    </div>
                  </div>

                  {canEditLegalConcurrence && (
                    <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            openSendBackModal(
                              'LEGAL_APPROVER',
                              'Legal Vetting (Approver)',
                              'Contract Draft Preparation (Recommender)',
                              legal.remarks || ''
                            )
                          }
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-amber-200 bg-white text-amber-800 hover:bg-amber-50 text-xs font-medium cursor-pointer whitespace-nowrap"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Send Back</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleLegalDecision('REJECTED')}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-rose-200 bg-white text-rose-700 text-xs font-medium hover:bg-rose-50 cursor-pointer whitespace-nowrap"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Reject</span>
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleLegalDecision('CONCURRED')}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Approve</span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
            );
          })()}

          {/* STAGE 4: EXECUTION (4A: CREDIT MANAGER CAPTURE -> 4B: LEGAL TEAM AUTHORIZATION) */}
          {activeInspectStage === 'EXECUTION' && (() => {
            const isCompleted = draftReq.workflowStatus === 'COMPLETED';
            const isAwaitingLegalSignOff = draftReq.currentStage === 'LEGAL_REVIEW';
            const showLegalSignOffSection =
              isAwaitingLegalSignOff || isCompleted || legalReviewData.decision !== 'PENDING';
            const isLifecycleEligibleForFastTrack =
              (draftReq.requestType === 'RENEWAL' || draftReq.requestType === 'AMENDMENT') &&
              !draftReq.legalConcurrence.hasClauseDeviation;

            const linkedLiveAgreement = agreements.find(
              (a) =>
                a.agreementId === draftReq.generatedAgreementId ||
                a.agreementId === draftReq.parentAgreementId
            );
            const totalVersions = linkedLiveAgreement
              ? getAgreementChargeMatrixVersions(linkedLiveAgreement).length
              : 1;
            const isLifecycleCompleted =
              draftReq.requestType === 'RENEWAL' || draftReq.requestType === 'AMENDMENT';
            const versionLabelForRequest = `v${draftRequestVersion}.0`;

            return (
            <div className="space-y-6">
              {/* Minimal Inline Sub-Step Status Strip (4A Maker / 4B Checker) */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100 text-xs">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span
                    className={`inline-flex items-center gap-1.5 font-medium ${
                      isAwaitingLegalSignOff || isCompleted
                        ? 'text-emerald-700'
                        : 'text-blue-700 font-semibold'
                    }`}
                  >
                    {isAwaitingLegalSignOff || isCompleted ? (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    ) : (
                      <Clock className="w-3.5 h-3.5" />
                    )}
                    <span>Execution &amp; Stamping (Recommender)</span>
                  </span>
                  <span className="text-slate-300">/</span>
                  <span
                    className={`inline-flex items-center gap-1.5 font-medium ${
                      isCompleted
                        ? 'text-emerald-700'
                        : isAwaitingLegalSignOff
                        ? 'text-blue-700 font-semibold'
                        : 'text-slate-400'
                    }`}
                  >
                    {isCompleted ? (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    ) : (
                      <Lock className="w-3 h-3" />
                    )}
                    <span>Final Legal Sign-Off (Approver)</span>
                  </span>
                </div>
                {draftReq.executionDetails?.executedBy && (
                  <span className="text-xs text-slate-500 tabular-nums">
                    Submitted by{' '}
                    <span className="font-medium text-slate-700">
                      {draftReq.executionDetails.executedBy}
                    </span>
                    {draftReq.executionDetails.executedAt
                      ? ` · ${draftReq.executionDetails.executedAt}`
                      : ''}
                  </span>
                )}
              </div>

              {isStageActive('EXECUTION') &&
                !canInitiateAndRunCibil &&
                renderRoleGateBanner(
                  'Execution & Stamping (Recommender)',
                  'Recommender / Credit Manager (BANK_ADMIN / BRANCH_OPS)',
                  'Final Legal Sign-Off unlocks automatically once the Recommender captures stamp duty and the executed copy.'
                )}

              {/* ACTIVATION SUMMARY STRIP (Shown when Agreement ID / Version is Activated) */}
              {isCompleted && (
                <div className="space-y-3">
                  <div
                    className={`px-4 py-3.5 rounded-xl border flex flex-col lg:flex-row lg:items-center justify-between gap-3 ${
                      isDraftSuperseded
                        ? 'bg-slate-50 border-slate-200'
                        : 'bg-emerald-50/50 border-emerald-200'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        {isDraftSuperseded ? (
                          <Lock className="w-4 h-4 text-slate-500 shrink-0" />
                        ) : (
                          <BadgeCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                        )}
                        <span className="text-base font-mono font-bold text-slate-900 tabular-nums">
                          {draftReq.generatedAgreementId}
                        </span>
                        <span className="text-slate-300">·</span>
                        <span
                          className={`text-xs font-semibold font-mono tabular-nums ${
                            isDraftSuperseded ? 'text-slate-600' : 'text-emerald-700'
                          }`}
                        >
                          {versionLabelForRequest} {isDraftSuperseded ? 'Superseded' : 'Active'}
                        </span>
                        <span className="text-slate-300">·</span>
                        <span className="text-xs text-slate-600">
                          {isDraftSuperseded
                            ? 'Historical Version'
                            : isLifecycleCompleted
                            ? `${draftReq.requestType === 'RENEWAL' ? 'Renewal' : 'Amendment'} Activated`
                            : 'Activated in Agreement Register'}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 mt-1">
                        {isDraftSuperseded
                          ? `Published on ${draftReq.agreementCreatedAt} by ${draftReq.agreementCreatedBy}. Superseded by v${draftSupersededInfo?.activeVersionNumber}.0${
                              draftSupersededInfo?.supersedingRequest
                                ? ` (${draftSupersededInfo.supersedingRequest.requestId})`
                                : ''
                            }.`
                          : `Published on ${draftReq.agreementCreatedAt} by ${draftReq.agreementCreatedBy}. Eligible for version-controlled Renewal or Amendment.`}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap shrink-0">
                      {linkedLiveAgreement && !isDraftSuperseded && (() => {
                        const openLifecycleReq = getActiveOpenLifecycleRequest(
                          linkedLiveAgreement.agreementId
                        );
                        if (openLifecycleReq) {
                          return (
                            <button
                              type="button"
                              onClick={() => handleOpenDetail(openLifecycleReq)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 text-xs font-medium cursor-pointer whitespace-nowrap"
                            >
                              <span>
                                Open {openLifecycleReq.requestType === 'RENEWAL' ? 'Renewal' : 'Amendment'} ({openLifecycleReq.requestId})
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
                                handleOpenRenewAmendModal('RENEWAL', linkedLiveAgreement.agreementId)
                              }
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-medium cursor-pointer whitespace-nowrap"
                            >
                              <RefreshCw className="w-3.5 h-3.5" />
                              <span>Renew</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleOpenRenewAmendModal(
                                  'AMENDMENT',
                                  linkedLiveAgreement.agreementId
                                )
                              }
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-medium cursor-pointer whitespace-nowrap"
                            >
                              <Layers className="w-3.5 h-3.5" />
                              <span>Amend</span>
                            </button>
                          </>
                        );
                      })()}
                      {isDraftSuperseded && draftSupersededInfo?.supersedingRequest && (
                        <button
                          type="button"
                          onClick={() => handleOpenDetail(draftSupersededInfo.supersedingRequest!)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-medium cursor-pointer whitespace-nowrap"
                        >
                          <span>
                            Open Latest ({draftSupersededInfo.supersedingRequest.requestId})
                          </span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={onNavigateToAgreementRegister}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        <span>Open in Register</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 rounded-xl border border-slate-200 bg-slate-50/40 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 text-xs">
                    <div className="p-3">
                      <div className="text-[11px] font-medium text-slate-500">Contract Validity</div>
                      <div className="font-mono font-semibold text-slate-900 mt-0.5 tabular-nums">
                        {draftReq.draftFinal.contractStartDate} &rarr;{' '}
                        {draftReq.draftFinal.contractExpiryDate}
                      </div>
                    </div>
                    <div className="p-3">
                      <div className="text-[11px] font-medium text-slate-500">Matrix Version</div>
                      <div className="font-mono font-semibold text-slate-900 mt-0.5 tabular-nums">
                        {versionLabelForRequest}{' '}
                        {isDraftSuperseded
                          ? `(Active: v${draftSupersededInfo?.activeVersionNumber}.0)`
                          : `(${totalVersions} total)`}
                      </div>
                    </div>
                    <div className="p-3">
                      <div className="text-[11px] font-medium text-slate-500">Stamp Certificate</div>
                      <div className="font-mono font-semibold text-slate-900 mt-0.5 truncate tabular-nums">
                        {draftReq.executionDetails.stampPaperNumber || '—'}
                      </div>
                    </div>
                    <div className="p-3">
                      <div className="text-[11px] font-medium text-slate-500">Legal Sign-Off</div>
                      <div className="font-mono font-semibold text-emerald-700 mt-0.5 truncate tabular-nums">
                        {legalReviewData.legalReviewRefNo || 'Cleared'}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Source Locked Execution Draft Strip */}
              <div className="px-4 py-3 rounded-lg bg-slate-50/70 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0 text-xs">
                  <FileSignature className="w-4 h-4 text-slate-500 shrink-0" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-slate-900">
                        Legal-Vetted Execution Draft
                      </span>
                      <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                        {draftReq.executionDetails.sourceDraftRefNo ||
                          draftReq.legalConcurrence.generatedDraftRefNo ||
                          'DRAFT-REF'}
                      </span>
                      <span className="text-slate-300">·</span>
                      <span
                        className={`text-[11px] font-medium ${
                          draftReq.legalConcurrence.hasClauseDeviation
                            ? 'text-amber-700'
                            : 'text-emerald-700'
                        }`}
                      >
                        {draftReq.legalConcurrence.hasClauseDeviation
                          ? 'Clause Deviation Logged'
                          : 'Zero Deviation'}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 truncate mt-0.5">
                      {draftReq.executionDetails.sourceDraftDocumentName ||
                        draftReq.legalConcurrence.generatedDraftCopyName ||
                        draftReq.draftFinal.draftDocumentName ||
                        'Legal Draft Copy'}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsDraftPreviewOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium shrink-0 cursor-pointer whitespace-nowrap"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Preview Draft</span>
                </button>
              </div>

              {/* SUB-STEP 4A: EXECUTION CAPTURE (CREDIT MANAGER) */}
              <div className="pt-5 border-t border-slate-100 space-y-5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div>
                    <h4 className="text-sm font-semibold text-slate-900">
                      Execution Capture — Validity, Branches, Stamp &amp; Signatories
                    </h4>
                  </div>
                  <span
                    className={`text-xs font-medium ${
                      canEditExecutionCapture ? 'text-blue-700' : 'text-emerald-700'
                    }`}
                  >
                    {canEditExecutionCapture ? 'Action Required' : 'Execution Captured'}
                  </span>
                </div>

                {/* Agreement Validity, Geo-Limit & Service Branches */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-xs font-semibold text-slate-800">
                      Validity, Geo-Limit &amp; Service Branches
                    </span>
                    <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                      Matrix v
                      {draftReq.targetVersionNumber ||
                        (draftReq.requestType && draftReq.requestType !== 'NEW'
                          ? (draftReq.baseVersionNumber || 1) + 1
                          : 1)}
                      .0 · {draftReq.draftFinal.tariffs?.length || 0} Tariff(s)
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-4 gap-3.5">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Draft Version
                      </label>
                      <input
                        disabled={!canEditExecutionCapture}
                        type="text"
                        value={draftReq.draftFinal.draftVersion}
                        onChange={(e) =>
                          setDraftReq({
                            ...draftReq,
                            draftFinal: { ...draftReq.draftFinal, draftVersion: e.target.value },
                          })
                        }
                        className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:bg-slate-50"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Contract Start Date *
                      </label>
                      <input
                        disabled={!canEditExecutionCapture}
                        type="date"
                        value={draftReq.draftFinal.contractStartDate}
                        onChange={(e) => {
                          const nextStart = e.target.value;
                          setDraftReq({
                            ...draftReq,
                            draftFinal: {
                              ...draftReq.draftFinal,
                              contractStartDate: nextStart,
                              tariffs: (draftReq.draftFinal.tariffs || []).map((t) => ({
                                ...t,
                                applicableFrom: nextStart,
                              })),
                              extraCharges: (draftReq.draftFinal.extraCharges || []).map((ec) => ({
                                ...ec,
                                applicableFrom: nextStart,
                              })),
                            },
                          });
                        }}
                        className="w-full px-3 py-2 text-xs tabular-nums bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:bg-slate-50"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Contract Expiry Date *
                      </label>
                      <input
                        disabled={!canEditExecutionCapture}
                        type="date"
                        value={draftReq.draftFinal.contractExpiryDate}
                        onChange={(e) =>
                          setDraftReq({
                            ...draftReq,
                            draftFinal: {
                              ...draftReq.draftFinal,
                              contractExpiryDate: e.target.value,
                            },
                          })
                        }
                        className="w-full px-3 py-2 text-xs tabular-nums bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:bg-slate-50"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Service Geo-Limit
                      </label>
                      <input
                        disabled={!canEditExecutionCapture}
                        type="text"
                        value={draftReq.draftFinal.finalServiceGeoLimit}
                        onChange={(e) =>
                          setDraftReq({
                            ...draftReq,
                            serviceGeoLimit: e.target.value,
                            draftFinal: {
                              ...draftReq.draftFinal,
                              finalServiceGeoLimit: e.target.value,
                            },
                          })
                        }
                        placeholder="25 KM"
                        className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:bg-slate-50"
                      />
                    </div>
                  </div>

                  {renderBranchMultiSelect(!canEditExecutionCapture)}
                </div>

                {/* Stamp Duty & Signatories */}
                <div className="pt-4 border-t border-slate-100 grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Execution Mode *
                    </label>
                    <select
                      disabled={!canEditExecutionCapture}
                      value={draftReq.executionDetails.executionMode}
                      onChange={(e) =>
                        setDraftReq({
                          ...draftReq,
                          executionDetails: {
                            ...draftReq.executionDetails,
                            executionMode: e.target.value as any,
                          },
                        })
                      }
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:bg-slate-50"
                    >
                      <option value="E_STAMP_ESIGN">E-Stamp &amp; Aadhaar / DSC E-Sign</option>
                      <option value="PHYSICAL_STAMP_PAPER">Physical Non-Judicial Stamp Paper</option>
                      <option value="FRANKING">Bank Franking</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Stamp Paper / E-Stamp Certificate No *
                    </label>
                    <input
                      disabled={!canEditExecutionCapture}
                      type="text"
                      value={draftReq.executionDetails.stampPaperNumber}
                      onChange={(e) =>
                        setDraftReq({
                          ...draftReq,
                          executionDetails: {
                            ...draftReq.executionDetails,
                            stampPaperNumber: e.target.value.toUpperCase(),
                          },
                        })
                      }
                      placeholder="IN-DL48291044812098W"
                      className="w-full px-3 py-2 text-xs font-mono uppercase bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:bg-slate-50"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Stamp Duty Amount (₹)
                    </label>
                    <input
                      disabled={!canEditExecutionCapture}
                      type="number"
                      value={draftReq.executionDetails.stampDutyAmount}
                      onChange={(e) =>
                        setDraftReq({
                          ...draftReq,
                          executionDetails: {
                            ...draftReq.executionDetails,
                            stampDutyAmount: Number(e.target.value) || 0,
                          },
                        })
                      }
                      className="w-full px-3 py-2 text-xs font-mono tabular-nums bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:bg-slate-50"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Execution Date *
                    </label>
                    <input
                      disabled={!canEditExecutionCapture}
                      type="date"
                      value={draftReq.executionDetails.executionDate}
                      onChange={(e) =>
                        setDraftReq({
                          ...draftReq,
                          executionDetails: {
                            ...draftReq.executionDetails,
                            executionDate: e.target.value,
                          },
                        })
                      }
                      className="w-full px-3 py-2 text-xs tabular-nums bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:bg-slate-50"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Agency Authorized Signatory *
                    </label>
                    <input
                      disabled={!canEditExecutionCapture}
                      type="text"
                      value={draftReq.executionDetails.agencySignatoryName}
                      onChange={(e) =>
                        setDraftReq({
                          ...draftReq,
                          executionDetails: {
                            ...draftReq.executionDetails,
                            agencySignatoryName: e.target.value,
                          },
                        })
                      }
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:bg-slate-50"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Agency Signed Date
                    </label>
                    <input
                      disabled={!canEditExecutionCapture}
                      type="date"
                      value={draftReq.executionDetails.agencySignedDate}
                      onChange={(e) =>
                        setDraftReq({
                          ...draftReq,
                          executionDetails: {
                            ...draftReq.executionDetails,
                            agencySignedDate: e.target.value,
                          },
                        })
                      }
                      className="w-full px-3 py-2 text-xs tabular-nums bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:bg-slate-50"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Bank Counter-Signatory Name *
                    </label>
                    <input
                      disabled={!canEditExecutionCapture}
                      type="text"
                      value={draftReq.executionDetails.bankSignatoryName}
                      onChange={(e) =>
                        setDraftReq({
                          ...draftReq,
                          executionDetails: {
                            ...draftReq.executionDetails,
                            bankSignatoryName: e.target.value,
                          },
                        })
                      }
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:bg-slate-50"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Bank Signatory Designation
                    </label>
                    <input
                      disabled={!canEditExecutionCapture}
                      type="text"
                      value={draftReq.executionDetails.bankSignatoryDesignation}
                      onChange={(e) =>
                        setDraftReq({
                          ...draftReq,
                          executionDetails: {
                            ...draftReq.executionDetails,
                            bankSignatoryDesignation: e.target.value,
                          },
                        })
                      }
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:bg-slate-50"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Bank Counter-Signed Date
                    </label>
                    <input
                      disabled={!canEditExecutionCapture}
                      type="date"
                      value={draftReq.executionDetails.bankCounterSignedDate}
                      onChange={(e) =>
                        setDraftReq({
                          ...draftReq,
                          executionDetails: {
                            ...draftReq.executionDetails,
                            bankCounterSignedDate: e.target.value,
                          },
                        })
                      }
                      className="w-full px-3 py-2 text-xs tabular-nums bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:bg-slate-50"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Executed &amp; Counter-Signed Agreement Document *
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      disabled={!canEditExecutionCapture}
                      type="text"
                      value={draftReq.executionDetails.executedDocumentName}
                      onChange={(e) =>
                        setDraftReq({
                          ...draftReq,
                          executionDetails: {
                            ...draftReq.executionDetails,
                            executedDocumentName: e.target.value,
                          },
                        })
                      }
                      placeholder="Executed_MSA_Signed_2026.pdf"
                      className="flex-1 px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:bg-slate-50"
                    />
                    {canEditExecutionCapture && (
                      <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer shrink-0 whitespace-nowrap">
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload PDF</span>
                        <input
                          type="file"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              setDraftReq({
                                ...draftReq,
                                executionDetails: {
                                  ...draftReq.executionDetails,
                                  executedDocumentName: file.name,
                                },
                              });
                            }
                          }}
                        />
                      </label>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Execution Remarks
                  </label>
                  <textarea
                    disabled={!canEditExecutionCapture}
                    rows={2}
                    value={draftReq.executionDetails.remarks || ''}
                    onChange={(e) =>
                      setDraftReq({
                        ...draftReq,
                        executionDetails: { ...draftReq.executionDetails, remarks: e.target.value },
                      })
                    }
                    placeholder="Witness details, e-stamp verification notes..."
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:bg-slate-50"
                  />
                </div>

                {canEditExecutionCapture && (
                  <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          openSendBackModal(
                            'EXECUTION_RECO',
                            'Execution & Activation (Recommender)',
                            'Legal Drafting & Vetting (Recommender)',
                            draftReq.executionDetails.remarks || ''
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-amber-200 bg-white text-amber-800 hover:bg-amber-50 text-xs font-medium cursor-pointer whitespace-nowrap"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Send Back</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          openMakerRejectModal(
                            'DETAIL',
                            'Execution & Activation',
                            draftReq.executionDetails.remarks || ''
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-rose-200 bg-white text-rose-700 hover:bg-rose-50 text-xs font-medium cursor-pointer whitespace-nowrap"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Reject</span>
                      </button>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleSaveCurrentStageOnly}
                        className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                      >
                        Save Draft
                      </button>
                      <button
                        type="button"
                        onClick={handleSubmitExecutionToLegalReview}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        <span>Submit</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* FINAL LEGAL SIGN-OFF & ACTIVATION (APPROVER) */}
              {!showLegalSignOffSection ? (
                <div className="pt-6 border-t border-slate-200">
                  <div className="px-4 py-3 rounded-lg border border-slate-200 bg-slate-50/60 flex items-center justify-between gap-3 flex-wrap text-xs">
                    <div className="flex items-center gap-2 text-slate-700">
                      <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="font-semibold text-slate-900">
                        Final Legal Sign-Off (Approver)
                      </span>
                      <span className="text-slate-400">&middot;</span>
                      <span className="text-slate-500">
                        Unlocks for Legal Team final audit and Agreement ID activation once Execution is submitted by the Recommender.
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="pt-6 border-t border-slate-200 space-y-5">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div>
                      <h4 className="text-sm font-semibold text-slate-900">
                        Final Legal Sign-Off &amp; Agreement Activation
                      </h4>
                    </div>
                    <span
                      className={`text-xs font-medium ${
                        isCompleted
                          ? 'text-emerald-700'
                          : isAwaitingLegalSignOff
                          ? 'text-blue-700'
                          : 'text-slate-600'
                      }`}
                    >
                      {isCompleted
                        ? 'Signed Off & Activated'
                        : isAwaitingLegalSignOff
                        ? 'Awaiting Final Legal Sign-Off'
                        : legalReviewData.decision}
                    </span>
                  </div>

                  {isAwaitingLegalSignOff &&
                    !canActionLegal &&
                    renderRoleGateBanner(
                      'Final Legal Sign-Off (Approver)',
                      'Legal Team (LEGAL_TECHNICAL_OFFICER)',
                      'Switch persona to Deepak Saxena (Legal & Technical Officer) to audit the executed copy and activate the Agreement ID.'
                    )}

                  {/* Executed Dossier Snapshot Strip */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 rounded-xl border border-slate-200 bg-slate-50/40 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 text-xs">
                    <div className="p-3">
                      <div className="text-[11px] font-medium text-slate-500">Stamp Cert No</div>
                      <div className="font-mono font-semibold text-slate-900 mt-0.5 truncate tabular-nums">
                        {draftReq.executionDetails.stampPaperNumber || '—'}
                      </div>
                      <div className="text-[11px] text-slate-500 tabular-nums">
                        Duty ₹{(draftReq.executionDetails.stampDutyAmount || 0).toLocaleString('en-IN')}
                      </div>
                    </div>
                    <div className="p-3">
                      <div className="text-[11px] font-medium text-slate-500">Executed Copy</div>
                      <div className="font-medium text-slate-900 mt-0.5 truncate">
                        {draftReq.executionDetails.executedDocumentName || '—'}
                      </div>
                      <div className="text-[11px] text-slate-500 tabular-nums">
                        {draftReq.executionDetails.executionDate || '—'}
                      </div>
                    </div>
                    <div className="p-3">
                      <div className="text-[11px] font-medium text-slate-500">Signatories</div>
                      <div className="font-medium text-slate-900 mt-0.5 truncate">
                        {draftReq.executionDetails.agencySignatoryName || '—'}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">
                        Bank: {draftReq.executionDetails.bankSignatoryName || '—'}
                      </div>
                    </div>
                    <div className="p-3">
                      <div className="text-[11px] font-medium text-slate-500">Checklist &amp; Matrix</div>
                      <div className="font-semibold text-emerald-700 mt-0.5 tabular-nums">
                        {hydratedDraftDocs.filter((d) => d.status !== 'PENDING').length}/
                        {hydratedDraftDocs.length} Docs
                      </div>
                      <div className="text-[11px] text-slate-500 tabular-nums">
                        {draftReq.draftFinal.tariffs.length} Tariff(s) ·{' '}
                        {draftReq.serviceBranchCodes.length} Branch(es)
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Legal Sign-Off Ref No *
                      </label>
                      <input
                        disabled={!canEditLegalReview}
                        type="text"
                        value={legalReviewData.legalReviewRefNo}
                        onChange={(e) =>
                          setDraftReq({
                            ...draftReq,
                            legalReview: {
                              ...legalReviewData,
                              legalReviewRefNo: e.target.value,
                            },
                          })
                        }
                        placeholder="LGL-REV-2026-XXX"
                        className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:bg-slate-50 disabled:text-slate-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Legal Reviewer Name *
                      </label>
                      <input
                        disabled={!canEditLegalReview}
                        type="text"
                        value={
                          legalReviewData.reviewerName ||
                          (canEditLegalReview ? currentUser?.name || '' : '')
                        }
                        onChange={(e) =>
                          setDraftReq({
                            ...draftReq,
                            legalReview: {
                              ...legalReviewData,
                              reviewerName: e.target.value,
                            },
                          })
                        }
                        placeholder="Bank Legal Officer Name"
                        className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:bg-slate-50 disabled:text-slate-500"
                      />
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <h5 className="text-xs font-semibold text-slate-900">
                      Post-Execution Legal Audit Checklist
                    </h5>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {[
                        {
                          key: 'stampDutyVerified' as const,
                          label: 'E-Stamp / Stamp Paper Certificate & Stamp Duty Adequacy Verified',
                        },
                        {
                          key: 'signaturesVerified' as const,
                          label:
                            'Agency & Bank Counter-Signatures Match Board Resolution & KYC',
                        },
                        {
                          key: 'annexuresAndTariffVerified' as const,
                          label:
                            'Executed Clauses, Tariff Schedule & OGL Annexures Match Locked Legal Draft',
                        },
                        {
                          key: 'draftChecklistVerified' as const,
                          label:
                            'All Mandatory Verification Document Checklist Items Audited & Complete',
                        },
                      ].map((chk) => (
                        <label
                          key={chk.key}
                          className={`flex items-start gap-2.5 p-3 rounded-lg border text-xs transition-colors ${
                            legalReviewData[chk.key]
                              ? 'bg-slate-50 border-slate-300 text-slate-900 font-medium'
                              : 'bg-white border-slate-200 text-slate-600'
                          } ${!canEditLegalReview ? 'cursor-default opacity-80' : 'cursor-pointer hover:border-slate-300'}`}
                        >
                          <input
                            disabled={!canEditLegalReview}
                            type="checkbox"
                            checked={legalReviewData[chk.key]}
                            onChange={(e) =>
                              setDraftReq({
                                ...draftReq,
                                legalReview: {
                                  ...legalReviewData,
                                  [chk.key]: e.target.checked,
                                },
                              })
                            }
                            className="mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                          />
                          <span>{chk.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Legal Sign-Off Remarks
                    </label>
                    <textarea
                      disabled={!canEditLegalReview}
                      rows={2}
                      value={legalReviewData.remarks || ''}
                      onChange={(e) =>
                        setDraftReq({
                          ...draftReq,
                          legalReview: {
                            ...legalReviewData,
                            remarks: e.target.value,
                          },
                        })
                      }
                      placeholder="Enter final legal clearance remarks or rectification requirements..."
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:bg-slate-50 disabled:text-slate-500"
                    />
                  </div>

                  {canEditLegalReview && (
                    <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            openSendBackModal(
                              'LEGAL_SIGNOFF_APPROVER',
                              'Final Legal Sign-Off (Approver)',
                              'Execution & Stamping (Recommender)',
                              legalReviewData.remarks || ''
                            )
                          }
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-amber-200 bg-white text-amber-800 hover:bg-amber-50 text-xs font-medium cursor-pointer whitespace-nowrap"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Send Back</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleLegalReviewDecision('REJECTED')}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-rose-200 bg-white text-rose-700 text-xs font-medium hover:bg-rose-50 cursor-pointer whitespace-nowrap"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Reject</span>
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleLegalReviewDecision('APPROVED')}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        <BadgeCheck className="w-4 h-4" />
                        <span>Approve</span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
            );
          })()}
        </div>
      </div>

      {/* Checklist Config, Verification API Config, Draft Preview, Renew/Amend, Send Back, Reject & Alert Modals */}
      {renderChecklistConfigModal()}
      {renderVerificationConfigModal()}
      {renderDraftPreviewModal(canEditLegalConcurrence)}
      {renderRenewAmendModal()}
      {renderSendBackModal()}
      {renderMakerRejectModal()}
      {renderStep2FormModals()}

      {alertModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-sm font-bold text-slate-900">{alertModal.title}</h4>
                <p className="text-xs text-slate-600 mt-1">{alertModal.message}</p>
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setAlertModal(null)}
                className="px-4 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold cursor-pointer"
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
