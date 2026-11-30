import {
  RequestReopenHistory,
  ReportVersion,
  SlaEventHistory,
  ValuationReportAssessment,
} from '../types';

/**
 * Standard Reopening Reason Categories
 */
export const REOPEN_REASON_CATEGORIES = [
  'General Technical Reconsideration',
  'Area / Measurement Variance with Sanctioned Plan',
  'Market Value Under-assessed vs Locality Benchmark',
  'Market Value Over-assessed (High Risk / Variance)',
  'Missing Property Photos / Boundary Inspection Proof',
  'Guideline Value (SRO) / Distress Value Mismatch',
  'Incomplete Legal / Title Document Reference',
  'Boundary Mismatch / Access Road Discrepancy',
  'Building Age / Residual Life Re-evaluation Needed',
  'Other Technical & Compliance Clarification',
];

/**
 * Generates a unique, standardized Reopen ID
 * Format: REOPEN-{APP_KEY}-CYC{N}-{RANDOM4}
 * Example: REOPEN-100040-CYC2-7582
 */
export function generateReopenId(appOrReqId: string, cycleNumber: number): string {
  const cleanKey = appOrReqId.replace(/[^a-zA-Z0-9]/g, '').slice(-6) || 'REQ';
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `REOPEN-${cleanKey}-CYC${cycleNumber}-${rand}`;
}

/**
 * Generates standard Version Label based on cycle number
 * Cycle 1 = V1, Cycle 2 = V2, Cycle 3 = V3, etc.
 */
export function getVersionLabelForCycle(cycleNumber: number): string {
  const safeCycle = Math.max(1, cycleNumber || 1);
  return `V${safeCycle}`;
}

/**
 * Generates unique Report Version Document ID
 * Example: REP-VER-APP100040-V2-8192
 */
export function generateReportVersionId(appId: string, versionLabel: string): string {
  const cleanId = appId.replace(/[^a-zA-Z0-9]/g, '');
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `REP-VER-${cleanId}-${versionLabel}-${rand}`;
}

/**
 * Generates SLA Event ID
 * Example: SLA-EVT-100040-1731234567890
 */
export function generateSlaEventId(requestId: string): string {
  const cleanId = requestId.replace(/[^a-zA-Z0-9]/g, '').slice(-6);
  return `SLA-EVT-${cleanId}-${Date.now().toString().slice(-6)}`;
}

/**
 * Table 2: Initial Seed Data for Request_Reopen_History
 */
export const INITIAL_REQUEST_REOPEN_HISTORY: RequestReopenHistory[] = [
  {
    id: 'REOPEN-100040-CYC2-5396',
    reopenId: 'REOPEN-100040-CYC2-5396',
    requestId: 'VAL-100040-C01-01',
    applicationId: 'APP-100040',
    collateralId: 'COL-001',
    collateralName: 'COL-001 - Residential Apartment',
    cycleNumber: 2,
    reasonCategory: 'Market Value Under-assessed vs Locality Benchmark',
    remarks: 'Local registration department rate (SRO) in Indiranagar 12th Main indicates baseline ₹11,200/sq.ft. Valuer quoted ₹9,400/sq.ft without factoring recent metro corridor uplift. Please re-examine and submit revised report.',
    reopenedByUserId: 'USR-BANK-APPROVER-01',
    reopenedByName: 'Ramesh Sundaram',
    reopenedByRole: 'Chief Risk Officer (South Zone)',
    reopenedAt: '2026-11-09 14:30',
    previousReportVersion: 'V1',
    previousFmv: 18500000,
    targetAgencyId: 'PVEN-CBRE-01',
    targetAgencyName: 'CBRE South Asia Pvt Ltd',
    createdAt: '2026-11-09 14:30',
  },
  {
    id: 'REOPEN-100012-CYC2-4011',
    reopenId: 'REOPEN-100012-CYC2-4011',
    requestId: 'VAL-100012-C01-01',
    applicationId: 'APP-100012',
    collateralId: 'COL-001',
    collateralName: 'COL-001 - Commercial Office Space',
    cycleNumber: 2,
    reasonCategory: 'Area / Measurement Variance with Sanctioned Plan',
    remarks: 'Approved BBMP municipal plan mentions 2,450 sq.ft super built-up, whereas valuer report mentions 2,180 sq.ft. Please verify physical survey tape measurements and attach re-measured floor diagram.',
    reopenedByUserId: 'USR-TECH-MGR-02',
    reopenedByName: 'Vikram Seth',
    reopenedByRole: 'Senior Technical Manager',
    reopenedAt: '2026-11-08 11:15',
    previousReportVersion: 'V1',
    previousFmv: 32000000,
    targetAgencyId: 'PVEN-JLL-02',
    targetAgencyName: 'JLL Property Consultants',
    createdAt: '2026-11-08 11:15',
  },
];

/**
 * Table 3: Initial Seed Data for Report_Version
 * Demonstrates:
 * CMA-10001 | Cycle 1 | V1 | Superseded
 * CMA-10001 | Cycle 2 | V2 | Superseded
 * CMA-10001 | Cycle 3 | V3 | Accepted
 */
