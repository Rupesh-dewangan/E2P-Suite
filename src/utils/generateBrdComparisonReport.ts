import { jsPDF } from 'jspdf';

export interface BrdComparisonRow {
  area: string;
  brdRequirement: string;
  currentImplementation: string;
  status: 'Fully Aligned' | 'Aligned (Streamlined)' | 'Mostly Aligned' | 'Different by Design' | 'Partial' | 'Missing';
}

export const BRD_COMPARISON_ROWS: BrdComparisonRow[] = [
  {
    area: 'Workflow Structure',
    brdRequirement:
      '18 linear micro-steps: Initiation, KYC, Credit/CIBIL, NCM, Docs, RCU, Committee, Drafting, Legal Review, PDF, Email, Vendor Exec, Upload, Legal Verify, OMNI, VCS, Active, Closed.',
    currentImplementation:
      '5 consolidated stages with inline role-gated sub-phases: 1A/1B (Initiation & CIBIL -> Authorized NCM Reco), 2 (Verification, RCU, Charges & Checklist), 3 (Committee Approval), 4 (Legal Drafting & Lock), 5A/5B (Execution & Final Legal Sign-Off).',
    status: 'Aligned (Streamlined)',
  },
  {
    area: 'Roles & RBAC',
    brdRequirement:
      '6 distinct roles (Initiator, Credit Reviewer, NCM, RCU, Committee Member, Legal User, System Admin) managed via configurable UAM RBAC matrix.',
    currentImplementation:
      'Configurable UAM RBAC matrix covering Initiator/Ops, Authorized NCM & Committee role (agreementNcmApproval), and Legal Officer (agreementLegalConcurrence). Gap: No separate RCU role or NCM vs. Committee split.',
    status: 'Partial',
  },
  {
    area: 'API Verification Framework',
    brdRequirement:
      'Insight (duplicate/intelligence check), NSDL PAN, CIBIL, Bank Account, ITR, GST, UDYAM, OMNI DMS, and VCS (auto vendor user creation). Hard stop on API failure.',
    currentImplementation:
      'Configurable API checks for PAN, GST, UDYAM, ITR, Bank Penny Drop, CIBIL + RBI/IBA caution lists with mandatory verification gates. Gap: No Insight duplicate check, OMNI DMS integration, or VCS automated Vendor UAM provisioning.',
    status: 'Mostly Aligned',
  },
  {
    area: 'Credit & CIBIL Rules',
    brdRequirement:
      'API CIBIL pull evaluated against Admin-configurable Go / No-Go rules. Requests marked No-Go automatically close and cannot proceed.',
    currentImplementation:
      'CIBIL pull capturing CMR Rank, Principal Score, RBI/IBA caution status, and Favorable/Conditional/Adverse outcome. Gap: No configurable Go/No-Go threshold rule engine or automatic closure on No-Go.',
    status: 'Partial',
  },
  {
    area: 'NCM Review & Maker-Checker',
    brdRequirement:
      'Dedicated NCM review post-credit check with Approve / Reject / Send Back, mandatory remarks, and full correspondence history.',
    currentImplementation:
      'Embedded as Stage 1B (Authorized NCM Role Only) right inside Stage 1 without adding an extra step. Initiator submits 1A -> locks for Initiator -> routes to NCM Pending My Action queue with Recommend / Send Back / Reject & audit trail.',
    status: 'Fully Aligned',
  },
  {
    area: 'Document Collection & Checklist',
    brdRequirement:
      'Configurable checklist by Product + Vendor Constitution + Request Type (New vs. Renewal); progressive upload; PDF-only format; max 10 MB per file.',
    currentImplementation:
      'Configurable checklist mapped by Agency Type (mandatory/optional), progressive upload with upload date column and "Add more document" action. Gap: Not split by New vs. Renewal or Constitution, and no strict PDF/10 MB validation.',
    status: 'Mostly Aligned',
  },
  {
    area: 'RCU Verification',
    brdRequirement:
      'Separate RCU role; document-level Screen vs. Sample marking; mandatory report for sampled docs (Positive / Negative / CPV / Refer); Negative/CPV/Refer auto-routes back to NCM for concurrence.',
    currentImplementation:
      'Separate RCU section inside Stage 2 with Positive / Refer / Negative / Waived status and mandatory report upload. Gap: No document-level Screen vs. Sample tagging, no CPV outcome, and no automatic NCM concurrence exception loop.',
    status: 'Partial',
  },
  {
    area: 'Committee Approval',
    brdRequirement:
      'Final business approval before agreement generation with Approve / Reject / Clarification Required back to Initiator with mandatory remarks.',
    currentImplementation:
      'Dedicated role-gated Stage 3 (Committee Approval) post-Verification & pre-Legal Drafting with Approve / Reject / Return to Verification, resolution ref no, meeting date, chairperson, quorum, fee cap, and sanction conditions.',
    status: 'Fully Aligned',
  },
  {
    area: 'Agreement Drafting, Templates & Legal',
    brdRequirement:
      'Configurable templates (New/Renewal/Amendment), version control, Legal review & modified draft upload, final PDF generation, Email to Vendor, vendor executed upload, and Legal verification.',
    currentImplementation:
      'System Masters Agreement Templates (New/Renewal/Amendment) with auto-variable merge, inline Legal Vetting editor with automatic zero-deviation detection + draft freeze/lock, Stage 5A Execution Capture + Stage 5B Final Legal Sign-Off. Gap: No downloadable agreement PDF export or Email-to-Vendor / vendor portal upload.',
    status: 'Mostly Aligned',
  },
  {
    area: 'Renewal & Amendment Workflow',
    brdRequirement:
      'Streamlined flow that skips Credit Review, NCM, RCU, and Committee completely (Initiation -> Docs -> Drafting -> Legal -> Execution -> Close).',
    currentImplementation:
      'Starts at Stage 2 (Verification & Commercials) -> Stage 3 (Committee Approval) -> Legal -> Execution with mandatory business justification, versioned Charge Matrix (v1.0 -> v2.0), duplicate-request guard, superseded-request lock, and optional Zero-Deviation Fast-Track.',
    status: 'Different by Design',
  },
  {
    area: 'Deviation Management',
    brdRequirement:
      'Dedicated deviation raising against any requirement across stages with configurable multi-level approving authority, Send Back, and Reject.',
    currentImplementation:
      'Captures automatic Legal clause-deviation detection & deviation notes at Stage 4. Gap: No standalone multi-level Deviation Management workflow.',
    status: 'Missing',
  },
  {
    area: 'Templates, Draft Expiry & Search',
    brdRequirement:
      'Email, Agreement, Checklist & Committee Note templates with versioning; 30-day draft auto-expiry; Search + Filters (Stage, Constitution, Product, Request Type, Status, Date Range).',
    currentImplementation:
      'Agreement & Checklist templates; Save/Resume drafts; default Pending My Action actionable queue; Search + Stage + Status filters. Gap: No Email/Committee Note templates, no 30-day draft expiry, and no Constitution/Date Range filters.',
    status: 'Partial',
  },
  {
    area: 'Audit Trail, SLA & MIS Reporting',
    brdRequirement:
      'Field-level diff logs, document upload/download logs, configurable per-stage SLA & multi-level escalations, and 15 Operational, TAT/SLA & Compliance MIS reports.',
    currentImplementation:
      'Stage/action/actor/timestamp Audit Trail modal and charge/agreement version history. Gap: No field-level diff log, no per-stage SLA escalation engine, and no dedicated Agreement MIS report suite.',
    status: 'Partial',
  },
];

