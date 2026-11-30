import React, { useState, useMemo } from 'react';
import {
  RefreshCw,
  Check,
  Clock,
  ArrowUpRight,
  FileText,
  Building2,
  Users,
  Receipt,
  ChevronDown,
  ChevronUp,
  Filter,
  Search,
  Tag,
  AlertCircle,
  Calendar,
  Layers,
  Scale,
  Plus,
  CheckCircle2,
  ExternalLink,
  Info,
  ShieldAlert,
  LayoutList,
  Kanban,
  Coins,
  ShieldCheck,
  Award,
  X,
  Hash,
  Route,
  MessageSquare,
  Copy,
  Ban,
  History,
  FileSpreadsheet,
  CheckCheck,
} from 'lucide-react';
import {
  ValuationApplication,
  PreviousInitiationRecord,
  LosApplicationStatus,
  VendorAssignment,
  CollateralEntry,
  QueryThread,
  ApplicationDocument,
  AuditLogItem,
  ValuationReportAssessment,
} from '../../types';
import { ValuationReportDocModal } from '../Modals/ValuationReportDocModal';
import { BusinessPolicyModal } from '../Modals/BusinessPolicyModal';
import {
  deriveCollateralValuationStatus,
  deriveApplicationValuationStatus,
  isAgencyRequestClosed,
  getAssignmentRequestId,
} from '../../utils/statusHelpers';

export interface InitiationCycleRow {
  id: string;
  requestSetRefNumber?: string; // Unique Reference Number assigned by Valuation Trail, e.g. SET-VTR-100039-C001-01
  isCurrentApp: boolean;
  bunchName: string; // Valuation Request bunch: Initial Sanction, Subsequent 1, Subsequent 2, NPA 1 etc.
  requestType: 'INITIAL' | 'SUBSEQUENT' | 'REWORK';
  trancheNumber: string;
  initiationPurpose: string;
  reappraisalReason?: string;
  constructionMilestone?: string;
  trancheDisbursementAmount?: number;
  caseReferenceNumber?: string;

  // Status
  statusCategory: 'ACTIVE' | 'CLOSED';
  operationalStage: string;
  losStatus: LosApplicationStatus;
  slaStatus?: string;
  derivedStatus?: {
    label: string;
    badgeClass: string;
    dotColor: string;
  };
  collateralStatus?: {
    label: string;
    badgeClass: string;
    dotColor: string;
  };

  // Financials & Valuation Details
  fairMarketValue?: number;
  realizableValue?: number;
  benchmarkValue?: number;
  governmentGuidanceValue?: number;
  distressValue?: number;
  ratePerSqFt?: number;
  builtUpAreaSqFt?: number;
  carpetAreaSqFt?: number;

  // Collateral Details
  collateralId?: string;
  propertyType?: string;
  propertyAddress?: string;

  // Dates
  initiatedDate: string;
  completedDate?: string;
  tatHoursElapsed?: number;

  // Vendors & Invoices & Complete Set Transactions
  assignedVendors: Array<{
    assignmentId?: string;
    requestId?: string;
    parentVendorId?: string;
    agencyName?: string;
    vendorName?: string;
    valuerName?: string;
    valuerContact?: string;
    valuerEmail?: string;
    status?: string;
    fairMarketValue?: number;
    realizableValue?: number;
    reportRefNumber?: string;
    remarks?: string;
    vendorFee?: number;
    submissionDate?: string;
    inspectionDate?: string;
    slaTargetHours?: number;
    valuationAssessment?: ValuationReportAssessment;
    sitePhotos?: any[];
    isCancelled?: boolean;
    cancelledAt?: string;
    cancelledBy?: string;
    cancellationReason?: string;
  }>;
  queries?: QueryThread[];
  documents?: ApplicationDocument[];
  auditLogs?: AuditLogItem[];
  invoices?: Array<{
    invoiceId: string;
    invoiceNumber?: string;
    vendorName: string;
    totalAmount: number;
    baseFee?: number;
    status: string;
    initiationPurpose?: string;
  }>;

  bankReviewRemarks?: string;
  bankReviewer?: string;
  approvalDate?: string;
  approvedBy?: string;
  canNavigate: boolean;
}

// Requirement 2: Valuation Request bunch will be like Initial Sanction, Subsequent 1, Subsequent 2, NPA 1 etc.
export const formatBunchName = (
  rawTranche?: string,
  requestType?: string,
  purpose?: string
): string => {
  const t = (rawTranche || '').trim();
  const p = (purpose || '').toLowerCase();

  // If already formatted like "Initial Sanction", "Subsequent 1", "Subsequent 2", "NPA 1"
  if (/^initial\s+sanction$/i.test(t)) return 'Initial Sanction';
  if (/^(subsequent|subsquent)\s+\d+$/i.test(t)) {
    const num = t.match(/\d+/)?.[0] || '1';
    return `Subsequent ${num}`;
  }
  if (/^npa\s+\d+$/i.test(t)) {
    const num = t.match(/\d+/)?.[0] || '1';
    return `NPA ${num}`;
  }
  if (/^review\s+\d+$/i.test(t)) {
    const num = t.match(/\d+/)?.[0] || '1';
    return `Review ${num}`;
  }

  // NPA
  if (t.toLowerCase().includes('npa') || p.includes('npa') || p.includes('distress')) {
    const num = t.match(/\d+/)?.[0] || '1';
    return `NPA ${num}`;
  }

  // Initial sanction matches
  if (
    requestType === 'INITIAL' ||
    t.toLowerCase().includes('initial') ||
    t.toLowerCase().includes('tranche #1') ||
    t.toLowerCase().includes('tranche 1') ||
    t.toLowerCase() === 'tranche-1'
  ) {
    return 'Initial Sanction';
  }

  // Subsequent Tranches: Tranche #2 -> Subsequent 1, Tranche #3 -> Subsequent 2
  if (t.toLowerCase().startsWith('tranche')) {
    const num = t.match(/\d+/)?.[0];
    if (num === '1') return 'Initial Sanction';
    if (num === '2') return 'Subsequent 1';
    if (num === '3') return 'Subsequent 2';
    if (num) return `Subsequent ${Math.max(1, parseInt(num, 10) - 1)}`;
  }

  if (t.toLowerCase().includes('subsequent') || t.toLowerCase().includes('subsquent')) {
    const num = t.match(/\d+/)?.[0] || '1';
    return `Subsequent ${num}`;
  }

  if (p.includes('annual') || p.includes('credit review') || t.toLowerCase().includes('review')) {
    const num = t.match(/\d+/)?.[0] || '1';
    return `Review ${num}`;
  }

  if (requestType === 'SUBSEQUENT') {
    return 'Subsequent 1';
  }

  return 'Initial Sanction';
};

interface SubsequentInitiationTabProps {
  application: ValuationApplication;
  applications: ValuationApplication[];
  selectedCollateralId?: string;
  selectedCollateral?: CollateralEntry;
  onSelectApplication?: (appId: string) => void;
  onOpenInitiateReappraisalModal: () => void;
  onUpdateLosStatus?: (appId: string, newStatus: LosApplicationStatus) => void;
  isBankUser: boolean;
  isDisbursed?: boolean;
}

