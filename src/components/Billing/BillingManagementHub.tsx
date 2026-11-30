import React, { useState, useMemo, useEffect } from 'react';
import {
  Receipt,
  FileCheck,
  FileCheck2,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Search,
  Filter,
  Download,
  Eye,
  Plus,
  Building2,
  CreditCard,
  Check,
  X,
  Printer,
  ChevronRight,
  ShieldCheck,
  Coins,
  ArrowUpRight,
  Send,
  Calendar,
  Layers,
  FileSpreadsheet,
  CheckSquare,
  Square,
  Tag,
  MapPin,
  RotateCcw,
  Edit3,
  Trash2,
  Info,
  Compass,
  FileText,
  Pencil,
  ChevronDown,
  LayoutGrid,
  List,
  ArrowLeft,
  ExternalLink,
  MoreVertical,
  Lock,
  Save
} from 'lucide-react';
import {
  BillingInvoice,
  BillingInvoiceExtraCharge,
  BillingBatchItem,
  UserProfile,
  ValuationApplication,
  ParentVendor,
  BankBranch,
  ServiceTierMaster,
  VendorAssignment,
  CollateralEntry,
  AgencyAgreement,
  ExtraChargeMaster,
  InitiationCodeMaster,
  FiApplication,
} from '../../types';
import {
  matchVendorTariffRate,
  INITIAL_SERVICE_TIER_MASTERS,
  checkVendorAgreementTariffEligibility,
  getFiDefaultInitiationCode,
  getFiDefaultTierForAddressType,
} from '../../utils/tariffHelpers';
import {
  isAgencyRequestClosed,
  getAssignmentRequestId,
  isAssignmentCancelled,
  normalizeValuationRequestId,
} from '../../utils/statusHelpers';
import {
  FI_ADDRESS_TYPE_LABELS,
  getFiVerificationUnits,
  isFiAssignmentCancelled,
  isFiAssignmentSubmitted,
  normalizeFiRequestId,
} from '../../utils/fiStatusHelpers';
import { BillingReportModal } from './BillingReportModal';
import {
  BillingRbacMatrixState,
  RbacMatrixState,
  hasBillingPermission,
  isVendorProfile,
} from '../../utils/rbac';
import {
  generateStandardInvoiceNumber,
  formatBillingCycleLabel,
  syncInvoiceNumberMonth,
  isStandardInvoiceNumber,
} from '../../utils/invoiceNumber';

export interface SelectedExtraChargeTag {
  id: string;
  code: string;
  name: string;
  amount: number;
  remarks?: string;
}

export interface UnbilledChargeSaveEntry {
  domain: 'VALUATION' | 'FI';
  appId: string;
  unitOrCollateralId: string;
  assignmentId: string;
  requestId: string;
  extraCharges: SelectedExtraChargeTag[];
  extraChargesAmount: number;
  extraChargeRemarks: string;
  discountAmount: number;
  discountRemarks?: string;
}

export interface UnbilledRequestItem {
  key: string;
  domain: 'VALUATION' | 'FI';
  requestId: string;
  appId: string;
  application: ValuationApplication;
  collateralId: string;
  collateral: CollateralEntry;
  borrowerName: string;
  collateralType: string;
  city: string;
  branchName: string;
  branchCode: string;
  assessedValue: number;
  visitDate: string;
  agencyId: string;
  agencyName: string;
  actualDistanceKm: number;
  serviceGeoLimitKm: number;
  isOutstation: boolean;
  outstationSurchargeFee: number;
  baseTariff: number;
  extraChargesAmount: number;
  extraChargeRemarks: string;
  selectedExtraCharges?: SelectedExtraChargeTag[];
  discountAmount: number;
  discountRemarks: string;
  totalEstimated: number;
  assignment: VendorAssignment;
  derivedTariffDesc?: string;
  matchedAgreementId?: string;
  serviceTierCode?: string;
  serviceTierName?: string;
  initiationCode?: string;
  initiationCodeName?: string;
}

interface BillingManagementHubProps {
  invoices: BillingInvoice[];
  applications: ValuationApplication[];
  fiApplications?: FiApplication[];
  vendors: ParentVendor[];
  branches?: BankBranch[];
  serviceTiers?: ServiceTierMaster[];
  agencyAgreements?: AgencyAgreement[];
  extraChargeMasters?: ExtraChargeMaster[];
  initiationCodes?: InitiationCodeMaster[];
  currentUser: UserProfile | null;
  rbacMatrix?: RbacMatrixState;
  billingRbacMatrix?: BillingRbacMatrixState;
  activeSubmenuTab?: 'UNBILLED' | 'INVOICES';
  onSubmenuChange?: (submenu: 'UNBILLED' | 'INVOICES') => void;
  initialSubmenuTab?: 'UNBILLED' | 'INVOICES';
  initialStatusFilter?: string;
  onValidateInvoice: (
    invoiceId: string,
    action: 'APPROVE' | 'DISPUTE',
    remarks: string,
    paymentRef?: string
  ) => void;
  onSubmitInvoice: (invoice: BillingInvoice) => void;
  onDeleteInvoice?: (invoiceId: string) => void;
  onSaveUnbilledCharges?: (entries: UnbilledChargeSaveEntry[]) => void;
  onNavigateToApp?: (appId: string, domain?: 'VALUATION' | 'FI', collateralId?: string) => void;
}