export const OUR_ADVANTAGES = [
  {
    title: '1. Consolidated 5-Stage Architecture with Inline Sub-Phases (vs. 18 Micro-Steps)',
    detail:
      'An 18-step linear tracker introduces handoff friction, fragmented UI screens, and inflated turnaround times. Our 5-stage chevron stepper with role-gated inline sub-phases (1A/1B Initiation & NCM Recommendation, 5A/5B Execution & Final Legal Sign-Off) enforces identical maker-checker governance in a clean, operator-friendly flow.',
  },
  {
    title: '2. Stronger Commercial Governance on Renewals & Amendments',
    detail:
      'BRD Section 13 bypasses Committee and NCM review entirely for Renewals and Amendments. In production banking, mid-term tariff increases (Amendments) and revised commercial renewals require formal approval. Our approach enforces mandatory business justification, versioned Charge Matrices (v1.0 -> v2.0), duplicate open-request blocking, permanent locking of superseded requests, and a Zero-Deviation Fast-Track for standard renewals.',
  },
  {
    title: '3. Automated Template Variable Merge & Zero-Deviation Detection',
    detail:
      'Instead of offline Word downloads and manual re-uploads (BRD Section 11.3), our Stage 4 Legal Drafting engine auto-merges request attributes (Agency Name, PAN, Constitution, Committee Ref, Branch Coverage, and Tariff Schedule) directly into predefined Agreement Templates and automatically flags whether Legal modified any standard clause.',
  },
  {
    title: '4. Role-Aware Default Actionable Queue ("Pending My Action")',
    detail:
      'Each persona (Initiator, NCM/Committee Approver, Legal Counsel) lands directly on their role-filtered actionable worklist, cutting navigation clicks and ensuring zero missed handoffs across Stage 1A, 1B, 2, 3, 4, and 5B.',
  },
];

