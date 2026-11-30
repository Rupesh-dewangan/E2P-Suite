import React, { useState, useMemo } from 'react';
import {
  ClipboardList,
  Calendar,
  Clock,
  CheckCircle2,
  AlertCircle,
  Search,
  Eye,
  MessageSquare,
  FileCheck,
  Layers,
  MapPin,
  Building2,
  Receipt,
  Plus,
  Trash2,
  Send,
  X,
  CreditCard,
  AlertTriangle,
  FileSpreadsheet,
  CheckSquare,
  Square,
  Sparkles,
  ChevronRight,
  ShieldCheck,
  Lock,
  RotateCcw,
  Pencil,
  Check,
  Printer,
  Download,
  FileText,
  Filter,
  LayoutDashboard,
  ChevronDown,
  SlidersHorizontal,
  ArrowUpDown,
  Phone,
  Building,
  User,
  ArrowRight,
  ClipboardCheck,
  Route,
  MoreVertical,
  Copy,
} from 'lucide-react';
import {
  ValuationApplication,
  UserProfile,
  VendorAssignment,
  BillingInvoice,
  BillingInvoiceExtraCharge,
  BillingBatchItem,
  ParentVendor,
  BankBranch,
  CollateralEntry,
  QueryThread,
  ApplicationDocument,
  AgencyAgreement,
  ExtraChargeMaster,
  ServiceTierMaster,
  InitiationCodeMaster,
} from '../../types';
import {
  matchVendorTariffRate,
  checkVendorAgreementTariffEligibility,
} from '../../utils/tariffHelpers';
import {
  isAgencyRequestClosed,
  getAssignmentRequestId,
  deduplicateVendorAssignments,
} from '../../utils/statusHelpers';
import { BillingReportModal } from '../Billing/BillingReportModal';
import { VendorCaseDetailModal } from './VendorCaseDetailModal';
import { VendorRequestDetailPage } from './VendorRequestDetailPage';
import { AgencyRequestJourneyModal } from '../Modals/AgencyRequestJourneyModal';
import { VendorDashboardView, AgencyQueueStageFilter } from './VendorDashboardView';
import {
  downloadBillingInvoicePdf,
  openBillingInvoicePrintWindow,
  openCityBillingStatementPrintWindow,
  downloadCityBillingStatementPdf,
} from '../../utils/generateBillingInvoicePdf';
import { INITIAL_INITIATION_CODE_MASTERS } from '../../data/mockData';
import {
  BillingRbacMatrixState,
  RbacMatrixState,
  hasBillingPermission,
  hasOperationalPermission,
} from '../../utils/rbac';
import {
  generateStandardInvoiceNumber,
  formatBillingCycleLabel,
  syncInvoiceNumberMonth,
  isStandardInvoiceNumber,
} from '../../utils/invoiceNumber';

/**
 * Extracts assigned branch city for an application and collateral
 */
export function extractAssignedBranchCity(
  app: ValuationApplication,
  col?: CollateralEntry
): string {
  const rawBranchName = app.serviceBranchName || app.branchName || app.loan?.branchName || '';
  if (rawBranchName) {
    const cityNameCandidate = rawBranchName.split('-')[0]?.trim();
    if (cityNameCandidate && cityNameCandidate.length >= 3) {
      return cityNameCandidate;
    }
  }

  if (col?.city && col.city.trim()) {
    return col.city.trim();
  }
  if (app.collateral?.city && app.collateral.city.trim()) {
    return app.collateral.city.trim();
  }

  return 'Raipur';
}

function getInitiationDateTimeParts(
  asg: VendorAssignment,
  app: ValuationApplication,
  requestId: string
): { date: string; time: string } {
  const milestoneTs = asg.journeyMilestones?.find((m) => m.stage === 'INITIATED')?.timestamp;
  const auditTs = (app.auditLogs || []).find(
    (l) =>
      (requestId && l.details?.includes(requestId)) ||
      l.action?.toLowerCase().includes('assign') ||
      l.action?.toLowerCase().includes('initiat')
  )?.timestamp;

  const candidates = [asg.assignedDate, milestoneTs, auditTs, app.createdAt].filter(
    (v): v is string => Boolean(v && v.trim() && v.trim() !== 'Today')
  );

  const raw = candidates.find((c) => /:\d{2}/.test(c)) || candidates[0] || '';
  if (!raw) return { date: '—', time: '' };

  if (/^\d{4}-\d{2}-\d{2}$/.test(raw.trim())) {
    const [y, m, d] = raw.trim().split('-').map(Number);
    const dt = new Date(y, (m || 1) - 1, d || 1);
    return {
      date: dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
      time: '',
    };
  }

  const dmyMatch = raw.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:,\s*(.*))?$/);
  if (dmyMatch) {
    const day = Number(dmyMatch[1]);
    const month = Number(dmyMatch[2]);
    const year = Number(dmyMatch[3]);
    const dt = new Date(year, month - 1, day);
    const timePart = (dmyMatch[4] || '').replace(/:\d{2}(?=\s*(?:am|pm|$))/i, '').trim();
    return {
      date: dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
      time: timePart,
    };
  }

  const parsed = new Date(raw);
  if (!Number.isNaN(parsed.getTime())) {
    const hasTime = /:\d{2}/.test(raw);
    return {
      date: parsed.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
      time: hasTime
        ? parsed.toLocaleTimeString('en-IN', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: true,
          })
        : '',
    };
  }

  const parts = raw.split(',').map((p) => p.trim()).filter(Boolean);
  return {
    date: parts[0] || raw,
    time: parts.slice(1).join(', '),
  };
}

function formatShortVisitDate(val?: string): string {
  if (!val || !val.trim()) return '';
  const trimmed = val.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const [y, m, d] = trimmed.split('-').map(Number);
    return new Date(y, (m || 1) - 1, d || 1).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }
  const dmyMatch = trimmed.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:,\s*.*)?$/);
  if (dmyMatch) {
    const day = Number(dmyMatch[1]);
    const month = Number(dmyMatch[2]);
    const year = Number(dmyMatch[3]);
    return new Date(year, month - 1, day).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }
  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }
  return trimmed;
}

const LEGACY_INITIATION_NAMES: Record<string, string> = {
  NEW: 'New Valuation',
  INITIAL: 'New Valuation',
  SUBSEQUENT: 'Subsequent Valuation',
  SUBSEQUENT_REVISIT: 'Subsequent Valuation',
  DESKTOP: 'Desktop Valuation',
  REVALUATION: 'Periodic Revaluation',
  ADDITIONAL_VALUATION: 'Additional Valuation',
  PARTIAL_DISBURSEMENT: 'Partial Disbursement',
  TRANCHE: 'Tranche Inspection',
  VETTING: 'Technical Vetting',
};

function resolveInitiationTypeName(
  rawCode: string,
  masters: InitiationCodeMaster[] = []
): string {
  const clean = (rawCode || 'NEW').trim();
  const matched =
    masters.find((ic) => ic.code?.toLowerCase() === clean.toLowerCase()) ||
    INITIAL_INITIATION_CODE_MASTERS.find(
      (ic) => ic.code?.toLowerCase() === clean.toLowerCase()
    );
  if (matched?.name || matched?.codeName) {
    return matched.name || matched.codeName || clean;
  }
  const upper = clean.toUpperCase();
  if (LEGACY_INITIATION_NAMES[upper]) {
    return LEGACY_INITIATION_NAMES[upper];
  }
  return clean;
}

export interface VendorMandateRequest {
  requestKey: string;
  requestId: string;
  application: ValuationApplication;
  assignment: VendorAssignment;
  collateral: CollateralEntry;
  collateralId: string;
  assignedBranchCity: string;
  branchName: string;
  branchCode: string;
  isDual: boolean;
  status: string;
  isClosed: boolean;
  isCancelled: boolean;
  openRaisedQuery?: QueryThread;
  revertedQuery?: QueryThread;
}

interface VendorPortalViewProps {
  currentUser: UserProfile;
  applications: ValuationApplication[];
  invoices?: BillingInvoice[];
  empanelledVendors?: ParentVendor[];
  branches?: BankBranch[];
  agencyAgreements?: AgencyAgreement[];
  extraChargeMasters?: ExtraChargeMaster[];
  serviceTiers?: ServiceTierMaster[];
  initiationCodes?: InitiationCodeMaster[];
  mode?: 'dashboard' | 'queue';
  onSelectApplication: (app: ValuationApplication) => void;
  onOpenVendorAction: (
    app: ValuationApplication,
    actionType: 'ACKNOWLEDGE' | 'SCHEDULE_INSPECTION' | 'SUBMIT_VALUATION',
    assignmentId?: string,
    collateralId?: string
  ) => void;
  onOpenQueryModal: (app: ValuationApplication) => void;
  onResolveQuery?: (appId: string, queryId: string, remarks?: string) => void;
  onSubmitInvoice?: (invoice: BillingInvoice) => void;
  onDeleteInvoice?: (invoiceId: string) => void;
  onReplyInvoiceQuery?: (invoiceId: string, queryId: string, message: string) => void;
  onPreviewDoc?: (doc: ApplicationDocument) => void;
  onNavigateToQueue?: (stageFilter?: AgencyQueueStageFilter) => void;
  onNavigateToBilling?: (
    tab: 'UNBILLED' | 'INVOICES',
    statusFilter?: 'ALL' | 'DRAFT_GENERATED' | 'SUBMITTED_BY_VENDOR' | 'SETTLED' | 'DISPUTED'
  ) => void;
  initialFilter?: string;
  resetKey?: number;
  rbacMatrix?: RbacMatrixState;
  billingRbacMatrix?: BillingRbacMatrixState;
}