export const SubsequentInitiationTab: React.FC<SubsequentInitiationTabProps> = ({
  application,
  applications,
  selectedCollateralId,
  selectedCollateral,
  onSelectApplication,
  onOpenInitiateReappraisalModal,
}) => {
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'CLOSED'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedRowId, setExpandedRowId] = useState<string | null>(null);
  const [showComparisonModal, setShowComparisonModal] = useState(false);
  const [isPolicyModalOpen, setIsPolicyModalOpen] = useState(false);

  // Sub-tab selection inside expanded set in Valuation Trail: 'OVERVIEW' | 'REQUESTS' | 'REPORTS' | 'QUERIES' | 'INVOICES' | 'AUDIT'
  const [expandedSetSubTab, setExpandedSetSubTab] = useState<
    Record<string, 'OVERVIEW' | 'REQUESTS' | 'REPORTS' | 'QUERIES' | 'INVOICES' | 'AUDIT'>
  >({});
  const [copiedSetRef, setCopiedSetRef] = useState<string | null>(null);

  const handleCopySetRef = (refNum: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(refNum);
      setCopiedSetRef(refNum);
      setTimeout(() => setCopiedSetRef(null), 2500);
    }
  };

  // Valuation Report Document Modal state for inspecting parked/submitted appraisal reports in the trail
  const [selectedReportVendor, setSelectedReportVendor] = useState<VendorAssignment | null>(null);
  const [isReportDocModalOpen, setIsReportDocModalOpen] = useState(false);

  const formatCurrency = (val?: number | null) => {
    if (val === undefined || val === null || isNaN(val)) return '₹0';
    return `₹${Math.round(val).toLocaleString('en-IN')}`;
  };

  // Compile all related initiations for this loan asset:
  // 1. Current application
  // 2. Linked parent / subsequent applications in memory
  // 3. Historical snapshots stored in application.previousInitiations
  const allInitiationCycles: InitiationCycleRow[] = useMemo(() => {
    const cycleMap = new Map<string, InitiationCycleRow>();

    const currentColls =
      application.collaterals && application.collaterals.length > 0
        ? application.collaterals
        : application.collateral
        ? [application.collateral]
        : [];
    const isCurrentReportAccepted =
      application.currentStage === 'ACCEPTED' ||
      application.currentStage === 'COMPLETED' ||
      application.currentStage === 'FINAL_ACCEPTANCE' ||
      Boolean((application as any).isReportAccepted);
    const currentDerived = deriveApplicationValuationStatus(
      currentColls,
      isCurrentReportAccepted,
      application.queries || []
    );
    const targetCol =
      currentColls.find((c) => c.collateralId === selectedCollateralId) ||
      selectedCollateral ||
      currentColls[0] ||
      { collateralId: application.collateralId || 'COL-001' };
    const currentColStatus = deriveCollateralValuationStatus(targetCol, isCurrentReportAccepted);

    const currentBunchName = formatBunchName(
      application.trancheNumber,
      application.requestType,
      application.initiationPurpose || application.reappraisalReason
    );

    const currentVendors =
      (targetCol?.assignedVendors && targetCol.assignedVendors.length > 0
        ? targetCol.assignedVendors
        : application.assignedVendors) || [];

    // Helper to evaluate if a valuation request cycle is closed or active.
    // Priority of Pending is High:
    // When all agency requests are closed, then only the cycle is marked as CLOSED.
    // Else if any agency request is pending, the cycle remains ACTIVE (Pending).
    const evaluateStatus = (
      stage?: string,
      los?: LosApplicationStatus,
      completedDate?: string,
      vendors?: VendorAssignment[]
    ): 'ACTIVE' | 'CLOSED' => {
      const activeVendors = (vendors || []).filter(
        (v) => v.vendorStatus !== 'Cancelled' && !(v as any).isCancelled
      );
      if (activeVendors.length > 0) {
        const hasAnyPending = activeVendors.some((v) => !isAgencyRequestClosed(v));
        if (hasAnyPending) {
          return 'ACTIVE';
        }
        return 'CLOSED';
      }

      if (
        los === 'Disbursed' ||
        stage === 'COMPLETED' ||
        stage === 'ACCEPTED' ||
        stage === 'FINAL_ACCEPTANCE'
      ) {
        return 'CLOSED';
      }
      if (completedDate && completedDate !== 'In Progress' && completedDate !== 'Pending') {
        return 'CLOSED';
      }
      return 'ACTIVE';
    };

    // 1. Add Current Application
    const isCurrentClosed = evaluateStatus(
      application.currentStage,
      application.losStatus,
      application.lastUpdatedAt,
      currentVendors
    );

    const currentAssessedFmv =
      targetCol?.financials?.fairMarketValue ||
      targetCol?.estimatedFmv ||
      currentVendors.find((v) => v.valuationAssessment?.fairMarketValue || v.fairMarketValue)?.valuationAssessment?.fairMarketValue ||
      currentVendors.find((v) => v.fairMarketValue)?.fairMarketValue ||
      application.collateral?.financials?.fairMarketValue;

    const currentAssessedRv =
      targetCol?.financials?.realizableValue ||
      currentVendors.find((v) => v.valuationAssessment?.realizableValue || v.realizableValue)?.valuationAssessment?.realizableValue ||
      currentVendors.find((v) => v.realizableValue)?.realizableValue ||
      application.collateral?.financials?.realizableValue ||
      (currentAssessedFmv ? Math.round(currentAssessedFmv * 0.9) : undefined);

    const currentSetRef =
      (application.previousInitiations &&
        application.previousInitiations.find((p) => p.id === application.id)?.requestSetRefNumber) ||
      (application.previousInitiations && application.previousInitiations[0]?.requestSetRefNumber) ||
      (isCurrentClosed === 'CLOSED'
        ? `SET-VTR-${(application.caseReferenceNumber || application.id).replace(/[^a-zA-Z0-9]/g, '').slice(-6)}-${(targetCol?.collateralId || 'COL001').replace(/[^a-zA-Z0-9]/g, '')}-01`
        : `SET-REQ-${(application.caseReferenceNumber || application.id).replace(/[^a-zA-Z0-9]/g, '').slice(-6)}-${(targetCol?.collateralId || 'COL001').replace(/[^a-zA-Z0-9]/g, '')}-01`);

    cycleMap.set(application.id, {
      id: application.id,
      requestSetRefNumber: currentSetRef,
      isCurrentApp: true,
      bunchName: currentBunchName,
      requestType: application.requestType || 'INITIAL',
      trancheNumber: currentBunchName,
      initiationPurpose:
        application.initiationPurpose ||
        application.reappraisalReason ||
        'Initial Valuation for Loan Sanction',
      reappraisalReason: application.reappraisalReason,
      constructionMilestone:
        application.constructionMilestone ||
        (application.requestType === 'INITIAL' || currentBunchName === 'Initial Sanction'
          ? 'Foundation and basement framing completed'
          : 'Ground + 3 Floors structural framing completed. Brickwork and electrical conduit work underway.'),
      trancheDisbursementAmount: application.trancheDisbursementAmount,
      caseReferenceNumber: application.caseReferenceNumber,
      statusCategory: isCurrentClosed,
      operationalStage: isCurrentClosed === 'CLOSED' ? 'Report Accepted & Sanctioned' : application.currentStage,
      losStatus: application.losStatus || (isCurrentClosed === 'CLOSED' ? 'Disbursed' : 'WIP'),
      slaStatus: application.slaStatus || 'WITHIN_SLA',
      derivedStatus: {
        label: isCurrentClosed === 'CLOSED' ? 'Accepted' : currentDerived.label,
        badgeClass: isCurrentClosed === 'CLOSED' ? 'bg-emerald-50 text-emerald-800 border-emerald-300' : currentDerived.badgeClass,
        dotColor: isCurrentClosed === 'CLOSED' ? 'bg-emerald-500' : currentDerived.dotColor,
      },
      collateralStatus: {
        label: isCurrentClosed === 'CLOSED' ? 'Valuation Accepted' : currentColStatus.label,
        badgeClass: isCurrentClosed === 'CLOSED' ? 'bg-emerald-50 text-emerald-800 border-emerald-300' : currentColStatus.badgeClass,
        dotColor: isCurrentClosed === 'CLOSED' ? 'bg-emerald-500' : currentColStatus.dotColor,
      },
      fairMarketValue: currentAssessedFmv,
      realizableValue: currentAssessedRv,
      governmentGuidanceValue: targetCol?.financials?.governmentGuidanceValue || application.collateral?.financials?.governmentGuidanceValue,
      distressValue: targetCol?.financials?.distressValue || application.collateral?.financials?.distressValue,
      ratePerSqFt: targetCol?.financials?.ratePerSqFt || application.collateral?.financials?.ratePerSqFt,
      builtUpAreaSqFt: targetCol?.builtUpAreaSqFt || application.collateral?.builtUpAreaSqFt,
      carpetAreaSqFt: targetCol?.carpetAreaSqFt || application.collateral?.carpetAreaSqFt,
      collateralId: targetCol?.collateralId || selectedCollateralId || application.collateralId || 'COL-001',
      propertyType: targetCol?.propertyType || application.collateral?.propertyType || 'Residential Apartment',
      propertyAddress: targetCol?.propertyAddress || application.collateral?.propertyAddress,
      initiatedDate: application.createdAt,
      completedDate: isCurrentClosed === 'CLOSED' ? application.lastUpdatedAt : undefined,
      tatHoursElapsed: application.tatHoursElapsed || 14,
      assignedVendors: currentVendors.map((asg, asgIdx) => ({
        assignmentId: asg.assignmentId,
        requestId: asg.requestId || getAssignmentRequestId(asg, application.id, asgIdx, application, targetCol),
        parentVendorId: asg.parentVendorId,
        agencyName: asg.agencyName || asg.vendorName,
        vendorName: asg.vendorName || asg.agencyName,
        valuerName: asg.valuerName,
        valuerContact: asg.valuerContact,
        valuerEmail: asg.valuerEmail,
        status: asg.vendorStatus || asg.status || 'Report Submitted',
        fairMarketValue: asg.valuationAssessment?.fairMarketValue || asg.fairMarketValue || currentAssessedFmv,
        realizableValue: asg.valuationAssessment?.realizableValue || asg.realizableValue || currentAssessedRv,
        reportRefNumber: asg.reportRefNumber,
        remarks: asg.valuationAssessment?.remarks || asg.remarks,
        vendorFee: asg.vendorFee,
        submissionDate: asg.valuationAssessment?.submittedAt || asg.submissionDate,
        inspectionDate: asg.inspectionDate,
        slaTargetHours: asg.slaTargetHours,
        valuationAssessment: asg.valuationAssessment,
        sitePhotos: asg.sitePhotos,
        isCancelled: asg.isCancelled,
        cancelledAt: asg.cancelledAt,
        cancelledBy: asg.cancelledBy,
        cancellationReason: asg.cancellationReason,
      })),
      queries: (application.queries || []).filter(
        (q) => !q.collateralId || q.collateralId === targetCol?.collateralId || q.collateralId === 'ALL'
      ),
      documents: (application.documents || []).filter(
        (d) => !d.collateralId || d.collateralId === targetCol?.collateralId || d.collateralId === 'ALL'
      ),
      auditLogs: application.auditLogs || [],
      invoices: (application.billingInvoices || []).map((inv) => ({
        invoiceId: inv.invoiceId,
        invoiceNumber: inv.invoiceNumber,
        vendorName: inv.vendorName,
        totalAmount: inv.totalAmount,
        baseFee: inv.baseFee,
        status: inv.status,
        initiationPurpose: inv.initiationPurpose,
      })),
      bankReviewRemarks: application.bankReviewRemarks,
      bankReviewer: application.bankReviewer,
      approvalDate: (application as any).approvalDate || (isCurrentClosed === 'CLOSED' ? application.lastUpdatedAt : undefined),
      approvedBy: application.bankReviewer,
      canNavigate: false, // Already on this record
    });

    // 2. Incorporate historical records from `application.previousInitiations` (Archived & Accepted)
    (application.previousInitiations || []).forEach((prev: PreviousInitiationRecord, prevIdx: number) => {
      const matchingAppInState = applications.find((a) => a.id === prev.id);
      const prevBunchName = formatBunchName(
        prev.trancheNumber || matchingAppInState?.trancheNumber,
        prev.requestType || matchingAppInState?.requestType,
        prev.initiationPurpose || matchingAppInState?.initiationPurpose
      );

      const fmv =
        prev.fairMarketValue ||
        prev.benchmarkValue ||
        matchingAppInState?.collateral?.financials?.fairMarketValue ||
        matchingAppInState?.collateral?.estimatedFmv ||
        matchingAppInState?.assignedVendors?.find((v) => v.valuationAssessment?.fairMarketValue || v.fairMarketValue)?.valuationAssessment?.fairMarketValue ||
        matchingAppInState?.assignedVendors?.find((v) => v.fairMarketValue)?.fairMarketValue;

      const rv =
        prev.realizableValue ||
        matchingAppInState?.collateral?.financials?.realizableValue ||
        matchingAppInState?.assignedVendors?.find((v) => v.valuationAssessment?.realizableValue || v.realizableValue)?.valuationAssessment?.realizableValue ||
        (fmv ? Math.round(fmv * 0.9) : undefined);

      const colId =
        prev.collateralId ||
        matchingAppInState?.collateralId ||
        application.collateralId ||
        selectedCollateralId ||
        'COL-001';

      const propType =
        prev.propertyType ||
        matchingAppInState?.collateral?.propertyType ||
        application.collateral?.propertyType ||
        'Residential Apartment';

      const propAddress =
        prev.propertyAddress ||
        matchingAppInState?.collateral?.propertyAddress ||
        application.collateral?.propertyAddress;

      const rawVendors =
        prev.assignedVendors && prev.assignedVendors.length > 0
          ? prev.assignedVendors
          : matchingAppInState?.assignedVendors || [];

      const cleanApp = (prev.caseReferenceNumber || prev.id).replace(/[^a-zA-Z0-9]/g, '');
      const cleanCol = colId.replace(/[^a-zA-Z0-9]/g, '');
      const prevSetRef =
        prev.requestSetRefNumber ||
        `SET-VTR-${cleanApp.slice(-6)}-${cleanCol}-${String(prevIdx + 1).padStart(2, '0')}`;

      const mergedVendors = rawVendors.map((vasg: any, vIdx: number) => ({
        assignmentId: vasg.assignmentId,
        requestId: getAssignmentRequestId(vasg, prev.id || application.id, vIdx, prev, { collateralId: colId }),
        parentVendorId: vasg.parentVendorId,
        agencyName: vasg.agencyName || vasg.vendorName || 'Empanelled Valuer Agency',
        vendorName: vasg.vendorName || vasg.agencyName,
        valuerName: vasg.valuerName,
        valuerContact: vasg.valuerContact,
        valuerEmail: vasg.valuerEmail,
        status: vasg.status || 'Report Submitted',
        fairMarketValue: vasg.fairMarketValue || vasg.valuationAssessment?.fairMarketValue || fmv,
        realizableValue: vasg.realizableValue || vasg.valuationAssessment?.realizableValue || rv,
        reportRefNumber: vasg.reportRefNumber,
        remarks: vasg.remarks || vasg.valuationAssessment?.remarks,
        vendorFee: vasg.vendorFee,
        submissionDate: vasg.submissionDate || vasg.valuationAssessment?.submittedAt || prev.completedDate,
        inspectionDate: vasg.inspectionDate,
        slaTargetHours: vasg.slaTargetHours,
        valuationAssessment: vasg.valuationAssessment,
        sitePhotos: vasg.sitePhotos,
        isCancelled: vasg.isCancelled,
        cancelledAt: vasg.cancelledAt,
        cancelledBy: vasg.cancelledBy,
        cancellationReason: vasg.cancellationReason,
      }));

      cycleMap.set(prev.id, {
        id: prev.id,
        requestSetRefNumber: prevSetRef,
        isCurrentApp: false,
        bunchName: prevBunchName,
        requestType: prev.requestType || matchingAppInState?.requestType || 'INITIAL',
        trancheNumber: prevBunchName,
        initiationPurpose:
          prev.initiationPurpose ||
          matchingAppInState?.initiationPurpose ||
          'Initial Valuation for Loan Sanction',
        reappraisalReason: prev.initiationPurpose || matchingAppInState?.reappraisalReason,
        constructionMilestone:
          prev.constructionMilestone ||
          matchingAppInState?.constructionMilestone ||
          'Foundation and basement framing completed',
        trancheDisbursementAmount: prev.trancheDisbursementAmount || matchingAppInState?.trancheDisbursementAmount,
        caseReferenceNumber: prev.caseReferenceNumber || matchingAppInState?.caseReferenceNumber,
        statusCategory: 'CLOSED', // Historical snapshots are accepted & closed
        operationalStage: 'Report Accepted & Sanctioned',
        losStatus: prev.losStatus || matchingAppInState?.losStatus || 'Disbursed',
        slaStatus: matchingAppInState?.slaStatus || 'WITHIN_SLA',
        derivedStatus: {
          label: 'Accepted',
          badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-300',
          dotColor: 'bg-emerald-500',
        },
        collateralStatus: {
          label: 'Valuation Accepted',
          badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-300',
          dotColor: 'bg-emerald-500',
        },
        fairMarketValue: fmv,
        realizableValue: rv,
        benchmarkValue: prev.benchmarkValue || fmv,
        governmentGuidanceValue:
          prev.governmentGuidanceValue ||
          matchingAppInState?.collateral?.financials?.governmentGuidanceValue ||
          application.collateral?.financials?.governmentGuidanceValue,
        distressValue:
          prev.distressValue ||
          matchingAppInState?.collateral?.financials?.distressValue ||
          application.collateral?.financials?.distressValue,
        ratePerSqFt:
          prev.ratePerSqFt ||
          matchingAppInState?.collateral?.financials?.ratePerSqFt ||
          application.collateral?.financials?.ratePerSqFt,
        builtUpAreaSqFt:
          prev.builtUpAreaSqFt ||
          matchingAppInState?.collateral?.builtUpAreaSqFt ||
          application.collateral?.builtUpAreaSqFt,
        carpetAreaSqFt:
          prev.carpetAreaSqFt ||
          matchingAppInState?.collateral?.carpetAreaSqFt ||
          application.collateral?.carpetAreaSqFt,
        collateralId: colId,
        propertyType: propType,
        propertyAddress: propAddress,
        initiatedDate: prev.initiatedDate || matchingAppInState?.createdAt || 'Prior Record',
        completedDate: prev.completedDate || matchingAppInState?.lastUpdatedAt || '2026-07-29 02:30 PM',
        tatHoursElapsed: prev.tatHoursElapsed || matchingAppInState?.tatHoursElapsed || 22,
        assignedVendors: mergedVendors,
        queries: prev.queries || matchingAppInState?.queries || [],
        documents: prev.documents || matchingAppInState?.documents || [],
        auditLogs: prev.auditLogs || matchingAppInState?.auditLogs || [],
        invoices: (prev.invoices || matchingAppInState?.billingInvoices || []).map((inv: any) => ({
          invoiceId: inv.invoiceId,
          invoiceNumber: inv.invoiceNumber,
          vendorName: inv.vendorName,
          totalAmount: inv.totalAmount,
          baseFee: inv.baseFee,
          status: inv.status,
          initiationPurpose: inv.initiationPurpose,
        })),
        bankReviewRemarks:
          prev.bankReviewRemarks ||
          matchingAppInState?.bankReviewRemarks ||
          'Valuation reviewed and accepted under Unique Set Reference. Parked in Valuation Trail.',
        bankReviewer:
          prev.bankReviewer ||
          matchingAppInState?.bankReviewer ||
          'Chief Credit Risk Approver',
        approvalDate: prev.approvalDate || prev.completedDate,
        approvedBy: prev.approvedBy || prev.bankReviewer,
        canNavigate: !!matchingAppInState,
      });
    });

    // 3. Discover related applications in `applications` (Peer tranches or linked parents)
    applications.forEach((otherApp) => {
      if (otherApp.id === application.id) return;
      if (cycleMap.has(otherApp.id)) return; // Already accurately set from previousInitiations!

      const isDirectSubsequent =
        application.subsequentInitiationIds?.includes(otherApp.id) ||
        otherApp.subsequentInitiationIds?.includes(application.id);
      const isParentChild =
        (application.sourceLosAppId && otherApp.id === application.sourceLosAppId) ||
        (otherApp.sourceLosAppId && otherApp.sourceLosAppId === application.id) ||
        (application.sourceLosAppId &&
          otherApp.sourceLosAppId &&
          application.sourceLosAppId === otherApp.sourceLosAppId);
      const isSameLoan =
        application.loan?.loanAppNo &&
        otherApp.loan?.loanAppNo &&
        application.loan.loanAppNo === otherApp.loan.loanAppNo;

      if (isDirectSubsequent || isParentChild || isSameLoan) {
        const otherColls =
          otherApp.collaterals && otherApp.collaterals.length > 0
            ? otherApp.collaterals
            : otherApp.collateral
            ? [otherApp.collateral]
            : [];
        const isOtherReportAccepted =
          otherApp.currentStage === 'ACCEPTED' ||
          otherApp.currentStage === 'COMPLETED' ||
          otherApp.currentStage === 'FINAL_ACCEPTANCE' ||
          Boolean((otherApp as any).isReportAccepted);
        const otherDerived = deriveApplicationValuationStatus(
          otherColls,
          isOtherReportAccepted,
          otherApp.queries || []
        );
        const otherTargetCol =
          otherColls.find((c) => c.collateralId === selectedCollateralId) ||
          otherColls[0] ||
          { collateralId: otherApp.collateralId || 'COL-001' };
        const otherColStatus = deriveCollateralValuationStatus(otherTargetCol, isOtherReportAccepted);

        const otherBunchName = formatBunchName(
          otherApp.trancheNumber,
          otherApp.requestType,
          otherApp.initiationPurpose || otherApp.reappraisalReason
        );

        const otherVendors =
          (otherTargetCol?.assignedVendors && otherTargetCol.assignedVendors.length > 0
            ? otherTargetCol.assignedVendors
            : otherApp.assignedVendors) || [];

        const otherStatus = evaluateStatus(
          otherApp.currentStage,
          otherApp.losStatus,
          otherApp.lastUpdatedAt,
          otherVendors
        );

        const otherFmv =
          otherTargetCol?.financials?.fairMarketValue ||
          otherTargetCol?.estimatedFmv ||
          otherVendors.find((v) => v.valuationAssessment?.fairMarketValue || v.fairMarketValue)?.valuationAssessment?.fairMarketValue ||
          otherVendors.find((v) => v.fairMarketValue)?.fairMarketValue ||
          otherApp.collateral?.financials?.fairMarketValue;

        const otherRv =
          otherTargetCol?.financials?.realizableValue ||
          otherVendors.find((v) => v.valuationAssessment?.realizableValue || v.realizableValue)?.valuationAssessment?.realizableValue ||
          otherVendors.find((v) => v.realizableValue)?.realizableValue ||
          otherApp.collateral?.financials?.realizableValue ||
          (otherFmv ? Math.round(otherFmv * 0.9) : undefined);

        const otherCleanApp = (otherApp.caseReferenceNumber || otherApp.id).replace(/[^a-zA-Z0-9]/g, '');
        const otherCleanCol = (otherTargetCol?.collateralId || 'COL001').replace(/[^a-zA-Z0-9]/g, '');
        const otherSetRef = `SET-VTR-${otherCleanApp.slice(-6)}-${otherCleanCol}-01`;

        cycleMap.set(otherApp.id, {
          id: otherApp.id,
          requestSetRefNumber: otherSetRef,
          isCurrentApp: false,
          bunchName: otherBunchName,
          requestType: otherApp.requestType || 'SUBSEQUENT',
          trancheNumber: otherBunchName,
          initiationPurpose:
            otherApp.initiationPurpose ||
            otherApp.reappraisalReason ||
            'Subsequent Valuation Mandate',
          reappraisalReason: otherApp.reappraisalReason,
          constructionMilestone:
            otherApp.constructionMilestone ||
            (otherBunchName === 'Initial Sanction'
              ? 'Foundation and basement framing completed'
              : 'Ground + 3 Floors structural framing completed. Brickwork and electrical conduit work underway.'),
          trancheDisbursementAmount: otherApp.trancheDisbursementAmount,
          caseReferenceNumber: otherApp.caseReferenceNumber,
          statusCategory: otherStatus,
          operationalStage: otherStatus === 'CLOSED' ? 'Report Accepted & Sanctioned' : otherApp.currentStage,
          losStatus: otherApp.losStatus || (otherStatus === 'CLOSED' ? 'Disbursed' : 'WIP'),
          slaStatus: otherApp.slaStatus || 'WITHIN_SLA',
          derivedStatus: {
            label: otherStatus === 'CLOSED' ? 'Accepted' : otherDerived.label,
            badgeClass: otherStatus === 'CLOSED' ? 'bg-emerald-50 text-emerald-800 border-emerald-300' : otherDerived.badgeClass,
            dotColor: otherStatus === 'CLOSED' ? 'bg-emerald-500' : otherDerived.dotColor,
          },
          collateralStatus: {
            label: otherStatus === 'CLOSED' ? 'Valuation Accepted' : otherColStatus.label,
            badgeClass: otherStatus === 'CLOSED' ? 'bg-emerald-50 text-emerald-800 border-emerald-300' : otherColStatus.badgeClass,
            dotColor: otherStatus === 'CLOSED' ? 'bg-emerald-500' : otherColStatus.dotColor,
          },
          fairMarketValue: otherFmv,
          realizableValue: otherRv,
          governmentGuidanceValue: otherTargetCol?.financials?.governmentGuidanceValue || otherApp.collateral?.financials?.governmentGuidanceValue,
          distressValue: otherTargetCol?.financials?.distressValue || otherApp.collateral?.financials?.distressValue,
          ratePerSqFt: otherTargetCol?.financials?.ratePerSqFt || otherApp.collateral?.financials?.ratePerSqFt,
          builtUpAreaSqFt: otherTargetCol?.builtUpAreaSqFt || otherApp.collateral?.builtUpAreaSqFt,
          carpetAreaSqFt: otherTargetCol?.carpetAreaSqFt || otherApp.collateral?.carpetAreaSqFt,
          collateralId: otherTargetCol?.collateralId || otherApp.collateralId || 'COL-001',
          propertyType: otherTargetCol?.propertyType || otherApp.collateral?.propertyType || 'Residential Apartment',
          propertyAddress: otherTargetCol?.propertyAddress || otherApp.collateral?.propertyAddress,
          initiatedDate: otherApp.createdAt,
          completedDate: otherStatus === 'CLOSED' ? otherApp.lastUpdatedAt : undefined,
          tatHoursElapsed: otherApp.tatHoursElapsed || 24,
          assignedVendors: otherVendors.map((asg, aIdx) => ({
            assignmentId: asg.assignmentId,
            requestId: asg.requestId || getAssignmentRequestId(asg, otherApp.id, aIdx, otherApp, otherTargetCol),
            parentVendorId: asg.parentVendorId,
            agencyName: asg.agencyName || asg.vendorName,
            vendorName: asg.vendorName || asg.agencyName,
            valuerName: asg.valuerName,
            valuerContact: asg.valuerContact,
            valuerEmail: asg.valuerEmail,
            status: asg.vendorStatus || asg.status || 'Report Submitted',
            fairMarketValue: asg.valuationAssessment?.fairMarketValue || asg.fairMarketValue || otherFmv,
            realizableValue: asg.valuationAssessment?.realizableValue || asg.realizableValue || otherRv,
            reportRefNumber: asg.reportRefNumber,
            remarks: asg.valuationAssessment?.remarks || asg.remarks,
            vendorFee: asg.vendorFee,
            submissionDate: asg.valuationAssessment?.submittedAt || asg.submissionDate,
            inspectionDate: asg.inspectionDate,
            slaTargetHours: asg.slaTargetHours,
            valuationAssessment: asg.valuationAssessment,
            sitePhotos: asg.sitePhotos,
            isCancelled: asg.isCancelled,
            cancelledAt: asg.cancelledAt,
            cancelledBy: asg.cancelledBy,
            cancellationReason: asg.cancellationReason,
          })),
          queries: (otherApp.queries || []).filter(
            (q) => !q.collateralId || q.collateralId === otherTargetCol?.collateralId || q.collateralId === 'ALL'
          ),
          documents: (otherApp.documents || []).filter(
            (d) => !d.collateralId || d.collateralId === otherTargetCol?.collateralId || d.collateralId === 'ALL'
          ),
          auditLogs: otherApp.auditLogs || [],
          invoices: (otherApp.billingInvoices || []).map((inv) => ({
            invoiceId: inv.invoiceId,
            invoiceNumber: inv.invoiceNumber,
            vendorName: inv.vendorName,
            totalAmount: inv.totalAmount,
            baseFee: inv.baseFee,
            status: inv.status,
            initiationPurpose: inv.initiationPurpose,
          })),
          bankReviewRemarks: otherApp.bankReviewRemarks,
          bankReviewer: otherApp.bankReviewer,
          approvalDate: (otherApp as any).approvalDate || (otherStatus === 'CLOSED' ? otherApp.lastUpdatedAt : undefined),
          approvedBy: otherApp.bankReviewer,
          canNavigate: true,
        });
      }
    });

    // Sort: Active first, then by initiated date or ID desc
    return Array.from(cycleMap.values()).sort((a, b) => {
      if (a.isCurrentApp) return -1;
      if (b.isCurrentApp) return 1;
      if (a.statusCategory === 'ACTIVE' && b.statusCategory === 'CLOSED') return -1;
      if (a.statusCategory === 'CLOSED' && b.statusCategory === 'ACTIVE') return 1;
      return b.id.localeCompare(a.id);
    });
  }, [application, applications, selectedCollateralId, selectedCollateral]);

  // Requirement 1: Valuation Trail must strictly contain the detail for respective selected collateral
  const collateralCycles = useMemo(() => {
    if (!selectedCollateralId) return allInitiationCycles;
    return allInitiationCycles.filter((row) => {
      if (row.collateralId) {
        return row.collateralId === selectedCollateralId;
      }
      return selectedCollateralId === 'COL-001' || selectedCollateralId === application.collateralId;
    });
  }, [allInitiationCycles, selectedCollateralId, application.collateralId]);

  // Compute metrics based strictly on selected collateral
  const activeCount = useMemo(
    () => collateralCycles.filter((c) => c.statusCategory === 'ACTIVE').length,
    [collateralCycles]
  );
  const closedCount = useMemo(
    () => collateralCycles.filter((c) => c.statusCategory === 'CLOSED').length,
    [collateralCycles]
  );
  const totalCount = collateralCycles.length;

  // Filtered rows for selected collateral
  const filteredRows = useMemo(() => {
    return collateralCycles.filter((row) => {
      // 1. Status Filter
      if (statusFilter === 'ACTIVE' && row.statusCategory !== 'ACTIVE') return false;
      if (statusFilter === 'CLOSED' && row.statusCategory !== 'CLOSED') return false;

      // 2. Text Search Query
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchesId = row.id.toLowerCase().includes(query);
        const matchesBunch = (row.bunchName || '').toLowerCase().includes(query);
        const matchesTranche = row.trancheNumber.toLowerCase().includes(query);
        const matchesPurpose = row.initiationPurpose.toLowerCase().includes(query);
        const matchesStage = row.operationalStage.toLowerCase().includes(query);
        const matchesLos = (row.losStatus || '').toLowerCase().includes(query);
        const matchesVendor = row.assignedVendors.some(
          (v) =>
            (v.agencyName || '').toLowerCase().includes(query) ||
            (v.valuerName || '').toLowerCase().includes(query)
        );
        const matchesMilestone = (row.constructionMilestone || '').toLowerCase().includes(query);

        return (
          matchesId ||
          matchesBunch ||
          matchesTranche ||
          matchesPurpose ||
          matchesStage ||
          matchesLos ||
          matchesVendor ||
          matchesMilestone
        );
      }
      return true;
    });
  }, [collateralCycles, statusFilter, searchQuery]);

  return (
    <div className="p-5 space-y-5">
      {/* 1. HEADER & TOP BANNER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-700 flex items-center justify-center shrink-0">
              <RefreshCw className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <span>Valuation Trail & Reappraisal Cycles</span>
                </h3>
                <span className="text-[11px] font-mono font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded-full">
                  {totalCount} Cycle{totalCount === 1 ? '' : 's'}
                </span>
                <span className="text-[11px] font-mono font-bold text-purple-700 bg-purple-50 border border-purple-200 px-2.5 py-0.5 rounded-full">
                  Security: {selectedCollateral?.collateralNumber || selectedCollateralId || 'COL-001'}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Valuation history, progressive construction tranches, and statutory reviews strictly for this collateral security.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">


          {totalCount > 1 && (
            <button
              type="button"
              id="btn-compare-subsequent-cycles"
              onClick={() => setShowComparisonModal(true)}
              className="px-3 py-1.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-semibold text-xs rounded-lg inline-flex items-center gap-1.5 cursor-pointer shadow-2xs transition-colors"
            >
              <Scale className="w-3.5 h-3.5 text-blue-600" />
              <span>Compare Cycles</span>
            </button>
          )}

          <button
            type="button"
            id="btn-initiate-subsequent-request-header"
            onClick={onOpenInitiateReappraisalModal}
            className="px-3.5 py-1.5 font-bold text-xs rounded-lg inline-flex items-center gap-1.5 shadow-xs transition-colors bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer"
            title="Initiate Subsequent Valuation Request"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>+ Initiate Subsequent Valuation</span>
          </button>
        </div>
      </div>

      {/* 2. STATS OVERVIEW CARDS */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {/* Total Cycles */}
        <div className="bg-slate-50/80 border border-slate-200 rounded-xl p-3.5 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-slate-500 text-xs font-medium">Total Initiations</span>
            <Layers className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-xl font-bold text-slate-900">{totalCount}</div>
          <div className="text-[11px] text-slate-500 flex items-center gap-1">
            <span>Linked to Loan No:</span>
            <span className="font-mono font-bold text-slate-700">
              {application.loan?.loanAppNo || application.id}
            </span>
          </div>
        </div>

        {/* Active Requests */}
        <div className="bg-emerald-50/50 border border-emerald-200 rounded-xl p-3.5 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-emerald-800 text-xs font-bold">Active Requests</span>
            <span className="flex h-2 w-2 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
          </div>
          <div className="text-xl font-bold text-emerald-700">{activeCount}</div>
          <div className="text-[11px] text-emerald-600 font-medium">
            In progress / site appraisal underway
          </div>
        </div>

        {/* Parked Reports (Requirement 3.2: Report accepted once will be parked in Valuation Trail) */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-slate-600 text-xs font-semibold">Parked Reports</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-xl font-bold text-slate-700">{closedCount}</div>
          <div className="text-[11px] text-slate-400 font-medium">
            Accepted reports parked in Valuation Trail
          </div>
        </div>

        {/* Latest Assessed Valuation */}
        <div className="bg-indigo-50/50 border border-indigo-200 rounded-xl p-3.5 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-indigo-800 text-xs font-semibold">Current Assessed MV</span>
            <Scale className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-xl font-bold text-indigo-900">
            {formatCurrency(
              application.collateral?.financials?.fairMarketValue ||
                application.collateral?.estimatedFmv
            )}
          </div>
          <div className="text-[11px] text-indigo-600">
            Current cycle: {application.trancheNumber || 'Tranche #2'}
          </div>
        </div>
      </div>

      {/* 3. FILTER CONTROLS & SEARCH BAR */}
      <div className="bg-slate-50/70 border border-slate-200 rounded-xl p-3 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        {/* Tab-Style Segmented Buttons for Active & Closed Status */}
        <div className="flex items-center gap-1 bg-white p-1 rounded-lg border border-slate-200 shadow-2xs">
          <button
            type="button"
            id="subsequent-filter-all"
            onClick={() => setStatusFilter('ALL')}
            className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              statusFilter === 'ALL'
                ? 'bg-indigo-600 text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <span>All Cycles</span>
            <span
              className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono font-bold ${
                statusFilter === 'ALL'
                  ? 'bg-indigo-700 text-white'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {totalCount}
            </span>
          </button>

          <button
            type="button"
            id="subsequent-filter-active"
            onClick={() => setStatusFilter('ACTIVE')}
            className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              statusFilter === 'ACTIVE'
                ? 'bg-emerald-600 text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
            <span>Active Cycles</span>
            <span
              className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono font-bold ${
                statusFilter === 'ACTIVE'
                  ? 'bg-emerald-700 text-white'
                  : 'bg-emerald-100 text-emerald-800'
              }`}
            >
              {activeCount}
            </span>
          </button>

          <button
            type="button"
            id="subsequent-filter-closed"
            onClick={() => setStatusFilter('CLOSED')}
            className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              statusFilter === 'CLOSED'
                ? 'bg-slate-700 text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Check className="w-3 h-3" />
            <span>Archived Baseline</span>
            <span
              className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono font-bold ${
                statusFilter === 'CLOSED'
                  ? 'bg-slate-800 text-white'
                  : 'bg-slate-200 text-slate-700'
              }`}
            >
              {closedCount}
            </span>
          </button>
        </div>

        {/* Search Input */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            id="subsequent-search-input"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by Request ID, cycle, purpose, or valuer agency..."
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-indigo-500 placeholder-slate-400 text-slate-800 transition-colors shadow-2xs"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs font-bold cursor-pointer"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* 4. VALUATION TRAIL TABULAR GRID (Requirement 1: Display in Tabular Grid Only) */}
      {filteredRows.length > 0 ? (
        <div className="overflow-x-auto border border-slate-200 rounded-xl bg-white shadow-2xs">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-700 font-bold border-b border-slate-200">
              <tr>
                <th className="p-3">Valuation Cycle / Phase</th>
                <th className="p-3">Security & Purpose</th>
                <th className="p-3">Cycle Status</th>
                <th className="p-3">Assigned Valuer(s)</th>
                <th className="p-3">Assessed Valuation</th>
                <th className="p-3">Dates & TAT</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRows.map((row) => {
                const isActive = row.statusCategory === 'ACTIVE';
                const isExpanded = expandedRowId === row.id;

                return (
                  <React.Fragment key={row.id}>
                    <tr
                      className={`transition-colors ${
                        row.isCurrentApp
                          ? 'bg-indigo-50/30 hover:bg-indigo-50/50'
                          : 'hover:bg-slate-50/70'
                      }`}
                    >
                      {/* 1. Valuation Request Bunch & Unique Reference Number */}
                      <td className="p-3">
                        <div className="space-y-1.5">
                          {/* Unique Reference Number for Set of Requests */}
                          <div className="flex items-center gap-1 flex-wrap">
                            <span
                              className="px-2 py-0.5 rounded font-mono font-bold text-[10px] bg-slate-900 text-white shadow-2xs inline-flex items-center gap-1 tracking-tight"
                              title={`Unique Reference Number assigned by Valuation Trail: ${row.requestSetRefNumber || `SET-${row.id}`}`}
                            >
                              <Hash className="w-2.5 h-2.5 text-indigo-400 shrink-0" />
                              <span>{row.requestSetRefNumber || `SET-${row.id}`}</span>
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span
                              className={`px-2 py-0.5 rounded-md text-[11px] font-bold inline-flex items-center gap-1 shadow-2xs border ${
                                row.bunchName === 'Initial Sanction'
                                  ? 'bg-blue-50 text-blue-800 border-blue-200'
                                  : row.bunchName.startsWith('Subsequent')
                                  ? 'bg-purple-50 text-purple-800 border-purple-200'
                                  : row.bunchName.startsWith('NPA')
                                  ? 'bg-rose-50 text-rose-800 border-rose-200'
                                  : 'bg-amber-50 text-amber-800 border-amber-200'
                              }`}
                            >
                              <Tag className="w-3 h-3 shrink-0" />
                              <span>{row.bunchName}</span>
                            </span>
                            {row.isCurrentApp && (
                              <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-indigo-100 text-indigo-800 border border-indigo-200">
                                Current
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] font-mono font-medium text-slate-700">
                            App ID: {row.id}
                          </div>
                          {row.caseReferenceNumber && (
                            <div className="text-[10px] font-mono text-slate-400 truncate max-w-[140px]">
                              Case: {row.caseReferenceNumber}
                            </div>
                          )}
                        </div>
                      </td>

                      {/* 2. Collateral, Purpose & Stage of Construction */}
                      <td className="p-3">
                        <div className="space-y-1.5 max-w-sm">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-bold text-slate-800 text-xs">
                              {row.initiationPurpose}
                            </span>
                            {row.collateralId && (
                              <span className="text-[10px] font-mono text-purple-700 bg-purple-50 px-1.5 py-0.2 rounded border border-purple-200">
                                {row.collateralId}
                              </span>
                            )}
                          </div>

                          {/* Stage of Construction Details */}
                          <div className="p-2 rounded-lg bg-blue-50/70 border border-blue-100 text-slate-700 space-y-0.5">
                            <div className="flex items-center gap-1 text-[11px] font-bold text-blue-900">
                              <Building2 className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                              <span>Stage of Construction:</span>
                            </div>
                            <div className="text-[11px] text-slate-700 font-medium pl-4.5">
                              {row.constructionMilestone || (
                                <span className="text-slate-400 italic">
                                  Initial loan sanction appraisal (Pre-construction)
                                </span>
                              )}
                            </div>
                          </div>

                          {row.propertyType && (
                            <div className="text-[10px] text-slate-500 truncate">
                              Security: <span className="text-slate-700 font-medium">{row.propertyType}</span>
                              {row.propertyAddress ? ` • ${row.propertyAddress.slice(0, 30)}...` : ''}
                            </div>
                          )}
                        </div>
                      </td>

                      {/* 3. Cycle Status (Post-Valuation acceptance cycle status visible in valuation trail) */}
                      <td className="p-3 whitespace-nowrap">
                        <div className="space-y-1">
                          {isActive ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                              <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></span>
                              <span>Active Mandate</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-300">
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                              <span>Valuation Accepted</span>
                            </span>
                          )}
                          <div className="text-[10px] text-slate-500 flex items-center gap-1 mt-0.5">
                            <span className={isActive ? 'text-slate-600 font-medium' : 'text-emerald-700 font-semibold'}>
                              {isActive ? row.operationalStage.replace(/_/g, ' ') : 'Archived Baseline'}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* 4. Assigned Valuer(s) */}
                      <td className="p-3">
                        {row.assignedVendors && row.assignedVendors.length > 0 ? (
                          <div className="space-y-1 max-w-xs">
                            {row.assignedVendors.slice(0, 2).map((vasg, vIdx) => (
                              <div
                                key={vIdx}
                                className="flex items-center gap-1.5 text-slate-700 text-xs truncate"
                              >
                                <Building2 className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                                <span className="font-medium truncate">
                                  {vasg.agencyName || vasg.vendorName}
                                </span>
                                {vasg.valuerName && (
                                  <span className="text-[10px] text-slate-400 shrink-0">
                                    ({vasg.valuerName})
                                  </span>
                                )}
                              </div>
                            ))}
                            {row.assignedVendors.length > 2 && (
                              <div className="text-[10px] text-indigo-600 font-semibold">
                                +{row.assignedVendors.length - 2} more agency
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400 text-xs italic">
                            Pending Valuer Assignment
                          </span>
                        )}
                      </td>

                      {/* 5. Assessed Valuation */}
                      <td className="p-3 whitespace-nowrap">
                        <div className="space-y-1">
                          <span className="px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold text-[11px] inline-flex items-center gap-1 shadow-2xs">
                            <Scale className="w-3 h-3 text-emerald-600" />
                            <span>
                              MV: {row.fairMarketValue ? formatCurrency(row.fairMarketValue) : 'In Progress'}
                            </span>
                          </span>

                          {row.realizableValue && (
                            <div className="text-[10px] text-slate-600">
                              RV: <strong className="font-medium text-slate-800">{formatCurrency(row.realizableValue)}</strong>
                            </div>
                          )}

                          {row.trancheDisbursementAmount && (
                            <span className="px-1.5 py-0.2 rounded text-[10px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-100 block max-w-fit">
                              Tranche: ₹{row.trancheDisbursementAmount.toLocaleString('en-IN')}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* 6. Dates & Timeline */}
                      <td className="p-3 whitespace-nowrap">
                        <div className="space-y-0.5 text-[11px]">
                          <div className="text-slate-700">
                            <span className="text-slate-400">Initiated:</span>{' '}
                            {row.initiatedDate}
                          </div>
                          <div className="text-slate-500">
                            <span className="text-slate-400">Completed:</span>{' '}
                            {row.completedDate || (isActive ? 'In Progress' : 'Closed')}
                          </div>
                          {row.tatHoursElapsed !== undefined && (
                            <div className="text-indigo-700 font-semibold flex items-center gap-1 text-[10px]">
                              <Clock className="w-3 h-3 text-indigo-500 shrink-0" />
                              <span>TAT: {row.tatHoursElapsed}h {row.slaStatus === 'WITHIN_SLA' ? '(Within SLA)' : ''}</span>
                            </div>
                          )}
                        </div>
                      </td>

                      {/* 7. Actions */}
                      <td className="p-3 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Requirement 3.2: View Document Report */}
                          {(row.statusCategory === 'CLOSED' || row.operationalStage === 'ACCEPTED' || row.fairMarketValue) && (
                            <button
                              type="button"
                              onClick={() => {
                                const firstVendor = row.assignedVendors?.[0];
                                const asg: VendorAssignment = ({
                                  assignmentId: `ASG-${row.id || 'CYC'}-${firstVendor?.parentVendorId || 'PVEN'}-01`,
                                  requestId: getAssignmentRequestId(firstVendor, row?.id || application.id, 0, row, { collateralId: application.collateralId || application.collateral?.collateralId }),
                                  parentVendorId: firstVendor?.parentVendorId || 'PVEN-CBRE-01',
                                  agencyName: firstVendor?.agencyName || firstVendor?.vendorName || 'Empanelled Valuer Agency',
                                  vendorName: firstVendor?.vendorName || firstVendor?.agencyName || 'Valuation Agency',
                                  valuerName: firstVendor?.valuerName || 'Lead Appraiser',
                                  vendorStatus: (firstVendor?.status as any) || 'Report Submitted',
                                  fairMarketValue: firstVendor?.fairMarketValue || row.fairMarketValue,
                                  realizableValue: firstVendor?.realizableValue || row.realizableValue,
                                  reportRefNumber: firstVendor?.reportRefNumber || (row?.id ? `RPT-PARKED-${row.id.slice(-4)}` : 'RPT-PARKED-001'),
                                  remarks: firstVendor?.remarks,
                                  valuationAssessment: {
                                    fairMarketValue: firstVendor?.fairMarketValue || row.fairMarketValue || 8500000,
                                    realizableValue: firstVendor?.realizableValue || row.realizableValue || Math.round((row.fairMarketValue || 8500000) * 0.9),
                                    governmentGuidanceValue: row.governmentGuidanceValue || Math.round((row.fairMarketValue || 8500000) * 0.75),
                                    distressValue: row.distressValue || Math.round((row.fairMarketValue || 8500000) * 0.78),
                                    ratePerSqFt: row.ratePerSqFt || 5800,
                                    builtUpAreaSqFt: row.builtUpAreaSqFt || 1450,
                                    carpetAreaSqFt: row.carpetAreaSqFt || 1200,
                                    ageOfBuildingYears: 4,
                                    residualLifeYears: 56,
                                    boundariesCheck: 'Boundaries verified with title deed',
                                    physicalInspectionRemarks: 'Physical ground inspection completed. Sound structural foundation and clear approach road.',
                                    deviationRemarks: 'No major structural or municipal deviations noted.',
                                    remarks: firstVendor?.remarks || 'Valuation report accepted and parked in Valuation Trail',
                                    submittedAt: firstVendor?.submissionDate || row.completedDate || row.initiatedDate,
                                  },
                                } as any);
                                setSelectedReportVendor(asg);
                                setIsReportDocModalOpen(true);
                              }}
                              className="px-2 py-1 bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 rounded-md text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition-colors shadow-2xs"
                              title="View Document Report"
                            >
                              <FileText className="w-3 h-3" />
                              <span>Report</span>
                            </button>
                          )}

                          {/* Navigate button if it's another application */}
                          {row.canNavigate && onSelectApplication && (
                            <button
                              type="button"
                              onClick={() => onSelectApplication(row.id)}
                              className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-md text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition-colors shadow-2xs"
                              title={`Open ${row.id}`}
                            >
                              <span>Open</span>
                              <ArrowUpRight className="w-3 h-3" />
                            </button>
                          )}

                          {/* Expand details toggle */}
                          <button
                            type="button"
                            onClick={() => setExpandedRowId(isExpanded ? null : row.id)}
                            className={`px-2 py-1 rounded-md text-xs font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors border ${
                              isExpanded
                                ? 'bg-slate-200 text-slate-800 border-slate-300'
                                : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-200 shadow-2xs'
                            }`}
                          >
                            <span>{isExpanded ? 'Hide' : 'Details'}</span>
                            {isExpanded ? (
                              <ChevronUp className="w-3 h-3" />
                            ) : (
                              <ChevronDown className="w-3 h-3" />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>

                    {/* EXPANDED ROW DETAILS: COMPLETE SET TRANSACTION ACCESS HUB */}
                    {isExpanded && (
                      <tr className="bg-slate-50/90 border-b border-slate-200">
                        <td colSpan={7} className="p-4 space-y-3.5">
                          {(() => {
                            const currentSubTab = expandedSetSubTab[row.id] || 'REQUESTS';
                            const setRef = row.requestSetRefNumber || `SET-${row.id}`;
                            const isSetCopied = copiedSetRef === setRef;
                            const submittedVendors = row.assignedVendors.filter(
                              (v) => v.status === 'Report Submitted' || Boolean(v.fairMarketValue) || Boolean(v.reportRefNumber)
                            );
                            const setQueries = row.queries || [];
                            const setInvoices = row.invoices || [];
                            const setAuditLogs = row.auditLogs || [];

                            return (
                              <div className="bg-white rounded-xl border-2 border-indigo-100 p-4 space-y-4 shadow-sm">
                                {/* Set Reference & Header Banner */}
                                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-slate-200">
                                  <div className="space-y-1.5">
                                    <div className="flex items-center gap-2 flex-wrap">
                                      <div className="flex items-center gap-1.5 bg-slate-900 text-white px-3 py-1 rounded-lg font-mono font-bold text-xs shadow-2xs">
                                        <Hash className="w-3.5 h-3.5 text-indigo-400" />
                                        <span>Set Ref: {setRef}</span>
                                        <button
                                          type="button"
                                          onClick={() => handleCopySetRef(setRef)}
                                          className="ml-1.5 p-0.5 hover:bg-slate-800 rounded text-slate-300 hover:text-white transition-colors cursor-pointer"
                                          title="Copy Set Reference Number"
                                        >
                                          {isSetCopied ? (
                                            <CheckCheck className="w-3.5 h-3.5 text-emerald-400" />
                                          ) : (
                                            <Copy className="w-3.5 h-3.5" />
                                          )}
                                        </button>
                                      </div>

                                      <span
                                        className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                                          isActive
                                            ? 'bg-blue-50 text-blue-700 border-blue-200'
                                            : 'bg-emerald-50 text-emerald-800 border-emerald-300'
                                        }`}
                                      >
                                        {isActive ? 'ACTIVE REQUEST SET' : 'ARCHIVED IN VALUATION TRAIL'}
                                      </span>

                                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200 font-mono">
                                        Security: {row.collateralId || 'COL-001'}
                                      </span>

                                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
                                        Phase: {row.bunchName}
                                      </span>
                                    </div>

                                    <div className="text-xs text-slate-600 flex items-center gap-2 flex-wrap pt-0.5">
                                      <span>
                                        Initiated: <strong>{row.initiatedDate}</strong>
                                      </span>
                                      <span>•</span>
                                      <span>
                                        Completed / Approved: <strong>{row.completedDate || (isActive ? 'In Progress' : 'Closed')}</strong>
                                      </span>
                                      {row.bankReviewer && (
                                        <>
                                          <span>•</span>
                                          <span>
                                            Approver: <strong className="text-slate-800">{row.bankReviewer}</strong>
                                          </span>
                                        </>
                                      )}
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-2 shrink-0">
                                    {row.canNavigate && onSelectApplication && (
                                      <button
                                        type="button"
                                        onClick={() => onSelectApplication(row.id)}
                                        className="text-xs font-bold text-indigo-600 hover:text-indigo-800 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 border border-indigo-200 cursor-pointer hover:bg-indigo-100 transition-colors"
                                      >
                                        <span>View Application Record</span>
                                        <ExternalLink className="w-3 h-3" />
                                      </button>
                                    )}
                                  </div>
                                </div>

                                {/* Interactive Sub-Navigation Tabs: All transactions can be accessed under this set */}
                                <div className="flex items-center gap-1.5 border-b border-slate-200 pb-2 overflow-x-auto">
                                  <button
                                    type="button"
                                    onClick={() => setExpandedSetSubTab((prev) => ({ ...prev, [row.id]: 'REQUESTS' }))}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                                      currentSubTab === 'REQUESTS'
                                        ? 'bg-indigo-600 text-white shadow-xs'
                                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                    }`}
                                  >
                                    <Route className="w-3.5 h-3.5" />
                                    <span>Agency Mandates ({row.assignedVendors.length})</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => setExpandedSetSubTab((prev) => ({ ...prev, [row.id]: 'REPORTS' }))}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                                      currentSubTab === 'REPORTS'
                                        ? 'bg-purple-600 text-white shadow-xs'
                                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                    }`}
                                  >
                                    <FileText className="w-3.5 h-3.5" />
                                    <span>Valuation Reports ({submittedVendors.length})</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => setExpandedSetSubTab((prev) => ({ ...prev, [row.id]: 'QUERIES' }))}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                                      currentSubTab === 'QUERIES'
                                        ? 'bg-amber-600 text-white shadow-xs'
                                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                    }`}
                                  >
                                    <MessageSquare className="w-3.5 h-3.5" />
                                    <span>Queries & Clarifications ({setQueries.length})</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => setExpandedSetSubTab((prev) => ({ ...prev, [row.id]: 'INVOICES' }))}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                                      currentSubTab === 'INVOICES'
                                        ? 'bg-emerald-600 text-white shadow-xs'
                                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                    }`}
                                  >
                                    <Receipt className="w-3.5 h-3.5" />
                                    <span>Billing Invoices ({setInvoices.length})</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => setExpandedSetSubTab((prev) => ({ ...prev, [row.id]: 'AUDIT' }))}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                                      currentSubTab === 'AUDIT'
                                        ? 'bg-slate-800 text-white shadow-xs'
                                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                    }`}
                                  >
                                    <History className="w-3.5 h-3.5" />
                                    <span>Audit Trail ({setAuditLogs.length})</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => setExpandedSetSubTab((prev) => ({ ...prev, [row.id]: 'OVERVIEW' }))}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                                      currentSubTab === 'OVERVIEW'
                                        ? 'bg-blue-600 text-white shadow-xs'
                                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                    }`}
                                  >
                                    <Scale className="w-3.5 h-3.5" />
                                    <span>Set Summary & Financials</span>
                                  </button>
                                </div>

                                {/* SUB-TAB 1: AGENCY MANDATES & REQUESTS */}
                                {currentSubTab === 'REQUESTS' && (
                                  <div className="space-y-3">
                                    <div className="flex items-center justify-between">
                                      <h6 className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                                        <Users className="w-4 h-4 text-indigo-600" />
                                        <span>Agency Requests in this Set ({row.assignedVendors.length})</span>
                                      </h6>
                                      <span className="text-[11px] text-slate-500 font-medium">
                                        All individual requests dispatched, surveyed, or cancelled under this set
                                      </span>
                                    </div>

                                    {row.assignedVendors.length > 0 ? (
                                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                        {row.assignedVendors.map((vasg, idx) => {
                                          const isCancelled = vasg.isCancelled || vasg.status === 'Cancelled';
                                          const isSubmitted = vasg.status === 'Report Submitted' || Boolean(vasg.fairMarketValue);

                                          return (
                                            <div
                                              key={idx}
                                              className={`p-3.5 rounded-xl border transition-all text-xs space-y-2.5 ${
                                                isCancelled
                                                  ? 'bg-rose-50/50 border-rose-200 text-rose-950'
                                                  : isSubmitted
                                                  ? 'bg-slate-50/70 border-slate-200 hover:border-indigo-200'
                                                  : 'bg-blue-50/40 border-blue-200'
                                              }`}
                                            >
                                              <div className="flex items-start justify-between gap-2">
                                                <div className="space-y-1">
                                                  <div className="flex items-center gap-1.5 flex-wrap">
                                                    <span className="font-mono font-bold text-[11px] px-2 py-0.5 rounded bg-sky-100 text-sky-900 border border-sky-300 inline-flex items-center gap-1">
                                                      <Route className="w-3 h-3 text-sky-700" />
                                                      <span>{getAssignmentRequestId(vasg, row.id || application.id, idx, row, { collateralId: application.collateralId || application.collateral?.collateralId })}</span>
                                                    </span>
                                                    <span
                                                      className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                                                        isCancelled
                                                          ? 'bg-rose-100 text-rose-800 border-rose-300'
                                                          : isSubmitted
                                                          ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                                                          : 'bg-amber-50 text-amber-800 border-amber-300'
                                                      }`}
                                                    >
                                                      {vasg.status || 'Assigned'}
                                                    </span>
                                                  </div>
                                                  <div className="font-bold text-slate-900 text-sm">
                                                    {vasg.agencyName || vasg.vendorName}
                                                  </div>
                                                </div>

                                                {/* Action Button: View Valuation Report */}
                                                {(isSubmitted || vasg.fairMarketValue) && (
                                                  <button
                                                    type="button"
                                                    onClick={() => {
                                                      const asg: VendorAssignment = ({
                                                        assignmentId: vasg.assignmentId || `ASG-${row.id}-${vasg.parentVendorId || 'PVEN'}-${idx + 1}`,
                                                        requestId: getAssignmentRequestId(vasg, row.id || application.id, idx, row, { collateralId: application.collateralId || application.collateral?.collateralId }),
                                                        parentVendorId: vasg.parentVendorId || 'PVEN-CBRE-01',
                                                        agencyName: vasg.agencyName || vasg.vendorName || 'Empanelled Valuer Agency',
                                                        vendorName: vasg.vendorName || vasg.agencyName || 'Valuation Agency',
                                                        valuerName: vasg.valuerName || 'Lead Appraiser',
                                                        valuerContact: vasg.valuerContact || '+91 98451 22334',
                                                        valuerEmail: vasg.valuerEmail || 'valuer@agency.com',
                                                        vendorStatus: (vasg.status as any) || 'Report Submitted',
                                                        fairMarketValue: vasg.fairMarketValue || row.fairMarketValue,
                                                        realizableValue: vasg.realizableValue || row.realizableValue,
                                                        reportRefNumber: vasg.reportRefNumber || `RPT-SET-${row.id.slice(-4)}-${idx + 1}`,
                                                        remarks: vasg.remarks,
                                                        valuationAssessment: vasg.valuationAssessment || {
                                                          fairMarketValue: vasg.fairMarketValue || row.fairMarketValue || 8500000,
                                                          realizableValue: vasg.realizableValue || row.realizableValue || Math.round((row.fairMarketValue || 8500000) * 0.9),
                                                          governmentGuidanceValue: row.governmentGuidanceValue || Math.round((row.fairMarketValue || 8500000) * 0.75),
                                                          distressValue: row.distressValue || Math.round((row.fairMarketValue || 8500000) * 0.78),
                                                          ratePerSqFt: row.ratePerSqFt || 5800,
                                                          builtUpAreaSqFt: row.builtUpAreaSqFt || 1450,
                                                          carpetAreaSqFt: row.carpetAreaSqFt || 1200,
                                                          ageOfBuildingYears: 4,
                                                          residualLifeYears: 56,
                                                          boundariesCheck: 'Boundaries verified with registered title deed schedule',
                                                          physicalInspectionRemarks: 'Physical ground inspection completed. Sound structural foundation and clear approach road.',
                                                          deviationRemarks: 'No major structural or municipal deviations noted.',
                                                          remarks: vasg.remarks || 'Valuation report accepted and parked in Valuation Trail',
                                                          submittedAt: vasg.submissionDate || row.completedDate || row.initiatedDate,
                                                        },
                                                      } as any);
                                                      setSelectedReportVendor(asg);
                                                      setIsReportDocModalOpen(true);
                                                    }}
                                                    className="px-2.5 py-1 bg-purple-600 hover:bg-purple-700 text-white rounded-md text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition-colors shadow-2xs shrink-0"
                                                    title="View Full Valuation Report"
                                                  >
                                                    <FileText className="w-3.5 h-3.5" />
                                                    <span>View Report</span>
                                                  </button>
                                                )}
                                              </div>

                                              <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600 bg-white/80 p-2.5 rounded-lg border border-slate-200">
                                                <div>
                                                  <span className="text-slate-400">Valuer:</span>{' '}
                                                  <strong className="text-slate-800">{vasg.valuerName || 'Lead Valuer'}</strong>
                                                </div>
                                                <div>
                                                  <span className="text-slate-400">Fee:</span>{' '}
                                                  <strong className="text-slate-800">₹{(vasg.vendorFee || 7500).toLocaleString('en-IN')}</strong>
                                                </div>
                                                <div>
                                                  <span className="text-slate-400">Inspection:</span>{' '}
                                                  <strong className="text-slate-800">{vasg.inspectionDate || 'Slot Fixed'}</strong>
                                                </div>
                                                <div>
                                                  <span className="text-slate-400">SLA Target:</span>{' '}
                                                  <strong className="text-slate-800">{vasg.slaTargetHours || 24}h</strong>
                                                </div>
                                              </div>

                                              {/* Values if submitted */}
                                              {(vasg.fairMarketValue || vasg.realizableValue) && (
                                                <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-200 font-mono">
                                                  <span>
                                                    FMV: <strong className="text-slate-900">{formatCurrency(vasg.fairMarketValue)}</strong>
                                                  </span>
                                                  {vasg.realizableValue && (
                                                    <span>
                                                      RV: <strong className="text-emerald-700">{formatCurrency(vasg.realizableValue)}</strong>
                                                    </span>
                                                  )}
                                                </div>
                                              )}

                                              {/* Cancellation Alert if applicable */}
                                              {isCancelled && (
                                                <div className="p-2 rounded bg-rose-100/80 border border-rose-300 text-rose-900 text-[11px] space-y-0.5">
                                                  <div className="font-bold flex items-center gap-1">
                                                    <Ban className="w-3.5 h-3.5 text-rose-700" />
                                                    <span>Cancelled Mandate</span>
                                                  </div>
                                                  <div>
                                                    Reason: <strong>{vasg.cancellationReason || 'Reallocated to secondary agency'}</strong>
                                                  </div>
                                                  {vasg.cancelledAt && (
                                                    <div className="text-[10px] text-rose-700">
                                                      Cancelled on {vasg.cancelledAt} {vasg.cancelledBy ? `by ${vasg.cancelledBy}` : ''}
                                                    </div>
                                                  )}
                                                </div>
                                              )}

                                              {vasg.remarks && (
                                                <p className="text-[11px] text-slate-600 italic bg-white p-2 rounded border border-slate-200">
                                                  "{vasg.remarks}"
                                                </p>
                                              )}
                                            </div>
                                          );
                                        })}
                                      </div>
                                    ) : (
                                      <div className="p-6 text-center text-slate-400 italic bg-slate-50 rounded-xl border border-slate-200">
                                        No agency requests logged in this set.
                                      </div>
                                    )}
                                  </div>
                                )}

                                {/* SUB-TAB 2: VALUATION REPORTS & TECHNICAL ASSESSMENTS */}
                                {currentSubTab === 'REPORTS' && (
                                  <div className="space-y-3">
                                    <div className="flex items-center justify-between">
                                      <h6 className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                                        <FileText className="w-4 h-4 text-purple-600" />
                                        <span>Submitted Appraisal Reports in this Set ({submittedVendors.length})</span>
                                      </h6>
                                      <span className="text-[11px] text-slate-500 font-medium">
                                        Detailed technical inspection disclosures, guidance values, and certificates
                                      </span>
                                    </div>

                                    {submittedVendors.length > 0 ? (
                                      <div className="space-y-3">
                                        {submittedVendors.map((vasg, sIdx) => {
                                          const assess = vasg.valuationAssessment || {};
                                          const reportFmv = vasg.fairMarketValue || assess.fairMarketValue || row.fairMarketValue;
                                          const reportRv = vasg.realizableValue || assess.realizableValue || row.realizableValue;

                                          return (
                                            <div
                                              key={sIdx}
                                              className="border border-slate-200 rounded-xl p-4 bg-slate-50/50 space-y-3"
                                            >
                                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-slate-200">
                                                <div>
                                                  <div className="flex items-center gap-2">
                                                    <span className="font-bold text-slate-900 text-sm">
                                                      {vasg.agencyName || vasg.vendorName}
                                                    </span>
                                                    <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-purple-100 text-purple-900 border border-purple-200">
                                                      {vasg.reportRefNumber || `RPT-SET-${row.id.slice(-4)}-0${sIdx + 1}`}
                                                    </span>
                                                  </div>
                                                  <div className="text-xs text-slate-500 mt-0.5">
                                                    Lead Valuer: <strong className="text-slate-800">{vasg.valuerName || 'Registered Appraiser'}</strong> • Submitted: {vasg.submissionDate || row.completedDate || 'Recently'}
                                                  </div>
                                                </div>

                                                <button
                                                  type="button"
                                                  onClick={() => {
                                                    const asg: VendorAssignment = ({
                                                      assignmentId: vasg.assignmentId || `ASG-${row.id}-${vasg.parentVendorId || 'PVEN'}-${sIdx + 1}`,
                                                      requestId: getAssignmentRequestId(vasg, row.id || application.id, sIdx, row, { collateralId: application.collateralId || application.collateral?.collateralId }),
                                                      parentVendorId: vasg.parentVendorId || 'PVEN-CBRE-01',
                                                      agencyName: vasg.agencyName || vasg.vendorName || 'Empanelled Valuer Agency',
                                                      vendorName: vasg.vendorName || vasg.agencyName || 'Valuation Agency',
                                                      valuerName: vasg.valuerName || 'Lead Appraiser',
                                                      valuerContact: vasg.valuerContact || '+91 98451 22334',
                                                      valuerEmail: vasg.valuerEmail || 'valuer@agency.com',
                                                      vendorStatus: 'Report Submitted',
                                                      fairMarketValue: reportFmv,
                                                      realizableValue: reportRv,
                                                      reportRefNumber: vasg.reportRefNumber || `RPT-SET-${row.id.slice(-4)}-0${sIdx + 1}`,
                                                      remarks: vasg.remarks,
                                                      valuationAssessment: assess,
                                                    } as any);
                                                    setSelectedReportVendor(asg);
                                                    setIsReportDocModalOpen(true);
                                                  }}
                                                  className="px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors shrink-0"
                                                >
                                                  <FileText className="w-3.5 h-3.5" />
                                                  <span>Open Valuation Certificate</span>
                                                </button>
                                              </div>

                                              {/* Financial Grid */}
                                              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                                                <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200">
                                                  <span className="text-[10px] uppercase font-bold text-emerald-800 block">Market Value (FMV)</span>
                                                  <span className="font-bold text-emerald-950 text-sm mt-0.5 block">{formatCurrency(reportFmv)}</span>
                                                </div>
                                                <div className="p-2.5 rounded-lg bg-blue-50 border border-blue-200">
                                                  <span className="text-[10px] uppercase font-bold text-blue-800 block">Realizable Value (RV)</span>
                                                  <span className="font-bold text-blue-950 text-sm mt-0.5 block">{formatCurrency(reportRv)}</span>
                                                </div>
                                                <div className="p-2.5 rounded-lg bg-slate-100 border border-slate-200">
                                                  <span className="text-[10px] uppercase font-bold text-slate-600 block">Guidance Value</span>
                                                  <span className="font-bold text-slate-800 text-sm mt-0.5 block">{formatCurrency(assess.governmentGuidanceValue || row.governmentGuidanceValue)}</span>
                                                </div>
                                                <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200">
                                                  <span className="text-[10px] uppercase font-bold text-amber-800 block">Distress Value</span>
                                                  <span className="font-bold text-amber-950 text-sm mt-0.5 block">{formatCurrency(assess.distressValue || row.distressValue)}</span>
                                                </div>
                                              </div>

                                              {/* Observations */}
                                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                                                <div className="bg-white p-2.5 rounded-lg border border-slate-200 space-y-1">
                                                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Physical Ground Inspection</span>
                                                  <p className="text-slate-800 font-medium">
                                                    {assess.physicalInspectionRemarks || 'Physical inspection completed. Clear approach road and verified ground occupancy.'}
                                                  </p>
                                                </div>
                                                <div className="bg-white p-2.5 rounded-lg border border-slate-200 space-y-1">
                                                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Deviation Check</span>
                                                  <p className="text-slate-800 font-medium">
                                                    {assess.deviationRemarks || 'No unauthorized structural deviation noted from sanctioned plan.'}
                                                  </p>
                                                </div>
                                              </div>
                                            </div>
                                          );
                                        })}
                                      </div>
                                    ) : (
                                      <div className="p-6 text-center text-slate-400 italic bg-slate-50 rounded-xl border border-slate-200">
                                        No valuation reports submitted yet in this set.
                                      </div>
                                    )}
                                  </div>
                                )}

                                {/* SUB-TAB 3: QUERIES & CLARIFICATION THREADS */}
                                {currentSubTab === 'QUERIES' && (
                                  <div className="space-y-3">
                                    <div className="flex items-center justify-between">
                                      <h6 className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                                        <MessageSquare className="w-4 h-4 text-amber-600" />
                                        <span>Clarification Queries Exchanged in this Set ({setQueries.length})</span>
                                      </h6>
                                      <span className="text-[11px] text-slate-500 font-medium">
                                        Audit record of communications between Bank Officer and Valuer agencies
                                      </span>
                                    </div>

                                    {setQueries.length > 0 ? (
                                      <div className="space-y-3">
                                        {setQueries.map((q) => {
                                          const isResolved = q.status === 'Resolved';
                                          const isReverted = q.status === 'Query Reverted' || q.status === 'Responded';

                                          return (
                                            <div
                                              key={q.id}
                                              className="border border-slate-200 rounded-xl p-3.5 bg-slate-50/50 space-y-2.5 text-xs"
                                            >
                                              <div className="flex items-center justify-between flex-wrap gap-2 pb-2 border-b border-slate-200">
                                                <div className="flex items-center gap-2">
                                                  <span className="font-mono font-bold text-[10px] px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-200">
                                                    {q.queryNo || q.id}
                                                  </span>
                                                  <span className="font-bold text-slate-900 text-xs">
                                                    {q.subject}
                                                  </span>
                                                  <span className="text-[10px] text-slate-500">
                                                    ({q.category})
                                                  </span>
                                                </div>

                                                <span
                                                  className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                                                    isResolved
                                                      ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                                                      : isReverted
                                                      ? 'bg-blue-50 text-blue-800 border-blue-300'
                                                      : 'bg-amber-50 text-amber-800 border-amber-300'
                                                  }`}
                                                >
                                                  {q.status}
                                                </span>
                                              </div>

                                              <div className="text-[11px] text-slate-500 flex items-center gap-2 flex-wrap">
                                                <span>Raised by: <strong className="text-slate-800">{q.raisedBy}</strong> ({q.raisedByRole})</span>
                                                <span>•</span>
                                                <span>Target: <strong className="text-slate-800">{q.targetVendorName || q.raisedTo || 'Agency Desk'}</strong></span>
                                                <span>•</span>
                                                <span>Date: {q.createdAt}</span>
                                              </div>

                                              {/* Messages Thread */}
                                              {q.messages && q.messages.length > 0 && (
                                                <div className="space-y-2 pt-1 border-t border-slate-200">
                                                  {q.messages.map((m, mIdx) => (
                                                    <div
                                                      key={mIdx}
                                                      className="p-2.5 rounded-lg bg-white border border-slate-200 space-y-1"
                                                    >
                                                      <div className="flex items-center justify-between text-[10px]">
                                                        <span className="font-bold text-slate-800">
                                                          {m.sender} ({m.senderRole})
                                                        </span>
                                                        <span className="text-slate-400">{m.timestamp}</span>
                                                      </div>
                                                      <p className="text-slate-700 text-xs leading-relaxed">{m.message}</p>
                                                    </div>
                                                  ))}
                                                </div>
                                              )}
                                            </div>
                                          );
                                        })}
                                      </div>
                                    ) : (
                                      <div className="p-6 text-center text-slate-400 italic bg-slate-50 rounded-xl border border-slate-200">
                                        No clarification queries raised during this request cycle.
                                      </div>
                                    )}
                                  </div>
                                )}

                                {/* SUB-TAB 4: BILLING INVOICES & FEE STATUS */}
                                {currentSubTab === 'INVOICES' && (
                                  <div className="space-y-3">
                                    <div className="flex items-center justify-between">
                                      <h6 className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                                        <Receipt className="w-4 h-4 text-emerald-600" />
                                        <span>Billing Invoices for this Request Set ({setInvoices.length})</span>
                                      </h6>
                                      <span className="text-[11px] text-slate-500 font-medium">
                                        Agreed tariff billings generated for agencies in this set
                                      </span>
                                    </div>

                                    {setInvoices.length > 0 ? (
                                      <div className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-2xs">
                                        <table className="w-full text-xs text-left">
                                          <thead className="bg-slate-100 text-slate-700 font-bold">
                                            <tr>
                                              <th className="p-2.5">Invoice #</th>
                                              <th className="p-2.5">Vendor Agency</th>
                                              <th className="p-2.5">Status</th>
                                              <th className="p-2.5">Base Fee</th>
                                              <th className="p-2.5 text-right">Total Amount</th>
                                            </tr>
                                          </thead>
                                          <tbody className="divide-y divide-slate-100">
                                            {setInvoices.map((inv) => (
                                              <tr key={inv.invoiceId} className="hover:bg-slate-50/50">
                                                <td className="p-2.5 font-mono font-bold text-slate-900">
                                                  {inv.invoiceNumber || inv.invoiceId}
                                                </td>
                                                <td className="p-2.5 text-slate-700 font-medium">{inv.vendorName}</td>
                                                <td className="p-2.5">
                                                  <span
                                                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                                      inv.status === 'BANK_VALIDATED' || inv.status === 'SETTLED'
                                                        ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                                                        : inv.status === 'SUBMITTED_BY_VENDOR'
                                                        ? 'bg-blue-50 text-blue-800 border-blue-300'
                                                        : 'bg-slate-100 text-slate-700 border-slate-200'
                                                    }`}
                                                  >
                                                    {inv.status}
                                                  </span>
                                                </td>
                                                <td className="p-2.5 font-mono text-slate-700">
                                                  ₹{(inv.baseFee || 7500).toLocaleString('en-IN')}
                                                </td>
                                                <td className="p-2.5 text-right font-bold text-slate-900 font-mono">
                                                  ₹{inv.totalAmount.toLocaleString('en-IN')}
                                                </td>
                                              </tr>
                                            ))}
                                          </tbody>
                                        </table>
                                      </div>
                                    ) : (
                                      <div className="p-6 text-center text-slate-400 italic bg-slate-50 rounded-xl border border-slate-200">
                                        No billing invoices logged for this request cycle.
                                      </div>
                                    )}
                                  </div>
                                )}

                                {/* SUB-TAB 5: AUDIT TRAIL & JOURNEY TIMELINE */}
                                {currentSubTab === 'AUDIT' && (
                                  <div className="space-y-3">
                                    <div className="flex items-center justify-between">
                                      <h6 className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                                        <History className="w-4 h-4 text-slate-700" />
                                        <span>Complete Milestone Journey & Audit Trail ({setAuditLogs.length})</span>
                                      </h6>
                                      <span className="text-[11px] text-slate-500 font-medium">
                                        Chronological log of transactions executed under Set Ref {setRef}
                                      </span>
                                    </div>

                                    {setAuditLogs.length > 0 ? (
                                      <div className="border border-slate-200 rounded-xl divide-y divide-slate-100 max-h-80 overflow-y-auto bg-white">
                                        {setAuditLogs.map((log) => (
                                          <div key={log.id} className="p-3 hover:bg-slate-50/70 transition-colors text-xs space-y-1">
                                            <div className="flex items-center justify-between text-[11px]">
                                              <span className="font-bold text-slate-900 flex items-center gap-1.5">
                                                <span className="w-2 h-2 rounded-full bg-indigo-600"></span>
                                                <span>{log.action}</span>
                                              </span>
                                              <span className="text-slate-400 font-mono text-[10px]">{log.timestamp}</span>
                                            </div>
                                            <p className="text-slate-600 pl-3.5 leading-relaxed">{log.details}</p>
                                            <div className="text-[10px] text-slate-400 pl-3.5">
                                              Actor: <strong className="text-slate-700">{log.actor}</strong> ({log.actorRole})
                                            </div>
                                          </div>
                                        ))}
                                      </div>
                                    ) : (
                                      <div className="p-6 text-center text-slate-400 italic bg-slate-50 rounded-xl border border-slate-200">
                                        No audit trail logs recorded for this set.
                                      </div>
                                    )}
                                  </div>
                                )}

                                {/* SUB-TAB 6: OVERVIEW & SET SUMMARY */}
                                {currentSubTab === 'OVERVIEW' && (
                                  <div className="space-y-4">
                                    {/* Detailed Valuation & Stage of Construction Breakdown */}
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                                      {/* 1. Stage of Construction & Milestone Details */}
                                      <div className="space-y-2 p-3.5 rounded-xl bg-blue-50/50 border border-blue-200/80">
                                        <span className="font-bold text-blue-950 block text-[11px] uppercase tracking-wider flex items-center gap-1.5">
                                          <Building2 className="w-4 h-4 text-blue-600" />
                                          <span>Stage of Construction & Progress</span>
                                        </span>
                                        <div className="bg-white p-2.5 rounded-lg border border-blue-100 space-y-1">
                                          <div className="text-[10px] font-semibold uppercase text-slate-400">
                                            Inspected Construction Stage
                                          </div>
                                          <p className="text-slate-800 text-xs font-medium leading-relaxed">
                                            {row.constructionMilestone ||
                                              'Initial stage valuation before commencement of construction / tranche release.'}
                                          </p>
                                        </div>
                                        {row.trancheDisbursementAmount && (
                                          <div className="flex items-center justify-between bg-emerald-50/90 p-2 rounded-lg border border-emerald-200 text-emerald-800 font-bold text-[11px]">
                                            <span>Tranche Release Amount:</span>
                                            <span>₹{row.trancheDisbursementAmount.toLocaleString('en-IN')}</span>
                                          </div>
                                        )}
                                        <div className="text-[10px] text-slate-500 flex items-center justify-between pt-1 border-t border-blue-100">
                                          <span>Security ID:</span>
                                          <span className="font-mono font-bold text-slate-700">
                                            {row.collateralId || 'COL-001'}
                                          </span>
                                        </div>
                                      </div>

                                      {/* 2. Comprehensive Market Value (MV) Breakdown */}
                                      <div className="space-y-2 p-3.5 rounded-xl bg-emerald-50/40 border border-emerald-200/80">
                                        <span className="font-bold text-emerald-950 block text-[11px] uppercase tracking-wider flex items-center gap-1.5">
                                          <Scale className="w-4 h-4 text-emerald-600" />
                                          <span>Market Value (MV) Assessment</span>
                                        </span>
                                        <div className="bg-white p-2.5 rounded-lg border border-emerald-100 space-y-1.5">
                                          <div className="flex justify-between items-center text-xs">
                                            <span className="font-bold text-slate-700">Market Value (MV):</span>
                                            <span className="font-bold text-emerald-700 text-sm">
                                              {formatCurrency(row.fairMarketValue)}
                                            </span>
                                          </div>
                                          <div className="flex justify-between items-center text-[11px] pt-1 border-t border-slate-100">
                                            <span className="text-slate-500">Realizable Value (RV):</span>
                                            <span className="font-semibold text-slate-800">
                                              {formatCurrency(row.realizableValue)}
                                            </span>
                                          </div>
                                          {row.governmentGuidanceValue && (
                                            <div className="flex justify-between items-center text-[11px]">
                                              <span className="text-slate-500">Guidance Value (GGV):</span>
                                              <span className="font-semibold text-slate-700">
                                                {formatCurrency(row.governmentGuidanceValue)}
                                              </span>
                                            </div>
                                          )}
                                          {row.distressValue && (
                                            <div className="flex justify-between items-center text-[11px]">
                                              <span className="text-slate-500">Distress / Forced Sale Value:</span>
                                              <span className="font-semibold text-slate-700">
                                                {formatCurrency(row.distressValue)}
                                              </span>
                                            </div>
                                          )}
                                          {row.ratePerSqFt && (
                                            <div className="flex justify-between items-center text-[10px] text-slate-500 pt-1 border-t border-slate-100">
                                              <span>Rate / Sq.Ft: ₹{row.ratePerSqFt.toLocaleString('en-IN')}</span>
                                              {row.builtUpAreaSqFt && <span>Area: {row.builtUpAreaSqFt} sq.ft</span>}
                                            </div>
                                          )}
                                        </div>
                                      </div>

                                      {/* 3. Purpose & Operational Notes */}
                                      <div className="space-y-2 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                                        <span className="font-bold text-slate-800 block text-[11px] uppercase tracking-wider flex items-center gap-1.5">
                                          <Tag className="w-4 h-4 text-indigo-600" />
                                          <span>Purpose & Approver Decision</span>
                                        </span>
                                        <div className="bg-white p-2.5 rounded-lg border border-slate-200 space-y-1.5">
                                          <div className="text-slate-900 font-semibold text-xs">{row.initiationPurpose}</div>
                                          {row.bankReviewRemarks ? (
                                            <p className="text-slate-600 italic text-[11px] bg-slate-50 p-1.5 rounded border border-slate-100">
                                              "{row.bankReviewRemarks}"
                                            </p>
                                          ) : (
                                            <div className="text-slate-400 text-[11px]">
                                              Valuation reviewed and accepted under unique set reference.
                                            </div>
                                          )}
                                          {row.bankReviewer && (
                                            <div className="text-[10px] text-slate-500 pt-0.5">
                                              Approver: <strong>{row.bankReviewer}</strong>
                                            </div>
                                          )}
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          })()}
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="py-10 px-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 text-center space-y-3">
          <div className="w-10 h-10 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
            <RefreshCw className="w-5 h-5" />
          </div>
          <h5 className="font-bold text-slate-800 text-sm">
            {statusFilter === 'ACTIVE'
              ? 'No Active Subsequent Requests Found'
              : statusFilter === 'CLOSED'
              ? 'No Closed Requests Found'
              : 'No Requests Matching Query'}
          </h5>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            {statusFilter === 'ACTIVE'
              ? 'All valuation cycles for this loan asset are currently closed or completed. You can initiate a subsequent request for the next tranche release.'
              : 'Initiate a subsequent valuation request for construction stage appraisal, periodic portfolio review, or NPA distress valuation.'}
          </p>
          <div className="pt-1">
            <button
              type="button"
              onClick={onOpenInitiateReappraisalModal}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-lg inline-flex items-center gap-1.5 shadow-xs cursor-pointer transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Initiate Subsequent Request</span>
            </button>
          </div>
        </div>
      )}

      {/* 5. POLICY NOTE & REAPPRAISAL GUIDANCE */}
      <div className="p-3.5 bg-blue-50/60 border border-blue-200 rounded-xl text-xs text-blue-900 flex items-start gap-2.5">
        <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <span className="font-bold block">
            Bank Valuation & Tranche Disbursement Policy Guidelines
          </span>
          <p className="text-blue-800 text-[11px] leading-relaxed">
            Each subsequent valuation cycle generates a distinct application reference with dedicated valuer agency allocations, independent TAT tracking, and billing invoice generation. Historical snapshots and stage-wise construction progress percentages are strictly audited across all active and closed requests.
          </p>
        </div>
      </div>

      {/* 6. COMPARISON MODAL */}
      {showComparisonModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Scale className="w-5 h-5 text-indigo-600" />
                <h4 className="font-bold text-slate-900 text-base">
                  Cross-Cycle Valuation Variance & Progress Comparison
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setShowComparisonModal(false)}
                className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold flex items-center justify-center cursor-pointer text-sm"
              >
                ✕
              </button>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-700 font-bold border-b border-slate-200">
                  <tr>
                    <th className="p-3">Request ID & Tranche</th>
                    <th className="p-3">Lifecycle Status</th>
                    <th className="p-3">Stage / Milestone</th>
                    <th className="p-3">Assessed FMV</th>
                    <th className="p-3">Realizable Value</th>
                    <th className="p-3">Agencies Assigned</th>
                    <th className="p-3">Initiated Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {allInitiationCycles.map((cyc) => (
                    <tr
                      key={cyc.id}
                      className={cyc.isCurrentApp ? 'bg-indigo-50/40 font-semibold' : ''}
                    >
                      <td className="p-3">
                        <div className="font-mono font-bold text-slate-900">{cyc.id}</div>
                        <div className="text-[10px] text-slate-500">{cyc.trancheNumber}</div>
                      </td>
                      <td className="p-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                            cyc.statusCategory === 'ACTIVE'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-slate-100 text-slate-700 border-slate-200'
                          }`}
                        >
                          {cyc.statusCategory}
                        </span>
                      </td>
                      <td className="p-3">
                        <div className="text-slate-800">{cyc.operationalStage.replace(/_/g, ' ')}</div>
                        {cyc.constructionMilestone && (
                          <div className="text-[10px] text-slate-500 line-clamp-1">
                            {cyc.constructionMilestone}
                          </div>
                        )}
                      </td>
                      <td className="p-3 font-bold text-slate-900">
                        {formatCurrency(cyc.fairMarketValue)}
                      </td>
                      <td className="p-3 text-emerald-700 font-medium">
                        {formatCurrency(cyc.realizableValue)}
                      </td>
                      <td className="p-3">
                        {cyc.assignedVendors.length > 0 ? (
                          <span className="text-slate-700">
                            {cyc.assignedVendors.map((v) => v.agencyName || v.vendorName).join(', ')}
                          </span>
                        ) : (
                          <span className="text-slate-400 italic">None</span>
                        )}
                      </td>
                      <td className="p-3 text-slate-600 whitespace-nowrap">{cyc.initiatedDate}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setShowComparisonModal(false)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs rounded-lg cursor-pointer transition-colors shadow-2xs"
              >
                Close Comparison
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Valuation Appraisal Report Document Modal for inspecting full dossier */}
      <ValuationReportDocModal
        isOpen={isReportDocModalOpen}
        onClose={() => {
          setIsReportDocModalOpen(false);
          setSelectedReportVendor(null);
        }}
        vendor={selectedReportVendor}
        application={application}
      />

      {/* Business Policy & Operating Guidelines Modal */}
      <BusinessPolicyModal
        isOpen={isPolicyModalOpen}
        onClose={() => setIsPolicyModalOpen(false)}
      />
    </div>
  );
};