export const RECOMMENDED_BRD_ADOPTIONS = [
  {
    priority: 'P1 — Critical Risk Control',
    title: 'RCU Screen vs. Sample Tagging + Automatic NCM Concurrence Loop',
    impact:
      'Add optional dedicated RCU RBAC permission, allow tagging uploaded documents as Screen vs. Sample, add CPV outcome alongside Positive/Negative/Refer, and auto-route Negative/Refer/CPV findings to NCM for concurrence prior to Committee Approval.',
  },
  {
    priority: 'P1 — Early Screening Gate',
    title: 'Configurable CIBIL Go / No-Go Threshold Engine & Duplicate PAN Check (Insight Equivalent)',
    impact:
      'Add Admin-configurable CIBIL Go/No-Go criteria (e.g., max CMR rank, minimum principal score, RBI/IBA caution hits) with automatic No-Go closure, plus real-time duplicate agency/PAN check during Stage 1 Initiation.',
  },
  {
    priority: 'P2 — Operational Accuracy',
    title: 'Request-Type & Constitution-Wise Checklists + PDF / 10 MB Validation',
    impact:
      'Extend Draft Document Checklist Master to filter by Request Type (New vs. Renewal vs. Amendment) and Entity Constitution, while enforcing strict PDF format and 10 MB upload size validation.',
  },
  {
    priority: 'P2 — Last-Mile Automation',
    title: 'Downloadable Agreement PDF Export + Auto-Provision Vendor UAM Account (VCS Equivalent)',
    impact:
      'Generate a clean printable/downloadable PDF of the locked Legal draft (with annexures & tariff schedule), add Email-to-Vendor dispatch log, and automatically create the active Vendor Parent Admin account in Vendor UAM upon Stage 5 activation.',
  },
  {
    priority: 'P3 — Enterprise Governance',
    title: 'Multi-Level Deviation Workflow, Stage SLA Escalations & Agreement MIS Reports',
    impact:
      'Introduce structured deviation tickets (fee cap / CIBIL / document waivers), configurable stage SLA timers with auto-escalation alerts, 30-day draft expiry, and downloadable Operational/TAT/Compliance MIS views.',
  },
];

function getStatusColors(status: BrdComparisonRow['status']): {
  bg: [number, number, number];
  border: [number, number, number];
  text: [number, number, number];
} {
  switch (status) {
    case 'Fully Aligned':
      return { bg: [236, 253, 245], border: [167, 243, 208], text: [4, 120, 87] };
    case 'Aligned (Streamlined)':
      return { bg: [239, 246, 255], border: [191, 219, 254], text: [29, 78, 216] };
    case 'Mostly Aligned':
      return { bg: [240, 253, 250], border: [153, 246, 228], text: [15, 118, 110] };
    case 'Different by Design':
      return { bg: [238, 242, 255], border: [199, 210, 254], text: [67, 56, 202] };
    case 'Partial':
      return { bg: [255, 251, 235], border: [253, 230, 138], text: [180, 83, 9] };
    case 'Missing':
      return { bg: [255, 241, 242], border: [254, 205, 211], text: [190, 18, 60] };
  }
}

