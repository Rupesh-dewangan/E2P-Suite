import React, { useState, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  Building2,
  User,
  FileText,
  MapPin,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Send,
  Plus,
  Upload,
  UserPlus,
  Download,
  Eye,
  MessageSquare,
  ShieldCheck,
  Layers,
  Phone,
  Mail,
  Check,
  CheckCheck,
  Share2,
  Lock,
  Globe,
  HardHat,
  Scale,
  Sparkles,
  ExternalLink,
  Users,
  Receipt,
  Ban,
  AlertCircle,
  Trash2,
  HelpCircle,
  FileSpreadsheet,
  DollarSign,
  CreditCard,
  Printer,
  ChevronRight,
  ShieldAlert,
  RotateCcw,
  Compass,
  Map,
  FileDown,
  X,
  RefreshCw,
  Coins,
  History,
  Tag,
  Calendar,
  ArrowUpRight,
  FileCheck,
  Pencil,
  Search,
  Info,
  Route,
  Copy,
  MoreVertical,
  PauseCircle,
  ChevronDown,
} from 'lucide-react';
import {
  ValuationApplication,
  WorkflowStage,
  ApplicationDocument,
  UserProfile,
  VendorAssignment,
  BillingInvoice,
  BillingInvoiceExtraCharge,
  ParentVendor,
  BankBranch,
  LosApplicationStatus,
  PreviousInitiationRecord,
  CollateralEntry,
  ServiceTierMaster,
  InitiationCodeMaster,
  QueryThread,
  AgencyAgreement,
  FiApplication,
} from '../../types';
import { deriveFiApplicationStage, getFiStageMeta } from '../../utils/fiStatusHelpers';
import { STAGE_LABELS, INITIAL_INITIATION_CODE_MASTERS } from '../../data/mockData';
import {
  normalizeApplicationStage,
  getApplicationStatusMeta,
  deriveCollateralValuationStatus,
  deriveApplicationValuationStatus,
  isAgencyRequestClosed,
  getAgencyRequestStatus,
  getAssignmentRequestId,
  getRequestTypeCode,
  getRequestTypeBadge,
  getRequestTypeLabel,
  deduplicateVendorAssignments,
  isAssignmentFinalAccepted,
  isAssignmentCancelled,
} from '../../utils/statusHelpers';
import {
  INITIAL_SERVICE_TIER_MASTERS,
  checkVendorAgreementTariffEligibility,
  VendorTariffEligibilityResult,
  isValuerServiceTier,
  isValuerInitiationCode,
  isValuerAgency,
  getAgencyServiceBranchCodes,
  isAgencyMappedToServiceBranch,
  getOngoingAgencyAssignments,
} from '../../utils/tariffHelpers';
import { AgencyRequestJourneyModal } from '../Modals/AgencyRequestJourneyModal';
import {
  isApplicationAccessible,
  isActionPermittedForServiceBranch,
  getUserAssignedBranchCodes,
  hasAllBranchAccess,
} from '../../utils/branchAccess';
import { RbacMatrixState, hasOperationalPermission } from '../../utils/rbac';
import { AssignServiceBranchModal } from '../Modals/AssignServiceBranchModal';
import { SubsequentInitiationTab } from './SubsequentInitiationTab';
import { DeleteRecordConfirmModal } from '../Modals/DeleteRecordConfirmModal';
import { CancelCollateralModal } from '../Modals/CancelCollateralModal';
import { WaiveOffCollateralModal } from '../Modals/WaiveOffCollateralModal';
import { ValuationReportDocModal } from '../Modals/ValuationReportDocModal';
import { BusinessPolicyModal } from '../Modals/BusinessPolicyModal';
import { QuickRevertQueryModal } from '../Modals/QuickRevertQueryModal';
import { RequestTechnicalDetailModal } from '../Modals/RequestTechnicalDetailModal';
import { RequestQueryChatModal } from '../Modals/RequestQueryChatModal';
import { VersionHistoryTab } from './VersionHistoryTab';
import {
  RequestReopenHistory,
  ReportVersion,
  SlaEventHistory,
} from '../../types';
import {
  REOPEN_REASON_CATEGORIES,
  generateReopenId,
  getVersionLabelForCycle,
} from '../../data/reopenVersioningData';

interface ApplicationDetailViewProps {
  application: ValuationApplication;
  currentUser?: UserProfile | null;
  rbacMatrix?: RbacMatrixState;
  invoices?: BillingInvoice[];
  empanelledVendors?: ParentVendor[];
  agencyAgreements?: AgencyAgreement[];
  branches?: BankBranch[];
  serviceTiers?: ServiceTierMaster[];
  initiationCodes?: InitiationCodeMaster[];
  reopenHistoryList?: RequestReopenHistory[];
  reportVersionsList?: ReportVersion[];
  slaEventsList?: SlaEventHistory[];
  onBack: () => void;
  onUpdateStage: (newStage: WorkflowStage) => void;
  onOpenRaiseQuery: (appId: string, defaultVendorId?: string) => void;
  onOpenUploadDoc: (appId: string, collateralId?: string) => void;
  onOpenShareAdditionalDoc?: (appId: string) => void;
  onPreviewDoc: (doc: ApplicationDocument) => void;
  onApproveValuation: (appId: string, collateralId?: string) => void;
  onApproveRequestValuation?: (
    appId: string,
    requestId: string,
    assignmentId?: string,
    collateralId?: string
  ) => void;
  onAddQueryReply: (appId: string, queryId: string, message: string) => void;
  onVerifyDocument: (appId: string, docId: string) => void;
  onRevokeApplication?: (appId: string, reason: string) => void;
  onCancelVendor?: (appId: string, assignmentId: string, reason: string) => void;
  onCancelCollateral?: (appId: string, collateralId: string, reason: string, remarks?: string) => void;
  onReactivateCollateral?: (appId: string, collateralId: string) => void;
  onWaiveOffCollateral?: (appId: string, collateralId: string, reason: string, remarks?: string) => void;
  onEditApplication?: (
    app: ValuationApplication,
    tab?: 'customer' | 'loan' | 'collateral',
    collateralIdx?: number
  ) => void;
  onEditCollateral?: (app: ValuationApplication, collateralIdx: number) => void;
  onSaveApplication?: (app: ValuationApplication) => void;
  onDeleteApplication?: (appId: string) => void;
  onRequestReportRevision?: (
    appId: string,
    assignmentId: string,
    reason: string,
    remarks: string
  ) => void;
  onValidateInvoice?: (
    invoiceId: string,
    action: 'APPROVE' | 'DISPUTE',
    remarks: string,
    paymentRef?: string
  ) => void;
  onRevertQuery?: (appId: string, queryId: string, revertMessage: string) => void;
  onResolveQuery?: (appId: string, queryId: string, remarks?: string) => void;
  onSubmitInvoice?: (invoice: BillingInvoice) => void;
  onAddExtraCharge?: (invoiceId: string, charge: BillingInvoiceExtraCharge) => void;
  onGenerateInvoice?: (appId: string, parentVendorId: string) => void;
  onAssignValuers?: (
    appId: string,
    assignments: VendorAssignment[],
    collateralId?: string
  ) => void;
  onUpdateServiceBranch?: (
    appId: string,
    serviceBranchCode: string,
    serviceBranchName: string,
    reason: string,
    remarks?: string,
    collateralId?: string
  ) => void;
  onUpdateLosStatus?: (appId: string, newStatus: LosApplicationStatus) => void;
  onInitiateReappraisal?: (params: {
    appId: string;
    purpose: string;
    trancheNumber: string;
    trancheDisbursementAmount?: number;
    constructionMilestone: string;
    targetCollateralId: string;
    remarks: string;
  }) => void;
  applications?: ValuationApplication[];
  onSelectApplication?: (appId: string) => void;
  onAddAnotherCollateral?: (app: ValuationApplication) => void;
  linkedFiApplication?: FiApplication | null;
  onInitiateFiForApp?: (app: ValuationApplication) => void;
  onOpenLinkedFiCase?: (fiAppId: string) => void;
  readOnly?: boolean;
}