export const INITIAL_REPORT_VERSIONS: ReportVersion[] = [
  // APP-100040: Cycle 1 (V1 - Superseded)
  {
    id: 'REP-VER-100040-V1',
    versionId: 'V1',
    requestId: 'VAL-100040-C01-01',
    applicationId: 'APP-100040',
    collateralId: 'COL-001',
    cycleNumber: 1,
    versionNumber: 1,
    versionLabel: 'V1',
    status: 'Superseded',
    fairMarketValue: 18500000,
    realizableValue: 15725000,
    distressValue: 13875000,
    ratePerSqFt: 9400,
    carpetAreaSqFt: 1650,
    builtUpAreaSqFt: 1968,
    actualDistanceKm: 18,
    actualPropertyDistanceKm: 18,
    reportDocumentId: 'DOC-VAL-100040-V1',
    reportFileName: 'Valuation_Report_Indiranagar_V1.pdf',
    valuationAssessment: {
      fairMarketValue: 18500000,
      realizableValue: 15725000,
      distressValue: 13875000,
      governmentGuidanceValue: 14200000,
      ratePerSqFt: 9400,
      landRatePerSqYd: 65000,
      constructionCostPerSqFt: 2800,
      depreciatedBuildingValue: 5510400,
      totalPlotAreaSqFt: 2400,
      builtUpAreaSqFt: 1968,
      carpetAreaSqFt: 1650,
      propertyAgeYears: 4,
      residualLifeYears: 56,
      propertyCondition: 'Good',
      occupancyStatus: 'Owner Occupied',
      remarks: 'Initial assessment based on physical site inspection on 7th Nov 2026. Standard residential rate applied.',
      stageOfConstruction: 'Ready to Move',
      actualDistanceKm: 18,
      actualPropertyDistanceKm: 18,
      submittedAt: '2026-11-08 17:00',
    },
    submittedBy: 'Rajesh Chandran',
    submittedRole: 'Senior Registered Valuer',
    submittedAt: '2026-11-08 17:00',
    agencyId: 'PVEN-CBRE-01',
    agencyName: 'CBRE South Asia Pvt Ltd',
    reviewRemarks: 'Returned for reconsideration on locality benchmark alignment.',
    supersededAt: '2026-11-10 10:15',
    supersededByVersion: 'V2',
  },
  // APP-100040: Cycle 2 (V2 - Under Review or Accepted)
  {
    id: 'REP-VER-100040-V2',
    versionId: 'V2',
    requestId: 'VAL-100040-C01-01',
    applicationId: 'APP-100040',
    collateralId: 'COL-001',
    cycleNumber: 2,
    versionNumber: 2,
    versionLabel: 'V2',
    status: 'Under Review',
    fairMarketValue: 21250000,
    realizableValue: 18062500,
    distressValue: 15937500,
    ratePerSqFt: 10800,
    carpetAreaSqFt: 1650,
    builtUpAreaSqFt: 1968,
    actualDistanceKm: 18,
    actualPropertyDistanceKm: 18,
    reportDocumentId: 'DOC-VAL-100040-V2',
    reportFileName: 'Valuation_Report_Indiranagar_V2_Revised.pdf',
    reopenId: 'REOPEN-100040-CYC2-5396',
    valuationAssessment: {
      fairMarketValue: 21250000,
      realizableValue: 18062500,
      distressValue: 15937500,
      governmentGuidanceValue: 15600000,
      ratePerSqFt: 10800,
      landRatePerSqYd: 78000,
      constructionCostPerSqFt: 3100,
      depreciatedBuildingValue: 6100800,
      totalPlotAreaSqFt: 2400,
      builtUpAreaSqFt: 1968,
      carpetAreaSqFt: 1650,
      propertyAgeYears: 4,
      residualLifeYears: 56,
      propertyCondition: 'Excellent',
      occupancyStatus: 'Owner Occupied',
      remarks: 'Revised report submitted post re-inspection and factoring 12th Main Indiranagar premium locality transactions and metro proximity uplift as advised by Bank Credit Approver.',
      stageOfConstruction: 'Ready to Move',
      actualDistanceKm: 18,
      actualPropertyDistanceKm: 18,
      submittedAt: '2026-11-10 10:15',
    },
    submittedBy: 'Rajesh Chandran',
    submittedRole: 'Senior Registered Valuer',
    submittedAt: '2026-11-10 10:15',
    agencyId: 'PVEN-CBRE-01',
    agencyName: 'CBRE South Asia Pvt Ltd',
  },
  // Multi-cycle example: APP-100012 with Cycle 1 (V1), Cycle 2 (V2), Cycle 3 (V3)
  {
    id: 'REP-VER-100012-V1',
    versionId: 'V1',
    requestId: 'VAL-100012-C01-01',
    applicationId: 'APP-100012',
    collateralId: 'COL-001',
    cycleNumber: 1,
    versionNumber: 1,
    versionLabel: 'V1',
    status: 'Superseded',
    fairMarketValue: 30000000,
    realizableValue: 25500000,
    distressValue: 22500000,
    ratePerSqFt: 13760,
    reportDocumentId: 'DOC-VAL-100012-V1',
    reportFileName: 'Valuation_Report_MG_Road_V1.pdf',
    submittedBy: 'Vikram Joshi',
    submittedRole: 'Principal Surveyor',
    submittedAt: '2026-11-06 12:00',
    agencyId: 'PVEN-JLL-02',
    agencyName: 'JLL Property Consultants',
    supersededAt: '2026-11-08 11:15',
    supersededByVersion: 'V2',
  },
  {
    id: 'REP-VER-100012-V2',
    versionId: 'V2',
    requestId: 'VAL-100012-C01-01',
    applicationId: 'APP-100012',
    collateralId: 'COL-001',
    cycleNumber: 2,
    versionNumber: 2,
    versionLabel: 'V2',
    status: 'Superseded',
    fairMarketValue: 33500000,
    realizableValue: 28475000,
    distressValue: 25125000,
    ratePerSqFt: 13670,
    reportDocumentId: 'DOC-VAL-100012-V2',
    reportFileName: 'Valuation_Report_MG_Road_V2.pdf',
    reopenId: 'REOPEN-100012-CYC2-4011',
    submittedBy: 'Vikram Joshi',
    submittedRole: 'Principal Surveyor',
    submittedAt: '2026-11-09 16:30',
    agencyId: 'PVEN-JLL-02',
    agencyName: 'JLL Property Consultants',
    supersededAt: '2026-11-10 11:00',
    supersededByVersion: 'V3',
  },
  {
    id: 'REP-VER-100012-V3',
    versionId: 'V3',
    requestId: 'VAL-100012-C01-01',
    applicationId: 'APP-100012',
    collateralId: 'COL-001',
    cycleNumber: 3,
    versionNumber: 3,
    versionLabel: 'V3',
    status: 'Accepted',
    fairMarketValue: 34200000,
    realizableValue: 29070000,
    distressValue: 25650000,
    ratePerSqFt: 13950,
    reportDocumentId: 'DOC-VAL-100012-V3',
    reportFileName: 'Valuation_Report_MG_Road_V3_Final.pdf',
    submittedBy: 'Vikram Joshi',
    submittedRole: 'Principal Surveyor',
    submittedAt: '2026-11-10 11:00',
    acceptedAt: '2026-11-10 12:30',
    acceptedBy: 'Pooja Hegde (Credit Reviewer)',
    agencyId: 'PVEN-JLL-02',
    agencyName: 'JLL Property Consultants',
  },
];

