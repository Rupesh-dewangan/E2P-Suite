import {
  FiApplication,
  FiBorrower,
  FiVerificationUnit,
  LoanProduct,
  ServiceTierMaster,
  ValuationApplication,
} from '../types';
import { INITIAL_SERVICE_TIER_MASTERS } from './tariffHelpers';
import { generateUniqueCollateralNumber } from './collateralHelpers';
import { FI_BORROWER_ROLE_LABELS } from './fiStatusHelpers';

const formatSyncTimestamp = () =>
  new Date().toLocaleString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });

/**
 * Builds a companion Field Investigation (FI) application record from a Valuation application
 * using the exact same Application ID so any case initiated in Valuation is immediately
 * available for FI initiation.
 */
export function buildFiApplicationFromValuation(
  valApp: ValuationApplication,
  _serviceTiers: ServiceTierMaster[] = INITIAL_SERVICE_TIER_MASTERS,
  actorName: string = 'Bank Operations'
): FiApplication {
  const nowStr = formatSyncTimestamp();
  const branchCode = valApp.branchCode || valApp.loan?.branchCode || 'BLR-HSR';
  const branchName = valApp.branchName || valApp.loan?.branchName || 'Bengaluru - HSR Layout';
  const branchCity = valApp.loan?.branchCity || valApp.customer?.city || valApp.collateral?.city || 'Bengaluru';
  const serviceBranchCode = valApp.serviceBranchCode || branchCode;
  const serviceBranchName = valApp.serviceBranchName || branchName;
  const isCrossBranch =
    Boolean(valApp.isCrossBranchService) ||
    serviceBranchCode.toLowerCase() !== branchCode.toLowerCase();

  const primaryName = valApp.customer?.name || 'Primary Applicant';
  const primaryPhone = valApp.customer?.mobile || '';
  const primaryEmail = valApp.customer?.email || '';
  const primaryPan = valApp.customer?.panNumber || '';

  // Do NOT auto-populate FI borrower addresses from the collateral property address.
  // Borrower residence/office addresses must be explicitly entered in FI Process.
  const borrowers: FiBorrower[] = [
    {
      borrowerId: 'BOR-001',
      name: primaryName,
      role: 'PRIMARY_APPLICANT',
      phone: primaryPhone,
      email: primaryEmail,
      panOrId: primaryPan,
      employerOrBusinessName: '',
      addresses: [],
    },
  ];

  const verificationUnits: FiVerificationUnit[] = [];

  if (Array.isArray(valApp.customer?.coBorrowers) && valApp.customer.coBorrowers.length > 0) {
    valApp.customer.coBorrowers.forEach((rawCo, idx) => {
      const cleanName = String(rawCo || '').replace(/\s*\([^)]*\)\s*$/, '').trim();
      if (!cleanName) return;
      const bId = `BOR-${String(idx + 2).padStart(3, '0')}`;

      borrowers.push({
        borrowerId: bId,
        name: cleanName,
        role: 'CO_APPLICANT',
        phone: primaryPhone,
        email: '',
        panOrId: '',
        employerOrBusinessName: '',
        addresses: [],
      });
    });
  }

  return {
    id: valApp.id,
    applicationId: valApp.id,
    caseReferenceNumber:
      valApp.caseReferenceNumber || valApp.loan?.caseReferenceNumber || valApp.loan?.loanAppNo || valApp.id,
    loanAppNo: valApp.loan?.loanAppNo || valApp.sourceLosAppId || valApp.caseReferenceNumber || valApp.id,
    loanProduct: valApp.loan?.loanProduct || 'Home Loan - Retail',
    loanAmount: valApp.loan?.requestedAmount || valApp.loan?.sanctionedAmount || 5000000,
    branchCode,
    branchName,
    branchCity,
    serviceBranchCode,
    serviceBranchName,
    isCrossBranchService: isCrossBranch,
    serviceBranchRoutingReason: valApp.serviceBranchRoutingReason,
    sourcingOfficer: valApp.loan?.sourcingOfficer || actorName,
    sourcingOfficerContact: valApp.loan?.sourcingOfficerContact || '+91 98450 12345',
    losStatus: valApp.losStatus || 'WIP',
    intakeSource: valApp.sourceLosSystem ? 'LOS_API' : 'MANUAL',
    sourceLosSystem: valApp.sourceLosSystem,
    losSyncedAt: valApp.sourceLosSystem ? nowStr : undefined,
    priority: valApp.priority || 'MEDIUM',
    createdAt: valApp.createdAt || nowStr,
    lastUpdatedAt: nowStr,
    currentStage: 'FI_INITIATED',
    slaStatus: 'WITHIN_SLA',
    borrowers,
    verificationUnits,
    documents: [],
    queries: [],
    auditLogs: [
      {
        id: `FIAUD-${Date.now()}-SYNC`,
        timestamp: nowStr,
        actor: actorName,
        actorRole: 'BRANCH_OPS',
        action: `Synced from Valuation Initiation (${valApp.id})`,
        details: `Application ${valApp.id} was created for Valuation and staged for Field Investigation (FI). Add borrower address(es) to initiate physical verification.`,
      },
    ],
  };
}