export const ApplicationDetailView: React.FC<ApplicationDetailViewProps> = ({
  application,
  currentUser,
  rbacMatrix,
  invoices = [],
  empanelledVendors = [],
  agencyAgreements = [],
  branches = [],
  serviceTiers = [],
  initiationCodes = [],
  reopenHistoryList = [],
  reportVersionsList = [],
  slaEventsList = [],
  applications = [],
  onSelectApplication,
  onAddAnotherCollateral,
  linkedFiApplication,
  onInitiateFiForApp,
  onOpenLinkedFiCase,
  onCancelCollateral,
  onReactivateCollateral,
  onWaiveOffCollateral,
  onBack,
  onUpdateStage,
  onOpenRaiseQuery,
  onOpenUploadDoc,
  onOpenShareAdditionalDoc,
  onPreviewDoc,
  onApproveValuation,
  onApproveRequestValuation,
  onAddQueryReply,
  onRevertQuery,
  onResolveQuery,
  onVerifyDocument,
  onRevokeApplication,
  onCancelVendor,
  onEditApplication,
  onEditCollateral,
  onSaveApplication,
  onDeleteApplication,
  onRequestReportRevision,
  onValidateInvoice,
  onSubmitInvoice,
  onAddExtraCharge,
  onGenerateInvoice,
  onAssignValuers,
  onUpdateServiceBranch,
  onInitiateReappraisal,
  readOnly = false,
}) => {
  const [isReappraisalModalOpen, setIsReappraisalModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<
    'collateral' | 'agency' | 'vendor' | 'documents' | 'loan_customer' | 'subsequent_initiation' | 'previous_initiations' | 'version_history'
  >('collateral');

  // Filter application-specific report versions, reopen history, and SLA events
  const appReportVersions = useMemo(() => {
    const list = (reportVersionsList || []).filter(
      (v) =>
        v.applicationId === application.id ||
        (application.assignedVendors || []).some(
          (asg) => asg.requestId === v.requestId || (asg.assignmentId && v.requestId?.includes(asg.assignmentId))
        )
    );
    if (list.length > 0) return list;

    // Fallback synthesize from application if no external records found yet
    const fallbackList: ReportVersion[] = [];
    const targetVendor = (application.assignedVendors || [])[0] || application.vendor;
    const fmv =
      targetVendor?.valuationAssessment?.fairMarketValue ||
      targetVendor?.fairMarketValue ||
      application.collateral?.financials?.fairMarketValue ||
      8500000;

    fallbackList.push({
      id: `REP-VER-${application.id}-V1`,
      versionId: 'V1',
      requestId: targetVendor?.requestId || application.id,
      applicationId: application.id,
      collateralId: application.collateralId || 'COL-001',
      cycleNumber: 1,
      versionNumber: 1,
      versionLabel: 'V1',
      status: (application.cycleNumber && application.cycleNumber > 1) ? 'Superseded' : (application.isPermanentlyClosed || application.currentStage === 'ACCEPTED') ? 'Accepted' : 'Under Review',
      fairMarketValue: fmv,
      realizableValue: targetVendor?.valuationAssessment?.realizableValue || targetVendor?.realizableValue || Math.round(fmv * 0.9),
      distressValue: targetVendor?.valuationAssessment?.distressValue || Math.round(fmv * 0.78),
      ratePerSqFt: targetVendor?.valuationAssessment?.ratePerSqFt || 5800,
      reportDocumentId: `DOC-VAL-${application.id}-V1`,
      reportFileName: `Valuation_Report_${application.id}_V1.pdf`,
      submittedBy: targetVendor?.valuerName || 'Empanelled Valuer',
      submittedRole: 'Registered Valuer',
      submittedAt: targetVendor?.valuationAssessment?.submittedAt || targetVendor?.reportSubmittedDate || '2026-11-08 17:00',
      agencyId: targetVendor?.parentVendorId || 'PVEN-CBRE-01',
      agencyName: targetVendor?.agencyName || 'Valuation Agency',
    });

    if (application.cycleNumber && application.cycleNumber >= 2) {
      fallbackList.push({
        id: `REP-VER-${application.id}-V2`,
        versionId: 'V2',
        requestId: targetVendor?.requestId || application.id,
        applicationId: application.id,
        collateralId: application.collateralId || 'COL-001',
        cycleNumber: 2,
        versionNumber: 2,
        versionLabel: 'V2',
        status: (application.isPermanentlyClosed || application.currentStage === 'ACCEPTED') ? 'Accepted' : 'Under Review',
        fairMarketValue: Math.round(fmv * 1.08),
        realizableValue: Math.round(fmv * 1.08 * 0.9),
        distressValue: Math.round(fmv * 1.08 * 0.78),
        ratePerSqFt: Math.round(5800 * 1.08),
        reportDocumentId: `DOC-VAL-${application.id}-V2`,
        reportFileName: `Valuation_Report_${application.id}_V2_Revised.pdf`,
        submittedBy: targetVendor?.valuerName || 'Empanelled Valuer',
        submittedRole: 'Registered Valuer',
        submittedAt: '2026-11-10 10:15',
        agencyId: targetVendor?.parentVendorId || 'PVEN-CBRE-01',
        agencyName: targetVendor?.agencyName || 'Valuation Agency',
      });
    }

    return fallbackList;
  }, [reportVersionsList, application]);

  const appReopenHistory = useMemo(() => {
    return (reopenHistoryList || []).filter(
      (h) =>
        h.applicationId === application.id ||
        (application.assignedVendors || []).some(
          (asg) => asg.requestId === h.requestId || (asg.assignmentId && h.requestId?.includes(asg.assignmentId))
        )
    );
  }, [reopenHistoryList, application]);

  const appSlaEvents = useMemo(() => {
    return (slaEventsList || []).filter(
      (e) =>
        e.applicationId === application.id ||
        (application.assignedVendors || []).some(
          (asg) => asg.requestId === e.requestId || (asg.assignmentId && e.requestId?.includes(asg.assignmentId))
        )
    );
  }, [slaEventsList, application]);

  const [activeDocCategory, setActiveDocCategory] = useState<string>('ALL');
  const [selectedDocCollateralFilter, setSelectedDocCollateralFilter] = useState<string>('ALL');
  const [selectedPhoto, setSelectedPhoto] = useState<string | null>(null);
  const [replyTextMap, setReplyTextMap] = useState<Record<string, string>>({});
  const [selectedCollateralIndex, setSelectedCollateralIndex] = useState<number>(0);
  const [isCollateralActionsOpen, setIsCollateralActionsOpen] = useState<boolean>(false);
  const [unifiedTableFilter, setUnifiedTableFilter] = useState<'ALL' | 'ACTIVE' | 'TRAIL' | 'CANCELLED'>('ALL');
  const [unifiedSearchQuery, setUnifiedSearchQuery] = useState<string>('');
  const [showMatrixComparison, setShowMatrixComparison] = useState<boolean>(false);

  // Active Initiation Code Masters filtered strictly to "Valuer" agency type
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

  // Inline Assign Agency Form on same screen (No modal)
  const [isInlineAssignOpen, setIsInlineAssignOpen] = useState(false);
  const [inlineInitCode, setInlineInitCode] = useState<string>(() => {
    const list = initiationCodes && initiationCodes.length > 0 ? initiationCodes : INITIAL_INITIATION_CODE_MASTERS;
    const active = list.filter(isValuerInitiationCode);
    return active[0]?.code || 'NEW';
  });

  // Ensure inlineInitCode is always valid when activeInitiationCodes change
  React.useEffect(() => {
    if (activeInitiationCodes.length > 0 && !activeInitiationCodes.some((c) => c.code === inlineInitCode)) {
      setInlineInitCode(activeInitiationCodes[0].code);
    }
  }, [activeInitiationCodes, inlineInitCode]);

  const [inlineVendorId, setInlineVendorId] = useState('');
  const [inlineRemarks, setInlineRemarks] = useState('');
  const [inlineAssignError, setInlineAssignError] = useState<string | null>(null);
  const [tariffRestrictedModal, setTariffRestrictedModal] = useState<VendorTariffEligibilityResult | null>(null);
  const [validationAlertPopup, setValidationAlertPopup] = useState<{
    title: string;
    message: string;
    type?: 'error' | 'warning' | 'info';
  } | null>(null);
  
  // 3-Dot Actions Menu & Confirmation Modal States
  const [openActionMenu, setOpenActionMenu] = useState<{
    rowKey: string;
    row: any;
    top: number;
    left: number;
    openUpward: boolean;
  } | null>(null);

  const [pendingActionConfirmation, setPendingActionConfirmation] = useState<{
    actionType: 'final_acceptance' | 'reopen';
    title: string;
    description: string;
    bulletPoints?: string[];
    confirmText: string;
    confirmVariant: 'emerald' | 'amber';
    icon: React.ComponentType<{ className?: string }>;
    row: any;
    isRestricted?: boolean;
    restrictionMessage?: string;
    onProceed: () => void;
  } | null>(null);

  // Modal states for Request Technical Details and Query Chat window
  const [selectedDetailRequestId, setSelectedDetailRequestId] = useState<string | null>(null);
  const [selectedDetailVendor, setSelectedDetailVendor] = useState<VendorAssignment | null>(null);
  const [selectedChatRequestId, setSelectedChatRequestId] = useState<string | null>(null);
  const [selectedChatVendor, setSelectedChatVendor] = useState<VendorAssignment | null>(null);
  const [isAssignServiceBranchModalOpen, setIsAssignServiceBranchModalOpen] = useState(false);
  const [isPolicyModalOpen, setIsPolicyModalOpen] = useState(false);
  const [auditCollateralScope, setAuditCollateralScope] = useState<'SELECTED' | 'ALL'>('SELECTED');

  // Revocation & Vendor Cancellation Modals
  const [isRevokeModalOpen, setIsRevokeModalOpen] = useState(false);
  const [revokeReason, setRevokeReason] = useState('Borrower dropped loan request. Collateral inspection not required.');
  const [isRevokeRestrictedModalOpen, setIsRevokeRestrictedModalOpen] = useState(false);
  const [cancelVendorTarget, setCancelVendorTarget] = useState<VendorAssignment | null>(null);
  const [cancelVendorReason, setCancelVendorReason] = useState('Reallocating mandate to secondary agency for faster TAT.');
  const [cancelRestrictedTarget, setCancelRestrictedTarget] = useState<VendorAssignment | null>(null);

  // Re-initiate / Report Revision Modal
  const [isRevisionModalOpen, setIsRevisionModalOpen] = useState(false);
  const [revisionTargetVendor, setRevisionTargetVendor] = useState<VendorAssignment | null>(null);
  const [revisionReasonCategory, setRevisionReasonCategory] = useState('Boundary & Demarcation Discrepancy');
  const [revisionRemarks, setRevisionRemarks] = useState('Discrepancy observed between registered deed boundaries and site inspection report. Please re-verify ground physical boundaries and submit revised appraisal.');

  // Billing Tab States
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string | null>(null);
  const [isAddExtraChargeModalOpen, setIsAddExtraChargeModalOpen] = useState(false);
  const [extraChargeHeading, setExtraChargeHeading] = useState('Municipal Sanction Plan Search & Verification');
  const [extraChargeAmount, setExtraChargeAmount] = useState<number>(1200);
  const [extraChargeDesc, setExtraChargeDesc] = useState('BBMP approved layout map archive verification at head office.');
  
  // Validation Modal in Detail View
  const [isValidateModalOpen, setIsValidateModalOpen] = useState(false);
  const [validationRemarks, setValidationRemarks] = useState('Agreed empanelment rate card verified. Field report approved. Passed for payment.');
  const [validationPaymentRef, setValidationPaymentRef] = useState(`CMS/NEFT/${Date.now().toString().slice(-6)}`);

  const isVendorUser =
    currentUser?.role === 'VENDOR_PARENT_ADMIN' || currentUser?.role === 'VENDOR_FIELD_VALUER' || currentUser?.userType === 'VENDOR_USER';
  const isBankUser = !isVendorUser;
  const isAdmin = currentUser?.role === 'BANK_ADMIN' || !currentUser;
  const canCreateRequest = !readOnly && hasOperationalPermission(currentUser, 'createRequest', rbacMatrix);
  const canApproveValuation = !readOnly && hasOperationalPermission(currentUser, 'approveValuation', rbacMatrix);
  const canDocumentCentre = !readOnly && hasOperationalPermission(currentUser, 'documentCentre', rbacMatrix);
  const canQueryWorkspace = !readOnly && hasOperationalPermission(currentUser, 'queryWorkspace', rbacMatrix);
  const canExceptionWorkspace = !readOnly && hasOperationalPermission(currentUser, 'exceptionWorkspace', rbacMatrix);

  // Branch Access & Operational Modals
  const isAccessible = isApplicationAccessible(application, currentUser);

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isCancelCollateralModalOpen, setIsCancelCollateralModalOpen] = useState(false);
  const [collateralToCancel, setCollateralToCancel] = useState<CollateralEntry | null>(null);
  const [isWaiveOffCollateralModalOpen, setIsWaiveOffCollateralModalOpen] = useState(false);
  const [collateralToWaiveOff, setCollateralToWaiveOff] = useState<CollateralEntry | null>(null);
  const [auditFilterMode, setAuditFilterMode] = useState<'ALL' | 'CANCELLED_COLLATERALS' | 'VENDORS' | 'QUERIES'>('ALL');
  const [auditSearchQuery, setAuditSearchQuery] = useState('');

  // Valuation Report & Journey Modals
  const [isValuationReportModalOpen, setIsValuationReportModalOpen] = useState(false);
  const [selectedReportVendor, setSelectedReportVendor] = useState<VendorAssignment | null>(null);
  const [isJourneyModalOpen, setIsJourneyModalOpen] = useState(false);
  const [selectedJourneyVendor, setSelectedJourneyVendor] = useState<VendorAssignment | null>(null);
  const [copiedRequestId, setCopiedRequestId] = useState<string | null>(null);

  const assignedVendors: VendorAssignment[] =
    application.assignedVendors || (application.vendor ? [application.vendor] : []);

  // Check if report has reached final acceptance stage (Final step of Valuation Process)
  const isReportAccepted =
    application.currentStage === 'FINAL_ACCEPTANCE' ||
    application.currentStage === 'ACCEPTED' ||
    application.currentStage === 'COMPLETED' ||
    Boolean((application as any).isReportAccepted);

  // Check if any vendor has acknowledged
  const acknowledgedVendor = assignedVendors.find(
    (v) => v.vendorStatus !== 'Assigned' || v.acknowledgedDate
  );
  const isRequestAcknowledged =
    !!acknowledgedVendor ||
    application.currentStage === 'VENDOR_ACKNOWLEDGED' ||
    application.currentStage === 'VALUATION_IN_PROGRESS' ||
    application.currentStage === 'BANK_REVIEW' ||
    application.currentStage === 'REPORT_SUBMITTED' ||
    application.currentStage === 'FINAL_ACCEPTANCE';

  // Check if current vendor agency's assignment on this application has been acknowledged
  const myVendorAssignment = isVendorUser && currentUser?.parentVendorId
    ? assignedVendors.find((v) => v.parentVendorId === currentUser.parentVendorId)
    : undefined;
  const isMyMandateNotAcknowledged = Boolean(
    isVendorUser && myVendorAssignment && myVendorAssignment.vendorStatus === 'Assigned'
  );

  // Invoices for this application (Bank users only see agency-submitted invoices, not drafts)
  const appInvoices = [
    ...(application.billingInvoices || []),
    ...invoices.filter((inv) => inv.appId === application.id),
  ]
    .filter((inv, idx, arr) => arr.findIndex((x) => x.invoiceId === inv.invoiceId) === idx)
    .filter((inv) => isVendorUser || (inv.status !== 'DRAFT_GENERATED' && inv.status !== 'DRAFT'));

  // Vendor-wise query channel state: Bank users default to 'ALL' to see all vendor queries immediately
  const defaultQueryChannel =
    isVendorUser && currentUser?.parentVendorId
      ? currentUser.parentVendorId
      : 'ALL';

  const [selectedQueryVendorChannel, setSelectedQueryVendorChannel] = useState<string>(
    defaultQueryChannel
  );
  const [revertModalQuery, setRevertModalQuery] = useState<QueryThread | null>(null);

  // Independent Collaterals List: Each collateral strictly owns its own service branch, waive-off, assigned vendors and cancellation state
  const collateralsList: CollateralEntry[] = useMemo(() => {
    const primaryColId = application.collateralId || 'COL-001';
    if (application.collateralsList && application.collateralsList.length > 0) {
      return application.collateralsList.map((col, idx) => {
        const cId = col.collateralId || (idx === 0 ? primaryColId : `COL-00${idx + 1}`);
        const rawColVendors: VendorAssignment[] = Array.isArray(col.assignedVendors) && col.assignedVendors.length > 0
          ? col.assignedVendors.map((v) => {
              const latestAppAsg = (assignedVendors || []).find(
                (a) =>
                  (a.assignmentId && v.assignmentId && a.assignmentId === v.assignmentId) ||
                  (a.requestId && v.requestId && a.requestId === v.requestId) ||
                  (a.assignmentId && v.requestId && a.assignmentId === v.requestId) ||
                  (a.requestId && v.assignmentId && a.requestId === v.assignmentId)
              );
              return {
                ...v,
                ...(latestAppAsg || {}),
                collateralId: v.collateralId || cId,
              };
            })
          : (assignedVendors || []).filter((v) =>
              idx === 0
                ? v.collateralId === cId || (!v.collateralId && idx === 0)
                : v.collateralId === cId
            );

        const colVendors = deduplicateVendorAssignments(rawColVendors);

        return {
          ...col,
          collateralId: cId,
          collateralNumber: col.collateralNumber || cId,
          assignedVendors: colVendors,
          status: col.status || (col.isCancelled ? 'CANCELLED' : col.isWaivedOff ? 'WAIVED_OFF' : 'ACTIVE'),
          isCancelled: Boolean(col.isCancelled ?? (col.status === 'CANCELLED')),
          isWaivedOff: Boolean(col.isWaivedOff ?? (col.status === 'WAIVED_OFF')),
        };
      });
    }

    return [
      {
        collateralId: primaryColId,
        collateralNumber: application.collateralNumber || primaryColId,
        propertyType: application.collateral.propertyType,
        propertyAddress: application.collateral.propertyAddress,
        flatHouseNo: application.collateral.flatHouseNo,
        addressLine1: application.collateral.addressLine1,
        addressLine2: application.collateral.addressLine2,
        landmark: application.collateral.landmark,
        city: application.collateral.city,
        state: application.collateral.state,
        pinCode: application.collateral.pinCode,
        plotAreaSqFt: application.collateral.plotAreaSqFt,
        builtUpAreaSqFt: application.collateral.builtUpAreaSqFt,
        carpetAreaSqFt: application.collateral.carpetAreaSqFt,
        estimatedFmv: application.collateral.financials.fairMarketValue,
        serviceBranchCode: application.serviceBranchCode,
        serviceBranchName: application.serviceBranchName,
        isCrossBranchService: application.isCrossBranchService,
        serviceBranchRoutingReason: application.serviceBranchRoutingReason,
        serviceBranchAssignedAt: application.serviceBranchAssignedAt,
        serviceBranchAssignedBy: application.serviceBranchAssignedBy,
        status: 'ACTIVE',
        isCancelled: false,
        isWaivedOff: false,
        assignedVendors: deduplicateVendorAssignments(
          (assignedVendors || []).map((v) => ({ ...v, collateralId: v.collateralId || primaryColId }))
        ),
      },
    ];
  }, [application, assignedVendors]);

  // Safe selected collateral index (within bounds)
  const safeCollateralIndex = Math.min(
    selectedCollateralIndex,
    Math.max(0, collateralsList.length - 1)
  );

  const activeCollateral = collateralsList[safeCollateralIndex]
    ? {
        ...application.collateral,
        ...collateralsList[safeCollateralIndex],
        collateralId: collateralsList[safeCollateralIndex].collateralId,
        collateralNumber: collateralsList[safeCollateralIndex].collateralNumber || collateralsList[safeCollateralIndex].collateralId,
        propertyType: collateralsList[safeCollateralIndex].propertyType,
        serviceTierCode:
          safeCollateralIndex === 0
            ? collateralsList[safeCollateralIndex].serviceTierCode ??
              application.collateral?.serviceTierCode ??
              application.serviceTierCode ??
              ''
            : collateralsList[safeCollateralIndex].serviceTierCode || '',
        serviceTierName:
          safeCollateralIndex === 0
            ? collateralsList[safeCollateralIndex].serviceTierName ??
              application.collateral?.serviceTierName ??
              application.serviceTierName ??
              ''
            : collateralsList[safeCollateralIndex].serviceTierName || '',
        propertyAddress: collateralsList[safeCollateralIndex].propertyAddress || application.collateral.propertyAddress,
        city: collateralsList[safeCollateralIndex].city || application.collateral.city,
        carpetAreaSqFt: collateralsList[safeCollateralIndex].carpetAreaSqFt ?? application.collateral.carpetAreaSqFt,
        builtUpAreaSqFt: collateralsList[safeCollateralIndex].builtUpAreaSqFt ?? application.collateral.builtUpAreaSqFt,
        status: collateralsList[safeCollateralIndex].status || 'ACTIVE',
        isCancelled: Boolean(collateralsList[safeCollateralIndex].isCancelled),
        isWaivedOff: Boolean(collateralsList[safeCollateralIndex].isWaivedOff || collateralsList[safeCollateralIndex].status === 'WAIVED_OFF'),
        assignedVendors: collateralsList[safeCollateralIndex].assignedVendors || [],
        financials: {
          ...application.collateral.financials,
          fairMarketValue:
            collateralsList[safeCollateralIndex].estimatedFmv ||
            application.collateral.financials.fairMarketValue,
        },
      }
    : application.collateral;

  // Collateral-wise Service Branch Authority & Mapped Agencies
  const originBranchCode = application.loan?.branchCode || application.branchCode || 'BLR-HSR';
  const branchActionAuth = isActionPermittedForServiceBranch(
    application,
    currentUser,
    branches,
    collateralsList[safeCollateralIndex] || activeCollateral.collateralId
  );
  const isServiceBranchActionAllowed = branchActionAuth.allowed;

  const activeBranchCode =
    activeCollateral.serviceBranchCode ||
    application.serviceBranchCode ||
    branchActionAuth.serviceBranchCode ||
    originBranchCode;
  const activeBranchObj = branches.find((b) => b.branchCode === activeBranchCode);
  const activeBranchName =
    activeCollateral.serviceBranchName ||
    activeBranchObj?.branchName ||
    (!activeCollateral.serviceBranchCode ? application.serviceBranchName || application.branchName : undefined) ||
    activeBranchCode;
  const activeCollateralIsCrossBranch = activeCollateral.serviceBranchCode
    ? Boolean(activeCollateral.isCrossBranchService) ||
      activeCollateral.serviceBranchCode.toLowerCase() !== originBranchCode.toLowerCase()
    : Boolean(application.isCrossBranchService) ||
      activeBranchCode.toLowerCase() !== originBranchCode.toLowerCase();

  // Strictly show only active Valuer agencies mapped to the collateral's Service Branch
  // AND within the logged-in user's mapped branch(es) — never fall back to Origin or other branches.
  const branchMappedAgencies = useMemo(() => {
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

    const seen = new Set<string>();
    return empanelledVendors.filter((v) => {
      if (v.status !== 'ACTIVE') return false;
      if (!isValuerAgency(v, agencyAgreements)) return false;
      if (!isAgencyMappedToServiceBranch(v, targetServiceBranch, agencyAgreements)) return false;
      const id = v.parentVendorId;
      if (!id || seen.has(id)) return false;
      seen.add(id);
      return true;
    });
  }, [empanelledVendors, agencyAgreements, activeBranchCode, currentUser]);

  React.useEffect(() => {
    if (inlineVendorId && !branchMappedAgencies.some((v) => v.parentVendorId === inlineVendorId)) {
      setInlineVendorId('');
    }
  }, [branchMappedAgencies, inlineVendorId]);

  const activeCollateralHasAssignedVendors = (activeCollateral.assignedVendors || []).some(
    (v) => !isAssignmentCancelled(v)
  );

  const valuerServiceTiers = useMemo(() => {
    const list = serviceTiers && serviceTiers.length > 0 ? serviceTiers : INITIAL_SERVICE_TIER_MASTERS;
    return list.filter(isValuerServiceTier);
  }, [serviceTiers]);

  const linkedServiceTier = useMemo(() => {
    const code = activeCollateral.serviceTierCode;
    if (!code) return null;
    const list = serviceTiers && serviceTiers.length > 0 ? serviceTiers : INITIAL_SERVICE_TIER_MASTERS;
    return list.find((t) => t.tierCode === code) || null;
  }, [activeCollateral.serviceTierCode, serviceTiers]);

  const ongoingCollateralRequests = useMemo(() => {
    return getOngoingAgencyAssignments(activeCollateral.assignedVendors);
  }, [activeCollateral.assignedVendors]);

  const handleDirectServiceTierChange = (newTierCode: string) => {
    const currentCode = activeCollateral.serviceTierCode || '';
    if (newTierCode === currentCode) return;

    if (ongoingCollateralRequests.length > 0) {
      const reqIds = ongoingCollateralRequests
        .map((r) => r.requestId || r.assignmentId || r.agencyName)
        .filter(Boolean)
        .join(', ');
      setValidationAlertPopup({
        title: 'Service Tier Modification Restricted — Charge Matrix Impact',
        message: `An agency valuation request (${reqIds}) is already ongoing for this collateral. Modifying the Service Tier will impact the applicable charge matrix for the request, so please cancel or complete the ongoing request before modifying.`,
        type: 'warning',
      });
      return;
    }

    if (!onSaveApplication && !onEditApplication) return;
    const list = serviceTiers && serviceTiers.length > 0 ? serviceTiers : INITIAL_SERVICE_TIER_MASTERS;
    const matched = newTierCode ? list.find((t) => t.tierCode === newTierCode) : null;
    if (newTierCode && !matched) return;

    const baseList =
      application.collateralsList && application.collateralsList.length > 0
        ? application.collateralsList
        : [
            {
              ...activeCollateral,
              collateralId: activeCollateral.collateralId || application.collateralId || 'COL-001',
              propertyAddress: activeCollateral.propertyAddress || application.collateral.propertyAddress,
              city: activeCollateral.city || application.collateral.city,
              propertyType: activeCollateral.propertyType || application.collateral.propertyType,
              assignedVendors: activeCollateral.assignedVendors || [],
            },
          ];

    const updatedCollateralsList = baseList.map((col, idx) => {
      if (idx === safeCollateralIndex || col.collateralId === activeCollateral.collateralId) {
        return {
          ...col,
          serviceTierCode: matched ? matched.tierCode : '',
          serviceTierName: matched ? matched.tierName : '',
        };
      }
      return col;
    });

    const isPrimary = safeCollateralIndex === 0 || activeCollateral.collateralId === application.collateralId;

    const updatedApp: ValuationApplication = {
      ...application,
      collateralsList: updatedCollateralsList,
      collateral: isPrimary
        ? {
            ...application.collateral,
            serviceTierCode: matched ? matched.tierCode : '',
            serviceTierName: matched ? matched.tierName : '',
          }
        : application.collateral,
      serviceTierCode: isPrimary ? (matched ? matched.tierCode : '') : application.serviceTierCode,
      serviceTierName: isPrimary ? (matched ? matched.tierName : '') : application.serviceTierName,
      auditLogs: [
        {
          id: `LOG-TIER-${Date.now()}`,
          timestamp: new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }),
          actor: currentUser ? currentUser.name : 'Bank Officer',
          actorRole: currentUser?.designation || 'Credit Operations Desk',
          action: 'Service Tier Updated for Collateral',
          details: matched
            ? `Updated Service Tier for collateral ${activeCollateral.collateralNumber || activeCollateral.collateralId} to "${matched.tierName}" linked with Service Tier Master.`
            : `Cleared Service Tier selection for collateral ${activeCollateral.collateralNumber || activeCollateral.collateralId}.`,
        },
        ...(application.auditLogs || []),
      ],
    };

    if (onSaveApplication) {
      onSaveApplication(updatedApp);
    } else if (onEditApplication) {
      onEditApplication(updatedApp);
    }
  };

  const isCurrentCollateralCancelled = Boolean(
    activeCollateral.isCancelled || activeCollateral.status === 'CANCELLED'
  );
  const isCurrentCollateralWaivedOff = Boolean(
    (activeCollateral as CollateralEntry).isWaivedOff || activeCollateral.status === 'WAIVED_OFF'
  );

  // 4 Strict Application-Level Statuses
  const stageKeys: WorkflowStage[] = [
    'VENDOR_ASSIGNMENT_PENDING',
    'ASSIGNED_TO_VENDOR',
    'REPORT_SUBMITTED',
    'ACCEPTED',
  ];

  // Requirement 4: Application Status based on Collateral Valuation Status,
  // and Collateral Status based on Valuation Request(s) assigned to agency.
  const activeCollateralValuationStatus = useMemo(() => {
    return deriveCollateralValuationStatus(activeCollateral, isReportAccepted);
  }, [activeCollateral, isReportAccepted]);

  const derivedAppStatus = useMemo(() => {
    return deriveApplicationValuationStatus(
      collateralsList,
      isReportAccepted,
      application.queries || []
    );
  }, [collateralsList, isReportAccepted, application.queries]);

  const normalizedAppStage = derivedAppStatus.normalizedKey;
  const currentStageIndex = stageKeys.indexOf(normalizedAppStage);

  // Requirement 1: Valuation Trail strictly for respective selected collateral
  const collateralTrailCount = useMemo(() => {
    const cycleIds = new Set<string>();
    const activeColId = activeCollateral.collateralId;

    if (
      application.collateralId === activeColId ||
      !application.collateralId ||
      safeCollateralIndex === 0
    ) {
      cycleIds.add(application.id);
    }

    if (application.previousInitiations) {
      application.previousInitiations.forEach((p) => {
        if (p.collateralId === activeColId || (!p.collateralId && safeCollateralIndex === 0)) {
          cycleIds.add(p.id);
        }
      });
    }

    applications.forEach((a) => {
      const isDirectSub =
        application.subsequentInitiationIds?.includes(a.id) ||
        a.subsequentInitiationIds?.includes(application.id);
      const isParentChild =
        (application.sourceLosAppId && a.id === application.sourceLosAppId) ||
        (a.sourceLosAppId && a.sourceLosAppId === application.id) ||
        (application.sourceLosAppId &&
          a.sourceLosAppId &&
          application.sourceLosAppId === a.sourceLosAppId);
      const isSameLoan =
        application.loan?.loanAppNo &&
        a.loan?.loanAppNo &&
        application.loan.loanAppNo === a.loan.loanAppNo;

      if (isDirectSub || isParentChild || isSameLoan) {
        if (a.collateralId === activeColId || (!a.collateralId && safeCollateralIndex === 0)) {
          cycleIds.add(a.id);
        }
      }
    });

    return Math.max(1, cycleIds.size);
  }, [application, applications, activeCollateral.collateralId, safeCollateralIndex]);

  const totalSubsequentCount = collateralTrailCount;

  const formatCurrency = (val?: number | null) => {
    if (val === undefined || val === null || isNaN(val)) return '₹0';
    return `₹${Math.round(val).toLocaleString('en-IN')}`;
  };

  const fmv = application.collateral.financials.fairMarketValue;
  const loanSanctioned = application.loan.sanctionedAmount || application.loan.requestedAmount;
  const ltv = fmv ? ((loanSanctioned / fmv) * 100).toFixed(1) : null;

  const handleSendReply = (queryId: string) => {
    const text = replyTextMap[queryId];
    if (!text || !text.trim()) return;
    onAddQueryReply(application.id, queryId, text.trim());
    setReplyTextMap((prev) => ({ ...prev, [queryId]: '' }));
  };

  // Revoke Handler
  const handleConfirmRevoke = () => {
    if (onRevokeApplication) {
      onRevokeApplication(application.id, revokeReason);
    }
    setIsRevokeModalOpen(false);
  };

  // Cancel Vendor Handler
  const handleConfirmCancelVendor = () => {
    if (cancelVendorTarget && onCancelVendor) {
      onCancelVendor(application.id, cancelVendorTarget.assignmentId, cancelVendorReason);
    }
    setCancelVendorTarget(null);
  };

  // Add Extra Charge Handler
  const handleConfirmAddExtraCharge = () => {
    if (!selectedInvoiceId || !onAddExtraCharge) return;
    const newCharge: BillingInvoiceExtraCharge = {
      id: `EXC-${Date.now()}`,
      heading: extraChargeHeading,
      amount: Number(extraChargeAmount) || 0,
      description: extraChargeDesc,
    };
    onAddExtraCharge(selectedInvoiceId, newCharge);
    setIsAddExtraChargeModalOpen(false);
  };

  // Active collateral vendors strictly for the selected collateral
  const activeCollateralVendors = useMemo(() => {
    return (activeCollateral.assignedVendors || []).filter(
      (v) => v.vendorStatus !== 'Cancelled'
    );
  }, [activeCollateral.assignedVendors]);

  const activeCollateralVendorIds = useMemo(() => {
    return (activeCollateral.assignedVendors || [])
      .map((v) => v.parentVendorId || (v as any).vendorId)
      .filter(Boolean);
  }, [activeCollateral.assignedVendors]);

  // Unified Agency Mandates & Valuation Trail rows strictly for the selected collateral
  const allUnifiedRows = useMemo(() => {
    const rows: Array<{
      rowKey: string;
      requestId: string;
      initiationCode: string;
      isTrailRecord: boolean;
      cycleId: string;
      agencyName: string;
      valuerName: string;
      valuerContact?: string;
      parentVendorId?: string;
      assignmentId?: string;
      statusLabel: string;
      statusBadgeClass: string;
      statusDotColor: string;
      isClosed: boolean;
      isAccepted: boolean;
      isCancelled: boolean;
      inspectionDate?: string;
      slaTargetHours?: number;
      fairMarketValue?: number;
      realizableValue?: number;
      rawVendor?: VendorAssignment;
    }> = [];

    const seenRowKeys = new Set<string>();
    const getUniqueRowKey = (candidate: string): string => {
      let uniqueKey = candidate;
      let suffix = 1;
      while (seenRowKeys.has(uniqueKey)) {
        uniqueKey = `${candidate}-${suffix++}`;
      }
      seenRowKeys.add(uniqueKey);
      return uniqueKey;
    };

    const seenTrailKeys = new Set<string>();
    const activeColId = activeCollateral.collateralId;

    // 1. Current Active/Mandated Vendors for this collateral
    const currentVendors = deduplicateVendorAssignments(activeCollateral.assignedVendors || []);
    currentVendors.forEach((vendor, idx) => {
      const isCancelled = vendor.vendorStatus === 'Cancelled' || Boolean((vendor as any).isCancelled);
      const isAccepted =
        vendor.vendorStatus === 'Accepted' ||
        vendor.vendorStatus === 'Valuation Accepted' ||
        Boolean(vendor.isAccepted) ||
        Boolean((vendor as any).acceptedAt);
      const agencyStatus = getAgencyRequestStatus(vendor, isAccepted);
      const reqId = vendor.requestId || getAssignmentRequestId(vendor, application.id, idx, application);
      const reqType = getRequestTypeCode(application, vendor, application.id);

      const stObj = serviceTiers.find(
        (st) => st.initiationCode === vendor.initiationCode || st.tierCode === vendor.serviceTierCode
      );
      const initCode = vendor.initiationCode || stObj?.initiationCode || reqType;

      rows.push({
        rowKey: getUniqueRowKey(`curr-${vendor.assignmentId || reqId}-${idx}`),
        requestId: reqId,
        initiationCode: initCode,
        isTrailRecord: false,
        cycleId: application.id,
        agencyName: vendor.agencyName || vendor.vendorName || 'Empanelled Agency',
        valuerName: vendor.valuerName || 'Lead Certified Valuer',
        valuerContact: vendor.valuerContact,
        parentVendorId: vendor.parentVendorId,
        assignmentId: vendor.assignmentId,
        statusLabel: isAccepted ? 'Final Acceptance' : agencyStatus.label,
        statusBadgeClass: isAccepted ? 'bg-emerald-50 text-emerald-800 border-emerald-300' : agencyStatus.badgeClass,
        statusDotColor: isAccepted ? 'bg-emerald-600' : agencyStatus.dotColor,
        isClosed: isAccepted || agencyStatus.isClosed,
        isAccepted: isAccepted,
        isCancelled: isCancelled,
        inspectionDate: vendor.inspectionDate,
        slaTargetHours: vendor.slaTargetHours || 48,
        fairMarketValue:
          vendor.valuationAssessment?.fairMarketValue ||
          vendor.fairMarketValue ||
          (isAccepted ? activeCollateral.financials?.fairMarketValue : undefined),
        realizableValue:
          vendor.valuationAssessment?.realizableValue ||
          vendor.realizableValue ||
          (isAccepted
            ? activeCollateral.financials?.realizableValue ||
              Math.round((activeCollateral.financials?.fairMarketValue || 0) * 0.9)
            : undefined),
        rawVendor: vendor,
      });
    });

    // 2. Previous Initiation Trail Records (Archived valuation cycles strictly for active collateral)
    if (application.previousInitiations && application.previousInitiations.length > 0) {
      application.previousInitiations.forEach((prevInit, pIdx) => {
        if (
          prevInit.collateralId &&
          prevInit.collateralId !== activeColId &&
          prevInit.collateralId !== 'ALL' &&
          safeCollateralIndex > 0
        ) {
          return;
        }

        if (prevInit.assignedVendors && prevInit.assignedVendors.length > 0) {
          prevInit.assignedVendors.forEach((pv, pvIdx) => {
            const stObj = serviceTiers.find(
              (st) => st.initiationCode === pv.initiationCode || st.tierCode === pv.serviceTierCode
            );
            const initCode = pv.initiationCode || stObj?.initiationCode || 'SUBSEQUENT_REVISIT';
            const reqId = getAssignmentRequestId(pv, prevInit.id, pvIdx, prevInit, {
              collateralId: pv.collateralId || prevInit.collateralId || activeColId,
            });

            const trailDupKey = `${prevInit.id}-${pv.assignmentId || reqId}-${pvIdx}`;
            if (seenTrailKeys.has(trailDupKey)) return;
            seenTrailKeys.add(trailDupKey);

            const isAccepted =
              pv.vendorStatus === 'Accepted' ||
              pv.vendorStatus === 'Valuation Accepted' ||
              Boolean(pv.isAccepted) ||
              !pv.isCancelled;

            const baseKey = `trail-${prevInit.id}-p${pIdx}-${pv.assignmentId || pv.requestId || `v${pvIdx}`}`;

            rows.push({
              rowKey: getUniqueRowKey(baseKey),
              requestId: reqId,
              initiationCode: initCode,
              isTrailRecord: true,
              cycleId: prevInit.id,
              agencyName: pv.agencyName || pv.vendorName || 'Empanelled Valuer',
              valuerName: pv.valuerName || 'Certified Valuer',
              valuerContact: pv.valuerContact,
              parentVendorId: pv.parentVendorId,
              assignmentId: pv.assignmentId,
              statusLabel: pv.isCancelled ? 'Cancelled' : 'Final Acceptance',
              statusBadgeClass: pv.isCancelled
                ? 'bg-rose-50 text-rose-700 border-rose-200'
                : 'bg-emerald-50 text-emerald-800 border-emerald-300',
              statusDotColor: pv.isCancelled ? 'bg-rose-500' : 'bg-emerald-600',
              isClosed: true,
              isAccepted: isAccepted,
              isCancelled: Boolean(pv.isCancelled),
              inspectionDate: pv.inspectionDate || prevInit.initiatedDate,
              slaTargetHours: pv.slaTargetHours || 48,
              fairMarketValue:
                pv.fairMarketValue || pv.valuationAssessment?.fairMarketValue || prevInit.fairMarketValue,
              realizableValue:
                pv.realizableValue || pv.valuationAssessment?.realizableValue || prevInit.realizableValue,
              rawVendor: {
                ...pv,
                assignmentId: pv.assignmentId || reqId,
                parentVendorId: pv.parentVendorId || 'PV-TRAIL',
                agencyName: pv.agencyName || pv.vendorName || 'Empanelled Valuer',
                vendorStatus: pv.isCancelled ? 'Cancelled' : 'Accepted',
              } as VendorAssignment,
            });
          });
        } else {
          const reqId = getAssignmentRequestId(undefined, prevInit.id, pIdx, prevInit, {
            collateralId: prevInit.collateralId || activeColId,
          });
          const trailDupKey = `${prevInit.id}-${reqId}`;
          if (seenTrailKeys.has(trailDupKey)) return;
          seenTrailKeys.add(trailDupKey);

          rows.push({
            rowKey: getUniqueRowKey(`trail-${prevInit.id}-p${pIdx}-standalone`),
            requestId: reqId,
            initiationCode: 'SUBSEQUENT_REVISIT',
            isTrailRecord: true,
            cycleId: prevInit.id,
            agencyName: 'Archived Valuation Agency',
            valuerName: 'Lead Valuation Appraiser',
            statusLabel: 'Final Acceptance',
            statusBadgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
            statusDotColor: 'bg-emerald-600',
            isClosed: true,
            isAccepted: true,
            isCancelled: false,
            inspectionDate: prevInit.initiatedDate,
            slaTargetHours: 48,
            fairMarketValue: prevInit.fairMarketValue,
            realizableValue: prevInit.realizableValue,
            rawVendor: {
              assignmentId: reqId,
              parentVendorId: 'PV-TRAIL',
              agencyName: 'Archived Valuation Agency',
              vendorStatus: 'Accepted',
              valuationAssessment: {
                fairMarketValue: prevInit.fairMarketValue || 0,
                realizableValue: prevInit.realizableValue || 0,
              },
            } as any,
          });
        }
      });
    }

    // 3. Related subsequent applications from applications list for this collateral
    applications.forEach((subApp) => {
      if (subApp.id === application.id) return;
      const isRelated =
        application.subsequentInitiationIds?.includes(subApp.id) ||
        subApp.subsequentInitiationIds?.includes(application.id) ||
        (application.loan?.loanAppNo && subApp.loan?.loanAppNo === application.loan.loanAppNo);

      if (!isRelated) return;
      if (subApp.collateralId && subApp.collateralId !== activeColId && safeCollateralIndex > 0) return;

      const subVendors = subApp.assignedVendors || (subApp.vendor ? [subApp.vendor] : []);
      subVendors.forEach((sv, svIdx) => {
        const reqId = sv.requestId || getAssignmentRequestId(sv, subApp.id, svIdx, subApp);
        if (rows.some((r) => r.requestId === reqId)) return;

        const isSubDone =
          subApp.currentStage === 'FINAL_ACCEPTANCE' ||
          subApp.currentStage === 'ACCEPTED' ||
          subApp.currentStage === 'COMPLETED';
        const svStatus = getAgencyRequestStatus(sv, isSubDone);
        const isAccepted =
          sv.vendorStatus === 'Accepted' ||
          sv.vendorStatus === 'Valuation Accepted' ||
          Boolean(sv.isAccepted) ||
          isSubDone;
        const stObj = serviceTiers.find(
          (st) => st.initiationCode === sv.initiationCode || st.tierCode === sv.serviceTierCode
        );
        const initCode = sv.initiationCode || stObj?.initiationCode || 'SUBSEQUENT_REVISIT';

        rows.push({
          rowKey: getUniqueRowKey(`subapp-${subApp.id}-${sv.assignmentId || sv.requestId || `v${svIdx}`}`),
          requestId: reqId,
          initiationCode: initCode,
          isTrailRecord: true,
          cycleId: subApp.id,
          agencyName: sv.agencyName || sv.vendorName || 'Empanelled Agency',
          valuerName: sv.valuerName || 'Lead Certified Valuer',
          valuerContact: sv.valuerContact,
          parentVendorId: sv.parentVendorId,
          assignmentId: sv.assignmentId,
          statusLabel: isAccepted ? 'Final Acceptance' : svStatus.label,
          statusBadgeClass: isAccepted
            ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
            : svStatus.badgeClass,
          statusDotColor: isAccepted
            ? 'bg-emerald-600'
            : sv.vendorStatus === 'Cancelled'
            ? 'bg-rose-500'
            : 'bg-amber-500',
          isClosed: isAccepted || svStatus.isClosed,
          isAccepted: isAccepted,
          isCancelled: sv.vendorStatus === 'Cancelled',
          inspectionDate: sv.inspectionDate,
          slaTargetHours: sv.slaTargetHours || 48,
          fairMarketValue: sv.valuationAssessment?.fairMarketValue || subApp.collateral?.financials?.fairMarketValue,
          realizableValue: sv.valuationAssessment?.realizableValue || subApp.collateral?.financials?.realizableValue,
          rawVendor: sv,
        });
      });
    });

    return rows;
  }, [
    activeCollateral,
    application,
    applications,
    serviceTiers,
    isReportAccepted,
    safeCollateralIndex,
  ]);

  // Helper: Active Queue only displays Pending cases (Under Query, Pending for report, Pending for acknowledge)
  const isPendingRequestCase = (row: (typeof allUnifiedRows)[0]) => {
    if (row.isCancelled || row.isAccepted) return false;
    const vStatus = row.rawVendor?.vendorStatus;
    const isUnderQuery =
      vStatus === 'Query Raised' ||
      (application.queries || []).some(
        (q) =>
          (q.targetVendorId === row.parentVendorId ||
            q.raisingVendorId === row.parentVendorId ||
            q.vendorId === row.parentVendorId ||
            q.requestId === row.requestId) &&
          (q.status === 'Query Raised' || q.status === 'Open')
      );
    const isPendingAcknowledge =
      vStatus === 'Assigned' || row.statusLabel === 'Pending Acknowledge' || row.statusLabel === 'Assigned';
    const isPendingReport =
      vStatus === 'Acknowledged' ||
      vStatus === 'Site Inspection Scheduled' ||
      vStatus === 'In Progress' ||
      row.statusLabel === 'Site Inspection Scheduled' ||
      row.statusLabel === 'In Progress';
    if (isUnderQuery || isPendingAcknowledge || isPendingReport) return true;
    return !row.isClosed && !row.isAccepted;
  };

  const filteredUnifiedRows = useMemo(() => {
    return allUnifiedRows.filter((row) => {
      if (unifiedTableFilter === 'ACTIVE') {
        // Requirement 4: Active Queue card only displays pending cases
        if (!isPendingRequestCase(row)) return false;
      } else if (unifiedTableFilter === 'TRAIL') {
        if (!row.isTrailRecord && !row.isClosed) return false;
      } else if (unifiedTableFilter === 'CANCELLED') {
        if (!row.isCancelled) return false;
      }

      if (unifiedSearchQuery.trim()) {
        const q = unifiedSearchQuery.trim().toLowerCase();
        const matches =
          row.requestId.toLowerCase().includes(q) ||
          row.initiationCode.toLowerCase().includes(q) ||
          row.agencyName.toLowerCase().includes(q) ||
          row.valuerName.toLowerCase().includes(q) ||
          row.statusLabel.toLowerCase().includes(q);
        if (!matches) return false;
      }

      return true;
    });
  }, [allUnifiedRows, unifiedTableFilter, unifiedSearchQuery, application.queries]);

  // Requirement 1: Query Workspace for selected collateral (and queries applicable to ALL collaterals)
  const selectedCollateralQueries = useMemo(() => {
    return (application.queries || []).filter((q) => {
      // If query is specifically mapped to another collateral, filter it out
      if (q.collateralId && q.collateralId !== 'ALL' && q.collateralId !== activeCollateral.collateralId) {
        return false;
      }
      // If query is mapped to this collateral or 'ALL' or untagged
      if (!q.collateralId || q.collateralId === 'ALL' || q.collateralId === activeCollateral.collateralId) {
        return true;
      }
      if (q.targetVendorId && activeCollateralVendorIds.includes(q.targetVendorId)) {
        return true;
      }
      if (q.vendorId && activeCollateralVendorIds.includes(q.vendorId)) {
        return true;
      }
      if (q.raisingVendorId && activeCollateralVendorIds.includes(q.raisingVendorId)) {
        return true;
      }
      if (q.isBroadcast || q.targetVendorId === 'ALL') {
        return true;
      }
      if (collateralsList.length <= 1) {
        return true;
      }
      return false;
    });
  }, [application.queries, activeCollateral.collateralId, activeCollateralVendorIds, collateralsList.length]);

  // Queries raised by agency awaiting Bank revert
  const pendingAgencyQueries = useMemo(() => {
    return (application.queries || []).filter(
      (q) =>
        q.status === 'Query Raised' ||
        (q.status === 'Open' &&
          (q.raisingVendorId ||
            q.vendorId ||
            q.raisedByRole?.toLowerCase().includes('valuer') ||
            q.raisedByRole?.toLowerCase().includes('agency')))
    );
  }, [application.queries]);

  // All agencies allocated across all collaterals and application
  const allApplicationVendors = useMemo(() => {
    const list: VendorAssignment[] = [];
    const seen = new Set<string>();
    (application.assignedVendors || []).forEach((v) => {
      const pid = v.parentVendorId || (v as any).vendorId;
      if (pid && !seen.has(pid)) {
        seen.add(pid);
        list.push(v);
      }
    });
    (collateralsList || []).forEach((col) => {
      (col.assignedVendors || []).forEach((v) => {
        const pid = v.parentVendorId || (v as any).vendorId;
        if (pid && !seen.has(pid)) {
          seen.add(pid);
          list.push(v);
        }
      });
    });
    if (application.vendor) {
      const pid = application.vendor.parentVendorId;
      if (pid && !seen.has(pid)) {
        seen.add(pid);
        list.push(application.vendor);
      }
    }
    return list;
  }, [application.assignedVendors, collateralsList, application.vendor]);

  // Filter queries based on selected vendor channel: bank users seeing ALL see everything across application
  const filteredQueries = useMemo(() => {
    if (isVendorUser) {
      return selectedCollateralQueries.filter(
        (q) =>
          !q.targetVendorId ||
          q.targetVendorId === 'ALL' ||
          q.targetVendorId === currentUser?.parentVendorId ||
          q.vendorId === currentUser?.parentVendorId ||
          q.raisingVendorId === currentUser?.parentVendorId
      );
    }
    // For bank users: 'ALL' means show ALL queries across all agencies & collaterals!
    if (selectedQueryVendorChannel === 'ALL') {
      return application.queries || [];
    }
    return (application.queries || []).filter(
      (q) =>
        q.targetVendorId === selectedQueryVendorChannel ||
        q.vendorId === selectedQueryVendorChannel ||
        q.raisingVendorId === selectedQueryVendorChannel ||
        q.isBroadcast ||
        q.targetVendorId === 'ALL'
    );
  }, [
    isVendorUser,
    selectedCollateralQueries,
    currentUser?.parentVendorId,
    selectedQueryVendorChannel,
    application.queries,
  ]);

  // Requirement 1: Documents strictly for respective selected collateral
  const selectedCollateralDocs = useMemo(() => {
    return application.documents.filter((doc) => {
      if (doc.collateralId && doc.collateralId !== 'ALL') {
        return doc.collateralId === activeCollateral.collateralId;
      }
      if (collateralsList.length <= 1) {
        return true;
      }
      if (doc.category === 'KYC & Loan' || !doc.collateralId) {
        return true;
      }
      return false;
    });
  }, [application.documents, activeCollateral.collateralId, collateralsList.length]);

  // Filter documents based on category
  const filteredDocuments = selectedCollateralDocs.filter((doc) => {
    if (activeDocCategory !== 'ALL' && doc.category !== activeDocCategory) {
      return false;
    }
    if (isVendorUser && currentUser?.parentVendorId) {
      if (
        doc.targetVendorIds &&
        doc.targetVendorIds.length > 0 &&
        !doc.targetVendorIds.includes('ALL') &&
        !doc.targetVendorIds.includes(currentUser.parentVendorId)
      ) {
        return false;
      }
    }
    return true;
  });

  // Requirement 1: Audit Trail strictly for respective selected collateral
  const selectedCollateralAuditLogs = useMemo(() => {
    const colId = (activeCollateral.collateralId || '').toLowerCase();
    const colNum = (activeCollateral.collateralNumber || '').toLowerCase();
    const vendorNames = (activeCollateral.assignedVendors || []).map((v) =>
      (v.agencyName || v.vendorName || '').toLowerCase()
    );

    return (application.auditLogs || []).filter((log) => {
      if (log.collateralId) return log.collateralId === activeCollateral.collateralId;
      const d = (log.details || '').toLowerCase();
      const a = (log.action || '').toLowerCase();
      if (d.includes(colId) || (colNum && d.includes(colNum))) return true;
      if (a.includes(colId) || (colNum && a.includes(colNum))) return true;
      if (vendorNames.some((vn) => vn && (d.includes(vn) || a.includes(vn)))) return true;
      if (collateralsList.length <= 1) return true;
      return false;
    });
  }, [application.auditLogs, activeCollateral, collateralsList.length]);

  const activeChannelVendor = activeCollateralVendors.find(
    (v) => v.parentVendorId === selectedQueryVendorChannel
  );

  if (isBankUser && !isAccessible) {
    return (
      <div className="p-8 max-w-xl mx-auto text-center bg-white rounded-2xl border border-slate-200 shadow-sm mt-8 space-y-4">
        <div className="w-14 h-14 bg-rose-50 text-rose-600 rounded-full flex items-center justify-center mx-auto border border-rose-200">
          <Lock className="w-7 h-7" />
        </div>
        <h2 className="text-xl font-bold text-slate-800">Branch Access Restricted</h2>
        <p className="text-sm text-slate-600 leading-relaxed">
          You do not have authorization to view this valuation application. As a bank officer, your profile is restricted to your assigned branches:
          <strong className="text-slate-900 block mt-1 font-mono">
            {getUserAssignedBranchCodes(currentUser).join(', ')}
          </strong>
        </p>
        <div className="p-3 bg-slate-50 rounded-lg text-xs text-slate-600 border border-slate-200 inline-block text-left">
          <div>• Origin Branch: <strong>{application.loan?.branchName || application.branchName} ({application.loan?.branchCode || application.branchCode})</strong></div>
          <div>• Service Branch: <strong>{application.serviceBranchName || application.serviceBranchCode} ({application.serviceBranchCode})</strong></div>
        </div>
        <div>
          <button
            onClick={onBack}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg cursor-pointer inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Return to Valuation Worklist</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Revocation Warning Alert if already revoked */}
      {application.isRevoked && (
        <div className="bg-rose-50/70 border border-rose-200 rounded-xl px-4 py-3 flex items-start gap-3 text-rose-900 text-xs">
          <Ban className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <div className="font-semibold text-rose-950">
              Valuation Request Revoked · {application.revokedDate || 'Today'} by {application.revokedBy || 'Bank Credit Desk'}
            </div>
            <p className="text-rose-800">
              {application.revokedReason || 'Administrative revocation'}
            </p>
          </div>
        </div>
      )}

      {/* 1. MINIMAL APPLICATION HEADER */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3.5 border-b border-slate-200/80">
        <div className="flex items-start gap-3 min-w-0">
          {!readOnly && (
            <button
              type="button"
              onClick={onBack}
              className="mt-0.5 p-1.5 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
              title="Back to Valuations Queue"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-lg font-semibold tracking-tight text-slate-900 font-mono tabular-nums">
                {application.id}
              </h1>
              <span
                className={`text-xs font-medium ${
                  application.isRevoked ? 'text-rose-600' : derivedAppStatus.color
                }`}
                title={`Application Status: ${derivedAppStatus.label}`}
              >
                {application.isRevoked ? 'Revoked' : derivedAppStatus.label}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1 truncate">
              {application.loan.loanProduct} · Origin {application.loan.branchName} ({application.loan.branchCode})
            </p>
          </div>
        </div>

        {/* Calm Header Actions */}
        {!readOnly && (
        <div className="flex items-center gap-2 shrink-0 pl-9 lg:pl-0">
          {(isAdmin || isBankUser) && canCreateRequest && onEditApplication && (
            <button
              type="button"
              id="btn-admin-modify-record"
              onClick={() => onEditApplication(application)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 font-medium text-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title="Modify Valuation Case Record"
            >
              <Pencil className="w-3.5 h-3.5 text-slate-400" />
              <span>Modify</span>
            </button>
          )}

          {linkedFiApplication && onOpenLinkedFiCase && (
            <button
              type="button"
              id="btn-open-linked-fi-case"
              onClick={() => onOpenLinkedFiCase(linkedFiApplication.id)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 font-medium text-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title={`Go to FI (${getFiStageMeta(deriveFiApplicationStage(linkedFiApplication)).label})`}
            >
              <span>Go to FI</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-slate-400" />
            </button>
          )}

          {!linkedFiApplication && canCreateRequest && onInitiateFiForApp && !application.isRevoked && (
            <button
              type="button"
              id="btn-initiate-fi-for-app"
              onClick={() => onInitiateFiForApp(application)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-medium text-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title="Initiate Field Investigation (FI) using this exact Application ID"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Initiate FI</span>
            </button>
          )}

          {isAdmin && canCreateRequest && onDeleteApplication && (
            <button
              type="button"
              id="btn-admin-delete-record"
              onClick={() => setIsDeleteModalOpen(true)}
              className="inline-flex items-center justify-center p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer shrink-0"
              title="Delete Record"
              aria-label="Delete Record"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
        )}
      </div>

      {/* 2. FLAT BORROWER & LOAN SUMMARY STRIP */}
      <div className="bg-white rounded-xl border border-slate-200/80 px-5 py-3.5">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-y-3 gap-x-5 items-start">
          <div className="col-span-2 sm:col-span-1 lg:col-span-2 min-w-0">
            <div className="text-xs text-slate-500">Borrower</div>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-sm font-semibold text-slate-900 truncate">{application.customer.name}</span>
              {application.customer.pan && (
                <span className="font-mono text-[11px] text-slate-400 shrink-0">
                  {application.customer.pan}
                </span>
              )}
            </div>
            <div className="text-xs text-slate-500 flex items-center gap-2 mt-0.5 truncate">
              <span className="font-mono tabular-nums">{application.customer.mobile}</span>
              {application.customer.email && (
                <span className="truncate text-slate-400">· {application.customer.email}</span>
              )}
            </div>
          </div>

          <div className="lg:border-l lg:border-slate-100 lg:pl-5">
            <div className="text-xs text-slate-500">Sanctioned Loan</div>
            <div className="text-sm font-semibold text-slate-900 font-mono tabular-nums mt-0.5">
              {formatCurrency(application.loan.sanctionedAmount || application.loan.requestedAmount)}
            </div>
          </div>

          <div className="lg:border-l lg:border-slate-100 lg:pl-5">
            <div className="text-xs text-slate-500">Loan A/c No</div>
            <div className="text-sm font-medium text-slate-800 font-mono tabular-nums mt-0.5">
              {application.loan.loanAccountNumber || application.loan.loanApplicationNo || 'LAN-9021'}
            </div>
          </div>

          <div className="lg:border-l lg:border-slate-100 lg:pl-5 min-w-0">
            <div className="text-xs text-slate-500">Servicing Branch</div>
            <div
              className="text-sm font-medium text-slate-800 truncate mt-0.5"
              title={`${activeBranchName} (${activeBranchCode})`}
            >
              {activeBranchName}
            </div>
            {activeCollateralIsCrossBranch && (
              <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                Cross-branch · {activeBranchCode}
              </div>
            )}
          </div>

          <div className="lg:border-l lg:border-slate-100 lg:pl-5 min-w-0">
            <div className="text-xs text-slate-500">Location</div>
            <div
              className="text-sm font-medium text-slate-800 truncate mt-0.5"
              title={activeCollateral.propertyAddress || application.customer.address || activeCollateral.city}
            >
              {activeCollateral.city || '—'}
              {activeCollateral.pinCode ? ` · ${activeCollateral.pinCode}` : ''}
            </div>
          </div>
        </div>
      </div>

      {/* 3. UNIFIED COLLATERAL & REQUESTS WORKSPACE */}
      <div className="bg-white rounded-xl border border-slate-200/80">
        {/* Minimal Collateral Switcher & Consolidated Actions Bar */}
        <div className="px-5 py-3 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0 flex-wrap">
            <span className="text-xs font-medium text-slate-500 shrink-0">
              Collaterals ({collateralsList.length})
            </span>

            <div className="inline-flex items-center gap-1 p-1 bg-slate-100/80 rounded-lg flex-wrap">
              {collateralsList.map((col, idx) => {
                const isSelected = safeCollateralIndex === idx;
                const isColCancelled = col.isCancelled || col.status === 'CANCELLED';
                const isColWaivedOff = Boolean(col.isWaivedOff || col.status === 'WAIVED_OFF');
                const colValStatus = deriveCollateralValuationStatus(col, isReportAccepted);
                const shortStatus = isColCancelled
                  ? 'Cancelled'
                  : isColWaivedOff
                  ? 'Waived Off'
                  : colValStatus.label;

                return (
                  <button
                    key={col.collateralId || idx}
                    type="button"
                    id={`btn-select-collateral-${col.collateralId || idx}`}
                    onClick={() => {
                      setSelectedCollateralIndex(idx);
                      setIsCollateralActionsOpen(false);
                      setIsInlineAssignOpen(false);
                      setInlineVendorId('');
                      setInlineAssignError(null);
                    }}
                    className={`px-2.5 py-1 rounded-md text-xs cursor-pointer transition-all inline-flex items-center gap-1.5 whitespace-nowrap ${
                      isSelected
                        ? 'bg-white text-slate-900 font-semibold shadow-2xs ring-1 ring-slate-200/80'
                        : 'text-slate-600 hover:text-slate-900 font-medium'
                    }`}
                    title={`${col.propertyType} · ${col.city || 'City'} · Service: ${col.serviceBranchCode || application.serviceBranchCode || originBranchCode}`}
                  >
                    <span className={`font-mono ${isColCancelled ? 'line-through text-rose-600' : ''}`}>
                      {col.collateralNumber || col.collateralId || `Property #${idx + 1}`}
                    </span>
                    <span
                      className={`text-[11px] font-normal ${
                        isColCancelled
                          ? 'text-rose-600'
                          : isColWaivedOff
                          ? 'text-slate-400'
                          : isSelected
                          ? 'text-slate-500'
                          : 'text-slate-400'
                      }`}
                    >
                      {shortStatus}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Clean Actions Menu + Single Primary CTA */}
          {!readOnly && (
          <div className="flex items-center gap-2 shrink-0">
            {(isBankUser || canCreateRequest) && (
              <div className="relative">
                <button
                  type="button"
                  id="btn-collateral-actions-menu"
                  onClick={() => setIsCollateralActionsOpen((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>Actions</span>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                </button>

                {isCollateralActionsOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-30"
                      onClick={() => setIsCollateralActionsOpen(false)}
                    />
                    <div className="absolute right-0 mt-1.5 z-40 w-60 bg-white rounded-xl shadow-lg border border-slate-200 py-1.5 text-xs">
                      <div className="px-3 py-1 text-[11px] text-slate-400 font-medium border-b border-slate-100 mb-1 truncate">
                        {activeCollateral.collateralNumber || activeCollateral.collateralId}
                      </div>

                      {/* Collateral-Wise Service Branch Reallocation */}
                      {isBankUser && canCreateRequest && (() => {
                        const isReallocDisabled =
                          activeCollateralHasAssignedVendors ||
                          !isServiceBranchActionAllowed ||
                          isCurrentCollateralCancelled ||
                          isCurrentCollateralWaivedOff;
                        return (
                          <button
                            type="button"
                            id="btn-route-service-branch"
                            disabled={isReallocDisabled}
                            onClick={() => {
                              if (isReallocDisabled) return;
                              setIsCollateralActionsOpen(false);
                              setIsAssignServiceBranchModalOpen(true);
                            }}
                            className={`w-full px-3 py-2 text-left flex items-center justify-between gap-2 transition-colors ${
                              isReallocDisabled
                                ? 'text-slate-400 cursor-not-allowed'
                                : 'text-slate-700 hover:bg-slate-50 cursor-pointer'
                            }`}
                            title={
                              isCurrentCollateralWaivedOff
                                ? 'Frozen: Collateral has been Waived Off'
                                : isCurrentCollateralCancelled
                                ? 'Frozen: Collateral security is cancelled'
                                : !isServiceBranchActionAllowed
                                ? `Frozen: Restricted to Servicing Branch (${activeBranchCode}) for this collateral`
                                : activeCollateralHasAssignedVendors
                                ? 'Service branch locked for this collateral once an agency is assigned'
                                : `Reallocate servicing branch for ${activeCollateral.collateralNumber || activeCollateral.collateralId}`
                            }
                          >
                            <span className="inline-flex items-center gap-2">
                              {isReallocDisabled ? (
                                <Lock className="w-3.5 h-3.5 text-slate-300" />
                              ) : (
                                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                              )}
                              <span>
                                {activeCollateralIsCrossBranch
                                  ? `Service Branch (${activeBranchCode})`
                                  : 'Reallocate Service Branch'}
                              </span>
                            </span>
                          </button>
                        );
                      })()}

                      {/* Collateral-Level Waive Off (Enabled only when no agency assigned or all assigned agencies cancelled) */}
                      {isBankUser && (canCreateRequest || canExceptionWorkspace) && !isCurrentCollateralCancelled && !isCurrentCollateralWaivedOff && (() => {
                        const isWaiveOffDisabled =
                          activeCollateralHasAssignedVendors ||
                          !isServiceBranchActionAllowed ||
                          isReportAccepted ||
                          activeCollateralValuationStatus.status === 'VALUATION_ACCEPTED';
                        return (
                          <button
                            type="button"
                            id={`btn-waive-off-collateral-${activeCollateral.collateralId}`}
                            disabled={isWaiveOffDisabled}
                            onClick={() => {
                              if (isWaiveOffDisabled) return;
                              setIsCollateralActionsOpen(false);
                              setCollateralToWaiveOff(collateralsList[safeCollateralIndex]);
                              setIsWaiveOffCollateralModalOpen(true);
                            }}
                            className={`w-full px-3 py-2 text-left flex items-center justify-between gap-2 transition-colors ${
                              isWaiveOffDisabled
                                ? 'text-slate-400 cursor-not-allowed'
                                : 'text-slate-700 hover:bg-slate-50 cursor-pointer'
                            }`}
                            title={
                              !isServiceBranchActionAllowed
                                ? `Frozen: Restricted to Servicing Branch (${activeBranchCode})`
                                : activeCollateralHasAssignedVendors
                                ? 'Waive Off disabled: Only enabled when no agency is assigned or all assigned agencies are cancelled'
                                : isReportAccepted || activeCollateralValuationStatus.status === 'VALUATION_ACCEPTED'
                                ? 'Frozen: Valuation already accepted for this collateral'
                                : `Waive off valuation for ${activeCollateral.collateralNumber || activeCollateral.collateralId}`
                            }
                          >
                            <span className="inline-flex items-center gap-2">
                              {isWaiveOffDisabled ? (
                                <Lock className="w-3.5 h-3.5 text-slate-300" />
                              ) : (
                                <PauseCircle className="w-3.5 h-3.5 text-slate-400" />
                              )}
                              <span>Waive Off Valuation</span>
                            </span>
                          </button>
                        );
                      })()}

                      {/* Modify Collateral */}
                      {canCreateRequest && (onEditCollateral || onEditApplication) && (
                        <button
                          type="button"
                          id={`btn-modify-collateral-${activeCollateral.collateralId}`}
                          disabled={isCurrentCollateralWaivedOff}
                          onClick={() => {
                            if (isCurrentCollateralWaivedOff) return;
                            setIsCollateralActionsOpen(false);
                            if (onEditCollateral) {
                              onEditCollateral(application, safeCollateralIndex);
                            } else if (onEditApplication) {
                              onEditApplication(application, 'collateral', safeCollateralIndex);
                            }
                          }}
                          className={`w-full px-3 py-2 text-left flex items-center gap-2 transition-colors ${
                            isCurrentCollateralWaivedOff
                              ? 'text-slate-400 cursor-not-allowed'
                              : 'text-slate-700 hover:bg-slate-50 cursor-pointer'
                          }`}
                          title={
                            isCurrentCollateralWaivedOff
                              ? 'Frozen: Collateral has been Waived Off'
                              : 'Modify property particulars, specifications, and address for this collateral'
                          }
                        >
                          {isCurrentCollateralWaivedOff ? (
                            <Lock className="w-3.5 h-3.5 text-slate-300" />
                          ) : (
                            <Pencil className="w-3.5 h-3.5 text-slate-400" />
                          )}
                          <span>Modify Collateral</span>
                        </button>
                      )}

                      {collateralsList.some((c) => c.isCancelled || c.status === 'CANCELLED') && (
                        <button
                          type="button"
                          id="btn-view-cancelled-audit-trail"
                          onClick={() => {
                            setIsCollateralActionsOpen(false);
                            setUnifiedTableFilter('CANCELLED');
                            setActiveTab('agency');
                          }}
                          className="w-full px-3 py-2 text-left flex items-center gap-2 text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                        >
                          <History className="w-3.5 h-3.5 text-slate-400" />
                          <span>Cancelled History</span>
                        </button>
                      )}

                      {isBankUser && canCreateRequest && (
                        <div className="my-1 border-t border-slate-100 pt-1">
                          {isCurrentCollateralCancelled ? (
                            <button
                              type="button"
                              id={`btn-reactivate-collateral-${activeCollateral.collateralId}`}
                              onClick={() => {
                                setIsCollateralActionsOpen(false);
                                if (onReactivateCollateral) {
                                  onReactivateCollateral(application.id, activeCollateral.collateralId);
                                }
                              }}
                              className="w-full px-3 py-2 text-left flex items-center gap-2 text-emerald-700 hover:bg-emerald-50 transition-colors cursor-pointer font-medium"
                            >
                              <RotateCcw className="w-3.5 h-3.5 text-emerald-600" />
                              <span>Reactivate Security</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              id={`btn-cancel-collateral-${activeCollateral.collateralId}`}
                              disabled={isCurrentCollateralWaivedOff || !isServiceBranchActionAllowed}
                              onClick={() => {
                                if (isCurrentCollateralWaivedOff || !isServiceBranchActionAllowed) return;
                                setIsCollateralActionsOpen(false);
                                setCollateralToCancel(collateralsList[safeCollateralIndex]);
                                setIsCancelCollateralModalOpen(true);
                              }}
                              className={`w-full px-3 py-2 text-left flex items-center gap-2 transition-colors ${
                                isCurrentCollateralWaivedOff || !isServiceBranchActionAllowed
                                  ? 'text-slate-400 cursor-not-allowed'
                                  : 'text-rose-600 hover:bg-rose-50 cursor-pointer'
                              }`}
                              title={
                                isCurrentCollateralWaivedOff
                                  ? 'Frozen: Collateral is Waived Off'
                                  : !isServiceBranchActionAllowed
                                  ? `Frozen: Restricted to Servicing Branch (${activeBranchCode})`
                                  : 'De-register this collateral security'
                              }
                            >
                              {isCurrentCollateralWaivedOff || !isServiceBranchActionAllowed ? (
                                <Lock className="w-3.5 h-3.5 text-slate-300" />
                              ) : (
                                <Ban className="w-3.5 h-3.5 text-rose-500" />
                              )}
                              <span>De-register Security</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            )}

            {canCreateRequest && onAddAnotherCollateral && (
              <button
                type="button"
                id="btn-tab-add-another-collateral"
                onClick={() => onAddAnotherCollateral(application)}
                className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium rounded-lg inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                title="Register another collateral security property for this valuation case"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Register Collateral</span>
              </button>
            )}
          </div>
          )}
        </div>

        {/* Clean Minimal Navigation Tabs */}
        <div className="flex items-center border-b border-slate-200/80 px-5 bg-white overflow-x-auto gap-6">
          {[
            { id: 'collateral', label: 'Collateral Details', count: null },
            { id: 'agency', label: 'Valuation Requests', count: allUnifiedRows.length },
            { id: 'documents', label: 'Documents', count: selectedCollateralDocs.length },
            {
              id: 'version_history',
              label: 'Version History',
              count: appReportVersions.length || application.cycleNumber || 1,
            },
          ].map((t) => {
            const isSelected =
              activeTab === t.id ||
              (t.id === 'agency' &&
                (activeTab === 'vendor' ||
                  activeTab === 'subsequent_initiation' ||
                  activeTab === 'previous_initiations'));
            return (
              <button
                key={t.id}
                type="button"
                id={`tab-btn-${t.id}`}
                onClick={() => setActiveTab(t.id as any)}
                className={`py-3 text-xs border-b-2 whitespace-nowrap transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                  isSelected
                    ? 'border-blue-600 text-slate-900 font-semibold'
                    : 'border-transparent text-slate-500 hover:text-slate-800 font-medium'
                }`}
              >
                <span>{t.label}</span>
                {t.count !== null && (
                  <span
                    className={`font-mono tabular-nums text-[11px] ${
                      isSelected ? 'text-blue-600' : 'text-slate-400'
                    }`}
                  >
                    {t.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Tab 1: Minimal Collateral Details */}
        {activeTab === 'collateral' && (
          <div>
            {/* Subtle Inline Cancelled Notice */}
            {isCurrentCollateralCancelled && (
              <div className="px-5 py-2.5 bg-rose-50/70 border-b border-rose-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-rose-900">
                <div className="flex items-center gap-2 min-w-0">
                  <Ban className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                  <span className="font-medium text-rose-950 shrink-0">Security cancelled</span>
                  <span className="text-rose-300">·</span>
                  <span className="text-rose-800 truncate">
                    {activeCollateral.cancellationReason || 'Administrative cancellation'}
                    {activeCollateral.cancelledAt ? ` (${activeCollateral.cancelledAt})` : ''}
                  </span>
                </div>
                {!readOnly && isBankUser && onReactivateCollateral && (
                  <button
                    type="button"
                    onClick={() => onReactivateCollateral(application.id, activeCollateral.collateralId)}
                    className="text-xs font-medium text-emerald-700 hover:text-emerald-800 inline-flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reactivate</span>
                  </button>
                )}
              </div>
            )}

            {/* Subtle Inline Waived Off Notice */}
            {isCurrentCollateralWaivedOff && (
              <div
                className="px-5 py-2.5 bg-slate-50 border-b border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-700"
                title={`Valuation waived off${activeCollateral.waivedOffBy ? ` by ${activeCollateral.waivedOffBy}` : ''}${activeCollateral.waivedOffAt ? ` on ${activeCollateral.waivedOffAt}` : ''}. Agency assignment, Service Branch reallocation, Reopen, Accept, and View Report actions are frozen.`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="font-medium text-slate-900 shrink-0">Valuation waived off</span>
                  <span className="text-slate-300">·</span>
                  <span className="text-slate-600 truncate">
                    {activeCollateral.waiveOffReason || 'Valuation waived off'}
                    {activeCollateral.waiveOffRemarks ? ` — ${activeCollateral.waiveOffRemarks}` : ''}
                  </span>
                </div>
                {activeCollateral.waivedOffAt && (
                  <span className="text-[11px] text-slate-400 font-mono tabular-nums shrink-0">
                    {activeCollateral.waivedOffAt}
                  </span>
                )}
              </div>
            )}

            {/* Flat 3-Column Hairline Grid: Specifications | Location | Service Tier */}
            <div className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-slate-100">
              {/* Col 1: Property Specifications */}
              <div className="p-6 space-y-4">
                <h4 className="text-xs font-semibold text-slate-900">Property Specifications</h4>
                <div className="grid grid-cols-2 gap-x-4 gap-y-4">
                  <div>
                    <div className="text-xs text-slate-500">Type</div>
                    <div className="text-sm font-medium text-slate-900 mt-0.5">{activeCollateral.propertyType}</div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">Usage &amp; Age</div>
                    <div className="text-sm font-medium text-slate-900 mt-0.5">
                      {activeCollateral.propertyUsage || 'Self-Occupied'} · {activeCollateral.ageOfBuildingYears || 0} yrs
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">Built-Up Area</div>
                    <div className="text-sm font-medium text-slate-900 font-mono tabular-nums mt-0.5">
                      {(activeCollateral.builtUpAreaSqFt || 0).toLocaleString()} sq.ft
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">Carpet Area</div>
                    <div className="text-sm font-medium text-slate-900 font-mono tabular-nums mt-0.5">
                      {(activeCollateral.carpetAreaSqFt || 0).toLocaleString()} sq.ft
                    </div>
                  </div>
                </div>
              </div>

              {/* Col 2: Property Location */}
              <div className="p-6 space-y-4">
                <h4 className="text-xs font-semibold text-slate-900">Property Location</h4>
                <p className="text-sm text-slate-800 leading-relaxed">
                  {activeCollateral.propertyAddress || 'Address on record'}
                </p>
                <div className="grid grid-cols-2 gap-x-4 gap-y-3 pt-1">
                  <div>
                    <div className="text-xs text-slate-500">City &amp; PIN</div>
                    <div className="text-sm font-medium text-slate-900 mt-0.5 tabular-nums">
                      {activeCollateral.city || '—'} {activeCollateral.pinCode ? `· ${activeCollateral.pinCode}` : ''}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">Landmark</div>
                    <div className="text-sm text-slate-700 truncate mt-0.5" title={activeCollateral.landmark}>
                      {activeCollateral.landmark || '—'}
                    </div>
                  </div>
                </div>
              </div>

              {/* Col 3: Service Tier */}
              <div className="p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-xs font-semibold text-slate-900">
                    Service Tier{!isCurrentCollateralWaivedOff && !isCurrentCollateralCancelled && <span className="text-rose-500 ml-0.5">*</span>}
                  </h4>
                  {ongoingCollateralRequests.length > 0 && (
                    <span className="text-[11px] font-medium text-amber-700">
                      Locked · Request ongoing
                    </span>
                  )}
                </div>

                <div>
                  <label className="text-xs text-slate-500 block mb-1.5">
                    Assigned Master Tier (Valuer)
                  </label>
                  {readOnly ? (
                    <div className="text-sm font-medium text-slate-900">
                      {activeCollateral.serviceTierName ||
                        linkedServiceTier?.tierName ||
                        activeCollateral.serviceTierCode ||
                        'Not Assigned'}
                    </div>
                  ) : (
                    <select
                      value={activeCollateral.serviceTierCode || ''}
                      disabled={!canCreateRequest || isCurrentCollateralWaivedOff || isCurrentCollateralCancelled}
                      onChange={(e) => {
                        if (!canCreateRequest || isCurrentCollateralWaivedOff || isCurrentCollateralCancelled) return;
                        handleDirectServiceTierChange(e.target.value);
                      }}
                      className={`w-full text-xs font-medium px-3 py-2 rounded-lg border focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors ${
                        !canCreateRequest || isCurrentCollateralWaivedOff || isCurrentCollateralCancelled
                          ? 'border-slate-200 bg-slate-50 text-slate-400 cursor-not-allowed'
                          : !activeCollateral.serviceTierCode
                          ? 'border-amber-300 bg-white text-slate-800 cursor-pointer'
                          : 'border-slate-200 bg-white text-slate-900 cursor-pointer'
                      }`}
                      title={
                        isCurrentCollateralWaivedOff
                          ? 'Frozen: Collateral valuation is Waived Off'
                          : isCurrentCollateralCancelled
                          ? 'Frozen: Collateral security is cancelled'
                          : !canCreateRequest
                          ? 'Service Tier modification requires Create Valuation Request authorization'
                          : 'Select Valuer Service Tier linked to this collateral'
                      }
                    >
                      <option value="">Select service tier...</option>
                      {valuerServiceTiers.map((t) => (
                        <option key={t.id || t.tierCode} value={t.tierCode}>
                          {t.tierName}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <div className="text-xs text-slate-500 leading-relaxed">
                  {activeCollateral.serviceTierCode ? (
                    <>
                      <div className="font-medium text-slate-800">
                        {activeCollateral.serviceTierName || linkedServiceTier?.tierName}
                      </div>
                      {linkedServiceTier?.description && (
                        <p className="mt-1 text-slate-500">{linkedServiceTier.description}</p>
                      )}
                    </>
                  ) : isCurrentCollateralWaivedOff ? (
                    <p className="text-slate-400">
                      Not required while valuation is waived off.
                    </p>
                  ) : isCurrentCollateralCancelled ? (
                    <p className="text-slate-400">
                      Not applicable for cancelled security.
                    </p>
                  ) : (
                    <p className="text-amber-700">
                      Required before assigning a valuation request to an agency.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Consolidated Agency Assignment & Valuation Trail Hub */}
        {(activeTab === 'agency' ||
          activeTab === 'vendor' ||
          activeTab === 'subsequent_initiation' ||
          activeTab === 'previous_initiations') && (
          <div className="p-4 space-y-3">
            {(() => {
              const collateralValuers = deduplicateVendorAssignments(activeCollateral.assignedVendors || []);
              const submittedValuers = collateralValuers.filter(
                (v) =>
                  v.vendorStatus === 'Report Submitted' ||
                  Boolean(v.reportSubmittedDate) ||
                  Boolean(v.valuationAssessment?.fairMarketValue)
              );
              const hasSubmittedReport = submittedValuers.length > 0;

              // Requirement 2: Open requests pending with Agency or Bank user (strictly for this collateral)
              const openQueriesList = selectedCollateralQueries.filter(
                (q) => q.status === 'Open' || q.status === 'Query Raised' || q.status === 'Query Reverted'
              );

              // Valuer requests still pending with Agency (not submitted, not cancelled)
              const pendingAgencyRequests = collateralValuers.filter(
                (v) =>
                  v.vendorStatus !== 'Report Submitted' &&
                  v.vendorStatus !== 'Cancelled' &&
                  !v.reportSubmittedDate &&
                  !v.valuationAssessment?.fairMarketValue
              );

              // Any revision requested to agency that is not yet resubmitted
              const pendingRevisionRequests = collateralValuers.filter(
                (v) => v.vendorStatus === 'Revision Requested' || (v as any).revisionRequested
              );

              const totalOpenRequests =
                openQueriesList.length + pendingAgencyRequests.length + pendingRevisionRequests.length;

              // Requirement 2: Approve Valuation will be enabled once there will be no open request pending with Agency or Bank user
              const isApproveValuationEligible =
                !isCurrentCollateralWaivedOff &&
                hasSubmittedReport &&
                totalOpenRequests === 0 &&
                isServiceBranchActionAllowed &&
                !isReportAccepted;

              let approveDisabledReason = '';
              if (isCurrentCollateralWaivedOff) {
                approveDisabledReason = 'Collateral valuation has been Waived Off. Acceptance is ineligible.';
              } else if (isReportAccepted) {
                approveDisabledReason = 'Valuation Report has already been approved and accepted.';
              } else if (!isServiceBranchActionAllowed) {
                approveDisabledReason =
                  branchActionAuth.reason ||
                  'Valuation approval restricted: Actions are governed strictly by the Service Branch.';
              } else if (!hasSubmittedReport) {
                approveDisabledReason =
                  'Approve Valuation disabled: Awaiting valuation appraisal report submission from empanelled agency.';
              } else if (totalOpenRequests > 0) {
                const parts: string[] = [];
                if (openQueriesList.length > 0) parts.push(`${openQueriesList.length} query pending with Bank/Agency`);
                if (pendingAgencyRequests.length > 0)
                  parts.push(`${pendingAgencyRequests.length} agency mandate(s) in progress/survey`);
                if (pendingRevisionRequests.length > 0)
                  parts.push(`${pendingRevisionRequests.length} report revision(s) in progress`);
                approveDisabledReason = `Approve Valuation disabled: ${totalOpenRequests} open request(s) pending (${parts.join(
                  ', '
                )}). All open requests must be resolved to enable approval.`;
              }

              const handleApproveValuationAction = () => {
                if (!isApproveValuationEligible) return;
                onApproveValuation(application.id, activeCollateral.collateralId);
                setUnifiedTableFilter('TRAIL');
              };

              const handleSubmitInlineAssignment = () => {
                if (isCurrentCollateralWaivedOff) {
                  setValidationAlertPopup({
                    title: 'Collateral Waived Off: Assignment Frozen',
                    message: 'Agency assignment is frozen because valuation for this collateral has been Waived Off.',
                    type: 'warning',
                  });
                  return;
                }
                if (!activeCollateral.serviceTierCode) {
                  setValidationAlertPopup({
                    title: 'Service Tier Selection Mandatory',
                    message: 'Please select a Service Tier under Collateral Details before assigning a valuation request to an agency.',
                    type: 'warning',
                  });
                  return;
                }
                if (!inlineVendorId) {
                  setValidationAlertPopup({
                    title: 'Empanelled Agency Required',
                    message: 'Please select an empanelled agency from the dropdown list before assigning.',
                    type: 'warning',
                  });
                  return;
                }
                const agency = empanelledVendors.find((ev) => ev.parentVendorId === inlineVendorId);
                const targetColId = activeCollateral.collateralId || application.collateralId || 'COL-001';

                // Agreement status gatekeeper check
                if (agency && (agency.agreementStatus === 'EXPIRED' || agency.agreementStatus === 'SUSPENDED')) {
                  setValidationAlertPopup({
                    title: 'Agreement Expired: Assignment Prohibited',
                    message: `Agreement for "${agency.agencyName}" has expired or is suspended. New request assignment is prohibited.`,
                    type: 'error',
                  });
                  return;
                }

                // Tariff Matrix Validation: Restrict assignment if no applicable charge matrix found in vendor agreement
                const selectedInitCode = inlineInitCode || activeInitiationCodes[0]?.code || 'NEW';
                const tariffCheck = checkVendorAgreementTariffEligibility(
                  inlineVendorId,
                  activeCollateral.serviceTierCode,
                  activeCollateral.serviceTierName || linkedServiceTier?.tierName,
                  selectedInitCode,
                  agencyAgreements,
                  serviceTiers,
                  activeInitiationCodes,
                  empanelledVendors
                );

                if (!tariffCheck.isEligible) {
                  setValidationAlertPopup({
                    title: 'Vendor Assignment Restricted: Tariff Matrix Not Found',
                    message:
                      tariffCheck.reason ||
                      `No applicable agreed tariff matrix was found in ${tariffCheck.agencyName}'s agreement for ${tariffCheck.serviceTierName} (${tariffCheck.serviceTierCode}) with initiation code "${selectedInitCode}".`,
                    type: 'error',
                  });
                  return;
                }

                // Requirement: Assignment of same agency should be allowed only after once existing request "Final Acceptance" done.
                // Alert message will show in popup alert if duplicate Agency Assignment tried before "Final Acceptance" of existing Request.
                const existingAgencyRequests = (activeCollateral.assignedVendors || []).filter(
                  (v) => (v.parentVendorId === inlineVendorId || (v as any).vendorId === inlineVendorId)
                );
                const pendingFinalAcceptanceReq = existingAgencyRequests.find(
                  (v) => !isAssignmentCancelled(v) && !isAssignmentFinalAccepted(v)
                );
                if (pendingFinalAcceptanceReq) {
                  const reqId = pendingFinalAcceptanceReq.requestId || pendingFinalAcceptanceReq.assignmentId || 'Active Request';
                  const st = pendingFinalAcceptanceReq.vendorStatus || 'In Progress';
                  setValidationAlertPopup({
                    title: 'Duplicate Agency Assignment Restricted',
                    message: `"${agency?.agencyName || 'This agency'}" has an existing request (${reqId} • ${st}) pending Final Acceptance. Duplicate assignment of the same agency is only permitted after existing request "Final Acceptance" is completed.`,
                    type: 'error',
                  });
                  return;
                }

                // Canonical sequential Valuation Request ID: VAL-{APPKEY}-C{COL}-{SEQ}
                const existingIds = new Set<string>();
                let maxSeq = 0;
                const allScan = [
                  ...(application.assignedVendors || []),
                  ...(activeCollateral.assignedVendors || []),
                ];
                allScan.forEach((asg) => {
                  if (!asg) return;
                  if (asg.requestId) existingIds.add(asg.requestId.trim());
                  const norm = getAssignmentRequestId(asg, application.id, 0, application, activeCollateral);
                  existingIds.add(norm);
                  const m = norm.match(/-(\d{1,3})$/);
                  if (m) {
                    const n = parseInt(m[1], 10);
                    if (!isNaN(n) && n > maxSeq) maxSeq = n;
                  }
                });
                let nextSeq = Math.max(maxSeq, allScan.length);
                let uniqueRequestId = '';
                do {
                  nextSeq++;
                  uniqueRequestId = getAssignmentRequestId(
                    { collateralId: activeCollateral.collateralId },
                    application.id,
                    nextSeq - 1,
                    application,
                    activeCollateral
                  );
                } while (existingIds.has(uniqueRequestId));
                const newAsgId = uniqueRequestId;

                const leadValuer =
                  agency?.contactPerson ||
                  (agency as any)?.primaryContactPerson ||
                  agency?.agencyName ||
                  agency?.name ||
                  'Lead Valuer';
                const valuerPhone = agency?.primaryPhone || (agency as any)?.phone || agency?.primaryEmail || '';
                const valuerMail = agency?.primaryEmail || (agency as any)?.email || '';
                const standardSla = agency?.slaHours || 48;
                const calculatedDeadline = new Date(Date.now() + standardSla * 3600000).toISOString().split('T')[0];

                const newAssignment: VendorAssignment = {
                  assignmentId: newAsgId,
                  requestId: uniqueRequestId,
                  vendorId: inlineVendorId,
                  parentVendorId: inlineVendorId,
                  vendorName: agency?.agencyName || agency?.name || 'Assigned Agency',
                  agencyName: agency?.agencyName || agency?.name || 'Assigned Agency',
                  valuerName: leadValuer,
                  valuerContact: valuerPhone,
                  valuerEmail: valuerMail,
                  assignedDate: new Date().toLocaleString('en-IN', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                    hour12: true,
                  }),
                  slaTargetHours: standardSla,
                  slaDeadline: calculatedDeadline,
                  initiationCode: inlineInitCode || activeInitiationCodes[0]?.code || 'NEW',
                  serviceTierCode: tariffCheck.serviceTierCode || activeCollateral.serviceTierCode,
                  serviceTierName: tariffCheck.serviceTierName || activeCollateral.serviceTierName || linkedServiceTier?.tierName,
                  serviceCategory: linkedServiceTier?.serviceCategory,
                  vendorFee: tariffCheck.tariffAmount,
                  vendorStatus: 'Assigned',
                  isAccepted: false,
                  isCancelled: false,
                  cancellationReason: undefined,
                  cancelledAt: undefined,
                  cancelledBy: undefined,
                  collateralId: targetColId,
                  remarks: inlineRemarks.trim() || undefined,
                  notes: inlineRemarks.trim() || undefined,
                };

                if (onAssignValuers) {
                  onAssignValuers(application.id, [newAssignment], targetColId);
                }

                setIsInlineAssignOpen(false);
                setInlineVendorId('');
                setInlineRemarks('');
                setInlineAssignError(null);
              };

              const activeQueueCount = allUnifiedRows.filter(isPendingRequestCase).length;
              const trailClosedCount = allUnifiedRows.filter((r) => r.isTrailRecord || r.isClosed).length;
              const cancelledCount = allUnifiedRows.filter((r) => r.isCancelled).length;

              return (
                <div className="space-y-4">
                  {/* Minimal Waived Off Collateral Notice */}
                  {isCurrentCollateralWaivedOff && (
                    <div className="bg-slate-50 border border-slate-200/80 rounded-lg px-4 py-2.5 flex items-center justify-between gap-3 text-xs text-slate-700">
                      <div className="flex items-center gap-2 min-w-0">
                        <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="font-medium text-slate-900 shrink-0">Valuation waived off</span>
                        <span className="text-slate-300">·</span>
                        <span className="text-slate-600 truncate">
                          {activeCollateral.waiveOffReason || 'Valuation waived off'}
                          {activeCollateral.waiveOffRemarks ? ` — ${activeCollateral.waiveOffRemarks}` : ''}
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-400 shrink-0">Actions frozen</span>
                    </div>
                  )}

                  {/* Minimal Valuation Approved Notice */}
                  {isReportAccepted && (
                    <div className="bg-emerald-50/60 border border-emerald-200/80 rounded-lg px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-emerald-900">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span className="font-medium text-emerald-950">Valuation accepted &amp; closed</span>
                        <span className="text-emerald-300">·</span>
                        <span className="text-emerald-800">Appraisal records preserved in trail below.</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setUnifiedTableFilter('TRAIL')}
                        className="text-xs font-medium text-emerald-700 hover:text-emerald-900 cursor-pointer shrink-0"
                      >
                        View trail →
                      </button>
                    </div>
                  )}

                  {/* INLINE ASSIGN AGENCY ROW FORM (Directly on Same Screen - No Modal) */}
                  {isInlineAssignOpen && (
                    <div className="border-2 border-purple-200 bg-purple-50/40 rounded-xl p-4 shadow-sm animate-in fade-in space-y-3">
                      <div className="flex items-center justify-between pb-2 border-b border-purple-100 flex-wrap gap-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <UserPlus className="w-4 h-4 text-purple-700" />
                          <h5 className="font-bold text-slate-900 text-sm">
                            Assign Agency Mandate
                          </h5>
                          <span className="text-[11px] font-mono text-purple-800 bg-purple-100 px-2 py-0.5 rounded">
                            {activeCollateral.collateralNumber || activeCollateral.collateralId}
                          </span>
                          <span className="text-[11px] font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full flex items-center gap-1">
                            <Building2 className="w-3 h-3 text-emerald-600" />
                            Branch: {activeBranchName} ({activeBranchCode})
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setIsInlineAssignOpen(false);
                            setInlineAssignError(null);
                          }}
                          className="text-slate-400 hover:text-slate-700 p-1 rounded-md cursor-pointer"
                          title="Close form"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 text-xs">
                        {/* Initiation Code - Linked with Initiation Code Master (Show Initiation Name only) */}
                        <div className="space-y-1 md:col-span-3">
                          <label className="font-bold text-slate-700 block flex items-center justify-between">
                            <span>Initiation Code</span>
                            <span className="text-[10px] text-purple-700 font-semibold">Master Linked</span>
                          </label>
                          <select
                            value={inlineInitCode}
                            onChange={(e) => {
                              const newInit = e.target.value;
                              setInlineInitCode(newInit);
                              if (inlineVendorId) {
                                const tariffCheck = checkVendorAgreementTariffEligibility(
                                  inlineVendorId,
                                  activeCollateral.serviceTierCode,
                                  activeCollateral.serviceTierName || linkedServiceTier?.tierName,
                                  newInit,
                                  agencyAgreements,
                                  serviceTiers,
                                  activeInitiationCodes,
                                  empanelledVendors
                                );
                                if (!tariffCheck.isEligible) {
                                  const selAgency = branchMappedAgencies.find((a) => a.parentVendorId === inlineVendorId);
                                  setValidationAlertPopup({
                                    title: 'Vendor Assignment Restricted: Tariff Matrix Not Found',
                                    message:
                                      tariffCheck.reason ||
                                      `No applicable agreed tariff matrix was found in "${selAgency?.agencyName || 'Agency'}" agreement for Service Tier "${tariffCheck.serviceTierName}" (${tariffCheck.serviceTierCode}) with initiation code "${newInit}".`,
                                    type: 'error',
                                  });
                                  setInlineVendorId('');
                                }
                              }
                            }}
                            className="w-full p-2 border border-slate-300 rounded-lg bg-white font-medium focus:ring-2 focus:ring-purple-400 focus:outline-hidden cursor-pointer"
                          >
                            {activeInitiationCodes.map((c) => (
                              <option key={c.id || c.code} value={c.code}>
                                {c.name || c.codeName || c.serviceType || c.code}
                              </option>
                            ))}
                            {inlineInitCode && !activeInitiationCodes.some((c) => c.code === inlineInitCode) && (
                              <option value={inlineInitCode}>
                                {activeInitiationCodes.find((x) => x.code === inlineInitCode)?.name || inlineInitCode}
                              </option>
                            )}
                          </select>
                        </div>

                        {/* Agency (List of agencies mapped to branch - Show Agency name and city only) */}
                        <div className="space-y-1 md:col-span-4">
                          <div className="flex items-center justify-between">
                            <label className="font-bold text-slate-700 block">Empanelled Agency</label>
                            <span className="text-[10px] text-purple-700 font-semibold">
                              Mapped to {activeBranchCode}
                            </span>
                          </div>
                          <select
                            value={inlineVendorId}
                            onChange={(e) => {
                              const selId = e.target.value;
                              if (!selId) {
                                setInlineVendorId('');
                                return;
                              }

                              const selAgency = branchMappedAgencies.find((a) => a.parentVendorId === selId);

                              // 1. Agreement expired / suspended check
                              if (selAgency && (selAgency.agreementStatus === 'EXPIRED' || selAgency.agreementStatus === 'SUSPENDED')) {
                                setValidationAlertPopup({
                                  title: 'Agreement Expired: Assignment Prohibited',
                                  message: `Agreement for "${selAgency?.agencyName || 'This agency'}" has expired or is suspended. New request assignment is prohibited.`,
                                  type: 'error',
                                });
                                setInlineVendorId('');
                                return;
                              }

                              // 2. Duplicate Agency Assignment check: Assignment of same agency allowed only after existing request "Final Acceptance" done
                              const agencyReqs = (activeCollateral.assignedVendors || []).filter(
                                (v) => (v.parentVendorId === selId || (v as any).vendorId === selId)
                              );
                              const pendingReq = agencyReqs.find((v) => !isAssignmentCancelled(v) && !isAssignmentFinalAccepted(v));
                              if (pendingReq) {
                                const reqId = pendingReq.requestId || pendingReq.assignmentId || 'Active Request';
                                const st = pendingReq.vendorStatus || 'In Progress';
                                setValidationAlertPopup({
                                  title: 'Duplicate Agency Assignment Restricted',
                                  message: `"${selAgency?.agencyName || 'This agency'}" has an existing request (${reqId} • ${st}) pending Final Acceptance. Duplicate assignment of the same agency is only permitted after existing request "Final Acceptance" is completed.`,
                                  type: 'error',
                                });
                                setInlineVendorId('');
                                return;
                              }

                              // 3. Tariff Matrix Eligibility check
                              const currentSelectedInit = inlineInitCode || activeInitiationCodes[0]?.code || 'NEW';
                              const check = checkVendorAgreementTariffEligibility(
                                selId,
                                activeCollateral.serviceTierCode,
                                activeCollateral.serviceTierName || linkedServiceTier?.tierName,
                                currentSelectedInit,
                                agencyAgreements,
                                serviceTiers,
                                activeInitiationCodes,
                                empanelledVendors
                              );

                              if (!check.isEligible) {
                                setValidationAlertPopup({
                                  title: 'Vendor Assignment Restricted: Tariff Matrix Not Found',
                                  message:
                                    check.reason ||
                                    `No applicable agreed tariff matrix was found in "${check.agencyName}" agreement for Service Tier "${check.serviceTierName}" (${check.serviceTierCode}) with initiation code "${currentSelectedInit}".`,
                                  type: 'error',
                                });
                                setInlineVendorId('');
                                return;
                              }

                              setInlineVendorId(selId);
                            }}
                            className="w-full p-2 border border-slate-300 rounded-lg bg-white font-medium focus:ring-2 focus:ring-purple-400 focus:outline-hidden"
                          >
                            <option value="">
                              {branchMappedAgencies.length === 0
                                ? `-- No Valuer Agency Mapped to Service Branch ${activeBranchCode} --`
                                : `-- Select Valuer Agency Mapped to ${activeBranchCode} --`}
                            </option>
                            {branchMappedAgencies.map((ev, evIdx) => {
                              const agencyBranchCodes = getAgencyServiceBranchCodes(ev, agencyAgreements);
                              const agencyCity =
                                ev.city ||
                                branches?.find((b) => agencyBranchCodes.includes(b.branchCode))?.city ||
                                (activeBranchName ? activeBranchName.split('-')[0].trim() : 'Bengaluru');
                              const displayName = `${ev.agencyName || (ev as any).name} — ${agencyCity}`;

                              return (
                                <option
                                  key={`${ev.parentVendorId}-${evIdx}`}
                                  value={ev.parentVendorId}
                                >
                                  {displayName}
                                </option>
                              );
                            })}
                          </select>
                        </div>

                        {/* Remarks / Instructions */}
                        <div className="space-y-1 md:col-span-5">
                          <label className="font-bold text-slate-700 block">Remarks / Instructions</label>
                          <input
                            type="text"
                            placeholder="Enter instructions or remarks for this valuation assignment..."
                            value={inlineRemarks}
                            onChange={(e) => setInlineRemarks(e.target.value)}
                            className="w-full p-2 border border-slate-300 rounded-lg bg-white font-medium focus:ring-2 focus:ring-purple-400 focus:outline-hidden"
                          />
                        </div>
                      </div>

                      {/* Real-time Verified Tariff Matrix Callout for Selected Agency */}
                      {(() => {
                        if (!inlineVendorId) return null;
                        const currentSelectedInit = inlineInitCode || activeInitiationCodes[0]?.code || 'NEW';
                        const tariffCheck = checkVendorAgreementTariffEligibility(
                          inlineVendorId,
                          activeCollateral.serviceTierCode,
                          activeCollateral.serviceTierName || linkedServiceTier?.tierName,
                          currentSelectedInit,
                          agencyAgreements,
                          serviceTiers,
                          activeInitiationCodes,
                          empanelledVendors
                        );

                        if (!tariffCheck.isEligible) {
                          return (
                            <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-950 flex items-center justify-between gap-3 shadow-2xs">
                              <div className="flex items-center gap-2">
                                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                                <span className="text-[11px]">
                                  <strong className="font-bold text-rose-900">Tariff Rate Card Missing:</strong>{' '}
                                  <span className="text-rose-800 font-medium">
                                    {tariffCheck.reason || 'No agreed charge matrix configured in Agency Master Agreement for this Initiation Code and Service Tier.'}
                                  </span>
                                </span>
                              </div>
                              <span className="text-[10px] font-bold text-rose-800 bg-rose-100 px-2 py-0.5 rounded-full shrink-0">
                                Assignment Restricted
                              </span>
                            </div>
                          );
                        }

                        return (
                          <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-950 flex items-center justify-between gap-3 shadow-2xs">
                            <div className="flex items-center gap-2">
                              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                              <span className="text-[11px]">
                                <strong className="font-bold text-emerald-900">Agreed Tariff Verified:</strong>{' '}
                                <span className="text-emerald-800 font-medium">
                                  ₹{tariffCheck.tariffAmount?.toLocaleString('en-IN')} for {tariffCheck.serviceTierName} • {tariffCheck.serviceType} as per Agency Master Agreement{tariffCheck.agreement?.agreementId ? ` (${tariffCheck.agreement.agreementId})` : ''}.
                                </span>
                              </span>
                            </div>
                            <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full shrink-0">
                              Rate Card Active
                            </span>
                          </div>
                        );
                      })()}

                      {(() => {
                        const currentSelectedInit = inlineInitCode || activeInitiationCodes[0]?.code || 'NEW';
                        const isTariffReady =
                          Boolean(inlineVendorId) &&
                          checkVendorAgreementTariffEligibility(
                            inlineVendorId,
                            activeCollateral.serviceTierCode,
                            activeCollateral.serviceTierName || linkedServiceTier?.tierName,
                            currentSelectedInit,
                            agencyAgreements,
                            serviceTiers,
                            activeInitiationCodes,
                            empanelledVendors
                          ).isEligible;

                        return (
                          <div className="flex items-center justify-end gap-2 pt-2 border-t border-purple-100">
                            <button
                              type="button"
                              onClick={() => {
                                setIsInlineAssignOpen(false);
                                setInlineAssignError(null);
                              }}
                              className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-800 bg-white border border-slate-200 cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              disabled={!inlineVendorId || !isTariffReady}
                              onClick={handleSubmitInlineAssignment}
                              className={`px-4 py-1.5 rounded-lg text-xs font-bold shadow-xs flex items-center gap-1.5 ${
                                inlineVendorId && isTariffReady
                                  ? 'bg-purple-600 hover:bg-purple-700 text-white cursor-pointer'
                                  : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                              }`}
                              title={
                                !inlineVendorId
                                  ? 'Please select an agency'
                                  : !isTariffReady
                                  ? 'Tariff matrix not configured in master agreement for this Initiation Code and Service Tier'
                                  : 'Assign agency mandate'
                              }
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>Assign & Add Row</span>
                            </button>
                          </div>
                        );
                      })()}
                    </div>
                  )}

                  {/* Minimal Segmented Filter & Quick Search Toolbar */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="inline-flex items-center gap-1 p-1 bg-slate-100/80 rounded-lg flex-wrap">
                      <button
                        type="button"
                        onClick={() => setUnifiedTableFilter('ALL')}
                        className={`px-2.5 py-1 rounded-md text-xs transition-all cursor-pointer whitespace-nowrap ${
                          unifiedTableFilter === 'ALL'
                            ? 'bg-white text-slate-900 font-semibold shadow-2xs ring-1 ring-slate-200/80'
                            : 'text-slate-600 hover:text-slate-900 font-medium'
                        }`}
                      >
                        All <span className="font-mono text-[11px] text-slate-400 ml-0.5">{allUnifiedRows.length}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setUnifiedTableFilter('ACTIVE')}
                        className={`px-2.5 py-1 rounded-md text-xs transition-all cursor-pointer whitespace-nowrap ${
                          unifiedTableFilter === 'ACTIVE'
                            ? 'bg-white text-slate-900 font-semibold shadow-2xs ring-1 ring-slate-200/80'
                            : 'text-slate-600 hover:text-slate-900 font-medium'
                        }`}
                      >
                        Active <span className="font-mono text-[11px] text-slate-400 ml-0.5">{activeQueueCount}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setUnifiedTableFilter('TRAIL')}
                        className={`px-2.5 py-1 rounded-md text-xs transition-all cursor-pointer whitespace-nowrap ${
                          unifiedTableFilter === 'TRAIL'
                            ? 'bg-white text-slate-900 font-semibold shadow-2xs ring-1 ring-slate-200/80'
                            : 'text-slate-600 hover:text-slate-900 font-medium'
                        }`}
                      >
                        Trail &amp; Closed <span className="font-mono text-[11px] text-slate-400 ml-0.5">{trailClosedCount}</span>
                      </button>
                      {cancelledCount > 0 && (
                        <button
                          type="button"
                          onClick={() => setUnifiedTableFilter('CANCELLED')}
                          className={`px-2.5 py-1 rounded-md text-xs transition-all cursor-pointer whitespace-nowrap ${
                            unifiedTableFilter === 'CANCELLED'
                              ? 'bg-white text-rose-700 font-semibold shadow-2xs ring-1 ring-slate-200/80'
                              : 'text-slate-600 hover:text-rose-700 font-medium'
                          }`}
                        >
                          Cancelled <span className="font-mono text-[11px] text-slate-400 ml-0.5">{cancelledCount}</span>
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-2 w-full sm:w-auto">
                      <div className="relative flex-1 sm:w-60">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                        <input
                          type="text"
                          placeholder="Search request, code, agency..."
                          value={unifiedSearchQuery}
                          onChange={(e) => setUnifiedSearchQuery(e.target.value)}
                          className="w-full pl-8 pr-3 py-1.5 border border-slate-200 rounded-lg text-xs bg-white focus:outline-hidden focus:border-blue-500 transition-colors"
                        />
                      </div>

                      {/* Integrated + Assign Agency Button */}
                      {!isReportAccepted && canCreateRequest && (
                        <button
                          type="button"
                          id={`btn-collateral-assign-valuer-${activeCollateral.collateralId}`}
                          disabled={isCurrentCollateralCancelled || isCurrentCollateralWaivedOff || !isServiceBranchActionAllowed}
                          onClick={() => {
                            if (!isCurrentCollateralCancelled && !isCurrentCollateralWaivedOff && isServiceBranchActionAllowed) {
                              if (!activeCollateral.serviceTierCode) {
                                setValidationAlertPopup({
                                  title: 'Service Tier Selection Mandatory',
                                  message: 'Please select a Service Tier under Collateral Details before assigning a valuation request to an agency.',
                                  type: 'warning',
                                });
                                return;
                              }
                              setIsInlineAssignOpen((prev) => !prev);
                            }
                          }}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap ${
                            !isServiceBranchActionAllowed || isCurrentCollateralCancelled || isCurrentCollateralWaivedOff
                              ? 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
                              : isInlineAssignOpen
                              ? 'bg-slate-800 hover:bg-slate-900 text-white cursor-pointer'
                              : 'bg-blue-600 hover:bg-blue-700 text-white cursor-pointer'
                          }`}
                          title={
                            isCurrentCollateralWaivedOff
                              ? 'Frozen: Collateral has been Waived Off'
                              : isCurrentCollateralCancelled
                              ? 'Frozen: Collateral security cancelled'
                              : !isServiceBranchActionAllowed
                              ? `Frozen: Action restricted to Servicing Branch (${activeBranchCode})`
                              : 'Assign Agency Mandate to this security'
                          }
                        >
                          {isCurrentCollateralWaivedOff || isCurrentCollateralCancelled || !isServiceBranchActionAllowed ? (
                            <Lock className="w-3.5 h-3.5 text-slate-400" />
                          ) : isInlineAssignOpen ? (
                            <X className="w-3.5 h-3.5" />
                          ) : (
                            <Plus className="w-3.5 h-3.5" />
                          )}
                          <span>{isInlineAssignOpen ? 'Close' : 'Assign Agency'}</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* UNIFIED CONSOLIDATED DATA TABLE */}
                  {filteredUnifiedRows.length > 0 ? (
                    <div className="overflow-x-auto border border-slate-200/80 rounded-xl bg-white">
                      <table className="w-full text-xs text-left">
                        <thead className="bg-slate-50/70 text-slate-500 font-medium border-b border-slate-200/80">
                          <tr>
                            <th className="px-3.5 py-2.5 whitespace-nowrap">Request ID</th>
                            <th className="px-3.5 py-2.5 whitespace-nowrap">Initiation Code</th>
                            <th className="px-3.5 py-2.5 whitespace-nowrap">Valuation Agency</th>
                            <th className="px-3.5 py-2.5 whitespace-nowrap">Status</th>
                            <th className="px-3.5 py-2.5 whitespace-nowrap">Inspection &amp; SLA</th>
                            <th className="px-3.5 py-2.5 whitespace-nowrap">Assessed Valuation</th>
                            {!readOnly && (
                              <th className="px-3.5 py-2.5 text-right whitespace-nowrap">Actions</th>
                            )}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {filteredUnifiedRows.map((row) => {
                            const isRowCancelled = row.isCancelled;
                            const isReportDone = row.isClosed;
                            const isEligibleForFinalAcceptance =
                              isBankUser &&
                              !row.isAccepted &&
                              !isRowCancelled &&
                              (row.statusLabel === 'Report Submitted' ||
                                (row.fairMarketValue && row.fairMarketValue > 0));

                            return (
                              <tr
                                key={row.rowKey}
                                className={`transition-colors ${
                                  row.isAccepted
                                    ? 'bg-emerald-50/25 hover:bg-emerald-50/50'
                                    : row.isTrailRecord
                                    ? 'bg-slate-50/30 hover:bg-slate-50/70'
                                    : 'hover:bg-slate-50/60'
                                }`}
                              >
                                {/* 1. Request ID */}
                                <td className="px-3.5 py-3 align-middle whitespace-nowrap">
                                  <div className="flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setSelectedDetailRequestId(row.requestId);
                                        setSelectedDetailVendor(row.rawVendor || null);
                                      }}
                                      className="font-mono font-semibold text-blue-700 hover:text-blue-900 hover:underline text-xs inline-flex items-center gap-1 transition-colors cursor-pointer"
                                      title="Click to view details (FMV, Risk of Demolition, Specifications, Photos)"
                                    >
                                      <span>{row.requestId}</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        navigator.clipboard.writeText(row.requestId);
                                        setCopiedRequestId(row.requestId);
                                        setTimeout(() => setCopiedRequestId(null), 2000);
                                      }}
                                      className="text-slate-300 hover:text-slate-600 p-0.5 rounded cursor-pointer transition-colors"
                                      title={copiedRequestId === row.requestId ? 'Copied!' : 'Copy Request ID'}
                                    >
                                      {copiedRequestId === row.requestId ? (
                                        <Check className="w-3 h-3 text-emerald-600" />
                                      ) : (
                                        <Copy className="w-3 h-3" />
                                      )}
                                    </button>
                                  </div>
                                </td>

                                {/* 2. Initiation Code */}
                                <td className="px-3.5 py-3 align-middle">
                                  <div className="space-y-0.5">
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      <span className="font-mono text-[11px] font-semibold text-slate-700">
                                        {row.initiationCode}
                                      </span>
                                      {(() => {
                                        if (row.isCancelled || row.isTrailRecord) return null;
                                        const rCheck = checkVendorAgreementTariffEligibility(
                                          row.parentVendorId,
                                          activeCollateral.serviceTierCode,
                                          activeCollateral.serviceTierName || linkedServiceTier?.tierName,
                                          row.initiationCode,
                                          agencyAgreements,
                                          serviceTiers,
                                          activeInitiationCodes,
                                          empanelledVendors
                                        );
                                        if (!rCheck.isEligible) {
                                          return (
                                            <span
                                              className="text-[9px] font-bold bg-rose-50 text-rose-700 border border-rose-200 px-1.5 py-0.5 rounded inline-flex items-center gap-1"
                                              title={rCheck.reason || 'No agreed charge matrix configured in master agreement for this Initiation Code and Service Tier.'}
                                            >
                                              <AlertCircle className="w-2.5 h-2.5 text-rose-500 shrink-0" />
                                              <span>No Tariff Mapped</span>
                                            </span>
                                          );
                                        }
                                        return null;
                                      })()}
                                    </div>
                                    <div className="text-[11px] font-semibold text-slate-800 line-clamp-1 max-w-[160px]">
                                      {row.serviceTierName}
                                    </div>
                                  </div>
                                </td>

                                {/* 3. Valuation Agency (Agency name only in row) */}
                                <td className="p-3 align-middle whitespace-nowrap">
                                  <div className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                                    <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                    <span>{row.agencyName}</span>
                                  </div>
                                </td>

                                {/* 4. Status - Requirement 8: Vendor queries displayed on respective request ID row only */}
                                <td className="p-3 align-middle whitespace-nowrap">
                                  {(() => {
                                    const matchedRowQuery = (application.queries || []).find(
                                      (q) =>
                                        q.requestId === row.requestId ||
                                        (row.parentVendorId &&
                                          (q.targetVendorId === row.parentVendorId ||
                                            q.raisingVendorId === row.parentVendorId ||
                                            q.vendorId === row.parentVendorId))
                                    );
                                    const hasRowQuery =
                                      row.rawVendor?.vendorStatus === 'Query Raised' ||
                                      matchedRowQuery?.status === 'Query Raised' ||
                                      (matchedRowQuery?.status === 'Open' &&
                                        (matchedRowQuery.raisingVendorId === row.parentVendorId ||
                                          matchedRowQuery.vendorId === row.parentVendorId ||
                                          matchedRowQuery.raisedByRole?.toLowerCase().includes('valuer') ||
                                          matchedRowQuery.raisedByRole?.toLowerCase().includes('agency')));

                                    return (
                                      <div className="space-y-1">
                                        <span
                                          className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-2 py-0.5 rounded-full border ${row.statusBadgeClass}`}
                                        >
                                          <span className={`w-1.5 h-1.5 rounded-full ${row.statusDotColor}`} />
                                          {row.statusLabel}
                                        </span>

                                        {/* Query Raised Indicator */}
                                        {hasRowQuery && (
                                            <div
                                              onClick={() => {
                                                if (!canQueryWorkspace) return;
                                                setSelectedChatRequestId(row.requestId);
                                                setSelectedChatVendor(row.rawVendor || null);
                                              }}
                                              className={`flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-semibold ${
                                                canQueryWorkspace ? 'hover:bg-amber-200 cursor-pointer' : 'opacity-75 cursor-default'
                                              }`}
                                              title={
                                                canQueryWorkspace
                                                  ? 'Query raised by vendor. Click to open query revert chat window.'
                                                  : 'Discrepancy Query Workspace restricted by RBAC'
                                              }
                                            >
                                            <AlertCircle className="w-3 h-3 text-amber-600 shrink-0" />
                                            <span className="truncate max-w-[130px]">
                                              Query: {matchedRowQuery?.subject || 'Clarification Raised'}
                                            </span>
                                          </div>
                                        )}

                                        {row.isAccepted && (
                                          <div className="text-[10px] text-emerald-700 font-bold flex items-center gap-1">
                                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                            <span>Accepted at Request ID</span>
                                          </div>
                                        )}
                                      </div>
                                    );
                                  })()}
                                </td>

                                {/* 5. Inspection & SLA */}
                                <td className="p-3 align-middle whitespace-nowrap">
                                  <div className="space-y-0.5">
                                    {row.inspectionDate ? (
                                      <div className="text-[11px] text-slate-800 font-medium flex items-center gap-1">
                                        <Calendar className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                        <span>{row.inspectionDate}</span>
                                      </div>
                                    ) : (
                                      <div className="text-[11px] text-slate-400 flex items-center gap-1">
                                        <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                        <span>Pending Slot</span>
                                      </div>
                                    )}
                                    <div className="text-[10px] text-slate-500">
                                      SLA: <strong className="text-slate-700">{row.slaTargetHours || 48}h</strong>
                                    </div>
                                  </div>
                                </td>

                                {/* 6. Assessed Valuation */}
                                <td className="p-3 align-middle whitespace-nowrap">
                                  {row.fairMarketValue && row.fairMarketValue > 0 ? (
                                    <div className="space-y-0.5">
                                      <div className="text-xs font-mono font-bold text-emerald-700">
                                        FMV: {formatCurrency(row.fairMarketValue)}
                                      </div>
                                      <div className="text-[10px] font-mono text-blue-700">
                                        RV: {formatCurrency(row.realizableValue || Math.round(row.fairMarketValue * 0.9))}
                                      </div>
                                    </div>
                                  ) : (
                                    <span className="text-slate-400 text-[11px] italic">Awaiting Appraisal</span>
                                  )}
                                </td>

                                {/* 7. Actions */}
                                {!readOnly && (
                                <td className="p-3 align-middle text-right whitespace-nowrap">
                                  {(() => {
                                    const isMenuOpen = openActionMenu?.rowKey === row.rowKey;
                                    const matchedRowQuery = (application.queries || []).find(
                                      (q) =>
                                        q.requestId === row.requestId ||
                                        (row.parentVendorId &&
                                          (q.targetVendorId === row.parentVendorId ||
                                            q.raisingVendorId === row.parentVendorId ||
                                            q.vendorId === row.parentVendorId))
                                    );
                                    const hasRowQuery =
                                      row.rawVendor?.vendorStatus === 'Query Raised' ||
                                      matchedRowQuery?.status === 'Query Raised' ||
                                      (matchedRowQuery?.status === 'Open' &&
                                        (matchedRowQuery.raisingVendorId === row.parentVendorId ||
                                          matchedRowQuery.vendorId === row.parentVendorId ||
                                          matchedRowQuery.raisedByRole?.toLowerCase().includes('valuer') ||
                                          matchedRowQuery.raisedByRole?.toLowerCase().includes('agency')));

                                    return (
                                      <div className="inline-flex items-center justify-end relative">
                                        <button
                                          type="button"
                                          id={`btn-actions-menu-${row.requestId}`}
                                          aria-haspopup="true"
                                          aria-expanded={isMenuOpen}
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            if (isMenuOpen) {
                                              setOpenActionMenu(null);
                                              return;
                                            }
                                            const rect = e.currentTarget.getBoundingClientRect();
                                            const menuWidth = 240;
                                            const menuEstimatedHeight = 260;
                                            const spaceBelow = window.innerHeight - rect.bottom;
                                            const openUpward = spaceBelow < menuEstimatedHeight && rect.top > menuEstimatedHeight;
                                            const top = openUpward ? rect.top - 6 : rect.bottom + 6;
                                            let left = rect.right - menuWidth;
                                            if (left < 10) left = 10;
                                            if (left + menuWidth > window.innerWidth - 10) left = window.innerWidth - menuWidth - 10;

                                            setOpenActionMenu({
                                              rowKey: row.rowKey,
                                              row,
                                              top,
                                              left,
                                              openUpward,
                                            });
                                          }}
                                          className={`p-1.5 rounded-lg border transition-all cursor-pointer flex items-center justify-center relative ${
                                            isMenuOpen
                                              ? 'bg-slate-900 text-white border-slate-900 shadow-sm ring-2 ring-slate-400/30'
                                              : 'bg-white hover:bg-slate-100 text-slate-700 hover:text-slate-900 border-slate-200 shadow-2xs hover:border-slate-300'
                                          }`}
                                          title={`Actions for Request ${row.requestId}`}
                                        >
                                          <MoreVertical className="w-4 h-4" />
                                            {hasRowQuery && (
                                              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-amber-500 rounded-full border-2 border-white" />
                                            )}
                                        </button>
                                      </div>
                                    );
                                  })()}
                                </td>
                                )}


                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    /* Minimal Empty Table State */
                    <div className="py-12 px-4 rounded-xl border border-dashed border-slate-200 bg-slate-50/40 text-center space-y-2">
                      <h5 className="font-medium text-slate-800 text-sm">
                        No valuation requests yet
                      </h5>
                      <p className="text-xs text-slate-500 max-w-sm mx-auto">
                        {isCurrentCollateralWaivedOff
                          ? 'Valuation has been waived off for this collateral.'
                          : isCurrentCollateralCancelled
                          ? 'This collateral security has been cancelled.'
                          : 'Assign an empanelled valuation agency to initiate an appraisal for this collateral.'}
                      </p>
                      {canCreateRequest && !isCurrentCollateralWaivedOff && !isCurrentCollateralCancelled && (
                        <button
                          type="button"
                          id={`btn-empty-assign-valuer-${activeCollateral.collateralId}`}
                          disabled={!isServiceBranchActionAllowed}
                          onClick={() => {
                            if (!isServiceBranchActionAllowed) return;
                            if (!activeCollateral.serviceTierCode) {
                              setValidationAlertPopup({
                                title: 'Service Tier Selection Mandatory',
                                message: 'Please select a Service Tier under Collateral Details before assigning a valuation request to an agency.',
                                type: 'warning',
                              });
                              return;
                            }
                            setIsInlineAssignOpen(true);
                          }}
                          className={`px-3.5 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 mt-2 ${
                            isServiceBranchActionAllowed
                              ? 'bg-blue-600 hover:bg-blue-700 text-white cursor-pointer'
                              : 'bg-slate-100 border border-slate-200 text-slate-400 cursor-not-allowed'
                          }`}
                          title={
                            !isServiceBranchActionAllowed
                              ? `Frozen: Action restricted to Servicing Branch (${activeBranchCode})`
                              : 'Assign agency mandate'
                          }
                        >
                          {!isServiceBranchActionAllowed ? (
                            <Lock className="w-3.5 h-3.5 text-slate-400" />
                          ) : (
                            <Plus className="w-3.5 h-3.5" />
                          )}
                          <span>Assign Agency</span>
                        </button>
                      )}
                    </div>
                  )}

                </div>
              );
            })()}
          </div>
        )}

        {/* Tab 3: Documents (Strictly for Respective Selected Collateral) */}
        {activeTab === 'documents' && (
          !canDocumentCentre ? (
            <div className="p-8 text-center space-y-2.5">
              <div className="w-11 h-11 rounded-2xl bg-rose-50 text-rose-600 border border-rose-200 flex items-center justify-center mx-auto">
                <Lock className="w-5 h-5" />
              </div>
              <h4 className="text-sm font-bold text-slate-900">Document Management Access Restricted</h4>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Your current role authorization does not grant permission to view, upload, verify, or share case documents.
              </p>
            </div>
          ) : (
          <div className="p-4 space-y-3">
            {/* Compact Filter & Action Toolbar */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                {/* Category Tabs */}
                <div className="flex items-center gap-1.5 overflow-x-auto">
                  {['ALL', 'Title & Legal', 'Technical & Approvals', 'Valuation Report', 'Site Photos', 'KYC & Loan'].map(
                    (cat) => (
                      <button
                        key={cat}
                        onClick={() => setActiveDocCategory(cat)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                          activeDocCategory === cat
                            ? 'bg-blue-600 text-white shadow-xs'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {cat}
                      </button>
                    )
                  )}
                </div>

                {/* Action Buttons */}
                {!readOnly && canDocumentCentre && (
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    disabled={isMyMandateNotAcknowledged}
                    onClick={() => {
                      if (isMyMandateNotAcknowledged) return;
                      onOpenShareAdditionalDoc ? onOpenShareAdditionalDoc(application.id) : onOpenUploadDoc(application.id);
                    }}
                    className={`px-3 py-1.5 text-xs font-bold rounded-lg flex items-center gap-1.5 shadow-xs transition-colors ${
                      isMyMandateNotAcknowledged
                        ? 'bg-slate-200 text-slate-400 cursor-not-allowed opacity-75'
                        : 'bg-purple-600 hover:bg-purple-700 text-white cursor-pointer'
                    }`}
                    title={
                      isMyMandateNotAcknowledged
                        ? 'Action Restricted: You must acknowledge this new mandate before sharing documents'
                        : 'Share Supplementary Document'
                    }
                  >
                    {isMyMandateNotAcknowledged ? <Lock className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
                    <span>Share Supplementary Document</span>
                  </button>

                  <button
                    disabled={isMyMandateNotAcknowledged}
                    onClick={() => {
                      if (isMyMandateNotAcknowledged) return;
                      onOpenUploadDoc(application.id, activeCollateral.collateralId);
                    }}
                    className={`px-3 py-1.5 text-xs font-bold rounded-lg flex items-center gap-1.5 shadow-xs transition-colors ${
                      isMyMandateNotAcknowledged
                        ? 'bg-slate-200 text-slate-400 cursor-not-allowed opacity-75'
                        : 'bg-blue-600 hover:bg-blue-700 text-white cursor-pointer'
                    }`}
                    title={
                      isMyMandateNotAcknowledged
                        ? 'Action Restricted: You must acknowledge this new mandate before uploading documents'
                        : '+ Upload Document'
                    }
                  >
                    {isMyMandateNotAcknowledged ? <Lock className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                    <span>+ Upload Document</span>
                  </button>
                </div>
                )}
              </div>

            {/* Document Table */}
            <div className="overflow-x-auto border border-slate-200 rounded-xl bg-white shadow-2xs">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-700 font-bold border-b border-slate-200">
                  <tr>
                    <th className="p-3">Document Title & File</th>
                    <th className="p-3">Category</th>
                    <th className="p-3">Collateral Mapping / Target</th>
                    <th className="p-3">File Size</th>
                    <th className="p-3">Uploaded By & Date</th>
                    <th className="p-3">Verification</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredDocuments.map((doc) => {
                    const isVendorSpecific =
                      doc.targetVendorIds &&
                      doc.targetVendorIds.length > 0 &&
                      !doc.targetVendorIds.includes('ALL');

                    const isVerified = doc.verificationStatus === 'Verified';

                    return (
                      <tr key={doc.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="p-3">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center font-bold text-[10px] shrink-0 border border-blue-100">
                              {doc.fileType || 'PDF'}
                            </div>
                            <div className="min-w-0 max-w-xs">
                              <span className="font-bold text-slate-900 block truncate text-xs">
                                {doc.title}
                              </span>
                              <span className="text-[11px] text-slate-400 font-mono block truncate">
                                {doc.fileName}
                              </span>
                              {doc.additionalRequirementNotes && (
                                <span className="text-[10px] text-purple-700 block truncate mt-0.5">
                                  Note: {doc.additionalRequirementNotes}
                                </span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="p-3">
                          <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded-md text-[11px] font-medium border border-slate-200 inline-block whitespace-nowrap">
                            {doc.category}
                          </span>
                        </td>
                        <td className="p-3">
                          <div className="flex flex-col gap-1 max-w-[200px]">
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-800 border border-blue-200 flex items-center gap-1 w-fit">
                              <Building2 className="w-3 h-3 text-blue-600 shrink-0" />
                              <span className="truncate">{doc.collateralName || doc.collateralId || 'All Collaterals'}</span>
                            </span>
                            {isVendorSpecific ? (
                              <span className="text-[10px] font-semibold text-purple-700 truncate flex items-center gap-1">
                                <HardHat className="w-3 h-3 text-purple-600 shrink-0" />
                                <span className="truncate">Tagged: {doc.targetVendorNames?.join(', ') || 'Selected Valuers'}</span>
                              </span>
                            ) : (
                              <span className="text-[10px] text-slate-500 truncate">
                                Shared: All Valuers
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="p-3 text-slate-600 font-mono whitespace-nowrap">
                          {doc.fileSize || '2.4 MB'}
                        </td>
                        <td className="p-3 whitespace-nowrap">
                          <div className="text-slate-800 font-medium">{doc.uploadedBy}</div>
                          <div className="text-[10px] text-slate-400">{doc.uploadedAt}</div>
                        </td>
                        <td className="p-3 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full border ${
                              isVerified
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-amber-50 text-amber-700 border-amber-200'
                            }`}
                          >
                            {isVerified ? '✓ Verified' : 'Pending Verification'}
                          </span>
                        </td>
                        <td className="p-3 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => onPreviewDoc(doc)}
                              className="px-2.5 py-1 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-md text-xs font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors shadow-2xs"
                              title="Preview Document"
                            >
                              <Eye className="w-3.5 h-3.5 text-slate-500" />
                              <span>Preview</span>
                            </button>
                            {!readOnly && canDocumentCentre && !isVerified && (
                              <button
                                type="button"
                                onClick={() => onVerifyDocument(application.id, doc.id)}
                                className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition-colors shadow-2xs"
                              >
                                <Check className="w-3 h-3" />
                                <span>Verify</span>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
          </div>
        </div>
          )
        )}

        {/* Tab 4: Version History (Cycle Management, Report Versioning & Audit Trail) */}
        {activeTab === 'version_history' && (
          <VersionHistoryTab
            application={application}
            reportVersions={appReportVersions}
            reopenHistory={appReopenHistory}
            slaEvents={appSlaEvents}
            onPreviewDoc={onPreviewDoc}
            onOpenReopenModal={() => {
              const targetVendor = assignedVendors.find((v) => !isAssignmentCancelled(v)) || assignedVendors[0];
              setRevisionTargetVendor(targetVendor);
              setIsRevisionModalOpen(true);
            }}
            canReopen={canExceptionWorkspace && isServiceBranchActionAllowed && !application.isPermanentlyClosed && application.currentStage !== 'ACCEPTED'}
          />
        )}

        </div>

      {/* MODAL 1: BANK USER REVOKE CONFIRMATION MODAL (ONLY WHEN NOT YET ACKNOWLEDGED) */}
      {isRevokeModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full border border-slate-200 p-5 space-y-4 shadow-xl">
            <div className="flex items-center gap-2.5 text-rose-600">
              <Ban className="w-5 h-5" />
              <h3 className="text-sm font-bold text-slate-900">Revoke Valuation Request</h3>
            </div>
            <p className="text-xs text-slate-600">
              Are you sure you want to revoke request <strong>{application.id}</strong>? Since the vendor agency has not yet acknowledged the assignment, no cancellation penalty applies.
            </p>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Reason for Revocation <span className="text-rose-500">*</span>
              </label>
              <textarea
                rows={3}
                required
                value={revokeReason}
                onChange={(e) => setRevokeReason(e.target.value)}
                placeholder="e.g. Loan request dropped by customer / Alternate security proposed."
                className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-900 focus:outline-hidden focus:border-rose-500 font-medium"
              />
            </div>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsRevokeModalOpen(false)}
                className="px-3.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                Go Back
              </button>
              <button
                type="button"
                onClick={handleConfirmRevoke}
                className="px-4 py-1.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg cursor-pointer shadow-xs"
              >
                Confirm Revocation
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: REVOCATION RESTRICTED WARNING MODAL (WHEN ALREADY ACKNOWLEDGED) */}
      {isRevokeRestrictedModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full border border-amber-300 p-5 space-y-4 shadow-xl">
            <div className="flex items-center gap-2.5 text-amber-600">
              <ShieldAlert className="w-5 h-5" />
              <h3 className="text-sm font-bold text-slate-900">Revocation Restricted</h3>
            </div>
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900 space-y-2">
              <p className="font-semibold">
                This request cannot be revoked by standard bank operations because the assigned vendor agency (
                <strong>{acknowledgedVendor?.agencyName || 'Empanelled Valuer'}</strong>) has already acknowledged the valuation mandate on{' '}
                <strong>{acknowledgedVendor?.acknowledgedDate || 'record'}</strong>.
              </p>
              {acknowledgedVendor?.inspectionDate && (
                <p className="text-[11px] text-amber-800">
                  Scheduled Physical Inspection Date: <strong>{acknowledgedVendor.inspectionDate}</strong> (
                  {acknowledgedVendor.inspectionTimeSlot || 'Confirmed Slot'}).
                </p>
              )}
            </div>
            <p className="text-xs text-slate-600">
              To cancel or recall an acknowledged valuation request, please raise an administrative exception ticket to the Credit Risk Supervisor or Head of Operations.
            </p>
            <div className="flex items-center justify-end pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsRevokeRestrictedModalOpen(false)}
                className="px-4 py-1.5 text-xs font-semibold text-white bg-slate-800 hover:bg-slate-900 rounded-lg cursor-pointer"
              >
                Understood
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: CANCEL VENDOR CONFIRMATION MODAL */}
      {cancelVendorTarget && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full border border-slate-200 p-5 space-y-4 shadow-xl">
            <div className="flex items-center gap-2.5 text-rose-600">
              <Trash2 className="w-5 h-5" />
              <h3 className="text-sm font-bold text-slate-900">Cancel Vendor Allocation</h3>
            </div>
            <p className="text-xs text-slate-600">
              Remove <strong>{cancelVendorTarget.agencyName || cancelVendorTarget.vendorName}</strong> from this valuation assignment?
            </p>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Reason for Vendor Cancellation <span className="text-rose-500">*</span>
              </label>
              <textarea
                rows={3}
                required
                value={cancelVendorReason}
                onChange={(e) => setCancelVendorReason(e.target.value)}
                placeholder="e.g. Valuer unavailable in branch PIN code / reallocating mandate."
                className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-900 focus:outline-hidden focus:border-rose-500 font-medium"
              />
            </div>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setCancelVendorTarget(null)}
                className="px-3.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                Keep Valuer
              </button>
              <button
                type="button"
                onClick={handleConfirmCancelVendor}
                className="px-4 py-1.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg cursor-pointer shadow-xs"
              >
                Confirm Cancellation
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 4: CANCEL VENDOR RESTRICTED MODAL */}
      {cancelRestrictedTarget && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full border border-amber-300 p-5 space-y-4 shadow-xl">
            <div className="flex items-center gap-2.5 text-amber-600">
              <ShieldAlert className="w-5 h-5" />
              <h3 className="text-sm font-bold text-slate-900">Cannot Cancel Valuer</h3>
            </div>
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900 space-y-1.5">
              <p className="font-semibold">
                <strong>{cancelRestrictedTarget.agencyName || cancelRestrictedTarget.vendorName}</strong> has already acknowledged the valuation assignment on{' '}
                <strong>{cancelRestrictedTarget.acknowledgedDate || 'record'}</strong>.
              </p>
              <p className="text-[11px] text-amber-800">
                Inspection booked for: <strong>{cancelRestrictedTarget.inspectionDate || 'Schedule Confirmed'}</strong>.
              </p>
            </div>
            <p className="text-xs text-slate-600">
              Cancellation is restricted after mandate acknowledgement to avoid field visit conflicts.
            </p>
            <div className="flex items-center justify-end pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setCancelRestrictedTarget(null)}
                className="px-4 py-1.5 text-xs font-semibold text-white bg-slate-800 hover:bg-slate-900 rounded-lg cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 5: ADD EXTRA CHARGE MODAL */}
      {isAddExtraChargeModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full border border-slate-200 p-5 space-y-4 shadow-xl">
            <div className="flex items-center gap-2 text-purple-700">
              <Receipt className="w-5 h-5" />
              <h3 className="text-sm font-bold text-slate-900">Add Extra Billable Charge</h3>
            </div>
            
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Charge Heading <span className="text-rose-500">*</span>
                </label>
                <select
                  value={extraChargeHeading}
                  onChange={(e) => setExtraChargeHeading(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-medium text-slate-900 focus:outline-hidden focus:border-purple-500 mb-1.5"
                >
                  <option value="Municipal Sanction Plan Search & Verification">Municipal Sanction Plan Search & Verification</option>
                  <option value="Outstation / Peripheral Travel Allowance">Outstation / Peripheral Travel Allowance</option>
                  <option value="Urgent Fast-Track Priority Surcharge">Urgent Fast-Track Priority Surcharge</option>
                  <option value="Boundary Layout & GPS Demarcation Fee">Boundary Layout & GPS Demarcation Fee</option>
                  <option value="Encumbrance Certificate Archive Search">Encumbrance Certificate Archive Search</option>
                  <option value="Custom Billable Surcharge">Other / Custom Charge Heading</option>
                </select>

                {extraChargeHeading === 'Custom Billable Surcharge' && (
                  <input
                    type="text"
                    required
                    placeholder="Enter custom heading..."
                    onChange={(e) => setExtraChargeHeading(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-medium text-slate-900 focus:outline-hidden focus:border-purple-500"
                  />
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Amount (₹) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  value={extraChargeAmount}
                  onChange={(e) => setExtraChargeAmount(Number(e.target.value))}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-bold text-slate-900 focus:outline-hidden focus:border-purple-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Description / Justification</label>
                <textarea
                  rows={2}
                  value={extraChargeDesc}
                  onChange={(e) => setExtraChargeDesc(e.target.value)}
                  placeholder="Details of the additional expense..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-hidden focus:border-purple-500 resize-none font-medium"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsAddExtraChargeModalOpen(false)}
                className="px-3.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmAddExtraCharge}
                className="px-4 py-1.5 text-xs font-semibold text-white bg-purple-600 hover:bg-purple-700 rounded-lg cursor-pointer shadow-xs"
              >
                Add Charge
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 6: BANK VALIDATE INVOICE MODAL */}
      {isValidateModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full border border-slate-200 p-5 space-y-4 shadow-xl">
            <div className="flex items-center gap-2 text-emerald-700">
              <CheckCircle2 className="w-5 h-5" />
              <h3 className="text-sm font-bold text-slate-900">Validate & Approve Invoice</h3>
            </div>
            
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Bank Validation Remarks <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={3}
                  required
                  value={validationRemarks}
                  onChange={(e) => setValidationRemarks(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-900 focus:outline-hidden focus:border-emerald-500 font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Payment Reference / UTR Number
                </label>
                <input
                  type="text"
                  value={validationPaymentRef}
                  onChange={(e) => setValidationPaymentRef(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-mono font-bold text-slate-900 focus:outline-hidden focus:border-emerald-500"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsValidateModalOpen(false)}
                className="px-3.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (selectedInvoiceId && onValidateInvoice) {
                    onValidateInvoice(selectedInvoiceId, 'APPROVE', validationRemarks, validationPaymentRef);
                  }
                  setIsValidateModalOpen(false);
                }}
                className="px-4 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg cursor-pointer shadow-xs"
              >
                Approve Invoice
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 7: REOPEN VALUATION REQUEST / REPORT MODAL (REVAMPED WITH CYCLE MANAGEMENT & VERSIONING) */}
      {isRevisionModalOpen && (() => {
        const currentCycle = application.cycleNumber || 1;
        const nextCycle = currentCycle + 1;
        const previewReopenId = generateReopenId(application.id, nextCycle);
        const nextVersionLabel = getVersionLabelForCycle(nextCycle);
        const isPermanentlyLocked = Boolean(application.isPermanentlyClosed || application.currentStage === 'ACCEPTED');

        return (
          <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 backdrop-blur-xs">
            <div className="bg-white rounded-xl max-w-lg w-full border border-slate-200 p-5 space-y-4 shadow-2xl animate-in fade-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2 text-amber-700">
                  <div className="w-8 h-8 rounded-lg bg-amber-100 flex items-center justify-center text-amber-800 shrink-0">
                    <RotateCcw className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Reopen Valuation Mandate</h3>
                    <p className="text-[11px] text-slate-500">Initiate Cycle {nextCycle} & request revised valuation report</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsRevisionModalOpen(false)}
                  className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Cycle Transition & Reopen ID Box */}
              <div className="bg-gradient-to-r from-amber-50 to-orange-50/60 border border-amber-200 rounded-xl p-3.5 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800 bg-amber-200/80 px-2 py-0.5 rounded">
                    Cycle Increment Preview
                  </span>
                  <span className="font-mono text-[10px] font-bold text-slate-800 bg-white px-2 py-0.5 rounded border border-amber-200">
                    Reopen ID: <strong>{previewReopenId}</strong>
                  </span>
                </div>

                <div className="flex items-center gap-2.5 text-xs text-slate-900 font-semibold pt-1">
                  <div className="flex items-center gap-1.5 bg-white px-2.5 py-1 rounded-lg border border-amber-200 shadow-2xs">
                    <span className="text-slate-500">Cycle {currentCycle}</span>
                    <span className="text-slate-400 font-mono">({getVersionLabelForCycle(currentCycle)})</span>
                  </div>
                  <span className="text-amber-700 font-bold">➔</span>
                  <div className="flex items-center gap-1.5 bg-amber-600 text-white px-2.5 py-1 rounded-lg shadow-2xs font-bold">
                    <span>Cycle {nextCycle}</span>
                    <span className="font-mono text-amber-100">({nextVersionLabel} Revision)</span>
                  </div>
                </div>

                <div className="text-[11px] text-amber-900 flex items-start gap-1.5 pt-1">
                  <PauseCircle className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
                  <span>
                    <strong>SLA Engine:</strong> Standard SLA will be <strong>PAUSED</strong> immediately upon reopen, and will <strong>RESUME</strong> when the valuer submits report version {nextVersionLabel}.
                  </span>
                </div>
              </div>

              {isPermanentlyLocked && (
                <div className="bg-rose-50 border border-rose-300 rounded-xl p-3 flex items-start gap-2 text-xs text-rose-900">
                  <Lock className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold">Permanent Final Acceptance Completed</span>
                    <p className="text-[11px] text-rose-800 mt-0.5">
                      This valuation request has already received <strong>Final Acceptance</strong>. In accordance with credit governance rules, reopening is permanently locked.
                    </p>
                  </div>
                </div>
              )}

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Target Valuation Agency & Request <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={revisionTargetVendor?.assignmentId || revisionTargetVendor?.requestId || ''}
                    onChange={(e) => {
                      const match = assignedVendors.find(
                        (v) =>
                          v.assignmentId === e.target.value ||
                          v.requestId === e.target.value ||
                          getAssignmentRequestId(v, application.id) === e.target.value
                      );
                      if (match) setRevisionTargetVendor(match);
                    }}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-bold text-slate-900 focus:outline-hidden focus:border-amber-500"
                  >
                    {deduplicateVendorAssignments(assignedVendors).map((v, vIdx) => {
                      const asgVal = v.assignmentId || v.requestId || getAssignmentRequestId(v, application.id, vIdx);
                      return (
                        <option key={`${asgVal}-${vIdx}`} value={asgVal}>
                          {v.agencyName || v.vendorName} ({v.valuerName || 'Assigned Valuer'} • {v.vendorStatus})
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Standard Reopening Reason Category <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={revisionReasonCategory}
                    onChange={(e) => setRevisionReasonCategory(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-medium text-slate-900 focus:outline-hidden focus:border-amber-500"
                  >
                    {REOPEN_REASON_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Specific Technical Remarks & Reviewer Instructions <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={revisionRemarks}
                    onChange={(e) => setRevisionRemarks(e.target.value)}
                    placeholder="Provide specific, actionable instructions for reconsideration (e.g., benchmark rate calibration, boundary recalculation, SRO guidance variance explanation)..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-900 focus:outline-hidden focus:border-amber-500 font-medium"
                  />
                  <p className="text-[10px] text-slate-500 mt-1">
                    This will be recorded in the unalterable <code>Request_Reopen_History</code> database and visible to the valuer.
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsRevisionModalOpen(false)}
                  className="px-3.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isPermanentlyLocked || !revisionRemarks.trim()}
                  onClick={() => {
                    if (isPermanentlyLocked) return;
                    const targetAssignmentId =
                      revisionTargetVendor?.assignmentId ||
                      revisionTargetVendor?.requestId ||
                      assignedVendors[0]?.assignmentId ||
                      assignedVendors[0]?.requestId ||
                      '';
                    if (onRequestReportRevision) {
                      onRequestReportRevision(
                        application.id,
                        targetAssignmentId,
                        revisionReasonCategory || REOPEN_REASON_CATEGORIES[0],
                        revisionRemarks.trim()
                      );
                    }
                    setIsRevisionModalOpen(false);
                  }}
                  className={`px-4 py-2 text-xs font-bold rounded-lg shadow-xs flex items-center gap-1.5 transition-colors ${
                    !isPermanentlyLocked && revisionRemarks.trim()
                      ? 'text-white bg-amber-600 hover:bg-amber-700 cursor-pointer shadow-sm'
                      : 'text-slate-400 bg-slate-200 cursor-not-allowed'
                  }`}
                >
                  {isPermanentlyLocked ? (
                    <Lock className="w-3.5 h-3.5 text-slate-400" />
                  ) : (
                    <RotateCcw className="w-3.5 h-3.5" />
                  )}
                  <span>Confirm & Initiate Cycle {nextCycle}</span>
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Photo Modal */}
      {selectedPhoto && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setSelectedPhoto(null)}
        >
          <div className="max-w-3xl bg-white rounded-xl overflow-hidden shadow-2xl relative" onClick={(e) => e.stopPropagation()}>
            <img src={selectedPhoto} alt="Site inspection" className="w-full h-auto max-h-[80vh] object-contain" />
            <div className="p-3 bg-white flex justify-end">
              <button
                onClick={() => setSelectedPhoto(null)}
                className="px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-lg cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Assign Cross-Location Service Branch Modal (Collateral-Wise) */}
      {isAssignServiceBranchModalOpen && (
        <AssignServiceBranchModal
          key={collateralsList[safeCollateralIndex]?.collateralId || 'col'}
          isOpen={isAssignServiceBranchModalOpen}
          application={application}
          targetCollateral={collateralsList[safeCollateralIndex] || null}
          branches={branches}
          currentUser={currentUser}
          onClose={() => setIsAssignServiceBranchModalOpen(false)}
          onUpdateServiceBranch={(appId, branchCode, branchName, reason, remarks, colId) => {
            if (onUpdateServiceBranch) {
              onUpdateServiceBranch(appId, branchCode, branchName, reason, remarks, colId);
            }
            setIsAssignServiceBranchModalOpen(false);
          }}
        />
      )}

      {/* Cancel Collateral Security Modal */}
      {isCancelCollateralModalOpen && collateralToCancel && (
        <CancelCollateralModal
          isOpen={isCancelCollateralModalOpen}
          application={application}
          collateral={collateralToCancel}
          onClose={() => {
            setIsCancelCollateralModalOpen(false);
            setCollateralToCancel(null);
          }}
          onConfirmCancel={(collateralId, reason, remarks) => {
            if (onCancelCollateral) {
              onCancelCollateral(application.id, collateralId, reason, remarks);
            }
            setIsCancelCollateralModalOpen(false);
            setCollateralToCancel(null);
          }}
        />
      )}

      {/* Waive Off Collateral Modal */}
      {isWaiveOffCollateralModalOpen && collateralToWaiveOff && (
        <WaiveOffCollateralModal
          isOpen={isWaiveOffCollateralModalOpen}
          application={application}
          collateral={collateralToWaiveOff}
          onClose={() => {
            setIsWaiveOffCollateralModalOpen(false);
            setCollateralToWaiveOff(null);
          }}
          onConfirmWaiveOff={(collateralId, reason, remarks) => {
            if (onWaiveOffCollateral) {
              onWaiveOffCollateral(application.id, collateralId, reason, remarks);
            }
            setIsInlineAssignOpen(false);
            setIsWaiveOffCollateralModalOpen(false);
            setCollateralToWaiveOff(null);
          }}
        />
      )}

      {/* Admin Delete Record Confirmation Modal */}
      <DeleteRecordConfirmModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        application={application}
        onConfirmDelete={(appId) => {
          onDeleteApplication?.(appId);
          setIsDeleteModalOpen(false);
          onBack();
        }}
      />

      {/* Requirement 1: Valuation Report Document Modal */}
      <ValuationReportDocModal
        isOpen={isValuationReportModalOpen}
        onClose={() => {
          setIsValuationReportModalOpen(false);
          setSelectedReportVendor(null);
        }}
        vendor={selectedReportVendor || (application.assignedVendors || []).find((v) => v.vendorStatus === 'Report Submitted' || !!v.reportSubmittedDate || !!v.valuationAssessment?.fairMarketValue) || application.assignedVendors?.[0] || null}
        application={application}
      />



      {/* Business Policy & Operating Guidelines Modal */}
      <BusinessPolicyModal
        isOpen={isPolicyModalOpen}
        onClose={() => setIsPolicyModalOpen(false)}
      />

      {/* Complete Agency Request Journey Tracking Modal */}
      {isJourneyModalOpen && selectedJourneyVendor && (
        <AgencyRequestJourneyModal
          isOpen={isJourneyModalOpen}
          onClose={() => {
            setIsJourneyModalOpen(false);
            setSelectedJourneyVendor(null);
          }}
          assignment={selectedJourneyVendor}
          application={application}
          collateral={activeCollateral}
          onViewReport={(v) => {
            setIsJourneyModalOpen(false);
            setSelectedReportVendor(v);
            setIsValuationReportModalOpen(true);
          }}
          onOpenQuery={() => {
            setIsJourneyModalOpen(false);
            setActiveTab('agency');
          }}
          isBankUser={isBankUser}
        />
      )}

      {/* Quick Revert Modal for Bank User to Revert Agency Queries */}
      {revertModalQuery && onRevertQuery && (
        <QuickRevertQueryModal
          isOpen={!!revertModalQuery}
          onClose={() => setRevertModalQuery(null)}
          application={application}
          query={revertModalQuery}
          currentUser={currentUser}
          onRevertQuery={(appId, qId, msg) => {
            onRevertQuery(appId, qId, msg);
            setRevertModalQuery(null);
          }}
        />
      )}
      {/* Request Technical Detail Modal (FMV, Demolition Risk, Specifications, Site Photos) */}
      {selectedDetailRequestId && (
        <RequestTechnicalDetailModal
          isOpen={!!selectedDetailRequestId}
          onClose={() => {
            setSelectedDetailRequestId(null);
            setSelectedDetailVendor(null);
          }}
          requestId={selectedDetailRequestId}
          assignment={selectedDetailVendor}
          application={application}
          collateral={activeCollateral}
          isBankUser={isBankUser}
          onReopenRequest={
            canExceptionWorkspace && !isCurrentCollateralWaivedOff
              ? (vendor) => {
                  if (!isServiceBranchActionAllowed || isCurrentCollateralWaivedOff) return;
                  setRevisionTargetVendor(vendor);
                  setSelectedDetailRequestId(null);
                  setSelectedDetailVendor(null);
                  setIsRevisionModalOpen(true);
                }
              : undefined
          }
        />
      )}

      {/* Request Query Revert Chat Modal (Chat window for specific Request ID) */}
      {selectedChatRequestId && (
        <RequestQueryChatModal
          isOpen={!!selectedChatRequestId}
          onClose={() => {
            setSelectedChatRequestId(null);
            setSelectedChatVendor(null);
          }}
          requestId={selectedChatRequestId}
          assignment={selectedChatVendor}
          application={application}
          currentUser={currentUser}
          onRevertQuery={(appId, qId, msg) => {
            if (onRevertQuery) {
              onRevertQuery(appId, qId, msg);
            }
          }}
          onAddQueryReply={(appId, qId, reply) => {
            if (onAddQueryReply) {
              onAddQueryReply(appId, qId, reply);
            }
          }}
        />
      )}

      {/* System Popup Modal: Vendor Assignment Restricted (No Applicable Charge Matrix Found in Agreement) */}
      {tariffRestrictedModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200"
        >
          <div className="bg-white rounded-2xl max-w-2xl w-full border border-rose-200 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-rose-700 via-rose-600 to-rose-700 px-6 py-4 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center text-white shrink-0 border border-white/20">
                  <ShieldAlert className="w-6 h-6 text-rose-100" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white tracking-tight flex items-center gap-2">
                    <span>Vendor Assignment Restricted</span>
                    <span className="px-2 py-0.5 bg-rose-900/60 text-rose-100 border border-rose-400/40 rounded-full text-[10px] uppercase font-bold tracking-wider">
                      Policy Lock
                    </span>
                  </h3>
                  <p className="text-xs text-rose-100 mt-0.5">
                    No Applicable Charge Matrix Found in Vendor Agreement
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setTariffRestrictedModal(null)}
                className="text-white/80 hover:text-white p-1.5 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-5 overflow-y-auto text-xs">
              {/* Primary Restriction Callout */}
              <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl space-y-2">
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <h4 className="text-xs font-bold text-rose-950 uppercase tracking-wider">
                      System Assignment Restraint Active
                    </h4>
                    <p className="text-xs text-rose-900 leading-relaxed font-medium">
                      {tariffRestrictedModal.reason}
                    </p>
                  </div>
                </div>
              </div>

              {/* Assignment Parameters Breakdown */}
              <div className="space-y-2">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                  Requested Assignment Parameters
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                    <span className="text-slate-500 font-medium block text-[11px]">Selected Empanelled Agency</span>
                    <span className="font-bold text-slate-900 text-sm mt-0.5 block">
                      {tariffRestrictedModal.agencyName}
                    </span>
                    <span className="text-[10px] text-slate-500 font-mono mt-0.5 block">
                      Vendor ID: {tariffRestrictedModal.agencyId}
                      {tariffRestrictedModal.agreement ? ` • Agr ID: ${tariffRestrictedModal.agreement.agreementId}` : ''}
                    </span>
                  </div>

                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                    <span className="text-slate-500 font-medium block text-[11px]">Collateral Service Tier</span>
                    <span className="font-bold text-slate-900 text-sm mt-0.5 block">
                      {tariffRestrictedModal.serviceTierName}
                    </span>
                    <span className="text-[10px] text-purple-700 font-mono mt-0.5 block">
                      Tier Code: {tariffRestrictedModal.serviceTierCode}
                    </span>
                  </div>

                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                    <span className="text-slate-500 font-medium block text-[11px]">Selected Initiation Code</span>
                    <span className="font-bold text-slate-900 text-sm mt-0.5 block">
                      {tariffRestrictedModal.initiationCode}
                    </span>
                    <span className="text-[10px] text-slate-500 mt-0.5 block">
                      Valuation Request Master Code
                    </span>
                  </div>

                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                    <span className="text-slate-500 font-medium block text-[11px]">Derived Service Type (Tariff Column)</span>
                    <span className="font-bold text-slate-900 text-sm mt-0.5 block">
                      {/valuation/i.test(tariffRestrictedModal.serviceType || '')
                        ? tariffRestrictedModal.serviceType
                        : `${tariffRestrictedModal.serviceType} Valuation`}
                    </span>
                    <span className="text-[10px] text-slate-500 mt-0.5 block">
                      Charge Matrix Classification
                    </span>
                  </div>
                </div>
              </div>

              {/* Rate Matrix Available in Agency Agreement */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                    Configured Rate Matrix in Agency Agreement (Div 4)
                  </span>
                  <span className="text-[11px] font-semibold text-slate-600">
                    {tariffRestrictedModal.availableTariffsInAgreement?.length || 0} Rate Row(s) Defined
                  </span>
                </div>

                {tariffRestrictedModal.availableTariffsInAgreement &&
                tariffRestrictedModal.availableTariffsInAgreement.length > 0 ? (
                  <div className="border border-slate-200 rounded-xl overflow-hidden shadow-2xs">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-100 text-slate-600 uppercase text-[10px] font-semibold border-b border-slate-200">
                        <tr>
                          <th className="py-2.5 px-3">#</th>
                          <th className="py-2.5 px-3">Service Tier</th>
                          <th className="py-2.5 px-3">Service Type</th>
                          <th className="py-2.5 px-3 text-right">Agreed Base Tariff</th>
                          <th className="py-2.5 px-3 text-center">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 bg-white">
                        {tariffRestrictedModal.availableTariffsInAgreement.map((t, idx) => (
                          <tr key={t.id || idx} className="hover:bg-slate-50">
                            <td className="py-2 px-3 text-slate-400 font-mono text-[11px]">{idx + 1}</td>
                            <td className="py-2 px-3 font-semibold text-slate-800">{t.serviceTier}</td>
                            <td className="py-2 px-3 text-slate-700">{t.serviceType}</td>
                            <td className="py-2 px-3 font-bold text-slate-900 text-right">
                              ₹{Number(t.charge).toLocaleString('en-IN')}
                            </td>
                            <td className="py-2 px-3 text-center">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                  t.status === 'Inactive'
                                    ? 'bg-slate-100 text-slate-600'
                                    : 'bg-emerald-50 text-emerald-700'
                                }`}
                              >
                                {t.status || 'Active'}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    <div className="p-2.5 bg-amber-50 border-t border-amber-200 text-amber-900 text-[11px] flex items-center gap-2">
                      <Info className="w-4 h-4 text-amber-600 shrink-0" />
                      <span>
                        None of the above rate rows match <strong>{tariffRestrictedModal.serviceTierName}</strong> + <strong>{tariffRestrictedModal.serviceType}</strong>.
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-center text-xs text-slate-500">
                    No active tariff matrix rows or rate cards are configured for this agency agreement.
                  </div>
                )}
              </div>

              {/* Actionable Guidance */}
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs space-y-1.5 text-slate-700">
                <span className="font-bold text-slate-900 block">Required Operational Action:</span>
                <ul className="list-disc list-inside space-y-1 text-slate-600 pl-1">
                  <li>
                    <strong>Select an Alternative Agency:</strong> Choose another empanelled agency that has an approved tariff for <em>{tariffRestrictedModal.serviceTierName}</em>.
                  </li>
                  <li>
                    <strong>Update Master Agreement:</strong> Contact Bank Operations / Agreement Desk to configure and execute an agreed tariff matrix row for <em>{tariffRestrictedModal.serviceTierName} &mdash; {tariffRestrictedModal.serviceType}</em> under Agency Agreement management.
                  </li>
                </ul>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setTariffRestrictedModal(null);
                  setInlineVendorId('');
                }}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 shadow-2xs cursor-pointer transition-colors"
              >
                Select Another Agency
              </button>
              <button
                type="button"
                onClick={() => setTariffRestrictedModal(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 shadow-2xs cursor-pointer transition-colors"
              >
                Close &amp; Review
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3-DOT ACTIONS DROPDOWN MENU (PORTAL) */}
      {openActionMenu &&
        createPortal(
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
              className="z-50 w-64 bg-white border border-slate-200 rounded-xl shadow-2xl py-1 overflow-hidden animate-in fade-in zoom-in-95 duration-100 divide-y divide-slate-100"
              onClick={(e) => e.stopPropagation()}
            >
              {(() => {
                const mRow = openActionMenu.row;
                const isRowCancelled = mRow.isCancelled;
                const isReportDone = mRow.isClosed;
                const isEligibleForFinalAcceptance =
                  isBankUser &&
                  !mRow.isAccepted &&
                  !isRowCancelled &&
                  (mRow.rawVendor?.vendorStatus === 'Report Submitted' ||
                    Boolean(mRow.rawVendor?.valuationAssessment?.fairMarketValue && mRow.rawVendor?.reportSubmittedDate));

                const matchedRowQuery = (application.queries || []).find(
                  (q) =>
                    q.requestId === mRow.requestId ||
                    (mRow.parentVendorId &&
                      (q.targetVendorId === mRow.parentVendorId ||
                        q.raisingVendorId === mRow.parentVendorId ||
                        q.vendorId === mRow.parentVendorId))
                );
                const hasRowQuery =
                  mRow.rawVendor?.vendorStatus === 'Query Raised' ||
                  matchedRowQuery?.status === 'Query Raised' ||
                  (matchedRowQuery?.status === 'Open' &&
                    (matchedRowQuery.raisingVendorId === mRow.parentVendorId ||
                      matchedRowQuery.vendorId === mRow.parentVendorId ||
                      matchedRowQuery.raisedByRole?.toLowerCase().includes('valuer') ||
                      matchedRowQuery.raisedByRole?.toLowerCase().includes('agency')));

                const hasFinalAcceptance = !isCurrentCollateralWaivedOff && isEligibleForFinalAcceptance && canApproveValuation;
                const hasTrack = !!mRow.rawVendor;
                const hasReport = !isCurrentCollateralWaivedOff && isReportDone && !!mRow.rawVendor;
                const hasQueryRevert = !isCurrentCollateralWaivedOff && canQueryWorkspace && !isRowCancelled && !!mRow.rawVendor && !mRow.isTrailRecord;
                const hasReopen =
                  !isCurrentCollateralWaivedOff &&
                  isBankUser &&
                  canExceptionWorkspace &&
                  isReportDone &&
                  !mRow.isAccepted &&
                  !mRow.isTrailRecord &&
                  !!mRow.rawVendor &&
                  !application.isPermanentlyClosed &&
                  application.currentStage !== 'ACCEPTED';
                const hasCancel =
                  !isCurrentCollateralWaivedOff &&
                  isBankUser &&
                  (canCreateRequest || canExceptionWorkspace) &&
                  !isReportDone &&
                  !isRowCancelled &&
                  !mRow.isAccepted &&
                  !mRow.isTrailRecord &&
                  !!mRow.assignmentId &&
                  !!onCancelVendor;

                const totalActions = [
                  hasFinalAcceptance,
                  hasTrack,
                  hasReport,
                  hasQueryRevert,
                  hasReopen,
                  hasCancel,
                ].filter(Boolean).length;

                return (
                  <div>
                    {/* Header showing Request ID */}
                    <div className="px-3 py-1.5 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
                      <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                        Request Actions
                      </span>
                      <span className="font-mono text-[10px] font-bold text-sky-800 bg-sky-50 px-1.5 py-0.2 rounded border border-sky-200">
                        {isCurrentCollateralWaivedOff ? 'WAIVED OFF' : mRow.requestId}
                      </span>
                    </div>

                    {isCurrentCollateralWaivedOff && (
                      <div className="px-3 py-1.5 bg-slate-50 border-b border-slate-100 text-[10px] font-medium text-slate-600 flex items-center gap-1.5">
                        <Lock className="w-3 h-3 text-slate-400 shrink-0" />
                        <span>Waived Off · Ineligible for Reopen, Reallocate, Accept, View Report</span>
                      </div>
                    )}

                    <div className="py-1">
                      {/* 1. Final Acceptance */}
                      {hasFinalAcceptance && (
                        <button
                          type="button"
                          onClick={() => {
                            setOpenActionMenu(null);
                            setPendingActionConfirmation({
                              actionType: 'final_acceptance',
                              title: 'Final Acceptance',
                              description: `Approve Final Acceptance for Request ${mRow.requestId} (${mRow.vendorName || 'Empanelled Agency'})? This will finalize the valuation and lock assessed values.`,
                              confirmText: 'Confirm Acceptance',
                              confirmVariant: 'emerald',
                              icon: CheckCircle2,
                              row: mRow,
                              isRestricted: !isServiceBranchActionAllowed,
                              restrictionMessage: !isServiceBranchActionAllowed
                                ? `Action restricted to servicing branch personnel (${activeBranchName}).`
                                : undefined,
                              onProceed: () => {
                                if (onApproveRequestValuation) {
                                  onApproveRequestValuation(
                                    application.id,
                                    mRow.requestId,
                                    mRow.assignmentId,
                                    activeCollateral.collateralId
                                  );
                                }
                              },
                            });
                          }}
                          className="w-full text-left px-3 py-2 hover:bg-emerald-50/70 transition-colors flex items-center gap-2.5 group cursor-pointer"
                        >
                          <div className="w-6 h-6 rounded-md bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 shadow-2xs">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="text-xs font-bold text-slate-800 group-hover:text-emerald-900 flex items-center gap-1.5">
                              <span>Final Acceptance</span>
                              <span className="text-[9px] bg-emerald-100 text-emerald-800 px-1 py-0.2 rounded font-semibold">
                                Ready
                              </span>
                            </div>
                            <div className="text-[10px] text-slate-500 truncate">Approve report &amp; lock values</div>
                          </div>
                        </button>
                      )}

                      {/* 2. Track Journey (Direct - No Confirmation Popup Required) */}
                      {hasTrack && (
                        <button
                          type="button"
                          onClick={() => {
                            setOpenActionMenu(null);
                            if (mRow.rawVendor) {
                              setSelectedJourneyVendor(mRow.rawVendor);
                              setIsJourneyModalOpen(true);
                            }
                          }}
                          className="w-full text-left px-3 py-2 hover:bg-sky-50/70 transition-colors flex items-center gap-2.5 group cursor-pointer"
                        >
                          <div className="w-6 h-6 rounded-md bg-sky-100 text-sky-700 flex items-center justify-center shrink-0 shadow-2xs">
                            <Route className="w-3.5 h-3.5" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="text-xs font-bold text-slate-800 group-hover:text-sky-900">
                              Track Journey
                            </div>
                            <div className="text-[10px] text-slate-500 truncate">Milestone timeline &amp; SLA audit</div>
                          </div>
                        </button>
                      )}

                      {/* 3. Valuation Report (Direct - No Confirmation Popup Required) */}
                      {hasReport && (
                        <button
                          type="button"
                          onClick={() => {
                            setOpenActionMenu(null);
                            if (mRow.rawVendor) {
                              setSelectedReportVendor(mRow.rawVendor);
                              setIsValuationReportModalOpen(true);
                            }
                          }}
                          className="w-full text-left px-3 py-2 hover:bg-purple-50/70 transition-colors flex items-center gap-2.5 group cursor-pointer"
                        >
                          <div className="w-6 h-6 rounded-md bg-purple-100 text-purple-700 flex items-center justify-center shrink-0 shadow-2xs">
                            <FileText className="w-3.5 h-3.5" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="text-xs font-bold text-slate-800 group-hover:text-purple-900">
                              Valuation Report
                            </div>
                            <div className="text-[10px] text-slate-500 truncate">Inspection data &amp; document files</div>
                          </div>
                        </button>
                      )}

                      {/* 4. Query Revert (Direct - No Confirmation Popup Required) */}
                      {hasQueryRevert && (
                        <button
                          type="button"
                          onClick={() => {
                            setOpenActionMenu(null);
                            setSelectedChatRequestId(mRow.requestId);
                            setSelectedChatVendor(mRow.rawVendor || null);
                          }}
                          className={`w-full text-left px-3 py-2 hover:bg-amber-50/70 transition-colors flex items-center gap-2.5 group cursor-pointer ${
                            hasRowQuery ? 'bg-amber-50/40' : ''
                          }`}
                        >
                          <div
                            className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 shadow-2xs ${
                              hasRowQuery
                                ? 'bg-amber-500 text-white animate-pulse'
                                : 'bg-amber-100 text-amber-700'
                            }`}
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="text-xs font-bold text-slate-800 group-hover:text-amber-900 flex items-center gap-1.5">
                              <span>Query Revert</span>
                              {hasRowQuery && (
                                <span className="text-[9px] bg-amber-500 text-white px-1.5 py-0.2 rounded font-bold animate-pulse">
                                  Pending
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] text-slate-500 truncate">
                              {hasRowQuery
                                ? 'Active query thread waiting'
                                : 'Agency query & clarification chat'}
                            </div>
                          </div>
                        </button>
                      )}

                      {/* 5. Reopen (Requires Confirmation Popup) */}
                      {hasReopen && (
                        <button
                          type="button"
                          onClick={() => {
                            setOpenActionMenu(null);
                            setPendingActionConfirmation({
                              actionType: 'reopen',
                              title: 'Reopen Valuation Request',
                              description: `Reopen Request ${mRow.requestId} (${mRow.vendorName || 'Empanelled Agency'}) for valuer revision? This will return the mandate to the valuer.`,
                              confirmText: 'Confirm Reopen',
                              confirmVariant: 'amber',
                              icon: RotateCcw,
                              row: mRow,
                              isRestricted: !isServiceBranchActionAllowed,
                              restrictionMessage: !isServiceBranchActionAllowed
                                ? `Action restricted to servicing branch personnel (${activeBranchName}).`
                                : undefined,
                              onProceed: () => {
                                if (mRow.rawVendor) {
                                  setRevisionTargetVendor(mRow.rawVendor);
                                  setIsRevisionModalOpen(true);
                                }
                              },
                            });
                          }}
                          className="w-full text-left px-3 py-2 hover:bg-amber-50/70 transition-colors flex items-center gap-2.5 group cursor-pointer"
                        >
                          <div className="w-6 h-6 rounded-md bg-amber-100 text-amber-800 flex items-center justify-center shrink-0 shadow-2xs">
                            <RotateCcw className="w-3.5 h-3.5" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="text-xs font-bold text-slate-800 group-hover:text-amber-900">
                              Reopen Report
                            </div>
                            <div className="text-[10px] text-slate-500 truncate">Request valuer reconsideration</div>
                          </div>
                        </button>
                      )}

                      {/* 6. Cancel (Direct - Uses Dedicated Cancellation Modal) */}
                      {hasCancel && (
                        <button
                          type="button"
                          onClick={() => {
                            setOpenActionMenu(null);
                            if (!isServiceBranchActionAllowed) return;
                            if (mRow.rawVendor) {
                              setCancelVendorTarget(mRow.rawVendor);
                            } else if (onCancelVendor && mRow.assignmentId) {
                              onCancelVendor(application.id, mRow.assignmentId, 'Cancelled by credit operations');
                            }
                          }}
                          className="w-full text-left px-3 py-2 hover:bg-rose-50/70 transition-colors flex items-center gap-2.5 group cursor-pointer"
                        >
                          <div className="w-6 h-6 rounded-md bg-rose-100 text-rose-700 flex items-center justify-center shrink-0 shadow-2xs">
                            <Ban className="w-3.5 h-3.5" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="text-xs font-bold text-rose-700 group-hover:text-rose-900">
                              Cancel Mandate
                            </div>
                            <div className="text-[10px] text-rose-500 truncate">Revoke agency allocation</div>
                          </div>
                        </button>
                      )}

                      {totalActions === 0 && (
                        <div className="px-3.5 py-3 text-center text-xs text-slate-400 italic">
                          No actions available for this record
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()}
            </div>
          </>,
          document.body
        )}

      {/* SHORT, CLEAN & MINIMAL CONFIRMATION POPUP MODAL */}
      {pendingActionConfirmation && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-100">
          <div className="bg-white rounded-xl max-w-sm w-full border border-slate-200 shadow-xl overflow-hidden animate-in zoom-in-95 duration-100 p-4 space-y-3">
            {/* Header */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div
                  className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                    pendingActionConfirmation.confirmVariant === 'emerald'
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-amber-100 text-amber-700'
                  }`}
                >
                  <pendingActionConfirmation.icon className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 leading-tight">
                    {pendingActionConfirmation.title}
                  </h3>
                  <span className="font-mono text-[10px] text-slate-500">
                    {pendingActionConfirmation.row.requestId}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPendingActionConfirmation(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-md hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Message */}
            <p className="text-xs text-slate-600 leading-relaxed font-normal">
              {pendingActionConfirmation.description}
            </p>

            {/* Assessed Value (Only for Final Acceptance if present) */}
            {pendingActionConfirmation.actionType === 'final_acceptance' &&
              pendingActionConfirmation.row.fairMarketValue &&
              pendingActionConfirmation.row.fairMarketValue > 0 && (
                <div className="flex items-center justify-between text-xs bg-slate-50 border border-slate-200 px-2.5 py-1.5 rounded-lg text-slate-600">
                  <span className="text-[11px] text-slate-500">Fair Market Value:</span>
                  <span className="font-mono font-bold text-slate-900 text-xs">
                    ₹{pendingActionConfirmation.row.fairMarketValue.toLocaleString('en-IN')}
                  </span>
                </div>
              )}

            {/* Restriction warning if branch not allowed */}
            {pendingActionConfirmation.isRestricted && (
              <div className="p-2 bg-rose-50 border border-rose-200 rounded-lg text-[11px] text-rose-800 font-medium flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                <span>{pendingActionConfirmation.restrictionMessage || `Restricted to branch ${activeBranchName}.`}</span>
              </div>
            )}

            {/* Actions Footer */}
            <div className="pt-1 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingActionConfirmation(null)}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={pendingActionConfirmation.isRestricted}
                onClick={() => {
                  if (pendingActionConfirmation.isRestricted) return;
                  const proceed = pendingActionConfirmation.onProceed;
                  setPendingActionConfirmation(null);
                  proceed();
                }}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold text-white shadow-2xs transition-all cursor-pointer ${
                  pendingActionConfirmation.isRestricted
                    ? 'opacity-50 cursor-not-allowed bg-slate-400'
                    : pendingActionConfirmation.confirmVariant === 'emerald'
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : 'bg-amber-600 hover:bg-amber-700'
                }`}
              >
                {pendingActionConfirmation.confirmText}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Validation Alert Popup Modal */}
      {validationAlertPopup && (
        <div
          id="modal-validation-alert-popup"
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
                id="btn-dismiss-validation-alert"
                onClick={() => setValidationAlertPopup(null)}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-lg shadow-2xs transition-colors cursor-pointer"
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