export function createBrdComparisonPdf(): jsPDF {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 38;
  const contentWidth = pageWidth - margin * 2;
  let currentY = margin;

  function renderRunningHeader() {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(115, 125, 140);
    doc.text(
      'MYBANK COLLATERAL OPS PLATFORM  |  AGREEMENT MANAGEMENT — BRD ALIGNMENT & ARCHITECTURE COMPARISON',
      margin,
      25
    );
    doc.setDrawColor(220, 226, 235);
    doc.setLineWidth(0.75);
    doc.line(margin, 31, pageWidth - margin, 31);
  }

  function checkPageBreak(requiredHeight: number) {
    if (currentY + requiredHeight > pageHeight - 48) {
      doc.addPage();
      renderRunningHeader();
      currentY = margin + 12;
      return true;
    }
    return false;
  }

  function renderSectionHeading(title: string) {
    checkPageBreak(36);
    currentY += 6;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(10, 25, 55);
    doc.text(title, margin, currentY);
    doc.setDrawColor(37, 99, 235);
    doc.setLineWidth(1.5);
    doc.line(margin, currentY + 5, margin + 170, currentY + 5);
    currentY += 18;
  }

  // ================= PAGE 1: COVER BANNER =================
  doc.setFillColor(10, 24, 52);
  doc.roundedRect(margin, currentY, contentWidth, 108, 6, 6, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15.5);
  doc.setTextColor(255, 255, 255);
  doc.text('Agency Agreement Management — BRD Comparison Report', margin + 18, currentY + 29);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(186, 210, 245);
  doc.text(
    'Gap Analysis, Alignment Assessment & Recommended Target Architecture',
    margin + 18,
    currentY + 47
  );

  doc.setFontSize(8.2);
  doc.setTextColor(148, 173, 205);
  doc.text(
    'Reference BRD: Vendor Lifecycle Management Platform BRD (21 Sections — Agreement Management Scope)',
    margin + 18,
    currentY + 72
  );
  doc.text(
    'Project Evaluated: MyBank Collateral Operations Portal (CVMS v4.0)   |   Date: 29 November 2026',
    margin + 18,
    currentY + 88
  );

  currentY += 122;

  // ================= EXECUTIVE VERDICT BOX =================
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  const verdictText =
    'Overall Alignment: ~75–80% structurally aligned on core empanelment, KYC/API verification, CIBIL, NCM maker-checker, RCU, Committee Approval, template-driven Legal Drafting, Execution, RBAC, and Audit Trail. Recommended Approach: Retain our current 5-stage consolidated architecture (with inline role-gated sub-phases 1A/1B and 5A/5B) as the superior operator UX and financial-control foundation, while selectively adopting 5 high-value BRD banking risk controls (RCU Screen/Sample + NCM loop, CIBIL Go/No-Go rules, Request-Type checklists, PDF/VCS auto-provisioning, and Deviation/SLA/MIS).';
  const verdictLines = doc.splitTextToSize(verdictText, contentWidth - 28);
  const verdictBoxH = 30 + verdictLines.length * 11.5;

  doc.setFillColor(244, 248, 255);
  doc.setDrawColor(191, 219, 254);
  doc.roundedRect(margin, currentY, contentWidth, verdictBoxH, 5, 5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(29, 78, 216);
  doc.text('1. Executive Summary & Architectural Verdict', margin + 13, currentY + 17);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(35, 45, 65);
  doc.text(verdictLines, margin + 13, currentY + 31);

  currentY += verdictBoxH + 14;

  // ================= KPI SUMMARY STRIP =================
  const kpis = [
    { label: 'Overall Alignment', value: '75–80%', sub: 'Core lifecycle covered', accent: [29, 78, 216] as [number, number, number] },
    { label: 'Aligned / Mostly', value: '6 / 13', sub: 'Areas meeting or exceeding BRD', accent: [4, 120, 87] as [number, number, number] },
    { label: 'Partial / Different', value: '6 / 13', sub: 'Enhancement or design choice', accent: [180, 83, 9] as [number, number, number] },
    { label: 'Missing Module', value: '1 / 13', sub: 'Multi-level Deviation workflow', accent: [190, 18, 60] as [number, number, number] },
  ];
  const kpiGap = 8;
  const kpiW = (contentWidth - kpiGap * 3) / 4;
  const kpiH = 52;

  kpis.forEach((k, idx) => {
    const x = margin + idx * (kpiW + kpiGap);
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(220, 226, 235);
    doc.roundedRect(x, currentY, kpiW, kpiH, 4, 4, 'FD');

    doc.setFillColor(k.accent[0], k.accent[1], k.accent[2]);
    doc.rect(x, currentY, 3, kpiH, 'F');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 112, 130);
    doc.text(k.label.toUpperCase(), x + 10, currentY + 14);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(k.accent[0], k.accent[1], k.accent[2]);
    doc.text(k.value, x + 10, currentY + 31);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(110, 120, 135);
    doc.text(k.sub, x + 10, currentY + 43);
  });

  currentY += kpiH + 16;

  // ================= SECTION 2: SIDE-BY-SIDE COMPARISON TABLE =================
  renderSectionHeading('2. Side-by-Side Comparison (Agreement Management Scope)');

  const colWidths = [90, 165, 184, 80]; // sum = 519 == contentWidth (595.28 - 76 = 519.28)
  const colX = [
    margin,
    margin + colWidths[0],
    margin + colWidths[0] + colWidths[1],
    margin + colWidths[0] + colWidths[1] + colWidths[2],
  ];

  function renderTableHeader() {
    doc.setFillColor(15, 32, 65);
    doc.rect(margin, currentY, contentWidth, 22, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(255, 255, 255);
    doc.text('Capability Area', colX[0] + 6, currentY + 14);
    doc.text('BRD Requirement', colX[1] + 6, currentY + 14);
    doc.text('Current Project Implementation', colX[2] + 6, currentY + 14);
    doc.text('Alignment', colX[3] + 6, currentY + 14);
    currentY += 22;
  }

  renderTableHeader();

  BRD_COMPARISON_ROWS.forEach((row, index) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.8);
    const areaLines = doc.splitTextToSize(row.area, colWidths[0] - 12);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.6);
    const brdLines = doc.splitTextToSize(row.brdRequirement, colWidths[1] - 12);
    const implLines = doc.splitTextToSize(row.currentImplementation, colWidths[2] - 12);
    const statusLines = doc.splitTextToSize(row.status, colWidths[3] - 14);

    const maxLines = Math.max(areaLines.length, brdLines.length, implLines.length, statusLines.length);
    const rowHeight = Math.max(26, maxLines * 9.8 + 12);

    if (checkPageBreak(rowHeight + 6)) {
      renderTableHeader();
    }

    // Alternating row fill
    if (index % 2 === 1) {
      doc.setFillColor(248, 250, 252);
      doc.rect(margin, currentY, contentWidth, rowHeight, 'F');
    }

    // Row border
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.5);
    doc.rect(margin, currentY, contentWidth, rowHeight, 'S');
    doc.line(colX[1], currentY, colX[1], currentY + rowHeight);
    doc.line(colX[2], currentY, colX[2], currentY + rowHeight);
    doc.line(colX[3], currentY, colX[3], currentY + rowHeight);

    // Cell text
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.8);
    doc.setTextColor(15, 23, 42);
    doc.text(areaLines, colX[0] + 6, currentY + 13);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.6);
    doc.setTextColor(51, 65, 85);
    doc.text(brdLines, colX[1] + 6, currentY + 13);
    doc.text(implLines, colX[2] + 6, currentY + 13);

    // Status pill
    const badge = getStatusColors(row.status);
    const pillH = statusLines.length * 9 + 7;
    doc.setFillColor(badge.bg[0], badge.bg[1], badge.bg[2]);
    doc.setDrawColor(badge.border[0], badge.border[1], badge.border[2]);
    doc.roundedRect(colX[3] + 5, currentY + 6, colWidths[3] - 10, pillH, 3, 3, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(badge.text[0], badge.text[1], badge.text[2]);
    doc.text(statusLines, colX[3] + 9, currentY + 14.5);

    currentY += rowHeight;
  });

  currentY += 16;

  // ================= SECTION 3: WHICH APPROACH IS BETTER? =================
  renderSectionHeading('3. Which Approach Is Better? — Where Our Current Project Wins');

  OUR_ADVANTAGES.forEach((adv) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    const detailLines = doc.splitTextToSize(adv.detail, contentWidth - 26);
    const boxH = 26 + detailLines.length * 10.8;
    checkPageBreak(boxH + 8);

    doc.setFillColor(248, 251, 255);
    doc.setDrawColor(215, 228, 248);
    doc.roundedRect(margin, currentY, contentWidth, boxH, 4, 4, 'FD');

    doc.setFillColor(37, 99, 235);
    doc.rect(margin, currentY, 3.5, boxH, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(15, 35, 75);
    doc.text(adv.title, margin + 12, currentY + 15);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    doc.setTextColor(51, 65, 85);
    doc.text(detailLines, margin + 12, currentY + 28);

    currentY += boxH + 8;
  });

  currentY += 8;

  // ================= SECTION 4: HIGH-VALUE BRD CONTROLS TO ADOPT =================
  renderSectionHeading('4. Prioritized Roadmap — High-Value BRD Controls Worth Adopting');

  RECOMMENDED_BRD_ADOPTIONS.forEach((item) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    const impactLines = doc.splitTextToSize(item.impact, contentWidth - 26);
    const boxH = 38 + impactLines.length * 10.8;
    checkPageBreak(boxH + 8);

    const isP1 = item.priority.startsWith('P1');
    const isP2 = item.priority.startsWith('P2');
    const pillColor: [number, number, number] = isP1
      ? [190, 18, 60]
      : isP2
      ? [180, 83, 9]
      : [67, 56, 202];
    const pillBg: [number, number, number] = isP1
      ? [255, 241, 242]
      : isP2
      ? [255, 251, 235]
      : [238, 242, 255];

    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(220, 226, 235);
    doc.roundedRect(margin, currentY, contentWidth, boxH, 4, 4, 'FD');

    // Priority badge
    doc.setFillColor(pillBg[0], pillBg[1], pillBg[2]);
    doc.roundedRect(margin + 10, currentY + 8, 128, 14, 3, 3, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.2);
    doc.setTextColor(pillColor[0], pillColor[1], pillColor[2]);
    doc.text(item.priority.toUpperCase(), margin + 15, currentY + 17.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    doc.text(item.title, margin + 10, currentY + 34);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    doc.setTextColor(51, 65, 85);
    doc.text(impactLines, margin + 10, currentY + 47);

    currentY += boxH + 8;
  });

  // Final Recommendation Sign-Off Box
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.3);
  const finalNote =
    'Conclusion: Keep our 5-stage consolidated workflow (with Stage 1A/1B maker-checker, Stage 3 Committee Approval, Stage 4 automated template drafting, and Stage 5A/5B execution + Zero-Deviation Fast-Track) as the backbone, and layer in P1/P2 BRD controls (RCU Screen/Sample + NCM exception loop, CIBIL Go/No-Go rules, Request-Type checklists, and PDF + Vendor UAM provisioning) to achieve 100% BRD compliance with superior banking UX.';
  const finalLines = doc.splitTextToSize(finalNote, contentWidth - 28);
  const finalH = 26 + finalLines.length * 11;
  checkPageBreak(finalH + 10);

  doc.setFillColor(236, 253, 245);
  doc.setDrawColor(167, 243, 208);
  doc.roundedRect(margin, currentY + 4, contentWidth, finalH, 5, 5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.2);
  doc.setTextColor(4, 120, 87);
  doc.text('Final Architectural Recommendation', margin + 12, currentY + 19);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.3);
  doc.setTextColor(6, 78, 59);
  doc.text(finalLines, margin + 12, currentY + 32);

  // Add page-numbered footers across all pages
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(135, 145, 160);
    doc.setDrawColor(220, 226, 235);
    doc.setLineWidth(0.75);
    doc.line(margin, pageHeight - 30, pageWidth - margin, pageHeight - 30);
    doc.text(
      'CONFIDENTIAL  |  MYBANK COLLATERAL OPS — AGENCY AGREEMENT MANAGEMENT BRD COMPARISON',
      margin,
      pageHeight - 17
    );
    doc.text(`Page ${i} of ${totalPages}`, pageWidth - margin - 48, pageHeight - 17);
  }

  return doc;
}

