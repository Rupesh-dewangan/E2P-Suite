import { jsPDF } from 'jspdf';

export function createCollateralWorkflowManualPdf(): jsPDF {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 40;
  const contentWidth = pageWidth - margin * 2;
  let currentY = margin;

  function renderRunningHeader() {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(120, 130, 145);
    doc.text('MYBANK COLLATERAL OPS PLATFORM | SYSTEM WORKFLOW MANUAL & ARCHITECTURE GUIDE (V4.0)', margin, 26);
    doc.setDrawColor(220, 226, 235);
    doc.setLineWidth(0.75);
    doc.line(margin, 32, pageWidth - margin, 32);
  }

  function checkPageBreak(requiredHeight: number) {
    if (currentY + requiredHeight > pageHeight - 48) {
      doc.addPage();
      currentY = margin + 12;
      renderRunningHeader();
    }
  }

  function renderSectionHeading(title: string) {
    checkPageBreak(42);
    currentY += 6;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12.5);
    doc.setTextColor(10, 25, 55);
    doc.text(title, margin, currentY);
    doc.setDrawColor(37, 99, 235);
    doc.setLineWidth(1.5);
    doc.line(margin, currentY + 5, margin + 185, currentY + 5);
    currentY += 20;
  }

  function renderFooter(pageNum: number, totalPages: number) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(135, 145, 160);
    doc.setDrawColor(220, 226, 235);
    doc.setLineWidth(0.75);
    doc.line(margin, pageHeight - 30, pageWidth - margin, pageHeight - 30);
    doc.text(
      'CONFIDENTIAL | MYBANK COLLATERAL VALUATION, FIELD INVESTIGATION & SETTLEMENT PLATFORM',
      margin,
      pageHeight - 17
    );
    doc.text(`Page ${pageNum} of ${totalPages}`, pageWidth - margin - 52, pageHeight - 17);
  }

  // ================= PAGE 1: COVER BANNER & EXECUTIVE SUMMARY =================
  doc.setFillColor(8, 18, 38); // #081226
  doc.roundedRect(margin, currentY, contentWidth, 114, 5, 5, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(255, 255, 255);
  doc.text('MyBank Collateral Operations Platform (CVMS v4.0)', margin + 18, currentY + 30);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.setTextColor(186, 210, 245);
  doc.text('System Workflow Manual & Architecture Guide', margin + 18, currentY + 49);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(148, 173, 205);
  doc.text('Modules: Valuation Process  |  Field Investigation (FI)  |  Agency Agreements  |  Batch Billing  |  UAM & Masters', margin + 18, currentY + 76);
  doc.text('Document ID: CVMS-ARCH-MANUAL-2026-V4.0   |   Effective: November 2026   |   Governance: RBI & Audit Ready', margin + 18, currentY + 93);

  currentY += 130;

  // Executive Overview Box
  const execSummary =
    'The MyBank Collateral Operations Platform is a unified, real-time banking operations suite engineered to orchestrate Collateral Valuations (VAL-*), Field Investigations (FIV-*), Empanelled Agency Agreements, Automated Geo-Distance Batch Invoicing, and Role-Based Access Governance. Powered by Google Cloud / Firestore real-time state synchronization, the platform connects upstream Loan Origination Systems (LOS), internal Credit, Technical, and Branch desks, and external empanelled agencies under strict maker-checker control and immutable audit logging.';
  const execLines = doc.splitTextToSize(execSummary, contentWidth - 28);
  const execBoxHeight = 32 + execLines.length * 11.5;

  doc.setFillColor(245, 248, 255);
  doc.setDrawColor(190, 210, 245);
  doc.roundedRect(margin, currentY, contentWidth, execBoxHeight, 4, 4, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(15, 35, 75);
  doc.text('Executive Summary & Platform Scope', margin + 14, currentY + 18);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(55, 70, 90);
  doc.text(execLines, margin + 14, currentY + 33);

  currentY += execBoxHeight + 16;

  // ================= SECTION 1: COLLATERAL VALUATION WORKFLOW =================
  renderSectionHeading('1. Collateral Valuation Process - End-to-End Lifecycle (10 Phases)');

  const valuationPhases = [
    {
      step: 'Phase 1',
      title: 'LOS Ingestion & Manual Valuation Initiation',
      desk: 'Source LOS API / Branch Ops Maker',
      desc: 'Applications ingest from upstream LOS platforms (FinnOne Neo, LOS-Prime) or are created manually. Captures applicant metadata, loan product, loan amount, originating branch, and initiation code (NEW, SUBSEQUENT, DESKTOP) into the single-row Valuation Applications worklist.',
    },
    {
      step: 'Phase 2',
      title: 'Multi-Collateral Isolation & Request-Level Service Branch Routing',
      desk: 'Branch Ops / Technical Officer',
      desc: 'Each pledged property is isolated as an independent collateral record (COL-01, COL-02) with its own property type, APF/Non-APF service tier, and address. When a property lies outside the originating branch jurisdiction, request-level Service Branch routing reassigns servicing cleanly per mandate.',
    },
    {
      step: 'Phase 3',
      title: 'Empanelled Agency Allocation & Dual-Valuation Enforcement',
      desk: 'Technical Officer / Credit Risk',
      desc: 'Active empanelled agencies mapped to the servicing branch and holding a valid Agency Agreement are assigned per collateral without cross-contamination. High-ticket facilities support independent parallel/dual valuation mandates to prevent collusion.',
    },
    {
      step: 'Phase 4',
      title: 'Agency Mandate Acceptance & Child Field Valuer Dispatch',
      desk: 'Valuation Agency Admin (Parent ID)',
      desc: 'Parent Agency Admins receive real-time mandate notifications in the Vendor Portal, acknowledge within SLA windows, and dispatch tasks to IBBI-registered Child Field Valuers mapped to the branch jurisdiction.',
    },
    {
      step: 'Phase 5',
      title: 'Physical Site Inspection & Geo-Distance Measurement',
      desk: 'Field Valuation Engineer (Child ID)',
      desc: 'The field valuer verifies physical boundaries (N/S/E/W), occupancy, structural condition, construction stage, and captures site photos and actual travel distance (km) against the agency agreement service geo-limit.',
    },
    {
      step: 'Phase 6',
      title: 'Valuation Report Compilation, Versioning & Digital Submission',
      desk: 'Agency Admin / Field Valuer',
      desc: 'Computes Fair Market Value (FMV), Realizable Value (RV), Distress Sale Value (DSV), and Circle/Ready Reckoner rates. Submits signed valuation PDFs and structured figures, maintaining full version history (v1, v2, ...) per request.',
    },
    {
      step: 'Phase 7',
      title: 'Bank Technical Scrutiny, Query Chat & SLA Pause Loop',
      desk: 'Legal & Technical Officer / Credit Risk',
      desc: 'Bank reviewers verify circle rate compliance, dual-valuation variance, and technical remarks. Discrepancies trigger targeted request-level queries via Query Chat, pausing the SLA clock until the agency resubmits a revised version.',
    },
    {
      step: 'Phase 8',
      title: 'Subsequent Re-Appraisal, Cancellation & Waive-Off Governance',
      desk: 'Technical Officer / Bank Admin',
      desc: 'Supports tranche/subsequent re-appraisals for under-construction disbursements. Defective or substituted securities can be Cancelled or Waived Off with mandatory Reason Codes, immediately revoking active mandates and logging to the immutable Audit Register.',
    },
    {
      step: 'Phase 9',
      title: 'Final Certification, LTV Assessment & LOS Status Sync',
      desk: 'Credit Risk Manager',
      desc: 'Certified valuation figures are accepted and locked for Loan-to-Value (LTV) sanction decisions. LOS status indicators remain synchronized across the application lifecycle.',
    },
    {
      step: 'Phase 10',
      title: 'Automated Unbilled Accrual & Monthly Batch Settlement',
      desk: 'Agency Billing & Bank Finance',
      desc: 'Accepted VAL-* requests flow automatically into the agency Unbilled Cases queue with pre-matched Agreement Tariff rates and automatic Out-of-Geo-Limit (OGL) excess-km surcharges for consolidated GST batch invoicing.',
    },
  ];

  valuationPhases.forEach((p) => {
    const descLines = doc.splitTextToSize(p.desc, contentWidth - 22);
    const boxH = 38 + descLines.length * 10.5;
    checkPageBreak(boxH + 8);

    doc.setFillColor(252, 253, 255);
    doc.setDrawColor(222, 230, 242);
    doc.roundedRect(margin, currentY, contentWidth, boxH, 3, 3, 'FD');

    doc.setFillColor(37, 99, 235);
    doc.roundedRect(margin + 8, currentY + 7, 50, 14, 2, 2, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(255, 255, 255);
    doc.text(p.step, margin + 15, currentY + 17);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(18, 30, 52);
    doc.text(p.title, margin + 65, currentY + 17);

    doc.setFont('helvetica', 'italic');
    doc.setFontSize(7.5);
    doc.setTextColor(95, 110, 130);
    doc.text(`Desk: ${p.desk}`, margin + 65, currentY + 27);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(65, 75, 92);
    doc.text(descLines, margin + 11, currentY + 38);

    currentY += boxH + 7;
  });

  // ================= SECTION 2: FIELD INVESTIGATION (FI) WORKFLOW =================
  renderSectionHeading('2. Field Investigation (FI) Process - End-to-End Lifecycle (8 Phases)');

  const fiPhases = [
    {
      step: 'FI Step 1',
      title: 'Multi-Borrower & Multi-Address FI Intake',
      desk: 'LOS API / Branch Ops Maker',
      desc: 'Creates FI applications linked to loan IDs capturing multiple borrower roles (Primary Applicant, Co-Applicant, Guarantor, Director/Partner, Tenant, Seller) and address categories (Residence, Permanent, Business, Office, Factory).',
    },
    {
      step: 'FI Step 2',
      title: 'Address Linking & Physical Verification Unit Consolidation',
      desk: 'Branch Ops / FI Desk',
      desc: 'Deduplicates shared physical premises across co-borrowers into canonical Physical Verification Units (UNIT-001, UNIT-002). A single site visit verifies all linked borrowers at the same address, eliminating duplicate agency fees.',
    },
    {
      step: 'FI Step 3',
      title: 'FI Agency Mandate Allocation & Cross-Branch Servicing',
      desk: 'FI Operations / Technical Officer',
      desc: 'Assigns empanelled FI agencies per Physical Verification Unit (FIV-*) based on service branch jurisdiction, service tier (FI Residence / FI Business), and active Agency Agreement tariff schedules.',
    },
    {
      step: 'FI Step 4',
      title: 'FI Investigator Dispatch & Physical Verification Visit',
      desk: 'FI Agency Portal / Field Investigator',
      desc: 'Agency acknowledges the FI mandate, dispatches a field investigator, conducts premises verification, captures occupancy status, neighbor reference checks, geo-tagged photos, and logs actual travel distance (km).',
    },
    {
      step: 'FI Step 5',
      title: 'FI Report Submission & Outcome Grading',
      desk: 'FI Agency Investigator / Admin',
      desc: 'Submits structured verification findings for each linked borrower along with signed PDF evidence and assigns standardized outcome grades: POSITIVE, NEGATIVE, or REFER_TO_CREDIT.',
    },
    {
      step: 'FI Step 6',
      title: 'Bank FI Review, Reopen & Versioned Resubmission',
      desk: 'Credit Risk / Legal & Technical Officer',
      desc: 'Reviewers scrutinize neighbor checks, occupancy remarks, and uploaded proofs via the FI Report Review modal. Ambiguous reports can be queried or formally Reopened for versioned field re-verification.',
    },
    {
      step: 'FI Step 7',
      title: 'Unit Acceptance, Cancellation or Waive-Off',
      desk: 'Credit Risk / Technical Officer',
      desc: 'Each Physical Verification Unit is independently Accepted, Cancelled, or Waived Off with audit attribution, allowing partial progress without stalling sibling verification units.',
    },
    {
      step: 'FI Step 8',
      title: 'FI Billing Integration & Invoice Drilldown',
      desk: 'Billing Hub & Bank Finance',
      desc: 'Accepted FIV-* mandates accrue in the unified Batch Invoicing Hub (supporting base visit fee plus additional linked-borrower verification fees or zero-charge linked rules). Clicking an FI App No inside an invoice opens a focused read-only Physical Verification Units view.',
    },
  ];

  fiPhases.forEach((p) => {
    const descLines = doc.splitTextToSize(p.desc, contentWidth - 22);
    const boxH = 38 + descLines.length * 10.5;
    checkPageBreak(boxH + 8);

    doc.setFillColor(249, 252, 255);
    doc.setDrawColor(210, 226, 245);
    doc.roundedRect(margin, currentY, contentWidth, boxH, 3, 3, 'FD');

    doc.setFillColor(14, 116, 144); // cyan-700
    doc.roundedRect(margin + 8, currentY + 7, 50, 14, 2, 2, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(255, 255, 255);
    doc.text(p.step, margin + 15, currentY + 17);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(18, 30, 52);
    doc.text(p.title, margin + 65, currentY + 17);

    doc.setFont('helvetica', 'italic');
    doc.setFontSize(7.5);
    doc.setTextColor(85, 105, 125);
    doc.text(`Desk: ${p.desk}`, margin + 65, currentY + 27);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(65, 75, 92);
    doc.text(descLines, margin + 11, currentY + 38);

    currentY += boxH + 7;
  });

  // ================= SECTION 3: ARCHITECTURE, BILLING ENGINE & SYSTEM MASTERS =================
  renderSectionHeading('3. Platform Architecture, Agreements, Billing Engine & System Masters');

  const archBlocks = [
    {
      title: '1. Domain-Driven Isolation (Collateral & Physical Verification Units)',
      detail:
        'Valuation Collaterals (COL-*) and FI Physical Verification Units (UNIT-*) are modeled as autonomous domain entities. Each carries its own servicing branch, agency mandate, SLA timer, query thread, report version history, and billing line item without cross-contamination.',
    },
    {
      title: '2. Real-Time Cloud Sync (React + TypeScript + Firebase Firestore + Express)',
      detail:
        'Frontend SPA connects to Google Cloud Firestore via real-time listeners (onSnapshot) for instantaneous propagation of assignments, reports, queries, invoices, and RBAC changes across Bank and Agency portals, backed by an Express server layer for API and document delivery.',
    },
    {
      title: '3. Agency Agreement Master & Automated Geo-Distance Tariff Engine',
      detail:
        'Six-part contractual framework: Agency Profile & Registration, Auto-Derived Contract Validity, Multi-Branch Jurisdiction Scope, Service Tier x Initiation Code Tariff Matrix, Service Geo Limit (KM), and Mapped Extra Charges (PER_KM, FIXED, PERCENT). Automatically computes Out-of-Geo-Limit (OGL) travel allowances from Actual Distance vs. Geo Limit.',
    },
    {
      title: '4. Unified Batch Invoicing, Draft Privacy & 3-Way Settlement',
      detail:
        'Agencies bundle accepted VAL-* and FIV-* requests into monthly batch invoices with automatic tariff matching, request-wise distance visibility, extra charges, discounts, and 18% GST (CGST 9% + SGST 9%). Draft invoices remain strictly hidden from Bank users until formally submitted. Bank Finance validates, disputes (allowing Agency Edit & Resubmit), or settles with payment reference and PDF tax invoice export.',
    },
    {
      title: '5. Simplified Multi-Branch Jurisdiction & Hierarchy Controls',
      detail:
        'Unified Branch Selector allows Bank Admins to assign Single Branch, Multi-Branch Cluster, or Pan-India scope using instant search, multi-select Region and State filters, one-click Select Shown / Clear All, and removable branch chips.',
    },
    {
      title: '6. Complete 12-Module System Masters & Dependency Guardrails',
      detail:
        'Geo Hierarchy (Region, State, City, Branch Masters) + Commercial/Operational Masters (Agency Type, Service Tier, Extra Charges, Initiation Code, SLA & TAT Rules, Reason Codes, Source LOS Systems) + Security Audit Logs. Deletion guardrails block removal of master records actively referenced by branches, agreements, or applications.',
    },
  ];

  archBlocks.forEach((b) => {
    const lines = doc.splitTextToSize(b.detail, contentWidth - 20);
    const boxH = 26 + lines.length * 10.5;
    checkPageBreak(boxH + 7);

    doc.setFillColor(248, 250, 254);
    doc.setDrawColor(215, 225, 240);
    doc.roundedRect(margin, currentY, contentWidth, boxH, 3, 3, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.8);
    doc.setTextColor(22, 42, 78);
    doc.text(b.title, margin + 10, currentY + 15);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(65, 75, 90);
    doc.text(lines, margin + 10, currentY + 26);

    currentY += boxH + 6;
  });

  // ================= SECTION 4: STRATEGIC ADVANTAGES & GOVERNANCE =================
  renderSectionHeading('4. Strategic Advantages, Security & Regulatory Governance');

  const advantages = [
    {
      metric: '60% Faster TAT',
      title: 'End-to-End Turnaround Time Compression',
      desc: 'Real-time dispatch, SLA pause controls during queries, and direct digital reporting reduce valuation and FI turnaround from 7-12 days down to 24-72 hours.',
    },
    {
      metric: 'Zero Duplicate Visits',
      title: 'FI Physical Verification Unit Consolidation',
      desc: 'Linking co-applicants and guarantors sharing the same physical premises into one Verification Unit avoids redundant site visits and cuts FI billing leakage.',
    },
    {
      metric: 'Contract-Enforced Billing',
      title: 'Automated Tariff & Geo-Limit Reconciliation',
      desc: 'Every billed mandate inherits its exact Agreement Tariff, Initiation Code multiplier, and OGL per-km surcharge, eliminating manual invoice discrepancies.',
    },
    {
      metric: 'Strict Draft Isolation',
      title: 'Clean Bank-Agency Financial Boundary',
      desc: 'Unfinished draft invoices remain private to the Agency until formally submitted. Invoice deletion is strictly locked to authorized Super Admin credentials with confirmation.',
    },
    {
      metric: 'Full Audit & Purge Control',
      title: 'RBI Compliance & Audited Agency Records Purge',
      desc: 'Immutable audit logs capture every assignment, report version, cancellation, waive-off, and settlement. Dedicated Agency Records Purge enforces reason codes and typed confirmation.',
    },
    {
      metric: 'Live Dynamic RBAC',
      title: 'Granular Operational & Billing Segregation',
      desc: 'Independent Operational RBAC (16 capabilities) and Vendor Billing RBAC (6 capabilities) enforce strict maker-checker segregation and prevent blind dual-valuation collusion.',
    },
  ];

  advantages.forEach((adv) => {
    const lines = doc.splitTextToSize(adv.desc, contentWidth - 20);
    const boxH = 28 + lines.length * 10.5;
    checkPageBreak(boxH + 6);

    doc.setFillColor(244, 252, 247);
    doc.setDrawColor(196, 232, 212);
    doc.roundedRect(margin, currentY, contentWidth, boxH, 3, 3, 'FD');

    doc.setFillColor(16, 145, 100);
    doc.roundedRect(margin + 8, currentY + 6, 92, 13, 2, 2, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.2);
    doc.setTextColor(255, 255, 255);
    doc.text(adv.metric, margin + 13, currentY + 15);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.8);
    doc.setTextColor(18, 48, 34);
    doc.text(adv.title, margin + 108, currentY + 15.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(50, 72, 60);
    doc.text(lines, margin + 10, currentY + 28);

    currentY += boxH + 6;
  });

  // ================= SECTION 5: REAL-WORLD BANKING USE CASES =================
  renderSectionHeading('5. Real-World Banking & Credit Underwriting Use Cases');

  const useCases = [
    {
      title: 'Use Case 1: Multi-Property SME Loan Against Property (LAP) with Cross-Branch Servicing',
      challenge:
        'A Bengaluru-originated INR 50M SME facility is secured by a residential flat in HSR Layout, a warehouse in Pune, and an office in Mumbai BKC.',
      solution:
        'Technical Officers map three independent collaterals under one Application ID, route each request to its local Servicing Branch, and assign specialized regional agencies simultaneously with independent SLA and billing attribution.',
    },
    {
      title: 'Use Case 2: Multi-Borrower FI Deduplication via Physical Verification Units',
      challenge:
        'A Home Loan has a Primary Applicant and two Co-Applicants residing at the same address, plus a Guarantor at a separate business office.',
      solution:
        'Address Linking merges the three co-residents into UNIT-001 (single site visit with linked-borrower verification checks) while isolating the Guarantor office as UNIT-002, preventing triple visit billing.',
    },
    {
      title: 'Use Case 3: Under-Construction Tranche Disbursement & Subsequent Re-Appraisal',
      challenge:
        'A borrower draws construction-linked tranches requiring initial dual valuation followed by periodic slab-completion revisits.',
      solution:
        'Initial mandates enforce dual valuation; subsequent tranches trigger SUBSEQUENT initiation codes with reduced revisit tariff multipliers and preserve complete report version history (v1 -> v2 -> v3).',
    },
    {
      title: 'Use Case 4: Mid-Sanction Title Defect Cancellation & Security Substitution',
      challenge:
        'During scrutiny, Collateral #2 shows an unresolved zoning defect and the borrower substitutes an alternate property.',
      solution:
        'Officer executes Cancel Collateral with reason code TITLE_DEFECT_DISCLOSED (or Waive Off where permitted), revoking active agency visits immediately, logging to the Audit Register, and adding Collateral #3 cleanly.',
    },
    {
      title: 'Use Case 5: Unified Valuation + FI Month-End Batch Settlement with OGL Calculation',
      challenge:
        'An empanelled agency completes 120 Valuation and FI mandates across 15 branches, including outstation properties beyond the 25 km geo limit.',
      solution:
        'Unbilled Cases auto-applies Agreement Tariffs and OGL per-km surcharges from actual travel distances. Agency drafts, reviews, and submits one GST batch invoice; Bank Finance drills directly into each Valuation/FI unit and settles electronically.',
    },
  ];

  useCases.forEach((uc) => {
    const chalLines = doc.splitTextToSize(uc.challenge, contentWidth - 78);
    const solLines = doc.splitTextToSize(uc.solution, contentWidth - 78);
    const boxH = 26 + chalLines.length * 10 + solLines.length * 10 + 10;
    checkPageBreak(boxH + 8);

    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(215, 225, 240);
    doc.roundedRect(margin, currentY, contentWidth, boxH, 3, 3, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(15, 30, 65);
    doc.text(uc.title, margin + 10, currentY + 14);

    let yCursor = currentY + 26;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(175, 42, 52);
    doc.text('Challenge:', margin + 10, yCursor);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(60, 70, 85);
    doc.text(chalLines, margin + 68, yCursor);

    yCursor += chalLines.length * 10 + 5;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(18, 125, 78);
    doc.text('Solution:', margin + 10, yCursor);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(60, 70, 85);
    doc.text(solLines, margin + 68, yCursor);

    currentY += boxH + 7;
  });

  // ================= SECTION 6: LIVE RBAC GOVERNANCE MATRIX =================
  renderSectionHeading('6. Live Role-Based Access Control (RBAC) Governance Matrix');

  const rbacRows = [
    {
      role: 'Bank Super Admin',
      code: 'BANK_ADMIN',
      scope: 'Bank Internal',
      perms: 'Full Control: Dashboard, Valuation & FI Process, Approvals, Agency Agreements, Employee & Vendor UAM, Live RBAC Matrix, Agency Records Purge, all 12 System Masters, Submitted Invoice Settlement & Admin Delete.',
    },
    {
      role: 'Branch Operations Maker',
      code: 'BRANCH_OPS',
      scope: 'Bank Internal',
      perms: 'Dashboard, Initiate Valuation & FI Requests, Upload Documents, Raise/Respond Queries, Branch-Scoped Worklist (no final report certification or master edits).',
    },
    {
      role: 'Credit Risk Manager',
      code: 'CREDIT_RISK_MANAGER',
      scope: 'Bank Internal',
      perms: 'Dashboard, Valuation & FI Initiation, Final Valuation & FI Report Approval, Query & Exception Workspaces, Agency Agreements View/Manage, Submitted Invoice Review & Settlement.',
    },
    {
      role: 'Legal & Technical Officer',
      code: 'LEGAL_TECHNICAL_OFFICER',
      scope: 'Bank Internal',
      perms: 'Dashboard, Technical Review & Certification of Valuation & FI Reports, Query & Exception Handling, Collateral Cancellation/Waive-Off, Agency Agreements & Masters Configuration.',
    },
    {
      role: 'Read-Only / Sales Tracker',
      code: 'VIEW_ONLY',
      scope: 'Bank Internal',
      perms: 'Read-only visibility into Dashboard, Valuation Process, and FI Process status trackers. No create, modify, approval, billing, or administrative privileges.',
    },
    {
      role: 'Agency Parent Admin',
      code: 'VENDOR_PARENT_ADMIN',
      scope: 'External Agency',
      perms: 'Vendor Dashboard, Valuation/FI Mandate Queue (all mapped branches), Acknowledge & Dispatch to Child Valuers, Submit Reports, Unbilled Cases, Draft/Submit Batch Invoices, Extra Charges & Disputes.',
    },
    {
      role: 'Field Valuer / Investigator',
      code: 'VENDOR_FIELD_VALUER',
      scope: 'External Agency',
      perms: 'Branch-Scoped Assigned Queue, Site Inspections, Geo-Tagged Photos & Distance Logging, Valuation/FI Report Submission, Query Resolution, and Billing Capabilities governed by Vendor Billing RBAC.',
    },
  ];

  rbacRows.forEach((r) => {
    const pLines = doc.splitTextToSize(r.perms, contentWidth - 165);
    const boxH = Math.max(30, 14 + pLines.length * 10);
    checkPageBreak(boxH + 6);

    doc.setFillColor(248, 250, 253);
    doc.setDrawColor(218, 228, 242);
    doc.roundedRect(margin, currentY, contentWidth, boxH, 2.5, 2.5, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(20, 35, 60);
    doc.text(r.role, margin + 8, currentY + 12);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.8);
    doc.setTextColor(37, 99, 235);
    doc.text(r.code, margin + 8, currentY + 21.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.8);
    doc.setTextColor(100, 112, 130);
    doc.text(r.scope, margin + 8, currentY + 30);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(55, 65, 82);
    doc.text(pLines, margin + 158, currentY + 13);

    currentY += boxH + 5;
  });

  // Stamp running footers on every page
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    renderFooter(i, totalPages);
  }

  return doc;
}

export function downloadCollateralWorkflowManualPdf(): void {
  const doc = createCollateralWorkflowManualPdf();
  doc.save('Collateral_Valuation_Workflow_Manual.pdf');
}
