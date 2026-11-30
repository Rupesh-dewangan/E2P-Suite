import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  X,
  CheckCircle2,
  ShieldCheck,
  Layers,
  Users,
  Zap,
  Award,
  Search,
  Printer,
  Copy,
  Check,
  Building2,
  Receipt,
  Clock,
  Compass,
  FileCheck,
  Download,
  FileSignature,
  MapPin,
  Database,
  Lock,
  ClipboardCheck,
  FileCheck2,
  Trash2,
} from 'lucide-react';
import { downloadCollateralWorkflowManualPdf } from '../../utils/generatePdfManual';

interface WorkflowManualModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type TabType = 'WORKFLOW_STEPS' | 'ARCHITECTURE' | 'ADVANTAGES' | 'USE_CASES' | 'RBAC_MATRIX';
type WorkflowTrack = 'VALUATION' | 'FI';

interface WorkflowStepItem {
  step: number;
  title: string;
  tag: string;
  badge: string;
  badgeColor: string;
  description: string;
  keyActions: string[];
}

export const WorkflowManualModal: React.FC<WorkflowManualModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<TabType>('WORKFLOW_STEPS');
  const [workflowTrack, setWorkflowTrack] = useState<WorkflowTrack>('VALUATION');
  const [searchQuery, setSearchQuery] = useState('');
  const [copied, setCopied] = useState(false);
  const [selectedStep, setSelectedStep] = useState<number>(1);

  const valuationSteps: WorkflowStepItem[] = useMemo(
    () => [
      {
        step: 1,
        title: 'LOS Ingestion & Manual Valuation Initiation',
        tag: 'Source LOS API / Branch Ops Maker',
        badge: 'Phase 1',
        badgeColor: 'bg-blue-50 text-blue-700 border-blue-200',
        description:
          'Valuation applications ingest electronically from upstream Loan Origination Systems (FinnOne Neo, LOS-Prime) or are created manually by Branch Operations Makers in the clean single-row Valuation Applications worklist.',
        keyActions: [
          'Capture loan account metadata, applicant identity, loan product, sanctioned/applied amount, and originating branch.',
          'Select standardized Initiation Code from master configuration (NEW, SUBSEQUENT, DESKTOP) affecting SLA and fee multipliers.',
          'Display full property address on hover in the fixed-width grid and route directly to the Valuation Desk.',
        ],
      },
      {
        step: 2,
        title: 'Multi-Collateral Isolation & Request-Level Service Branch Routing',
        tag: 'Branch Ops / Technical Officer',
        badge: 'Phase 2',
        badgeColor: 'bg-purple-50 text-purple-700 border-purple-200',
        description:
          'When a credit facility is backed by multiple properties across cities, each security is isolated as an independent collateral entity (COL-01, COL-02) with request-level Cross-Branch Service Branch routing.',
        keyActions: [
          'Map each property with property type, APF / Non-APF Service Tier, survey/plot coordinates, and site contact.',
          'Reassign Service Branch strictly at the individual collateral/request level when a property sits outside the originating branch.',
          'Track independent statuses, SLA clocks, documents, and queries per collateral without cross-contamination.',
        ],
      },
      {
        step: 3,
        title: 'Empanelled Agency Allocation & Dual-Valuation Enforcement',
        tag: 'Technical Officer / Credit Risk',
        badge: 'Phase 3',
        badgeColor: 'bg-indigo-50 text-indigo-700 border-indigo-200',
        description:
          'Empanelled agencies holding active Agency Agreements mapped to the Servicing Branch are allocated per collateral, supporting parallel/dual independent valuations for high-ticket credit exposures.',
        keyActions: [
          'Filter eligible agencies automatically by active Agreement validity, Agency Type, and Servicing Branch coverage.',
          'Generate unique mandate Request IDs (VAL-*) binding the agency, Service Tier, and Initiation Code tariff.',
          'Enforce blind dual-valuation isolation so parallel agencies cannot view peer valuation estimates.',
        ],
      },
      {
        step: 4,
        title: 'Agency Mandate Acceptance & Child Field Valuer Dispatch',
        tag: 'Valuation Agency Admin (Parent ID)',
        badge: 'Phase 4',
        badgeColor: 'bg-amber-50 text-amber-700 border-amber-200',
        description:
          'Agency Parent Admins receive live notifications in the Vendor Portal, acknowledge mandates within configured SLA windows, and dispatch inspections to branch-mapped Child Field Valuers.',
        keyActions: [
          'Review mandate details, title documents, and SLA deadline inside the Agency Queue.',
          'Assign IBBI-registered Child Field Valuer mapped to the servicing branch jurisdiction.',
          'Coordinate physical site appointment with the borrower or site contact.',
        ],
      },
      {
        step: 5,
        title: 'Physical Site Inspection & Geo-Distance Capture',
        tag: 'Field Valuation Engineer (Child ID)',
        badge: 'Phase 5',
        badgeColor: 'bg-cyan-50 text-cyan-700 border-cyan-200',
        description:
          'The field engineer inspects the property physically to verify boundaries, structural condition, occupancy, and logs actual travel distance against the agency agreement geo-limit.',
        keyActions: [
          'Verify physical boundaries (North, South, East, West), setbacks, road access, and occupancy status.',
          'Capture geo-tagged site photographs, floor plans, and construction progress percentage (for under-construction assets).',
          'Record actual travel distance (km) used automatically by the Billing Engine to calculate excess Out-of-Geo-Limit (OGL) surcharges.',
        ],
      },
      {
        step: 6,
        title: 'Valuation Report Compilation, Versioning & Digital Submission',
        tag: 'Agency Admin / Field Valuer',
        badge: 'Phase 6',
        badgeColor: 'bg-sky-50 text-sky-700 border-sky-200',
        description:
          'Agency compiles Fair Market Value (FMV), Realizable Value (RV), Distress Sale Value (DSV), and Circle Rate benchmarks and submits signed digital PDFs with automatic report versioning.',
        keyActions: [
          'Submit structured valuation metrics alongside signed valuation certificates and photo sheets.',
          'Preserve complete historical snapshots in Version History (v1, v2, v3) across every resubmission cycle.',
          'Transition mandate status instantaneously to REPORT_SUBMITTED via real-time Firestore sync.',
        ],
      },
      {
        step: 7,
        title: 'Bank Technical Scrutiny, Query Chat & SLA Clock Pause',
        tag: 'Legal & Technical Officer / Credit Risk',
        badge: 'Phase 7',
        badgeColor: 'bg-rose-50 text-rose-700 border-rose-200',
        description:
          'Bank reviewers examine valuation methodology, circle rate compliance, and dual-valuation variance, raising targeted request-level queries when clarifications or re-inspections are required.',
        keyActions: [
          'Review report PDFs, area measurements, and variance alerts across dual-valuer submissions.',
          'Use Request Query Chat to raise structured discrepancies; pause SLA timers fairly while awaiting agency response.',
          'Track agency addendum uploads and versioned report resubmissions seamlessly.',
        ],
      },
      {
        step: 8,
        title: 'Subsequent Re-Appraisal, Cancellation & Waive-Off Governance',
        tag: 'Technical Officer / Bank Admin',
        badge: 'Phase 8',
        badgeColor: 'bg-red-50 text-red-700 border-red-200',
        description:
          'Supports construction-tranche Subsequent Re-Appraisals as well as formal Collateral Cancellation or Waive-Off when legal defects or borrower substitutions occur.',
        keyActions: [
          'Trigger Subsequent / Re-Appraisal mandates directly from the Subsequent Initiation tab with reduced revisit tariffs.',
          'Execute Cancel Collateral or Waive Off with mandatory Reason Codes from Reason Codes Master.',
          'Automatically revoke pending agency tasks and write permanent entries to the Audit Register.',
        ],
      },
      {
        step: 9,
        title: 'Final Certification, LTV Decision & LOS Synchronization',
        tag: 'Credit Risk Manager',
        badge: 'Phase 9',
        badgeColor: 'bg-teal-50 text-teal-700 border-teal-200',
        description:
          'Credit Risk Approvers certify accepted valuations to determine policy Loan-to-Value (LTV) sanction eligibility and maintain synchronized LOS status visibility.',
        keyActions: [
          'Accept and lock certified Fair Market Value and Realizable Value per collateral.',
          'Maintain real-time LOS Application Status tracking (Sanctioned, In Underwriting, Disbursed, Declined).',
          'Expose read-only verified application snapshots directly from downstream Billing screens.',
        ],
      },
      {
        step: 10,
        title: 'Automated Unbilled Accrual & Monthly Batch Settlement',
        tag: 'Agency Billing & Bank Finance',
        badge: 'Phase 10',
        badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        description:
          'Accepted valuation mandates accrue automatically in the agency Unbilled Cases queue with pre-matched Agreement Tariffs, OGL excess-km charges, and GST calculation for consolidated settlement.',
        keyActions: [
          'Generate Draft batch invoices privately; Bank users only view invoices once formally Submitted by the agency.',
          'Review request-wise distances, base tariffs, extra charges, and discounts with one-click drilldown into each application.',
          'Approve & Settle with payment reference (CMS/NEFT) or Raise Dispute enabling Agency Edit & Resubmit; export PDF GST tax invoices.',
        ],
      },
    ],
    []
  );

  const fiSteps: WorkflowStepItem[] = useMemo(
    () => [
      {
        step: 1,
        title: 'Multi-Borrower & Multi-Address FI Intake',
        tag: 'LOS API / Branch Ops Maker',
        badge: 'FI Phase 1',
        badgeColor: 'bg-cyan-50 text-cyan-700 border-cyan-200',
        description:
          'Field Investigation applications ingest from LOS or are initiated manually under the shared Loan Application ID, capturing all borrower roles and verification addresses.',
        keyActions: [
          'Register Primary Applicant, Co-Applicants, Guarantors, Directors/Partners, Tenants, and Sellers.',
          'Map multiple address categories per borrower: Residence, Permanent, Business, Office, and Factory.',
          'Attach supporting KYC/address proof documents and set investigation priority.',
        ],
      },
      {
        step: 2,
        title: 'Address Linking & Physical Verification Unit Consolidation',
        tag: 'Branch Ops / FI Operations Desk',
        badge: 'FI Phase 2',
        badgeColor: 'bg-indigo-50 text-indigo-700 border-indigo-200',
        description:
          'Shared physical addresses across multiple borrowers (e.g., co-applicants living at the same residence) are linked into a single canonical Physical Verification Unit (UNIT-001).',
        keyActions: [
          'Confirm standalone vs. merged addresses in the Borrowers & Address Mapping tab prior to dispatch.',
          'Consolidate co-located borrowers under one Physical Verification Unit so only one physical site visit is mandated.',
          'Eliminate duplicate site-visit fees using linked-borrower zero-charge or incremental verification fee rules.',
        ],
      },
      {
        step: 3,
        title: 'FI Agency Mandate Allocation & Service Branch Routing',
        tag: 'FI Desk / Technical Officer',
        badge: 'FI Phase 3',
        badgeColor: 'bg-blue-50 text-blue-700 border-blue-200',
        description:
          'Assign empanelled FI agencies independently per Physical Verification Unit (FIV-*) using Servicing Branch routing and contracted FI Service Tiers.',
        keyActions: [
          'Select eligible FI agencies based on active Agency Agreements covering the unit’s Servicing Branch.',
          'Apply FI Service Tiers (FI Residence, FI Business/Office, FI Factory) and SLA targets automatically.',
          'Route out-of-branch verification addresses to local Servicing Branches per unit.',
        ],
      },
      {
        step: 4,
        title: 'Investigator Dispatch & On-Site Verification',
        tag: 'FI Agency Portal / Field Investigator',
        badge: 'FI Phase 4',
        badgeColor: 'bg-amber-50 text-amber-700 border-amber-200',
        description:
          'Empanelled FI agencies acknowledge mandates in the dedicated FI Agency Portal, schedule visits, and record field observations for every borrower linked to the unit.',
        keyActions: [
          'Verify premises existence, occupancy status (Self-Owned, Rented, Parental, Commercial Leased, Locked), and tenure.',
          'Conduct independent Neighbor Reference Checks capturing neighbor names, relationship/shop details, and confirmation remarks.',
          'Upload geo-tagged photographs and log actual travel distance (km) for geo-limit compliance.',
        ],
      },
      {
        step: 5,
        title: 'FI Report Submission & Outcome Grading',
        tag: 'FI Agency Investigator / Admin',
        badge: 'FI Phase 5',
        badgeColor: 'bg-sky-50 text-sky-700 border-sky-200',
        description:
          'Agency completes per-borrower verification checklists, attaches signed PDF FI reports, and submits a formal verification outcome grade.',
        keyActions: [
          'Assign standardized outcome classification: POSITIVE, NEGATIVE, or REFER_TO_CREDIT.',
          'Submit individual verification outcomes for each linked borrower sharing the Physical Verification Unit.',
          'Track versioned report submissions with full timestamp and investigator attribution.',
        ],
      },
      {
        step: 6,
        title: 'Bank FI Scrutiny, Query Loop & Formal Reopen',
        tag: 'Credit Risk / Legal & Technical Officer',
        badge: 'FI Phase 6',
        badgeColor: 'bg-rose-50 text-rose-700 border-rose-200',
        description:
          'Bank reviewers inspect submitted FI reports, neighbor checks, and geo-photos via the FI Report Review modal, raising queries or formally reopening inconclusive visits.',
        keyActions: [
          'Raise categorized FI queries (Address Mismatch, Occupancy Doubt, Neighbor Verification, Photo/GPS Clarity).',
          'Reopen submitted or accepted reports when credit underwriting requires a fresh physical re-check, logging full Reopen History.',
          'Compare report versions across resubmission cycles with complete audit traceability.',
        ],
      },
      {
        step: 7,
        title: 'Unit Acceptance, Cancellation or Waive-Off',
        tag: 'Credit Risk / Technical Officer',
        badge: 'FI Phase 7',
        badgeColor: 'bg-teal-50 text-teal-700 border-teal-200',
        description:
          'Each Physical Verification Unit progresses independently to Accepted, Cancelled, or Waived Off status without blocking other units on the same loan.',
        keyActions: [
          'Accept verified reports to lock FI outcomes into the credit decision file.',
          'Cancel or Waive Off redundant addresses with mandatory reason capture and audit trail logging.',
          'Monitor overall FI application progress across all physical units in real time.',
        ],
      },
      {
        step: 8,
        title: 'Unified FI Billing & Read-Only Invoice Verification',
        tag: 'Billing Hub & Bank Finance',
        badge: 'FI Phase 8',
        badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        description:
          'Accepted FIV-* mandates flow seamlessly into the same Batch Invoicing & Financial Settlement Hub alongside Valuation requests.',
        keyActions: [
          'Apply agreed FI base visit fees, additional linked-borrower verification fees, and automatic OGL travel surcharges.',
          'Click any FI Application ID directly inside an invoice to open a focused, read-only Physical Verification Units audit view.',
          'Reconcile, dispute, or settle monthly agency batches with full GST breakdown and PDF export.',
        ],
      },
    ],
    []
  );

  const activeSteps = workflowTrack === 'VALUATION' ? valuationSteps : fiSteps;

  const architecturePillars = useMemo(
    () => [
      {
        title: 'Domain-Driven Security & Verification Unit Isolation',
        desc: 'Both Collateral Securities (COL-*) and FI Physical Verification Units (UNIT-*) operate as sovereign domain entities with independent servicing branches, agency bindings, SLA timers, report version histories, and billing line items.',
        icon: <Layers className="w-5 h-5 text-blue-600" />,
        tone: 'bg-blue-50/70 border-blue-200/80',
      },
      {
        title: 'Real-Time Cloud State Synchronization',
        desc: 'React + TypeScript SPA backed by Google Cloud / Firebase Firestore real-time listeners (onSnapshot) and an Express API layer. Assignments, report submissions, query threads, invoice transitions, and RBAC updates propagate live without page refreshes.',
        icon: <Zap className="w-5 h-5 text-amber-600" />,
        tone: 'bg-amber-50/70 border-amber-200/80',
      },
      {
        title: 'Agency Agreement & Geo-Distance Tariff Engine',
        desc: '6-section contractual engine governing Agency Profile, auto-derived Validity Status, Multi-Branch Jurisdiction, Service Tier × Initiation Code Tariff Matrix, Service Geo Limit (km), and Extra Charges (PER_KM, FIXED, PERCENT) with automatic OGL excess-km calculation.',
        icon: <FileSignature className="w-5 h-5 text-indigo-600" />,
        tone: 'bg-indigo-50/70 border-indigo-200/80',
      },
      {
        title: 'Unified Batch Invoicing & Draft Isolation',
        desc: 'Consolidates completed VAL-* and FIV-* mandates into monthly GST batch invoices. Draft invoices stay strictly invisible to Bank users until submitted. Bank Finance validates with direct application drilldown, disputes with agency resubmission, or settles electronically.',
        icon: <Receipt className="w-5 h-5 text-emerald-600" />,
        tone: 'bg-emerald-50/70 border-emerald-200/80',
      },
      {
        title: 'Simplified Multi-Branch Jurisdiction & Hierarchy',
        desc: 'Unified Branch Selector across Employee Onboarding and Access Management supports Single Branch, Multi-Branch Cluster, or Pan-India scope using instant search, multi-select Region and State filters, and one-click bulk selection.',
        icon: <MapPin className="w-5 h-5 text-cyan-600" />,
        tone: 'bg-cyan-50/70 border-cyan-200/80',
      },
      {
        title: 'Dependency Guardrails & Audited Purge Governance',
        desc: 'System Masters enforce referential dependency checks before deletion. The Agency Records Purge Window enables Super Admins to cleanly remove erroneous allocations, test data, child IDs, or invoices with mandatory Reason Codes and typed confirmation.',
        icon: <Trash2 className="w-5 h-5 text-rose-600" />,
        tone: 'bg-rose-50/70 border-rose-200/80',
      },
    ],
    []
  );

  const systemMastersCatalog = useMemo(
    () => [
      { group: 'Geographic Hierarchy', items: ['Region Master', 'State Master', 'City Master', 'Branch Master'] },
      {
        group: 'Commercial & Tariff Masters',
        items: ['Agency Type Master', 'Service Tier Master', 'Extra Charges Master', 'Initiation Code Master'],
      },
      {
        group: 'Governance & Integrations',
        items: ['SLA & TAT Master', 'Reason Codes Master', 'Source LOS Systems', 'Security Audit Logs'],
      },
    ],
    []
  );

  const advantages = useMemo(
    () => [
      {
        metric: '60% Faster TAT',
        title: 'End-to-End Turnaround Compression',
        desc: 'Real-time agency dispatch, live SLA clocks with query pause, and digital field reporting reduce Valuation and FI turnaround from 7–12 days down to 24–72 hours.',
        icon: <Clock className="w-4 h-4 text-emerald-600" />,
      },
      {
        metric: 'Zero Duplicate Visits',
        title: 'FI Address Deduplication & Cost Savings',
        desc: 'Physical Verification Unit consolidation merges co-applicants and guarantors sharing one address into a single site visit, preventing duplicate FI payouts.',
        icon: <FileCheck2 className="w-4 h-4 text-cyan-600" />,
      },
      {
        metric: 'Contract-Locked Billing',
        title: 'Automated Tariff & OGL Geo-Limit Accuracy',
        desc: 'Tariffs, initiation multipliers, and excess-km Out-of-Geo-Limit charges derive directly from signed Agency Agreements, removing billing leakage and manual reconciliation.',
        icon: <Receipt className="w-4 h-4 text-blue-600" />,
      },
      {
        metric: 'Strict Draft Privacy',
        title: 'Clean Bank-Agency Financial Boundary',
        desc: 'Draft invoices remain private to the Agency until formally submitted. Invoice deletion is strictly gated to designated Super Admin credentials with confirmation.',
        icon: <Lock className="w-4 h-4 text-indigo-600" />,
      },
      {
        metric: 'Blind Dual-Valuation',
        title: 'Collusion Prevention & Variance Control',
        desc: 'Parallel empanelled agencies value high-ticket collaterals independently without seeing peer estimates, while Bank Technical Officers review variance flags automatically.',
        icon: <ShieldCheck className="w-4 h-4 text-purple-600" />,
      },
      {
        metric: '100% Audit Readiness',
        title: 'RBI Compliance & Immutable Audit Trail',
        desc: 'Every assignment, versioned report, cancellation, waive-off, settlement, and administrative purge is logged permanently with actor identity, timestamp, and reason code.',
        icon: <Award className="w-4 h-4 text-amber-600" />,
      },
    ],
    []
  );

  const useCases = useMemo(
    () => [
      {
        badge: 'Multi-Collateral SME LAP',
        title: 'Multi-Property Loan with Request-Level Cross-Branch Servicing',
        scenario:
          'A Bengaluru-originated ₹50M SME facility is secured by a residential apartment in HSR Layout, a warehouse in Pune, and a commercial office in Mumbai BKC.',
        solution:
          'Technical Officers isolate all three collaterals under one Application ID, reassign Servicing Branch per request (Pune & Mumbai BKC), and mandate specialized local agencies in parallel with independent SLA tracking.',
      },
      {
        badge: 'FI Deduplication',
        title: 'Multi-Borrower Field Investigation via Physical Verification Units',
        scenario:
          'A Home Loan involves a Primary Applicant and two Co-Applicants residing at the same flat, plus a Guarantor operating from a separate business address.',
        solution:
          'Address Linking consolidates the three co-residents into UNIT-001 (one site visit capturing per-borrower verification checks) and isolates the Guarantor office as UNIT-002, preventing triple visit billing.',
      },
      {
        badge: 'Housing Finance',
        title: 'Under-Construction Tranche Disbursement & Subsequent Re-Appraisal',
        scenario:
          'A retail Home Loan disburses across construction stages requiring initial dual valuation followed by periodic slab-completion revisits.',
        solution:
          'Initial assignment enforces blind dual valuation; later tranches trigger SUBSEQUENT initiation codes with contracted revisit tariffs and preserve full report version history (v1 → v2 → v3).',
      },
      {
        badge: 'Risk & Governance',
        title: 'Collateral Cancellation / Waive-Off & Mid-Sanction Substitution',
        scenario:
          'Title scrutiny reveals an unresolved municipal zoning dispute on Collateral #2; the borrower requests withdrawing it and substituting Collateral #3.',
        solution:
          'Bank Officer executes Cancel Collateral with reason code TITLE_DEFECT_DISCLOSED (or Waive Off where approved), revoking active agency visits immediately, logging to the permanent Audit Register, and onboarding Collateral #3 cleanly.',
      },
      {
        badge: 'Finance & Settlement',
        title: 'Consolidated Valuation + FI Monthly Batch Billing with Automatic OGL',
        scenario:
          'An empanelled agency completes 120 Valuation and FI mandates across 15 branches, including outstation visits exceeding the 25 km agreement geo limit.',
        solution:
          'Unbilled Cases auto-computes Agreement Tariffs and per-km OGL surcharges from recorded travel distances. Agency drafts and submits one GST batch invoice; Bank Finance inspects linked Valuation/FI units directly and settles via NEFT/CMS.',
      },
    ],
    []
  );

  const rbacMatrix = useMemo(
    () => [
      {
        role: 'Bank Super Admin',
        code: 'BANK_ADMIN',
        scope: 'Bank Internal',
        permissions: [
          'All Valuation & FI Ops',
          'Report Approvals',
          'Agency Agreements',
          'Employee & Agency UAM',
          'Live RBAC Matrix',
          'Agency Records Purge',
          'All 12 System Masters',
          'Submitted Invoice Settlement',
        ],
      },
      {
        role: 'Branch Operations Maker',
        code: 'BRANCH_OPS',
        scope: 'Bank Internal',
        permissions: [
          'Dashboard',
          'Create Valuation Requests',
          'Create FI Requests',
          'Document Centre',
          'Query Workspace',
          'Branch-Scoped Worklist',
        ],
      },
      {
        role: 'Credit Risk Manager',
        code: 'CREDIT_RISK_MANAGER',
        scope: 'Bank Internal',
        permissions: [
          'Create & Approve Valuations',
          'Create & Approve FI Reports',
          'Query & Exception Desk',
          'Agency Agreements',
          'Submitted Invoice Scrutiny & Settlement',
        ],
      },
      {
        role: 'Legal & Technical Officer',
        code: 'LEGAL_TECHNICAL_OFFICER',
        scope: 'Bank Internal',
        permissions: [
          'Review & Certify Valuations',
          'Review & Approve FI Reports',
          'Cancel / Waive Collaterals',
          'Query & Exception Desk',
          'Agency Agreements & Masters Config',
        ],
      },
      {
        role: 'Read-Only / Sales Tracker',
        code: 'VIEW_ONLY',
        scope: 'Bank Internal',
        permissions: ['Dashboard (Read-Only)', 'Valuation Status Tracker', 'FI Process Status Tracker'],
      },
      {
        role: 'Agency Parent Admin',
        code: 'VENDOR_PARENT_ADMIN',
        scope: 'External Agency',
        permissions: [
          'Agency Queue (All Mapped Branches)',
          'Acknowledge & Dispatch Child Valuers',
          'Submit Valuation / FI Reports',
          'Unbilled Cases & Draft/Submit Invoices',
          'Apply Extra Charges & Resubmit Disputes',
        ],
      },
      {
        role: 'Field Valuer / Investigator',
        code: 'VENDOR_FIELD_VALUER',
        scope: 'External Agency',
        permissions: [
          'Branch-Scoped Assigned Queue',
          'Site Inspection & Geo-Photos',
          'Distance Logging & Report Submission',
          'Query Resolution',
          'Billing Access via Vendor Billing RBAC',
        ],
      },
    ],
    []
  );

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredSteps = useMemo(() => {
    if (!normalizedQuery) return activeSteps;
    return activeSteps.filter(
      (s) =>
        s.title.toLowerCase().includes(normalizedQuery) ||
        s.tag.toLowerCase().includes(normalizedQuery) ||
        s.description.toLowerCase().includes(normalizedQuery) ||
        s.keyActions.some((a) => a.toLowerCase().includes(normalizedQuery))
    );
  }, [activeSteps, normalizedQuery]);

  const filteredApproaches = useMemo(() => {
    if (!normalizedQuery) return architecturePillars;
    return architecturePillars.filter(
      (a) =>
        a.title.toLowerCase().includes(normalizedQuery) ||
        a.desc.toLowerCase().includes(normalizedQuery)
    );
  }, [architecturePillars, normalizedQuery]);

  const filteredAdvantages = useMemo(() => {
    if (!normalizedQuery) return advantages;
    return advantages.filter(
      (a) =>
        a.metric.toLowerCase().includes(normalizedQuery) ||
        a.title.toLowerCase().includes(normalizedQuery) ||
        a.desc.toLowerCase().includes(normalizedQuery)
    );
  }, [advantages, normalizedQuery]);

  const filteredUseCases = useMemo(() => {
    if (!normalizedQuery) return useCases;
    return useCases.filter(
      (u) =>
        u.badge.toLowerCase().includes(normalizedQuery) ||
        u.title.toLowerCase().includes(normalizedQuery) ||
        u.scenario.toLowerCase().includes(normalizedQuery) ||
        u.solution.toLowerCase().includes(normalizedQuery)
    );
  }, [useCases, normalizedQuery]);

  const filteredRbac = useMemo(() => {
    if (!normalizedQuery) return rbacMatrix;
    return rbacMatrix.filter(
      (r) =>
        r.role.toLowerCase().includes(normalizedQuery) ||
        r.code.toLowerCase().includes(normalizedQuery) ||
        r.scope.toLowerCase().includes(normalizedQuery) ||
        r.permissions.some((p) => p.toLowerCase().includes(normalizedQuery))
    );
  }, [rbacMatrix, normalizedQuery]);

  if (!isOpen) return null;

  const handleCopySummary = () => {
    navigator.clipboard.writeText(
      `MyBank Collateral Operations Platform (CVMS v4.0) - System Workflow Manual & Architecture Guide\n` +
        `Modules: Valuation Process (VAL-*), Field Investigation (FIV-*), Agency Agreements, Batch Billing & Settlement, UAM & 12 System Masters\n` +
        `Complete documentation available in WORKFLOW_GUIDE_MANUAL.md and Collateral_Valuation_Workflow_Manual.pdf`
    );
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleTrackSwitch = (track: WorkflowTrack) => {
    setWorkflowTrack(track);
    setSelectedStep(1);
  };

  const currentStepObj =
    filteredSteps.find((s) => s.step === selectedStep) || filteredSteps[0] || activeSteps[0];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-xs p-4">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Sticky Project-Template White Header */}
        <div className="bg-white px-6 py-4 flex items-center justify-between gap-4 border-b border-slate-200 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600 shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base font-bold tracking-tight text-slate-900 truncate">
                  System Workflow Manual &amp; Architecture Guide
                </h2>
                <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 text-[11px] font-semibold border border-blue-200">
                  CVMS v4.0 Enterprise
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5 truncate">
                Valuation Process, Field Investigation (FI), Agency Agreements, Batch Billing, UAM &amp; System Masters
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopySummary}
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-100 border border-slate-200 transition-colors cursor-pointer"
              title="Copy Manual Summary"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-slate-500" />}
              <span>{copied ? 'Copied' : 'Copy Summary'}</span>
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-100 border border-slate-200 transition-colors cursor-pointer"
              title="Print Manual"
            >
              <Printer className="w-3.5 h-3.5 text-slate-500" />
              <span>Print</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Manual"
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab Navigation & Live Search Bar */}
        <div className="bg-slate-50 border-b border-slate-200 px-6 py-2.5 flex items-center justify-between gap-3 overflow-x-auto shrink-0">
          <div className="flex items-center gap-1.5 shrink-0">
            {[
              { id: 'WORKFLOW_STEPS' as TabType, label: 'End-to-End Workflows', icon: <Compass className="w-3.5 h-3.5" /> },
              { id: 'ARCHITECTURE' as TabType, label: 'Architecture & Masters', icon: <Layers className="w-3.5 h-3.5" /> },
              { id: 'ADVANTAGES' as TabType, label: 'Governance & Value', icon: <Award className="w-3.5 h-3.5" /> },
              { id: 'USE_CASES' as TabType, label: 'Banking Use Cases', icon: <Building2 className="w-3.5 h-3.5" /> },
              { id: 'RBAC_MATRIX' as TabType, label: 'RBAC Matrix', icon: <Users className="w-3.5 h-3.5" /> },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            ))}
          </div>

          <div className="relative hidden md:block w-52 shrink-0">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Filter current tab..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-7 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>

        {/* Scrollable Modal Body */}
        <div className="p-6 overflow-y-auto flex-1 custom-scrollbar space-y-5">
          {/* TAB 1: WORKFLOW STEPS (VALUATION + FI TRACKS) */}
          {activeTab === 'WORKFLOW_STEPS' && (
            <div className="space-y-5">
              {/* Track Switcher */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50 border border-slate-200 rounded-xl p-3.5">
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-slate-900">
                    {workflowTrack === 'VALUATION'
                      ? 'Collateral Valuation Process — 10-Phase Lifecycle (VAL-*)'
                      : 'Field Investigation (FI) Process — 8-Phase Lifecycle (FIV-*)'}
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {workflowTrack === 'VALUATION'
                      ? 'From LOS ingestion and request-level cross-branch routing through field appraisal, versioning, certification, and batch settlement.'
                      : 'From multi-borrower intake and Physical Verification Unit deduplication through field checks, reopening, and unified invoice settlement.'}
                  </p>
                </div>

                <div className="inline-flex bg-white p-1 rounded-lg border border-slate-200 shrink-0 self-start sm:self-center">
                  <button
                    type="button"
                    onClick={() => handleTrackSwitch('VALUATION')}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                      workflowTrack === 'VALUATION'
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <ClipboardCheck className="w-3.5 h-3.5" />
                    <span>Valuation (10)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleTrackSwitch('FI')}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                      workflowTrack === 'FI'
                        ? 'bg-cyan-700 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <FileCheck2 className="w-3.5 h-3.5" />
                    <span>FI Process (8)</span>
                  </button>
                </div>
              </div>

              {filteredSteps.length === 0 ? (
                <div className="text-center py-10 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-500">
                  No workflow phases matched &ldquo;{searchQuery}&rdquo;. Try clearing the filter or switching tracks.
                </div>
              ) : (
                <>
                  {/* Step Selector Grid */}
                  <div
                    className={`grid grid-cols-2 ${
                      workflowTrack === 'VALUATION' ? 'sm:grid-cols-5' : 'sm:grid-cols-4'
                    } gap-2`}
                  >
                    {filteredSteps.map((st) => {
                      const isSelected = currentStepObj.step === st.step;
                      return (
                        <button
                          key={st.step}
                          type="button"
                          onClick={() => setSelectedStep(st.step)}
                          className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                            isSelected
                              ? workflowTrack === 'VALUATION'
                                ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                                : 'bg-cyan-700 text-white border-cyan-700 shadow-sm'
                              : 'bg-white text-slate-700 border-slate-200 hover:border-blue-300 hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-center justify-between text-[10px] mb-1">
                            <span
                              className={`px-1.5 py-0.5 rounded font-bold ${
                                isSelected ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {st.badge}
                            </span>
                          </div>
                          <div className="text-xs font-semibold leading-snug line-clamp-2">{st.title}</div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Active Step Detail Card */}
                  <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                      <div className="flex items-center gap-3">
                        <span
                          className={`w-8 h-8 rounded-lg text-white flex items-center justify-center font-bold text-sm shrink-0 ${
                            workflowTrack === 'VALUATION' ? 'bg-blue-600' : 'bg-cyan-700'
                          }`}
                        >
                          {currentStepObj.step}
                        </span>
                        <div>
                          <h4 className="text-base font-bold text-slate-900">{currentStepObj.title}</h4>
                          <span className="text-xs font-medium text-slate-500">
                            Responsible Desk: <strong className="text-slate-700">{currentStepObj.tag}</strong>
                          </span>
                        </div>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-md text-xs font-semibold border ${currentStepObj.badgeColor}`}
                      >
                        {currentStepObj.badge} of {activeSteps.length}
                      </span>
                    </div>

                    <p className="text-sm text-slate-700 leading-relaxed">{currentStepObj.description}</p>

                    <div className="bg-slate-50 rounded-xl p-4 border border-slate-200/80">
                      <h5 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2.5 flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <span>Key Governance &amp; Operational Controls</span>
                      </h5>
                      <ul className="space-y-2">
                        {currentStepObj.keyActions.map((action, i) => (
                          <li key={i} className="flex items-start gap-2.5 text-xs text-slate-700 leading-relaxed">
                            <span
                              className={`w-1.5 h-1.5 rounded-full mt-1.5 shrink-0 ${
                                workflowTrack === 'VALUATION' ? 'bg-blue-600' : 'bg-cyan-700'
                              }`}
                            />
                            <span>{action}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <button
                        type="button"
                        disabled={currentStepObj.step === 1}
                        onClick={() => setSelectedStep((prev) => Math.max(1, prev - 1))}
                        className={`text-xs font-semibold px-3 py-1.5 rounded-lg border transition-colors ${
                          currentStepObj.step === 1
                            ? 'text-slate-300 border-slate-200 cursor-not-allowed'
                            : 'text-slate-700 border-slate-300 hover:bg-slate-100 cursor-pointer'
                        }`}
                      >
                        ← Previous Phase
                      </button>
                      <button
                        type="button"
                        disabled={currentStepObj.step === activeSteps.length}
                        onClick={() => setSelectedStep((prev) => Math.min(activeSteps.length, prev + 1))}
                        className={`text-xs font-semibold px-3 py-1.5 rounded-lg text-white transition-colors ${
                          workflowTrack === 'VALUATION'
                            ? 'bg-blue-600 hover:bg-blue-700'
                            : 'bg-cyan-700 hover:bg-cyan-800'
                        } ${currentStepObj.step === activeSteps.length ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'}`}
                      >
                        Next Phase →
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* TAB 2: ARCHITECTURE & SYSTEM MASTERS */}
          {activeTab === 'ARCHITECTURE' && (
            <div className="space-y-5">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                <h3 className="text-sm font-bold text-slate-900">
                  System Architecture, Billing Automation &amp; Master Data Topology
                </h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Built as a real-time React + TypeScript SPA backed by Google Cloud / Firebase Firestore listeners and an Express backend layer—connecting Bank operations, Empanelled Agencies, Agreements, and Settlement workflows.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {filteredApproaches.map((item, idx) => (
                  <div key={idx} className={`p-4 rounded-xl border ${item.tone} space-y-2`}>
                    <div className="flex items-start gap-3">
                      <div className="p-2 bg-white rounded-lg border border-slate-200/70 shrink-0">{item.icon}</div>
                      <div>
                        <h4 className="text-sm font-bold text-slate-900">{item.title}</h4>
                        <p className="text-xs text-slate-600 mt-1 leading-relaxed">{item.desc}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* 12 System Masters Catalog */}
              <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Database className="w-4 h-4 text-blue-600" />
                    <h4 className="text-sm font-bold text-slate-900">12 System Masters &amp; Reference Governance</h4>
                  </div>
                  <span className="text-[11px] font-medium text-slate-500">Dependency-Protected CRUD</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {systemMastersCatalog.map((cat) => (
                    <div key={cat.group} className="bg-slate-50 border border-slate-200/80 rounded-lg p-3">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                        {cat.group}
                      </div>
                      <ul className="space-y-1.5">
                        {cat.items.map((master) => (
                          <li key={master} className="text-xs font-medium text-slate-800 flex items-center gap-2">
                            <FileCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            <span>{master}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: GOVERNANCE & KEY ADVANTAGES */}
          {activeTab === 'ADVANTAGES' && (
            <div className="space-y-5">
              <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-xl p-4">
                <h3 className="text-sm font-bold text-emerald-950">
                  Strategic Operational Value &amp; Risk Governance
                </h3>
                <p className="text-xs text-emerald-800 mt-1">
                  Quantifiable improvements in turnaround speed, FI deduplication savings, contract-enforced billing, and regulatory readiness.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {filteredAdvantages.map((adv, i) => (
                  <div
                    key={i}
                    className="p-4 rounded-xl border border-slate-200 bg-white hover:border-emerald-300 transition-colors space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-800 text-[11px] font-bold border border-emerald-200">
                        {adv.metric}
                      </span>
                      <div className="p-1.5 bg-slate-50 rounded-lg border border-slate-100">{adv.icon}</div>
                    </div>
                    <h4 className="text-sm font-bold text-slate-900">{adv.title}</h4>
                    <p className="text-xs text-slate-600 leading-relaxed">{adv.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: BANKING USE CASES */}
          {activeTab === 'USE_CASES' && (
            <div className="space-y-4">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                <h3 className="text-sm font-bold text-slate-900">
                  Real-World Banking, Credit Underwriting &amp; Settlement Scenarios
                </h3>
                <p className="text-xs text-slate-600 mt-1">
                  Production workflows demonstrating multi-collateral isolation, FI unit deduplication, cross-branch routing, and automated OGL batch settlement.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3.5">
                {filteredUseCases.map((uc, i) => (
                  <div key={i} className="border border-slate-200 rounded-xl p-4 bg-white space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200 text-xs font-semibold">
                        {uc.badge}
                      </span>
                      <span className="text-xs text-slate-400 font-mono">Case 0{i + 1}</span>
                    </div>

                    <h4 className="text-sm font-bold text-slate-900">{uc.title}</h4>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className="bg-rose-50/50 border border-rose-100 rounded-lg p-3">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-rose-800 block mb-1">
                          Banking Challenge
                        </span>
                        <p className="text-xs text-slate-700 leading-relaxed">{uc.scenario}</p>
                      </div>
                      <div className="bg-emerald-50/50 border border-emerald-100 rounded-lg p-3">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 block mb-1">
                          Platform Execution
                        </span>
                        <p className="text-xs text-slate-700 leading-relaxed">{uc.solution}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 5: LIVE RBAC MATRIX */}
          {activeTab === 'RBAC_MATRIX' && (
            <div className="space-y-4">
              <div className="bg-indigo-50/70 border border-indigo-200/80 rounded-xl p-4">
                <h3 className="text-sm font-bold text-indigo-950">
                  Live Role-Based Access Control (RBAC) &amp; Billing Governance Matrix
                </h3>
                <p className="text-xs text-indigo-800 mt-1">
                  Enforced dynamically across navigation, operational modals, and agency billing portals—covering 16 Operational Capabilities and 6 Agency Billing Capabilities across 7 system roles.
                </p>
              </div>

              <div className="border border-slate-200 rounded-xl overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                    <tr>
                      <th className="px-4 py-3 whitespace-nowrap">Stakeholder Role</th>
                      <th className="px-4 py-3 whitespace-nowrap">System Role Code</th>
                      <th className="px-4 py-3 whitespace-nowrap">Scope</th>
                      <th className="px-4 py-3">Permitted Capabilities</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 bg-white">
                    {filteredRbac.map((row) => (
                      <tr key={row.code} className="hover:bg-slate-50/70 transition-colors">
                        <td className="px-4 py-3 font-semibold text-slate-900 whitespace-nowrap">{row.role}</td>
                        <td className="px-4 py-3 font-mono text-[11px] text-blue-700 whitespace-nowrap">{row.code}</td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border ${
                              row.scope === 'Bank Internal'
                                ? 'bg-blue-50 text-blue-700 border-blue-200'
                                : 'bg-purple-50 text-purple-700 border-purple-200'
                            }`}
                          >
                            {row.scope}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1.5">
                            {row.permissions.map((perm) => (
                              <span
                                key={perm}
                                className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-medium border border-slate-200/80"
                              >
                                {perm}
                              </span>
                            ))}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Sticky Project-Template Footer */}
        <div className="bg-slate-50 border-t border-slate-200 px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>RBI Master Directions Aligned · Real-Time Firestore Audit Logging</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              Close
            </button>
            <button
              type="button"
              onClick={() => downloadCollateralWorkflowManualPdf()}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 transition-colors cursor-pointer inline-flex items-center gap-1.5 shadow-xs"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download PDF Manual</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