export function createBrdComparisonWordHtml(): string {
  const badgeStyle = (status: BrdComparisonRow['status']) => {
    switch (status) {
      case 'Fully Aligned':
        return 'background:#ecfdf5;color:#047857;border:1px solid #a7f3d0;';
      case 'Aligned (Streamlined)':
        return 'background:#eff6ff;color:#1d4ed8;border:1px solid #bfdbfe;';
      case 'Mostly Aligned':
        return 'background:#f0fdfa;color:#0f766e;border:1px solid #99f6e4;';
      case 'Different by Design':
        return 'background:#eef2ff;color:#4338ca;border:1px solid #c7d2fe;';
      case 'Partial':
        return 'background:#fffbeb;color:#b45309;border:1px solid #fde68a;';
      case 'Missing':
        return 'background:#fff1f2;color:#be123c;border:1px solid #fecdd3;';
    }
  };

  const escapeHtml = (s: string) =>
    s
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const tableRowsHtml = BRD_COMPARISON_ROWS.map(
    (r, idx) => `
      <tr style="background:${idx % 2 === 1 ? '#f8fafc' : '#ffffff'};">
        <td style="border:1px solid #cbd5e1;padding:8px;font-weight:bold;color:#0f172a;width:16%;vertical-align:top;">${escapeHtml(r.area)}</td>
        <td style="border:1px solid #cbd5e1;padding:8px;color:#334155;width:33%;vertical-align:top;">${escapeHtml(r.brdRequirement)}</td>
        <td style="border:1px solid #cbd5e1;padding:8px;color:#334155;width:36%;vertical-align:top;">${escapeHtml(r.currentImplementation)}</td>
        <td style="border:1px solid #cbd5e1;padding:8px;width:15%;vertical-align:top;text-align:center;">
          <span style="display:inline-block;padding:3px 7px;border-radius:4px;font-size:9pt;font-weight:bold;${badgeStyle(r.status)}">${escapeHtml(r.status)}</span>
        </td>
      </tr>`
  ).join('');

  const advantagesHtml = OUR_ADVANTAGES.map(
    (a) => `
      <div style="border-left:4px solid #2563eb;background:#f8fbff;border-top:1px solid #dbeafe;border-right:1px solid #dbeafe;border-bottom:1px solid #dbeafe;padding:10px 12px;margin-bottom:10px;">
        <div style="font-weight:bold;color:#0f234b;font-size:10.5pt;margin-bottom:4px;">${escapeHtml(a.title)}</div>
        <div style="color:#334155;font-size:9.5pt;line-height:1.45;">${escapeHtml(a.detail)}</div>
      </div>`
  ).join('');

  const roadmapHtml = RECOMMENDED_BRD_ADOPTIONS.map(
    (item) => `
      <div style="border:1px solid #cbd5e1;background:#ffffff;padding:10px 12px;margin-bottom:10px;">
        <div style="font-size:8.5pt;font-weight:bold;color:${item.priority.startsWith('P1') ? '#be123c' : item.priority.startsWith('P2') ? '#b45309' : '#4338ca'};text-transform:uppercase;margin-bottom:3px;">${escapeHtml(item.priority)}</div>
        <div style="font-weight:bold;color:#0f172a;font-size:10.5pt;margin-bottom:4px;">${escapeHtml(item.title)}</div>
        <div style="color:#334155;font-size:9.5pt;line-height:1.45;">${escapeHtml(item.impact)}</div>
      </div>`
  ).join('');

  return `<html xmlns:o="urn:schemas-microsoft-com:office:office"
xmlns:w="urn:schemas-microsoft-com:office:word"
xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta charset="utf-8" />
<title>Agency Agreement Management — BRD Comparison Report</title>
<style>
  @page { size: A4; margin: 1.8cm; }
  body { font-family: Calibri, Arial, sans-serif; color: #1e293b; font-size: 10pt; line-height: 1.45; }
  h1 { margin: 0; font-size: 18pt; color: #ffffff; }
  h2 { font-size: 13pt; color: #0a1937; border-bottom: 2px solid #2563eb; padding-bottom: 4px; margin-top: 20px; margin-bottom: 10px; }
  table { border-collapse: collapse; width: 100%; font-size: 9.2pt; }
</style>
</head>
<body>
  <div style="background:#0a1834;color:#ffffff;padding:18px 20px;margin-bottom:16px;">
    <h1>Agency Agreement Management — BRD Comparison Report</h1>
    <div style="color:#bad2f5;font-size:11pt;margin-top:4px;">Gap Analysis, Alignment Assessment &amp; Recommended Target Architecture</div>
    <div style="color:#94adcd;font-size:8.8pt;margin-top:10px;">Reference BRD: Vendor Lifecycle Management Platform BRD (21 Sections — Agreement Management Scope) &nbsp;|&nbsp; Evaluated Project: MyBank Collateral Ops Portal (CVMS v4.0) &nbsp;|&nbsp; Date: 29 November 2026</div>
  </div>

  <div style="background:#f4f8ff;border:1px solid #bfdbfe;padding:12px 14px;margin-bottom:16px;">
    <div style="font-weight:bold;color:#1d4ed8;font-size:11pt;margin-bottom:4px;">1. Executive Summary &amp; Architectural Verdict (~75–80% Aligned)</div>
    <p style="margin:0;color:#1e293b;">Our current <strong>Agency Agreements</strong> module is strongly aligned with the BRD's core lifecycle while delivering a cleaner, faster 5-stage UX than the BRD's 18-step sequence. <strong>Recommended Approach:</strong> Retain our 5-stage consolidated architecture (with inline role-gated sub-phases 1A/1B and 5A/5B) as the core platform foundation, and selectively adopt the BRD's 5 high-value enterprise banking risk and last-mile controls.</p>
  </div>

  <h2>2. Side-by-Side Comparison (Agreement Management Scope)</h2>
  <table>
    <thead>
      <tr style="background:#0f2041;color:#ffffff;">
        <th style="border:1px solid #0f2041;padding:8px;text-align:left;">Capability Area</th>
        <th style="border:1px solid #0f2041;padding:8px;text-align:left;">BRD Requirement</th>
        <th style="border:1px solid #0f2041;padding:8px;text-align:left;">Current Project Implementation</th>
        <th style="border:1px solid #0f2041;padding:8px;text-align:center;">Alignment</th>
      </tr>
    </thead>
    <tbody>
      ${tableRowsHtml}
    </tbody>
  </table>

  <h2>3. Which Approach Is Better? — Where Our Current Project Wins</h2>
  ${advantagesHtml}

  <h2>4. Prioritized Roadmap — High-Value BRD Controls Worth Adopting</h2>
  ${roadmapHtml}

  <div style="background:#ecfdf5;border:1px solid #a7f3d0;padding:12px 14px;margin-top:16px;">
    <div style="font-weight:bold;color:#047857;font-size:10.5pt;margin-bottom:4px;">Final Architectural Recommendation</div>
    <p style="margin:0;color:#064e3b;">Retain our 5-stage consolidated workflow (Stage 1A/1B maker-checker, Stage 3 Committee Approval, Stage 4 automated template drafting, Stage 5A/5B execution + Zero-Deviation Fast-Track) as the backbone, and layer in P1/P2 BRD controls (RCU Screen/Sample + NCM exception loop, CIBIL Go/No-Go rules, Request-Type checklists, and PDF + Vendor UAM auto-provisioning) to achieve full BRD compliance with superior banking UX.</p>
  </div>
</body>
</html>`;
}