export const VendorPortalView: React.FC<VendorPortalViewProps> = ({
  currentUser,
  applications,
  invoices = [],
  empanelledVendors = [],
  branches = [],
  agencyAgreements = [],
  extraChargeMasters = [],
  serviceTiers = [],
  initiationCodes = [],
  mode = 'dashboard',
  onSelectApplication,
  onOpenVendorAction,
  onOpenQueryModal,
  onResolveQuery,
  onSubmitInvoice,
  onDeleteInvoice,
  onReplyInvoiceQuery,
  onPreviewDoc,
  onNavigateToQueue,
  onNavigateToBilling,
  initialFilter = 'ALL',
  resetKey = 0,
  rbacMatrix,
  billingRbacMatrix,
}) => {
  const canAckTask = hasOperationalPermission(currentUser, 'ackTask', rbacMatrix);
  const canQueryWorkspace = hasOperationalPermission(currentUser, 'queryWorkspace', rbacMatrix);
  const canGenerateBillingInvoice = hasBillingPermission(currentUser, 'generateInvoice', billingRbacMatrix);
  const canDownloadBillingPdf = hasBillingPermission(currentUser, 'downloadInvoicePdf', billingRbacMatrix);
  const canQueryBillingInvoice = hasBillingPermission(currentUser, 'queryInvoice', billingRbacMatrix);
  const [filterTab, setFilterTab] = useState<
    | 'UNBILLED'
    | 'ACTIONABLE'
    | 'ASSIGNED'
    | 'ACKNOWLEDGED'
    | 'QUERY_RAISED'
    | 'INSPECTION_SCHEDULED'
    | 'REOPENED'
    | 'REPORT_SUBMITTED'
    | 'INVOICES'
    | 'ALL'
  >((initialFilter as any) || 'ALL');

  React.useEffect(() => {
    if (initialFilter) {
      setFilterTab(initialFilter as any);
    }
  }, [initialFilter]);
  const [searchQuery, setSearchQuery] = useState('');

  // Queue mode dropdown filters (Valuation Queue mode)
  const [queueCityFilter, setQueueCityFilter] = useState<string>('ALL');
  const [queuePropertyFilter, setQueuePropertyFilter] = useState<string>('ALL');
  const [queueSortBy, setQueueSortBy] = useState<'SLA' | 'NEWEST' | 'OLDEST' | 'CUSTOMER'>('SLA');

  // Dedicated Separate Window: Case Access Detail for Vendors (fallback)
  const [selectedCaseDetail, setSelectedCaseDetail] = useState<{
    app: ValuationApplication;
    collateralId?: string;
    assignmentId?: string;
  } | null>(null);

  // Full-Page Complete Request Detail state (clicking Request ID or Application ID)
  const [selectedRequestDetail, setSelectedRequestDetail] = useState<{
    app: ValuationApplication;
    requestId: string;
    assignmentId?: string;
    collateralId?: string;
    initiationDateTimeLabel?: string;
  } | null>(null);

  React.useEffect(() => {
    setSelectedRequestDetail(null);
  }, [resetKey, mode]);

  // Dedicated Request Journey Tracker state
  const [selectedJourneyTarget, setSelectedJourneyTarget] = useState<{
    assignment: VendorAssignment;
    app: ValuationApplication;
    col?: CollateralEntry;
  } | null>(null);

  // Unbilled Invoicing Selection State (tracked by mandate requestKey)
  const [selectedUnbilledRequestKeys, setSelectedUnbilledRequestKeys] = useState<string[]>([]);
  const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState(false);
  const [vendorInvoiceNumber, setVendorInvoiceNumber] = useState('');
  const [vendorBillingMonth, setVendorBillingMonth] = useState(() => formatBillingCycleLabel(new Date()));

  // Branch City filter state for unbilled desk
  const [unbilledCityFilter, setUnbilledCityFilter] = useState<string>('ALL');
  // Branch City filter state for submitted invoices desk
  const [invoiceCityFilter, setInvoiceCityFilter] = useState<string>('ALL');
  // State for opening full-screen / printable Billing Report Modal
  const [viewingReportInvoice, setViewingReportInvoice] = useState<BillingInvoice | null>(null);

  // Application/Request-level other charges state for invoice generation: { [requestKey]: BillingInvoiceExtraCharge[] }
  const [appExtraCharges, setAppExtraCharges] = useState<Record<string, BillingInvoiceExtraCharge[]>>({});
  // Application/Request-level manual discount state: { [requestKey]: number }
  const [appDiscounts, setAppDiscounts] = useState<Record<string, number>>({});
  // Application/Request-level manual base fee overrides: { [requestKey]: number }
  const [appManualBaseFees, setAppManualBaseFees] = useState<Record<string, number>>({});

  // Other charge temporary input state (linked with Agency Agreement Master)
  const [selectedMasterChargeType, setSelectedMasterChargeType] = useState<string>('CUSTOM');
  const [extraHeading, setExtraHeading] = useState('');
  const [extraAmount, setExtraAmount] = useState<number | ''>('');
  const [extraDesc, setExtraDesc] = useState('');
  const [activeExtraKey, setActiveExtraKey] = useState<string | null>(null);

  // Invoices Desk Status & Search Filters
  const [invoiceStatusFilter, setInvoiceStatusFilter] = useState<'ALL' | 'DRAFT' | 'SUBMITTED' | 'SETTLED' | 'DISPUTED'>('ALL');
  const [invoiceSearchQuery, setInvoiceSearchQuery] = useState('');

  // Draft Invoice Editing State (Allows addition/deletion of request IDs & changing charges)
  const [editingDraftInvoice, setEditingDraftInvoice] = useState<BillingInvoice | null>(null);
  const [draftBatchItems, setDraftBatchItems] = useState<BillingBatchItem[]>([]);
  const [selectedDraftReqKeyToAdd, setSelectedDraftReqKeyToAdd] = useState<string>('');
  const [draftItemExtraDrawerKey, setDraftItemExtraDrawerKey] = useState<string | null>(null);
  const [draftItemMasterChargeType, setDraftItemMasterChargeType] = useState<string>('CUSTOM');
  const [draftItemExtraHeading, setDraftItemExtraHeading] = useState('');
  const [draftItemExtraAmount, setDraftItemExtraAmount] = useState<number | ''>('');
  const [draftItemExtraDesc, setDraftItemExtraDesc] = useState('');

  // Query Resolution & Resubmission Modal State for Disputed Invoices
  const [selectedDisputedInvoice, setSelectedDisputedInvoice] = useState<BillingInvoice | null>(null);
  const [discrepancyReplyMessage, setDiscrepancyReplyMessage] = useState('');
  const [disputedBaseFee, setDisputedBaseFee] = useState<number>(0);
  const [disputedExtraCharges, setDisputedExtraCharges] = useState<BillingInvoiceExtraCharge[]>([]);
  const [disputedInvoiceNumber, setDisputedInvoiceNumber] = useState('');
  const [newDisputedExtraHeading, setNewDisputedExtraHeading] = useState('');
  const [newDisputedExtraAmount, setNewDisputedExtraAmount] = useState<number | ''>('');
  const [newDisputedExtraDesc, setNewDisputedExtraDesc] = useState('');

  // Floating fixed-position More Actions menus (rendered outside overflow-x-auto)
  const [openActionMenu, setOpenActionMenu] = useState<{
    req: VendorMandateRequest;
    top: number;
    left: number;
    openUpward: boolean;
  } | null>(null);
  const [openInvoiceMenu, setOpenInvoiceMenu] = useState<{
    inv: BillingInvoice;
    top: number;
    left: number;
    openUpward: boolean;
  } | null>(null);

  const handleOpenDisputedModal = (inv: BillingInvoice) => {
    setSelectedDisputedInvoice(inv);
    setDisputedBaseFee(inv.baseFee || 0);
    setDisputedExtraCharges([...(inv.extraCharges || [])]);
    const standardizedDisputedNo = isStandardInvoiceNumber(inv.invoiceNumber)
      ? inv.invoiceNumber
      : syncInvoiceNumberMonth(
          inv.invoiceNumber || inv.invoiceId,
          inv.billingCycle || inv.billingPeriod || inv.generatedDate || formatBillingCycleLabel(new Date()),
          currentAgency?.agencyType,
          currentAgency?.agencyTypeName,
          currentAgency?.agencyName || inv.agencyName
        );
    setDisputedInvoiceNumber(standardizedDisputedNo);
    setDiscrepancyReplyMessage(inv.vendorRemarks || '');
    setNewDisputedExtraHeading('');
    setNewDisputedExtraAmount('');
    setNewDisputedExtraDesc('');
  };

  const handleResubmitDisputedInvoice = () => {
    if (!selectedDisputedInvoice) return;
    const base = Number(disputedBaseFee) || 0;
    const extraSum = disputedExtraCharges.reduce((acc, c) => acc + (Number(c.amount) || 0), 0);
    const subTotal = base + extraSum;
    const gstRate = selectedDisputedInvoice.gstRatePercent || 18;
    const gstAmount = Math.round(subTotal * (gstRate / 100));
    const totalAmount = subTotal + gstAmount;

    const revisedInvoice: BillingInvoice = {
      ...selectedDisputedInvoice,
      invoiceNumber: disputedInvoiceNumber || selectedDisputedInvoice.invoiceNumber,
      baseFee: base,
      extraCharges: disputedExtraCharges,
      subTotal,
      gstAmount,
      totalAmount,
      vendorRemarks: discrepancyReplyMessage,
      status: 'SUBMITTED_BY_VENDOR',
      submittedDate: new Date().toLocaleString('en-IN'),
      bankValidationRemarks: undefined,
    };

    if (onSubmitInvoice) {
      onSubmitInvoice(revisedInvoice);
    }
    setSelectedDisputedInvoice(null);
  };

  const safeApps = applications || [];

  // Identify current vendor agency (strict match without falling back to unrelated agency)
  const currentAgency = useMemo(() => {
    const userPId = (currentUser.parentVendorId || '').trim().toUpperCase();
    const userAgency = (currentUser.agencyName || '').trim().toLowerCase();
    const userEmail = (currentUser.email || '').trim().toLowerCase();

    return (
      empanelledVendors.find((v) => {
        if (userPId && v.parentVendorId?.trim().toUpperCase() === userPId) return true;
        if (userAgency && v.agencyName?.trim().toLowerCase() === userAgency) return true;
        if (currentUser.id && v.userId === currentUser.id) return true;
        if (userEmail && v.primaryEmail?.trim().toLowerCase() === userEmail) return true;
        return (v.childAccounts || []).some(
          (ch) =>
            (currentUser.vendorChildId && ch.id === currentUser.vendorChildId) ||
            (currentUser.id && ch.id === currentUser.id) ||
            (userEmail && ch.email?.trim().toLowerCase() === userEmail)
        );
      }) || null
    );
  }, [empanelledVendors, currentUser]);

  // All Agency Agreements belonging specifically to this agency
  const myAgencyAgreements = useMemo(() => {
    if (!agencyAgreements || agencyAgreements.length === 0) return [];
    const userPId = (currentUser.parentVendorId || currentAgency?.parentVendorId || '').trim().toUpperCase();
    const userAgency = (currentUser.agencyName || currentAgency?.agencyName || '').trim().toLowerCase();
    return agencyAgreements.filter((agr) => {
      if (
        userPId &&
        (agr.parentVendorId?.trim().toUpperCase() === userPId ||
          agr.linkedVendorId?.trim().toUpperCase() === userPId)
      ) {
        return true;
      }
      if (userAgency && agr.agencyName?.trim().toLowerCase() === userAgency) {
        return true;
      }
      return false;
    });
  }, [agencyAgreements, currentUser, currentAgency]);

  // Primary Agency Agreement linked to this agency (prefer active/expiring contract over expired)
  const currentAgencyAgreement = useMemo(() => {
    return (
      myAgencyAgreements.find((a) => {
        const s = (a.status || '').toUpperCase();
        return s !== 'EXPIRED' && s !== 'INACTIVE' && s !== 'SUSPENDED';
      }) ||
      myAgencyAgreements[0] ||
      null
    );
  }, [myAgencyAgreements]);

  // Master other charges available for selection (from agency agreement Div 6 + extraChargeMasters)
  const availableOtherCharges = useMemo(() => {
    const list: { heading: string; defaultAmount: number; description: string; chargeType: string }[] = [];
    const seenHeadings = new Set<string>();

    const addCharge = (item: { heading: string; defaultAmount: number; description: string; chargeType: string }) => {
      const norm = (item.heading || '').trim().toLowerCase();
      if (norm && !seenHeadings.has(norm)) {
        seenHeadings.add(norm);
        list.push(item);
      }
    };

    // 1. From current Agency Agreement's other charge section (Div 6: extraCharges)
    if (currentAgencyAgreement?.extraCharges && currentAgencyAgreement.extraCharges.length > 0) {
      currentAgencyAgreement.extraCharges
        .filter((ec) => ec.status !== 'Inactive' && ec.isActive !== false)
        .forEach((ec) => {
          addCharge({
            heading: ec.notes || (ec.chargeType === 'OGL' ? 'Out of Geo Limit (OGL) Charge' : `${ec.chargeType} Additional Charge`),
            defaultAmount: ec.charge || 0,
            description: ec.notes ? `Agreed Rate: ₹${ec.charge} (${ec.notes})` : `Agreement Defined ${ec.chargeType} Charge`,
            chargeType: ec.chargeType,
          });
        });
    }

    // 2. From extraChargeMasters
    if (extraChargeMasters && extraChargeMasters.length > 0) {
      extraChargeMasters
        .filter((m) => m.isActive !== false)
        .forEach((m) => {
          addCharge({
            heading: m.chargeName,
            defaultAmount: m.defaultAmount || 0,
            description: m.description || `${m.chargeCode} master rate`,
            chargeType: m.chargeCode,
          });
        });
    }

    if (list.length === 0) {
      addCharge({ heading: 'Municipal Search & Records Search', defaultAmount: 1200, description: 'Town planning & registry search archives', chargeType: 'MUNICIPAL' });
      addCharge({ heading: 'Layout Demarcation Fee', defaultAmount: 1500, description: 'Plot boundary and surveyor verification', chargeType: 'SURVEY' });
      addCharge({ heading: 'Urgent Assessment Surcharge', defaultAmount: 2000, description: 'Accelerated 24h appraisal turnaround', chargeType: 'URGENCY' });
    }

    return list;
  }, [currentAgencyAgreement, extraChargeMasters]);

  // Set of already billed application/mandate IDs for this vendor (excluding cancelled invoices)
  const myBilledKeySet = useMemo(() => {
    const set = new Set<string>();
    invoices.forEach((inv) => {
      if (inv.status === 'CANCELLED') return;
      const isMyInvoice =
        Boolean(currentUser.parentVendorId && inv.parentVendorId === currentUser.parentVendorId) ||
        Boolean(currentUser.agencyName && inv.agencyName?.toLowerCase() === currentUser.agencyName.toLowerCase());

      if (isMyInvoice) {
        if (inv.requestId) {
          set.add(inv.requestId);
        }
        if (inv.batchItems && inv.batchItems.length > 0) {
          inv.batchItems.forEach((bi) => {
            if (bi.requestId) set.add(bi.requestId);
            if (bi.assignmentId) set.add(bi.assignmentId);
            if (bi.appId && bi.collateralId) {
              set.add(`${bi.appId}-${bi.collateralId}`);
            } else if (bi.appId) {
              set.add(bi.appId);
            }
          });
        } else if (inv.items && inv.items.length > 0) {
          inv.items.forEach((it) => {
            if (it.requestId) set.add(it.requestId);
            if (it.assignmentId) set.add(it.assignmentId);
            if (it.appId && it.collateralId) {
              set.add(`${it.appId}-${it.collateralId}`);
            } else if (it.appId) {
              set.add(it.appId);
            }
          });
        } else if (inv.appId) {
          if (inv.collateralId) {
            set.add(`${inv.appId}-${inv.collateralId}`);
          } else if (!inv.requestId) {
            set.add(inv.appId);
          }
        }
      }
    });
    return set;
  }, [invoices, currentUser]);

  // Strict Vendor Isolation Helper: Guarantees that in multi-agency / dual valuations,
  // each agency ONLY sees the valuation request specifically assigned to them!
  const isAssignmentForCurrentVendor = (
    v: VendorAssignment,
    user: UserProfile
  ): boolean => {
    if (!v || !user) return false;

    const userPId = (user.parentVendorId || (user as any).vendorId || '').trim().toUpperCase();
    const vPId = (v.parentVendorId || (v as any).vendorId || '').trim().toUpperCase();

    // 1. Authoritative check: If parentVendorId or vendorId matches on both sides
    if (userPId && vPId && (userPId === vPId || userPId.includes(vPId) || vPId.includes(userPId))) {
      return true;
    }

    // 2. Direct match on user ID vs assignment's vendor fields
    const rawUserId = (user.id || '').trim().toUpperCase();
    const cleanUserId = rawUserId.replace(/^USR-VEND-/, '').replace(/^USR-/, '');
    const cleanVPId = vPId.replace(/^USR-VEND-/, '').replace(/^USR-/, '');
    if (
      (rawUserId && (rawUserId === vPId || rawUserId === (v.vendorChildId || '').trim().toUpperCase())) ||
      (cleanUserId && cleanVPId && (cleanUserId === cleanVPId || cleanVPId.includes(cleanUserId) || cleanUserId.includes(cleanVPId)))
    ) {
      return true;
    }

    // 3. Direct match on child valuer account
    if (user.vendorChildId && v.vendorChildId) {
      if (user.vendorChildId.trim().toUpperCase() === v.vendorChildId.trim().toUpperCase()) {
        return true;
      }
    }

    // 4. Direct match on valuer email (e.g., yeshwant@gmail.com)
    const userEmail = (user.email || '').trim().toLowerCase();
    const valuerEmail = (v.valuerEmail || (v as any).email || '').trim().toLowerCase();
    if (userEmail && valuerEmail && userEmail === valuerEmail) {
      return true;
    }

    // 5. Fallback on agency name (case-insensitive & substring match)
    const userAgency = (user.agencyName || user.name || '').trim().toLowerCase();
    const vAgency = (v.agencyName || v.vendorName || '').trim().toLowerCase();

    if (
      userAgency &&
      userAgency !== 'valuation agency' &&
      userAgency !== 'pending allocation' &&
      userAgency !== 'empanelled valuer agency'
    ) {
      if (
        vAgency &&
        (vAgency === userAgency ||
          vAgency.includes(userAgency) ||
          userAgency.includes(vAgency) ||
          (userAgency.includes('cbre') && vAgency.includes('cbre')) ||
          (userAgency.includes('knight frank') && vAgency.includes('knight frank')) ||
          (userAgency.includes('shah') && vAgency.includes('shah')) ||
          (userAgency.includes('apex') && vAgency.includes('apex')) ||
          (userAgency.includes('colliers') && vAgency.includes('colliers')) ||
          (userAgency.includes('jll') && vAgency.includes('jll')))
      ) {
        return true;
      }
    }

    // 6. Direct match if the request ID or assignment ID specifically matches this user's assigned scope
    if (
      cleanUserId &&
      ((v.requestId && v.requestId.toUpperCase().includes(cleanUserId)) ||
        (v.assignmentId && v.assignmentId.toUpperCase().includes(cleanUserId)))
    ) {
      return true;
    }

    return false;
  };

  // Requirement 3: If there are two different collaterals and request assigned to same vendor,
  // each collateral mandate must be treated as a SEPARATE request!
  const vendorMandateRequests = useMemo<VendorMandateRequest[]>(() => {
    const list: VendorMandateRequest[] = [];
    const seenKeys = new Set<string>();

    safeApps.forEach((app) => {
      const primaryColId = app.collateralId || 'COL-001';
      const rawColls: CollateralEntry[] =
        app.collateralsList && app.collateralsList.length > 0
          ? app.collateralsList
          : app.collaterals && app.collaterals.length > 0
          ? app.collaterals
          : [
              {
                collateralId: primaryColId,
                collateralNumber: app.collateralNumber || primaryColId,
                propertyType: app.collateral?.propertyType || 'Residential Apartment',
                propertyAddress: app.collateral?.propertyAddress || '',
                city: app.collateral?.city || '',
                carpetAreaSqFt: app.collateral?.carpetAreaSqFt,
                builtUpAreaSqFt: app.collateral?.builtUpAreaSqFt,
                financials: app.collateral?.financials,
                assignedVendors: app.assignedVendors || (app.vendor ? [app.vendor] : []),
                status: 'ACTIVE',
                isCancelled: false,
              },
            ];

      rawColls.forEach((col, idx) => {
        const cId = col.collateralId || (idx === 0 ? primaryColId : `COL-00${idx + 1}`);

        // Extract assignments belonging to this collateral from col.assignedVendors, app.assignedVendors, and app.vendor
        const rawColVendors = Array.isArray(col.assignedVendors) ? col.assignedVendors : [];
        const rawAppVendors = (app.assignedVendors || []).filter(
          (v) => v.collateralId === cId || (!v.collateralId && idx === 0)
        );
        const singleVendor = app.vendor && (app.vendor.collateralId === cId || (!app.vendor.collateralId && idx === 0) || !app.assignedVendors || app.assignedVendors.length === 0)
          ? [app.vendor]
          : [];
        const colVendors: VendorAssignment[] = deduplicateVendorAssignments([
          ...rawColVendors,
          ...rawAppVendors,
          ...singleVendor,
        ]);

        // Filter strictly for this vendor agency (never leak other agencies' dual mandates)
        const myAssignments = colVendors.filter((v) =>
          isAssignmentForCurrentVendor(v, currentUser)
        );

        myAssignments.forEach((asg, asgIdx) => {
          const uniqueKey = `${app.id}-${asg.requestId || asg.assignmentId || `${cId}-${asgIdx}`}`;
          if (!seenKeys.has(uniqueKey)) {
            seenKeys.add(uniqueKey);

            // Sync with latest app.assignedVendors record if present
            const latestAppAsg = (app.assignedVendors || []).find(
              (a) =>
                (asg.requestId && a.requestId && a.requestId === asg.requestId) ||
                (asg.assignmentId && a.assignmentId === asg.assignmentId)
            );

            const effectiveAsg: VendorAssignment = {
              ...asg,
              ...(latestAppAsg || {}),
              collateralId: cId,
            };

            const agencyVendorId = currentUser?.parentVendorId || effectiveAsg.parentVendorId;
            const queriesForThisMandate = (app.queries || []).filter((q) => {
              const isForThisAgency =
                !q.targetVendorId ||
                q.targetVendorId === 'ALL' ||
                q.targetVendorId === agencyVendorId ||
                q.vendorId === agencyVendorId ||
                q.raisingVendorId === agencyVendorId;
              const isForThisCol = !q.collateralId || q.collateralId === 'ALL' || q.collateralId === cId;
              const isNotReopenArtifact = !q.id?.startsWith('QRY-REOPEN') && !q.subject?.includes('[Reopened]');
              return isForThisAgency && isForThisCol && isNotReopenArtifact;
            });

            const revertedQuery = queriesForThisMandate.find((q) => q.status === 'Query Reverted');
            const openRaisedQuery = queriesForThisMandate.find(
              (q) =>
                q.status === 'Query Raised' ||
                (q.status === 'Open' &&
                  (q.raisingVendorId === agencyVendorId ||
                    q.vendorId === agencyVendorId ||
                    q.targetVendorId === agencyVendorId ||
                    q.raisedByRole?.toLowerCase().includes('valuer') ||
                    q.raisedByRole?.toLowerCase().includes('agency')))
            );

            const isClosed = isAgencyRequestClosed(effectiveAsg);
            const isCancelled =
              effectiveAsg.vendorStatus === 'Cancelled' ||
              (effectiveAsg as any).isCancelled ||
              col.isCancelled ||
              col.status === 'CANCELLED';

            const bCity = extractAssignedBranchCity(app, col);
            const bName =
              app.serviceBranchName ||
              app.branchName ||
              app.loan?.branchName ||
              `${bCity} - Main Branch`;
            const bCode =
              app.serviceBranchCode ||
              app.branchCode ||
              app.loan?.branchCode ||
              `${bCity.slice(0, 3).toUpperCase()}-MN`;

            const mandateReqId = getAssignmentRequestId(effectiveAsg, app.id, asgIdx);

            list.push({
              requestKey: uniqueKey,
              requestId: mandateReqId,
              application: app,
              assignment: { ...effectiveAsg, requestId: mandateReqId },
              collateral: {
                ...col,
                collateralId: cId,
                collateralNumber: col.collateralNumber || cId,
                propertyType: col.propertyType || app.collateral?.propertyType || 'Residential Apartment',
                propertyAddress: col.propertyAddress || app.collateral?.propertyAddress || '',
                city: col.city || app.collateral?.city || '',
              },
              collateralId: cId,
              assignedBranchCity: bCity,
              branchName: bName,
              branchCode: bCode,
              isDual: rawColls.length > 1 || (app.assignedVendors || []).length > 1,
              status: effectiveAsg.vendorStatus || 'Assigned',
              isClosed,
              isCancelled,
              openRaisedQuery,
              revertedQuery,
            });
          }
        });
      });

      // Fallback: If no collateral matched, check application.assignedVendors
      if (list.filter((r) => r.application.id === app.id).length === 0) {
        const assigned = app.assignedVendors || (app.vendor ? [app.vendor] : []);
        const myAssignments = assigned.filter((v) =>
          isAssignmentForCurrentVendor(v, currentUser)
        );

        myAssignments.forEach((asg, asgIdx) => {
          const cId = asg.collateralId || primaryColId;
          const uniqueKey = `${app.id}-${asg.assignmentId || `${cId}-${asgIdx}`}`;
          if (!seenKeys.has(uniqueKey)) {
            seenKeys.add(uniqueKey);
            const isClosed = isAgencyRequestClosed(asg);
            const isCancelled = asg.vendorStatus === 'Cancelled' || (asg as any).isCancelled;

            const bCity = extractAssignedBranchCity(app, undefined);
            const bName =
              app.serviceBranchName ||
              app.branchName ||
              app.loan?.branchName ||
              `${bCity} - Main Branch`;
            const bCode =
              app.serviceBranchCode ||
              app.branchCode ||
              app.loan?.branchCode ||
              `${bCity.slice(0, 3).toUpperCase()}-MN`;

            const fallbackReqId = getAssignmentRequestId(asg, app.id, asgIdx);

            list.push({
              requestKey: uniqueKey,
              requestId: fallbackReqId,
              application: app,
              assignment: { ...asg, requestId: fallbackReqId, collateralId: cId },
              collateral: {
                collateralId: cId,
                collateralNumber: app.collateralNumber || cId,
                propertyType: (app.collateral?.propertyType || 'Residential Apartment') as any,
                propertyAddress: app.collateral?.propertyAddress || '',
                city: app.collateral?.city || '',
                financials: app.collateral?.financials,
                assignedVendors: [asg],
              },
              collateralId: cId,
              assignedBranchCity: bCity,
              branchName: bName,
              branchCode: bCode,
              isDual: assigned.length > 1,
              status: asg.vendorStatus || 'Assigned',
              isClosed,
              isCancelled,
            });
          }
        });
      }
    });

    return list;
  }, [safeApps, currentUser]);

  const isReopenedRequest = (r: VendorMandateRequest) => {
    const asg = r.assignment;
    if (r.isCancelled) return false;
    // An actively reopened request has isReopened or revisionStatus === 'Reopened'
    const isActivelyReopened = Boolean(
      asg.isReopened ||
      asg.revisionStatus === 'Reopened' ||
      asg.vendorStatus === 'Reopened' ||
      asg.vendorStatus === 'Revision Requested' ||
      (asg.vendorStatus === 'In Progress' && ((asg.revisionCount || 0) > 0 || Boolean(asg.reopenDetails)))
    );

    if (!isActivelyReopened) return false;

    // Once revised report is submitted or accepted, it is NO LONGER pending in reopen queue
    if (
      Boolean((asg as any).reopenResolved) ||
      asg.revisionStatus === 'Submitted' ||
      asg.revisionStatus === 'Closed' ||
      asg.vendorStatus === 'Report Submitted' ||
      asg.vendorStatus === 'Accepted' ||
      asg.vendorStatus === 'Valuation Accepted' ||
      asg.isAccepted ||
      asg.isValuationAccepted
    ) {
      return false;
    }

    return true;
  };

  // Helper to calculate rate from applicable charge matrix (APF vs NON-APF)
  const getApplicableMatrixCharge = (app: ValuationApplication, col?: CollateralEntry) => {
    const effectiveCollateral = col
      ? ({ ...(app.collateral || {}), ...col } as any)
      : app.collateral;

    const { rate: matchedRate, category, isMatch } = matchVendorTariffRate(currentAgency, {
      ...app,
      collateral: effectiveCollateral,
    });

    if (matchedRate) {
      return {
        rate: matchedRate.agreedBaseFee,
        tierName: `${category} Tariff - ${matchedRate.propertyType}`,
        isMatrixApplied: isMatch,
      };
    }

    const fee = currentAgency?.baseFee || 7500;
    return {
      rate: fee,
      tierName: `${category} Standard Base Rate`,
      isMatrixApplied: false,
    };
  };

  // Requirement 1: Base tariff linked strictly from Agency Agreement Master based on service tier and initiation code
  const getApplicableBaseTariff = (
    app: ValuationApplication,
    col?: CollateralEntry,
    asg?: VendorAssignment
  ) => {
    const rawTierCode = (
      col?.serviceTierCode ||
      asg?.serviceTierCode ||
      app.serviceTierCode ||
      ''
    ).trim();

    const matchedTierMaster = serviceTiers?.find(
      (st) =>
        (rawTierCode && st.tierCode?.toLowerCase() === rawTierCode.toLowerCase()) ||
        (col?.serviceTierName && st.tierName?.toLowerCase() === col.serviceTierName.trim().toLowerCase())
    );

    const rawTier = (
      col?.serviceTierName ||
      matchedTierMaster?.tierName ||
      asg?.serviceTierName ||
      app.serviceTierName ||
      rawTierCode ||
      'Residential'
    ).trim();

    const rawInitiation = (
      asg?.initiationCode ||
      app.initiationCode ||
      app.requestType ||
      'NEW'
    ).trim();

    const matchedInit = initiationCodes.find(
      (i) =>
        i.code.toUpperCase() === rawInitiation.toUpperCase() ||
        i.name.toUpperCase() === rawInitiation.toUpperCase()
    );
    const serviceType =
      matchedInit?.name ||
      matchedInit?.serviceType ||
      (rawInitiation.toUpperCase().includes('SUB')
        ? 'Subsequent'
        : rawInitiation.toUpperCase().includes('DESK')
        ? 'Desktop'
        : 'New');

    const effectiveVendorId =
      currentAgency?.parentVendorId ||
      asg?.parentVendorId ||
      currentUser.parentVendorId ||
      '';

    if (effectiveVendorId && (rawTierCode || rawTier)) {
      const eligibility = checkVendorAgreementTariffEligibility(
        effectiveVendorId,
        rawTierCode,
        rawTier,
        rawInitiation,
        myAgencyAgreements.length > 0 ? myAgencyAgreements : agencyAgreements,
        serviceTiers,
        initiationCodes,
        currentAgency ? [currentAgency, ...empanelledVendors] : empanelledVendors
      );

      if (eligibility.isEligible && typeof eligibility.tariffAmount === 'number' && eligibility.tariffAmount > 0) {
        const matchedTierLabel = eligibility.matchedTariff?.serviceTier || eligibility.serviceTierName;
        const matchedTypeLabel = eligibility.matchedTariff?.serviceType || eligibility.serviceType;
        return {
          rate: eligibility.tariffAmount,
          tierName: `${matchedTierLabel} • ${matchedTypeLabel} (Master Tariff)`,
          serviceTier: matchedTierLabel,
          serviceType: matchedTypeLabel,
          isAgreementApplied: true,
        };
      }
    }

    // Fallback to stamped assignment fee or matrix calculation (without bleeding across unrelated agencies)
    if (typeof asg?.vendorFee === 'number' && asg.vendorFee > 0) {
      return {
        rate: asg.vendorFee,
        tierName: `${rawTier} • ${serviceType} (Agreed Mandate Fee)`,
        serviceTier: rawTier,
        serviceType,
        isAgreementApplied: true,
      };
    }

    const fallback = getApplicableMatrixCharge(app, col);
    return {
      rate: fallback.rate,
      tierName: `${rawTier} • ${serviceType} (Standard Tariff)`,
      serviceTier: rawTier,
      serviceType,
      isAgreementApplied: false,
    };
  };

  // Unbilled Closed Mandate Requests (Report completed by this vendor, not yet billed)
  const unbilledClosedRequests = useMemo(() => {
    return vendorMandateRequests.filter((req) => {
      const isReportDone =
        req.isClosed ||
        req.assignment.vendorStatus === 'Report Submitted' ||
        req.application.currentStage === 'BANK_REVIEW' ||
        req.application.currentStage === 'FINAL_ACCEPTANCE' ||
        req.application.currentStage === 'COMPLETED';

      const isBilled =
        myBilledKeySet.has(req.requestId) ||
        myBilledKeySet.has(req.application.id) ||
        myBilledKeySet.has(`${req.application.id}-${req.collateralId}`) ||
        myBilledKeySet.has(req.assignment.assignmentId);

      return isReportDone && !req.isCancelled && !isBilled;
    });
  }, [vendorMandateRequests, myBilledKeySet]);

  // Vendor's Invoices
  const myInvoices = useMemo(() => {
    return invoices.filter(
      (inv) =>
        Boolean(currentUser.parentVendorId && inv.parentVendorId === currentUser.parentVendorId) ||
        Boolean(currentUser.agencyName && inv.agencyName?.toLowerCase() === currentUser.agencyName.toLowerCase())
    );
  }, [invoices, currentUser]);

  // Distinct Assigned Branch Cities represented in submitted invoices
  const invoiceCities = useMemo(() => {
    const cityMap = new Map<string, number>();
    myInvoices.forEach((inv) => {
      const c = inv.branchCity || inv.assignedBranchCity || 'Raipur';
      cityMap.set(c, (cityMap.get(c) || 0) + 1);
    });
    return Array.from(cityMap.entries()).map(([cityName, count]) => ({
      cityName,
      count,
    }));
  }, [myInvoices]);

  // Invoices filtered by selected branch city, status & search query
  const displayedInvoices = useMemo(() => {
    let list = myInvoices;
    if (invoiceCityFilter !== 'ALL') {
      list = list.filter(
        (inv) =>
          (inv.branchCity || inv.assignedBranchCity || 'Raipur').toLowerCase() ===
          invoiceCityFilter.toLowerCase()
      );
    }
    if (invoiceStatusFilter !== 'ALL') {
      if (invoiceStatusFilter === 'DRAFT') {
        list = list.filter((inv) => inv.status === 'DRAFT_GENERATED');
      } else if (invoiceStatusFilter === 'SUBMITTED') {
        list = list.filter((inv) => inv.status === 'SUBMITTED_BY_VENDOR');
      } else if (invoiceStatusFilter === 'SETTLED') {
        list = list.filter((inv) => inv.status === 'SETTLED');
      } else if (invoiceStatusFilter === 'DISPUTED') {
        list = list.filter((inv) => inv.status === 'DISPUTED');
      }
    }
    const q = invoiceSearchQuery.trim().toLowerCase();
    if (q) {
      list = list.filter((inv) => {
        const matchInvoice =
          (inv.invoiceNumber || '').toLowerCase().includes(q) ||
          (inv.invoiceId || '').toLowerCase().includes(q) ||
          (inv.branchName || '').toLowerCase().includes(q) ||
          (inv.branchCity || inv.assignedBranchCity || '').toLowerCase().includes(q) ||
          (inv.status || '').toLowerCase().includes(q);
        const matchBatch = (inv.batchItems || []).some(
          (b) =>
            (b.appId || '').toLowerCase().includes(q) ||
            (b.customerName || '').toLowerCase().includes(q)
        );
        return matchInvoice || matchBatch;
      });
    }
    return list;
  }, [myInvoices, invoiceCityFilter, invoiceStatusFilter, invoiceSearchQuery]);

  // Helper for normalized Queries Pending predicate (identical to Dashboard stage)
  const isQueryPendingRequest = (r: VendorMandateRequest) =>
    !isReopenedRequest(r) &&
    !r.isClosed &&
    !r.isCancelled &&
    (Boolean(r.openRaisedQuery) ||
      Boolean(r.revertedQuery) ||
      r.assignment.vendorStatus === 'Query Raised' ||
      r.assignment.vendorStatus === 'Query Reverted');

  // Cities mapped to this agency (from ParentVendor mappedBranchCodes, child user mapped branches, AgencyAgreement serviceBranchCodes/Names, and active mandates)
  const mappedAgencyCities = useMemo(() => {
    const citySet = new Set<string>();
    const branchCityLookup = new Map<string, string>();
    const branchNameLookup = new Map<string, string>();

    (branches || []).forEach((b) => {
      if (b.branchCode && b.city) {
        branchCityLookup.set(b.branchCode.trim().toUpperCase(), b.city.trim());
      }
      if (b.branchName && b.city) {
        branchNameLookup.set(b.branchName.trim().toLowerCase(), b.city.trim());
      }
    });

    const addBranchCodeOrName = (code?: string, name?: string) => {
      if (code) {
        const city = branchCityLookup.get(code.trim().toUpperCase());
        if (city) {
          citySet.add(city);
          return;
        }
      }
      if (name) {
        const byFullName = branchNameLookup.get(name.trim().toLowerCase());
        if (byFullName) {
          citySet.add(byFullName);
          return;
        }
        const prefix = name.split('-')[0]?.trim();
        if (prefix && prefix.length >= 3) {
          citySet.add(prefix);
        }
      }
    };

    // 1. Check if currentUser is a child valuer with branch scope
    const matchingChild = (currentAgency?.childAccounts || []).find(
      (ch) =>
        (currentUser.vendorChildId && ch.id === currentUser.vendorChildId) ||
        (currentUser.id && ch.id === currentUser.id) ||
        (currentUser.email && ch.email?.toLowerCase() === currentUser.email.toLowerCase())
    );
    const childCodes = [
      ...((currentUser as any).mappedBranchCodes || []),
      ...((currentUser as any).mappedBranchCode ? [(currentUser as any).mappedBranchCode] : []),
      ...(matchingChild?.mappedBranchCodes || []),
      ...(matchingChild?.mappedBranchCode ? [matchingChild.mappedBranchCode] : []),
    ];
    const childNames = [
      ...(matchingChild?.mappedBranchNames || []),
      ...(matchingChild?.mappedBranchName ? [matchingChild.mappedBranchName] : []),
    ];

    if (currentUser.role === 'VENDOR_FIELD_VALUER' && (childCodes.length > 0 || childNames.length > 0)) {
      childCodes.forEach((c, idx) => addBranchCodeOrName(c, childNames[idx]));
      childNames.forEach((n) => addBranchCodeOrName(undefined, n));
    } else {
      // 2. Agency Parent mapped branches
      (currentAgency?.mappedBranchCodes || []).forEach((code) => addBranchCodeOrName(code));

      // 3. Linked Agency Agreements' service branches
      myAgencyAgreements.forEach((agr) => {
        (agr.serviceBranchCodes || []).forEach((code, idx) =>
          addBranchCodeOrName(code, agr.serviceBranchNames?.[idx])
        );
        (agr.serviceBranchNames || []).forEach((name) => addBranchCodeOrName(undefined, name));
      });
    }

    // 4. Union with cities of any mandates already assigned to this agency
    vendorMandateRequests.forEach((r) => {
      if (!r.isCancelled) {
        const c = (r.assignedBranchCity || r.collateral.city || '').trim();
        if (c) citySet.add(c);
      }
    });

    // 5. Final fallback to agency HQ city if no branches were mapped anywhere
    if (citySet.size === 0 && currentAgency?.city?.trim()) {
      citySet.add(currentAgency.city.trim());
    }

    return Array.from(citySet).sort();
  }, [branches, currentAgency, currentUser, myAgencyAgreements, vendorMandateRequests]);

  // Available Branch Cities with mandate counts for Valuation Queue dropdown
  const availableQueueCities = useMemo(() => {
    const countMap = new Map<string, number>();
    vendorMandateRequests.forEach((r) => {
      if (r.isCancelled) return;
      const c = (r.assignedBranchCity || r.collateral.city || '').trim();
      if (c) {
        const matchedKey = mappedAgencyCities.find((mc) => mc.toLowerCase() === c.toLowerCase()) || c;
        countMap.set(matchedKey, (countMap.get(matchedKey) || 0) + 1);
      }
    });
    return mappedAgencyCities.map((cityName) => ({
      cityName,
      count: countMap.get(cityName) || 0,
    }));
  }, [mappedAgencyCities, vendorMandateRequests]);

  // Filtered requests based on active tab and queue filters
  const filteredRequests = useMemo(() => {
    const q = (searchQuery || '').toLowerCase().trim();

    const result = vendorMandateRequests.filter((req) => {
      if (req.isCancelled && filterTab !== 'ALL') return false;

      const app = req.application;
      const col = req.collateral;
      const asg = req.assignment;

      const rawCode = (asg.initiationCode || app.initiationCode || app.requestType || 'NEW').trim();
      const initTypeName = resolveInitiationTypeName(rawCode, initiationCodes);

      const matchesSearch =
        !q ||
        (app.id || '').toLowerCase().includes(q) ||
        (req.requestId || '').toLowerCase().includes(q) ||
        (asg.requestId || '').toLowerCase().includes(q) ||
        (req.requestKey || '').toLowerCase().includes(q) ||
        (req.collateralId || '').toLowerCase().includes(q) ||
        (asg.assignmentId || '').toLowerCase().includes(q) ||
        rawCode.toLowerCase().includes(q) ||
        initTypeName.toLowerCase().includes(q) ||
        (app.customer?.name || '').toLowerCase().includes(q) ||
        (col.city || '').toLowerCase().includes(q) ||
        (col.propertyAddress || '').toLowerCase().includes(q) ||
        (col.propertyType || '').toLowerCase().includes(q);

      if (!matchesSearch) return false;

      // City dropdown filter in queue mode
      if (mode === 'queue' && queueCityFilter !== 'ALL') {
        const c = req.assignedBranchCity || col.city || 'Raipur';
        if (c.toLowerCase() !== queueCityFilter.toLowerCase()) return false;
      }

      // Property type dropdown filter in queue mode
      if (mode === 'queue' && queuePropertyFilter !== 'ALL') {
        if ((col.propertyType || '').toLowerCase() !== queuePropertyFilter.toLowerCase()) return false;
      }

      if (filterTab === 'UNBILLED') {
        const isReportDone =
          req.isClosed ||
          asg.vendorStatus === 'Report Submitted' ||
          app.currentStage === 'BANK_REVIEW' ||
          app.currentStage === 'FINAL_ACCEPTANCE' ||
          app.currentStage === 'COMPLETED';
        const isBilled =
          myBilledKeySet.has(app.id) ||
          myBilledKeySet.has(`${app.id}-${req.collateralId}`) ||
          myBilledKeySet.has(asg.assignmentId);
        return isReportDone && !req.isCancelled && !isBilled;
      }

      if (filterTab === 'QUERY_RAISED') {
        return isQueryPendingRequest(req);
      }

      if (filterTab === 'ASSIGNED') {
        return (
          !isReopenedRequest(req) &&
          !req.isClosed &&
          !req.isCancelled &&
          !isQueryPendingRequest(req) &&
          asg.vendorStatus === 'Assigned'
        );
      }

      if (filterTab === 'ACKNOWLEDGED') {
        return (
          !isReopenedRequest(req) &&
          !req.isClosed &&
          !req.isCancelled &&
          !isQueryPendingRequest(req) &&
          (asg.vendorStatus === 'Acknowledged' ||
            asg.vendorStatus === 'Query Resolved' ||
            asg.vendorStatus === 'In Progress')
        );
      }

      if (filterTab === 'INSPECTION_SCHEDULED') {
        return (
          !isReopenedRequest(req) &&
          !req.isClosed &&
          !req.isCancelled &&
          !isQueryPendingRequest(req) &&
          asg.vendorStatus === 'Site Inspection Scheduled'
        );
      }

      if (filterTab === 'REOPENED') {
        return isReopenedRequest(req);
      }

      if (filterTab === 'REPORT_SUBMITTED') {
        if (isReopenedRequest(req) || req.isCancelled) return false;
        return req.isClosed || asg.vendorStatus === 'Report Submitted' || asg.vendorStatus === 'Report Resubmitted';
      }

      return !req.isCancelled;
    });

    if (mode === 'queue') {
      result.sort((a, b) => {
        if (queueSortBy === 'CUSTOMER') {
          return (a.application.customer?.name || '').localeCompare(b.application.customer?.name || '');
        }
        if (queueSortBy === 'NEWEST') {
          return (b.application.createdAt || '').localeCompare(a.application.createdAt || '');
        }
        if (queueSortBy === 'OLDEST') {
          return (a.application.createdAt || '').localeCompare(b.application.createdAt || '');
        }
        // SLA urgent default: unacknowledged Assigned first, then pending inspection
        if (a.assignment.vendorStatus === 'Assigned' && b.assignment.vendorStatus !== 'Assigned') return -1;
        if (b.assignment.vendorStatus === 'Assigned' && a.assignment.vendorStatus !== 'Assigned') return 1;
        return 0;
      });
    }

    return result;
  }, [
    vendorMandateRequests,
    filterTab,
    searchQuery,
    myBilledKeySet,
    mode,
    queueCityFilter,
    queuePropertyFilter,
    queueSortBy,
  ]);

  // Available Assigned Branch Cities with unbilled counts
  const unbilledCities = useMemo(() => {
    const cityMap = new Map<string, number>();
    unbilledClosedRequests.forEach((req) => {
      const c = req.assignedBranchCity || 'Raipur';
      cityMap.set(c, (cityMap.get(c) || 0) + 1);
    });
    return Array.from(cityMap.entries()).map(([cityName, count]) => ({
      cityName,
      count,
    }));
  }, [unbilledClosedRequests]);

  // City-filtered unbilled requests for the unbilled desk
  const displayedUnbilledRequests = useMemo(() => {
    if (unbilledCityFilter === 'ALL') return unbilledClosedRequests;
    return unbilledClosedRequests.filter(
      (r) => (r.assignedBranchCity || 'Raipur').toLowerCase() === unbilledCityFilter.toLowerCase()
    );
  }, [unbilledClosedRequests, unbilledCityFilter]);

  // Selection helpers for unbilled cases
  const handleToggleSelectUnbilled = (reqKey: string) => {
    setSelectedUnbilledRequestKeys((prev) =>
      prev.includes(reqKey) ? prev.filter((id) => id !== reqKey) : [...prev, reqKey]
    );
  };

  const handleSelectAllUnbilled = () => {
    const targetList = displayedUnbilledRequests;
    const targetKeys = targetList.map((r) => r.requestKey);
    const allSelected = targetKeys.length > 0 && targetKeys.every((k) => selectedUnbilledRequestKeys.includes(k));

    if (allSelected) {
      setSelectedUnbilledRequestKeys((prev) => prev.filter((id) => !targetKeys.includes(id)));
    } else {
      setSelectedUnbilledRequestKeys((prev) => Array.from(new Set([...prev, ...targetKeys])));
    }
  };

  const handleSelectAllForCity = (cityName?: string) => {
    const targetList = cityName && cityName !== 'ALL'
      ? unbilledClosedRequests.filter((r) => (r.assignedBranchCity || 'Raipur').toLowerCase() === cityName.toLowerCase())
      : displayedUnbilledRequests;

    const targetKeys = targetList.map((r) => r.requestKey);
    const allSelected = targetKeys.length > 0 && targetKeys.every((k) => selectedUnbilledRequestKeys.includes(k));

    if (allSelected) {
      setSelectedUnbilledRequestKeys((prev) => prev.filter((k) => !targetKeys.includes(k)));
    } else {
      setSelectedUnbilledRequestKeys((prev) => Array.from(new Set([...prev, ...targetKeys])));
    }
  };

  // Selected mandate requests for invoice generation
  const selectedRequestsForBilling = useMemo(() => {
    return unbilledClosedRequests.filter((r) => selectedUnbilledRequestKeys.includes(r.requestKey));
  }, [unbilledClosedRequests, selectedUnbilledRequestKeys]);

  // Distinct cities represented in the current selection
  const selectedCities = useMemo(() => {
    const cities = new Set<string>();
    selectedRequestsForBilling.forEach((r) => {
      cities.add(r.assignedBranchCity || 'Raipur');
    });
    return Array.from(cities);
  }, [selectedRequestsForBilling]);

  // Invoice calculations with Agreement Master Base Tariff, Other Charges, and Discount
  const invoiceCalculations = useMemo(() => {
    let totalBase = 0;
    let totalExtra = 0;
    let totalDiscount = 0;

    selectedRequestsForBilling.forEach((req) => {
      const tariff = getApplicableBaseTariff(req.application, req.collateral, req.assignment);
      const baseFee = appManualBaseFees[req.requestKey] !== undefined ? appManualBaseFees[req.requestKey] : tariff.rate;
      totalBase += baseFee;

      const extras = appExtraCharges[req.requestKey] || appExtraCharges[req.application.id] || [];
      const appExtraSum = extras.reduce((acc, curr) => acc + (curr.amount || 0), 0);
      totalExtra += appExtraSum;

      const discount = appDiscounts[req.requestKey] || 0;
      totalDiscount += discount;
    });

    const subTotal = Math.max(0, totalBase + totalExtra - totalDiscount);
    const gstAmount = Math.round(subTotal * 0.18);
    const grandTotal = subTotal + gstAmount;

    return {
      totalBase,
      totalExtra,
      totalDiscount,
      subTotal,
      gstAmount,
      grandTotal,
    };
  }, [selectedRequestsForBilling, appExtraCharges, appDiscounts, appManualBaseFees, currentAgencyAgreement, initiationCodes]);

  // Add other charge to a specific mandate request (linked with Agreement other charge master)
  const handleAddAppExtraCharge = (reqKey: string) => {
    if (!extraHeading.trim() || extraAmount === '' || Number(extraAmount) <= 0) return;

    const newCharge: BillingInvoiceExtraCharge = {
      id: `CHG-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      heading: extraHeading.trim(),
      amount: Number(extraAmount),
      description: extraDesc.trim() || 'Agreement defined other charge',
    };

    setAppExtraCharges((prev) => ({
      ...prev,
      [reqKey]: [...(prev[reqKey] || []), newCharge],
    }));

    setExtraHeading('');
    setExtraAmount('');
    setExtraDesc('');
    setSelectedMasterChargeType('CUSTOM');
    setActiveExtraKey(null);
  };

  const handleRemoveAppExtraCharge = (reqKey: string, chargeId: string) => {
    setAppExtraCharges((prev) => ({
      ...prev,
      [reqKey]: (prev[reqKey] || []).filter((c) => c.id !== chargeId),
    }));
  };

  // Helper to prepare standard invoice metadata before opening Generate Invoice Modal
  const handleOpenGenerateInvoiceModal = (overridePrimaryReq?: VendorMandateRequest) => {
    const primary = overridePrimaryReq || selectedRequestsForBilling[0];
    const cycleSource =
      primary?.assignment.valuationAssessment?.submittedAt ||
      primary?.assignment.reportSubmittedDate ||
      new Date();
    const billingLabel = formatBillingCycleLabel(cycleSource);
    const stdInvNo = generateStandardInvoiceNumber({
      agencyType: currentAgency?.agencyType,
      agencyTypeName: currentAgency?.agencyTypeName,
      agencyName: currentUser.agencyName || currentAgency?.agencyName,
      billingMonthOrDate: billingLabel,
      existingInvoices: invoices,
    });
    setVendorBillingMonth(billingLabel);
    setVendorInvoiceNumber(stdInvNo);
    setIsInvoiceModalOpen(true);
  };

  // Submit invoice to bank OR save as Draft Invoice (Requirement 4)
  const handleConfirmSubmitInvoice = (isDraft: boolean = false) => {
    if (!onSubmitInvoice || selectedRequestsForBilling.length === 0) return;

    const isBatch = selectedRequestsForBilling.length > 1;
    const invId = `INV-VEN-${Date.now().toString().slice(-6)}`;

    const primaryReq = selectedRequestsForBilling[0];
    const targetCity =
      unbilledCityFilter !== 'ALL'
        ? unbilledCityFilter
        : primaryReq.assignedBranchCity || 'Raipur';
    const cityCode = targetCity.slice(0, 3).toUpperCase();
    const billingLabel =
      (isInvoiceModalOpen && vendorBillingMonth.trim()) ||
      formatBillingCycleLabel(
        primaryReq.assignment.valuationAssessment?.submittedAt ||
          primaryReq.assignment.reportSubmittedDate ||
          new Date()
      );
    const invNo =
      isInvoiceModalOpen && vendorInvoiceNumber.trim()
        ? vendorInvoiceNumber.trim()
        : generateStandardInvoiceNumber({
            agencyType: currentAgency?.agencyType,
            agencyTypeName: currentAgency?.agencyTypeName,
            agencyName: currentUser.agencyName || currentAgency?.agencyName,
            billingMonthOrDate: billingLabel,
            existingInvoices: invoices,
          });

    const primaryTariff = getApplicableBaseTariff(primaryReq.application, primaryReq.collateral, primaryReq.assignment);

    // Aggregate other charges
    const allExtras: BillingInvoiceExtraCharge[] = [];
    selectedRequestsForBilling.forEach((req) => {
      const extras = appExtraCharges[req.requestKey] || appExtraCharges[req.application.id] || [];
      extras.forEach((ex) => {
        allExtras.push({
          ...ex,
          heading: `${req.application.id} [${req.collateralId}]: ${ex.heading}`,
        });
      });
    });

    const batchItems: BillingBatchItem[] = selectedRequestsForBilling.map((req) => {
      const tariff = getApplicableBaseTariff(req.application, req.collateral, req.assignment);
      const baseFee = appManualBaseFees[req.requestKey] !== undefined ? appManualBaseFees[req.requestKey] : tariff.rate;
      const extras = appExtraCharges[req.requestKey] || appExtraCharges[req.application.id] || [];
      const appExtraSum = extras.reduce((acc, curr) => acc + (curr.amount || 0), 0);
      const discount = appDiscounts[req.requestKey] || 0;
      const appSubTotal = Math.max(0, baseFee + appExtraSum - discount);
      const appGst = Math.round(appSubTotal * 0.18);

      return {
        appId: req.application.id,
        collateralId: req.collateralId,
        collateralNumber: req.collateral?.collateralNumber || req.collateralId,
        customerName: req.application.customer?.name || 'Customer',
        propertyType: req.collateral?.propertyType || req.application.collateral?.propertyType || 'Residential Apartment',
        propertyAddress: req.collateral?.propertyAddress || req.application.collateral?.propertyAddress || 'Site Location',
        branchName: req.branchName || `${targetCity} Branch`,
        branchCode: req.branchCode || `${cityCode}-MN`,
        branchCity: req.assignedBranchCity || targetCity,
        baseFee: baseFee,
        agreedBaseFee: baseFee,
        rateCardApplied: tariff.tierName,
        extraCharges: extras,
        discount: discount,
        subTotal: appSubTotal,
        gstAmount: appGst,
        totalAmount: appSubTotal + appGst,
        reportSubmissionDate: req.assignment.valuationAssessment?.submittedAt || req.assignment.reportSubmittedDate || 'Recent',
        initiationPurpose:
          req.application.initiationPurpose ||
          req.application.reappraisalReason ||
          (req.application.requestType === 'SUBSEQUENT' ? 'Subsequent Tranche Disbursement' : 'Initial Valuation for Loan Sanction'),
        requestType: req.application.requestType || 'INITIAL',
        trancheNumber:
          req.application.trancheNumber ||
          (req.application.requestType === 'SUBSEQUENT' ? 'Tranche #2' : 'Tranche #1 (Initial Sanction)'),
      };
    });

    const newInvoice: BillingInvoice = {
      invoiceId: invId,
      invoiceNumber: invNo,
      invoiceType: isBatch ? 'BATCH_MONTHLY' : 'SINGLE',
      billingCycle: billingLabel,
      billingPeriod: billingLabel,
      appId: primaryReq.application.id,
      collateralId: primaryReq.collateralId,
      branchCity: targetCity,
      assignedBranchCity: targetCity,
      initiationPurpose: isBatch
        ? `Consolidated ${targetCity} Branch Mandates Batch`
        : primaryReq.application.initiationPurpose ||
          primaryReq.application.reappraisalReason ||
          (primaryReq.application.requestType === 'SUBSEQUENT'
            ? 'Subsequent Tranche Disbursement'
            : 'Initial Valuation for Loan Sanction'),
      requestType: isBatch ? 'INITIAL' : primaryReq.application.requestType || 'INITIAL',
      trancheNumber: isBatch
        ? undefined
        : primaryReq.application.trancheNumber ||
          (primaryReq.application.requestType === 'SUBSEQUENT' ? 'Tranche #2' : 'Tranche #1 (Initial Sanction)'),
      parentVendorId: currentUser.parentVendorId || 'PVEN-CBRE-01',
      vendorName: currentUser.agencyName || 'Empanelled Valuation Agency',
      agencyName: currentUser.agencyName || 'Empanelled Valuation Agency',
      valuerName: currentUser.name,
      propertyType: isBatch ? `Multiple Properties (${targetCity} Jurisdiction)` : primaryReq.collateral?.propertyType || 'Residential',
      customerName: isBatch ? `${selectedRequestsForBilling.length} Borrower Mandates (${targetCity})` : primaryReq.application.customer?.name || 'Customer',
      branchName: primaryReq.branchName || `${targetCity} - Main Branch`,
      branchCode: primaryReq.branchCode || `${cityCode}-MN`,
      baseFee: invoiceCalculations.totalBase,
      rateCardApplied: isBatch ? `Agreement Tariff Master Grid - ${targetCity} Branch` : primaryTariff.tierName,
      extraCharges: allExtras,
      discount: invoiceCalculations.totalDiscount,
      subTotal: invoiceCalculations.subTotal,
      gstRatePercent: 18,
      gstAmount: invoiceCalculations.gstAmount,
      totalAmount: invoiceCalculations.grandTotal,
      status: isDraft ? 'DRAFT_GENERATED' : 'SUBMITTED_BY_VENDOR',
      generatedDate: new Date().toLocaleString('en-IN'),
      submittedDate: isDraft ? undefined : new Date().toLocaleString('en-IN'),
      dueDate: new Date(Date.now() + 15 * 24 * 3600 * 1000).toISOString().split('T')[0],
      batchItems: isBatch ? batchItems : undefined,
      accountDetails: {
        bankName: currentAgency?.agencyName?.includes('JLL') ? 'HDFC Bank Ltd' : 'ICICI Bank Ltd',
        accountNumber: '502000' + Date.now().toString().slice(-8),
        ifscCode: 'HDFC0000053',
        panNumber: 'AAACC' + Date.now().toString().slice(-4) + 'F',
        gstin: '29AAACC' + Date.now().toString().slice(-4) + 'F1Z5',
      },
    };

    onSubmitInvoice(newInvoice);
    setIsInvoiceModalOpen(false);
    setSelectedUnbilledRequestKeys([]);
    setAppExtraCharges({});
    setAppDiscounts({});
    setFilterTab('INVOICES');
    if (isDraft) {
      setInvoiceStatusFilter('DRAFT');
    } else {
      setInvoiceStatusFilter('ALL');
      // Prompt with printable report & PDF download for submitted invoices
      setViewingReportInvoice(newInvoice);
    }
  };

  // Draft Invoice Editing Handlers (Requirement 4)
  const handleOpenEditDraftModal = (inv: BillingInvoice) => {
    setEditingDraftInvoice(inv);
    if (inv.batchItems && inv.batchItems.length > 0) {
      setDraftBatchItems(JSON.parse(JSON.stringify(inv.batchItems)));
    } else {
      setDraftBatchItems([
        {
          appId: inv.appId || 'APP-UNKNOWN',
          collateralId: inv.collateralId || 'COL-001',
          collateralNumber: inv.collateralId || 'COL-001',
          customerName: inv.customerName || 'Customer',
          propertyType: inv.propertyType || 'Residential Property',
          propertyAddress: 'Jurisdiction Site Location',
          branchName: inv.branchName || 'Main Branch',
          branchCode: inv.branchCode || 'BR-01',
          branchCity: inv.branchCity || inv.assignedBranchCity || 'Raipur',
          baseFee: inv.baseFee || 0,
          agreedBaseFee: inv.baseFee || 0,
          rateCardApplied: inv.rateCardApplied || 'Agreement Tariff Rate',
          extraCharges: inv.extraCharges || [],
          discount: inv.discount || 0,
          subTotal: inv.subTotal || 0,
          gstAmount: inv.gstAmount || 0,
          totalAmount: inv.totalAmount || 0,
        },
      ]);
    }
    setSelectedDraftReqKeyToAdd('');
    setDraftItemExtraDrawerKey(null);
  };

  const availableUnbilledForDraft = useMemo(() => {
    if (!editingDraftInvoice) return [];
    return unbilledClosedRequests.filter((r) => {
      return !draftBatchItems.some(
        (item) => item.appId === r.application.id && item.collateralId === r.collateralId
      );
    });
  }, [editingDraftInvoice, unbilledClosedRequests, draftBatchItems]);

  const handleAddRequestToDraft = (reqKey: string) => {
    const req = unbilledClosedRequests.find((r) => r.requestKey === reqKey);
    if (!req) return;

    const tariff = getApplicableBaseTariff(req.application, req.collateral, req.assignment);
    const extras = appExtraCharges[req.requestKey] || [];
    const discount = appDiscounts[req.requestKey] || 0;
    const extraSum = extras.reduce((a, b) => a + b.amount, 0);
    const subTotal = Math.max(0, tariff.rate + extraSum - discount);
    const gst = Math.round(subTotal * 0.18);

    const newItem: BillingBatchItem = {
      appId: req.application.id,
      collateralId: req.collateralId,
      collateralNumber: req.collateral?.collateralNumber || req.collateralId,
      customerName: req.application.customer?.name || 'Customer',
      propertyType: req.collateral?.propertyType || req.application.collateral?.propertyType || 'Residential Apartment',
      propertyAddress: req.collateral?.propertyAddress || req.application.collateral?.propertyAddress || 'Site Location',
      branchName: req.branchName || `${req.assignedBranchCity} Branch`,
      branchCode: req.branchCode || 'BR-01',
      branchCity: req.assignedBranchCity || 'Raipur',
      baseFee: tariff.rate,
      agreedBaseFee: tariff.rate,
      rateCardApplied: tariff.tierName,
      extraCharges: extras,
      discount: discount,
      subTotal: subTotal,
      gstAmount: gst,
      totalAmount: subTotal + gst,
      reportSubmissionDate: req.assignment.valuationAssessment?.submittedAt || 'Recent',
      initiationPurpose: req.application.initiationPurpose || 'Valuation for Loan Sanction',
      requestType: req.application.requestType || 'INITIAL',
    };

    setDraftBatchItems((prev) => [...prev, newItem]);
    setSelectedDraftReqKeyToAdd('');
  };

  const handleRemoveItemFromDraft = (index: number) => {
    setDraftBatchItems((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleUpdateDraftItemBaseFee = (index: number, newFee: number) => {
    setDraftBatchItems((prev) => {
      const updated = [...prev];
      const item = { ...updated[index] };
      item.baseFee = Math.max(0, newFee);
      const extraSum = (item.extraCharges || []).reduce((a, b) => a + b.amount, 0);
      const discount = item.discount || 0;
      item.subTotal = Math.max(0, item.baseFee + extraSum - discount);
      item.gstAmount = Math.round(item.subTotal * 0.18);
      item.totalAmount = item.subTotal + item.gstAmount;
      updated[index] = item;
      return updated;
    });
  };

  const handleUpdateDraftItemDiscount = (index: number, newDiscount: number) => {
    setDraftBatchItems((prev) => {
      const updated = [...prev];
      const item = { ...updated[index] };
      item.discount = Math.max(0, newDiscount);
      const extraSum = (item.extraCharges || []).reduce((a, b) => a + b.amount, 0);
      item.subTotal = Math.max(0, item.baseFee + extraSum - item.discount);
      item.gstAmount = Math.round(item.subTotal * 0.18);
      item.totalAmount = item.subTotal + item.gstAmount;
      updated[index] = item;
      return updated;
    });
  };

  const handleAddOtherChargeToDraftItem = (index: number, heading: string, amount: number, desc: string) => {
    if (!heading.trim() || amount <= 0) return;
    const newCharge: BillingInvoiceExtraCharge = {
      id: `CHG-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      heading: heading.trim(),
      amount: amount,
      description: desc.trim() || 'Agreement defined charge',
    };

    setDraftBatchItems((prev) => {
      const updated = [...prev];
      const item = { ...updated[index] };
      item.extraCharges = [...(item.extraCharges || []), newCharge];
      const extraSum = item.extraCharges.reduce((a, b) => a + b.amount, 0);
      const discount = item.discount || 0;
      item.subTotal = Math.max(0, item.baseFee + extraSum - discount);
      item.gstAmount = Math.round(item.subTotal * 0.18);
      item.totalAmount = item.subTotal + item.gstAmount;
      updated[index] = item;
      return updated;
    });
  };

  const handleRemoveOtherChargeFromDraftItem = (itemIndex: number, chargeId: string) => {
    setDraftBatchItems((prev) => {
      const updated = [...prev];
      const item = { ...updated[itemIndex] };
      item.extraCharges = (item.extraCharges || []).filter((c) => c.id !== chargeId);
      const extraSum = item.extraCharges.reduce((a, b) => a + b.amount, 0);
      const discount = item.discount || 0;
      item.subTotal = Math.max(0, item.baseFee + extraSum - discount);
      item.gstAmount = Math.round(item.subTotal * 0.18);
      item.totalAmount = item.subTotal + item.gstAmount;
      updated[itemIndex] = item;
      return updated;
    });
  };

  const handleSaveOrFinalSubmitDraft = (isFinalSubmit: boolean) => {
    if (!editingDraftInvoice || !onSubmitInvoice) return;
    if (draftBatchItems.length === 0) {
      if (onDeleteInvoice) {
        onDeleteInvoice(editingDraftInvoice.invoiceId);
      }
      setEditingDraftInvoice(null);
      return;
    }

    const totalBase = draftBatchItems.reduce((acc, it) => acc + (it.baseFee || 0), 0);
    const allExtras: BillingInvoiceExtraCharge[] = [];
    draftBatchItems.forEach((it) => {
      (it.extraCharges || []).forEach((ec) => {
        allExtras.push({
          ...ec,
          heading: `${it.appId} [${it.collateralId}]: ${ec.heading}`,
        });
      });
    });
    const totalDiscount = draftBatchItems.reduce((acc, it) => acc + (it.discount || 0), 0);
    const subTotal = Math.max(0, totalBase + allExtras.reduce((a, b) => a + b.amount, 0) - totalDiscount);
    const gstAmount = Math.round(subTotal * 0.18);
    const totalAmount = subTotal + gstAmount;

    const updatedInv: BillingInvoice = {
      ...editingDraftInvoice,
      batchItems: draftBatchItems,
      appId: draftBatchItems[0].appId,
      collateralId: draftBatchItems[0].collateralId,
      customerName: draftBatchItems.length > 1 ? `${draftBatchItems.length} Borrower Mandates` : draftBatchItems[0].customerName,
      propertyType: draftBatchItems.length > 1 ? `Multiple Properties (${editingDraftInvoice.branchCity || 'Branch'})` : draftBatchItems[0].propertyType,
      baseFee: totalBase,
      extraCharges: allExtras,
      discount: totalDiscount,
      subTotal: subTotal,
      gstAmount: gstAmount,
      totalAmount: totalAmount,
      status: isFinalSubmit ? 'SUBMITTED_BY_VENDOR' : 'DRAFT_GENERATED',
      submittedDate: isFinalSubmit ? new Date().toLocaleString('en-IN') : undefined,
    };

    onSubmitInvoice(updatedInv);
    setEditingDraftInvoice(null);
    if (isFinalSubmit) {
      setViewingReportInvoice(updatedInv);
    }
  };

  // Reply to discrepancy query
  const handleSendDiscrepancyReply = (queryId: string) => {
    if (!onReplyInvoiceQuery || !selectedDisputedInvoice || !discrepancyReplyMessage.trim()) return;

    onReplyInvoiceQuery(selectedDisputedInvoice.invoiceId, queryId, discrepancyReplyMessage.trim());
    setDiscrepancyReplyMessage('');
    setSelectedDisputedInvoice(null);
  };

  // Calculate metrics strictly aligned with actual workflow stages
  const activeMandates = vendorMandateRequests.filter((r) => !r.isCancelled);
  const totalAssigned = activeMandates.length;
  const queryRaisedCount = activeMandates.filter(isQueryPendingRequest).length;
  const awaitingAck = activeMandates.filter(
    (r) =>
      !isReopenedRequest(r) &&
      !r.isClosed &&
      !isQueryPendingRequest(r) &&
      r.assignment.vendorStatus === 'Assigned'
  ).length;
  const acknowledgedCount = activeMandates.filter(
    (r) =>
      !isReopenedRequest(r) &&
      !r.isClosed &&
      !isQueryPendingRequest(r) &&
      (r.assignment.vendorStatus === 'Acknowledged' ||
        r.assignment.vendorStatus === 'Query Resolved' ||
        r.assignment.vendorStatus === 'In Progress')
  ).length;
  const siteVisitsCount = activeMandates.filter(
    (r) =>
      !isReopenedRequest(r) &&
      !r.isClosed &&
      !isQueryPendingRequest(r) &&
      r.assignment.vendorStatus === 'Site Inspection Scheduled'
  ).length;
  const reopenedCount = activeMandates.filter(isReopenedRequest).length;
  const completedReports = activeMandates.filter(
    (r) =>
      !isReopenedRequest(r) &&
      (r.isClosed ||
        r.assignment.vendorStatus === 'Report Submitted' ||
        r.assignment.vendorStatus === 'Report Resubmitted')
  ).length;
  const unbilledCount = unbilledClosedRequests.length;

  return (
    <div id="vendor-portal-view" className="p-6 max-w-[1500px] mx-auto space-y-4">
      {/* Expired Agreement Status Banner */}
      {(currentUser.agreementStatus === 'EXPIRED' || currentAgency?.agreementStatus === 'EXPIRED') && (
        <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 text-xs text-rose-950 flex items-start gap-3 shadow-2xs">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div className="space-y-1 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-bold text-sm text-rose-900">
                Agreement Expired ({currentUser.agreementId || currentAgency?.agreementId || 'AGR-EXPIRED'})
              </span>
              <span className="px-2 py-0.5 bg-rose-100 text-rose-800 border border-rose-200 rounded font-bold text-[10px]">
                New Request Assignment Prohibited
              </span>
            </div>
            <p className="text-slate-700">
              Your vendor agreement has expired. New valuation requests cannot be allocated by the bank. However, your account retains full access to review existing queue records, revert queries, and generate and submit invoices for all completed reports.
            </p>
          </div>
        </div>
      )}

      {/* 1. DASHBOARD MODE vs VALUATION QUEUE MODE */}
      {mode === 'dashboard' ? (
        <VendorDashboardView
          currentUser={currentUser}
          mandateRequests={vendorMandateRequests}
          unbilledRequests={unbilledClosedRequests}
          invoices={myInvoices}
          mappedCities={mappedAgencyCities}
          isReopenedRequest={isReopenedRequest}
          rbacMatrix={rbacMatrix}
          billingRbacMatrix={billingRbacMatrix}
          onNavigateToQueue={(stageFilter) => {
            if (onNavigateToQueue) {
              onNavigateToQueue(stageFilter);
            } else if (stageFilter) {
              setFilterTab(stageFilter as any);
            }
          }}
          onNavigateToBilling={(tab, statusFilter) => {
            if (onNavigateToBilling) {
              onNavigateToBilling(tab, statusFilter);
            } else {
              setFilterTab(tab);
              if (tab === 'INVOICES' && statusFilter === 'DRAFT_GENERATED') {
                setInvoiceStatusFilter('DRAFT');
              }
            }
          }}
        />
      ) : selectedRequestDetail ? (
        <VendorRequestDetailPage
          application={
            applications.find((a) => a.id === selectedRequestDetail.app.id) ||
            selectedRequestDetail.app
          }
          currentUser={currentUser}
          requestId={selectedRequestDetail.requestId}
          assignmentId={selectedRequestDetail.assignmentId}
          collateralId={selectedRequestDetail.collateralId}
          initiationCodes={initiationCodes}
          initiationDateTimeLabel={selectedRequestDetail.initiationDateTimeLabel}
          rbacMatrix={rbacMatrix}
          onBack={() => setSelectedRequestDetail(null)}
          onPreviewDoc={onPreviewDoc}
          onOpenVendorAction={onOpenVendorAction}
          onOpenQueryModal={onOpenQueryModal}
        />
      ) : (
        <>
          <div className="space-y-4">
            {/* UNIFIED WORKLIST PAGE HEADER */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h1 className="text-xl font-bold text-slate-900">
                  {filterTab === 'INVOICES'
                    ? 'Agency Invoices & Settlements'
                    : filterTab === 'UNBILLED'
                    ? 'Unbilled Valuation Mandates'
                    : 'Valuation Worklist'}
                </h1>
                <p className="text-xs text-slate-500 mt-0.5">
                  {filterTab === 'INVOICES'
                    ? `${myInvoices.length} generated & submitted invoices · ${currentUser.agencyName}`
                    : filterTab === 'UNBILLED'
                    ? `${unbilledClosedRequests.length} completed mandates ready for city-wise invoicing · ${currentUser.agencyName}`
                    : `Showing ${filteredRequests.length} of ${totalAssigned} assigned mandates`}
                </p>
              </div>
            </div>

            {/* SEARCH & FILTERS (Inline with ValuationListView template) */}
            {filterTab !== 'INVOICES' && filterTab !== 'UNBILLED' && (
              <div className="bg-white p-3 rounded-xl border border-slate-200">
                <div className="flex flex-col md:flex-row items-center gap-3">
                  <div className="relative flex-1 w-full">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      placeholder="Search by request ID, initiation type, application ID, or customer..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pl-9 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-hidden focus:border-blue-500 transition-colors"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
                        title="Clear search"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
                    <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-700">
                      <Filter className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                      <span className="text-slate-500 font-medium">Queue:</span>
                      <select
                        id="queue-actionable-dropdown"
                        value={filterTab}
                        onChange={(e) => setFilterTab(e.target.value as any)}
                        className="bg-transparent font-semibold text-slate-900 focus:outline-hidden cursor-pointer"
                        title="Filter by Actual Workflow Stage"
                      >
                        <option value="ALL">All Stages ({totalAssigned})</option>
                        <option value="ASSIGNED">Assigned ({awaitingAck})</option>
                        <option value="ACKNOWLEDGED">Acknowledged ({acknowledgedCount})</option>
                        <option value="INSPECTION_SCHEDULED">Inspection Scheduled ({siteVisitsCount})</option>
                        <option value="QUERY_RAISED">Queries Pending ({queryRaisedCount})</option>
                        <option value="REOPENED">Reopened ({reopenedCount})</option>
                        <option value="REPORT_SUBMITTED">Report Submitted ({completedReports})</option>
                      </select>
                    </div>

                    <select
                      id="queue-city-filter"
                      value={queueCityFilter}
                      onChange={(e) => setQueueCityFilter(e.target.value)}
                      className="text-xs border border-slate-200 rounded-lg px-2.5 py-2 bg-slate-50 font-medium text-slate-700 focus:outline-hidden cursor-pointer"
                      title="Filter by Agency Mapped City"
                    >
                      <option value="ALL">All Cities ({availableQueueCities.length})</option>
                      {availableQueueCities.map(({ cityName, count }) => (
                        <option key={cityName} value={cityName}>
                          {cityName} ({count})
                        </option>
                      ))}
                    </select>

                    {(filterTab !== 'ALL' || queueCityFilter !== 'ALL' || searchQuery.trim() !== '') && (
                      <button
                        type="button"
                        onClick={() => {
                          setFilterTab('ALL');
                          setQueueCityFilter('ALL');
                          setSearchQuery('');
                        }}
                        className="text-xs font-semibold text-slate-500 hover:text-slate-800 px-2 py-1.5 cursor-pointer"
                      >
                        Reset
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 4. CONTENT ACCORDING TO ACTIVE TAB */}

      {/* 4A. INVOICES & SETTLEMENT TRACKING VIEW */}
      {filterTab === 'INVOICES' ? (
        <div className="space-y-4">
          {/* Unified Search, Filter & Statement Action Card */}
          {myInvoices.length > 0 && (
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-wrap">
                <div className="relative w-full sm:w-72">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="Search invoice #, branch, city, app ID..."
                    value={invoiceSearchQuery}
                    onChange={(e) => setInvoiceSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-8 py-2 text-xs border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-purple-500 bg-slate-50 focus:bg-white transition-colors"
                  />
                  {invoiceSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setInvoiceSearchQuery('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                      title="Clear search"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <Filter className="w-3.5 h-3.5 text-slate-400" />
                  <span className="text-xs text-slate-500 font-medium">Status:</span>
                  <select
                    value={invoiceStatusFilter}
                    onChange={(e) => setInvoiceStatusFilter(e.target.value as any)}
                    className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white text-slate-700 font-semibold focus:outline-hidden focus:ring-1 focus:ring-purple-500 cursor-pointer"
                  >
                    <option value="ALL">All Statuses ({myInvoices.length})</option>
                    <option value="DRAFT">Drafts ({myInvoices.filter((i) => i.status === 'DRAFT_GENERATED').length})</option>
                    <option value="SUBMITTED">Submitted ({myInvoices.filter((i) => i.status === 'SUBMITTED_BY_VENDOR').length})</option>
                    <option value="SETTLED">Settled ({myInvoices.filter((i) => i.status === 'SETTLED').length})</option>
                    <option value="DISPUTED">Disputed ({myInvoices.filter((i) => i.status === 'DISPUTED').length})</option>
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  <span className="text-xs text-slate-500 font-medium">City:</span>
                  <select
                    value={invoiceCityFilter}
                    onChange={(e) => setInvoiceCityFilter(e.target.value)}
                    className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white text-slate-700 font-semibold focus:outline-hidden focus:ring-1 focus:ring-purple-500 cursor-pointer"
                  >
                    <option value="ALL">All Cities ({myInvoices.length})</option>
                    {invoiceCities.map((c) => (
                      <option key={c.cityName} value={c.cityName}>
                        {c.cityName} ({c.count})
                      </option>
                    ))}
                  </select>
                </div>

                {(invoiceCityFilter !== 'ALL' || invoiceStatusFilter !== 'ALL' || invoiceSearchQuery.trim() !== '') && (
                  <button
                    type="button"
                    onClick={() => {
                      setInvoiceCityFilter('ALL');
                      setInvoiceStatusFilter('ALL');
                      setInvoiceSearchQuery('');
                    }}
                    className="text-xs text-slate-500 hover:text-slate-800 underline cursor-pointer"
                  >
                    Reset
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => openCityBillingStatementPrintWindow(invoiceCityFilter, myInvoices, currentAgency)}
                  className="px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  title="Generate printable City-Wise Valuation Billing Statement in a new window"
                >
                  <Printer className="w-3.5 h-3.5 text-purple-600" />
                  <span>Print {invoiceCityFilter !== 'ALL' ? invoiceCityFilter : 'Consolidated'} Statement</span>
                </button>

                <button
                  type="button"
                  onClick={() => downloadCityBillingStatementPdf(invoiceCityFilter, myInvoices, currentAgency)}
                  className="px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  title="Download City-Wise Valuation Billing Statement as an audit PDF"
                >
                  <Download className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Statement PDF</span>
                </button>
              </div>
            </div>
          )}

          {myInvoices.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-12 text-center flex flex-col items-center justify-center">
              <CreditCard className="w-10 h-10 text-slate-300 mb-2" />
              <h3 className="text-sm font-bold text-slate-800">No invoices generated yet</h3>
              <p className="text-xs text-slate-400 mt-1 max-w-md">
                Select your closed unbilled cases from the <strong>Unbilled Cases</strong> tab to generate a Draft Invoice or submit directly to the bank.
              </p>
              {unbilledCount > 0 && (
                <button
                  onClick={() => setFilterTab('UNBILLED')}
                  className="mt-4 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer"
                >
                  View {unbilledCount} Unbilled Cases
                </button>
              )}
            </div>
          ) : displayedInvoices.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-10 text-center flex flex-col items-center justify-center">
              <MapPin className="w-8 h-8 text-slate-300 mb-2" />
              <h3 className="text-sm font-semibold text-slate-800">
                No invoices found matching filter criteria
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Try adjusting your search query, status filter, or branch city selection.
              </p>
              <button
                onClick={() => {
                  setInvoiceCityFilter('ALL');
                  setInvoiceStatusFilter('ALL');
                  setInvoiceSearchQuery('');
                }}
                className="mt-3 text-xs font-bold text-purple-700 hover:underline cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50/90 border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase tracking-wider whitespace-nowrap">
                      <th className="py-2.5 px-3 text-center w-10">#</th>
                      <th className="py-2.5 px-3">Invoice No.</th>
                      <th className="py-2.5 px-3">Date</th>
                      <th className="py-2.5 px-3">Branch &amp; City</th>
                      <th className="py-2.5 px-3 text-center">Mandates</th>
                      <th className="py-2.5 px-3 text-right">Base Fee</th>
                      <th className="py-2.5 px-3 text-right">Extra Charges</th>
                      <th className="py-2.5 px-3 text-right">Discount</th>
                      <th className="py-2.5 px-3 text-right">GST (18%)</th>
                      <th className="py-2.5 px-3 text-right">Net Receivable</th>
                      <th className="py-2.5 px-3 text-center">Status</th>
                      <th className="py-2.5 px-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {displayedInvoices.map((inv, idx) => {
                      const isDraft = inv.status === 'DRAFT_GENERATED';
                      const isDisputed = inv.status === 'DISPUTED';
                      const isSettled = inv.status === 'SETTLED';
                      const invCity = inv.branchCity || inv.assignedBranchCity || 'Raipur';
                      const extrasSum = (inv.extraCharges || []).reduce((a, b) => a + b.amount, 0);
                      const mandatesCount = inv.batchItems?.length || 1;
                      const isMenuOpen = openInvoiceMenu?.inv.invoiceId === inv.invoiceId;
                      const mandateTitle = inv.batchItems && inv.batchItems.length > 0
                        ? inv.batchItems.map((b) => b.appId).join(', ')
                        : `${mandatesCount} mandate`;

                      return (
                        <tr
                          key={inv.invoiceId}
                          className="hover:bg-slate-50/80 transition-colors whitespace-nowrap"
                        >
                          <td className="py-2.5 px-3 text-slate-400 font-mono text-center tabular-nums">
                            {idx + 1}
                          </td>
                          <td className="py-2.5 px-3">
                            <button
                              type="button"
                              onClick={() => isDraft ? handleOpenEditDraftModal(inv) : setViewingReportInvoice(inv)}
                              className="font-mono font-bold text-purple-700 hover:text-purple-900 hover:underline cursor-pointer"
                              title={isDraft ? 'Edit Draft Invoice' : 'View Billing Report'}
                            >
                              {inv.invoiceNumber || inv.invoiceId}
                            </button>
                          </td>
                          <td className="py-2.5 px-3 text-slate-500 tabular-nums">
                            {(inv.submittedDate || inv.generatedDate || '').split(',')[0] || '—'}
                          </td>
                          <td className="py-2.5 px-3">
                            <span className="font-medium text-slate-800">
                              {inv.branchName || `${invCity} Branch`}
                            </span>
                            <span className="text-slate-400 text-[11px]"> · {invCity}</span>
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <span
                              className="text-slate-700 font-semibold tabular-nums"
                              title={mandateTitle}
                            >
                              {mandatesCount} Case{mandatesCount > 1 ? 's' : ''}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-right font-medium text-slate-700 font-mono tabular-nums">
                            ₹{(inv.baseFee || 0).toLocaleString('en-IN')}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                            {extrasSum > 0 ? (
                              <span className="text-amber-700 font-semibold">+₹{extrasSum.toLocaleString('en-IN')}</span>
                            ) : (
                              <span className="text-slate-400">₹0</span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                            {(inv.discount || 0) > 0 ? (
                              <span className="text-rose-600 font-semibold">-₹{(inv.discount || 0).toLocaleString('en-IN')}</span>
                            ) : (
                              <span className="text-slate-400">₹0</span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-right text-slate-600 font-mono tabular-nums">
                            ₹{(inv.gstAmount || 0).toLocaleString('en-IN')}
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <span className="font-bold text-slate-900 font-mono tabular-nums">
                              ₹{(inv.totalAmount || 0).toLocaleString('en-IN')}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <span
                              className={`inline-block text-[10px] font-bold px-2.5 py-0.5 rounded-full border whitespace-nowrap ${
                                isDraft
                                  ? 'bg-amber-50 text-amber-800 border-amber-200'
                                  : isSettled
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : isDisputed
                                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                                  : 'bg-blue-50 text-blue-700 border-blue-200'
                              }`}
                              title={isSettled && inv.paymentReference ? `Ref: ${inv.paymentReference}` : undefined}
                            >
                              {isDraft
                                ? 'Draft'
                                : isSettled
                                ? 'Settled & Paid'
                                : isDisputed
                                ? 'Disputed'
                                : 'Submitted'}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <div className="inline-flex items-center justify-end gap-1.5">
                              {isDraft && (
                                <button
                                  type="button"
                                  onClick={() => handleOpenEditDraftModal(inv)}
                                  className="px-2.5 py-1 text-[11px] font-semibold text-amber-950 bg-amber-400 hover:bg-amber-500 rounded-lg inline-flex items-center gap-1 transition-colors cursor-pointer"
                                >
                                  <Pencil className="w-3 h-3" />
                                  <span>Edit Draft</span>
                                </button>
                              )}
                              {isDisputed && (
                                <button
                                  type="button"
                                  onClick={() => handleOpenDisputedModal(inv)}
                                  className="px-2.5 py-1 text-[11px] font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg inline-flex items-center gap-1 transition-colors cursor-pointer"
                                >
                                  <RotateCcw className="w-3 h-3" />
                                  <span>Resubmit</span>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (isMenuOpen) {
                                    setOpenInvoiceMenu(null);
                                  } else {
                                    const rect = e.currentTarget.getBoundingClientRect();
                                    const openUpward = window.innerHeight - rect.bottom < 220;
                                    setOpenInvoiceMenu({
                                      inv,
                                      top: openUpward ? rect.top - 4 : rect.bottom + 4,
                                      left: Math.max(12, rect.right - 192),
                                      openUpward,
                                    });
                                  }
                                }}
                                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                                  isMenuOpen
                                    ? 'bg-slate-900 text-white border-slate-900'
                                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:text-slate-900'
                                }`}
                              >
                                <span>More</span>
                                <ChevronDown className="w-3.5 h-3.5" />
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
          )}
        </div>
      ) : filterTab === 'UNBILLED' ? (
        /* 4B. UNBILLED CASES DESK */
        <div className="space-y-4">
          {/* Unified Unbilled Filter & Batch Action Card */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                <span className="text-xs text-slate-500 font-medium">City:</span>
                <select
                  value={unbilledCityFilter}
                  onChange={(e) => setUnbilledCityFilter(e.target.value)}
                  className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white text-slate-700 font-semibold focus:outline-hidden focus:ring-1 focus:ring-purple-500 cursor-pointer"
                >
                  <option value="ALL">All Cities ({unbilledClosedRequests.length})</option>
                  {unbilledCities.map((c) => (
                    <option key={c.cityName} value={c.cityName}>
                      {c.cityName} ({c.count})
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={handleSelectAllUnbilled}
                className="text-xs font-semibold text-slate-700 hover:text-slate-900 inline-flex items-center gap-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
              >
                {displayedUnbilledRequests.length > 0 &&
                displayedUnbilledRequests.every((r) => selectedUnbilledRequestKeys.includes(r.requestKey)) ? (
                  <CheckSquare className="w-3.5 h-3.5 text-purple-600" />
                ) : (
                  <Square className="w-3.5 h-3.5 text-slate-400" />
                )}
                <span>
                  {displayedUnbilledRequests.length > 0 &&
                  displayedUnbilledRequests.every((r) => selectedUnbilledRequestKeys.includes(r.requestKey))
                    ? `Deselect All (${unbilledCityFilter !== 'ALL' ? unbilledCityFilter : 'All'})`
                    : `Select All (${unbilledCityFilter !== 'ALL' ? unbilledCityFilter : 'All Cities'})`}
                </span>
              </button>

              {unbilledCityFilter !== 'ALL' && (
                <button
                  type="button"
                  onClick={() => handleSelectAllForCity(unbilledCityFilter)}
                  className="text-xs font-semibold text-purple-700 hover:text-purple-900 underline cursor-pointer"
                >
                  Select All {unbilledCityFilter}
                </button>
              )}

              <span className="text-xs text-slate-500 tabular-nums">
                <strong className="text-slate-800">{selectedRequestsForBilling.length}</strong> of{' '}
                <strong className="text-slate-800">{unbilledClosedRequests.length}</strong> selected
              </span>
            </div>

            <div className="flex items-center gap-2 flex-wrap shrink-0">
              <button
                disabled={selectedRequestsForBilling.length === 0}
                onClick={() => handleConfirmSubmitInvoice(true)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  selectedRequestsForBilling.length > 0
                    ? 'bg-amber-500 hover:bg-amber-600 text-amber-950 shadow-xs'
                    : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                }`}
                title="Save selected unbilled requests as a Draft Invoice for later modification"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Save Draft ({selectedRequestsForBilling.length})</span>
              </button>

              <button
                disabled={selectedRequestsForBilling.length === 0}
                onClick={() => handleOpenGenerateInvoiceModal()}
                className={`px-4 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  selectedRequestsForBilling.length > 0
                    ? 'bg-purple-600 hover:bg-purple-700 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                }`}
              >
                <Receipt className="w-3.5 h-3.5" />
                <span>
                  Generate Invoice ({selectedRequestsForBilling.length} · ₹{invoiceCalculations.grandTotal.toLocaleString('en-IN')})
                </span>
              </button>
            </div>
          </div>

          {/* List of Unbilled Closed Cases */}
          {unbilledClosedRequests.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-12 text-center flex flex-col items-center justify-center">
              <CheckCircle2 className="w-10 h-10 text-emerald-400 mb-2" />
              <h3 className="text-sm font-bold text-slate-800">All Completed Cases are Billed</h3>
              <p className="text-xs text-slate-400 mt-1 max-w-md">
                There are currently no unbilled completed cases awaiting invoice generation.
              </p>
            </div>
          ) : displayedUnbilledRequests.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-10 text-center flex flex-col items-center justify-center">
              <MapPin className="w-8 h-8 text-slate-300 mb-2" />
              <h3 className="text-sm font-semibold text-slate-800">
                No Unbilled Cases for {unbilledCityFilter} Branch City
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                All cases for {unbilledCityFilter} jurisdiction have been billed or settled.
              </p>
              <button
                onClick={() => setUnbilledCityFilter('ALL')}
                className="mt-3 text-xs font-bold text-purple-700 hover:underline cursor-pointer"
              >
                Show All Cities
              </button>
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50/90 border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase tracking-wider whitespace-nowrap">
                      <th className="py-2.5 px-3 w-10 text-center">
                        <input
                          type="checkbox"
                          checked={
                            displayedUnbilledRequests.length > 0 &&
                            displayedUnbilledRequests.every((r) => selectedUnbilledRequestKeys.includes(r.requestKey))
                          }
                          onChange={handleSelectAllUnbilled}
                          className="w-4 h-4 text-purple-600 rounded border-slate-300 focus:ring-purple-500 cursor-pointer"
                          title="Select all unbilled mandates in current view"
                        />
                      </th>
                      <th className="py-2.5 px-3 text-center w-10">#</th>
                      <th className="py-2.5 px-3">Application &amp; Mandate</th>
                      <th className="py-2.5 px-3">Customer</th>
                      <th className="py-2.5 px-3">Branch &amp; City</th>
                      <th className="py-2.5 px-3">Property &amp; FMV</th>
                      <th className="py-2.5 px-3 text-right">Base Tariff</th>
                      <th className="py-2.5 px-3 text-right">Other Charges</th>
                      <th className="py-2.5 px-3 text-right">Discount (₹)</th>
                      <th className="py-2.5 px-3 text-right">Net Receivable</th>
                      <th className="py-2.5 px-3 text-center">Completed</th>
                      <th className="py-2.5 px-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {displayedUnbilledRequests.map((req, idx) => {
                      const app = req.application;
                      const col = req.collateral;
                      const myAsg = req.assignment;
                      const isSelected = selectedUnbilledRequestKeys.includes(req.requestKey);
                      const tariff = getApplicableBaseTariff(app, col, myAsg);
                      const baseFee = appManualBaseFees[req.requestKey] !== undefined ? appManualBaseFees[req.requestKey] : tariff.rate;
                      const extras = appExtraCharges[req.requestKey] || [];
                      const extraSum = extras.reduce((a, b) => a + b.amount, 0);
                      const discount = appDiscounts[req.requestKey] || 0;
                      const caseNetTaxable = Math.max(0, baseFee + extraSum - discount);
                      const totalCaseFee = Math.round(caseNetTaxable * 1.18);
                      const isExtraDrawerOpen = activeExtraKey === req.requestKey;

                      return (
                        <React.Fragment key={req.requestKey}>
                          <tr
                            className={`transition-colors hover:bg-slate-50/80 whitespace-nowrap ${
                              isSelected ? 'bg-purple-50/30' : ''
                            }`}
                          >
                            <td className="py-2.5 px-3 text-center">
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => handleToggleSelectUnbilled(req.requestKey)}
                                className="w-4 h-4 text-purple-600 rounded border-slate-300 focus:ring-purple-500 cursor-pointer"
                              />
                            </td>
                            <td className="py-2.5 px-3 text-slate-400 font-mono text-center tabular-nums">
                              {idx + 1}
                            </td>
                            <td className="py-2.5 px-3">
                              <button
                                type="button"
                                onClick={() => setSelectedCaseDetail({ app, collateralId: col.collateralId, assignmentId: myAsg?.assignmentId })}
                                className="font-mono font-bold text-purple-700 hover:text-purple-900 hover:underline cursor-pointer"
                                title="Open Case Access Detail"
                              >
                                {app.id}
                              </button>
                              <span className="text-slate-400 font-mono text-[11px]"> · {col.collateralNumber || col.collateralId}</span>
                            </td>
                            <td className="py-2.5 px-3">
                              <span className="font-semibold text-slate-800">{app.customer?.name || 'Customer'}</span>
                              {app.customer?.mobile && (
                                <span className="text-slate-400 font-mono text-[11px]"> ({app.customer.mobile})</span>
                              )}
                            </td>
                            <td className="py-2.5 px-3">
                              <span className="font-medium text-slate-800">
                                {req.branchName || `${req.assignedBranchCity || 'Raipur'} Branch`}
                              </span>
                              <span className="text-slate-400 text-[11px]"> · {req.assignedBranchCity || 'Raipur'}</span>
                            </td>
                            <td className="py-2.5 px-3">
                              <span className="font-medium text-slate-800">{col.propertyType}</span>
                              <span className="text-emerald-700 font-mono font-semibold text-[11px] tabular-nums">
                                {' '}· ₹{(myAsg.valuationAssessment?.fairMarketValue || col.financials?.fairMarketValue || 0).toLocaleString('en-IN')}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums" title={tariff.tierName}>
                              <span className="font-bold text-slate-800">₹{baseFee.toLocaleString('en-IN')}</span>
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                              <div className="inline-flex items-center gap-2">
                                {extras.length > 0 ? (
                                  <span className="text-amber-700 font-semibold">+₹{extraSum.toLocaleString('en-IN')}</span>
                                ) : (
                                  <span className="text-slate-400">₹0</span>
                                )}
                                <button
                                  type="button"
                                  onClick={() => setActiveExtraKey(isExtraDrawerOpen ? null : req.requestKey)}
                                  className="font-sans text-[11px] font-semibold text-purple-700 hover:text-purple-900 underline cursor-pointer"
                                >
                                  {isExtraDrawerOpen ? 'Close' : extras.length > 0 ? 'Edit' : '+Add'}
                                </button>
                              </div>
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                              <input
                                type="number"
                                min="0"
                                value={appDiscounts[req.requestKey] ?? ''}
                                placeholder="0"
                                onChange={(e) => {
                                  const val = Math.max(0, Number(e.target.value) || 0);
                                  setAppDiscounts((prev) => ({
                                    ...prev,
                                    [req.requestKey]: val,
                                  }));
                                }}
                                className="w-20 px-2 py-1 text-right text-xs bg-white border border-slate-200 focus:border-purple-500 rounded-md font-mono font-semibold text-rose-600 focus:outline-hidden"
                              />
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                              <span className="font-bold text-slate-900">₹{totalCaseFee.toLocaleString('en-IN')}</span>
                            </td>
                            <td className="py-2.5 px-3 text-center">
                              <span
                                className="inline-block text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200"
                                title={myAsg.valuationAssessment?.submittedAt || 'Submitted'}
                              >
                                {myAsg.valuationAssessment?.submittedAt?.split(' ')[0] || 'Submitted'}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 text-right">
                              <div className="inline-flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setSelectedCaseDetail({ app, collateralId: col.collateralId, assignmentId: myAsg?.assignmentId })}
                                  className="p-1.5 text-slate-600 hover:text-purple-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors cursor-pointer"
                                  title="View Case Access Details"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedUnbilledRequestKeys([req.requestKey]);
                                    setUnbilledCityFilter(req.assignedBranchCity || 'Raipur');
                                    handleOpenGenerateInvoiceModal(req);
                                  }}
                                  className="px-2.5 py-1 bg-purple-600 hover:bg-purple-700 text-white font-semibold rounded-lg text-[11px] inline-flex items-center gap-1 transition-colors cursor-pointer"
                                  title={`Generate online invoice for ${req.assignedBranchCity || 'Raipur'} jurisdiction`}
                                >
                                  <Receipt className="w-3 h-3" />
                                  <span>Bill Case</span>
                                </button>
                              </div>
                            </td>
                          </tr>

                          {/* Inline Sub-Row for Other Charges Drawer (linked with Agreement other charge section) */}
                          {isExtraDrawerOpen && (
                            <tr key={`${req.requestKey}-extra-drawer`} className="bg-purple-50/40 border-b border-purple-200 animate-in fade-in duration-150">
                              <td colSpan={12} className="p-4">
                                <div className="bg-white rounded-xl border border-purple-200 p-4 space-y-3 shadow-2xs">
                                  <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                      <div className="w-6 h-6 rounded-md bg-purple-600 text-white flex items-center justify-center">
                                        <Plus className="w-3.5 h-3.5" />
                                      </div>
                                      <span className="text-xs font-bold text-slate-800">
                                        Other Charges (Agency Agreement Section): {app.id} - {col.collateralNumber || col.collateralId} ({req.assignedBranchCity} Jurisdiction)
                                      </span>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => setActiveExtraKey(null)}
                                      className="text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
                                    >
                                      ✕ Close
                                    </button>
                                  </div>

                                  {/* Master Dropdown Preset */}
                                  <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200 space-y-1">
                                    <label className="text-[11px] font-bold text-slate-600 block">
                                      Select from Agency Agreement Other Charges Master:
                                    </label>
                                    <select
                                      value={selectedMasterChargeType}
                                      onChange={(e) => {
                                        const val = e.target.value;
                                        setSelectedMasterChargeType(val);
                                        if (val === 'CUSTOM') {
                                          setExtraHeading('');
                                          setExtraAmount('');
                                          setExtraDesc('');
                                        } else {
                                          const match = availableOtherCharges.find((c) => (c.chargeType === val || c.heading === val));
                                          if (match) {
                                            setExtraHeading(match.heading);
                                            setExtraAmount(match.defaultAmount);
                                            setExtraDesc(match.description);
                                          }
                                        }
                                      }}
                                      className="w-full text-xs font-semibold bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-800 focus:outline-hidden focus:border-purple-500 cursor-pointer"
                                    >
                                      <option value="CUSTOM">-- Custom Other Charge (Enter manually below) --</option>
                                      {availableOtherCharges.map((c, cIdx) => (
                                        <option key={`opt-${c.chargeType || 'chg'}-${c.heading}-${cIdx}`} value={c.chargeType || c.heading}>
                                          {c.heading} (₹{c.defaultAmount.toLocaleString('en-IN')})
                                        </option>
                                      ))}
                                    </select>
                                  </div>

                                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                                    <input
                                      type="text"
                                      placeholder="Charge Heading"
                                      value={extraHeading}
                                      onChange={(e) => setExtraHeading(e.target.value)}
                                      className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:border-purple-500 font-medium"
                                    />
                                    <input
                                      type="number"
                                      placeholder="Amount (₹)"
                                      value={extraAmount}
                                      onChange={(e) => setExtraAmount(e.target.value === '' ? '' : Number(e.target.value))}
                                      className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:border-purple-500 font-bold"
                                    />
                                    <input
                                      type="text"
                                      placeholder="Description / Reason"
                                      value={extraDesc}
                                      onChange={(e) => setExtraDesc(e.target.value)}
                                      className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:border-purple-500 font-medium"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => handleAddAppExtraCharge(req.requestKey)}
                                      className="px-4 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center justify-center gap-1 shadow-xs"
                                    >
                                      <Plus className="w-3.5 h-3.5" />
                                      <span>Add Other Charge</span>
                                    </button>
                                  </div>

                                  {/* List of Applied Other Charges */}
                                  {extras.length > 0 && (
                                    <div className="space-y-1.5 pt-1">
                                      <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                                        Applied Other Charges for this Mandate:
                                      </span>
                                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                        {extras.map((ex) => (
                                          <div
                                            key={ex.id}
                                            className="flex items-center justify-between bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200 text-xs"
                                          >
                                            <div>
                                              <span className="font-bold text-slate-800">{ex.heading}:</span>{' '}
                                              <span className="text-purple-700 font-bold font-mono">₹{ex.amount.toLocaleString('en-IN')}</span>{' '}
                                              <span className="text-slate-500 text-[11px]">({ex.description})</span>
                                            </div>
                                            <button
                                              type="button"
                                              onClick={() => handleRemoveAppExtraCharge(req.requestKey, ex.id)}
                                              className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer"
                                              title="Remove other charge"
                                            >
                                              <Trash2 className="w-3.5 h-3.5" />
                                            </button>
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* 4C. MANDATE REQUESTS DATA TABLE VIEW (ACTIONABLE / INSPECTIONS / ALL) */
        <div>
          {filteredRequests.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-10 text-center flex flex-col items-center justify-center">
              <ClipboardList className="w-8 h-8 text-slate-300 mb-2" />
              <h3 className="text-sm font-semibold text-slate-800">
                {filterTab === 'QUERY_RAISED'
                  ? 'No Queries Pending Response'
                  : filterTab === 'ASSIGNED'
                  ? 'No Assigned Mandates Awaiting Acknowledgment'
                  : filterTab === 'ACKNOWLEDGED'
                  ? 'No Acknowledged Mandates Pending Inspection'
                  : filterTab === 'INSPECTION_SCHEDULED'
                  ? 'No Inspections Currently Scheduled'
                  : filterTab === 'REOPENED'
                  ? 'No Reopened Mandates'
                  : filterTab === 'REPORT_SUBMITTED'
                  ? 'No Submitted Reports in Current View'
                  : 'No mandates in this view'}
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                {filterTab === 'QUERY_RAISED'
                  ? 'There are currently no open clarification queries or bank reverts.'
                  : filterTab === 'ALL'
                  ? 'No valuation mandates are currently assigned in this city scope.'
                  : 'Try selecting another stage or city filter above.'}
              </p>
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 text-slate-500 text-[11px] font-semibold uppercase tracking-wider border-b border-slate-200 divide-x divide-slate-200/70 whitespace-nowrap">
                      <th className="py-2.5 px-2.5">Request ID</th>
                      <th className="py-2.5 px-2">Initiation Type</th>
                      <th className="py-2.5 px-2">Initiation Date &amp; Time</th>
                      <th className="py-2.5 px-2">Application ID</th>
                      <th className="py-2.5 px-2">Customer</th>
                      <th className="py-2.5 px-2">Branch</th>
                      <th className="py-2.5 px-2">Scheduled Visit Date</th>
                      <th className="py-2.5 px-2">Report Submission Date</th>
                      <th className="py-2.5 px-2">Status</th>
                      <th className="py-2.5 px-2.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {filteredRequests.map((req) => {
                      const app = req.application;
                      const col = req.collateral;
                      const myAsg = req.assignment;
                      const isCancelled = req.isCancelled;
                      const openRaisedQuery = req.openRaisedQuery;
                      const revertedQuery = req.revertedQuery;
                      const isActionMenuOpen = openActionMenu?.req.requestKey === req.requestKey;

                      const rawInitCode = (
                        myAsg.initiationCode ||
                        app.initiationCode ||
                        app.requestType ||
                        'NEW'
                      ).trim();
                      const initiationTypeName = resolveInitiationTypeName(rawInitCode, initiationCodes);
                      const initDateTime = getInitiationDateTimeParts(myAsg, app, req.requestId);
                      const initDateTimeLabel = initDateTime.time
                        ? `${initDateTime.date}, ${initDateTime.time}`
                        : initDateTime.date;

                      const rawVisitDate = myAsg.inspectionDate || myAsg.siteVisitDate;
                      const formattedVisitDate = formatShortVisitDate(rawVisitDate);
                      const isAwaitingAck = !isReopenedRequest(req) && myAsg.vendorStatus === 'Assigned';

                      const isReportSubmittedRow =
                        !isReopenedRequest(req) &&
                        (myAsg.vendorStatus === 'Report Submitted' ||
                          myAsg.vendorStatus === 'Report Resubmitted' ||
                          myAsg.vendorStatus === 'Accepted' ||
                          myAsg.vendorStatus === 'Valuation Accepted' ||
                          req.isClosed ||
                          Boolean(myAsg.reportSubmittedDate));
                      const rawReportSubDate = isReportSubmittedRow
                        ? myAsg.reportSubmittedDate ||
                          myAsg.valuationAssessment?.submittedAt ||
                          myAsg.submissionDate ||
                          myAsg.journeyMilestones?.find((m) => m.stage === 'REPORT_SUBMITTED')?.timestamp
                        : undefined;
                      const formattedReportSubDate = formatShortVisitDate(rawReportSubDate);

                      const statusLabel = isReopenedRequest(req)
                        ? 'Reopened'
                        : revertedQuery || myAsg.vendorStatus === 'Query Reverted'
                        ? 'Query Reverted'
                        : openRaisedQuery || myAsg.vendorStatus === 'Query Raised'
                        ? 'Query Raised'
                        : myAsg.vendorStatus === 'Query Resolved'
                        ? 'Query Resolved'
                        : myAsg.vendorStatus === 'Assigned'
                        ? 'Assigned'
                        : myAsg.vendorStatus === 'Acknowledged'
                        ? 'Acknowledged'
                        : myAsg.vendorStatus;

                      const statusClasses = isReopenedRequest(req)
                        ? 'bg-amber-50 text-amber-800 border-amber-200'
                        : revertedQuery || myAsg.vendorStatus === 'Query Reverted'
                        ? 'bg-blue-50 text-blue-700 border-blue-200'
                        : openRaisedQuery || myAsg.vendorStatus === 'Query Raised'
                        ? 'bg-amber-50 text-amber-800 border-amber-200'
                        : myAsg.vendorStatus === 'Query Resolved'
                        ? 'bg-teal-50 text-teal-700 border-teal-200'
                        : myAsg.vendorStatus === 'Assigned'
                        ? 'bg-amber-50 text-amber-800 border-amber-200'
                        : myAsg.vendorStatus === 'Acknowledged'
                        ? 'bg-blue-50 text-blue-700 border-blue-200'
                        : myAsg.vendorStatus === 'Site Inspection Scheduled'
                        ? 'bg-purple-50 text-purple-700 border-purple-200'
                        : 'bg-emerald-50 text-emerald-700 border-emerald-200';

                      const openRequestDetailPage = () => {
                        setSelectedRequestDetail({
                          app,
                          requestId: req.requestId,
                          assignmentId: myAsg.assignmentId,
                          collateralId: col.collateralId,
                          initiationDateTimeLabel: initDateTimeLabel,
                        });
                      };

                      return (
                        <tr
                          key={req.requestKey}
                          className={`transition-colors hover:bg-slate-50 divide-x divide-slate-100 whitespace-nowrap ${
                            revertedQuery
                              ? 'bg-blue-50/20'
                              : isReopenedRequest(req)
                              ? 'bg-amber-50/20'
                              : openRaisedQuery
                              ? 'bg-amber-50/10'
                              : ''
                          }`}
                        >
                          {/* Col 1: Request ID (First Position -> Opens Complete Request Detail Page) */}
                          <td className="py-2.5 px-2.5 align-middle">
                            <button
                              type="button"
                              onClick={openRequestDetailPage}
                              className="font-mono font-semibold text-blue-600 hover:text-blue-800 hover:underline inline-flex items-center cursor-pointer whitespace-nowrap"
                              title="View Complete Request Details"
                            >
                              {req.requestId}
                            </button>
                          </td>

                          {/* Col 2: Initiation Type (Initiation Name, Single Line) */}
                          <td className="py-2.5 px-2 align-middle">
                            <span
                              className="font-medium text-slate-900 text-xs whitespace-nowrap"
                              title={`Code: ${rawInitCode}`}
                            >
                              {initiationTypeName}
                            </span>
                          </td>

                          {/* Col 3: Initiation Date & Time (Single Line) */}
                          <td className="py-2.5 px-2 align-middle font-mono tabular-nums text-slate-700 text-xs whitespace-nowrap">
                            {initDateTimeLabel}
                          </td>

                          {/* Col 4: Application ID ONLY (Single Line -> Opens Complete Request Detail Page) */}
                          <td className="py-2.5 px-2 align-middle">
                            <button
                              type="button"
                              onClick={openRequestDetailPage}
                              className="font-mono font-semibold text-slate-900 hover:text-blue-600 hover:underline cursor-pointer whitespace-nowrap"
                              title="View Complete Request Details"
                            >
                              {app.id}
                            </button>
                          </td>

                          {/* Col 5: Customer Name ONLY (Single Line) */}
                          <td className="py-2.5 px-2 align-middle font-medium text-slate-900 whitespace-nowrap">
                            {app.customer?.name || 'Customer'}
                          </td>

                          {/* Col 6: Branch Name ONLY (Single Line) */}
                          <td className="py-2.5 px-2 align-middle font-medium text-slate-800 whitespace-nowrap">
                            {req.branchName || app.loan?.branchName || 'Main Branch'}
                          </td>

                          {/* Col 7: Scheduled Visit Date (Single Line) */}
                          <td className="py-2.5 px-2 align-middle whitespace-nowrap">
                            {isCancelled ? (
                              <span className="text-slate-400">—</span>
                            ) : isAwaitingAck ? (
                              canAckTask ? (
                                <button
                                  type="button"
                                  onClick={() => onOpenVendorAction(app, 'ACKNOWLEDGE', myAsg.assignmentId, col.collateralId)}
                                  className="text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 px-2.5 py-1 rounded-md inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                                  title="Acknowledge Mandate & Schedule Visit"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  <span>Acknowledge</span>
                                </button>
                              ) : (
                                <span className="text-[11px] font-medium text-slate-400" title="Restricted by RBAC Policy">
                                  Ack Restricted
                                </span>
                              )
                            ) : formattedVisitDate ? (
                              <span
                                className="inline-flex items-center gap-1 font-mono tabular-nums text-xs font-medium text-slate-800 whitespace-nowrap"
                                title={
                                  myAsg.inspectionTimeSlot
                                    ? `Scheduled Visit: ${formattedVisitDate} (${myAsg.inspectionTimeSlot})`
                                    : `Scheduled Visit: ${formattedVisitDate}`
                                }
                              >
                                <Calendar className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                                <span>{formattedVisitDate}</span>
                              </span>
                            ) : canAckTask ? (
                              <button
                                type="button"
                                onClick={() => onOpenVendorAction(app, 'SCHEDULE_INSPECTION', myAsg.assignmentId, col.collateralId)}
                                className="text-xs font-medium text-purple-700 bg-purple-50 hover:bg-purple-100 border border-purple-200 px-2 py-1 rounded-md inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                                title="Schedule Site Visit"
                              >
                                <Calendar className="w-3.5 h-3.5" />
                                <span>Schedule Visit</span>
                              </button>
                            ) : (
                              <span className="text-slate-400">—</span>
                            )}
                          </td>

                          {/* Col 8: Report Submission Date (Single Line) */}
                          <td className="py-2.5 px-2 align-middle font-mono tabular-nums text-xs text-slate-700 whitespace-nowrap">
                            {formattedReportSubDate ? (
                              <span title={rawReportSubDate}>{formattedReportSubDate}</span>
                            ) : (
                              <span className="text-slate-400">—</span>
                            )}
                          </td>

                          {/* Col 9: Status */}
                          <td className="py-2.5 px-2 align-middle whitespace-nowrap">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold border whitespace-nowrap ${statusClasses}`}
                            >
                              {statusLabel}
                            </span>
                          </td>

                          {/* Col 10: Actions (More Actions menu; Submit Valuation & Query are inside Request ID) */}
                          <td className="py-2.5 px-2.5 align-middle text-right whitespace-nowrap">
                            <div className="inline-flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (isActionMenuOpen) {
                                    setOpenActionMenu(null);
                                  } else {
                                    const rect = e.currentTarget.getBoundingClientRect();
                                    const openUpward = window.innerHeight - rect.bottom < 220;
                                    setOpenActionMenu({
                                      req,
                                      top: openUpward ? rect.top - 4 : rect.bottom + 4,
                                      left: Math.max(12, rect.right - 208),
                                      openUpward,
                                    });
                                  }
                                }}
                                className={`p-1.5 rounded-md border transition-colors cursor-pointer shrink-0 ${
                                  isActionMenuOpen
                                    ? 'bg-slate-900 border-slate-900 text-white'
                                    : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-600 hover:text-slate-900'
                                }`}
                                title="More Actions"
                              >
                                <MoreVertical className="w-3.5 h-3.5" />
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
          )}
        </div>
      )}
        </>
      )}

      {/* 5. MODAL: INVOICE GENERATION & CHARGE MATRIX BREAKDOWN */}
      {isInvoiceModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-3xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh] animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-purple-50/50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-purple-600 text-white flex items-center justify-center shadow-xs">
                  <Receipt className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Generate Online Billing Invoice / Draft
                  </h2>
                  <p className="text-xs text-slate-500">
                    Agreement Master Base Tariff + Other Charges - Discounts
                  </p>
                </div>
              </div>

              <button
                onClick={() => setIsInvoiceModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-4 flex-1">
              {/* Assigned Branch City Jurisdiction Indicator */}
              <div className="bg-amber-50 p-3.5 rounded-xl border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 shadow-2xs">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-amber-500 text-amber-950 flex items-center justify-center font-bold shrink-0">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-amber-800 uppercase tracking-wider block">
                      Assigned Branch City Jurisdiction
                    </span>
                    <strong className="text-sm font-black text-amber-950 uppercase">
                      {(unbilledCityFilter !== 'ALL' ? unbilledCityFilter : selectedRequestsForBilling[0]?.assignedBranchCity || 'Raipur')} Branch City
                    </strong>
                  </div>
                </div>
                <div className="text-left sm:text-right">
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-200/80 text-amber-950 border border-amber-300">
                    City-Wise Invoicing Enforced
                  </span>
                  <div className="text-[11px] text-amber-900 font-medium mt-0.5">
                    Branch: {selectedRequestsForBilling[0]?.branchName || 'Main Branch'} ({selectedRequestsForBilling[0]?.branchCode || 'BR-01'})
                  </div>
                </div>
              </div>

              {/* Standard Invoice Number & Billing Cycle Month */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Standard Invoice Number
                  </label>
                  <input
                    type="text"
                    value={vendorInvoiceNumber}
                    onChange={(e) => setVendorInvoiceNumber(e.target.value)}
                    className="w-full text-xs font-mono font-bold border border-slate-300 rounded-lg px-3 py-2 bg-white text-purple-900 focus:ring-2 focus:ring-purple-500 focus:outline-hidden"
                  />
                  <p className="text-[10px] text-slate-500 mt-1">
                    Format: <span className="font-mono font-semibold text-slate-600">INV / Agency Type / MMM-YYYY / Seq</span>
                  </p>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Billing Cycle Month
                  </label>
                  <input
                    type="text"
                    value={vendorBillingMonth}
                    onChange={(e) => {
                      const nextMonth = e.target.value;
                      setVendorBillingMonth(nextMonth);
                      if (nextMonth.trim().length >= 3) {
                        setVendorInvoiceNumber((prev) =>
                          syncInvoiceNumberMonth(
                            prev,
                            nextMonth,
                            currentAgency?.agencyType,
                            currentAgency?.agencyTypeName,
                            currentUser.agencyName || currentAgency?.agencyName
                          )
                        );
                      }
                    }}
                    placeholder="e.g. November 2026"
                    className="w-full text-xs border border-slate-300 rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-purple-500 focus:outline-hidden"
                  />
                </div>
              </div>

              {/* Selected Agency & Account Banner */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800">
                    Billed From: {currentUser.agencyName} ({currentUser.parentVendorId})
                  </span>
                  <span className="text-[11px] font-bold text-purple-700 bg-purple-100 px-2 py-0.5 rounded-full">
                    {selectedRequestsForBilling.length} Mandate{selectedRequestsForBilling.length > 1 ? 's' : ''} Included
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] text-slate-600 pt-1 border-t border-slate-200">
                  <div>Bank: <strong>HDFC Bank Ltd</strong></div>
                  <div>A/C: <strong>502000491823</strong></div>
                  <div>IFSC: <strong>HDFC0000053</strong></div>
                  <div>GSTIN: <strong>29AAACC1234F1Z5</strong></div>
                </div>
              </div>

              {/* Line Items Table based on Agreement Tariff Master */}
              <div className="border border-slate-200 rounded-xl overflow-hidden shadow-2xs">
                <div className="bg-slate-100 px-4 py-2.5 text-xs font-bold text-slate-800 flex items-center justify-between">
                  <span>Selected Case Details & Agreement Master Rates</span>
                  <span className="text-slate-500 font-normal">Base + Other Charges - Discount</span>
                </div>

                <div className="divide-y divide-slate-100 max-h-60 overflow-y-auto">
                  {selectedRequestsForBilling.map((req) => {
                    const app = req.application;
                    const col = req.collateral;
                    const tariff = getApplicableBaseTariff(app, col, req.assignment);
                    const baseFee = appManualBaseFees[req.requestKey] !== undefined ? appManualBaseFees[req.requestKey] : tariff.rate;
                    const extras = appExtraCharges[req.requestKey] || [];
                    const extraSum = extras.reduce((a, b) => a + b.amount, 0);
                    const discount = appDiscounts[req.requestKey] || 0;
                    const netLine = Math.max(0, baseFee + extraSum - discount);

                    return (
                      <div key={req.requestKey} className="p-3 bg-white hover:bg-slate-50 space-y-1.5 text-xs">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded border border-purple-200">
                              {app.id}
                            </span>
                            <span className="text-xs font-mono text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                              {col.collateralNumber || col.collateralId}
                            </span>
                            <span className="font-bold text-slate-900">{app.customer?.name}</span>
                            <span className="text-slate-500 font-medium">({col.propertyType})</span>
                          </div>
                          <span className="font-bold text-slate-900">
                            ₹{netLine.toLocaleString('en-IN')}
                          </span>
                        </div>

                        <div className="flex items-center justify-between text-[11px] text-slate-500">
                          <span>
                            Agreement Rate: <strong>{tariff.tierName}</strong> (₹{baseFee.toLocaleString('en-IN')})
                          </span>
                          <div className="flex items-center gap-2">
                            {extras.length > 0 && (
                              <strong className="text-purple-700">+₹{extraSum.toLocaleString('en-IN')} other charges ({extras.length})</strong>
                            )}
                            {discount > 0 && (
                              <strong className="text-rose-600">-₹{discount.toLocaleString('en-IN')} discount</strong>
                            )}
                          </div>
                        </div>

                        {extras.length > 0 && (
                          <div className="pl-3 border-l-2 border-purple-200 text-[10px] text-slate-600 space-y-0.5">
                            {extras.map((ex) => (
                              <div key={ex.id} className="flex items-center justify-between">
                                <span>• {ex.heading}: {ex.description}</span>
                                <span className="font-semibold text-slate-800">₹{ex.amount.toLocaleString('en-IN')}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Financial Calculation Summary */}
              <div className="bg-purple-50/60 p-4 rounded-xl border border-purple-200 space-y-2">
                <h4 className="text-xs font-bold text-purple-950 uppercase tracking-wider">
                  Billing Reconciliation Summary
                </h4>
                <div className="space-y-1.5 text-xs">
                  <div className="flex items-center justify-between text-slate-600">
                    <span>Total Base Tariff ({selectedRequestsForBilling.length} cases):</span>
                    <span className="font-bold text-slate-900">₹{invoiceCalculations.totalBase.toLocaleString('en-IN')}</span>
                  </div>

                  <div className="flex items-center justify-between text-slate-600">
                    <span>Total Other Charges (Agreement Master Section):</span>
                    <span className="font-bold text-slate-900">₹{invoiceCalculations.totalExtra.toLocaleString('en-IN')}</span>
                  </div>

                  {invoiceCalculations.totalDiscount > 0 && (
                    <div className="flex items-center justify-between text-rose-600 font-semibold">
                      <span>Less: Applicable Discount:</span>
                      <span>-₹{invoiceCalculations.totalDiscount.toLocaleString('en-IN')}</span>
                    </div>
                  )}

                  <div className="flex items-center justify-between text-slate-700 pt-1 border-t border-purple-200 font-semibold">
                    <span>Sub-Total Taxable Value:</span>
                    <span>₹{invoiceCalculations.subTotal.toLocaleString('en-IN')}</span>
                  </div>

                  <div className="flex items-center justify-between text-slate-600">
                    <span>Applicable GST (CGST 9% + SGST 9% / IGST 18%):</span>
                    <span className="font-bold text-slate-900">₹{invoiceCalculations.gstAmount.toLocaleString('en-IN')}</span>
                  </div>

                  <div className="flex items-center justify-between text-purple-900 text-sm font-extrabold pt-2 border-t border-purple-300">
                    <span>Grand Total Invoice Amount:</span>
                    <span>₹{invoiceCalculations.grandTotal.toLocaleString('en-IN')}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex flex-col sm:flex-row items-center justify-between gap-3">
              <span className="text-xs text-slate-500 font-medium">
                Save as draft to modify later or submit directly to Bank Author
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsInvoiceModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => handleConfirmSubmitInvoice(true)}
                  className="px-4 py-2 text-xs font-bold text-amber-950 bg-amber-400 hover:bg-amber-500 rounded-lg shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                  title="Save invoice as draft (can add/delete requests and edit charges later)"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Save as Draft</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleConfirmSubmitInvoice(false)}
                  className="px-5 py-2 text-xs font-bold text-white bg-purple-600 hover:bg-purple-700 rounded-lg shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Submit Final to Bank</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 5B. MODAL: EDIT DRAFT INVOICE (Requirement 4) */}
      {editingDraftInvoice && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-4xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh] animate-in fade-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-amber-50/70">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500 text-amber-950 flex items-center justify-center shadow-xs font-bold">
                  <Pencil className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-bold text-slate-900">
                      Edit Draft Invoice
                    </h2>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-200 text-amber-950 border border-amber-300">
                      DRAFT MODE
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 font-mono">
                    {editingDraftInvoice.invoiceNumber || editingDraftInvoice.invoiceId} • {editingDraftInvoice.branchCity || editingDraftInvoice.assignedBranchCity || 'Raipur'} Jurisdiction
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setEditingDraftInvoice(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 overflow-y-auto space-y-4 flex-1 text-xs">
              {/* Notice Banner */}
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-amber-900 flex items-start gap-2 shadow-2xs">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold block">Draft Modification Desk:</span>
                  <p className="text-[11px] text-amber-800 mt-0.5">
                    You can add unbilled requests to this invoice, remove any request ID, and modify Base Fee, Other Charges (linked with Agreement Master), and Discounts before final submission.
                  </p>
                </div>
              </div>

              {/* Add Unbilled Request ID Section */}
              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                    <Plus className="w-3.5 h-3.5 text-purple-600" />
                    Add Request ID to Draft
                  </span>
                  <span className="text-[11px] text-slate-500">
                    {availableUnbilledForDraft.length} eligible unbilled mandate{availableUnbilledForDraft.length !== 1 ? 's' : ''} available
                  </span>
                </div>

                {availableUnbilledForDraft.length > 0 ? (
                  <div className="flex items-center gap-2">
                    <select
                      value={selectedDraftReqKeyToAdd}
                      onChange={(e) => setSelectedDraftReqKeyToAdd(e.target.value)}
                      className="flex-1 px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-purple-500 font-medium"
                    >
                      <option value="">-- Select an unbilled mandate to add --</option>
                      {availableUnbilledForDraft.map((r) => (
                        <option key={r.requestKey} value={r.requestKey}>
                          {r.requestId} ({r.application.id}) • {r.collateral.collateralNumber || r.collateralId} • {r.application.customer?.name} ({r.collateral.propertyType})
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={!selectedDraftReqKeyToAdd}
                      onClick={() => handleAddRequestToDraft(selectedDraftReqKeyToAdd)}
                      className={`px-4 py-1.5 rounded-lg font-bold text-xs flex items-center gap-1 transition-colors cursor-pointer ${
                        selectedDraftReqKeyToAdd
                          ? 'bg-purple-600 hover:bg-purple-700 text-white shadow-xs'
                          : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Mandate</span>
                    </button>
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-400 italic">
                    All completed unbilled requests for this jurisdiction are currently included in this draft.
                  </p>
                )}
              </div>

              {/* Items currently in draft */}
              <div className="border border-slate-200 rounded-xl overflow-hidden shadow-2xs">
                <div className="bg-slate-100 px-4 py-2 text-xs font-bold text-slate-800 flex items-center justify-between">
                  <span>Included Mandate Requests ({draftBatchItems.length})</span>
                  <span className="text-slate-500 font-normal">Edit charges per mandate</span>
                </div>

                <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
                  {draftBatchItems.map((item, idx) => {
                    const extraSum = (item.extraCharges || []).reduce((a, b) => a + (b.amount || 0), 0);
                    const isExtraOpen = draftItemExtraDrawerKey === item.appId;

                    return (
                      <div key={`${item.appId}-${item.collateralId}-${idx}`} className="p-3 bg-white space-y-2">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded border border-purple-200">
                              {item.appId}
                            </span>
                            <span className="text-[11px] font-mono text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                              {item.collateralNumber || item.collateralId}
                            </span>
                            <span className="font-bold text-slate-800">{item.customerName}</span>
                            <span className="text-slate-400">({item.propertyType})</span>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleRemoveItemFromDraft(idx)}
                            className="text-xs font-semibold text-rose-600 hover:text-rose-800 flex items-center gap-1 self-start sm:self-auto cursor-pointer"
                            title="Remove mandate from draft"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Remove from Draft</span>
                          </button>
                        </div>

                        {/* Editable Charges Grid for this Item */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-slate-50 p-2.5 rounded-lg border border-slate-200 items-center">
                          <div>
                            <label className="text-[10px] font-bold text-slate-500 block mb-0.5">
                              Base Tariff (₹)
                            </label>
                            <input
                              type="number"
                              min="0"
                              value={item.baseFee}
                              onChange={(e) => handleUpdateDraftItemBaseFee(idx, Number(e.target.value) || 0)}
                              className="w-full px-2 py-1 text-xs bg-white border border-slate-200 rounded font-mono font-bold text-purple-700 focus:outline-hidden focus:border-purple-500"
                            />
                          </div>

                          <div>
                            <label className="text-[10px] font-bold text-slate-500 block mb-0.5">
                              Other Charges (₹)
                            </label>
                            <div className="flex items-center justify-between">
                              <span className="font-mono font-bold text-amber-700">
                                +₹{extraSum.toLocaleString('en-IN')}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  setDraftItemExtraDrawerKey(isExtraOpen ? null : item.appId);
                                  setDraftItemExtraHeading('');
                                  setDraftItemExtraAmount('');
                                  setDraftItemExtraDesc('');
                                }}
                                className="text-[10px] font-bold text-purple-700 hover:underline cursor-pointer"
                              >
                                {isExtraOpen ? 'Close' : extraSum > 0 ? 'Edit' : '+ Add'}
                              </button>
                            </div>
                          </div>

                          <div>
                            <label className="text-[10px] font-bold text-slate-500 block mb-0.5">
                              Discount (₹)
                            </label>
                            <input
                              type="number"
                              min="0"
                              value={item.discount || 0}
                              onChange={(e) => handleUpdateDraftItemDiscount(idx, Number(e.target.value) || 0)}
                              className="w-full px-2 py-1 text-xs bg-white border border-slate-200 rounded font-mono font-bold text-rose-600 focus:outline-hidden focus:border-purple-500"
                            />
                          </div>

                          <div>
                            <label className="text-[10px] font-bold text-slate-500 block mb-0.5">
                              Item Total (+GST)
                            </label>
                            <span className="font-mono font-extrabold text-slate-900 text-sm">
                              ₹{(item.totalAmount || 0).toLocaleString('en-IN')}
                            </span>
                          </div>
                        </div>

                        {/* Inline other charges adder for this draft item */}
                        {isExtraOpen && (
                          <div className="bg-purple-50/50 p-3 rounded-lg border border-purple-200 space-y-2 animate-in fade-in duration-100">
                            <span className="text-[10px] font-bold text-purple-950 uppercase tracking-wider block">
                              Add Other Charge from Master:
                            </span>
                            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                              <select
                                value={draftItemMasterChargeType}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setDraftItemMasterChargeType(val);
                                  if (val !== 'CUSTOM') {
                                    const match = availableOtherCharges.find((c) => c.chargeType === val || c.heading === val);
                                    if (match) {
                                      setDraftItemExtraHeading(match.heading);
                                      setDraftItemExtraAmount(match.defaultAmount);
                                      setDraftItemExtraDesc(match.description);
                                    }
                                  }
                                }}
                                className="px-2 py-1 bg-white border border-slate-200 rounded text-xs font-semibold"
                              >
                                <option value="CUSTOM">-- Select Preset or Type Custom --</option>
                                {availableOtherCharges.map((c, cIdx) => (
                                  <option key={`opt-draft-${c.chargeType || 'chg'}-${c.heading}-${cIdx}`} value={c.chargeType || c.heading}>
                                    {c.heading} (₹{c.defaultAmount})
                                  </option>
                                ))}
                              </select>
                              <input
                                type="text"
                                placeholder="Heading"
                                value={draftItemExtraHeading}
                                onChange={(e) => setDraftItemExtraHeading(e.target.value)}
                                className="px-2 py-1 bg-white border border-slate-200 rounded text-xs"
                              />
                              <input
                                type="number"
                                placeholder="Amount (₹)"
                                value={draftItemExtraAmount}
                                onChange={(e) => setDraftItemExtraAmount(e.target.value === '' ? '' : Number(e.target.value))}
                                className="px-2 py-1 bg-white border border-slate-200 rounded text-xs font-bold"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  handleAddOtherChargeToDraftItem(
                                    idx,
                                    draftItemExtraHeading,
                                    Number(draftItemExtraAmount) || 0,
                                    draftItemExtraDesc || 'Agreement defined charge'
                                  );
                                  setDraftItemExtraHeading('');
                                  setDraftItemExtraAmount('');
                                  setDraftItemExtraDesc('');
                                }}
                                className="px-3 py-1 bg-purple-600 hover:bg-purple-700 text-white rounded text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
                              >
                                <Plus className="w-3 h-3" />
                                <span>Add</span>
                              </button>
                            </div>

                            {/* List of current other charges on this item */}
                            {item.extraCharges && item.extraCharges.length > 0 && (
                              <div className="space-y-1 pt-1">
                                {item.extraCharges.map((ex) => (
                                  <div key={ex.id} className="flex items-center justify-between bg-white px-2.5 py-1 rounded border border-purple-200 text-[11px]">
                                    <span>
                                      <strong>{ex.heading}</strong>: ₹{ex.amount} ({ex.description})
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveOtherChargeFromDraftItem(idx, ex.id)}
                                      className="text-slate-400 hover:text-rose-600 p-0.5 cursor-pointer"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                    </button>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Financial Summary */}
              {(() => {
                const totalBase = draftBatchItems.reduce((acc, it) => acc + (it.baseFee || 0), 0);
                const totalExtra = draftBatchItems.reduce((acc, it) => acc + ((it.extraCharges || []).reduce((a, b) => a + (b.amount || 0), 0)), 0);
                const totalDiscount = draftBatchItems.reduce((acc, it) => acc + (it.discount || 0), 0);
                const subTotal = Math.max(0, totalBase + totalExtra - totalDiscount);
                const gstAmount = Math.round(subTotal * 0.18);
                const grandTotal = subTotal + gstAmount;

                return (
                  <div className="bg-purple-50/60 p-4 rounded-xl border border-purple-200 space-y-1.5">
                    <h4 className="text-xs font-bold text-purple-950 uppercase tracking-wider">
                      Reconciled Financial Total
                    </h4>
                    <div className="flex items-center justify-between text-slate-600">
                      <span>Base Tariff Total ({draftBatchItems.length} mandates):</span>
                      <span className="font-bold text-slate-900">₹{totalBase.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex items-center justify-between text-slate-600">
                      <span>Other Charges Total:</span>
                      <span className="font-bold text-slate-900">₹{totalExtra.toLocaleString('en-IN')}</span>
                    </div>
                    {totalDiscount > 0 && (
                      <div className="flex items-center justify-between text-rose-600 font-semibold">
                        <span>Less: Discount:</span>
                        <span>-₹{totalDiscount.toLocaleString('en-IN')}</span>
                      </div>
                    )}
                    <div className="flex items-center justify-between text-slate-700 pt-1 border-t border-purple-200 font-semibold">
                      <span>Subtotal Taxable Value:</span>
                      <span>₹{subTotal.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex items-center justify-between text-slate-600">
                      <span>GST (18%):</span>
                      <span className="font-bold text-slate-900">₹{gstAmount.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex items-center justify-between text-purple-900 text-sm font-extrabold pt-1.5 border-t border-purple-300">
                      <span>Grand Total:</span>
                      <span>₹{grandTotal.toLocaleString('en-IN')}</span>
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Footer */}
            <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div>
                {onDeleteInvoice && (
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteInvoice(editingDraftInvoice.invoiceId);
                      setEditingDraftInvoice(null);
                    }}
                    className="px-3.5 py-2 text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer"
                    title="Discard Draft and return all requests to unbilled pool"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Discard Draft</span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditingDraftInvoice(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => handleSaveOrFinalSubmitDraft(false)}
                  className="px-4 py-2 text-xs font-bold text-amber-950 bg-amber-400 hover:bg-amber-500 rounded-lg shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Save Draft Changes</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSaveOrFinalSubmitDraft(true)}
                  className="px-5 py-2 text-xs font-bold text-white bg-purple-600 hover:bg-purple-700 rounded-lg shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Final Submit to Bank</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 6. MODAL: MODIFY & RESUBMIT DISPUTED INVOICE */}
      {selectedDisputedInvoice && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-150 my-6">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-rose-50/70">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-rose-600 text-white flex items-center justify-center shadow-xs">
                  <RotateCcw className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Modify & Resubmit Disputed Invoice
                  </h3>
                  <span className="text-xs font-mono text-rose-700">
                    {selectedDisputedInvoice.invoiceNumber || selectedDisputedInvoice.invoiceId}
                  </span>
                </div>
              </div>

              <button
                onClick={() => setSelectedDisputedInvoice(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto text-xs">
              {/* Discrepancy Note */}
              <div className="p-3 bg-rose-50 rounded-xl border border-rose-200 text-rose-950 space-y-1">
                <span className="font-bold block text-rose-900">Discrepancy Note from Bank Author:</span>
                <p className="text-rose-800 italic">
                  {selectedDisputedInvoice.bankValidationRemarks || selectedDisputedInvoice.queries?.[0]?.message || 'Clarification or tariff rate adjustment requested by Bank Credit Operations.'}
                </p>
              </div>

              {/* Editable Fields: Invoice Number & Base Tariff */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Invoice Number</label>
                  <input
                    type="text"
                    value={disputedInvoiceNumber}
                    onChange={(e) => setDisputedInvoiceNumber(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono text-slate-800 text-xs"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Base Valuation Tariff (₹)</label>
                  <input
                    type="number"
                    value={disputedBaseFee}
                    onChange={(e) => setDisputedBaseFee(Number(e.target.value) || 0)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono font-bold text-slate-800 text-xs"
                  />
                </div>
              </div>

              {/* Editable Extra Charges */}
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-slate-800">Extra / Statutory Charges</label>
                  <span className="text-[11px] text-slate-500">Adjust out-of-pocket expenses</span>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Charge Heading (e.g. Travel, Archive Search)"
                    value={newDisputedExtraHeading}
                    onChange={(e) => setNewDisputedExtraHeading(e.target.value)}
                    className="flex-1 px-3 py-1.5 border border-slate-200 rounded-lg text-xs"
                  />
                  <input
                    type="number"
                    placeholder="₹ Amount"
                    value={newDisputedExtraAmount}
                    onChange={(e) => setNewDisputedExtraAmount(e.target.value === '' ? '' : Number(e.target.value))}
                    className="w-24 px-3 py-1.5 border border-slate-200 rounded-lg text-xs font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newDisputedExtraHeading.trim() || !newDisputedExtraAmount) return;
                      setDisputedExtraCharges([
                        ...disputedExtraCharges,
                        {
                          id: `EX-${Date.now()}`,
                          heading: newDisputedExtraHeading.trim(),
                          amount: Number(newDisputedExtraAmount),
                          description: newDisputedExtraDesc || 'Out-of-pocket statutory fee',
                        },
                      ]);
                      setNewDisputedExtraHeading('');
                      setNewDisputedExtraAmount('');
                      setNewDisputedExtraDesc('');
                    }}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white font-bold rounded-lg cursor-pointer"
                  >
                    + Add
                  </button>
                </div>

                {disputedExtraCharges.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    {disputedExtraCharges.map((c, idx) => (
                      <div
                        key={c.id || idx}
                        className="flex items-center justify-between p-2 bg-slate-50 border border-slate-200 rounded-lg"
                      >
                        <div>
                          <span className="font-semibold text-slate-800">{c.heading}</span>
                          {c.description && <span className="text-slate-400 ml-2">({c.description})</span>}
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-amber-800">+₹{(c.amount || 0).toLocaleString('en-IN')}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setDisputedExtraCharges(disputedExtraCharges.filter((_, i) => i !== idx))
                            }
                            className="text-rose-500 hover:text-rose-700 p-0.5 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Justification / Clarification Remarks */}
              <div className="pt-2 border-t border-slate-100">
                <label className="block font-bold text-slate-700 mb-1">
                  Valuation Agency Remarks & Rectification Justification <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={3}
                  placeholder="Provide detailed justification, rectified tariff notes, or statutory receipts reference..."
                  value={discrepancyReplyMessage}
                  onChange={(e) => setDiscrepancyReplyMessage(e.target.value)}
                  className="w-full p-2.5 border border-slate-200 rounded-lg focus:outline-hidden focus:border-rose-500 font-medium text-slate-800 text-xs"
                />
              </div>

              {/* Recalculated Financial Breakdown */}
              {(() => {
                const base = Number(disputedBaseFee) || 0;
                const extra = disputedExtraCharges.reduce((acc, c) => acc + (Number(c.amount) || 0), 0);
                const subTotal = base + extra;
                const gstRate = selectedDisputedInvoice.gstRatePercent || 18;
                const gst = Math.round(subTotal * (gstRate / 100));
                const total = subTotal + gst;
                return (
                  <div className="p-3.5 bg-emerald-50/80 border border-emerald-200 rounded-xl space-y-1.5">
                    <div className="flex justify-between text-slate-700">
                      <span>Base Valuation Tariff:</span>
                      <strong className="font-mono">₹{base.toLocaleString('en-IN')}</strong>
                    </div>
                    {extra > 0 && (
                      <div className="flex justify-between text-amber-800">
                        <span>Extra Charges Total:</span>
                        <strong className="font-mono">+₹{extra.toLocaleString('en-IN')}</strong>
                      </div>
                    )}
                    <div className="flex justify-between text-slate-700">
                      <span>Taxable Subtotal:</span>
                      <strong className="font-mono">₹{subTotal.toLocaleString('en-IN')}</strong>
                    </div>
                    <div className="flex justify-between text-slate-700">
                      <span>GST @ {gstRate}%:</span>
                      <strong className="font-mono">+₹{gst.toLocaleString('en-IN')}</strong>
                    </div>
                    <div className="flex justify-between text-emerald-950 font-extrabold text-sm pt-1 border-t border-emerald-200">
                      <span>Revised Total Payable:</span>
                      <strong className="font-mono text-emerald-800">₹{total.toLocaleString('en-IN')}</strong>
                    </div>
                  </div>
                );
              })()}
            </div>

            <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setSelectedDisputedInvoice(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                disabled={!disputedBaseFee || !discrepancyReplyMessage.trim()}
                onClick={handleResubmitDisputedInvoice}
                className={`px-5 py-2 text-xs font-bold text-white rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer ${
                  disputedBaseFee && discrepancyReplyMessage.trim()
                    ? 'bg-rose-600 hover:bg-rose-700 shadow-xs'
                    : 'bg-slate-300 cursor-not-allowed'
                }`}
              >
                <Send className="w-3.5 h-3.5" />
                <span>Resubmit Revised Invoice to Bank</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 7. MODAL: FULL PRINTABLE VALUATION TAX INVOICE & BILLING REPORT */}
      {viewingReportInvoice && (
        <BillingReportModal
          isOpen={Boolean(viewingReportInvoice)}
          invoice={viewingReportInvoice}
          agency={currentAgency}
          onClose={() => setViewingReportInvoice(null)}
        />
      )}

      {/* 8. SEPARATE WINDOW: CASE ACCESS DETAIL FOR VENDORS */}
      {selectedCaseDetail && (
        <VendorCaseDetailModal
          isOpen={Boolean(selectedCaseDetail)}
          onClose={() => setSelectedCaseDetail(null)}
          application={
            applications.find((a) => a.id === selectedCaseDetail.app.id) ||
            selectedCaseDetail.app
          }
          currentUser={currentUser}
          collateralId={selectedCaseDetail.collateralId}
          assignmentId={selectedCaseDetail.assignmentId}
          onPreviewDoc={onPreviewDoc}
          onOpenVendorAction={(app, actionType, assignmentId, collateralId) => {
            if (onOpenVendorAction) {
              onOpenVendorAction(app, actionType, assignmentId, collateralId);
            }
          }}
          onOpenQueryModal={onOpenQueryModal}
        />
      )}

      {/* 9. AGENCY REQUEST JOURNEY TRACKER MODAL */}
      {selectedJourneyTarget && (
        <AgencyRequestJourneyModal
          isOpen={Boolean(selectedJourneyTarget)}
          onClose={() => setSelectedJourneyTarget(null)}
          assignment={selectedJourneyTarget.assignment}
          application={
            applications.find((a) => a.id === selectedJourneyTarget.app.id) ||
            selectedJourneyTarget.app
          }
          collateral={selectedJourneyTarget.col}
          onOpenQuery={
            canQueryWorkspace
              ? () => {
                  const targetApp = selectedJourneyTarget.app;
                  setSelectedJourneyTarget(null);
                  onOpenQueryModal(targetApp);
                }
              : undefined
          }
        />
      )}

      {/* 10. FLOATING FIXED MORE ACTIONS MENU (MANDATE ROWS) */}
      {openActionMenu && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpenActionMenu(null)} />
          <div
            style={{
              top: openActionMenu.top,
              left: openActionMenu.left,
              transform: openActionMenu.openUpward ? 'translateY(-100%)' : undefined,
            }}
            className="fixed w-52 bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 z-50 text-left animate-in fade-in duration-100"
          >
            <button
              type="button"
              onClick={() => {
                const r = openActionMenu.req;
                const initDt = getInitiationDateTimeParts(r.assignment, r.application, r.requestId);
                const initLabel = initDt.time ? `${initDt.date}, ${initDt.time}` : initDt.date;
                setSelectedRequestDetail({
                  app: r.application,
                  requestId: r.requestId,
                  assignmentId: r.assignment?.assignmentId,
                  collateralId: r.collateral.collateralId,
                  initiationDateTimeLabel: initLabel,
                });
                setOpenActionMenu(null);
              }}
              className="w-full text-left px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-purple-50 hover:text-purple-900 flex items-center gap-2 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5 text-slate-400" />
              <span>View Complete Details</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const r = openActionMenu.req;
                setSelectedJourneyTarget({ assignment: r.assignment, app: r.application, col: r.collateral });
                setOpenActionMenu(null);
              }}
              className="w-full text-left px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-sky-50 hover:text-sky-900 flex items-center gap-2 cursor-pointer"
            >
              <Route className="w-3.5 h-3.5 text-sky-500" />
              <span>Track Request Journey</span>
            </button>

            {canAckTask &&
              (isReopenedRequest(openActionMenu.req) ||
                openActionMenu.req.assignment.vendorStatus === 'Acknowledged' ||
                openActionMenu.req.assignment.vendorStatus === 'Site Inspection Scheduled' ||
                openActionMenu.req.assignment.vendorStatus === 'Query Raised' ||
                openActionMenu.req.assignment.vendorStatus === 'Query Reverted' ||
                openActionMenu.req.assignment.vendorStatus === 'Query Resolved') && (
              <button
                type="button"
                onClick={() => {
                  const r = openActionMenu.req;
                  onOpenVendorAction(r.application, 'SCHEDULE_INSPECTION', r.assignment.assignmentId, r.collateral.collateralId);
                  setOpenActionMenu(null);
                }}
                className="w-full text-left px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-purple-50 hover:text-purple-900 flex items-center gap-2 cursor-pointer"
              >
                <Calendar className="w-3.5 h-3.5 text-purple-500" />
                <span>{openActionMenu.req.assignment.inspectionDate ? 'Reschedule Site Visit' : 'Schedule Site Visit'}</span>
              </button>
            )}

            {canQueryWorkspace && openActionMenu.req.revertedQuery && (
              <button
                type="button"
                onClick={() => {
                  const r = openActionMenu.req;
                  if (onResolveQuery && r.revertedQuery) {
                    onResolveQuery(r.application.id, r.revertedQuery.id, 'Agency verified bank revert clarification. Query resolved and closed.');
                  }
                  setOpenActionMenu(null);
                }}
                className="w-full text-left px-3.5 py-2 text-xs font-medium text-blue-700 hover:bg-blue-50 flex items-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 text-blue-600" />
                <span>Verify &amp; Close Clarification</span>
              </button>
            )}

            <div className="my-1 border-t border-slate-100" />

            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(openActionMenu.req.requestId);
                setOpenActionMenu(null);
              }}
              className="w-full text-left px-3.5 py-2 text-xs font-medium text-slate-500 hover:bg-slate-50 hover:text-slate-800 flex items-center gap-2 cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5 text-slate-400" />
              <span>Copy Request ID</span>
            </button>
          </div>
        </>
      )}

      {/* 11. FLOATING FIXED MORE ACTIONS MENU (INVOICE ROWS) */}
      {openInvoiceMenu && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpenInvoiceMenu(null)} />
          <div
            style={{
              top: openInvoiceMenu.top,
              left: openInvoiceMenu.left,
              transform: openInvoiceMenu.openUpward ? 'translateY(-100%)' : undefined,
            }}
            className="fixed w-48 bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 z-50 text-left animate-in fade-in duration-100"
          >
            {openInvoiceMenu.inv.status === 'DRAFT_GENERATED' ? (
              canGenerateBillingInvoice ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      const inv = openInvoiceMenu.inv;
                      setOpenInvoiceMenu(null);
                      handleOpenEditDraftModal(inv);
                    }}
                    className="w-full text-left px-3.5 py-2 text-xs font-medium text-amber-800 hover:bg-amber-50 flex items-center gap-2 cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5 text-amber-600" />
                    <span>Edit Draft Invoice</span>
                  </button>
                  {onDeleteInvoice && (
                    <button
                      type="button"
                      onClick={() => {
                        const invId = openInvoiceMenu.inv.invoiceId;
                        setOpenInvoiceMenu(null);
                        onDeleteInvoice(invId);
                      }}
                      className="w-full text-left px-3.5 py-2 text-xs font-medium text-rose-700 hover:bg-rose-50 flex items-center gap-2 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                      <span>Discard Draft</span>
                    </button>
                  )}
                </>
              ) : null
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    const inv = openInvoiceMenu.inv;
                    setOpenInvoiceMenu(null);
                    setViewingReportInvoice(inv);
                  }}
                  className="w-full text-left px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-purple-50 hover:text-purple-900 flex items-center gap-2 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5 text-purple-600" />
                  <span>View Billing Report</span>
                </button>

                {canQueryBillingInvoice && openInvoiceMenu.inv.status === 'DISPUTED' && (
                  <button
                    type="button"
                    onClick={() => {
                      const inv = openInvoiceMenu.inv;
                      setOpenInvoiceMenu(null);
                      handleOpenDisputedModal(inv);
                    }}
                    className="w-full text-left px-3.5 py-2 text-xs font-medium text-rose-700 hover:bg-rose-50 flex items-center gap-2 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-rose-600" />
                    <span>Edit &amp; Resubmit</span>
                  </button>
                )}

                {canDownloadBillingPdf && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        const inv = openInvoiceMenu.inv;
                        setOpenInvoiceMenu(null);
                        openBillingInvoicePrintWindow(inv, currentAgency);
                      }}
                      className="w-full text-left px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5 text-slate-500" />
                      <span>Print Invoice Window</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        const inv = openInvoiceMenu.inv;
                        setOpenInvoiceMenu(null);
                        downloadBillingInvoicePdf(inv, currentAgency);
                      }}
                      className="w-full text-left px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Download PDF</span>
                    </button>
                  </>
                )}
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
};