/**
 * Idempotently removes auto-cloned Current Residence addresses/units from untouched legacy
 * FI records that were previously auto-generated from Valuation collateral addresses.
 */
export function stripAutoSyncedValuationFiAddresses(
  fiApp: FiApplication
): { app: FiApplication; modified: boolean } {
  const logs = fiApp.auditLogs || [];
  const hasLegacyAutoSyncLog = logs.some(
    (log) =>
      (log.action || '').startsWith('Synced from Valuation Initiation (') &&
      (log.details || '').includes('automatically staged for Field Investigation (FI) initiation with')
  );
  if (!hasLegacyAutoSyncLog) return { app: fiApp, modified: false };

  const hasUserAddressActivity = logs.some((log) => {
    const act = (log.action || '').toLowerCase();
    return act.includes('address') || act.includes('los delta') || act.includes('borrower added');
  });
  if (hasUserAddressActivity) return { app: fiApp, modified: false };

  const units = fiApp.verificationUnits || [];
  const borrowers = fiApp.borrowers || [];
  const hasAnyAddresses = borrowers.some((b) => (b.addresses || []).length > 0);
  if (!hasAnyAddresses && units.length === 0) return { app: fiApp, modified: false };

  const hasAnyUnitActivity = units.some(
    (u) =>
      (u.assignments && u.assignments.length > 0) ||
      Boolean(u.isWaivedOff) ||
      Boolean(u.isCancelled) ||
      Boolean(u.isReportAccepted)
  );
  const hasAnyAddressActivity = borrowers.some((b) =>
    (b.addresses || []).some(
      (a) =>
        (a.assignments && a.assignments.length > 0) ||
        Boolean(a.isWaivedOff) ||
        Boolean(a.isCancelled) ||
        Boolean(a.isReportAccepted)
    )
  );
  if (hasAnyUnitActivity || hasAnyAddressActivity) return { app: fiApp, modified: false };

  const allAutoGeneratedResidence = borrowers.every((b) =>
    (b.addresses || []).every(
      (a) => a.addressType === 'RESIDENCE' && /^ADDR-0\d1$/.test(a.addressId || '')
    )
  );
  if (!allAutoGeneratedResidence) return { app: fiApp, modified: false };

  const cleaned: FiApplication = {
    ...fiApp,
    borrowers: borrowers.map((b) => ({
      ...b,
      addresses: [],
    })),
    verificationUnits: [],
    auditLogs: logs.map((log) =>
      (log.action || '').startsWith('Synced from Valuation Initiation (') &&
      (log.details || '').includes('automatically staged for Field Investigation (FI) initiation with')
        ? {
            ...log,
            details: `Application ${fiApp.id} was created for Valuation and staged for Field Investigation (FI). Add borrower address(es) to initiate physical verification.`,
          }
        : log
    ),
  };

  return { app: cleaned, modified: true };
}

/**
 * Builds a companion Valuation application record from an FI application using the exact
 * same Application ID so any case initiated in FI is immediately available for Valuation initiation.
 */