/**
 * Table 4: Initial Seed Data for SLA_Event_History
 */
export const INITIAL_SLA_EVENT_HISTORY: SlaEventHistory[] = [
  {
    id: 'SLA-EVT-100040-01',
    eventId: 'SLA-EVT-100040-01',
    requestId: 'VAL-100040-C01-01',
    applicationId: 'APP-100040',
    cycleNumber: 1,
    eventType: 'START',
    timestamp: '2026-11-07 10:00',
    actorName: 'System SLA Engine',
    actorRole: 'System Automator',
    remarks: 'Valuation mandate assigned to CBRE. 24-hour turnaround timer initiated.',
    remainingTargetHours: 24,
  },
  {
    id: 'SLA-EVT-100040-02',
    eventId: 'SLA-EVT-100040-02',
    requestId: 'VAL-100040-C01-01',
    applicationId: 'APP-100040',
    cycleNumber: 1,
    eventType: 'STOP',
    timestamp: '2026-11-08 17:00',
    actorName: 'Rajesh Chandran',
    actorRole: 'Valuer (CBRE)',
    remarks: 'Initial Valuation Report (V1) submitted. SLA stopped for Bank Credit Review.',
    durationMinutesElapsed: 1860,
  },
  {
    id: 'SLA-EVT-100040-03',
    eventId: 'SLA-EVT-100040-03',
    requestId: 'VAL-100040-C01-01',
    applicationId: 'APP-100040',
    cycleNumber: 2,
    eventType: 'PAUSE',
    timestamp: '2026-11-09 14:30',
    actorName: 'Ramesh Sundaram',
    actorRole: 'Chief Risk Officer',
    remarks: 'Request reopened for locality benchmark uplift. Standard SLA paused pending valuer rework.',
    remainingTargetHours: 12,
  },
  {
    id: 'SLA-EVT-100040-04',
    eventId: 'SLA-EVT-100040-04',
    requestId: 'VAL-100040-C01-01',
    applicationId: 'APP-100040',
    cycleNumber: 2,
    eventType: 'RESUME',
    timestamp: '2026-11-10 10:15',
    actorName: 'Rajesh Chandran',
    actorRole: 'Valuer (CBRE)',
    remarks: 'Revised report (V2) submitted. SLA resumed for Bank Technical & Credit Approval.',
    remainingTargetHours: 12,
  },
];