export const BillingManagementHub: React.FC<BillingManagementHubProps> = ({
  invoices,
  applications,
  fiApplications = [],
  vendors,
  branches = [],
  serviceTiers = INITIAL_SERVICE_TIER_MASTERS,
  agencyAgreements = [],
  extraChargeMasters = [],
  initiationCodes = [],
  currentUser,
  rbacMatrix,
  billingRbacMatrix,
  activeSubmenuTab,
  onSubmenuChange,
  initialSubmenuTab = 'UNBILLED',
  initialStatusFilter = 'ALL',
  onValidateInvoice,
  onSubmitInvoice,
  onDeleteInvoice,
  onSaveUnbilledCharges,
  onNavigateToApp,
}) => {
  const isVendor = isVendorProfile(currentUser);
  const canViewInvoices = isVendor
    ? hasBillingPermission(currentUser, 'viewInvoices', billingRbacMatrix)
    : currentUser?.role !== 'VIEW_ONLY';
  const canGenerateInvoice = isVendor
    ? hasBillingPermission(currentUser, 'generateInvoice', billingRbacMatrix)
    : false;
  const canDownloadInvoicePdf = isVendor
    ? hasBillingPermission(currentUser, 'downloadInvoicePdf', billingRbacMatrix)
    : true;
  const canApplyExtraCharges = isVendor
    ? hasBillingPermission(currentUser, 'applyExtraCharges', billingRbacMatrix)
    : true;
  const canQueryInvoice = isVendor
    ? hasBillingPermission(currentUser, 'queryInvoice', billingRbacMatrix)
    : false;
  const canViewSettlementLedger = isVendor
    ? hasBillingPermission(currentUser, 'viewSettlementLedger', billingRbacMatrix)
    : true;

  // Delete invoice privilege restricted strictly to Rupesh Raipur's login user ID
  const canDeleteInvoiceRecord =
    !isVendor &&
    Boolean(onDeleteInvoice) &&
    (currentUser?.email?.toLowerCase() === 'rupeshraipur@gmail.com' ||
      currentUser?.id === 'USR-BANK-01');

  // Submenu Switcher: In Bank User role, only Invoices view is accessible; enforce vendor billing RBAC
  const resolveAllowedSubmenu = (requested?: 'UNBILLED' | 'INVOICES'): 'UNBILLED' | 'INVOICES' => {
    if (!isVendor) return 'INVOICES';
    const target: 'UNBILLED' | 'INVOICES' =
      requested || (initialSubmenuTab === 'INVOICES' ? 'INVOICES' : 'UNBILLED');
    if (target === 'UNBILLED' && !canGenerateInvoice && canViewInvoices) return 'INVOICES';
    if (target === 'INVOICES' && !canViewInvoices && canGenerateInvoice) return 'UNBILLED';
    return target;
  };
  const [activeSubmenu, setActiveSubmenu] = useState<'UNBILLED' | 'INVOICES'>(() =>
    resolveAllowedSubmenu(activeSubmenuTab)
  );

  useEffect(() => {
    if (!isVendor) {
      setActiveSubmenu('INVOICES');
    } else {
      setActiveSubmenu(resolveAllowedSubmenu(activeSubmenuTab));
    }
  }, [activeSubmenuTab, isVendor, canGenerateInvoice, canViewInvoices]);

  const handleSwitchSubmenu = (tab: 'UNBILLED' | 'INVOICES') => {
    const resolved = resolveAllowedSubmenu(tab);
    setActiveSubmenu(resolved);
    onSubmenuChange?.(resolved);
  };

  // Global filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCityFilter, setSelectedCityFilter] = useState('ALL');
  const [invoiceStatusFilter, setInvoiceStatusFilter] = useState<string>(() =>
    !isVendor && initialStatusFilter === 'DRAFT_GENERATED' ? 'ALL' : initialStatusFilter
  );

  useEffect(() => {
    if (initialStatusFilter) {
      setInvoiceStatusFilter(
        !isVendor && initialStatusFilter === 'DRAFT_GENERATED' ? 'ALL' : initialStatusFilter
      );
    }
  }, [initialStatusFilter, isVendor]);

  useEffect(() => {
    if (!isVendor && invoiceStatusFilter === 'DRAFT_GENERATED') {
      setInvoiceStatusFilter('ALL');
    }
  }, [isVendor, invoiceStatusFilter]);

  // Multi-Selection for Unbilled Requests (City-wise batch billing)
  const [selectedUnbilledKeys, setSelectedUnbilledKeys] = useState<Set<string>>(new Set());

  // Batch Invoice Generator Modal State
  const [isBatchModalOpen, setIsBatchModalOpen] = useState(false);
  const [batchModalItems, setBatchModalItems] = useState<UnbilledRequestItem[]>([]);
  const [batchInvoiceNumber, setBatchInvoiceNumber] = useState('');
  const [batchBillingMonth, setBatchBillingMonth] = useState('August 2026');

  // Draft Invoice Editing Modal State (Full lifecycle: edit request IDs, charges, and final submit)
  const [isEditDraftModalOpen, setIsEditDraftModalOpen] = useState(false);
  const [editingDraftInvoice, setEditingDraftInvoice] = useState<BillingInvoice | null>(null);
  const [draftInvoiceNumber, setDraftInvoiceNumber] = useState('');
  const [draftBillingMonth, setDraftBillingMonth] = useState('August 2026');
  const [draftBatchItems, setDraftBatchItems] = useState<BillingBatchItem[]>([]);
  const [selectedUnbilledKeyToAdd, setSelectedUnbilledKeyToAdd] = useState<string>('');
  // User-selected custom extra charges on Unbilled Cases grid before draft/invoice creation
  const [unbilledItemExtras, setUnbilledItemExtras] = useState<
    Record<
      string,
      {
        extraCharges: {
          id: string;
          code?: string;
          heading: string;
          amount: number;
          rateUnit?: string;
          remarks?: string;
        }[];
        totalAmount: number;
        remarks: string;
      }
    >
  >({});
  // User-entered request-level discounts on Unbilled Cases grid before draft/invoice creation
  const [unbilledItemDiscounts, setUnbilledItemDiscounts] = useState<Record<string, number>>({});
  const [dirtyChargeKeys, setDirtyChargeKeys] = useState<Set<string>>(new Set());
  const [saveFeedbackMessage, setSaveFeedbackMessage] = useState<string | null>(null);

  // Bulk Extra Charges selection keys inside Select Extra Charges modal (mode: 'BULK_UNBILLED')
  const [bulkExtraChargeKeys, setBulkExtraChargeKeys] = useState<Set<string>>(new Set());

  const handleUpdateUnbilledDiscount = (itemKey: string, rawVal: string) => {
    const parsed = rawVal.trim() === '' ? 0 : Math.max(0, Number(rawVal) || 0);
    setUnbilledItemDiscounts((prev) => ({
      ...prev,
      [itemKey]: parsed,
    }));
    setDirtyChargeKeys((prev) => {
      const next = new Set(prev);
      next.add(itemKey);
      return next;
    });
    setSaveFeedbackMessage(null);
  };

  const [activeExtraChargeModal, setActiveExtraChargeModal] = useState<{
    mode: 'BATCH' | 'DRAFT' | 'DRAFT_DETAIL' | 'UNBILLED' | 'BULK_UNBILLED';
    itemKey: string;
    invoiceId?: string;
    itemIndex?: number;
    requestId: string;
    borrowerName: string;
    collateralType: string;
    agencyId?: string;
    agencyName?: string;
    agreementId?: string;
    baseTariff?: number;
    actualDistanceKm?: number;
    serviceGeoLimitKm?: number;
  } | null>(null);
  const [customExtraHeading, setCustomExtraHeading] = useState('');
  const [customExtraAmount, setCustomExtraAmount] = useState<number | ''>('');

  // Dedicated Full-Screen View for an Invoice (Upon clicking on Invoice number)
  const [viewingInvoiceScreen, setViewingInvoiceScreen] = useState<BillingInvoice | null>(null);
  const [invoicePendingDelete, setInvoicePendingDelete] = useState<BillingInvoice | null>(null);

  // Inline editable line items state when viewing a Draft invoice on the full-screen detail view
  const [draftDetailItems, setDraftDetailItems] = useState<BillingBatchItem[] | null>(null);
  const [draftDetailInvoiceId, setDraftDetailInvoiceId] = useState<string | null>(null);
  const [draftDetailDirty, setDraftDetailDirty] = useState(false);
  const [draftDetailRemarks, setDraftDetailRemarks] = useState<string | null>(null);
  const [draftDetailSavedNotice, setDraftDetailSavedNotice] = useState(false);

  // Modal for viewing itemized extra charges details from grid link
  const [viewingExtraChargesModal, setViewingExtraChargesModal] = useState<{
    requestId: string;
    appId?: string;
    customerName: string;
    extraCharges: BillingInvoiceExtraCharge[];
    actualDistanceKm?: number;
    serviceGeoLimitKm?: number;
    totalAmount: number;
  } | null>(null);

  // Invoice Grid Detailed View & Inline Expansion State
  const [expandedInvoiceIds, setExpandedInvoiceIds] = useState<Set<string>>(new Set());
  const [invoiceGridViewMode, setInvoiceGridViewMode] = useState<'DETAILED' | 'COMPACT'>('COMPACT');
  const [openInvoiceMenu, setOpenInvoiceMenu] = useState<{
    inv: BillingInvoice;
    top: number;
    left: number;
    openUpward: boolean;
  } | null>(null);

  const toggleInvoiceExpand = (invId: string) => {
    setExpandedInvoiceIds((prev) => {
      const next = new Set(prev);
      if (next.has(invId)) next.delete(invId);
      else next.add(invId);
      return next;
    });
  };

  // Invoice Detail / Scrutiny Drawer & Print Modal
  const [selectedInvoiceForDetail, setSelectedInvoiceForDetail] = useState<BillingInvoice | null>(null);
  const [printInvoiceTarget, setPrintInvoiceTarget] = useState<BillingInvoice | null>(null);

  // Validation / Dispute Action Modal State (For Bank Users)
  const [isValidationModalOpen, setIsValidationModalOpen] = useState(false);
  const [validationTarget, setValidationTarget] = useState<BillingInvoice | null>(null);
  const [validationAction, setValidationAction] = useState<'APPROVE' | 'DISPUTE'>('APPROVE');
  const [validationRemarks, setValidationRemarks] = useState('');
  const [paymentRefNumber, setPaymentRefNumber] = useState(`CMS/NEFT/${Date.now().toString().slice(-6)}`);

  // Disputed Invoice Edit & Resubmit Modal State (For Agency User)
  const [isResubmitModalOpen, setIsResubmitModalOpen] = useState(false);
  const [resubmitTargetInvoice, setResubmitTargetInvoice] = useState<BillingInvoice | null>(null);
  const [resubmitItems, setResubmitItems] = useState<BillingBatchItem[]>([]);
  const [resubmitInvoiceNumber, setResubmitInvoiceNumber] = useState('');
  const [resubmitVendorRemarks, setResubmitVendorRemarks] = useState('');

  // Helper: Short, clean label for extra charges in grid cells
  const getShortChargeLabel = (name: string, code?: string): string => {
    if (code && code !== 'EXTRA' && code !== 'CUSTOM') {
      if (code === 'OGL') return 'OGL Travel';
      if (code === 'URGENT_TAT') return 'Urgent TAT';
      if (code === 'KIADB_SURVEY') return 'Land Survey';
      if (code === 'GOVT_SEARCH') return 'SRO Search';
      if (code === 'HIGH_VALUE_SURCHARGE') return 'High-Value';
      return code;
    }
    const clean = name.split(':')[0].trim();
    if (clean.toLowerCase().includes('geo limit') || clean.toLowerCase().includes('per km') || clean.toLowerCase().includes('ogl')) {
      return 'OGL Travel';
    }
    if (clean.toLowerCase().includes('urgent') || clean.toLowerCase().includes('tat')) {
      return 'Urgent TAT';
    }
    if (clean.toLowerCase().includes('survey')) {
      return 'Land Survey';
    }
    if (clean.toLowerCase().includes('verification') || clean.toLowerCase().includes('search')) {
      return 'Verification';
    }
    if (clean.length > 18) return clean.slice(0, 15) + '...';
    return clean;
  };

  // Helper: Locate matching Agency Agreement for an agency (prefers active agreements, matches ID/vendor/name)
  const findAgreementForAgency = (
    agencyId?: string,
    agencyName?: string,
    agreementId?: string
  ): AgencyAgreement | undefined => {
    if (!Array.isArray(agencyAgreements) || agencyAgreements.length === 0) return undefined;

    if (agreementId) {
      const byAgrId = agencyAgreements.find(
        (agr) => agr.agreementId?.trim().toLowerCase() === agreementId.trim().toLowerCase()
      );
      if (byAgrId) return byAgrId;
    }

    const vendorObj = agencyId
      ? vendors.find((v) => v.parentVendorId === agencyId)
      : agencyName
      ? vendors.find((v) => v.agencyName?.trim().toLowerCase() === agencyName.trim().toLowerCase())
      : undefined;

    const candidateVendorIds = Array.from(
      new Set([agencyId, vendorObj?.parentVendorId].filter((v): v is string => Boolean(v && v.trim())))
    ).map((v) => v.trim());

    const candidateNames = Array.from(
      new Set([agencyName, vendorObj?.agencyName].filter((n): n is string => Boolean(n && n.trim())))
    ).map((n) => n.trim().toLowerCase());

    const isActiveAgr = (agr: AgencyAgreement) => {
      const s = (agr.status || '').toUpperCase();
      return s !== 'EXPIRED' && s !== 'INACTIVE' && s !== 'SUSPENDED';
    };
    const matchesId = (agr: AgencyAgreement) =>
      candidateVendorIds.some(
        (vid) =>
          (agr.linkedVendorId && agr.linkedVendorId.trim() === vid) ||
          (agr.parentVendorId && agr.parentVendorId.trim() === vid)
      ) ||
      Boolean(vendorObj?.agreementId && agr.agreementId === vendorObj.agreementId);

    const matchesExactName = (agr: AgencyAgreement) =>
      Boolean(
        agr.agencyName &&
          candidateNames.includes(agr.agencyName.trim().toLowerCase())
      );

    const matchesPartialName = (agr: AgencyAgreement) => {
      if (!agr.agencyName) return false;
      const a1 = agr.agencyName.trim().toLowerCase();
      if (a1.length < 3) return false;
      return candidateNames.some((n) => n.length >= 3 && (a1.includes(n) || n.includes(a1)));
    };

    return (
      agencyAgreements.find((a) => isActiveAgr(a) && matchesId(a)) ||
      agencyAgreements.find((a) => isActiveAgr(a) && matchesExactName(a)) ||
      agencyAgreements.find(matchesId) ||
      agencyAgreements.find(matchesExactName) ||
      agencyAgreements.find((a) => isActiveAgr(a) && matchesPartialName(a)) ||
      agencyAgreements.find(matchesPartialName) ||
      (agencyAgreements.length === 1 ? agencyAgreements[0] : undefined)
    );
  };

  // Helper: Resolve numeric Service Geo Limit (KM) from Agency Agreement first, then fallback
  const resolveAgreementGeoLimitKm = (
    agencyId?: string,
    agencyName?: string,
    fallbackLimit?: number,
    agreementId?: string
  ): number => {
    const matchedAgreement = findAgreementForAgency(agencyId, agencyName, agreementId);
    if (
      matchedAgreement &&
      matchedAgreement.serviceGeoLimit !== undefined &&
      matchedAgreement.serviceGeoLimit !== null
    ) {
      const match = String(matchedAgreement.serviceGeoLimit).match(/(\d+(?:\.\d+)?)/);
      if (match && Number(match[1]) > 0) {
        return Number(match[1]);
      }
    }
    return fallbackLimit && fallbackLimit > 0 ? fallbackLimit : 25;
  };

  // Helper: Retrieve agency extra charges strictly from the matched Agency Agreement (honoring Master unit & rates)
  const getAgencyAgreementExtraCharges = (
    agencyId?: string,
    agencyName?: string,
    actualDistanceKm?: number,
    serviceGeoLimitKm?: number,
    agreementId?: string,
    baseTariff?: number
  ) => {
    const list: {
      id: string;
      code: string;
      name: string;
      unit: 'PER_KM' | 'FIXED' | 'PERCENT';
      ratePerKm?: number;
      ratePercent?: number;
      excessKm?: number;
      amount: number;
      notes?: string;
      isWithinLimit?: boolean;
      agreementId?: string;
      agreementAgencyName?: string;
      geoLimitKm?: number;
      fromAgreement?: boolean;
    }[] = [];
    const seenKeys = new Set<string>();

    const matchedAgreement = findAgreementForAgency(agencyId, agencyName, agreementId);
    const resolvedGeoFromAgr = matchedAgreement
      ? resolveAgreementGeoLimitKm(agencyId, agencyName, serviceGeoLimitKm, matchedAgreement.agreementId)
      : Number(serviceGeoLimitKm) || 25;

    const actualDist = Number(actualDistanceKm) || 0;
    const geoLimit = resolvedGeoFromAgr;
    const differenceKm = actualDist - geoLimit;
    const excessKm = Math.max(0, differenceKm);
    const resolvedBase = Number(baseTariff) || 0;

    const findExtraChargeMaster = (chargeType?: string, notes?: string) => {
      if (!Array.isArray(extraChargeMasters) || extraChargeMasters.length === 0) return undefined;
      const typeNorm = (chargeType || '').trim().toLowerCase();
      const notesNorm = (notes || '').trim().toLowerCase();
      if (typeNorm) {
        const byCode = extraChargeMasters.find(
          (em) => em.chargeCode?.trim().toLowerCase() === typeNorm
        );
        if (byCode) return byCode;
        const byId = extraChargeMasters.find(
          (em) => em.id?.trim().toLowerCase() === typeNorm
        );
        if (byId) return byId;
        const byName = extraChargeMasters.find(
          (em) => em.chargeName?.trim().toLowerCase() === typeNorm
        );
        if (byName) return byName;
      }
      if (notesNorm) {
        return extraChargeMasters.find(
          (em) => em.chargeName?.trim().toLowerCase() === notesNorm
        );
      }
      return undefined;
    };

    const resolveChargeUnit = (
      masterUnit: ExtraChargeMaster['unit'] | undefined,
      chargeCode: string,
      chargeName: string
    ): 'PER_KM' | 'FIXED' | 'PERCENT' => {
      if (masterUnit === 'PER_KM' || masterUnit === 'FIXED' || masterUnit === 'PERCENT') {
        return masterUnit;
      }
      const codeUpper = chargeCode.trim().toUpperCase();
      const nameLower = chargeName.trim().toLowerCase();
      if (/\b(flat|fixed)\b/i.test(nameLower) || /(_FLAT|_FIXED)$/i.test(codeUpper)) {
        return 'FIXED';
      }
      if (codeUpper === 'OGL' || /per\s*km|\/\s*km/i.test(nameLower)) {
        return 'PER_KM';
      }
      return 'FIXED';
    };

    // When a matching Agency Agreement exists, strictly expose ONLY the active extra charges mapped in that agreement
    if (matchedAgreement) {
      const agreementExtras = Array.isArray(matchedAgreement.extraCharges)
        ? matchedAgreement.extraCharges
        : [];

      agreementExtras.forEach((ec, idx) => {
        if (ec.status === 'Inactive' || (ec as any).isActive === false) return;

        const masterMatch = findExtraChargeMaster(ec.chargeType, ec.notes);
        const code = (ec.chargeType || masterMatch?.chargeCode || 'EXTRA').trim();
        const name = masterMatch?.chargeName || ec.notes || code || 'Extra Charge';
        const unit = resolveChargeUnit(masterMatch?.unit, code, name);

        const rate = Number(ec.charge) || 0;
        let calculatedAmount = rate;
        let calculatedNotes =
          ec.notes || masterMatch?.description || `Agreed Rate (${matchedAgreement.agreementId})`;

        if (unit === 'PER_KM') {
          calculatedAmount = excessKm > 0 ? Math.round(excessKm * rate) : 0;
          calculatedNotes =
            excessKm === 0
              ? `Within ${geoLimit} km geo limit (${actualDist} km actual) • Excess: 0 km -> ₹0`
              : `${excessKm} km excess over ${geoLimit} km limit (${actualDist} km actual) @ ₹${rate}/km (${matchedAgreement.agreementId}) = ₹${calculatedAmount.toLocaleString('en-IN')}`;
        } else if (unit === 'PERCENT') {
          calculatedAmount = resolvedBase > 0 ? Math.round((resolvedBase * rate) / 100) : 0;
          calculatedNotes =
            resolvedBase > 0
              ? `${rate}% of ₹${resolvedBase.toLocaleString('en-IN')} base tariff (${matchedAgreement.agreementId}) = ₹${calculatedAmount.toLocaleString('en-IN')}`
              : ec.notes || `${rate}% of base tariff (${matchedAgreement.agreementId})`;
        }

        const dedupKey = `${(ec.id || idx)}::${code.toUpperCase()}::${name.toLowerCase()}`;
        if (!seenKeys.has(dedupKey)) {
          seenKeys.add(dedupKey);
          list.push({
            id: ec.id || `${matchedAgreement.agreementId}-EC-${idx}`,
            code,
            name,
            unit,
            ratePerKm: unit === 'PER_KM' ? rate : undefined,
            ratePercent: unit === 'PERCENT' ? rate : undefined,
            excessKm: unit === 'PER_KM' ? excessKm : undefined,
            amount: calculatedAmount,
            notes: calculatedNotes,
            isWithinLimit: unit === 'PER_KM' && excessKm === 0,
            agreementId: matchedAgreement.agreementId,
            agreementAgencyName: matchedAgreement.agencyName,
            geoLimitKm: geoLimit,
            fromAgreement: true,
          });
        }
      });

      return list;
    }

    // Fallback only when no Agency Agreement exists for this agency: use active Extra Charge Masters
    if (Array.isArray(extraChargeMasters)) {
      extraChargeMasters.forEach((em) => {
        if (em.isActive === false || (em as any).status === 'INACTIVE') return;
        const unit = resolveChargeUnit(em.unit, em.chargeCode || '', em.chargeName || '');
        const rate = Number(em.defaultAmount) || 0;
        let calculatedAmount = rate;
        let calculatedNotes = em.description;

        if (unit === 'PER_KM') {
          calculatedAmount = excessKm > 0 ? Math.round(excessKm * rate) : 0;
          calculatedNotes =
            excessKm === 0
              ? `Within ${geoLimit} km geo limit (${actualDist} km actual) • Excess: 0 km -> ₹0`
              : `${excessKm} km excess over ${geoLimit} km limit (${actualDist} km actual) @ ₹${rate}/km = ₹${calculatedAmount.toLocaleString('en-IN')}`;
        } else if (unit === 'PERCENT') {
          calculatedAmount = resolvedBase > 0 ? Math.round((resolvedBase * rate) / 100) : 0;
          calculatedNotes =
            resolvedBase > 0
              ? `${rate}% of ₹${resolvedBase.toLocaleString('en-IN')} base tariff = ₹${calculatedAmount.toLocaleString('en-IN')}`
              : em.description || `${rate}% of base tariff`;
        }

        const dedupKey = `${em.chargeCode.toUpperCase()}::${em.chargeName.toLowerCase()}`;
        if (!seenKeys.has(dedupKey)) {
          seenKeys.add(dedupKey);
          list.push({
            id: em.id,
            code: em.chargeCode,
            name: em.chargeName,
            unit,
            ratePerKm: unit === 'PER_KM' ? rate : undefined,
            ratePercent: unit === 'PERCENT' ? rate : undefined,
            excessKm: unit === 'PER_KM' ? excessKm : undefined,
            amount: calculatedAmount,
            notes: calculatedNotes,
            isWithinLimit: unit === 'PER_KM' && excessKm === 0,
            geoLimitKm: geoLimit,
            fromAgreement: false,
          });
        }
      });
    }

    return list;
  };

  // Helper: Automatically compute distance-based OGL extra charge when actual distance exceeds Geo Limit
  const getAutoDistanceExtraCharges = (
    agencyId: string | undefined,
    agencyName: string | undefined,
    actualDist: number,
    geoLimit: number
  ): SelectedExtraChargeTag[] => {
    if (!(actualDist > geoLimit)) return [];
    const agreementCharges = getAgencyAgreementExtraCharges(
      agencyId,
      agencyName,
      actualDist,
      geoLimit
    );
    const perKmCharge = agreementCharges.find(
      (c) => c.unit === 'PER_KM' && Number(c.amount) > 0
    );
    if (!perKmCharge) return [];
    return [
      {
        id: perKmCharge.id,
        code: perKmCharge.code || 'OGL',
        name: perKmCharge.name,
        amount: perKmCharge.amount,
        remarks:
          perKmCharge.notes ||
          `${perKmCharge.excessKm} km excess @ ₹${perKmCharge.ratePerKm}/km`,
      },
    ];
  };

  // Helper: Derive Base Tariff strictly based on combination of Service Tier + Initiation Code as defined in the selected Agency Agreement
  const deriveTariffFromAgreement = (
    parentVendorId: string | undefined,
    agencyName: string | undefined,
    col: CollateralEntry | undefined,
    asg: VendorAssignment | undefined,
    app: ValuationApplication | undefined
  ) => {
    const colTierCode = (col?.serviceTierCode || app?.serviceTierCode || asg?.serviceTierCode || '').trim();
    const matchedServiceTier = serviceTiers.find(
      (st) =>
        (colTierCode && st.tierCode?.toLowerCase() === colTierCode.toLowerCase()) ||
        (col?.serviceTierName && st.tierName?.toLowerCase() === col.serviceTierName.trim().toLowerCase())
    );

    const colTierName = (
      col?.serviceTierName ||
      matchedServiceTier?.tierName ||
      app?.serviceTierName ||
      asg?.serviceTierName ||
      colTierCode
    ).trim();

    const reqInitCode = (
      asg?.initiationCode ||
      app?.initiationCode ||
      asg?.requestType ||
      app?.requestType ||
      'NEW'
    ).trim();

    const resolvedVendorId =
      parentVendorId ||
      asg?.parentVendorId ||
      (asg as any)?.vendorId ||
      (agencyName
        ? vendors.find((v) => v.agencyName?.trim().toLowerCase() === agencyName.trim().toLowerCase())?.parentVendorId
        : undefined) ||
      '';

    if (resolvedVendorId && (colTierCode || colTierName)) {
      const eligibility = checkVendorAgreementTariffEligibility(
        resolvedVendorId,
        colTierCode,
        colTierName,
        reqInitCode,
        agencyAgreements,
        serviceTiers,
        initiationCodes,
        vendors
      );

      if (eligibility.isEligible && typeof eligibility.tariffAmount === 'number' && eligibility.tariffAmount > 0) {
        return {
          baseTariff: eligibility.tariffAmount,
          derivedTariffDesc: `${eligibility.matchedTariff?.serviceTier || eligibility.serviceTierName} (${eligibility.matchedTariff?.serviceType || eligibility.serviceType}): ₹${eligibility.tariffAmount.toLocaleString('en-IN')}`,
          matchedAgreementId: eligibility.agreement?.agreementId,
        };
      }
    }

    // Fallback to stamped assignment fee or service tier standard base fee (without bleeding across unrelated agencies)
    const fallbackFee = asg?.vendorFee || matchedServiceTier?.standardBaseFee || 6500;
    return {
      baseTariff: fallbackFee,
      derivedTariffDesc: `Base Rate: ₹${fallbackFee.toLocaleString('en-IN')}`,
      matchedAgreementId: undefined,
    };
  };

  // Extract set of already billed keys (avoiding blanket app.id blocking of other collaterals)
  const billedKeysSet = useMemo(() => {
    const set = new Set<string>();
    invoices.forEach((inv) => {
      if (inv.status === 'CANCELLED') return;
      if (inv.requestId) set.add(inv.requestId);
      if (inv.collateralId && inv.appId) {
        set.add(`${inv.appId}-${inv.collateralId}`);
      }
      if (inv.batchItems) {
        inv.batchItems.forEach((bi) => {
          if (bi.requestId) set.add(bi.requestId);
          if (bi.assignmentId) set.add(bi.assignmentId);
          if (bi.appId && bi.collateralId) {
            set.add(`${bi.appId}-${bi.collateralId}`);
            if (inv.parentVendorId) {
              set.add(`${bi.appId}-${bi.collateralId}-${inv.parentVendorId}`);
            }
          }
        });
      }
      if (inv.items) {
        inv.items.forEach((it) => {
          if (it.requestId) set.add(it.requestId);
          if (it.assignmentId) set.add(it.assignmentId);
          if (it.appId && it.collateralId) {
            set.add(`${it.appId}-${it.collateralId}`);
          }
        });
      }
    });
    return set;
  }, [invoices]);

  // Extract all Unbilled Cases where report has been submitted
  const allUnbilledCases = useMemo<UnbilledRequestItem[]>(() => {
    const list: UnbilledRequestItem[] = [];

    applications.forEach((app) => {
      if (app.isRevoked) return;

      const collaterals =
        app.collateralsList && app.collateralsList.length > 0
          ? app.collateralsList
          : app.collaterals && app.collaterals.length > 0
          ? app.collaterals
          : [
              {
                collateralId: app.collateralId || 'COL-001',
                collateralNumber: app.collateralNumber || app.collateralId || 'COL-001',
                propertyType: app.collateral?.propertyType || 'Residential Apartment',
                propertyAddress: app.collateral?.propertyAddress || '',
                city: app.collateral?.city || app.loan?.branchCity || 'Bengaluru',
                financials: app.collateral?.financials,
                assignedVendors: app.assignedVendors || (app.vendor ? [app.vendor] : []),
              },
            ];

      collaterals.forEach((col, colIdx) => {
        if (col.isCancelled || col.isWaivedOff || col.status === 'WAIVED_OFF') return;
        const vendorsForCol =
          Array.isArray(col.assignedVendors) && col.assignedVendors.length > 0
            ? col.assignedVendors
            : app.assignedVendors || (app.vendor ? [app.vendor] : []);

        vendorsForCol.forEach((asg, asgIdx) => {
          if (isAssignmentCancelled(asg)) return;

          // Check if report has been submitted
          const isSubmitted =
            asg.vendorStatus === 'Report Submitted' ||
            isAgencyRequestClosed(asg) ||
            app.currentStage === 'REPORT_SUBMITTED' ||
            app.currentStage === 'FINAL_ACCEPTANCE' ||
            app.currentStage === 'COMPLETED' ||
            app.currentStage === 'BANK_REVIEW';

          if (!isSubmitted) return;

          // Check vendor permission isolation if vendor user
          if (isVendor && currentUser?.parentVendorId) {
            if (asg.parentVendorId && asg.parentVendorId !== currentUser.parentVendorId) return;
          }

          const reqId =
            asg.requestId ||
            getAssignmentRequestId(asg, app.id, colIdx, app);

          // Check if already billed
          if (
            billedKeysSet.has(reqId) ||
            billedKeysSet.has(asg.assignmentId) ||
            billedKeysSet.has(`${app.id}-${col.collateralId}`)
          ) {
            return;
          }

          // Vendor details & Tariff derivation based on Agency Agreement combination
          const vendorObj =
            vendors.find((v) => v.parentVendorId === asg.parentVendorId) ||
            vendors[0];

          const { baseTariff, derivedTariffDesc, matchedAgreementId } = deriveTariffFromAgreement(
            asg.parentVendorId,
            asg.agencyName || vendorObj?.agencyName,
            col,
            asg,
            app
          );

          // Determine property distance and Geo Limit (Agreement takes precedence)
          const geoLimit = resolveAgreementGeoLimitKm(
            vendorObj?.parentVendorId || asg.parentVendorId,
            asg.agencyName || vendorObj?.agencyName,
            asg.serviceGeoLimitKm || vendorObj?.serviceGeoLimitKm || 25
          );

          const parsedAssessment =
            typeof asg.valuationAssessment === 'string'
              ? (() => {
                  try {
                    return JSON.parse(asg.valuationAssessment);
                  } catch {
                    return null;
                  }
                })()
              : asg.valuationAssessment;

          const rawDist =
            asg.actualDistanceKm ??
            asg.actualPropertyDistanceKm ??
            parsedAssessment?.actualPropertyDistanceKm ??
            parsedAssessment?.actualDistanceKm ??
            (asg as any).distanceKm ??
            (asg as any).reportedDistanceKm ??
            (col as any).actualPropertyDistanceKm ??
            (col as any).actualDistanceKm ??
            (app as any).actualPropertyDistanceKm ??
            (app as any).actualDistanceKm;

          const actualDist =
            rawDist !== undefined && rawDist !== null && !isNaN(Number(rawDist)) && Number(rawDist) >= 0
              ? Number(rawDist)
              : (colIdx % 2 === 1 ? 34 : 18);

          const isOutstation = actualDist > geoLimit;
          const autoDistanceExtras = getAutoDistanceExtraCharges(
            vendorObj?.parentVendorId || asg.parentVendorId,
            asg.agencyName || vendorObj?.agencyName,
            actualDist,
            geoLimit
          );
          const autoDistanceChargeTotal = autoDistanceExtras.reduce(
            (sum, ec) => sum + Number(ec.amount || 0),
            0
          );
          const outstationSurcharge = isOutstation
            ? autoDistanceChargeTotal || vendorObj?.outstationSurchargeFee || 0
            : 0;

          // City of mapped servicing branch (collateral-wise first, then app-level)
          const cityCandidate =
            col.serviceBranchName?.split('-')[0]?.trim() ||
            app.serviceBranchName?.split('-')[0]?.trim() ||
            app.branchName?.split('-')[0]?.trim() ||
            app.loan?.branchCity ||
            col.city ||
            'Bengaluru';

          const assessedVal =
            asg.valuationAssessment?.fairMarketValue ||
            asg.fairMarketValue ||
            col.financials?.fairMarketValue ||
            app.collateral?.financials?.fairMarketValue ||
            18500000;

          const visitDate =
            asg.reportSubmittedDate ||
            asg.valuationAssessment?.submittedAt?.split(',')[0] ||
            asg.inspectionDate ||
            '24 Aug 2026';

          const itemKey = `${app.id}-${col.collateralId}-${asg.assignmentId || reqId}`;

          const customExtras = unbilledItemExtras[itemKey];
          const hasSavedExtras = Array.isArray(asg.billingExtraCharges);
          const savedExtrasList: SelectedExtraChargeTag[] = hasSavedExtras
            ? (asg.billingExtraCharges || []).map((ec) => ({
                id: ec.id,
                code: ec.code || 'EXTRA',
                name: ec.name,
                amount: Number(ec.amount) || 0,
                remarks: ec.remarks || ec.name,
              }))
            : [];
          const selectedExtraCharges: SelectedExtraChargeTag[] = customExtras
            ? customExtras.extraCharges.map((ec) => ({
                id: ec.id,
                code: ec.code || 'EXTRA',
                name: ec.heading,
                amount: ec.amount,
                remarks: ec.remarks || ec.heading,
              }))
            : hasSavedExtras
            ? savedExtrasList
            : autoDistanceExtras;
          const extraChargesAmount = customExtras
            ? customExtras.totalAmount
            : hasSavedExtras
            ? asg.billingExtraChargesAmount ??
              savedExtrasList.reduce((sum, ec) => sum + Number(ec.amount || 0), 0)
            : autoDistanceChargeTotal;
          const extraChargeRemarks = customExtras
            ? customExtras.remarks
            : hasSavedExtras
            ? asg.billingExtraChargesRemarks ??
              savedExtrasList.map((ec) => ec.remarks || ec.name).join(', ')
            : autoDistanceExtras.map((ec) => ec.remarks || ec.name).join(', ');
          const discountAmount =
            unbilledItemDiscounts[itemKey] !== undefined
              ? Math.max(0, Number(unbilledItemDiscounts[itemKey]) || 0)
              : Math.max(0, Number(asg.billingDiscountAmount) || 0);
          const totalEstimated = Math.max(0, baseTariff + extraChargesAmount - discountAmount);

          list.push({
            key: itemKey,
            domain: 'VALUATION',
            requestId: reqId,
            appId: app.id,
            application: app,
            collateralId: col.collateralId,
            collateral: col,
            borrowerName: app.customer?.name || 'Borrower',
            collateralType: col.propertyType || app.collateral?.propertyType || 'Residential Apartment',
            city: cityCandidate,
            branchName: col.serviceBranchName || app.serviceBranchName || app.branchName || 'Servicing Branch',
            branchCode: col.serviceBranchCode || app.serviceBranchCode || app.branchCode || 'BR-01',
            assessedValue: assessedVal,
            visitDate,
            agencyId: vendorObj?.parentVendorId || asg.parentVendorId || 'PV-01',
            agencyName: asg.agencyName || vendorObj?.agencyName || 'Empanelled Valuer',
            actualDistanceKm: actualDist,
            serviceGeoLimitKm: geoLimit,
            isOutstation,
            outstationSurchargeFee: outstationSurcharge,
            baseTariff,
            extraChargesAmount,
            extraChargeRemarks,
            selectedExtraCharges,
            discountAmount,
            discountRemarks: '',
            totalEstimated,
            assignment: asg,
            derivedTariffDesc,
            matchedAgreementId,
            serviceTierCode: col.serviceTierCode || app.serviceTierCode || asg.serviceTierCode,
            serviceTierName: col.serviceTierName || app.serviceTierName || asg.serviceTierName,
            initiationCode: asg.initiationCode || app.initiationCode,
          });
        });
      });
    });

    // Include completed/submitted Field Investigation (FI) canonical Verification Units (1 mandate per physical unit)
    (fiApplications || []).forEach((fiApp) => {
      if (fiApp.isRevoked) return;
      const units = getFiVerificationUnits(fiApp);
      units.forEach((unit) => {
        if (unit.isCancelled) return;
        const primaryRef = unit.linkedBorrowers[0];
        const primaryBorrower =
          (fiApp.borrowers || []).find((b) => b.borrowerId === primaryRef?.borrowerId) ||
          fiApp.borrowers?.[0];
        const linkedNames = unit.linkedBorrowers
          .map((lb) => lb.borrowerName)
          .filter(Boolean);
        const borrowerDisplayName =
          linkedNames.length > 0
            ? linkedNames.join(' + ')
            : primaryBorrower?.name || fiApp.borrowerName || 'Borrower';

        (unit.assignments || []).forEach((asg) => {
          if (isFiAssignmentCancelled(asg)) return;
          if (!isFiAssignmentSubmitted(asg)) return;
          if (
            asg.isLinkedZeroCharge ||
            asg.submissionType === 'LINKED' ||
            asg.assessment?.isLinkedZeroCharge ||
            asg.assessment?.submissionType === 'LINKED' ||
            (asg.vendorFee !== undefined && asg.vendorFee <= 0)
          ) {
            return;
          }

          if (isVendor && currentUser?.parentVendorId) {
            if (asg.parentVendorId && asg.parentVendorId !== currentUser.parentVendorId) return;
          }

          const reqId = asg.requestId;
          const primaryAddrId = primaryRef?.addressId || unit.unitId;
          if (
            billedKeysSet.has(reqId) ||
            billedKeysSet.has(asg.assignmentId) ||
            billedKeysSet.has(`${fiApp.id}-${unit.unitId}`) ||
            billedKeysSet.has(`${fiApp.id}-${primaryAddrId}`)
          ) {
            return;
          }

          const vendorObj =
            vendors.find((v) => v.parentVendorId === asg.parentVendorId) || vendors[0];
          const resolvedAgencyId = vendorObj?.parentVendorId || asg.parentVendorId;
          const resolvedAgencyName = asg.agencyName || vendorObj?.agencyName || 'FI Agency';
          const geoLimit = resolveAgreementGeoLimitKm(
            resolvedAgencyId,
            resolvedAgencyName,
            asg.serviceGeoLimitKm || vendorObj?.serviceGeoLimitKm || 25
          );
          const rawFiDist = asg.actualDistanceKm ?? asg.assessment?.actualDistanceKm;
          const actualDist =
            rawFiDist !== undefined && rawFiDist !== null && !isNaN(Number(rawFiDist))
              ? Number(rawFiDist)
              : 0;
          const isOutstation = actualDist > geoLimit;
          const autoDistanceExtras = getAutoDistanceExtraCharges(
            resolvedAgencyId,
            resolvedAgencyName,
            actualDist,
            geoLimit
          );
          const autoDistanceChargeTotal = autoDistanceExtras.reduce(
            (sum, ec) => sum + Number(ec.amount || 0),
            0
          );
          const outstationSurcharge = isOutstation
            ? autoDistanceChargeTotal || vendorObj?.outstationBaseAllowance || 0
            : 0;

          const verifCount = Math.max(
            1,
            asg.verificationCount || unit.verificationCount || unit.linkedBorrowers.length || 1
          );
          const unifiedFiTier = getFiDefaultTierForAddressType(unit.addressType, serviceTiers);
          const unifiedFiInit = getFiDefaultInitiationCode(initiationCodes);
          const fiTariffCheck = checkVendorAgreementTariffEligibility(
            resolvedAgencyId,
            unifiedFiTier.tierCode,
            unifiedFiTier.tierName,
            unifiedFiInit.code,
            agencyAgreements,
            serviceTiers,
            initiationCodes,
            vendors
          );
          const baseTariff =
            asg.vendorFee !== undefined && Number(asg.vendorFee) > 0
              ? Number(asg.vendorFee)
              : fiTariffCheck.isEligible && typeof fiTariffCheck.tariffAmount === 'number' && fiTariffCheck.tariffAmount > 0
              ? fiTariffCheck.tariffAmount
              : unifiedFiTier.standardFee;
          const derivedTariffDesc = `${unifiedFiTier.tierName} · ${unifiedFiInit.name} (₹${baseTariff.toLocaleString('en-IN')})`;

          const itemKey = `${fiApp.id}-${unit.unitId}-${asg.assignmentId}`;
          const customExtras = unbilledItemExtras[itemKey];
          const hasSavedExtras = Array.isArray(asg.billingExtraCharges);
          const savedExtrasList: SelectedExtraChargeTag[] = hasSavedExtras
            ? (asg.billingExtraCharges || []).map((ec) => ({
                id: ec.id,
                code: ec.code || 'EXTRA',
                name: ec.name,
                amount: Number(ec.amount) || 0,
                remarks: ec.remarks || ec.name,
              }))
            : [];
          const selectedExtraCharges: SelectedExtraChargeTag[] = customExtras
            ? customExtras.extraCharges.map((ec) => ({
                id: ec.id,
                code: ec.code || 'EXTRA',
                name: ec.heading,
                amount: ec.amount,
                remarks: ec.remarks || ec.heading,
              }))
            : hasSavedExtras
            ? savedExtrasList
            : autoDistanceExtras;
          const extraChargesAmount = customExtras
            ? customExtras.totalAmount
            : hasSavedExtras
            ? asg.billingExtraChargesAmount ??
              savedExtrasList.reduce((sum, ec) => sum + Number(ec.amount || 0), 0)
            : autoDistanceChargeTotal;
          const extraChargeRemarks = customExtras
            ? customExtras.remarks
            : hasSavedExtras
            ? asg.billingExtraChargesRemarks ??
              savedExtrasList.map((ec) => ec.remarks || ec.name).join(', ')
            : autoDistanceExtras.map((ec) => ec.remarks || ec.name).join(', ');
          const discountAmount =
            unbilledItemDiscounts[itemKey] !== undefined
              ? Math.max(0, Number(unbilledItemDiscounts[itemKey]) || 0)
              : Math.max(0, Number(asg.billingDiscountAmount) || 0);
          const totalEstimated = Math.max(0, baseTariff + extraChargesAmount - discountAmount);

          const cityCandidate =
            unit.city ||
            unit.serviceBranchName?.split('-')[0]?.trim() ||
            fiApp.branchCity ||
            'Bengaluru';

          const addressLabel = FI_ADDRESS_TYPE_LABELS[unit.addressType] || unit.addressType;
          const verifTag = `${verifCount} ${verifCount === 1 ? 'Verification' : 'Verifications'}`;

          const pseudoApp = {
            id: fiApp.id,
            branchCode: fiApp.branchCode,
            branchName: fiApp.branchName,
            serviceBranchCode: unit.serviceBranchCode,
            serviceBranchName: unit.serviceBranchName,
            customer: { name: borrowerDisplayName },
            loan: {
              loanAppNo: fiApp.loanAppNo,
              loanProduct: fiApp.loanProduct,
              branchCode: fiApp.branchCode,
              branchName: fiApp.branchName,
              branchCity: fiApp.branchCity,
            },
            serviceTierCode: unifiedFiTier.tierCode,
            serviceTierName: unifiedFiTier.tierName,
            serviceCategory: 'FI',
            initiationCode: unifiedFiInit.code,
          } as unknown as ValuationApplication;

          const pseudoCol = {
            collateralId: unit.unitId,
            collateralNumber: unit.unitId,
            propertyType: `FI · ${addressLabel} (${verifTag})`,
            propertyAddress: unit.addressLine,
            city: cityCandidate,
            serviceTierCode: unifiedFiTier.tierCode,
            serviceTierName: unifiedFiTier.tierName,
            assignedVendors: [],
          } as unknown as CollateralEntry;

          const pseudoAsg = {
            assignmentId: asg.assignmentId,
            requestId: reqId,
            parentVendorId: asg.parentVendorId,
            agencyName: asg.agencyName,
            vendorName: asg.agencyName,
            vendorStatus: asg.status,
            assignedDate: asg.assignedAt,
            reportSubmittedDate: asg.reportSubmittedAt || asg.assessment?.submittedAt,
            slaTargetHours: asg.slaTargetHours,
            vendorFee: baseTariff,
            actualDistanceKm: actualDist,
            serviceGeoLimitKm: geoLimit,
            serviceTierCode: unifiedFiTier.tierCode,
            serviceTierName: unifiedFiTier.tierName,
            initiationCode: unifiedFiInit.code,
          } as unknown as VendorAssignment;

          list.push({
            key: itemKey,
            domain: 'FI',
            requestId: reqId,
            appId: fiApp.id,
            application: pseudoApp,
            collateralId: unit.unitId,
            collateral: pseudoCol,
            borrowerName: borrowerDisplayName,
            collateralType: `FI · ${addressLabel} (${verifTag})`,
            city: cityCandidate,
            branchName: unit.serviceBranchName || fiApp.branchName || 'Servicing Branch',
            branchCode: unit.serviceBranchCode || fiApp.branchCode || 'BR-01',
            assessedValue: 0,
            visitDate: asg.reportSubmittedAt || asg.assessment?.submittedAt?.split(',')[0] || 'Today',
            agencyId: vendorObj?.parentVendorId || asg.parentVendorId,
            agencyName: asg.agencyName || vendorObj?.agencyName || 'FI Agency',
            actualDistanceKm: actualDist,
            serviceGeoLimitKm: geoLimit,
            isOutstation,
            outstationSurchargeFee: outstationSurcharge,
            baseTariff,
            extraChargesAmount,
            extraChargeRemarks,
            selectedExtraCharges,
            discountAmount,
            discountRemarks: '',
            totalEstimated,
            assignment: pseudoAsg,
            derivedTariffDesc,
            matchedAgreementId:
              fiTariffCheck.agreement?.agreementId ||
              findAgreementForAgency(
                vendorObj?.parentVendorId || asg.parentVendorId,
                resolvedAgencyName,
                vendorObj?.agreementId
              )?.agreementId ||
              vendorObj?.agreementId,
            serviceTierCode: unifiedFiTier.tierCode,
            serviceTierName: unifiedFiTier.tierName,
            initiationCode: unifiedFiInit.code,
            initiationCodeName: unifiedFiInit.name,
          });
        });
      });
    });

    return list;
  }, [applications, fiApplications, vendors, serviceTiers, agencyAgreements, initiationCodes, extraChargeMasters, isVendor, currentUser, billedKeysSet, unbilledItemExtras, unbilledItemDiscounts]);

  // Role-scoped invoices: Bank users only see agency-submitted invoices (drafts are excluded)
  const roleScopedInvoices = useMemo(() => {
    return invoices.filter((inv) => {
      if (isVendor) {
        if (currentUser?.parentVendorId && inv.parentVendorId !== currentUser.parentVendorId) {
          return false;
        }
        return true;
      }
      return inv.status !== 'DRAFT_GENERATED' && inv.status !== 'DRAFT';
    });
  }, [invoices, isVendor, currentUser]);

  // Distinct cities from unbilled cases and branches
  const availableCities = useMemo(() => {
    const set = new Set<string>();
    allUnbilledCases.forEach((c) => set.add(c.city));
    roleScopedInvoices.forEach((inv) => {
      if (inv.branchCity) set.add(inv.branchCity);
      if (inv.assignedBranchCity) set.add(inv.assignedBranchCity);
    });
    branches.forEach((b) => {
      if (b.city) set.add(b.city);
    });
    return Array.from(set).sort();
  }, [allUnbilledCases, roleScopedInvoices, branches]);

  // Filter unbilled cases
  const filteredUnbilledCases = useMemo(() => {
    return allUnbilledCases.filter((item) => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        item.requestId.toLowerCase().includes(q) ||
        item.appId.toLowerCase().includes(q) ||
        item.borrowerName.toLowerCase().includes(q) ||
        item.collateralType.toLowerCase().includes(q) ||
        item.city.toLowerCase().includes(q);

      const matchesCity =
        selectedCityFilter === 'ALL' ||
        item.city.toLowerCase() === selectedCityFilter.toLowerCase();

      return matchesSearch && matchesCity;
    });
  }, [allUnbilledCases, searchQuery, selectedCityFilter]);

  // Filter invoices
  const filteredInvoices = useMemo(() => {
    return roleScopedInvoices.filter((inv) => {
      const q = searchQuery.toLowerCase().trim();
      const invCity = (inv.branchCity || inv.assignedBranchCity || inv.branchName || '').toLowerCase();

      const matchesSearch =
        !q ||
        (inv.invoiceNumber || '').toLowerCase().includes(q) ||
        (inv.agencyName || '').toLowerCase().includes(q) ||
        (inv.customerName || '').toLowerCase().includes(q) ||
        (inv.appId || '').toLowerCase().includes(q) ||
        (inv.requestId || '').toLowerCase().includes(q) ||
        invCity.includes(q);

      const matchesCity =
        selectedCityFilter === 'ALL' ||
        invCity.includes(selectedCityFilter.toLowerCase());

      const matchesStatus =
        invoiceStatusFilter === 'ALL' ||
        (invoiceStatusFilter === 'SETTLED'
          ? inv.status === 'SETTLED' || inv.status === 'BANK_VALIDATED'
          : invoiceStatusFilter === 'SUBMITTED_BY_VENDOR'
          ? inv.status === 'SUBMITTED_BY_VENDOR' || inv.status === 'PAYMENT_PROCESSED'
          : inv.status === invoiceStatusFilter);

      return matchesSearch && matchesCity && matchesStatus;
    });
  }, [roleScopedInvoices, searchQuery, selectedCityFilter, invoiceStatusFilter]);

  // Toggle selection for an unbilled request
  const handleToggleSelectUnbilled = (key: string) => {
    setSelectedUnbilledKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  };

  // Toggle select all in filtered list
  const handleSelectAllUnbilled = () => {
    if (selectedUnbilledKeys.size === filteredUnbilledCases.length && filteredUnbilledCases.length > 0) {
      setSelectedUnbilledKeys(new Set());
    } else {
      setSelectedUnbilledKeys(new Set(filteredUnbilledCases.map((c) => c.key)));
    }
  };

  // Open Consolidated Batch Invoice Generator Modal
  const handleOpenBatchInvoiceModal = () => {
    const selectedList = allUnbilledCases.filter((c) => selectedUnbilledKeys.has(c.key));
    if (selectedList.length === 0) return;

    const firstItem = selectedList[0];
    const matchedVendor = vendors.find(
      (v) =>
        v.parentVendorId === firstItem.agencyId ||
        v.agencyName.trim().toLowerCase() === firstItem.agencyName.trim().toLowerCase()
    );
    const defaultBillingMonth = formatBillingCycleLabel(firstItem.visitDate || new Date());
    const autoInvNo = generateStandardInvoiceNumber({
      agencyType: matchedVendor?.agencyType,
      agencyTypeName: matchedVendor?.agencyTypeName,
      agencyName: firstItem.agencyName,
      billingMonthOrDate: defaultBillingMonth,
      existingInvoices: invoices,
    });

    setBatchModalItems(selectedList.map((item) => ({ ...item })));
    setBatchInvoiceNumber(autoInvNo);
    setBatchBillingMonth(defaultBillingMonth);
    setIsBatchModalOpen(true);
  };

  // Update specific item in batch modal
  const handleUpdateBatchModalItem = (
    key: string,
    field: 'baseTariff' | 'extraChargesAmount' | 'extraChargeRemarks' | 'discountAmount' | 'discountRemarks',
    val: any
  ) => {
    setBatchModalItems((prev) =>
      prev.map((item) => {
        if (item.key === key) {
          const updated = { ...item, [field]: val };
          const base = Number(updated.baseTariff) || 0;
          const extras = Number(updated.extraChargesAmount) || 0;
          const discount = Number(updated.discountAmount) || 0;
          updated.totalEstimated = Math.max(0, base + extras - discount);
          return updated;
        }
        return item;
      })
    );
  };

  // Multi-select toggle for Extra Charges from Agency Agreement Matrix (Batch Modal)
  const handleToggleBatchExtraCharge = (
    itemKey: string,
    charge: { id: string; name: string; amount: number; code?: string }
  ) => {
    setBatchModalItems((prev) =>
      prev.map((item) => {
        if (item.key === itemKey) {
          const currentExtras = item.selectedExtraCharges || [];
          const exists = currentExtras.some(
            (c) => c.id === charge.id || c.name.toLowerCase() === charge.name.toLowerCase()
          );
          let updatedExtras: SelectedExtraChargeTag[];
          if (exists) {
            updatedExtras = currentExtras.filter(
              (c) => c.id !== charge.id && c.name.toLowerCase() !== charge.name.toLowerCase()
            );
          } else {
            updatedExtras = [
              ...currentExtras,
              {
                id: charge.id,
                code: charge.code,
                name: charge.name,
                amount: charge.amount,
                remarks: `Agreed rate: ₹${charge.amount}`,
              },
            ];
          }
          const totalExtras = updatedExtras.reduce((a, b) => a + Number(b.amount || 0), 0);
          const remarks = updatedExtras.map((e) => e.name).join(', ');
          const base = Number(item.baseTariff) || 0;
          const discount = Number(item.discountAmount) || 0;
          return {
            ...item,
            selectedExtraCharges: updatedExtras,
            extraChargesAmount: totalExtras,
            extraChargeRemarks: remarks,
            totalEstimated: Math.max(0, base + totalExtras - discount),
          };
        }
        return item;
      })
    );
  };

  // Remove specific selected extra charge chip from batch modal
  const handleRemoveBatchExtraCharge = (itemKey: string, chargeId: string) => {
    setBatchModalItems((prev) =>
      prev.map((item) => {
        if (item.key === itemKey) {
          const updatedExtras = (item.selectedExtraCharges || []).filter((c) => c.id !== chargeId);
          const totalExtras = updatedExtras.reduce((a, b) => a + Number(b.amount || 0), 0);
          const remarks = updatedExtras.map((e) => e.name).join(', ');
          const base = Number(item.baseTariff) || 0;
          const discount = Number(item.discountAmount) || 0;
          return {
            ...item,
            selectedExtraCharges: updatedExtras,
            extraChargesAmount: totalExtras,
            extraChargeRemarks: remarks,
            totalEstimated: Math.max(0, base + totalExtras - discount),
          };
        }
        return item;
      })
    );
  };

  // Multi-select toggle for Extra Charges in Draft Invoice Editing
  const handleToggleDraftExtraCharge = (
    reqIdOrAppId: string,
    charge: { id: string; name: string; amount: number; code?: string }
  ) => {
    setDraftBatchItems((prev) =>
      prev.map((item) => {
        if ((item.requestId || item.appId) === reqIdOrAppId) {
          const currentExtras = item.extraCharges || [];
          const exists = currentExtras.some(
            (c) => c.id === charge.id || c.heading.toLowerCase() === charge.name.toLowerCase()
          );
          let updatedExtras: BillingInvoiceExtraCharge[];
          if (exists) {
            updatedExtras = currentExtras.filter(
              (c) => c.id !== charge.id && c.heading.toLowerCase() !== charge.name.toLowerCase()
            );
          } else {
            updatedExtras = [
              ...currentExtras,
              {
                id: charge.id,
                heading: charge.name,
                amount: charge.amount,
                description: `Agreed matrix rate: ₹${charge.amount}`,
              },
            ];
          }
          const totalExtras = updatedExtras.reduce((a, b) => a + Number(b.amount || 0), 0);
          const base = Number(item.baseFee) || 0;
          const discount = Number(item.discount) || 0;
          const remarks = updatedExtras.map((e) => e.heading).join(', ');
          const netTotal = Math.max(0, base + totalExtras - discount);
          return {
            ...item,
            extraCharges: updatedExtras,
            extraChargesAmount: totalExtras,
            extraChargesRemarks: remarks,
            itemTotal: netTotal,
            totalAmount: netTotal,
          };
        }
        return item;
      })
    );
  };

  // Remove specific selected extra charge chip from draft item
  const handleRemoveDraftExtraCharge = (reqIdOrAppId: string, chargeId: string) => {
    setDraftBatchItems((prev) =>
      prev.map((item) => {
        if ((item.requestId || item.appId) === reqIdOrAppId) {
          const updatedExtras = (item.extraCharges || []).filter((c) => c.id !== chargeId);
          const totalExtras = updatedExtras.reduce((a, b) => a + Number(b.amount || 0), 0);
          const base = Number(item.baseFee) || 0;
          const discount = Number(item.discount) || 0;
          const remarks = updatedExtras.map((e) => e.heading).join(', ');
          const netTotal = Math.max(0, base + totalExtras - discount);
          return {
            ...item,
            extraCharges: updatedExtras,
            extraChargesAmount: totalExtras,
            extraChargesRemarks: remarks,
            itemTotal: netTotal,
            totalAmount: netTotal,
          };
        }
        return item;
      })
    );
  };

  // Toggle extra charge for an unbilled request in the grid before draft/invoice generation
  const handleToggleUnbilledExtraCharge = (
    itemKey: string,
    charge: { id: string; code?: string; name: string; amount: number; rateUnit?: string; notes?: string }
  ) => {
    const baselineItem = allUnbilledCases.find((c) => c.key === itemKey);
    setUnbilledItemExtras((prev) => {
      const existing =
        prev[itemKey]?.extraCharges ??
        (baselineItem?.selectedExtraCharges || []).map((sc) => ({
          id: sc.id,
          code: sc.code,
          heading: sc.name,
          amount: sc.amount,
          remarks: sc.remarks,
        }));
      const isAlreadySelected = existing.some(
        (c) => c.id === charge.id || c.heading.trim().toLowerCase() === charge.name.trim().toLowerCase()
      );

      let updatedCharges: {
        id: string;
        code?: string;
        heading: string;
        amount: number;
        rateUnit?: string;
        remarks?: string;
      }[];
      if (isAlreadySelected) {
        updatedCharges = existing.filter(
          (c) => c.id !== charge.id && c.heading.trim().toLowerCase() !== charge.name.trim().toLowerCase()
        );
      } else {
        updatedCharges = [
          ...existing,
          {
            id: charge.id,
            code: charge.code,
            heading: charge.name,
            amount: charge.amount,
            rateUnit: charge.rateUnit,
            remarks: charge.notes || charge.name,
          },
        ];
      }

      const totalAmount = updatedCharges.reduce((acc, c) => acc + Number(c.amount || 0), 0);
      return {
        ...prev,
        [itemKey]: {
          extraCharges: updatedCharges,
          totalAmount,
          remarks: updatedCharges.map((c) => c.heading).join(', '),
        },
      };
    });
    setDirtyChargeKeys((prev) => {
      const next = new Set(prev);
      next.add(itemKey);
      return next;
    });
    setSaveFeedbackMessage(null);
  };

  // Persist updated extra charges, OGL charges & discounts from the Unbilled Cases screen
  const handleSaveUnbilledCharges = (overrideItems?: UnbilledRequestItem[]) => {
    const targetItems =
      overrideItems ||
      (dirtyChargeKeys.size > 0
        ? allUnbilledCases.filter((item) => dirtyChargeKeys.has(item.key))
        : selectedUnbilledKeys.size > 0
        ? allUnbilledCases.filter((item) => selectedUnbilledKeys.has(item.key))
        : filteredUnbilledCases);

    if (targetItems.length === 0) return;

    const entries: UnbilledChargeSaveEntry[] = targetItems.map((item) => ({
      domain: item.domain,
      appId: item.appId,
      unitOrCollateralId: item.collateralId,
      assignmentId: item.assignment.assignmentId,
      requestId: item.requestId,
      extraCharges: item.selectedExtraCharges || [],
      extraChargesAmount: Number(item.extraChargesAmount) || 0,
      extraChargeRemarks: item.extraChargeRemarks || '',
      discountAmount: Number(item.discountAmount) || 0,
      discountRemarks: item.discountRemarks || '',
    }));

    if (onSaveUnbilledCharges) {
      onSaveUnbilledCharges(entries);
    }

    const savedKeySet = new Set<string>(targetItems.map((it) => it.key));
    setDirtyChargeKeys((prev) => {
      const next = new Set(prev);
      savedKeySet.forEach((k) => next.delete(k));
      return next;
    });
    if (onSaveUnbilledCharges) {
      setUnbilledItemExtras((prev) => {
        const next = { ...prev };
        savedKeySet.forEach((k) => delete next[k]);
        return next;
      });
      setUnbilledItemDiscounts((prev) => {
        const next = { ...prev };
        savedKeySet.forEach((k) => delete next[k]);
        return next;
      });
    }
    setSaveFeedbackMessage(
      `Saved charges for ${entries.length} request${entries.length === 1 ? '' : 's'}.`
    );
  };

  // Open unified Select Extra Charges modal in bulk mode for selected Unbilled Request IDs
  const handleOpenBulkExtraChargesModal = () => {
    const selectedItems = allUnbilledCases.filter((c) => selectedUnbilledKeys.has(c.key));
    if (selectedItems.length === 0) return;

    const first = selectedItems[0];
    // Pre-check any agreement extra charge keys already present on all selected requests
    const firstSelectedCodes = new Set<string>(
      (first.selectedExtraCharges || []).map((sc) =>
        `${(sc.code || '').toUpperCase()}::${sc.name.trim().toLowerCase()}`
      )
    );
    const commonKeys = new Set<string>();
    firstSelectedCodes.forEach((k) => {
      const inAll = selectedItems.every((it) =>
        (it.selectedExtraCharges || []).some(
          (sc) => `${(sc.code || '').toUpperCase()}::${sc.name.trim().toLowerCase()}` === k
        )
      );
      if (inAll) commonKeys.add(k);
    });

    setBulkExtraChargeKeys(commonKeys);
    setActiveExtraChargeModal({
      mode: 'BULK_UNBILLED',
      itemKey: 'BULK',
      requestId: `${selectedItems.length} Request${selectedItems.length > 1 ? 's' : ''} Selected`,
      borrowerName:
        selectedItems.length === 1
          ? first.borrowerName
          : `${first.borrowerName} + ${selectedItems.length - 1} more`,
      collateralType: 'Bulk Extra Charges (Agreement Master)',
      agencyId: first.agencyId,
      agencyName: first.agencyName,
      agreementId: first.matchedAgreementId,
      baseTariff: first.baseTariff,
      actualDistanceKm: first.actualDistanceKm,
      serviceGeoLimitKm: first.serviceGeoLimitKm,
    });
  };

  const handleToggleBulkExtraChargeKey = (chargeKey: string) => {
    setBulkExtraChargeKeys((prev) => {
      const next = new Set(prev);
      if (next.has(chargeKey)) next.delete(chargeKey);
      else next.add(chargeKey);
      return next;
    });
  };

  const handleApplyBulkExtraCharges = (andSaveImmediately: boolean) => {
    const selectedItems = allUnbilledCases.filter((c) => selectedUnbilledKeys.has(c.key));
    if (selectedItems.length === 0) return;

    const nextExtrasPatch: Record<
      string,
      {
        extraCharges: {
          id: string;
          code?: string;
          heading: string;
          amount: number;
          rateUnit?: string;
          remarks?: string;
        }[];
        totalAmount: number;
        remarks: string;
      }
    > = {};
    const updatedForImmediateSave: UnbilledRequestItem[] = [];

    selectedItems.forEach((item) => {
      const itemCharges = getAgencyAgreementExtraCharges(
        item.agencyId,
        item.agencyName,
        item.actualDistanceKm,
        item.serviceGeoLimitKm,
        item.matchedAgreementId,
        item.baseTariff
      );

      const matchedEntries = itemCharges
        .filter((ch) => {
          const chKey = `${(ch.code || '').toUpperCase()}::${ch.name.trim().toLowerCase()}`;
          return bulkExtraChargeKeys.has(chKey) && Number(ch.amount) > 0;
        })
        .map((ch) => ({
          id: ch.id,
          code: ch.code,
          heading: ch.name,
          amount: ch.amount,
          rateUnit: ch.unit,
          remarks: ch.notes || ch.name,
        }));

      const totalAmount = matchedEntries.reduce((acc, c) => acc + Number(c.amount || 0), 0);
      const remarksStr = matchedEntries.map((c) => c.remarks || c.heading).join(', ');

      nextExtrasPatch[item.key] = {
        extraCharges: matchedEntries,
        totalAmount,
        remarks: remarksStr,
      };

      updatedForImmediateSave.push({
        ...item,
        selectedExtraCharges: matchedEntries.map((ec) => ({
          id: ec.id,
          code: ec.code || 'EXTRA',
          name: ec.heading,
          amount: ec.amount,
          remarks: ec.remarks,
        })),
        extraChargesAmount: totalAmount,
        extraChargeRemarks: remarksStr,
        totalEstimated: Math.max(0, item.baseTariff + totalAmount - item.discountAmount),
      });
    });

    if (andSaveImmediately && onSaveUnbilledCharges) {
      handleSaveUnbilledCharges(updatedForImmediateSave);
    } else {
      setUnbilledItemExtras((prev) => ({
        ...prev,
        ...nextExtrasPatch,
      }));
      setDirtyChargeKeys((prev) => {
        const next = new Set(prev);
        selectedItems.forEach((it) => next.add(it.key));
        return next;
      });
      setSaveFeedbackMessage(null);
    }

    setActiveExtraChargeModal(null);
  };

  // Quick save selected requests as a Draft Invoice directly from action bar
  const handleQuickSaveDraft = () => {
    const selectedList = allUnbilledCases.filter((c) => selectedUnbilledKeys.has(c.key));
    if (selectedList.length === 0) return;

    const firstItem = selectedList[0];
    const matchedVendor = vendors.find(
      (v) =>
        v.parentVendorId === firstItem.agencyId ||
        v.agencyName.trim().toLowerCase() === firstItem.agencyName.trim().toLowerCase()
    );
    const defaultBillingMonth = formatBillingCycleLabel(firstItem.visitDate || new Date());
    const autoInvNo = generateStandardInvoiceNumber({
      agencyType: matchedVendor?.agencyType,
      agencyTypeName: matchedVendor?.agencyTypeName,
      agencyName: firstItem.agencyName,
      billingMonthOrDate: defaultBillingMonth,
      existingInvoices: invoices,
    });

    const baseTotal = selectedList.reduce((acc, item) => acc + (Number(item.baseTariff) || 0), 0);
    const extrasTotal = selectedList.reduce((acc, item) => acc + (Number(item.extraChargesAmount) || 0), 0);
    const discountTotal = selectedList.reduce((acc, item) => acc + (Number(item.discountAmount) || 0), 0);
    const subTotal = Math.max(0, baseTotal + extrasTotal - discountTotal);
    const gstAmount = Math.round(subTotal * 0.18);
    const grandTotal = subTotal + gstAmount;

    const batchItems: BillingBatchItem[] = selectedList.map((item) => ({
      appId: item.appId,
      collateralId: item.collateralId,
      collateralNumber: item.collateral.collateralNumber || item.collateralId,
      customerName: item.borrowerName,
      propertyType: item.collateralType,
      branchName: item.branchName,
      branchCode: item.branchCode,
      branchCity: item.city,
      requestId: item.requestId,
      serviceCategory: item.domain === 'FI' ? 'FI' : item.application?.serviceCategory,
      serviceTierCode: item.serviceTierCode,
      serviceTierName: item.serviceTierName,
      initiationCode: item.initiationCode,
      initiationCodeName: item.initiationCodeName,
      agreedBaseFee: Number(item.baseTariff) || 0,
      baseFee: Number(item.baseTariff) || 0,
      actualDistanceKm: item.actualDistanceKm,
      serviceGeoLimitKm: item.serviceGeoLimitKm,
      isOutstation: item.isOutstation,
      outstationFee: item.outstationSurchargeFee,
      extraChargesAmount: Number(item.extraChargesAmount) || 0,
      extraChargesRemarks: item.extraChargeRemarks,
      discount: Number(item.discountAmount) || 0,
      discountRemarks: item.discountRemarks,
      itemTotal: item.totalEstimated,
      totalAmount: item.totalEstimated,
      valuationAmount: item.assessedValue,
      completionDate: item.visitDate,
      extraCharges: (item.selectedExtraCharges || []).map((ec) => ({
        id: ec.id,
        heading: ec.name,
        amount: ec.amount,
        description: ec.remarks,
      })),
    }));

    const aggregatedDraftExtras: BillingInvoiceExtraCharge[] = [];
    selectedList.forEach((item) => {
      if (item.selectedExtraCharges && item.selectedExtraCharges.length > 0) {
        item.selectedExtraCharges.forEach((sec) => {
          aggregatedDraftExtras.push({
            id: sec.id,
            heading: sec.name,
            amount: sec.amount,
            description: sec.remarks || item.requestId,
          });
        });
      } else if (item.extraChargesAmount > 0) {
        aggregatedDraftExtras.push({
          id: `EC-${Date.now()}-${Math.random().toString().slice(-4)}`,
          heading: item.extraChargeRemarks || `Extra Charges (${item.requestId})`,
          amount: Number(item.extraChargesAmount) || 0,
        });
      }
    });

    const draftInvoice: BillingInvoice = {
      invoiceId: `INV-DRAFT-${Date.now().toString().slice(-6)}`,
      invoiceNumber: autoInvNo,
      invoiceType: 'BATCH_MONTHLY',
      billingCycle: defaultBillingMonth,
      billingPeriod: defaultBillingMonth,
      parentVendorId: firstItem.agencyId,
      vendorName: firstItem.agencyName,
      agencyName: firstItem.agencyName,
      valuerName: firstItem.assignment.valuerName || 'Empanelled Valuer',
      customerName: `${firstItem.borrowerName} (${selectedList.length} Mandates Bundled)`,
      branchName: firstItem.branchName,
      branchCode: firstItem.branchCode,
      branchCity: firstItem.city,
      assignedBranchCity: firstItem.city,
      baseFee: baseTotal,
      extraCharges: aggregatedDraftExtras,
      discount: discountTotal,
      subTotal,
      gstRatePercent: 18,
      gstAmount,
      totalAmount: grandTotal,
      status: 'DRAFT_GENERATED',
      generatedDate: new Date().toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      }),
      includedAppCount: selectedList.length,
      includedAppIds: selectedList.map((b) => b.appId),
      batchItems,
    };

    onSubmitInvoice(draftInvoice);
    setSelectedUnbilledKeys(new Set());
    handleSwitchSubmenu('INVOICES');
    setInvoiceStatusFilter('DRAFT_GENERATED');
  };

  // Generate & Submit the Consolidated Batch Invoice (Draft or Final Submit)
  const handleConfirmBatchInvoiceSubmit = (
    e?: React.FormEvent,
    targetStatus: 'DRAFT_GENERATED' | 'SUBMITTED_BY_VENDOR' = 'SUBMITTED_BY_VENDOR'
  ) => {
    if (e) e.preventDefault();
    if (batchModalItems.length === 0) return;

    const isDraft = targetStatus === 'DRAFT_GENERATED';
    const firstItem = batchModalItems[0];
    const baseTotal = batchModalItems.reduce((acc, item) => acc + (Number(item.baseTariff) || 0), 0);
    const extrasTotal = batchModalItems.reduce((acc, item) => acc + (Number(item.extraChargesAmount) || 0), 0);
    const discountTotal = batchModalItems.reduce((acc, item) => acc + (Number(item.discountAmount) || 0), 0);
    const subTotal = Math.max(0, baseTotal + extrasTotal - discountTotal);
    const gstAmount = Math.round(subTotal * 0.18);
    const grandTotal = subTotal + gstAmount;

    // Aggregate extra charges
    const aggregatedExtras: BillingInvoiceExtraCharge[] = [];
    batchModalItems.forEach((item) => {
      if (item.selectedExtraCharges && item.selectedExtraCharges.length > 0) {
        item.selectedExtraCharges.forEach((sec) => {
          aggregatedExtras.push({
            id: sec.id,
            heading: sec.name,
            amount: sec.amount,
            description: sec.remarks || item.requestId,
          });
        });
      } else if (item.extraChargesAmount > 0) {
        aggregatedExtras.push({
          id: `EC-${Date.now()}-${Math.random().toString().slice(-4)}`,
          heading: item.extraChargeRemarks || `Extra Charges (${item.requestId})`,
          amount: Number(item.extraChargesAmount) || 0,
        });
      }
    });

    const batchItems: BillingBatchItem[] = batchModalItems.map((item) => ({
      appId: item.appId,
      collateralId: item.collateralId,
      collateralNumber: item.collateral.collateralNumber || item.collateralId,
      customerName: item.borrowerName,
      propertyType: item.collateralType,
      branchName: item.branchName,
      branchCode: item.branchCode,
      branchCity: item.city,
      requestId: item.requestId,
      serviceCategory: item.domain === 'FI' ? 'FI' : item.application?.serviceCategory,
      serviceTierCode: item.serviceTierCode,
      serviceTierName: item.serviceTierName,
      initiationCode: item.initiationCode,
      initiationCodeName: item.initiationCodeName,
      agreedBaseFee: Number(item.baseTariff) || 0,
      baseFee: Number(item.baseTariff) || 0,
      actualDistanceKm: item.actualDistanceKm,
      serviceGeoLimitKm: item.serviceGeoLimitKm,
      isOutstation: item.isOutstation,
      outstationFee: item.isOutstation ? item.outstationSurchargeFee : 0,
      extraChargesAmount: Number(item.extraChargesAmount) || 0,
      extraChargesRemarks: item.extraChargeRemarks,
      discount: Number(item.discountAmount) || 0,
      discountRemarks: item.discountRemarks,
      itemTotal: item.totalEstimated,
      totalAmount: item.totalEstimated,
      valuationAmount: item.assessedValue,
      completionDate: item.visitDate,
      extraCharges: (item.selectedExtraCharges || []).map((sec) => ({
        id: sec.id,
        heading: sec.name,
        amount: sec.amount,
        description: sec.remarks,
      })),
    }));

    const newInvoice: BillingInvoice = {
      invoiceId: isDraft ? `INV-DRAFT-${Date.now().toString().slice(-6)}` : `INV-${Date.now().toString().slice(-6)}`,
      invoiceNumber: batchInvoiceNumber.trim(),
      invoiceType: 'BATCH_MONTHLY',
      billingCycle: batchBillingMonth,
      billingPeriod: batchBillingMonth,
      parentVendorId: firstItem.agencyId,
      vendorName: firstItem.agencyName,
      agencyName: firstItem.agencyName,
      valuerName: firstItem.assignment.valuerName || 'Empanelled Valuer',
      customerName: `${firstItem.borrowerName} (${batchModalItems.length} Mandates Bundled)`,
      branchName: firstItem.branchName,
      branchCode: firstItem.branchCode,
      branchCity: firstItem.city,
      assignedBranchCity: firstItem.city,
      baseFee: baseTotal,
      extraCharges: aggregatedExtras,
      discount: discountTotal,
      subTotal,
      gstRatePercent: 18,
      gstAmount,
      totalAmount: grandTotal,
      status: targetStatus,
      generatedDate: new Date().toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      }),
      submittedDate: isDraft ? undefined : new Date().toLocaleDateString('en-IN'),
      includedAppCount: batchModalItems.length,
      includedAppIds: batchModalItems.map((b) => b.appId),
      batchItems,
    };

    onSubmitInvoice(newInvoice);
    setIsBatchModalOpen(false);
    setSelectedUnbilledKeys(new Set());
    handleSwitchSubmenu('INVOICES');
    if (isDraft) {
      setInvoiceStatusFilter('DRAFT_GENERATED');
    }
  };

  // Open Draft Invoice for editing: addition/deletion of Request IDs, charge changes, and final submit
  const handleOpenEditDraftModal = (inv: BillingInvoice) => {
    setEditingDraftInvoice(inv);
    const resolvedBillingMonth = inv.billingCycle || inv.billingPeriod || formatBillingCycleLabel(inv.generatedDate);
    const matchedVendor = vendors.find(
      (v) =>
        v.parentVendorId === inv.parentVendorId ||
        v.agencyName.trim().toLowerCase() === (inv.agencyName || '').trim().toLowerCase()
    );
    const initialDraftInvNo = isStandardInvoiceNumber(inv.invoiceNumber)
      ? inv.invoiceNumber
      : syncInvoiceNumberMonth(
          inv.invoiceNumber || inv.invoiceId,
          resolvedBillingMonth,
          matchedVendor?.agencyType,
          matchedVendor?.agencyTypeName,
          inv.agencyName
        );
    setDraftInvoiceNumber(initialDraftInvNo);
    setDraftBillingMonth(resolvedBillingMonth);

    const rawItems: BillingBatchItem[] =
      inv.batchItems && inv.batchItems.length > 0
        ? inv.batchItems
        : [
            {
              appId: inv.appId || 'APP-100086',
              collateralId: inv.collateralId || 'COL-001',
              customerName: inv.customerName || 'Borrower',
              propertyType: inv.propertyType || 'Residential Apartment',
              branchName: inv.branchName || 'Servicing Branch',
              branchCode: inv.branchCode || 'BR-01',
              requestId: inv.requestId || normalizeValuationRequestId(undefined, inv.appId || 'APP-100086', inv.collateralId || 'COL-001', 0),
              agreedBaseFee: inv.baseFee,
              baseFee: inv.baseFee,
              extraChargesAmount: (inv.extraCharges || []).reduce((acc, c) => acc + (c.amount || 0), 0),
              extraCharges: inv.extraCharges || [],
              discount: inv.discount || 0,
              itemTotal: inv.subTotal || inv.baseFee,
              totalAmount: inv.subTotal || inv.baseFee,
            },
          ];

    const mappedItems: BillingBatchItem[] = rawItems.map((bi) => {
      const actualDist = Number(bi.actualDistanceKm) || 18;
      const geoLimit = resolveAgreementGeoLimitKm(
        inv.parentVendorId,
        inv.agencyName,
        Number(bi.serviceGeoLimitKm) || 25,
        (inv as any).agreementId
      );
      const differenceKm = actualDist - geoLimit;
      const excessKm = Math.max(0, differenceKm);
      const base = Number(bi.baseFee) || 0;
      const agreementCharges = getAgencyAgreementExtraCharges(
        inv.parentVendorId,
        inv.agencyName,
        actualDist,
        geoLimit,
        (inv as any).agreementId,
        base
      );

      // Recompute only genuinely PER_KM agreement charges using the agency's configured rate
      const sanitizedExtras = (bi.extraCharges || []).map((ec) => {
        const matchedCharge = agreementCharges.find(
          (ac) =>
            ac.id === ec.id ||
            ac.name.trim().toLowerCase() === (ec.heading || '').trim().toLowerCase()
        );

        if (matchedCharge && matchedCharge.unit === 'PER_KM') {
          return {
            ...ec,
            amount: matchedCharge.amount,
            description: matchedCharge.notes || ec.description,
          };
        }
        return ec;
      });

      const totalExtras = sanitizedExtras.reduce((s, e) => s + Number(e.amount || 0), 0);
      const discount = Number(bi.discount) || 0;
      const itemTotal = Math.max(0, base + totalExtras - discount);

      return {
        ...bi,
        actualDistanceKm: actualDist,
        serviceGeoLimitKm: geoLimit,
        isOutstation: excessKm > 0,
        agreedBaseFee: Number(bi.agreedBaseFee ?? bi.baseFee) || 0,
        baseFee: base,
        extraCharges: sanitizedExtras,
        extraChargesAmount: totalExtras,
        extraChargesRemarks: sanitizedExtras.map((e) => e.heading).join(', '),
        discount,
        itemTotal,
        totalAmount: itemTotal,
      };
    });

    setDraftBatchItems(mappedItems);
    setSelectedUnbilledKeyToAdd('');
    setIsEditDraftModalOpen(true);
  };

  // Remove a request ID from draft invoice (releases request back to unbilled!)
  const handleRemoveItemFromDraft = (itemKeyOrReqId: string) => {
    setDraftBatchItems((prev) =>
      prev.filter((item) => (item.requestId || item.appId) !== itemKeyOrReqId)
    );
  };

  // Add an available unbilled request ID to the draft invoice
  const handleAddUnbilledItemToDraft = () => {
    if (!selectedUnbilledKeyToAdd) return;
    const targetCase = allUnbilledCases.find((c) => c.key === selectedUnbilledKeyToAdd);
    if (!targetCase) return;

    const newItem: BillingBatchItem = {
      appId: targetCase.appId,
      collateralId: targetCase.collateralId,
      collateralNumber: targetCase.collateral.collateralNumber || targetCase.collateralId,
      customerName: targetCase.borrowerName,
      propertyType: targetCase.collateralType,
      branchName: targetCase.branchName,
      branchCode: targetCase.branchCode,
      branchCity: targetCase.city,
      requestId: targetCase.requestId,
      serviceCategory: targetCase.domain === 'FI' ? 'FI' : targetCase.application?.serviceCategory,
      serviceTierCode: targetCase.serviceTierCode,
      serviceTierName: targetCase.serviceTierName,
      initiationCode: targetCase.initiationCode,
      initiationCodeName: targetCase.initiationCodeName,
      agreedBaseFee: Number(targetCase.baseTariff) || 0,
      baseFee: Number(targetCase.baseTariff) || 0,
      actualDistanceKm: targetCase.actualDistanceKm,
      serviceGeoLimitKm: targetCase.serviceGeoLimitKm,
      isOutstation: targetCase.isOutstation,
      outstationFee: targetCase.outstationSurchargeFee,
      extraChargesAmount: Number(targetCase.extraChargesAmount) || 0,
      extraChargesRemarks: targetCase.extraChargeRemarks,
      discount: Number(targetCase.discountAmount) || 0,
      discountRemarks: targetCase.discountRemarks,
      itemTotal: targetCase.totalEstimated,
      totalAmount: targetCase.totalEstimated,
      valuationAmount: targetCase.assessedValue,
      completionDate: targetCase.visitDate,
      extraCharges: (targetCase.selectedExtraCharges || []).map((sec) => ({
        id: sec.id,
        heading: sec.name,
        amount: sec.amount,
        description: sec.remarks,
      })),
    };

    setDraftBatchItems((prev) => [...prev, newItem]);
    setSelectedUnbilledKeyToAdd('');
  };

  // Update line charges for an item inside draft invoice
  const handleUpdateDraftItemField = (
    reqIdOrAppId: string,
    field: 'baseFee' | 'extraChargesAmount' | 'discount' | 'extraChargesRemarks',
    val: any
  ) => {
    setDraftBatchItems((prev) =>
      prev.map((item) => {
        if ((item.requestId || item.appId) === reqIdOrAppId) {
          const updated = { ...item, [field]: val };
          const base = Number(updated.baseFee) || 0;
          const extras = Number(updated.extraChargesAmount) || 0;
          const disc = Number(updated.discount) || 0;
          updated.itemTotal = Math.max(0, base + extras - disc);
          updated.totalAmount = updated.itemTotal;
          return updated;
        }
        return item;
      })
    );
  };

  // Save changes to Draft Invoice or Final Submit to Bank
  const handleSaveDraftChanges = (submitAsFinal = false) => {
    if (!editingDraftInvoice) return;
    if (draftBatchItems.length === 0) {
      return;
    }

    const baseSum = draftBatchItems.reduce((acc, bi) => acc + (Number(bi.baseFee) || 0), 0);
    const extraSum = draftBatchItems.reduce((acc, bi) => acc + (Number(bi.extraChargesAmount) || (bi.extraCharges?.reduce((s, e) => s + e.amount, 0) || 0)), 0);
    const discSum = draftBatchItems.reduce((acc, bi) => acc + (Number(bi.discount) || 0), 0);
    const subTotal = Math.max(0, baseSum + extraSum - discSum);
    const gstAmount = Math.round(subTotal * 0.18);
    const totalAmount = subTotal + gstAmount;

    // Aggregate extra charges
    const aggregatedExtras: BillingInvoiceExtraCharge[] = [];
    draftBatchItems.forEach((bi) => {
      if (bi.extraCharges && bi.extraCharges.length > 0) {
        aggregatedExtras.push(...bi.extraCharges);
      } else if (bi.extraChargesAmount && bi.extraChargesAmount > 0) {
        aggregatedExtras.push({
          id: `EC-${Date.now()}-${Math.random().toString().slice(-4)}`,
          heading: bi.extraChargesRemarks || `Extra Charge (${bi.requestId})`,
          amount: bi.extraChargesAmount,
        });
      }
    });

    const updatedInvoice: BillingInvoice = {
      ...editingDraftInvoice,
      invoiceNumber: draftInvoiceNumber.trim() || editingDraftInvoice.invoiceNumber,
      billingCycle: draftBillingMonth,
      billingPeriod: draftBillingMonth,
      baseFee: baseSum,
      extraCharges: aggregatedExtras,
      discount: discSum,
      subTotal,
      gstAmount,
      totalAmount,
      status: submitAsFinal ? 'SUBMITTED_BY_VENDOR' : 'DRAFT_GENERATED',
      submittedDate: submitAsFinal ? new Date().toLocaleDateString('en-IN') : editingDraftInvoice.submittedDate,
      includedAppCount: draftBatchItems.length,
      includedAppIds: draftBatchItems.map((b) => b.appId),
      batchItems: draftBatchItems,
    };

    onSubmitInvoice(updatedInvoice);
    if (viewingInvoiceScreen && viewingInvoiceScreen.invoiceId === updatedInvoice.invoiceId) {
      setViewingInvoiceScreen(updatedInvoice);
      setDraftDetailItems(submitAsFinal ? null : updatedInvoice.batchItems || null);
      setDraftDetailInvoiceId(submitAsFinal ? null : updatedInvoice.invoiceId);
      setDraftDetailDirty(false);
      setDraftDetailRemarks(null);
    }
    setIsEditDraftModalOpen(false);
    setEditingDraftInvoice(null);
  };

  // Delete / Discard Draft Invoice (releases all Request IDs back to unbilled)
  const handleDeleteDraftInvoice = (invoiceId: string) => {
    if (onDeleteInvoice) {
      onDeleteInvoice(invoiceId);
    }
  };

  // Open Bank Validation Modal (For Bank User)
  const handleOpenValidateModal = (inv: BillingInvoice, action: 'APPROVE' | 'DISPUTE') => {
    setValidationTarget(inv);
    setValidationAction(action);
    setValidationRemarks(
      action === 'APPROVE'
        ? `Credit Risk Desk verified tariff schedule & mandate breakdown for ${inv.includedAppCount || 1} request(s). Approved and moved to SETTLED.`
        : `Discrepancy noted in billed tariff or extra charges. Please review outstation distance and resubmit revised bill.`
    );
    setIsValidationModalOpen(true);
  };

  const handleConfirmValidation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validationTarget) return;

    onValidateInvoice(
      validationTarget.invoiceId,
      validationAction,
      validationRemarks,
      validationAction === 'APPROVE' ? paymentRefNumber : undefined
    );

    setIsValidationModalOpen(false);
    setValidationTarget(null);
  };

  // Open Disputed Invoice Resubmission Modal (Strictly for Agency User)
  const handleOpenResubmitModal = (inv: BillingInvoice) => {
    setResubmitTargetInvoice(inv);
    const matchedVendor = vendors.find(
      (v) =>
        v.parentVendorId === inv.parentVendorId ||
        v.agencyName.trim().toLowerCase() === (inv.agencyName || '').trim().toLowerCase()
    );
    const resolvedInvNo = isStandardInvoiceNumber(inv.invoiceNumber)
      ? inv.invoiceNumber
      : syncInvoiceNumberMonth(
          inv.invoiceNumber || inv.invoiceId,
          inv.billingCycle || inv.billingPeriod || inv.generatedDate || formatBillingCycleLabel(new Date()),
          matchedVendor?.agencyType,
          matchedVendor?.agencyTypeName,
          inv.agencyName
        );
    setResubmitInvoiceNumber(resolvedInvNo);
    setResubmitVendorRemarks(inv.vendorRemarks || '');
    setResubmitItems(
      inv.batchItems && inv.batchItems.length > 0
        ? inv.batchItems.map((bi) => ({ ...bi }))
        : [
            {
              appId: inv.appId || 'APP-100012',
              collateralId: inv.collateralId || 'COL-001',
              customerName: inv.customerName || 'Borrower',
              propertyType: inv.propertyType || 'Residential Apartment',
              branchName: inv.branchName || 'Servicing Branch',
              branchCode: inv.branchCode || 'BR-01',
              requestId: inv.requestId || normalizeValuationRequestId(undefined, inv.appId || 'APP-100012', inv.collateralId || 'COL-001', 0),
              agreedBaseFee: inv.baseFee,
              baseFee: inv.baseFee,
              extraChargesAmount: (inv.extraCharges || []).reduce((a, b) => a + b.amount, 0),
              extraChargesRemarks: inv.extraCharges?.[0]?.heading || '',
              discount: 0,
              discountRemarks: '',
              itemTotal: inv.baseFee + (inv.extraCharges || []).reduce((a, b) => a + b.amount, 0),
            },
          ]
    );
    setIsResubmitModalOpen(true);
  };

  // Update specific item in resubmit modal
  const handleUpdateResubmitItem = (
    idx: number,
    field: 'baseFee' | 'extraChargesAmount' | 'extraChargesRemarks' | 'discount' | 'discountRemarks',
    val: any
  ) => {
    setResubmitItems((prev) =>
      prev.map((item, i) => {
        if (i === idx) {
          const updated = { ...item, [field]: val };
          const base = Number(updated.baseFee) || 0;
          const extras = Number(updated.extraChargesAmount) || 0;
          const discount = Number(updated.discount) || 0;
          updated.itemTotal = Math.max(0, base + extras - discount);
          return updated;
        }
        return item;
      })
    );
  };

  const handleConfirmResubmitInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resubmitTargetInvoice) return;

    const baseSum = resubmitItems.reduce((acc, it) => acc + (Number(it.baseFee) || 0), 0);
    const extraSum = resubmitItems.reduce((acc, it) => acc + (Number(it.extraChargesAmount) || 0), 0);
    const discountSum = resubmitItems.reduce((acc, it) => acc + (Number(it.discount) || 0), 0);
    const subTotal = Math.max(0, baseSum + extraSum - discountSum);
    const gstAmount = Math.round(subTotal * 0.18);
    const grandTotal = subTotal + gstAmount;

    const updatedInvoice: BillingInvoice = {
      ...resubmitTargetInvoice,
      invoiceNumber: resubmitInvoiceNumber.trim(),
      baseFee: baseSum,
      extraCharges: extraSum > 0 ? [
        {
          id: `EXT-RESUB-${Date.now()}`,
          heading: 'Revised Extra Charges',
          amount: extraSum,
        }
      ] : [],
      subTotal,
      gstAmount,
      totalAmount: grandTotal,
      vendorRemarks: resubmitVendorRemarks,
      status: 'SUBMITTED_BY_VENDOR',
      submittedDate: new Date().toLocaleDateString('en-IN'),
      bankValidationRemarks: undefined,
      batchItems: resubmitItems,
    };

    onSubmitInvoice(updatedInvoice);
    setIsResubmitModalOpen(false);
    setResubmitTargetInvoice(null);
  };

  // Derive active invoice for dedicated full-screen record detail view
  const activeInvoiceScreen = viewingInvoiceScreen
    ? invoices.find((i) => i.invoiceId === viewingInvoiceScreen.invoiceId) || viewingInvoiceScreen
    : null;

  // Reset inline Draft Detail buffer whenever navigating to another invoice or leaving Draft status
  useEffect(() => {
    if (!activeInvoiceScreen || activeInvoiceScreen.status !== 'DRAFT_GENERATED') {
      setDraftDetailItems(null);
      setDraftDetailInvoiceId(null);
      setDraftDetailDirty(false);
      setDraftDetailRemarks(null);
      setDraftDetailSavedNotice(false);
    } else if (draftDetailInvoiceId && draftDetailInvoiceId !== activeInvoiceScreen.invoiceId) {
      setDraftDetailItems(null);
      setDraftDetailInvoiceId(null);
      setDraftDetailDirty(false);
      setDraftDetailRemarks(null);
      setDraftDetailSavedNotice(false);
    }
  }, [activeInvoiceScreen?.invoiceId, activeInvoiceScreen?.status]);

  // Baseline line items for an invoice record
  const getBaselineInvoiceItems = (inv: BillingInvoice): BillingBatchItem[] => {
    if (inv.batchItems && inv.batchItems.length > 0) {
      return inv.batchItems.map((bi, idx) => {
        if ((!bi.extraCharges || bi.extraCharges.length === 0) && Number(bi.extraChargesAmount) > 0) {
          return {
            ...bi,
            extraCharges: [
              {
                id: `EXISTING-EC-${bi.requestId || bi.appId || idx}`,
                heading: bi.extraChargesRemarks || 'Applied Extra Charge',
                amount: Number(bi.extraChargesAmount),
              },
            ],
          };
        }
        return bi;
      });
    }
    return [
      {
        requestId: inv.requestId || normalizeValuationRequestId(undefined, inv.appId || 'APP-100086', inv.collateralId || 'COL-001', 0),
        appId: inv.appId || 'APP-100086',
        collateralId: inv.collateralId || 'COL-001',
        customerName: inv.customerName || 'Borrower',
        propertyType: inv.propertyType || 'Residential Apartment',
        branchName: inv.branchName || 'Bengaluru Main Hub',
        branchCode: inv.branchCode || 'BR-01',
        actualDistanceKm: 18,
        serviceGeoLimitKm: 25,
        baseFee: inv.baseFee,
        agreedBaseFee: inv.baseFee,
        extraCharges: inv.extraCharges || [],
        extraChargesAmount: (inv.extraCharges || []).reduce((a, b) => a + (Number(b.amount) || 0), 0),
        discount: inv.discount || 0,
        itemTotal: inv.subTotal || inv.baseFee,
        totalAmount: inv.totalAmount,
      },
    ];
  };

  // Recompute consolidated BillingInvoice payload from updated line items
  const buildUpdatedDraftInvoiceFromItems = (
    inv: BillingInvoice,
    updatedItems: BillingBatchItem[],
    submitAsFinal = false
  ): BillingInvoice => {
    const baseSum = updatedItems.reduce((acc, bi) => acc + (Number(bi.baseFee ?? bi.agreedBaseFee) || 0), 0);
    const extraSum = updatedItems.reduce((acc, bi) => {
      const lineExtras =
        bi.extraCharges && bi.extraCharges.length > 0
          ? bi.extraCharges.reduce((s, e) => s + (Number(e.amount) || 0), 0)
          : Number(bi.extraChargesAmount) || 0;
      return acc + lineExtras;
    }, 0);
    const discSum = updatedItems.reduce((acc, bi) => acc + (Number(bi.discount) || 0), 0);
    const subTotal = Math.max(0, baseSum + extraSum - discSum);
    const gstRate = Number(inv.gstRatePercent) || 18;
    const gstAmount = Math.round(subTotal * (gstRate / 100));
    const totalAmount = subTotal + gstAmount;

    const aggregatedExtras: BillingInvoiceExtraCharge[] = [];
    updatedItems.forEach((bi) => {
      if (bi.extraCharges && bi.extraCharges.length > 0) {
        aggregatedExtras.push(...bi.extraCharges);
      } else if (bi.extraChargesAmount && bi.extraChargesAmount > 0) {
        aggregatedExtras.push({
          id: `EC-${Date.now()}-${Math.random().toString().slice(-4)}`,
          heading: bi.extraChargesRemarks || `Extra Charge (${bi.requestId || bi.appId})`,
          amount: bi.extraChargesAmount,
        });
      }
    });

    return {
      ...inv,
      baseFee: baseSum,
      extraCharges: aggregatedExtras,
      discount: discSum,
      subTotal,
      gstAmount,
      totalAmount,
      vendorRemarks:
        draftDetailInvoiceId === inv.invoiceId && draftDetailRemarks !== null
          ? draftDetailRemarks
          : inv.vendorRemarks,
      status: submitAsFinal ? 'SUBMITTED_BY_VENDOR' : 'DRAFT_GENERATED',
      submittedDate: submitAsFinal
        ? new Date().toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          })
        : inv.submittedDate,
      includedAppCount: updatedItems.length,
      includedAppIds: updatedItems.map((b) => b.appId),
      batchItems: updatedItems,
    };
  };

  // Persist inline Draft Detail modifications to state & Firestore (or submit final invoice to bank)
  const handleSaveDraftDetailChanges = (
    inv: BillingInvoice,
    overrideItems?: BillingBatchItem[],
    submitAsFinal = false
  ) => {
    const itemsToSave =
      overrideItems ||
      (draftDetailInvoiceId === inv.invoiceId && draftDetailItems ? draftDetailItems : getBaselineInvoiceItems(inv));
    const updatedInvoice = buildUpdatedDraftInvoiceFromItems(inv, itemsToSave, submitAsFinal);
    onSubmitInvoice(updatedInvoice);
    setViewingInvoiceScreen(updatedInvoice);
    setDraftDetailItems(submitAsFinal ? null : itemsToSave);
    setDraftDetailInvoiceId(submitAsFinal ? null : inv.invoiceId);
    setDraftDetailDirty(false);
    if (submitAsFinal) {
      setDraftDetailRemarks(null);
      setDraftDetailSavedNotice(false);
    } else {
      setDraftDetailSavedNotice(true);
      setTimeout(() => setDraftDetailSavedNotice(false), 2600);
    }
  };

  // Inline Discount update on Draft Detail screen (recalculates totals immediately)
  const handleUpdateDraftDetailDiscount = (
    inv: BillingInvoice,
    baselineItems: BillingBatchItem[],
    itemIndex: number,
    rawVal: string
  ) => {
    const parsedDiscount = rawVal.trim() === '' ? 0 : Math.max(0, Number(rawVal) || 0);
    const sourceItems =
      draftDetailInvoiceId === inv.invoiceId && draftDetailItems ? draftDetailItems : baselineItems;
    const nextItems = sourceItems.map((item, idx) => {
      if (idx !== itemIndex) return item;
      const base = Number(item.baseFee ?? item.agreedBaseFee) || 0;
      const extras =
        item.extraCharges && item.extraCharges.length > 0
          ? item.extraCharges.reduce((s, e) => s + (Number(e.amount) || 0), 0)
          : Number(item.extraChargesAmount) || 0;
      const netTotal = Math.max(0, base + extras - parsedDiscount);
      return {
        ...item,
        discount: parsedDiscount,
        itemTotal: netTotal,
        totalAmount: netTotal,
      };
    });
    setDraftDetailInvoiceId(inv.invoiceId);
    setDraftDetailItems(nextItems);
    setDraftDetailDirty(true);
  };

  // Toggle Extra Charge on Draft Detail screen (via Select Extra Charges modal)
  const handleToggleDraftDetailExtraCharge = (
    inv: BillingInvoice,
    itemIndex: number,
    charge: { id: string; name: string; amount: number; code?: string }
  ) => {
    const baselineItems = getBaselineInvoiceItems(inv);
    const sourceItems =
      draftDetailInvoiceId === inv.invoiceId && draftDetailItems ? draftDetailItems : baselineItems;
    const nextItems = sourceItems.map((item, idx) => {
      if (idx !== itemIndex) return item;
      const currentExtras = item.extraCharges || [];
      const exists = currentExtras.some(
        (c) => c.id === charge.id || c.heading.trim().toLowerCase() === charge.name.trim().toLowerCase()
      );
      let updatedExtras: BillingInvoiceExtraCharge[];
      if (exists) {
        updatedExtras = currentExtras.filter(
          (c) => c.id !== charge.id && c.heading.trim().toLowerCase() !== charge.name.trim().toLowerCase()
        );
      } else {
        updatedExtras = [
          ...currentExtras,
          {
            id: charge.id,
            heading: charge.name,
            amount: charge.amount,
            description: `Agreed matrix rate: ₹${charge.amount}`,
          },
        ];
      }
      const totalExtras = updatedExtras.reduce((a, b) => a + Number(b.amount || 0), 0);
      const base = Number(item.baseFee ?? item.agreedBaseFee) || 0;
      const discount = Number(item.discount) || 0;
      const remarks = updatedExtras.map((e) => e.heading).join(', ');
      const netTotal = Math.max(0, base + totalExtras - discount);
      return {
        ...item,
        extraCharges: updatedExtras,
        extraChargesAmount: totalExtras,
        extraChargesRemarks: remarks,
        itemTotal: netTotal,
        totalAmount: netTotal,
      };
    });
    setDraftDetailInvoiceId(inv.invoiceId);
    setDraftDetailItems(nextItems);
    setDraftDetailDirty(true);
  };

  // Render clean, minimal invoice detail view aligned with project template
  const renderInvoiceDetailScreen = (inv: BillingInvoice) => {
    const isDisputed = inv.status === 'DISPUTED';
    const isSettled = inv.status === 'SETTLED' || inv.status === 'BANK_VALIDATED';
    const isDraft = inv.status === 'DRAFT_GENERATED';
    const canModifyDraft = isDraft && isVendor && (canGenerateInvoice || canApplyExtraCharges);

    const baselineItems = getBaselineInvoiceItems(inv);
    const hasLocalDraftState = isDraft && draftDetailInvoiceId === inv.invoiceId && draftDetailItems !== null;
    const billedItems: BillingBatchItem[] = hasLocalDraftState ? draftDetailItems! : baselineItems;

    const totalBaseFee =
      billedItems.reduce((acc, r) => acc + Number(r.baseFee ?? r.agreedBaseFee ?? 0), 0) || inv.baseFee || 0;
    const computedLineExtras = billedItems.reduce((acc, r) => {
      const hasArray = Array.isArray(r.extraCharges) && r.extraCharges.length > 0;
      const sum = hasArray
        ? (r.extraCharges || []).reduce((a, b) => a + Number(b.amount || 0), 0)
        : Number(r.extraChargesAmount || 0);
      return acc + sum;
    }, 0);
    const totalExtras = hasLocalDraftState
      ? computedLineExtras
      : computedLineExtras || (inv.extraCharges || []).reduce((a, b) => a + Number(b.amount || 0), 0);
    const computedLineDiscount = billedItems.reduce((acc, r) => acc + Number(r.discount || 0), 0);
    const totalDiscount = hasLocalDraftState ? computedLineDiscount : computedLineDiscount || inv.discount || 0;

    const gstRate = Number(inv.gstRatePercent) || 18;
    const halfGstRate = gstRate / 2;
    const displaySubTotal = hasLocalDraftState
      ? Math.max(0, totalBaseFee + totalExtras - totalDiscount)
      : inv.subTotal !== undefined
      ? inv.subTotal
      : Math.max(0, totalBaseFee + totalExtras - totalDiscount);
    const displayGstAmount = hasLocalDraftState
      ? Math.round(displaySubTotal * (gstRate / 100))
      : inv.gstAmount !== undefined
      ? inv.gstAmount
      : Math.round(displaySubTotal * (gstRate / 100));
    const displayTotalAmount = hasLocalDraftState
      ? displaySubTotal + displayGstAmount
      : inv.totalAmount !== undefined
      ? inv.totalAmount
      : displaySubTotal + displayGstAmount;

    const effectiveDraftInvoice =
      hasLocalDraftState || (isDraft && draftDetailInvoiceId === inv.invoiceId && draftDetailRemarks !== null)
        ? buildUpdatedDraftInvoiceFromItems(inv, billedItems, false)
        : inv;

    const statusLabel = isDraft
      ? 'Draft'
      : isSettled
      ? 'Settled & Paid'
      : isDisputed
      ? 'Disputed'
      : 'Submitted to Bank';

    const statusToneClass = isDraft
      ? 'text-amber-700'
      : isSettled
      ? 'text-emerald-700'
      : isDisputed
      ? 'text-rose-700'
      : 'text-blue-700';

    return (
      <div className="max-w-[1500px] mx-auto space-y-4 animate-in fade-in duration-150">
        {/* Minimal Page Header */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3.5 border-b border-slate-200/80">
          <div className="flex items-start gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setViewingInvoiceScreen(null)}
              className="mt-0.5 w-8 h-8 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
              title="Back to Invoices"
              aria-label="Back to Invoices"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-lg font-semibold font-mono text-slate-900 tracking-tight truncate">
                  {inv.invoiceNumber || inv.invoiceId}
                </h1>
                <span className="text-slate-300">·</span>
                <span className={`text-xs font-medium ${statusToneClass}`}>{statusLabel}</span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span className="text-slate-700 font-medium">{inv.agencyName}</span>
                <span className="text-slate-300">·</span>
                <span>{inv.branchName || 'Bengaluru Main Hub'}</span>
                <span className="text-slate-300">·</span>
                <span>{inv.billingCycleMonth || 'August 2026'}</span>
                <span className="text-slate-300">·</span>
                <span>Dated {inv.submittedDate || inv.generatedDate}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap shrink-0">
            {canModifyDraft && (
              <>
                <button
                  type="button"
                  onClick={() => handleOpenEditDraftModal(effectiveDraftInvoice)}
                  className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  title="Add or remove requests, or edit invoice number & billing cycle"
                >
                  <Pencil className="w-3.5 h-3.5 text-slate-500" />
                  <span>Edit Draft</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleDeleteDraftInvoice(inv.invoiceId);
                    setViewingInvoiceScreen(null);
                  }}
                  className="px-3 py-1.5 text-xs font-medium text-rose-600 bg-white hover:bg-rose-50 border border-slate-200 hover:border-rose-200 rounded-lg inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  title="Discard Draft Invoice"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Discard</span>
                </button>
              </>
            )}

            {canDownloadInvoicePdf && (
              <button
                type="button"
                onClick={() => setPrintInvoiceTarget(effectiveDraftInvoice)}
                className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                title="Print or export PDF tax invoice"
              >
                <Printer className="w-3.5 h-3.5 text-slate-500" />
                <span>Print / PDF</span>
              </button>
            )}

            {isDisputed && isVendor && canQueryInvoice && (
              <button
                type="button"
                onClick={() => handleOpenResubmitModal(inv)}
                className="px-3.5 py-1.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                title="Edit disputed items and resubmit to bank"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Edit &amp; Resubmit</span>
              </button>
            )}

            {!isVendor && !isSettled && !isDraft && (
              <>
                {!isDisputed && (
                  <button
                    type="button"
                    onClick={() => handleOpenValidateModal(inv, 'DISPUTE')}
                    className="px-3 py-1.5 text-xs font-medium text-rose-700 bg-white hover:bg-rose-50 border border-rose-200 rounded-lg inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    title="Raise discrepancy or tariff dispute"
                  >
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>Raise Dispute</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleOpenValidateModal(inv, 'APPROVE')}
                  className="px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  title="Approve and record payment settlement"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Settle &amp; Pay</span>
                </button>
              </>
            )}

            {canDeleteInvoiceRecord && (
              <button
                type="button"
                onClick={() => setInvoicePendingDelete(inv)}
                className="px-3 py-1.5 text-xs font-semibold text-rose-600 bg-white hover:bg-rose-50 border border-rose-200 rounded-lg inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                title="Delete Invoice Record"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            )}
          </div>
        </div>

        {/* Compact Flat Summary Strip */}
        <div className="bg-white rounded-xl border border-slate-200/80 px-5 py-3.5">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-y-3 gap-x-5">
            <div>
              <div className="text-[11px] font-medium text-slate-400">Agency</div>
              <div className="text-sm font-medium text-slate-900 mt-0.5 truncate">{inv.agencyName}</div>
              <div className="text-[11px] text-slate-500 font-mono mt-0.5">{inv.parentVendorId}</div>
            </div>

            <div className="lg:border-l lg:border-slate-100 lg:pl-5">
              <div className="text-[11px] font-medium text-slate-400">Servicing Branch</div>
              <div className="text-sm font-medium text-slate-900 mt-0.5 truncate">
                {inv.branchName || 'Bengaluru Main Hub'}
              </div>
              <div className="text-[11px] text-slate-500 font-mono mt-0.5">{inv.branchCode || 'BR-01'}</div>
            </div>

            <div className="lg:border-l lg:border-slate-100 lg:pl-5">
              <div className="text-[11px] font-medium text-slate-400">Mandates</div>
              <div className="text-sm font-medium text-slate-900 mt-0.5 tabular-nums">
                {billedItems.length} {billedItems.length === 1 ? 'request' : 'requests'}
              </div>
            </div>

            <div className="lg:border-l lg:border-slate-100 lg:pl-5">
              <div className="text-[11px] font-medium text-slate-400">Taxable Subtotal</div>
              <div className="text-sm font-medium font-mono tabular-nums text-slate-900 mt-0.5">
                ₹{displaySubTotal.toLocaleString('en-IN')}
              </div>
              <div className="text-[11px] text-slate-500 font-mono tabular-nums mt-0.5">
                GST ({gstRate}%): ₹{displayGstAmount.toLocaleString('en-IN')}
              </div>
            </div>

            <div className="col-span-2 sm:col-span-1 lg:border-l lg:border-slate-100 lg:pl-5">
              <div className="text-[11px] font-medium text-slate-400">Total Payable</div>
              <div className="text-base font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
                ₹{displayTotalAmount.toLocaleString('en-IN')}
              </div>
              <div className="text-[11px] mt-0.5">
                {isSettled && inv.paymentReference ? (
                  <span className="font-mono text-emerald-700">Ref: {inv.paymentReference}</span>
                ) : (
                  <span className="text-slate-500">Inclusive of GST</span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Unified Workspace Card: Line Items, Remarks & Tax Breakdown */}
        <div className="bg-white rounded-xl border border-slate-200/80 divide-y divide-slate-100">
          {/* Section 1: Billed Requests Table */}
          <div>
            <div className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-900">
                Billed Requests ({billedItems.length})
              </h2>
              {canModifyDraft && (
                <span className="text-xs text-slate-500">
                  Edit extra charges or discounts inline
                </span>
              )}
            </div>

            <div className="overflow-x-auto border-t border-slate-100">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50/70 text-[11px] font-medium text-slate-500 border-b border-slate-100">
                    <th className="py-2.5 pl-5 pr-2 w-8 whitespace-nowrap">#</th>
                    <th className="py-2.5 px-3 whitespace-nowrap">Request ID</th>
                    <th className="py-2.5 px-3 whitespace-nowrap">App No</th>
                    <th className="py-2.5 px-3 whitespace-nowrap">Borrower</th>
                    <th className="py-2.5 px-3 whitespace-nowrap">Service Tier</th>
                    <th className="py-2.5 px-3 whitespace-nowrap">Initiation Code</th>
                    <th className="py-2.5 px-3 text-right whitespace-nowrap">Distance</th>
                    <th className="py-2.5 px-3 text-right whitespace-nowrap">Base Tariff</th>
                    <th className="py-2.5 px-3 text-right whitespace-nowrap">Extra Charges</th>
                    <th className="py-2.5 px-3 text-right whitespace-nowrap">Discount</th>
                    <th className="py-2.5 pl-3 pr-5 text-right whitespace-nowrap">Net Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {billedItems.map((req, rIdx) => {
                    const matchedApp = applications.find(
                      (a) => a.id === req.appId || a.applicationNumber === req.appId
                    );
                    const appCollaterals =
                      matchedApp?.collateralsList && matchedApp.collateralsList.length > 0
                        ? matchedApp.collateralsList
                        : matchedApp?.collaterals && matchedApp.collaterals.length > 0
                        ? matchedApp.collaterals
                        : [];
                    const matchedColEntry =
                      appCollaterals.find(
                        (c) =>
                          (req.collateralId &&
                            (c.collateralId === req.collateralId ||
                              c.collateralNumber === req.collateralId)) ||
                          (req.requestId &&
                            (c.assignedVendors || []).some(
                              (v) => v.requestId === req.requestId
                            ))
                      ) || appCollaterals[0];
                    const matchedCol = matchedColEntry || matchedApp?.collateral;
                    const matchedAssignment =
                      (matchedColEntry?.assignedVendors || matchedApp?.assignedVendors || []).find(
                        (v) =>
                          (req.requestId && v.requestId === req.requestId) ||
                          (inv.parentVendorId && v.parentVendorId === inv.parentVendorId)
                      ) || matchedApp?.vendor;
                    const actualD = Number(req.actualDistanceKm) || 18;
                    const geoL = Number(req.serviceGeoLimitKm) || 25;

                    const reqBase = Number(req.baseFee ?? req.agreedBaseFee ?? 0);
                    const reqExtras = req.extraCharges || [];
                    const reqExtrasSum =
                      reqExtras.length > 0
                        ? reqExtras.reduce((a, b) => a + Number(b.amount || 0), 0)
                        : Number(req.extraChargesAmount || 0);
                    const reqDisc = Number(req.discount || 0);
                    const reqTotal =
                      hasLocalDraftState || req.itemTotal === undefined
                        ? Math.max(0, reqBase + reqExtrasSum - reqDisc)
                        : req.itemTotal;

                    const isFiLineItem =
                      req.serviceCategory === 'FI' ||
                      req.requestId?.startsWith('FIV-') ||
                      req.requestId?.startsWith('FI-') ||
                      req.propertyType?.startsWith('FI ') ||
                      (inv.invoiceNumber || '').toUpperCase().includes('/FI/') ||
                      (inv.invoiceNumber || '').toUpperCase().includes('-FI-') ||
                      inv.serviceCategory === 'FI';
                    const fiDefaultTier = isFiLineItem
                      ? getFiDefaultTierForAddressType('RESIDENCE', serviceTiers)
                      : null;
                    const fiDefaultInit = isFiLineItem
                      ? getFiDefaultInitiationCode(initiationCodes)
                      : null;

                    const matchedTierMaster = serviceTiers.find(
                      (t) =>
                        t.tierCode === matchedCol?.serviceTierCode ||
                        t.tierName === matchedCol?.serviceTierName
                    );
                    const tierDisplayName = isFiLineItem
                      ? req.serviceTierName || fiDefaultTier?.tierName || 'Field Investigation'
                      : req.serviceTierName ||
                        matchedCol?.serviceTierName ||
                        matchedTierMaster?.tierName ||
                        (matchedCol?.serviceTierCode === 'NEW_APF'
                          ? 'New APF'
                          : matchedCol?.serviceTierCode || 'Standard');

                    const initiationCodeShort = isFiLineItem
                      ? req.initiationCode || fiDefaultInit?.code || 'FI_NEW'
                      : req.initiationCode ||
                        (matchedAssignment as any)?.initiationCode ||
                        matchedApp?.initiationCode ||
                        'NEW';
                    const matchedInitMaster = initiationCodes.find(
                      (ic) => ic.code.toUpperCase() === initiationCodeShort.toUpperCase()
                    );

                    return (
                      <tr key={req.requestId || req.appId || rIdx} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-3 pl-5 pr-2 text-slate-400 font-mono tabular-nums whitespace-nowrap">
                          {rIdx + 1}
                        </td>

                        <td className="py-3 px-3 font-mono font-medium text-blue-700 whitespace-nowrap">
                          {req.requestId || normalizeValuationRequestId(undefined, req.appId, req.collateralId, rIdx)}
                        </td>

                        <td className="py-3 px-3 font-mono whitespace-nowrap">
                          {onNavigateToApp ? (
                            <button
                              type="button"
                              onClick={() => {
                                onNavigateToApp(
                                  req.appId,
                                  isFiLineItem ? 'FI' : 'VALUATION',
                                  req.collateralId || matchedColEntry?.collateralId
                                );
                              }}
                              className="text-blue-700 hover:text-blue-800 hover:underline font-medium cursor-pointer inline-flex items-center gap-1"
                              title={`Open ${req.appId} details`}
                            >
                              <span>{req.appId}</span>
                              <ExternalLink className="w-3 h-3 opacity-70" />
                            </button>
                          ) : (
                            <span className="text-slate-700">{req.appId}</span>
                          )}
                        </td>

                        <td className="py-3 px-3 font-medium text-slate-900 whitespace-nowrap">
                          {req.customerName}
                        </td>

                        <td className="py-3 px-3 text-slate-800 whitespace-nowrap">
                          {tierDisplayName}
                        </td>

                        <td
                          className="py-3 px-3 font-mono text-slate-700 whitespace-nowrap"
                          title={matchedInitMaster?.name || matchedInitMaster?.codeName || initiationCodeShort}
                        >
                          {initiationCodeShort}
                        </td>

                        <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                          {actualD} km
                        </td>

                        <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-800 whitespace-nowrap">
                          ₹{reqBase.toLocaleString('en-IN')}
                        </td>

                        <td className="py-3 px-3 text-right whitespace-nowrap">
                          {canModifyDraft ? (
                            <div className="inline-flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  setActiveExtraChargeModal({
                                    mode: 'DRAFT_DETAIL',
                                    invoiceId: inv.invoiceId,
                                    itemIndex: rIdx,
                                    itemKey: req.requestId || `${req.appId}__${rIdx}`,
                                    requestId:
                                      req.requestId ||
                                      normalizeValuationRequestId(undefined, req.appId, req.collateralId, rIdx),
                                    borrowerName: req.customerName,
                                    collateralType: req.propertyType,
                                    agencyId: inv.parentVendorId,
                                    agencyName: inv.agencyName,
                                    agreementId: (inv as any).agreementId,
                                    baseTariff: reqBase,
                                    actualDistanceKm: actualD,
                                    serviceGeoLimitKm: geoL,
                                  })
                                }
                                className={`font-mono tabular-nums text-xs cursor-pointer hover:underline transition-colors ${
                                  reqExtrasSum > 0
                                    ? 'text-amber-700 font-medium hover:text-amber-900'
                                    : 'text-slate-500 hover:text-slate-800'
                                }`}
                                title="Click to modify extra charges"
                              >
                                {reqExtrasSum > 0 ? `+₹${reqExtrasSum.toLocaleString('en-IN')}` : '₹0'}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setActiveExtraChargeModal({
                                    mode: 'DRAFT_DETAIL',
                                    invoiceId: inv.invoiceId,
                                    itemIndex: rIdx,
                                    itemKey: req.requestId || `${req.appId}__${rIdx}`,
                                    requestId:
                                      req.requestId ||
                                      normalizeValuationRequestId(undefined, req.appId, req.collateralId, rIdx),
                                    borrowerName: req.customerName,
                                    collateralType: req.propertyType,
                                    agencyId: inv.parentVendorId,
                                    agencyName: inv.agencyName,
                                    agreementId: (inv as any).agreementId,
                                    baseTariff: reqBase,
                                    actualDistanceKm: actualD,
                                    serviceGeoLimitKm: geoL,
                                  })
                                }
                                className="w-5 h-5 rounded border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 flex items-center justify-center cursor-pointer transition-colors shrink-0"
                                title={
                                  reqExtras.length > 0
                                    ? `${reqExtras.length} extra charge(s) applied — click to modify`
                                    : 'Add extra charges'
                                }
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                setViewingExtraChargesModal({
                                  requestId:
                                    req.requestId ||
                                    normalizeValuationRequestId(undefined, req.appId, req.collateralId, rIdx),
                                  appId: req.appId,
                                  customerName: req.customerName,
                                  extraCharges: reqExtras,
                                  actualDistanceKm: actualD,
                                  serviceGeoLimitKm: geoL,
                                  totalAmount: reqExtrasSum,
                                })
                              }
                              className={`font-mono tabular-nums text-xs inline-flex items-center gap-1 cursor-pointer hover:underline transition-colors ${
                                reqExtrasSum > 0
                                  ? 'text-amber-700 font-medium hover:text-amber-900'
                                  : 'text-slate-400 hover:text-slate-600'
                              }`}
                              title="View extra charges breakdown"
                            >
                              <span>{reqExtrasSum > 0 ? `+₹${reqExtrasSum.toLocaleString('en-IN')}` : '₹0'}</span>
                              {reqExtrasSum > 0 && <ExternalLink className="w-2.5 h-2.5 opacity-60" />}
                            </button>
                          )}
                        </td>

                        <td className="py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                          {canModifyDraft ? (
                            <div className="relative inline-flex items-center justify-end">
                              <span className="pointer-events-none absolute left-2 text-[11px] text-slate-400">
                                ₹
                              </span>
                              <input
                                type="number"
                                min={0}
                                step="1"
                                value={reqDisc === 0 ? '' : reqDisc}
                                onChange={(e) => {
                                  setDraftDetailSavedNotice(false);
                                  handleUpdateDraftDetailDiscount(inv, baselineItems, rIdx, e.target.value);
                                }}
                                aria-label={`Discount in rupees for ${req.requestId || req.appId}`}
                                placeholder="0"
                                className="w-20 text-right font-mono tabular-nums text-xs border border-slate-200 hover:border-slate-300 rounded-md pl-5 pr-2 py-1 bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-rose-700 font-medium placeholder:text-slate-400 placeholder:font-normal"
                              />
                            </div>
                          ) : reqDisc > 0 ? (
                            <span className="text-rose-600 font-medium">-₹{reqDisc.toLocaleString('en-IN')}</span>
                          ) : (
                            <span className="text-slate-400">₹0</span>
                          )}
                        </td>

                        <td className="py-3 pl-3 pr-5 text-right font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                          ₹{reqTotal.toLocaleString('en-IN')}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Section 2: Remarks & Tax Summary */}
          <div className="px-5 py-5 grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left: Remarks & Verification Notes */}
            <div className="lg:col-span-7 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Agency Remarks
                </label>
                {canModifyDraft ? (
                  <textarea
                    rows={3}
                    value={
                      draftDetailInvoiceId === inv.invoiceId && draftDetailRemarks !== null
                        ? draftDetailRemarks
                        : inv.vendorRemarks || ''
                    }
                    onChange={(e) => {
                      setDraftDetailInvoiceId(inv.invoiceId);
                      setDraftDetailRemarks(e.target.value);
                      setDraftDetailDirty(true);
                      setDraftDetailSavedNotice(false);
                    }}
                    placeholder="Add billing remarks or justification for extra charges / discounts..."
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-800 placeholder:text-slate-400 focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
                  />
                ) : (
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {inv.vendorRemarks || 'No remarks added.'}
                  </p>
                )}
              </div>

              {inv.bankValidationRemarks && (
                <div
                  className={`pl-3 border-l-2 text-xs space-y-0.5 ${
                    isDisputed ? 'border-rose-400 text-rose-900' : 'border-emerald-400 text-emerald-900'
                  }`}
                >
                  <div className="font-medium">Bank Scrutiny Note</div>
                  <p className="text-slate-600">{inv.bankValidationRemarks}</p>
                </div>
              )}

              {isSettled && canViewSettlementLedger && (
                <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-x-6 gap-y-1 text-xs">
                  <div>
                    <span className="text-slate-400">Settlement Ref: </span>
                    <span className="font-mono font-medium text-slate-800">
                      {inv.paymentReference || 'CMS/NEFT/BANK-DIRECT'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400">Status: </span>
                    <span className="font-medium text-emerald-700">Account Credited</span>
                  </div>
                </div>
              )}
            </div>

            {/* Right: Minimal Tax Summary */}
            <div className="lg:col-span-5 lg:border-l lg:border-slate-100 lg:pl-6">
              <div className="text-xs font-medium text-slate-700 mb-3">Tax Summary</div>

              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between text-slate-600">
                  <span>Base Tariff ({billedItems.length})</span>
                  <span className="font-mono tabular-nums text-slate-900">
                    ₹{totalBaseFee.toLocaleString('en-IN')}
                  </span>
                </div>

                <div className="flex items-center justify-between text-slate-600">
                  <span>Extra Charges</span>
                  <span
                    className={`font-mono tabular-nums ${
                      totalExtras > 0 ? 'text-amber-700 font-medium' : 'text-slate-400'
                    }`}
                  >
                    {totalExtras > 0 ? `+₹${totalExtras.toLocaleString('en-IN')}` : '₹0'}
                  </span>
                </div>

                {(totalDiscount > 0 || isDraft) && (
                  <div className="flex items-center justify-between text-slate-600">
                    <span>Discount</span>
                    <span
                      className={`font-mono tabular-nums ${
                        totalDiscount > 0 ? 'text-rose-600 font-medium' : 'text-slate-400'
                      }`}
                    >
                      {totalDiscount > 0 ? `-₹${totalDiscount.toLocaleString('en-IN')}` : '₹0'}
                    </span>
                  </div>
                )}

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between font-medium text-slate-800">
                  <span>Taxable Subtotal</span>
                  <span className="font-mono tabular-nums">₹{displaySubTotal.toLocaleString('en-IN')}</span>
                </div>

                <div className="flex items-center justify-between text-slate-500">
                  <span>
                    GST ({gstRate}% · CGST {halfGstRate}% + SGST {halfGstRate}%)
                  </span>
                  <span className="font-mono tabular-nums">₹{displayGstAmount.toLocaleString('en-IN')}</span>
                </div>

                <div className="pt-2.5 border-t border-slate-200 flex items-baseline justify-between">
                  <span className="text-sm font-semibold text-slate-900">Grand Total Payable</span>
                  <span className="text-lg font-semibold font-mono tabular-nums text-slate-900">
                    ₹{displayTotalAmount.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Section 3: Integrated Draft Action Footer */}
          {canModifyDraft && (
            <div className="px-5 py-3.5 bg-slate-50/50 rounded-b-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs">
                {draftDetailDirty ? (
                  <span className="font-medium text-amber-700">
                    Unsaved changes — save draft or submit to Bank.
                  </span>
                ) : draftDetailSavedNotice ? (
                  <span className="font-medium text-emerald-700 inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    Draft saved
                  </span>
                ) : (
                  <span className="text-slate-500">
                    Save changes or submit this invoice to the Bank.
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleSaveDraftDetailChanges(inv, undefined, false)}
                  className={`px-3.5 py-2 text-xs font-medium rounded-lg border inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                    draftDetailDirty
                      ? 'text-amber-900 bg-amber-50 hover:bg-amber-100 border-amber-300'
                      : 'text-slate-700 bg-white hover:bg-slate-50 border-slate-200'
                  }`}
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{draftDetailDirty ? 'Save Draft Changes' : 'Save Draft'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSaveDraftDetailChanges(inv, undefined, true)}
                  className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Submit Invoice to Bank</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {activeInvoiceScreen ? (
        renderInvoiceDetailScreen(activeInvoiceScreen)
      ) : (
        <>
          {/* Screen Title & Submenu Navigation */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 flex items-center justify-center text-white shadow-md shadow-emerald-500/20">
              <Receipt className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">
                Billing &amp; Invoices
              </h1>
              <p className="text-xs text-slate-500">
                City-wise unbilled completed mandates, multi-request batch invoicing &amp; settlement reconciliation
              </p>
            </div>
          </div>
        </div>

        {/* Active View Indicator (Controlled via Navigation Pane Submenus) */}
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-bold bg-white text-emerald-800 shadow-xs border border-slate-200">
            {activeSubmenu === 'UNBILLED' ? (
              <>
                <Clock className="w-4 h-4 text-amber-500" />
                <span>Unbilled Cases</span>
                <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono bg-emerald-100 text-emerald-800 font-semibold">
                  {allUnbilledCases.length}
                </span>
              </>
            ) : (
              <>
                <FileCheck2 className="w-4 h-4 text-emerald-600" />
                <span>Invoices</span>
                <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono bg-emerald-100 text-emerald-800 font-semibold">
                  {filteredInvoices.length}
                </span>
              </>
            )}
          </span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              activeSubmenu === 'UNBILLED'
                ? 'Search request ID, app #, borrower, city...'
                : 'Search invoice #, agency, city, status...'
            }
            className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-emerald-500 bg-slate-50 focus:bg-white transition-colors"
          />
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto flex-wrap">
          {/* City Filter (Mapped Branch Jurisdiction) */}
          <div className="flex items-center gap-2">
            <MapPin className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-xs text-slate-500 font-medium">Mapped Branch City:</span>
            <select
              value={selectedCityFilter}
              onChange={(e) => setSelectedCityFilter(e.target.value)}
              className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white text-slate-700 font-semibold focus:outline-hidden focus:ring-1 focus:ring-emerald-500 cursor-pointer"
            >
              <option value="ALL">All Cities ({availableCities.length})</option>
              {availableCities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          {/* Status Filter (Invoices sub-view) */}
          {activeSubmenu === 'INVOICES' && (
            <div className="flex items-center gap-2 ml-auto">
              <Filter className="w-3.5 h-3.5 text-slate-400" />
              <span className="text-xs text-slate-500 font-medium">Status:</span>
              <select
                value={invoiceStatusFilter}
                onChange={(e) => setInvoiceStatusFilter(e.target.value)}
                className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white text-slate-700 font-semibold focus:outline-hidden focus:ring-1 focus:ring-emerald-500 cursor-pointer"
              >
                <option value="ALL">All Invoices ({roleScopedInvoices.length})</option>
                {isVendor && (
                  <option value="DRAFT_GENERATED">
                    Draft Invoices ({roleScopedInvoices.filter((i) => i.status === 'DRAFT_GENERATED').length})
                  </option>
                )}
                <option value="SUBMITTED_BY_VENDOR">Under Review (Submitted)</option>
                <option value="SETTLED">Settled &amp; Paid</option>
                <option value="DISPUTED">Disputed (Action Required)</option>
              </select>
            </div>
          )}

          {activeSubmenu === 'UNBILLED' && (
            <div className="flex items-center gap-2 ml-auto flex-wrap">
              <div className="text-xs text-slate-400 font-medium mr-1">
                Ready to Bill:{' '}
                <span className="text-slate-800 font-semibold">{filteredUnbilledCases.length}</span> Requests
              </div>
              {filteredUnbilledCases.length > 0 && (
                <button
                  type="button"
                  onClick={() => handleSaveUnbilledCharges()}
                  disabled={dirtyChargeKeys.size === 0}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors ${
                    dirtyChargeKeys.size > 0
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer shadow-xs'
                      : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
                  }`}
                  title={
                    dirtyChargeKeys.size > 0
                      ? `Save updated charges for ${dirtyChargeKeys.size} modified request(s)`
                      : 'Edit Extra Charges or Discount to enable Save'
                  }
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>
                    Save Charges{dirtyChargeKeys.size > 0 ? ` (${dirtyChargeKeys.size})` : ''}
                  </span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {activeSubmenu === 'UNBILLED' && saveFeedbackMessage && (
        <div className="px-4 py-2.5 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between text-xs text-emerald-800">
          <div className="flex items-center gap-2 font-semibold">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{saveFeedbackMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setSaveFeedbackMessage(null)}
            className="text-emerald-600 hover:text-emerald-800 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {isVendor && !canViewInvoices && !canGenerateInvoice ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-12 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 border border-rose-200 flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-900">Billing &amp; Invoice Access Restricted</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Your current role permissions in the Vendor / Agency Authorization Matrix do not permit viewing invoices or generating billing batches.
          </p>
        </div>
      ) : (
        <>
      {/* SUBMENU 1: UNBILLED CASES GRID */}
      {activeSubmenu === 'UNBILLED' && (!isVendor || canGenerateInvoice) && (
        <div className="space-y-4">
          {/* Action Bar for Batch Invoicing */}
          {selectedUnbilledKeys.size > 0 && canGenerateInvoice && (
            <div className="p-3.5 bg-emerald-50 border border-emerald-300 rounded-xl flex flex-wrap items-center justify-between gap-4 animate-in fade-in duration-150">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-bold text-xs">
                  {selectedUnbilledKeys.size}
                </div>
                <div>
                  <div className="text-xs font-bold text-emerald-950">
                    {selectedUnbilledKeys.size} Request{selectedUnbilledKeys.size > 1 ? 's' : ''} Selected
                  </div>
                  <div className="text-[11px] text-emerald-800">
                    Apply extra charges, save charge updates, or generate a consolidated invoice
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => setSelectedUnbilledKeys(new Set())}
                  className="px-3 py-1.5 text-xs text-emerald-800 hover:text-emerald-950 font-medium hover:underline cursor-pointer"
                >
                  Clear Selection
                </button>
                {canApplyExtraCharges && (
                  <button
                    type="button"
                    onClick={handleOpenBulkExtraChargesModal}
                    className="px-3.5 py-2 bg-white hover:bg-amber-50 border border-amber-300 text-amber-900 text-xs font-bold rounded-lg shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                    title="Apply Extra Charges from Agency Agreement Master to selected requests"
                  >
                    <Plus className="w-3.5 h-3.5 text-amber-700" />
                    <span>Apply Extra Charges ({selectedUnbilledKeys.size})</span>
                  </button>
                )}
                {dirtyChargeKeys.size > 0 && (
                  <button
                    type="button"
                    onClick={() => handleSaveUnbilledCharges()}
                    className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Save Charges ({dirtyChargeKeys.size})</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleQuickSaveDraft}
                  className="px-3.5 py-2 bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-950 text-xs font-bold rounded-lg shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                  title="Save selected requests as a Draft Invoice for later modification"
                >
                  <FileText className="w-3.5 h-3.5 text-amber-700" />
                  <span>Save as Draft ({selectedUnbilledKeys.size})</span>
                </button>
                <button
                  type="button"
                  onClick={handleOpenBatchInvoiceModal}
                  className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-lg shadow-sm flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Receipt className="w-4 h-4" />
                  <span>Generate Consolidated Invoice ({selectedUnbilledKeys.size})</span>
                </button>
              </div>
            </div>
          )}

          {/* Unbilled Data Grid */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 text-[11px] font-semibold text-slate-500 uppercase tracking-wider border-b border-slate-200">
                    <th className="py-3 px-3.5 w-10 text-center">
                      <input
                        type="checkbox"
                        checked={
                          selectedUnbilledKeys.size === filteredUnbilledCases.length &&
                          filteredUnbilledCases.length > 0
                        }
                        onChange={handleSelectAllUnbilled}
                        className="rounded text-emerald-600 cursor-pointer"
                        title="Select All"
                      />
                    </th>
                    <th className="py-3 px-3.5">Request ID</th>
                    <th className="py-3 px-3.5">Application No</th>
                    <th className="py-3 px-3.5">Borrower Name</th>
                    <th className="py-3 px-3.5">Collateral Type</th>
                    <th className="py-3 px-3.5">City</th>
                    <th className="py-3 px-3.5">Distance</th>
                    <th className="py-3 px-3.5 text-right">Base Tariff (₹)</th>
                    <th className="py-3 px-3.5 text-right">Extra Charges (₹)</th>
                    <th className="py-3 px-3.5 text-right">Discount (₹)</th>
                    <th className="py-3 px-3.5 text-right">Est. Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredUnbilledCases.map((item) => {
                    const isSelected = selectedUnbilledKeys.has(item.key);

                    return (
                      <tr
                        key={item.key}
                        className={`hover:bg-slate-50/80 transition-colors ${
                          isSelected ? 'bg-emerald-50/30' : ''
                        }`}
                      >
                        <td className="py-3 px-3.5 text-center">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => handleToggleSelectUnbilled(item.key)}
                            className="rounded text-emerald-600 cursor-pointer"
                          />
                        </td>

                        <td className="py-3 px-3.5 font-mono font-bold text-blue-700">
                          {item.requestId}
                        </td>

                        <td className="py-3 px-3.5 font-mono text-slate-700">
                          {onNavigateToApp ? (
                            <button
                              type="button"
                              onClick={() => {
                                const isFiItem =
                                  item.requestId?.startsWith('FIV-') ||
                                  item.requestId?.startsWith('FI-') ||
                                  item.collateralType?.startsWith('FI ');
                                onNavigateToApp(
                                  item.appId,
                                  isFiItem ? 'FI' : 'VALUATION',
                                  item.collateralId
                                );
                              }}
                              className="text-blue-700 hover:text-blue-800 hover:underline font-medium cursor-pointer inline-flex items-center gap-1"
                              title={`Open ${item.appId} details`}
                            >
                              <span>{item.appId}</span>
                              <ExternalLink className="w-3 h-3 opacity-70" />
                            </button>
                          ) : (
                            item.appId
                          )}
                        </td>

                        <td className="py-3 px-3.5 font-semibold text-slate-900">
                          {item.borrowerName}
                        </td>

                        <td className="py-3 px-3.5 text-slate-600">
                          {item.collateralType}
                        </td>

                        <td className="py-3 px-3.5">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                            <MapPin className="w-2.5 h-2.5 text-slate-500" />
                            {item.city}
                          </span>
                        </td>

                        <td className="py-3 px-3.5 whitespace-nowrap font-mono text-[11px] font-medium text-slate-700 tabular-nums">
                          {item.actualDistanceKm} km
                        </td>

                        <td
                          className="py-2.5 px-3 text-right font-mono text-slate-800 tabular-nums font-semibold whitespace-nowrap"
                          title={item.derivedTariffDesc || 'Agreement Rate'}
                        >
                          ₹{item.baseTariff.toLocaleString('en-IN')}
                        </td>

                        <td className="py-3 px-3.5 text-right font-mono tabular-nums whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            {item.extraChargesAmount > 0 ? (
                              <span className="text-amber-700 font-bold">
                                +₹{item.extraChargesAmount.toLocaleString('en-IN')}
                              </span>
                            ) : (
                              <span className="text-slate-400">₹0</span>
                            )}
                            {canApplyExtraCharges && (
                              <button
                                type="button"
                                onClick={() =>
                                  setActiveExtraChargeModal({
                                    mode: 'UNBILLED',
                                    itemKey: item.key,
                                    requestId: item.requestId,
                                    borrowerName: item.borrowerName,
                                    collateralType: item.collateralType,
                                    agencyId: item.agencyId,
                                    agencyName: item.agencyName,
                                    agreementId: item.matchedAgreementId,
                                    baseTariff: item.baseTariff,
                                    actualDistanceKm: item.actualDistanceKm,
                                    serviceGeoLimitKm: item.serviceGeoLimitKm,
                                  })
                                }
                                className="w-6 h-6 rounded-md bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-800 flex items-center justify-center cursor-pointer transition-colors shadow-2xs relative shrink-0"
                                title={
                                  (item.selectedExtraCharges || []).length > 0
                                    ? `${item.selectedExtraCharges?.length} extra charge(s) applied - Click to view/edit`
                                    : 'Add extra charges from Agency Agreement matrix'
                                }
                              >
                                <Plus className="w-3.5 h-3.5 text-amber-700" />
                                {(item.selectedExtraCharges || []).length > 0 && (
                                  <span className="absolute -top-1.5 -right-1.5 px-1 min-w-[14px] h-[14px] bg-amber-600 text-white rounded-full text-[8px] font-bold flex items-center justify-center shadow-xs">
                                    {item.selectedExtraCharges?.length}
                                  </span>
                                )}
                              </button>
                            )}
                          </div>
                        </td>

                        <td className="py-3 px-3.5 text-right font-mono tabular-nums whitespace-nowrap">
                          <div className="relative inline-flex items-center justify-end">
                            <span className="pointer-events-none absolute left-2 text-[11px] font-semibold text-slate-400">
                              ₹
                            </span>
                            <input
                              type="number"
                              min={0}
                              step="1"
                              value={item.discountAmount === 0 ? '' : item.discountAmount}
                              onClick={(e) => e.stopPropagation()}
                              onChange={(e) => handleUpdateUnbilledDiscount(item.key, e.target.value)}
                              aria-label={`Discount in rupees for ${item.requestId}`}
                              placeholder="0"
                              className="w-24 text-right font-mono tabular-nums text-xs border border-slate-300 hover:border-slate-400 rounded-md pl-5 pr-2 py-1 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-rose-700 font-semibold placeholder:text-slate-400 placeholder:font-normal"
                            />
                          </div>
                        </td>

                        <td className="py-3 px-3.5 text-right font-mono font-bold text-emerald-800 tabular-nums">
                          ₹{item.totalEstimated.toLocaleString('en-IN')}
                        </td>
                      </tr>
                    );
                  })}

                  {filteredUnbilledCases.length === 0 && (
                    <tr>
                      <td colSpan={11} className="py-12 text-center text-slate-400">
                        <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2 opacity-60" />
                        <div className="font-semibold text-slate-600">All Submitted Cases are Invoiced!</div>
                        <div className="text-xs text-slate-400 mt-0.5">
                          No pending unbilled valuation requests matching the selected filter.
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUBMENU 2: INVOICES GRID */}
      {activeSubmenu === 'INVOICES' && (!isVendor || canViewInvoices) && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50/90 text-[11px] font-semibold text-slate-500 uppercase tracking-wider border-b border-slate-200 whitespace-nowrap">
                    <th className="py-2.5 px-3">Invoice #</th>
                    <th className="py-2.5 px-3">Date</th>
                    <th className="py-2.5 px-3">Agency</th>
                    <th className="py-2.5 px-3">City</th>
                    <th className="py-2.5 px-3 text-center">Cases</th>
                    <th className="py-2.5 px-3 text-right">Base</th>
                    <th className="py-2.5 px-3 text-right">Extras</th>
                    <th className="py-2.5 px-3 text-right">GST</th>
                    <th className="py-2.5 px-3 text-right">Total</th>
                    <th className="py-2.5 px-3 text-center">Status</th>
                    <th className="py-2.5 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredInvoices.map((inv) => {
                    const isDisputed = inv.status === 'DISPUTED';
                    const isSettled = inv.status === 'SETTLED' || inv.status === 'BANK_VALIDATED';
                    const isDraft = inv.status === 'DRAFT_GENERATED';
                    const extrasSum = (inv.extraCharges || []).reduce((a, b) => a + (Number(b.amount) || 0), 0);
                    const casesCount = inv.batchItems?.length || inv.includedAppCount || 1;
                    const invCity = inv.branchCity || inv.assignedBranchCity || 'Bengaluru';
                    const rawDate = inv.submittedDate || inv.generatedDate || '-';
                    const shortDate = rawDate.split(',')[0].split(' ')[0];
                    const isMenuOpen = openInvoiceMenu?.inv.invoiceId === inv.invoiceId;

                    return (
                      <tr
                        key={inv.invoiceId}
                        className={`hover:bg-slate-50/80 transition-colors whitespace-nowrap ${
                          isDraft ? 'bg-amber-50/15' : isDisputed ? 'bg-rose-50/15' : ''
                        }`}
                      >
                        {/* Invoice # (Single Line) */}
                        <td className="py-2.5 px-3">
                          <button
                            type="button"
                            onClick={() => setViewingInvoiceScreen(inv)}
                            className="font-mono font-bold text-purple-700 hover:text-purple-900 hover:underline inline-flex items-center gap-1 cursor-pointer focus:outline-hidden"
                            title="Open invoice record details"
                          >
                            <span>{inv.invoiceNumber || inv.invoiceId}</span>
                            {isDraft && (
                              <span className="text-[10px] font-semibold text-amber-700">(Draft)</span>
                            )}
                          </button>
                        </td>

                        {/* Date (Single Line) */}
                        <td className="py-2.5 px-3 text-slate-500 tabular-nums" title={rawDate}>
                          {shortDate}
                        </td>

                        {/* Agency (Single Line with Parent ID in tooltip) */}
                        <td className="py-2.5 px-3">
                          <div
                            className="font-semibold text-slate-800 max-w-[165px] truncate"
                            title={`${inv.agencyName} · ${inv.parentVendorId}`}
                          >
                            {inv.agencyName}
                          </div>
                        </td>

                        {/* City (Clean Unboxed Text) */}
                        <td className="py-2.5 px-3 text-slate-600">
                          {invCity}
                        </td>

                        {/* Billed Cases (Single Line Link) */}
                        <td className="py-2.5 px-3 text-center">
                          <button
                            type="button"
                            onClick={() => setViewingInvoiceScreen(inv)}
                            className="text-purple-700 hover:text-purple-900 hover:underline font-semibold tabular-nums cursor-pointer"
                            title="View billed request records"
                          >
                            {casesCount} {casesCount === 1 ? 'Req' : 'Reqs'}
                          </button>
                        </td>

                        {/* Base Tariff */}
                        <td className="py-2.5 px-3 text-right font-mono text-slate-700 tabular-nums">
                          ₹{(inv.baseFee || 0).toLocaleString('en-IN')}
                        </td>

                        {/* Extra Charges */}
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                          {extrasSum > 0 ? (
                            <span className="text-amber-700 font-semibold">
                              +₹{extrasSum.toLocaleString('en-IN')}
                            </span>
                          ) : (
                            <span className="text-slate-400">₹0</span>
                          )}
                        </td>

                        {/* GST (18%) */}
                        <td className="py-2.5 px-3 text-right font-mono text-slate-500 tabular-nums">
                          ₹{(inv.gstAmount || 0).toLocaleString('en-IN')}
                        </td>

                        {/* Total Billed */}
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900 tabular-nums">
                          ₹{(inv.totalAmount || 0).toLocaleString('en-IN')}
                        </td>

                        {/* Status (Single Line Badge) */}
                        <td className="py-2.5 px-3 text-center">
                          <span
                            className={`inline-block text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                              isDraft
                                ? 'bg-amber-50 text-amber-800 border-amber-300'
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
                              : 'Under Scrutiny'}
                          </span>
                        </td>

                        {/* Actions Column */}
                        <td className="py-2.5 px-3 text-right">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            {canDeleteInvoiceRecord && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setOpenInvoiceMenu(null);
                                  setInvoicePendingDelete(inv);
                                }}
                                className="px-2.5 py-1 text-xs font-semibold rounded-lg border border-rose-200 bg-white hover:bg-rose-50 text-rose-600 inline-flex items-center gap-1 transition-colors cursor-pointer"
                                title="Delete Invoice Record"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Delete</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                if (isMenuOpen) {
                                  setOpenInvoiceMenu(null);
                                  return;
                                }
                                const rect = e.currentTarget.getBoundingClientRect();
                                const openUpward = window.innerHeight - rect.bottom < 200;
                                setOpenInvoiceMenu({
                                  inv,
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
                          </div>
                        </td>
                      </tr>
                    );
                  })}

                  {filteredInvoices.length === 0 && (
                    <tr>
                      <td colSpan={11} className="py-12 text-center text-slate-400">
                        No invoices logged matching the selected filter criteria.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Floating More Actions Menu */}
          {openInvoiceMenu && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setOpenInvoiceMenu(null)}
              />
              <div
                style={{
                  top: openInvoiceMenu.top,
                  left: openInvoiceMenu.left,
                  transform: openInvoiceMenu.openUpward ? 'translateY(-100%)' : 'none',
                }}
                className="fixed w-48 bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 z-50 text-left animate-in fade-in zoom-in-95 duration-100"
              >
                {openInvoiceMenu.inv.status === 'DRAFT_GENERATED' && isVendor && canGenerateInvoice && (
                  <button
                    type="button"
                    onClick={() => {
                      handleOpenEditDraftModal(openInvoiceMenu.inv);
                      setOpenInvoiceMenu(null);
                    }}
                    className="w-full text-left px-3.5 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-50 flex items-center gap-2 cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5 text-blue-600" />
                    <span>Edit Draft</span>
                  </button>
                )}

                {openInvoiceMenu.inv.status === 'DISPUTED' && isVendor && canQueryInvoice && (
                  <button
                    type="button"
                    onClick={() => {
                      handleOpenResubmitModal(openInvoiceMenu.inv);
                      setOpenInvoiceMenu(null);
                    }}
                    className="w-full text-left px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 flex items-center gap-2 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-rose-600" />
                    <span>Edit &amp; Resubmit</span>
                  </button>
                )}

                {!isVendor &&
                  openInvoiceMenu.inv.status !== 'SETTLED' &&
                  openInvoiceMenu.inv.status !== 'BANK_VALIDATED' &&
                  openInvoiceMenu.inv.status !== 'DRAFT_GENERATED' && (
                    <button
                      type="button"
                      onClick={() => {
                        handleOpenValidateModal(openInvoiceMenu.inv, 'APPROVE');
                        setOpenInvoiceMenu(null);
                      }}
                      className="w-full text-left px-3.5 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 flex items-center gap-2 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Settle Invoice</span>
                    </button>
                  )}

                {!isVendor &&
                  openInvoiceMenu.inv.status !== 'SETTLED' &&
                  openInvoiceMenu.inv.status !== 'BANK_VALIDATED' &&
                  openInvoiceMenu.inv.status !== 'DRAFT_GENERATED' &&
                  openInvoiceMenu.inv.status !== 'DISPUTED' && (
                    <button
                      type="button"
                      onClick={() => {
                        handleOpenValidateModal(openInvoiceMenu.inv, 'DISPUTE');
                        setOpenInvoiceMenu(null);
                      }}
                      className="w-full text-left px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 flex items-center gap-2 cursor-pointer"
                    >
                      <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                      <span>Raise Dispute</span>
                    </button>
                  )}

                {canDownloadInvoicePdf && (
                  <button
                    type="button"
                    onClick={() => {
                      setPrintInvoiceTarget(openInvoiceMenu.inv);
                      setOpenInvoiceMenu(null);
                    }}
                    className="w-full text-left px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5 text-slate-500" />
                    <span>Print / Save PDF</span>
                  </button>
                )}

                {openInvoiceMenu.inv.status === 'DRAFT_GENERATED' && isVendor && canGenerateInvoice && (
                  <>
                    <div className="my-1 border-t border-slate-100" />
                    <button
                      type="button"
                      onClick={() => {
                        handleDeleteDraftInvoice(openInvoiceMenu.inv.invoiceId);
                        setOpenInvoiceMenu(null);
                      }}
                      className="w-full text-left px-3.5 py-2 text-xs font-medium text-rose-700 hover:bg-rose-50 flex items-center gap-2 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                      <span>Delete Draft</span>
                    </button>
                  </>
                )}

                {canDeleteInvoiceRecord && (
                  <>
                    <div className="my-1 border-t border-slate-100" />
                    <button
                      type="button"
                      onClick={() => {
                        setInvoicePendingDelete(openInvoiceMenu.inv);
                        setOpenInvoiceMenu(null);
                      }}
                      className="w-full text-left px-3.5 py-2 text-xs font-medium text-rose-700 hover:bg-rose-50 flex items-center gap-2 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                      <span>Delete Invoice</span>
                    </button>
                  </>
                )}
              </div>
            </>
          )}
        </div>
      )}
        </>
      )}
      </>
      )}

      {/* MODAL 1: BATCH INVOICE GENERATOR (Project Modal Template) */}
      {isBatchModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white w-full max-w-4xl rounded-xl border border-slate-200 shadow-2xl flex flex-col max-h-[92vh] overflow-hidden">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0 bg-white">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
                  <Receipt className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-base font-bold text-slate-900 truncate">
                    Generate Consolidated Invoice
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5 flex-wrap">
                    <span className="font-medium text-slate-700">
                      {batchModalItems.length} {batchModalItems.length === 1 ? 'request' : 'requests'}
                    </span>
                    {batchModalItems[0]?.agencyName && (
                      <>
                        <span className="text-slate-300">·</span>
                        <span>{batchModalItems[0].agencyName}</span>
                      </>
                    )}
                    <span className="text-slate-300">·</span>
                    <span>{batchModalItems[0]?.city || 'Bengaluru'}</span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsBatchModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Form Body */}
            <form
              id="batch-invoice-form"
              onSubmit={handleConfirmBatchInvoiceSubmit}
              className="flex-1 overflow-y-auto p-6 space-y-5"
            >
              {/* Invoice Metadata Row */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Invoice Number <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={batchInvoiceNumber}
                    onChange={(e) => setBatchInvoiceNumber(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono font-semibold text-slate-900 bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Billing Cycle Month <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={batchBillingMonth}
                    onChange={(e) => {
                      const nextMonth = e.target.value;
                      setBatchBillingMonth(nextMonth);
                      const firstItem = batchModalItems[0];
                      const matchedVendor = firstItem
                        ? vendors.find(
                            (v) =>
                              v.parentVendorId === firstItem.agencyId ||
                              v.agencyName.trim().toLowerCase() === firstItem.agencyName.trim().toLowerCase()
                          )
                        : undefined;
                      if (nextMonth.trim().length >= 3) {
                        setBatchInvoiceNumber((prev) =>
                          syncInvoiceNumberMonth(
                            prev,
                            nextMonth,
                            matchedVendor?.agencyType,
                            matchedVendor?.agencyTypeName,
                            firstItem?.agencyName
                          )
                        );
                      }
                    }}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-medium text-slate-800 bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Servicing City
                  </label>
                  <div className="px-3 py-2 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 bg-slate-50">
                    {batchModalItems[0]?.city || 'Bengaluru'}
                  </div>
                </div>
              </div>

              {/* Itemized Requests Table */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <h3 className="text-xs font-semibold text-slate-900">
                    Requests ({batchModalItems.length})
                  </h3>
                  <span className="text-[11px] text-slate-500">
                    Adjust tariff, extra charges, or discount per request
                  </span>
                </div>

                <div className="border border-slate-200 rounded-lg overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-slate-50/70 text-[11px] font-medium text-slate-500 border-b border-slate-200">
                          <th className="py-2.5 pl-4 pr-3 whitespace-nowrap">Request</th>
                          <th className="py-2.5 px-3 whitespace-nowrap">Property &amp; Distance</th>
                          <th className="py-2.5 px-3 text-right whitespace-nowrap">Base Tariff</th>
                          <th className="py-2.5 px-3 text-right whitespace-nowrap">Extra Charges</th>
                          <th className="py-2.5 px-3 text-right whitespace-nowrap">Discount</th>
                          <th className="py-2.5 pl-3 pr-4 text-right whitespace-nowrap">Item Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {batchModalItems.map((item) => (
                          <tr key={item.key} className="hover:bg-slate-50/60 transition-colors">
                            <td className="py-3 pl-4 pr-3 whitespace-nowrap">
                              <div className="font-mono font-medium text-blue-700">{item.requestId}</div>
                              <div className="text-[11px] text-slate-800 mt-0.5">
                                {item.borrowerName}{' '}
                                <span className="text-slate-300">·</span>{' '}
                                <span className="font-mono text-slate-500">{item.appId}</span>
                              </div>
                            </td>

                            <td className="py-3 px-3 whitespace-nowrap">
                              <div className="text-slate-800">{item.collateralType}</div>
                              <div className="text-[11px] text-slate-500 mt-0.5 font-mono tabular-nums">
                                {item.actualDistanceKm} km
                                {item.isOutstation && (
                                  <span className="text-amber-700 font-sans ml-1">· Outstation</span>
                                )}
                              </div>
                            </td>

                            <td className="py-3 px-3 text-right whitespace-nowrap">
                              <div className="relative inline-flex items-center justify-end">
                                <span className="pointer-events-none absolute left-2 text-[11px] text-slate-400">
                                  ₹
                                </span>
                                <input
                                  type="number"
                                  min={0}
                                  value={item.baseTariff}
                                  onChange={(e) =>
                                    handleUpdateBatchModalItem(item.key, 'baseTariff', Number(e.target.value))
                                  }
                                  aria-label={`Base tariff for ${item.requestId}`}
                                  className="w-24 text-right font-mono tabular-nums text-xs font-medium border border-slate-200 hover:border-slate-300 rounded-md pl-5 pr-2 py-1 bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 focus:outline-hidden text-slate-900"
                                />
                              </div>
                              {item.derivedTariffDesc && (
                                <div
                                  className="text-[10px] text-slate-400 mt-1 max-w-[160px] ml-auto truncate"
                                  title={item.derivedTariffDesc}
                                >
                                  {item.derivedTariffDesc}
                                </div>
                              )}
                            </td>

                            <td className="py-3 px-3 text-right whitespace-nowrap">
                              <div className="inline-flex items-center justify-end gap-1.5">
                                {canApplyExtraCharges ? (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setActiveExtraChargeModal({
                                          mode: 'BATCH',
                                          itemKey: item.key,
                                          requestId: item.requestId,
                                          borrowerName: item.borrowerName,
                                          collateralType: item.collateralType,
                                          agencyId: item.agencyId,
                                          agencyName: item.agencyName,
                                          agreementId: item.matchedAgreementId,
                                          baseTariff: item.baseTariff,
                                          actualDistanceKm: item.actualDistanceKm || 18,
                                          serviceGeoLimitKm: item.serviceGeoLimitKm || 25,
                                        })
                                      }
                                      className={`font-mono tabular-nums text-xs cursor-pointer hover:underline transition-colors ${
                                        (Number(item.extraChargesAmount) || 0) > 0
                                          ? 'text-amber-700 font-medium hover:text-amber-900'
                                          : 'text-slate-500 hover:text-slate-800'
                                      }`}
                                      title="Modify extra charges"
                                    >
                                      {(Number(item.extraChargesAmount) || 0) > 0
                                        ? `+₹${(Number(item.extraChargesAmount) || 0).toLocaleString('en-IN')}`
                                        : '₹0'}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setActiveExtraChargeModal({
                                          mode: 'BATCH',
                                          itemKey: item.key,
                                          requestId: item.requestId,
                                          borrowerName: item.borrowerName,
                                          collateralType: item.collateralType,
                                          agencyId: item.agencyId,
                                          agencyName: item.agencyName,
                                          agreementId: item.matchedAgreementId,
                                          baseTariff: item.baseTariff,
                                          actualDistanceKm: item.actualDistanceKm || 18,
                                          serviceGeoLimitKm: item.serviceGeoLimitKm || 25,
                                        })
                                      }
                                      className="w-5 h-5 rounded border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 flex items-center justify-center cursor-pointer transition-colors shrink-0"
                                      title={
                                        (item.selectedExtraCharges || []).length > 0
                                          ? `${item.selectedExtraCharges?.length} extra charge(s) applied — click to edit`
                                          : 'Add extra charges'
                                      }
                                    >
                                      <Plus className="w-3 h-3" />
                                    </button>
                                  </>
                                ) : (
                                  <span className="font-mono tabular-nums text-xs text-slate-500">
                                    {(Number(item.extraChargesAmount) || 0) > 0
                                      ? `+₹${(Number(item.extraChargesAmount) || 0).toLocaleString('en-IN')}`
                                      : '₹0'}
                                  </span>
                                )}
                              </div>
                            </td>

                            <td className="py-3 px-3 text-right whitespace-nowrap">
                              <div className="relative inline-flex items-center justify-end">
                                <span className="pointer-events-none absolute left-2 text-[11px] text-slate-400">
                                  ₹
                                </span>
                                <input
                                  type="number"
                                  min={0}
                                  value={item.discountAmount === 0 ? '' : item.discountAmount}
                                  onChange={(e) =>
                                    handleUpdateBatchModalItem(item.key, 'discountAmount', Number(e.target.value) || 0)
                                  }
                                  aria-label={`Discount for ${item.requestId}`}
                                  className="w-20 text-right font-mono tabular-nums text-xs font-medium border border-slate-200 hover:border-slate-300 rounded-md pl-5 pr-2 py-1 bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 focus:outline-hidden text-rose-700 placeholder:text-slate-400 placeholder:font-normal"
                                  placeholder="0"
                                />
                              </div>
                            </td>

                            <td className="py-3 pl-3 pr-4 text-right font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                              ₹{item.totalEstimated.toLocaleString('en-IN')}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* Clean Flat Tax Summary */}
              {(() => {
                const baseSum = batchModalItems.reduce((acc, item) => acc + (Number(item.baseTariff) || 0), 0);
                const extraSum = batchModalItems.reduce((acc, item) => acc + (Number(item.extraChargesAmount) || 0), 0);
                const discSum = batchModalItems.reduce((acc, item) => acc + (Number(item.discountAmount) || 0), 0);
                const subTotal = Math.max(0, baseSum + extraSum - discSum);
                const gstAmount = Math.round(subTotal * 0.18);
                const grandTotal = subTotal + gstAmount;

                return (
                  <div className="pt-4 border-t border-slate-100 flex justify-end">
                    <div className="w-full sm:w-80 space-y-2 text-xs">
                      <div className="flex items-center justify-between text-slate-600">
                        <span>Base Tariff</span>
                        <span className="font-mono tabular-nums text-slate-900">
                          ₹{baseSum.toLocaleString('en-IN')}
                        </span>
                      </div>
                      {extraSum > 0 && (
                        <div className="flex items-center justify-between text-slate-600">
                          <span>Extra Charges</span>
                          <span className="font-mono tabular-nums font-medium text-amber-700">
                            +₹{extraSum.toLocaleString('en-IN')}
                          </span>
                        </div>
                      )}
                      {discSum > 0 && (
                        <div className="flex items-center justify-between text-slate-600">
                          <span>Discount</span>
                          <span className="font-mono tabular-nums font-medium text-rose-600">
                            -₹{discSum.toLocaleString('en-IN')}
                          </span>
                        </div>
                      )}
                      <div className="pt-2 border-t border-slate-100 flex items-center justify-between font-medium text-slate-800">
                        <span>Taxable Subtotal</span>
                        <span className="font-mono tabular-nums">₹{subTotal.toLocaleString('en-IN')}</span>
                      </div>
                      <div className="flex items-center justify-between text-slate-500">
                        <span>GST (18% · CGST 9% + SGST 9%)</span>
                        <span className="font-mono tabular-nums">₹{gstAmount.toLocaleString('en-IN')}</span>
                      </div>
                      <div className="pt-2.5 border-t border-slate-200 flex items-baseline justify-between">
                        <span className="text-sm font-semibold text-slate-900">Total Payable</span>
                        <span className="text-base font-semibold font-mono tabular-nums text-slate-900">
                          ₹{grandTotal.toLocaleString('en-IN')}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </form>

            {/* Sticky Footer Controls */}
            <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setIsBatchModalOpen(false)}
                className="px-4 py-2 bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 font-semibold text-xs rounded-lg transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={(e) => handleConfirmBatchInvoiceSubmit(e, 'DRAFT_GENERATED')}
                  className="px-4 py-2 bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 font-semibold text-xs rounded-lg transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                  title="Save as Draft Invoice to modify later before final submission"
                >
                  <FileText className="w-3.5 h-3.5 text-slate-500" />
                  <span>Save as Draft</span>
                </button>
                <button
                  type="submit"
                  form="batch-invoice-form"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs rounded-lg transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Submit Invoice to Bank</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 1.5: EDIT DRAFT INVOICE (Full Workflow: Add/Remove Request IDs, Edit Charges, Final Submit) */}
      {isEditDraftModalOpen && editingDraftInvoice && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-5xl w-full border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
            <div className="px-6 py-4 border-b border-slate-200 bg-amber-50/60 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shadow-sm">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-slate-900 text-base">
                      Edit Draft Invoice
                    </h3>
                    <span className="text-xs font-mono font-bold bg-amber-100 text-amber-800 border border-amber-300 px-2 py-0.5 rounded-md">
                      {draftInvoiceNumber || editingDraftInvoice.invoiceNumber}
                    </span>
                    <span className="text-[10px] font-bold bg-amber-500 text-white px-2 py-0.5 rounded-full uppercase">
                      Draft Mode
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Modify line items, add or remove valuation request IDs, customize tariffs and extra charges, then save or submit to bank.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsEditDraftModalOpen(false);
                  setEditingDraftInvoice(null);
                }}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-200/50 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5 flex-1">
              {/* Draft Metadata Inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Invoice Number <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={draftInvoiceNumber}
                    onChange={(e) => setDraftInvoiceNumber(e.target.value)}
                    className="w-full text-xs font-mono font-bold border border-slate-300 rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-amber-500"
                  />
                  <p className="text-[10px] text-slate-500 mt-1">
                    Format: <span className="font-mono font-semibold text-slate-600">INV / Agency Type / MMM-YYYY / Seq</span>
                  </p>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Billing Cycle Month <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={draftBillingMonth}
                    onChange={(e) => {
                      const nextMonth = e.target.value;
                      setDraftBillingMonth(nextMonth);
                      const matchedVendor = vendors.find(
                        (v) =>
                          v.parentVendorId === editingDraftInvoice.parentVendorId ||
                          v.agencyName.trim().toLowerCase() === (editingDraftInvoice.agencyName || '').trim().toLowerCase()
                      );
                      if (nextMonth.trim().length >= 3) {
                        setDraftInvoiceNumber((prev) =>
                          syncInvoiceNumberMonth(
                            prev,
                            nextMonth,
                            matchedVendor?.agencyType,
                            matchedVendor?.agencyTypeName,
                            editingDraftInvoice.agencyName
                          )
                        );
                      }
                    }}
                    className="w-full text-xs border border-slate-300 rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Servicing Agency &amp; Branch City
                  </label>
                  <div className="text-xs font-medium text-slate-800 pt-2 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-slate-500" />
                    <span>{editingDraftInvoice.agencyName} • {editingDraftInvoice.assignedBranchCity || editingDraftInvoice.branchCity || 'Bengaluru'}</span>
                  </div>
                </div>
              </div>

              {/* Add Unbilled Request to Draft Section */}
              {(() => {
                const availableToAdd = allUnbilledCases.filter((c) => {
                  const alreadyInDraft = draftBatchItems.some(
                    (bi) => (bi.requestId || bi.appId) === c.requestId || (bi.appId === c.appId && bi.collateralId === c.collateralId)
                  );
                  return !alreadyInDraft;
                });

                return (
                  <div className="p-3.5 bg-blue-50/60 rounded-xl border border-blue-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex-1">
                      <div className="text-xs font-bold text-blue-900 flex items-center gap-1.5">
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Unbilled Request ID to this Draft</span>
                      </div>
                      <div className="text-[11px] text-blue-700 mt-0.5">
                        Include additional completed valuation requests under this consolidated draft invoice
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <select
                        value={selectedUnbilledKeyToAdd}
                        onChange={(e) => setSelectedUnbilledKeyToAdd(e.target.value)}
                        className="text-xs border border-blue-300 rounded-lg px-3 py-1.5 bg-white text-slate-800 focus:ring-2 focus:ring-blue-500 max-w-xs"
                      >
                        <option value="">-- Select Unbilled Request ({availableToAdd.length} available) --</option>
                        {availableToAdd.map((c) => (
                          <option key={c.key} value={c.key}>
                            {c.requestId} • {c.borrowerName} ({c.collateralType}) - ₹{c.baseTariff}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={handleAddUnbilledItemToDraft}
                        disabled={!selectedUnbilledKeyToAdd}
                        className="px-3.5 py-1.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg shadow-2xs transition-colors flex items-center gap-1 cursor-pointer shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add to Draft</span>
                      </button>
                    </div>
                  </div>
                );
              })()}

              {/* Table of bundled Draft Items */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                    Bundled Valuation Requests ({draftBatchItems.length})
                  </h4>
                  <span className="text-[11px] text-slate-500">
                    You can remove requests or modify line charges before final submission
                  </span>
                </div>

                <div className="border border-slate-200 rounded-xl overflow-hidden shadow-2xs">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-50 text-[11px] font-semibold text-slate-500 uppercase tracking-wider border-b border-slate-200">
                        <th className="py-2.5 px-3">Request Details</th>
                        <th className="py-2.5 px-3">Distance &amp; Collateral</th>
                        <th className="py-2.5 px-3 text-right">Base Tariff (₹)</th>
                        <th className="py-2.5 px-3 text-right">Extra Charges (₹)</th>
                        <th className="py-2.5 px-3 text-right">Discount (₹)</th>
                        <th className="py-2.5 px-3 text-right">Item Total</th>
                        <th className="py-2.5 px-3 text-center">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {draftBatchItems.map((bi) => {
                        const rowKey = bi.requestId || bi.appId;
                        const itemExtraSum = (bi.extraCharges || []).reduce((a, b) => a + Number(b.amount || 0), 0) || Number(bi.extraChargesAmount) || 0;
                        const itemBase = Number(bi.baseFee) || 0;
                        const itemDiscount = Number(bi.discount) || 0;
                        const itemTotal = bi.itemTotal !== undefined ? bi.itemTotal : Math.max(0, itemBase + itemExtraSum - itemDiscount);

                        return (
                          <tr key={rowKey} className="hover:bg-slate-50/60">
                            <td className="py-2.5 px-3">
                              <div className="font-mono font-bold text-blue-700">{bi.requestId || normalizeValuationRequestId(undefined, bi.appId, bi.collateralId, 0)}</div>
                              <div className="text-[11px] font-medium text-slate-800">{bi.customerName}</div>
                              <div className="text-[10px] text-slate-400 font-mono">{bi.appId}</div>
                            </td>

                            <td className="py-2.5 px-3">
                              <div className="text-slate-700 font-medium">{bi.propertyType}</div>
                              <div className="mt-0.5 text-[10px] text-slate-500">
                                {bi.isOutstation ? (
                                  <span className="font-bold text-amber-700">{bi.actualDistanceKm} km (Outstation)</span>
                                ) : (
                                  <span>{bi.actualDistanceKm || 18} km (Local)</span>
                                )}
                              </div>
                            </td>

                            <td className="py-2.5 px-3 text-right">
                              <input
                                type="number"
                                min={0}
                                value={bi.baseFee}
                                onChange={(e) =>
                                  handleUpdateDraftItemField(rowKey, 'baseFee', Number(e.target.value))
                                }
                                className="w-24 text-right font-mono text-xs font-bold border border-slate-300 rounded px-2 py-1 bg-white focus:ring-1 focus:ring-amber-500 text-blue-900"
                              />
                            </td>

                            <td className="py-2.5 px-3 text-right whitespace-nowrap">
                              <div className="flex items-center gap-1.5 justify-end">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setActiveExtraChargeModal({
                                      mode: 'DRAFT',
                                      itemKey: rowKey,
                                      requestId: bi.requestId || normalizeValuationRequestId(undefined, bi.appId, bi.collateralId, 0),
                                      borrowerName: bi.customerName,
                                      collateralType: bi.propertyType,
                                      agencyId: editingDraftInvoice.parentVendorId,
                                      agencyName: editingDraftInvoice.agencyName,
                                      agreementId: (editingDraftInvoice as any).agreementId,
                                      baseTariff: Number(bi.baseFee ?? bi.agreedBaseFee) || 0,
                                      actualDistanceKm: bi.actualDistanceKm || 18,
                                      serviceGeoLimitKm: bi.serviceGeoLimitKm || 25,
                                    })
                                  }
                                  className="font-mono text-xs font-bold text-amber-700 hover:text-amber-900 hover:underline tabular-nums cursor-pointer"
                                  title="Click to modify extra charges"
                                >
                                  {itemExtraSum > 0 ? `+₹${itemExtraSum.toLocaleString('en-IN')}` : '₹0'}
                                </button>
                                {(canApplyExtraCharges || canGenerateInvoice || !isVendor) && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setActiveExtraChargeModal({
                                        mode: 'DRAFT',
                                        itemKey: rowKey,
                                        requestId: bi.requestId || normalizeValuationRequestId(undefined, bi.appId, bi.collateralId, 0),
                                        borrowerName: bi.customerName,
                                        collateralType: bi.propertyType,
                                        agencyId: editingDraftInvoice.parentVendorId,
                                        agencyName: editingDraftInvoice.agencyName,
                                        agreementId: (editingDraftInvoice as any).agreementId,
                                        baseTariff: Number(bi.baseFee ?? bi.agreedBaseFee) || 0,
                                        actualDistanceKm: bi.actualDistanceKm || 18,
                                        serviceGeoLimitKm: bi.serviceGeoLimitKm || 25,
                                      })
                                    }
                                    className="w-6 h-6 rounded-md bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-800 flex items-center justify-center cursor-pointer transition-colors shadow-2xs relative shrink-0"
                                    title={
                                      (bi.extraCharges || []).length > 0
                                        ? `${bi.extraCharges?.length} extra charge(s) applied - Click to view/edit`
                                        : 'Add extra charges from Agency Agreement matrix'
                                    }
                                  >
                                    <Plus className="w-3.5 h-3.5 text-amber-700" />
                                    {(bi.extraCharges || []).length > 0 && (
                                      <span className="absolute -top-1.5 -right-1.5 px-1 min-w-[14px] h-[14px] bg-amber-600 text-white rounded-full text-[8px] font-bold flex items-center justify-center shadow-xs">
                                        {bi.extraCharges?.length}
                                      </span>
                                    )}
                                  </button>
                                )}
                              </div>
                            </td>

                            <td className="py-2.5 px-3 text-right">
                              <input
                                type="number"
                                min={0}
                                value={bi.discount || 0}
                                onChange={(e) =>
                                  handleUpdateDraftItemField(rowKey, 'discount', Number(e.target.value))
                                }
                                className="w-24 text-right font-mono text-xs border border-slate-300 rounded px-2 py-1 bg-white focus:ring-1 focus:ring-amber-500 text-rose-700"
                                placeholder="0"
                              />
                            </td>

                            <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900 tabular-nums">
                              ₹{itemTotal.toLocaleString('en-IN')}
                            </td>

                            <td className="py-2.5 px-3 text-center">
                              <button
                                type="button"
                                onClick={() => handleRemoveItemFromDraft(rowKey)}
                                className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                                title="Remove request from draft (releases back to unbilled)"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Financial Calculation Summary */}
              {(() => {
                const baseSum = draftBatchItems.reduce((acc, bi) => acc + (Number(bi.baseFee) || 0), 0);
                const extraSum = draftBatchItems.reduce(
                  (acc, bi) => acc + ((bi.extraCharges || []).reduce((a, b) => a + Number(b.amount || 0), 0) || Number(bi.extraChargesAmount) || 0),
                  0
                );
                const discSum = draftBatchItems.reduce((acc, bi) => acc + (Number(bi.discount) || 0), 0);
                const subTotal = Math.max(0, baseSum + extraSum - discSum);
                const gstAmount = Math.round(subTotal * 0.18);
                const grandTotal = subTotal + gstAmount;

                return (
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                    <div className="flex justify-between text-xs text-slate-600">
                      <span>Total Base Tariff:</span>
                      <span className="font-mono font-semibold">₹{baseSum.toLocaleString('en-IN')}</span>
                    </div>
                    {extraSum > 0 && (
                      <div className="flex justify-between text-xs text-amber-800">
                        <span>Total Extra Charges:</span>
                        <span className="font-mono font-bold">+₹{extraSum.toLocaleString('en-IN')}</span>
                      </div>
                    )}
                    {discSum > 0 && (
                      <div className="flex justify-between text-xs text-rose-700">
                        <span>Total Discounts:</span>
                        <span className="font-mono font-bold">-₹{discSum.toLocaleString('en-IN')}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-xs text-slate-600 pt-1 border-t border-slate-200">
                      <span>Taxable Subtotal:</span>
                      <span className="font-mono font-semibold">₹{subTotal.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex justify-between text-xs text-slate-600">
                      <span>GST (18% CGST + SGST):</span>
                      <span className="font-mono font-semibold">₹{gstAmount.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex justify-between text-sm font-bold text-slate-900 pt-1 border-t border-slate-200">
                      <span>Total Invoice Amount Receivable:</span>
                      <span className="font-mono text-emerald-700 text-base">₹{grandTotal.toLocaleString('en-IN')}</span>
                    </div>
                  </div>
                );
              })()}

              {/* Actions */}
              <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => {
                    setIsEditDraftModalOpen(false);
                    setEditingDraftInvoice(null);
                  }}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleSaveDraftChanges(false)}
                    className="px-4 py-2 text-xs font-bold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-300 rounded-lg shadow-2xs transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <FileText className="w-4 h-4 text-amber-600" />
                    <span>Save Draft Changes</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSaveDraftChanges(true)}
                    className="px-5 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-sm transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    <span>Final Submit to Bank</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 1.7: DEDICATED EXTRA CHARGES SELECTION MODAL WINDOW (Always visible on top of all divs) */}
      {activeExtraChargeModal && (
        <div className="fixed inset-0 z-[80] bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-xl w-full border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[88vh] animate-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="px-5 py-4 border-b border-slate-200 bg-gradient-to-r from-amber-50 via-amber-50/70 to-slate-50 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shadow-sm font-bold shrink-0">
                  <Receipt className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-slate-900 text-base">
                      Select Extra Charges
                    </h3>
                    <span className="text-[10px] font-mono font-bold bg-amber-100 text-amber-900 border border-amber-300 px-2 py-0.5 rounded">
                      {activeExtraChargeModal.requestId}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {activeExtraChargeModal.borrowerName} • {activeExtraChargeModal.collateralType}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveExtraChargeModal(null)}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-200/50 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Sub-header info */}
            <div className="px-5 py-2.5 bg-amber-50/50 border-b border-amber-200/60 flex items-center justify-between text-xs">
              <div className="flex items-center gap-1.5 text-amber-900">
                <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0" />
                <span className="font-medium">
                  Linked with <strong>{activeExtraChargeModal.agencyName || 'Agency Agreement'}</strong> Extra Charge Matrix
                </span>
              </div>
              <span className="text-[11px] font-semibold text-amber-800 bg-amber-100/70 px-2 py-0.5 rounded">
                Multiple Selection Allowed
              </span>
            </div>

            {/* Modal Body: Checkable Matrix List */}
            <div className="p-5 overflow-y-auto space-y-3 flex-1">
              {(() => {
                if (activeExtraChargeModal.mode === 'BULK_UNBILLED') {
                  const selectedItems = allUnbilledCases.filter((c) =>
                    selectedUnbilledKeys.has(c.key)
                  );
                  const masterOptionsMap = new Map<
                    string,
                    {
                      chargeKey: string;
                      code: string;
                      name: string;
                      unit: 'PER_KM' | 'FIXED' | 'PERCENT';
                      ratePerKm?: number;
                      ratePercent?: number;
                      sampleAmount: number;
                      totalAcrossSelected: number;
                      applicableCount: number;
                      notes?: string;
                    }
                  >();

                  selectedItems.forEach((item) => {
                    const itemCharges = getAgencyAgreementExtraCharges(
                      item.agencyId,
                      item.agencyName,
                      item.actualDistanceKm,
                      item.serviceGeoLimitKm,
                      item.matchedAgreementId,
                      item.baseTariff
                    );
                    itemCharges.forEach((ch) => {
                      const chKey = `${(ch.code || '').toUpperCase()}::${ch.name.trim().toLowerCase()}`;
                      const existing = masterOptionsMap.get(chKey);
                      const amt = Number(ch.amount) || 0;
                      if (!existing) {
                        masterOptionsMap.set(chKey, {
                          chargeKey: chKey,
                          code: ch.code,
                          name: ch.name,
                          unit: ch.unit,
                          ratePerKm: ch.ratePerKm,
                          ratePercent: ch.ratePercent,
                          sampleAmount: amt,
                          totalAcrossSelected: amt,
                          applicableCount: amt > 0 ? 1 : 0,
                          notes: ch.notes,
                        });
                      } else {
                        existing.totalAcrossSelected += amt;
                        if (amt > 0) existing.applicableCount += 1;
                      }
                    });
                  });

                  const bulkChargeOptions = Array.from(masterOptionsMap.values());

                  return (
                    <>
                      <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs flex items-center justify-between">
                        <div>
                          <span className="font-semibold text-slate-800">
                            Applying Extra Charges to {selectedItems.length} Request{selectedItems.length === 1 ? '' : 's'}
                          </span>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            Only active extra charges mapped in each agency&apos;s Agreement Master are shown. Per-KM charges are computed automatically from Actual Distance vs Geo Limit.
                          </p>
                        </div>
                      </div>

                      {bulkChargeOptions.length === 0 ? (
                        <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 text-center text-xs text-slate-500">
                          No active extra charges are mapped in the selected agency agreement(s).
                        </div>
                      ) : (
                      <div className="space-y-2">
                        {bulkChargeOptions.map((opt) => {
                          const isSelected = bulkExtraChargeKeys.has(opt.chargeKey);
                          return (
                            <div
                              key={opt.chargeKey}
                              onClick={() => handleToggleBulkExtraChargeKey(opt.chargeKey)}
                              className={`p-3.5 rounded-xl border transition-all cursor-pointer flex items-start gap-3 select-none ${
                                isSelected
                                  ? 'bg-amber-50/90 border-amber-400 ring-1 ring-amber-300 shadow-2xs'
                                  : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/70'
                              }`}
                            >
                              <div className="pt-0.5">
                                <input
                                  type="checkbox"
                                  checked={isSelected}
                                  onChange={() => {}}
                                  className="w-4 h-4 text-amber-600 rounded border-slate-300 focus:ring-amber-500 cursor-pointer pointer-events-none"
                                />
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between gap-2">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span className="font-bold text-xs text-slate-900">
                                      {opt.name}
                                    </span>
                                    {opt.unit === 'PER_KM' && (
                                      <span className="text-[9px] font-mono font-bold bg-blue-50 text-blue-700 px-1.5 py-0.2 rounded border border-blue-200 uppercase">
                                        Per KM
                                      </span>
                                    )}
                                    {opt.unit === 'PERCENT' && (
                                      <span className="text-[9px] font-mono font-bold bg-purple-50 text-purple-700 px-1.5 py-0.2 rounded border border-purple-200 uppercase">
                                        {opt.ratePercent}%
                                      </span>
                                    )}
                                    {opt.code && (
                                      <span className="text-[10px] font-mono font-bold bg-slate-100 text-slate-700 px-1.5 py-0.2 rounded border border-slate-200">
                                        {opt.code}
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-right shrink-0">
                                    <span className="font-mono text-sm font-extrabold text-amber-800">
                                      ₹{opt.totalAcrossSelected.toLocaleString('en-IN')}
                                    </span>
                                    <div className="text-[10px] text-slate-500 font-mono">
                                      {opt.unit === 'PER_KM'
                                        ? `${opt.applicableCount}/${selectedItems.length} chargeable${opt.ratePerKm ? ` @ ₹${opt.ratePerKm}/km` : ''}`
                                        : opt.unit === 'PERCENT'
                                        ? `${opt.ratePercent ?? 0}% of base tariff`
                                        : `${selectedItems.length} × ₹${opt.sampleAmount.toLocaleString('en-IN')}`}
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                      )}
                    </>
                  );
                }

                const actualDist =
                  activeExtraChargeModal.actualDistanceKm !== undefined &&
                  activeExtraChargeModal.actualDistanceKm !== null
                    ? Number(activeExtraChargeModal.actualDistanceKm)
                    : 0;
                const matchedAgrForModal = findAgreementForAgency(
                  activeExtraChargeModal.agencyId,
                  activeExtraChargeModal.agencyName,
                  activeExtraChargeModal.agreementId
                );
                const geoLimit = resolveAgreementGeoLimitKm(
                  activeExtraChargeModal.agencyId,
                  activeExtraChargeModal.agencyName,
                  activeExtraChargeModal.serviceGeoLimitKm,
                  matchedAgrForModal?.agreementId || activeExtraChargeModal.agreementId
                );
                const differenceKm = actualDist - geoLimit;
                const excessKm = Math.max(0, differenceKm);

                const charges = getAgencyAgreementExtraCharges(
                  activeExtraChargeModal.agencyId,
                  activeExtraChargeModal.agencyName,
                  actualDist,
                  geoLimit,
                  matchedAgrForModal?.agreementId || activeExtraChargeModal.agreementId,
                  activeExtraChargeModal.baseTariff
                );

                const currentBatchItem =
                  activeExtraChargeModal.mode === 'BATCH'
                    ? batchModalItems.find((it) => it.key === activeExtraChargeModal.itemKey)
                    : null;
                const currentDraftItem =
                  activeExtraChargeModal.mode === 'DRAFT'
                    ? draftBatchItems.find(
                        (it) => (it.requestId || it.appId) === activeExtraChargeModal.itemKey
                      )
                    : null;
                const currentDraftDetailInv =
                  activeExtraChargeModal.mode === 'DRAFT_DETAIL'
                    ? invoices.find((i) => i.invoiceId === activeExtraChargeModal.invoiceId) || activeInvoiceScreen
                    : null;
                const currentDraftDetailItems = currentDraftDetailInv
                  ? draftDetailInvoiceId === currentDraftDetailInv.invoiceId && draftDetailItems
                    ? draftDetailItems
                    : getBaselineInvoiceItems(currentDraftDetailInv)
                  : [];
                const currentDraftDetailItem =
                  activeExtraChargeModal.mode === 'DRAFT_DETAIL' &&
                  activeExtraChargeModal.itemIndex !== undefined
                    ? currentDraftDetailItems[activeExtraChargeModal.itemIndex] || null
                    : null;
                const currentUnbilledItem =
                  activeExtraChargeModal.mode === 'UNBILLED'
                    ? allUnbilledCases.find((it) => it.key === activeExtraChargeModal.itemKey)
                    : null;

                const selectedList =
                  activeExtraChargeModal.mode === 'BATCH'
                    ? currentBatchItem?.selectedExtraCharges || []
                    : activeExtraChargeModal.mode === 'DRAFT'
                    ? (currentDraftItem?.extraCharges || []).map((ec) => ({
                        id: ec.id,
                        name: ec.heading,
                        amount: ec.amount,
                      }))
                    : activeExtraChargeModal.mode === 'DRAFT_DETAIL'
                    ? (currentDraftDetailItem?.extraCharges || []).map((ec) => ({
                        id: ec.id,
                        name: ec.heading,
                        amount: ec.amount,
                      }))
                    : unbilledItemExtras[activeExtraChargeModal.itemKey]
                    ? unbilledItemExtras[activeExtraChargeModal.itemKey].extraCharges.map((ec) => ({
                        id: ec.id,
                        name: ec.heading,
                        amount: ec.amount,
                      }))
                    : (currentUnbilledItem?.selectedExtraCharges || []).map((ec) => ({
                        id: ec.id,
                        name: ec.name,
                        amount: ec.amount,
                      }));

                // Identify any custom / pre-existing charges applied on the item that are not in the agreement master list
                const unmatchedSelectedCharges = selectedList.filter(
                  (sc) =>
                    !charges.some(
                      (ch) =>
                        ch.id === sc.id ||
                        ch.name.trim().toLowerCase() === sc.name.trim().toLowerCase()
                    )
                );

                return (
                  <>
                    {/* Geo-Distance Metric Breakdown Card */}
                    <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl mb-3">
                      <div className="grid grid-cols-3 gap-2 text-center text-xs">
                        <div className="bg-white p-2 rounded-lg border border-slate-200 shadow-2xs">
                          <span className="text-[10px] uppercase font-semibold text-slate-500 block">Actual Distance</span>
                          <span className="font-mono font-bold text-slate-900 text-sm">{actualDist} KM</span>
                        </div>
                        <div className="bg-white p-2 rounded-lg border border-slate-200 shadow-2xs">
                          <span className="text-[10px] uppercase font-semibold text-slate-500 block">Defined Geo Limit</span>
                          <span className="font-mono font-bold text-slate-700 text-sm">{geoLimit} KM</span>
                        </div>
                        <div
                          className={`p-2 rounded-lg border shadow-2xs ${
                            excessKm > 0 ? 'bg-amber-50 border-amber-300' : 'bg-emerald-50 border-emerald-300'
                          }`}
                        >
                          <span className="text-[10px] uppercase font-semibold text-slate-500 block">Excess Distance</span>
                          <span
                            className={`font-mono font-bold text-sm ${
                              excessKm > 0 ? 'text-amber-800' : 'text-emerald-700'
                            }`}
                          >
                            {excessKm > 0 ? `+${excessKm} KM (Outstation)` : '0 KM (Within Limit)'}
                          </span>
                        </div>
                      </div>
                      <div className="mt-2 pt-2 border-t border-slate-200/80 text-[11px] flex items-center justify-between">
                        <span className="text-slate-600">Per KM Charges Calculation Rule:</span>
                        <span className={`font-semibold ${excessKm === 0 ? 'text-emerald-700' : 'text-amber-800'}`}>
                          {excessKm === 0 ? 'Within defined geo limit -> Per KM Charge is ₹0' : `Excess distance (${excessKm} KM) charged at agreed per KM rate`}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2">
                      {charges.length === 0 ? (
                        <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 text-center text-xs text-slate-500">
                          No active extra charges are mapped in{' '}
                          <strong className="text-slate-700">
                            {matchedAgrForModal?.agencyName || activeExtraChargeModal.agencyName || 'this agency'}
                          </strong>
                          {matchedAgrForModal?.agreementId ? ` (${matchedAgrForModal.agreementId})` : ''}&apos;s Agency Agreement.
                        </div>
                      ) : (
                        charges.map((charge) => {
                        const isSelected = selectedList.some(
                          (sc) =>
                            sc.id === charge.id ||
                            sc.name.trim().toLowerCase() === charge.name.trim().toLowerCase()
                        );

                        return (
                          <div
                            key={charge.id}
                            onClick={() => {
                              if (activeExtraChargeModal.mode === 'BATCH') {
                                handleToggleBatchExtraCharge(activeExtraChargeModal.itemKey, charge);
                              } else if (activeExtraChargeModal.mode === 'DRAFT') {
                                handleToggleDraftExtraCharge(activeExtraChargeModal.itemKey, charge);
                              } else if (
                                activeExtraChargeModal.mode === 'DRAFT_DETAIL' &&
                                currentDraftDetailInv &&
                                activeExtraChargeModal.itemIndex !== undefined
                              ) {
                                handleToggleDraftDetailExtraCharge(
                                  currentDraftDetailInv,
                                  activeExtraChargeModal.itemIndex,
                                  charge
                                );
                              } else {
                                handleToggleUnbilledExtraCharge(activeExtraChargeModal.itemKey, charge);
                              }
                            }}
                            className={`p-3.5 rounded-xl border transition-all cursor-pointer flex items-start gap-3 select-none ${
                              isSelected
                                ? 'bg-amber-50/90 border-amber-400 ring-1 ring-amber-300 shadow-2xs'
                                : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/70'
                            }`}
                          >
                            <div className="pt-0.5">
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => {}} // Handled by parent div onClick
                                className="w-4 h-4 text-amber-600 rounded border-slate-300 focus:ring-amber-500 cursor-pointer pointer-events-none"
                              />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="font-bold text-xs text-slate-900">
                                    {charge.name}
                                  </span>
                                  {charge.unit === 'PER_KM' && (
                                    <span className="text-[9px] font-mono font-bold bg-blue-50 text-blue-700 px-1.5 py-0.2 rounded border border-blue-200 uppercase">
                                      Per KM
                                    </span>
                                  )}
                                  {charge.unit === 'PERCENT' && (
                                    <span className="text-[9px] font-mono font-bold bg-purple-50 text-purple-700 px-1.5 py-0.2 rounded border border-purple-200 uppercase">
                                      {charge.ratePercent}%
                                    </span>
                                  )}
                                  {charge.code && (
                                    <span className="text-[10px] font-mono font-bold bg-slate-100 text-slate-700 px-1.5 py-0.2 rounded border border-slate-200">
                                      {charge.code}
                                    </span>
                                  )}
                                </div>
                                <div className="text-right shrink-0">
                                  {charge.unit === 'PER_KM' ? (
                                    excessKm === 0 ? (
                                      <div>
                                        <span className="font-mono text-sm font-extrabold text-emerald-700">
                                          ₹0
                                        </span>
                                        <div className="text-[10px] font-medium text-emerald-600">
                                          Within Limit (₹0)
                                        </div>
                                      </div>
                                    ) : (
                                      <div>
                                        <span className="font-mono text-sm font-extrabold text-amber-800">
                                          ₹{charge.amount.toLocaleString('en-IN')}
                                        </span>
                                        <div className="text-[10px] font-mono text-amber-700">
                                          {excessKm} km @ ₹{charge.ratePerKm}/km
                                        </div>
                                      </div>
                                    )
                                  ) : charge.unit === 'PERCENT' ? (
                                    <div>
                                      <span className="font-mono text-sm font-extrabold text-slate-900">
                                        ₹{charge.amount.toLocaleString('en-IN')}
                                      </span>
                                      <div className="text-[10px] text-slate-500">
                                        {charge.ratePercent ?? 0}% of Base Tariff
                                      </div>
                                    </div>
                                  ) : (
                                    <div>
                                      <span className="font-mono text-sm font-extrabold text-slate-900">
                                        ₹{charge.amount.toLocaleString('en-IN')}
                                      </span>
                                      <div className="text-[10px] text-slate-500">
                                        Fixed Charge
                                      </div>
                                    </div>
                                  )}
                                </div>
                              </div>
                              {charge.notes && (
                                <p className="text-[11px] text-slate-500 mt-1 leading-normal">
                                  {charge.notes}
                                </p>
                              )}
                            </div>
                          </div>
                        );
                      })
                      )}
                    </div>

                    {/* Applied Custom / Additional Charges (removable) */}
                    {unmatchedSelectedCharges.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-slate-200 space-y-2">
                        <div className="text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                          Applied Custom / Additional Charges ({unmatchedSelectedCharges.length})
                        </div>
                        {unmatchedSelectedCharges.map((sc) => (
                          <div
                            key={sc.id || sc.name}
                            className="p-2.5 rounded-xl border border-amber-300 bg-amber-50/70 flex items-center justify-between gap-2 text-xs"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <Tag className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                              <span className="font-semibold text-slate-800 truncate">{sc.name}</span>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="font-mono font-bold text-amber-800">
                                ₹{Number(sc.amount || 0).toLocaleString('en-IN')}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  const chargePayload = {
                                    id: sc.id,
                                    name: sc.name,
                                    amount: Number(sc.amount || 0),
                                  };
                                  if (activeExtraChargeModal.mode === 'BATCH') {
                                    handleToggleBatchExtraCharge(activeExtraChargeModal.itemKey, chargePayload);
                                  } else if (activeExtraChargeModal.mode === 'DRAFT') {
                                    handleToggleDraftExtraCharge(activeExtraChargeModal.itemKey, chargePayload);
                                  } else if (
                                    activeExtraChargeModal.mode === 'DRAFT_DETAIL' &&
                                    currentDraftDetailInv &&
                                    activeExtraChargeModal.itemIndex !== undefined
                                  ) {
                                    handleToggleDraftDetailExtraCharge(
                                      currentDraftDetailInv,
                                      activeExtraChargeModal.itemIndex,
                                      chargePayload
                                    );
                                  } else {
                                    handleToggleUnbilledExtraCharge(activeExtraChargeModal.itemKey, chargePayload);
                                  }
                                }}
                                className="p-1 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-md transition-colors cursor-pointer"
                                title="Remove charge"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Add Custom One-Off Extra Charge */}
                    <div className="mt-4 pt-3 border-t border-slate-200">
                      <div className="text-xs font-bold text-slate-700 mb-2 flex items-center gap-1">
                        <Plus className="w-3.5 h-3.5 text-amber-600" />
                        <span>Add Other Custom Charge</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={customExtraHeading}
                          onChange={(e) => setCustomExtraHeading(e.target.value)}
                          placeholder="e.g. Bridge Toll / Night Inspection"
                          className="flex-1 text-xs border border-slate-300 rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-amber-500"
                        />
                        <input
                          type="number"
                          min={0}
                          value={customExtraAmount}
                          onChange={(e) => setCustomExtraAmount(e.target.value ? Number(e.target.value) : '')}
                          placeholder="₹ Amount"
                          className="w-28 text-xs font-mono font-bold border border-slate-300 rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-amber-500"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (!customExtraHeading.trim() || !customExtraAmount || Number(customExtraAmount) <= 0) return;
                            const customCharge = {
                              id: `CUST-EC-${Date.now()}`,
                              code: 'CUSTOM',
                              name: customExtraHeading.trim(),
                              amount: Number(customExtraAmount),
                            };
                            if (activeExtraChargeModal.mode === 'BATCH') {
                              handleToggleBatchExtraCharge(activeExtraChargeModal.itemKey, customCharge);
                            } else if (activeExtraChargeModal.mode === 'DRAFT') {
                              handleToggleDraftExtraCharge(activeExtraChargeModal.itemKey, customCharge);
                            } else if (
                              activeExtraChargeModal.mode === 'DRAFT_DETAIL' &&
                              currentDraftDetailInv &&
                              activeExtraChargeModal.itemIndex !== undefined
                            ) {
                              handleToggleDraftDetailExtraCharge(
                                currentDraftDetailInv,
                                activeExtraChargeModal.itemIndex,
                                customCharge
                              );
                            } else {
                              handleToggleUnbilledExtraCharge(activeExtraChargeModal.itemKey, customCharge);
                            }
                            setCustomExtraHeading('');
                            setCustomExtraAmount('');
                          }}
                          disabled={!customExtraHeading.trim() || !customExtraAmount}
                          className="px-3.5 py-2 text-xs font-bold text-white bg-slate-800 hover:bg-slate-900 disabled:opacity-40 disabled:cursor-not-allowed rounded-lg shrink-0 cursor-pointer transition-colors shadow-2xs"
                        >
                          Add
                        </button>
                      </div>
                    </div>
                  </>
                );
              })()}
            </div>

            {/* Footer Summary */}
            <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-2 flex-wrap">
              {(() => {
                if (activeExtraChargeModal.mode === 'BULK_UNBILLED') {
                  const selectedItems = allUnbilledCases.filter((c) =>
                    selectedUnbilledKeys.has(c.key)
                  );
                  let totalBulkSum = 0;
                  selectedItems.forEach((item) => {
                    const itemCharges = getAgencyAgreementExtraCharges(
                      item.agencyId,
                      item.agencyName,
                      item.actualDistanceKm,
                      item.serviceGeoLimitKm,
                      item.matchedAgreementId,
                      item.baseTariff
                    );
                    itemCharges.forEach((ch) => {
                      const chKey = `${(ch.code || '').toUpperCase()}::${ch.name.trim().toLowerCase()}`;
                      if (bulkExtraChargeKeys.has(chKey)) {
                        totalBulkSum += Number(ch.amount) || 0;
                      }
                    });
                  });

                  return (
                    <>
                      <div className="text-xs">
                        <span className="text-slate-500">Selected Rules: </span>
                        <strong className="text-slate-900 font-bold">{bulkExtraChargeKeys.size}</strong>
                        <span className="mx-2 text-slate-300">•</span>
                        <span className="text-slate-500">Total Extra ({selectedItems.length}): </span>
                        <strong className="font-mono text-sm font-bold text-amber-800">
                          ₹{totalBulkSum.toLocaleString('en-IN')}
                        </strong>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleApplyBulkExtraCharges(false)}
                          className="px-4 py-2 text-xs font-bold text-amber-900 bg-amber-100 hover:bg-amber-200 border border-amber-300 rounded-lg transition-colors cursor-pointer"
                        >
                          Apply to Grid
                        </button>
                        <button
                          type="button"
                          onClick={() => handleApplyBulkExtraCharges(true)}
                          className="px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-sm transition-colors cursor-pointer flex items-center gap-1.5"
                        >
                          <Save className="w-3.5 h-3.5" />
                          <span>Apply &amp; Save ({selectedItems.length})</span>
                        </button>
                      </div>
                    </>
                  );
                }

                const currentBatchItem =
                  activeExtraChargeModal.mode === 'BATCH'
                    ? batchModalItems.find((it) => it.key === activeExtraChargeModal.itemKey)
                    : null;
                const currentDraftItem =
                  activeExtraChargeModal.mode === 'DRAFT'
                    ? draftBatchItems.find(
                        (it) => (it.requestId || it.appId) === activeExtraChargeModal.itemKey
                      )
                    : null;
                const currentDraftDetailInv =
                  activeExtraChargeModal.mode === 'DRAFT_DETAIL'
                    ? invoices.find((i) => i.invoiceId === activeExtraChargeModal.invoiceId) || activeInvoiceScreen
                    : null;
                const currentDraftDetailItems = currentDraftDetailInv
                  ? draftDetailInvoiceId === currentDraftDetailInv.invoiceId && draftDetailItems
                    ? draftDetailItems
                    : getBaselineInvoiceItems(currentDraftDetailInv)
                  : [];
                const currentDraftDetailItem =
                  activeExtraChargeModal.mode === 'DRAFT_DETAIL' &&
                  activeExtraChargeModal.itemIndex !== undefined
                    ? currentDraftDetailItems[activeExtraChargeModal.itemIndex] || null
                    : null;

                const currentUnbilledFooterItem =
                  activeExtraChargeModal.mode === 'UNBILLED'
                    ? allUnbilledCases.find((it) => it.key === activeExtraChargeModal.itemKey)
                    : null;

                const selectedList =
                  activeExtraChargeModal.mode === 'BATCH'
                    ? currentBatchItem?.selectedExtraCharges || []
                    : activeExtraChargeModal.mode === 'DRAFT'
                    ? (currentDraftItem?.extraCharges || []).map((ec) => ({
                        id: ec.id,
                        name: ec.heading,
                        amount: ec.amount,
                      }))
                    : activeExtraChargeModal.mode === 'DRAFT_DETAIL'
                    ? (currentDraftDetailItem?.extraCharges || []).map((ec) => ({
                        id: ec.id,
                        name: ec.heading,
                        amount: ec.amount,
                      }))
                    : unbilledItemExtras[activeExtraChargeModal.itemKey]
                    ? unbilledItemExtras[activeExtraChargeModal.itemKey].extraCharges.map((ec) => ({
                        id: ec.id,
                        name: ec.heading,
                        amount: ec.amount,
                      }))
                    : (currentUnbilledFooterItem?.selectedExtraCharges || []).map((ec) => ({
                        id: ec.id,
                        name: ec.name,
                        amount: ec.amount,
                      }));

                const totalExtraSum = selectedList.reduce((acc, c) => acc + Number(c.amount || 0), 0);

                return (
                  <>
                    <div className="text-xs">
                      <span className="text-slate-500">Selected Charges: </span>
                      <strong className="text-slate-900 font-bold">{selectedList.length}</strong>
                      <span className="mx-2 text-slate-300">•</span>
                      <span className="text-slate-500">Total Extra: </span>
                      <strong className="font-mono text-sm font-bold text-amber-800">
                        ₹{totalExtraSum.toLocaleString('en-IN')}
                      </strong>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        if (
                          activeExtraChargeModal.mode === 'DRAFT_DETAIL' &&
                          currentDraftDetailInv &&
                          draftDetailDirty
                        ) {
                          handleSaveDraftDetailChanges(currentDraftDetailInv);
                        }
                        setActiveExtraChargeModal(null);
                      }}
                      className="px-5 py-2 text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 rounded-lg shadow-sm transition-colors cursor-pointer flex items-center gap-1.5"
                    >
                      <Check className="w-4 h-4" />
                      <span>
                        {activeExtraChargeModal.mode === 'DRAFT_DETAIL' ? 'Apply & Save' : 'Apply & Done'}
                      </span>
                    </button>
                  </>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: INVOICE BREAKDOWN DRAWER */}
      {selectedInvoiceForDetail && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-3xl w-full border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900 text-base">
                  Billed Valuation Requests Breakdown
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Invoice: <span className="font-mono font-bold text-purple-700">{selectedInvoiceForDetail.invoiceNumber || selectedInvoiceForDetail.invoiceId}</span> • {selectedInvoiceForDetail.agencyName}
                </p>
              </div>
              <button
                onClick={() => setSelectedInvoiceForDetail(null)}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-200/50 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 flex-1">
              {/* Request Level Grid with strictly separated Base Tariff and Extra Charge columns */}
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 text-[11px] font-semibold text-slate-500 uppercase tracking-wider border-b border-slate-200">
                      <th className="py-2.5 px-3">Request ID</th>
                      <th className="py-2.5 px-3">Application No</th>
                      <th className="py-2.5 px-3">Borrower Name</th>
                      <th className="py-2.5 px-3">Collateral Type</th>
                      <th className="py-2.5 px-3">City</th>
                      <th className="py-2.5 px-3 text-right">Base Tariff</th>
                      <th className="py-2.5 px-3 text-right">Extra Charges</th>
                      <th className="py-2.5 px-3 text-right">Total Billed</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {selectedInvoiceForDetail.batchItems && selectedInvoiceForDetail.batchItems.length > 0 ? (
                      selectedInvoiceForDetail.batchItems.map((bi) => {
                        const baseFee = bi.agreedBaseFee || bi.baseFee || 7500;
                        const extraFee = bi.extraChargesAmount || (bi.extraCharges || []).reduce((a, b) => a + b.amount, 0);
                        const totalBilled = bi.itemTotal || (baseFee + extraFee);

                        return (
                          <tr key={bi.requestId || bi.appId} className="hover:bg-slate-50/60">
                            <td className="py-2.5 px-3 font-mono font-bold text-blue-700">
                              {bi.requestId || normalizeValuationRequestId(undefined, bi.appId, bi.collateralId, 0)}
                            </td>
                            <td className="py-2.5 px-3 font-mono text-slate-700">{bi.appId}</td>
                            <td className="py-2.5 px-3 font-semibold text-slate-900">{bi.customerName}</td>
                            <td className="py-2.5 px-3 text-slate-600">{bi.propertyType}</td>
                            <td className="py-2.5 px-3 text-slate-700">{bi.branchCity || selectedInvoiceForDetail.branchCity || 'Bengaluru'}</td>
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-800">
                              ₹{baseFee.toLocaleString('en-IN')}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                              {extraFee > 0 ? (
                                <span className="text-amber-700 font-bold">
                                  +₹{extraFee.toLocaleString('en-IN')}
                                </span>
                              ) : (
                                <span className="text-slate-400">₹0</span>
                              )}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono font-bold tabular-nums text-slate-900">
                              ₹{totalBilled.toLocaleString('en-IN')}
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr className="hover:bg-slate-50/60">
                        <td className="py-2.5 px-3 font-mono font-bold text-blue-700">
                          {selectedInvoiceForDetail.requestId || (selectedInvoiceForDetail.serviceCategory === 'FI'
                            ? normalizeFiRequestId(undefined, selectedInvoiceForDetail.appId, 0, 1)
                            : normalizeValuationRequestId(undefined, selectedInvoiceForDetail.appId, selectedInvoiceForDetail.collateralId, 0))}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-slate-700">{selectedInvoiceForDetail.appId || 'APP-100012'}</td>
                        <td className="py-2.5 px-3 font-semibold text-slate-900">{selectedInvoiceForDetail.customerName || 'Borrower'}</td>
                        <td className="py-2.5 px-3 text-slate-600">{selectedInvoiceForDetail.propertyType || 'Residential Apartment'}</td>
                        <td className="py-2.5 px-3 text-slate-700">{selectedInvoiceForDetail.branchCity || 'Bengaluru'}</td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-800">
                          ₹{(selectedInvoiceForDetail.baseFee || 7500).toLocaleString('en-IN')}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                          {(selectedInvoiceForDetail.extraCharges || []).length > 0 ? (
                            <span className="text-amber-700 font-bold">
                              +₹{((selectedInvoiceForDetail.extraCharges || []).reduce((a, b) => a + b.amount, 0)).toLocaleString('en-IN')}
                            </span>
                          ) : (
                            <span className="text-slate-400">₹0</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold tabular-nums text-slate-900">
                          ₹{(selectedInvoiceForDetail.totalAmount || 8850).toLocaleString('en-IN')}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Status and remarks */}
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="font-semibold text-slate-700">Audit Status:</span>
                  <span className="font-bold text-slate-900">{selectedInvoiceForDetail.status}</span>
                </div>
                {selectedInvoiceForDetail.bankValidationRemarks && (
                  <div className="flex justify-between pt-1 border-t border-slate-200 text-slate-600">
                    <span>Bank Underwriter Remarks:</span>
                    <span className="italic">{selectedInvoiceForDetail.bankValidationRemarks}</span>
                  </div>
                )}
                {selectedInvoiceForDetail.vendorRemarks && (
                  <div className="flex justify-between pt-1 border-t border-slate-200 text-slate-600">
                    <span>Agency Remarks:</span>
                    <span className="italic">{selectedInvoiceForDetail.vendorRemarks}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="px-6 py-3 border-t border-slate-200 bg-slate-50 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedInvoiceForDetail(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              >
                Close Drawer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: BANK VALIDATION & DISPUTE MODAL */}
      {isValidationModalOpen && validationTarget && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full border border-slate-200 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-sm">
                {validationAction === 'APPROVE' ? 'Acknowledge & Settle Invoice' : 'Raise Invoice Dispute'}
              </h3>
              <button
                onClick={() => setIsValidationModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmValidation} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Validation Remarks <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={3}
                  required
                  value={validationRemarks}
                  onChange={(e) => setValidationRemarks(e.target.value)}
                  className="w-full text-xs border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
              </div>

              {validationAction === 'APPROVE' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    CMS Payment Reference No.
                  </label>
                  <input
                    type="text"
                    value={paymentRefNumber}
                    onChange={(e) => setPaymentRefNumber(e.target.value)}
                    className="w-full text-xs font-mono border border-slate-300 rounded-lg px-3 py-2 bg-slate-50"
                  />
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsValidationModalOpen(false)}
                  className="px-3 py-1.5 text-xs text-slate-600 bg-white border border-slate-300 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={`px-4 py-1.5 text-xs font-bold text-white rounded-lg shadow-sm ${
                    validationAction === 'APPROVE' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-rose-600 hover:bg-rose-700'
                  }`}
                >
                  {validationAction === 'APPROVE' ? 'Confirm Settlement' : 'Mark as Disputed'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: DISPUTED INVOICE RESUBMISSION (For Agency User) */}
      {isResubmitModalOpen && resubmitTargetInvoice && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-3xl w-full border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-5 py-4 border-b border-slate-200 bg-rose-50/50 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                  <RotateCcw className="w-4 h-4 text-rose-600" />
                  <span>Modify &amp; Resubmit Disputed Invoice</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Update tariffs, outstation surcharge, or discounts individually per record
                </p>
              </div>
              <button
                onClick={() => setIsResubmitModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmResubmitInvoice} className="p-5 overflow-y-auto space-y-4 flex-1">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Invoice Number
                  </label>
                  <input
                    type="text"
                    required
                    value={resubmitInvoiceNumber}
                    onChange={(e) => setResubmitInvoiceNumber(e.target.value)}
                    className="w-full text-xs font-mono font-bold border border-slate-300 rounded-lg px-3 py-2 bg-slate-50"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Resubmission Remarks
                  </label>
                  <input
                    type="text"
                    required
                    value={resubmitVendorRemarks}
                    onChange={(e) => setResubmitVendorRemarks(e.target.value)}
                    placeholder="Clarification or rectified charges..."
                    className="w-full text-xs border border-slate-300 rounded-lg px-3 py-2"
                  />
                </div>
              </div>

              {/* Editable Record Table */}
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 text-[11px] font-semibold text-slate-500 uppercase tracking-wider border-b border-slate-200">
                      <th className="py-2.5 px-3">Request Details</th>
                      <th className="py-2.5 px-3 text-right">Base Tariff (₹)</th>
                      <th className="py-2.5 px-3 text-right">Extra Charges (₹)</th>
                      <th className="py-2.5 px-3 text-right">Discount (₹)</th>
                      <th className="py-2.5 px-3 text-right">Net Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {resubmitItems.map((item, idx) => (
                      <tr key={item.requestId || idx}>
                        <td className="py-2.5 px-3">
                          <div className="font-mono font-bold text-blue-700">{item.requestId || item.appId}</div>
                          <div className="text-[11px] text-slate-800">{item.customerName}</div>
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <input
                            type="number"
                            min={0}
                            value={item.baseFee}
                            onChange={(e) => handleUpdateResubmitItem(idx, 'baseFee', Number(e.target.value))}
                            className="w-24 text-right font-mono text-xs border border-slate-300 rounded px-2 py-1"
                          />
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <input
                            type="number"
                            min={0}
                            value={item.extraChargesAmount}
                            onChange={(e) =>
                              handleUpdateResubmitItem(idx, 'extraChargesAmount', Number(e.target.value))
                            }
                            className="w-24 text-right font-mono text-xs border border-slate-300 rounded px-2 py-1 text-amber-700 font-bold"
                          />
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <input
                            type="number"
                            min={0}
                            value={item.discount}
                            onChange={(e) => handleUpdateResubmitItem(idx, 'discount', Number(e.target.value))}
                            className="w-24 text-right font-mono text-xs border border-slate-300 rounded px-2 py-1 text-rose-700"
                          />
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900 tabular-nums">
                          ₹{(item.itemTotal || 0).toLocaleString('en-IN')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsResubmitModalOpen(false)}
                  className="px-3 py-1.5 text-xs text-slate-600 bg-white border border-slate-300 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-sm"
                >
                  Resubmit Revised Invoice
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: VIEW ITEMIZED EXTRA CHARGES (Triggered from grid link) */}
      {viewingExtraChargesModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full border border-slate-200 shadow-2xl overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-amber-100 flex items-center justify-center text-amber-700">
                  <Coins className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">
                    Itemized Extra Charges Added
                  </h3>
                  <p className="text-[11px] text-slate-500 font-mono mt-0.5">
                    {viewingExtraChargesModal.requestId} • {viewingExtraChargesModal.customerName}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewingExtraChargesModal(null)}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-200/50 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Content */}
            <div className="p-5 space-y-4 max-h-[60vh] overflow-y-auto">
              {/* Distance context */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-slate-600">
                  <Compass className="w-3.5 h-3.5 text-blue-600" />
                  <span>Actual Travel Distance:</span>
                  <strong className="text-slate-900 font-mono">{viewingExtraChargesModal.actualDistanceKm ?? 18} km</strong>
                </div>
                <div className="text-[11px] text-slate-500 font-mono">
                  Agreed Limit: {viewingExtraChargesModal.serviceGeoLimitKm ?? 25} km
                </div>
              </div>

              {viewingExtraChargesModal.extraCharges && viewingExtraChargesModal.extraCharges.length > 0 ? (
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden bg-white">
                  {viewingExtraChargesModal.extraCharges.map((ec, idx) => (
                    <div key={ec.id || idx} className="p-3 flex items-center justify-between hover:bg-slate-50 transition-colors">
                      <div className="space-y-0.5 max-w-[70%]">
                        <div className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                          <Tag className="w-3 h-3 text-amber-600 shrink-0" />
                          <span>{ec.heading}</span>
                        </div>
                        {ec.description && (
                          <div className="text-[11px] text-slate-500 leading-tight">
                            {ec.description}
                          </div>
                        )}
                      </div>
                      <div className="font-mono font-bold text-xs text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-lg tabular-nums">
                        ₹{Number(ec.amount || 0).toLocaleString('en-IN')}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-6 text-center text-slate-500 text-xs bg-slate-50 rounded-xl border border-dashed border-slate-200">
                  <Info className="w-5 h-5 text-slate-400 mx-auto mb-1.5" />
                  <p className="font-semibold text-slate-700">No Extra Charges Applied</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Travel was within the standard radial service limit and no special surcharges were assessed.
                  </p>
                </div>
              )}

              {/* Total Summary */}
              <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
                <span className="font-bold text-slate-800 text-xs uppercase tracking-wider">
                  Total Extra Charges Added:
                </span>
                <span className="text-base font-mono font-bold text-amber-800 bg-amber-50 border border-amber-300 px-3 py-1 rounded-xl">
                  ₹{(viewingExtraChargesModal.totalAmount || 0).toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            {/* Footer */}
            <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex justify-end">
              <button
                type="button"
                onClick={() => setViewingExtraChargesModal(null)}
                className="px-4 py-1.5 text-xs font-bold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 5: PDF PRINT / EXPORT */}
      {printInvoiceTarget && (
        <BillingReportModal
          isOpen={!!printInvoiceTarget}
          onClose={() => setPrintInvoiceTarget(null)}
          invoice={printInvoiceTarget}
          agency={vendors.find((v) => v.parentVendorId === printInvoiceTarget.parentVendorId)}
        />
      )}

      {/* MODAL 6: DELETE INVOICE CONFIRMATION (Restricted to Rupesh Raipur login ID) */}
      {invoicePendingDelete && canDeleteInvoiceRecord && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setInvoicePendingDelete(null)}
        >
          <div
            className="bg-white w-full max-w-md rounded-xl border border-slate-200 shadow-2xl flex flex-col max-h-[90vh] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Sticky Header */}
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0 bg-white">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center shrink-0">
                  <Trash2 className="w-4.5 h-4.5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-slate-900 leading-tight truncate">
                    Delete Invoice Record
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5 truncate">
                    This action cannot be undone
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setInvoicePendingDelete(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
                title="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              <p className="text-xs text-slate-600 leading-relaxed">
                Are you sure you want to permanently delete invoice{' '}
                <strong className="font-semibold font-mono text-slate-900">
                  {invoicePendingDelete.invoiceNumber || invoicePendingDelete.invoiceId}
                </strong>{' '}
                submitted by{' '}
                <strong className="font-semibold text-slate-900">
                  {invoicePendingDelete.agencyName}
                </strong>
                ?
              </p>

              <div className="px-4 py-3 bg-slate-50 border border-slate-200 rounded-lg space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Invoice Number</span>
                  <span className="font-mono font-semibold text-slate-900">
                    {invoicePendingDelete.invoiceNumber || invoicePendingDelete.invoiceId}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Agency</span>
                  <span className="font-semibold text-slate-800">{invoicePendingDelete.agencyName}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Total Amount</span>
                  <span className="font-mono font-semibold text-slate-900">
                    ₹{Number(invoicePendingDelete.totalAmount || 0).toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              <div className="px-4 py-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-800 leading-relaxed">
                The invoice record will be permanently removed from the settlement ledger and database.
              </div>
            </div>

            {/* Sticky Footer */}
            <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between shrink-0">
              <button
                type="button"
                onClick={() => setInvoicePendingDelete(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const targetId = invoicePendingDelete.invoiceId;
                  onDeleteInvoice?.(targetId);
                  if (viewingInvoiceScreen?.invoiceId === targetId) {
                    setViewingInvoiceScreen(null);
                  }
                  setInvoicePendingDelete(null);
                }}
                className="px-5 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-xs transition-colors cursor-pointer inline-flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Invoice</span>
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