export function buildValuationApplicationFromFi(
  fiApp: FiApplication,
  existingValuationApps: ValuationApplication[] = [],
  actorName: string = 'Bank Operations'
): ValuationApplication {
  const nowStr = formatSyncTimestamp();
  const primaryBorrower = fiApp.borrowers?.[0];
  const primaryUnit = fiApp.verificationUnits?.[0];
  const primaryAddr = primaryBorrower?.addresses?.[0];

  const colNumber = generateUniqueCollateralNumber(existingValuationApps);
  const fullAddress =
    primaryUnit?.addressLine ||
    primaryAddr?.addressLine ||
    `${fiApp.branchCity || 'Bengaluru'} Property`;
  const city = primaryUnit?.city || primaryAddr?.city || fiApp.branchCity || 'Bengaluru';
  const state = primaryUnit?.state || primaryAddr?.state || 'Karnataka';
  const pinCode = primaryUnit?.pinCode || primaryAddr?.pinCode || '';
  const landmark = primaryUnit?.landmark || primaryAddr?.landmark || '';

  const branchCode = fiApp.branchCode || 'BLR-HSR';
  const branchName = fiApp.branchName || 'Bengaluru - HSR Layout';
  const serviceBranchCode = fiApp.serviceBranchCode || branchCode;
  const serviceBranchName = fiApp.serviceBranchName || branchName;
  const isCrossBranch =
    Boolean(fiApp.isCrossBranchService) ||
    serviceBranchCode.toLowerCase() !== branchCode.toLowerCase();

  const loanAmount = Number(fiApp.loanAmount) || 5000000;
  const coBorrowers = (fiApp.borrowers || [])
    .slice(1)
    .map((b) => `${b.name} (${FI_BORROWER_ROLE_LABELS[b.role] || 'Co-Applicant'})`);

  return {
    id: fiApp.id,
    caseReferenceNumber: fiApp.caseReferenceNumber || fiApp.loanAppNo || fiApp.id,
    collateralId: 'COL-001',
    collateralNumber: colNumber,
    branchCode,
    branchName,
    serviceBranchCode,
    serviceBranchName,
    isCrossBranchService: isCrossBranch,
    serviceBranchRoutingReason: fiApp.serviceBranchRoutingReason,
    serviceBranchStatus: isCrossBranch ? 'PENDING_AGENCY_ALLOCATION' : undefined,
    sourceLosSystem: fiApp.sourceLosSystem as ValuationApplication['sourceLosSystem'],
    sourceLosAppId: fiApp.loanAppNo,
    losStatus: fiApp.losStatus || 'WIP',
    requestType: 'FRESH',
    initiationPurpose: 'Initial Valuation for Loan Sanction (Synced from FI Initiation)',
    assignmentType: 'SINGLE',
    assignedVendors: [],
    vendor: {
      assignmentId: 'PENDING',
      requestId: 'PENDING',
      collateralId: 'COL-001',
      parentVendorId: 'PENDING',
      vendorName: 'Pending Allocation',
      agencyName: 'Pending Allocation',
      valuerName: 'Pending Allocation',
      valuerContact: '',
      valuerEmail: '',
      assignedDate: nowStr,
      slaTargetHours: 24,
      slaDeadline: '24 Hours from Mandate Allocation',
      vendorStatus: 'Assigned',
      vendorFee: 7500,
    },
    customer: {
      id: primaryBorrower?.borrowerId || `CUST-${fiApp.id.replace('APP-', '')}`,
      name: primaryBorrower?.name || 'Primary Applicant',
      customerType: 'Individual',
      mobile: primaryBorrower?.phone || '+91 98450 00000',
      email: primaryBorrower?.email || '',
      panNumber: primaryBorrower?.panOrId || '',
      address: fullAddress,
      city,
      employmentType: 'Salaried',
      coBorrowers: coBorrowers.length > 0 ? coBorrowers : undefined,
    },
    loan: {
      loanAppNo: fiApp.loanAppNo || fiApp.id,
      caseReferenceNumber: fiApp.caseReferenceNumber || fiApp.loanAppNo || fiApp.id,
      loanProduct: (fiApp.loanProduct as LoanProduct) || 'Home Loan - Retail',
      requestedAmount: loanAmount,
      sanctionedAmount: loanAmount,
      tenureMonths: 240,
      interestRate: 8.5,
      proposedEmi: Math.round(loanAmount * 0.0086),
      sourcingOfficer: fiApp.sourcingOfficer || actorName,
      sourcingOfficerContact: fiApp.sourcingOfficerContact || '+91 98450 12345',
      branchName,
      branchCode,
      branchCity: fiApp.branchCity || city,
      branchManager: 'Branch Operations Desk',
    },
    collateral: {
      collateralId: 'COL-001',
      collateralNumber: colNumber,
      propertyType: 'Residential Apartment',
      propertyAddress: [fullAddress, city, state, pinCode].filter(Boolean).join(', '),
      flatHouseNo: '',
      addressLine1: fullAddress,
      addressLine2: '',
      landmark,
      city,
      state,
      pinCode,
      plotAreaSqFt: 0,
      builtUpAreaSqFt: 0,
      carpetAreaSqFt: 0,
      constructionQuality: 'Class A (Premium)',
      ageOfBuildingYears: 0,
      numberOfFloors: 1,
      propertyUsage: 'Self-Occupied',
      financials: {
        fairMarketValue: 0,
        realizableValue: 0,
        distressValue: 0,
        governmentGuidanceValue: 0,
        ratePerSqFt: 0,
        marketability: 'High',
      },
      photos: [],
    },
    collateralsList: [
      {
        collateralId: 'COL-001',
        collateralNumber: colNumber,
        projectCategory: 'APF',
        propertyType: 'Residential Apartment',
        propertyAddress: [fullAddress, city, state, pinCode].filter(Boolean).join(', '),
        flatHouseNo: '',
        addressLine1: fullAddress,
        addressLine2: '',
        landmark,
        city,
        state,
        pinCode,
        plotAreaSqFt: 0,
        builtUpAreaSqFt: 0,
        carpetAreaSqFt: 0,
        propertyUsage: 'Self-Occupied',
        status: 'ACTIVE',
        isCancelled: false,
        assignedVendors: [],
      },
    ],
    currentStage: 'VENDOR_ASSIGNMENT_PENDING',
    slaStatus: 'WITHIN_SLA',
    tatHoursElapsed: 0,
    tatMaxAllowedHours: 24,
    priority: fiApp.priority || 'MEDIUM',
    createdAt: fiApp.createdAt || nowStr,
    lastUpdatedAt: nowStr,
    hasException: false,
    documents: [],
    queries: [],
    auditLogs: [
      {
        id: `LOG-${Date.now()}-SYNC`,
        timestamp: nowStr,
        actor: actorName,
        actorRole: 'Branch Operations User',
        action: `Synced from FI Initiation (${fiApp.id})`,
        stageFrom: undefined,
        stageTo: 'VENDOR_ASSIGNMENT_PENDING',
        details: `Application ${fiApp.id} was created for Field Investigation (FI) and automatically staged for Valuation initiation & valuer assignment.`,
      },
    ],
  };
}
