import { ValuationApplication, FiApplication, UserProfile, BankBranch, CollateralEntry } from '../types';

/**
 * Returns the list of branch codes assigned to the given user.
 * If the user is BANK_ADMIN or has 'ALL' in their assigned branches, returns ['ALL'].
 */
export function getUserAssignedBranchCodes(user?: UserProfile | null): string[] {
  if (!user) return ['ALL'];
  if (user.role === 'BANK_ADMIN') return ['ALL'];
  if (user.assignedBranchCodes && user.assignedBranchCodes.includes('ALL')) {
    return ['ALL'];
  }
  if (user.assignedBranchCodes && user.assignedBranchCodes.length > 0) {
    return user.assignedBranchCodes;
  }
  if (user.branchCode) {
    return [user.branchCode];
  }
  return ['BLR-HSR'];
}

/**
 * Checks if the user has unrestricted global access to all branches.
 */
export function hasAllBranchAccess(user?: UserProfile | null): boolean {
  if (!user) return true;
  if (user.role === 'BANK_ADMIN') return true;
  const codes = getUserAssignedBranchCodes(user);
  return codes.includes('ALL');
}

/**
 * Determines whether a Bank User has visibility/read access to a specific application.
 * A bank user has access if the application originates from one of their assigned branches,
 * OR if the application is serviced by one of their assigned branches.
 */
export function isApplicationAccessible(
  app: ValuationApplication,
  user?: UserProfile | null
): boolean {
  if (!user) return true;
  if (hasAllBranchAccess(user)) return true;
  
  // For vendor users, access is handled via parentVendorId / childId mapping
  if (user.userType === 'VENDOR_USER' || user.role === 'VENDOR_PARENT_ADMIN' || user.role === 'VENDOR_FIELD_VALUER') {
    const safeVendors = app.assignedVendors || (app.vendor ? [app.vendor] : []);
    return safeVendors.some(
      (v) =>
        (user.parentVendorId && v.parentVendorId === user.parentVendorId) ||
        (user.vendorChildId && v.vendorChildId === user.vendorChildId)
    );
  }

  // Bank user branch access
  const assigned = getUserAssignedBranchCodes(user).map((c) => c.trim().toLowerCase());
  
  const originCode = (app.loan?.branchCode || app.branchCode || '').trim().toLowerCase();
  const serviceCode = (app.serviceBranchCode || app.loan?.branchCode || app.branchCode || '').trim().toLowerCase();

  if (assigned.includes(originCode) || assigned.includes(serviceCode)) {
    return true;
  }

  return (app.collateralsList || app.collaterals || []).some((col) => {
    const colBranch = (col.serviceBranchCode || '').trim().toLowerCase();
    return Boolean(colBranch && assigned.includes(colBranch));
  });
}

export interface CollateralBranchResolution {
  collateralId: string;
  originBranchCode: string;
  originBranchName: string;
  serviceBranchCode: string;
  serviceBranchName: string;
  isReallocated: boolean;
  isWaivedOff: boolean;
  isCancelled: boolean;
}

/**
 * Returns a normalized list of CollateralEntry items for a valuation application,
 * unifying collateralsList, collaterals, and legacy single-collateral payloads.
 */
export function getApplicationCollaterals(app: ValuationApplication): CollateralEntry[] {
  if (app.collateralsList && app.collateralsList.length > 0) {
    return app.collateralsList;
  }
  if (app.collaterals && app.collaterals.length > 0) {
    return app.collaterals;
  }
  if (app.collateral) {
    const legacyCol = app.collateral as Partial<CollateralEntry>;
    return [
      {
        ...app.collateral,
        collateralId: legacyCol.collateralId || app.collateralId || 'COL-001',
        collateralNumber:
          legacyCol.collateralNumber || app.collateralNumber || app.collateralId || 'COL-001',
        serviceBranchCode: legacyCol.serviceBranchCode || app.serviceBranchCode,
        serviceBranchName: legacyCol.serviceBranchName || app.serviceBranchName,
        isCrossBranchService:
          legacyCol.isCrossBranchService ?? app.isCrossBranchService,
        assignedVendors: legacyCol.assignedVendors || app.assignedVendors || [],
      },
    ];
  }
  return [];
}

/**
 * Resolves the effective Service Branch for a specific collateral using collateral-first precedence:
 *   1. collateral.serviceBranchCode (collateral-wise reallocation override)
 *   2. app.serviceBranchCode (application-level service branch)
 *   3. origin branch (app.loan.branchCode || app.branchCode)
 */
export function resolveCollateralServiceBranch(
  app: ValuationApplication,
  collateral?: CollateralEntry | null,
  index = 0,
  branches: BankBranch[] = []
): CollateralBranchResolution {
  const originBranchCode = (app.loan?.branchCode || app.branchCode || 'BLR-HSR').trim();
  const originBranchObj = branches.find(
    (b) => b.branchCode.toLowerCase() === originBranchCode.toLowerCase()
  );
  const originBranchName =
    app.loan?.branchName || app.branchName || originBranchObj?.branchName || originBranchCode;

  const colServiceCode = (collateral?.serviceBranchCode || '').trim();
  const appServiceCode = (app.serviceBranchCode || '').trim();
  const serviceBranchCode = colServiceCode || appServiceCode || originBranchCode;

  const serviceBranchObj = branches.find(
    (b) => b.branchCode.toLowerCase() === serviceBranchCode.toLowerCase()
  );
  const serviceBranchName =
    (colServiceCode ? collateral?.serviceBranchName : undefined) ||
    serviceBranchObj?.branchName ||
    (!colServiceCode ? app.serviceBranchName : undefined) ||
    (serviceBranchCode.toLowerCase() === originBranchCode.toLowerCase()
      ? originBranchName
      : serviceBranchCode);

  const collateralId =
    collateral?.collateralId ||
    (index === 0 ? app.collateralId || 'COL-001' : `COL-00${index + 1}`);

  const isReallocated =
    serviceBranchCode.toLowerCase() !== originBranchCode.toLowerCase();

  const isWaivedOff = Boolean(
    collateral?.isWaivedOff || collateral?.status === 'WAIVED_OFF'
  );
  const isCancelled = Boolean(
    collateral?.isCancelled || collateral?.status === 'CANCELLED'
  );

  return {
    collateralId,
    originBranchCode,
    originBranchName,
    serviceBranchCode,
    serviceBranchName,
    isReallocated,
    isWaivedOff,
    isCancelled,
  };
}

/**
 * Returns all unique effective Service Branch codes across an application's collaterals.
 */
export function getEffectiveApplicationBranchCodes(
  app: ValuationApplication,
  branches: BankBranch[] = []
): string[] {
  const cols = getApplicationCollaterals(app);
  if (cols.length === 0) {
    const fallback = (app.serviceBranchCode || app.branchCode || app.loan?.branchCode || '').trim();
    return fallback ? [fallback] : [];
  }
  const seen = new Set<string>();
  const codes: string[] = [];
  cols.forEach((col, idx) => {
    const res = resolveCollateralServiceBranch(app, col, idx, branches);
    const key = res.serviceBranchCode.toLowerCase();
    if (res.serviceBranchCode && !seen.has(key)) {
      seen.add(key);
      codes.push(res.serviceBranchCode);
    }
  });
  return codes;
}

export interface ServiceBranchActionResult {
  allowed: boolean;
  reason?: string;
  serviceBranchCode: string;
  serviceBranchName: string;
  originBranchCode: string;
  originBranchName: string;
  isCrossBranch: boolean;
}

/**
 * Core business rule: "Action will be allowed basis of Service branch."
 * Actions (Valuer allocation, report approval, report revision request, cancellation, query reverts)
 * can ONLY be executed by users assigned to the application's SERVICE BRANCH (or BANK_ADMIN).
 * Sourcing/originating branch officers have view & track access only.
 */
export function isActionPermittedForServiceBranch(
  app: ValuationApplication,
  user?: UserProfile | null,
  branches: BankBranch[] = [],
  targetCollateral?: CollateralEntry | string | null
): ServiceBranchActionResult {
  const originBranchCode = app.loan?.branchCode || app.branchCode || 'BLR-HSR';
  const originBranchName = app.loan?.branchName || app.branchName || 'Origin Branch';

  const resolvedCollateral: CollateralEntry | undefined =
    typeof targetCollateral === 'string'
      ? (app.collateralsList || app.collaterals || []).find(
          (c) => c.collateralId === targetCollateral || c.collateralNumber === targetCollateral
        )
      : targetCollateral || undefined;

  const serviceBranchCode =
    resolvedCollateral?.serviceBranchCode || app.serviceBranchCode || originBranchCode;
  const serviceBranchObj = branches.find(
    (b) => b.branchCode.toLowerCase() === serviceBranchCode.toLowerCase()
  );
  const serviceBranchName =
    resolvedCollateral?.serviceBranchName ||
    serviceBranchObj?.branchName ||
    (!resolvedCollateral?.serviceBranchCode ? app.serviceBranchName : undefined) ||
    `${serviceBranchCode} Service Branch`;

  const isCrossBranch = resolvedCollateral?.serviceBranchCode
    ? Boolean(resolvedCollateral.isCrossBranchService) ||
      originBranchCode.toLowerCase() !== serviceBranchCode.toLowerCase()
    : Boolean(app.isCrossBranchService) ||
      originBranchCode.toLowerCase() !== serviceBranchCode.toLowerCase();

  // Bank admins and users with ALL branch scope have full authority across all branches
  if (hasAllBranchAccess(user)) {
    return {
      allowed: true,
      serviceBranchCode,
      serviceBranchName,
      originBranchCode,
      originBranchName,
      isCrossBranch,
    };
  }

  // Vendor users perform actions on their own assignments via vendor portal
  if (user?.userType === 'VENDOR_USER' || user?.role === 'VENDOR_PARENT_ADMIN' || user?.role === 'VENDOR_FIELD_VALUER') {
    return {
      allowed: true,
      serviceBranchCode,
      serviceBranchName,
      originBranchCode,
      originBranchName,
      isCrossBranch,
    };
  }

  // For bank users: check if user is assigned to the SERVICE branch
  const assignedCodes = getUserAssignedBranchCodes(user).map((c) => c.trim().toLowerCase());
  const isAssignedToService = assignedCodes.includes(serviceBranchCode.trim().toLowerCase());

  if (isAssignedToService) {
    return {
      allowed: true,
      serviceBranchCode,
      serviceBranchName,
      originBranchCode,
      originBranchName,
      isCrossBranch,
    };
  }

  return {
    allowed: false,
    reason: `Action restricted: This action can only be executed by officers assigned to the Service Branch (${serviceBranchName} [${serviceBranchCode}]). Your assigned branches: ${getUserAssignedBranchCodes(user).join(', ')}.`,
    serviceBranchCode,
    serviceBranchName,
    originBranchCode,
    originBranchName,
    isCrossBranch,
  };
}

/**
 * Determines whether a Bank or Vendor User has visibility/read access to an FI application.
 * Mirrors Valuation's isApplicationAccessible rule (Origin branch OR Service branch).
 */
export function isFiApplicationAccessible(
  app: FiApplication,
  user?: UserProfile | null
): boolean {
  if (!user) return true;
  if (hasAllBranchAccess(user)) return true;

  if (
    user.userType === 'VENDOR_USER' ||
    user.role === 'VENDOR_PARENT_ADMIN' ||
    user.role === 'VENDOR_FIELD_VALUER'
  ) {
    const unitAsgs = (app.verificationUnits || []).flatMap((u) => u.assignments || []);
    const addrAsgs = (app.borrowers || []).flatMap((b) =>
      (b.addresses || []).flatMap((a) => a.assignments || [])
    );
    return [...unitAsgs, ...addrAsgs].some(
      (a) =>
        (user.parentVendorId && a.parentVendorId === user.parentVendorId) ||
        (user.vendorChildId && a.vendorChildId === user.vendorChildId)
    );
  }

  const assigned = getUserAssignedBranchCodes(user).map((c) => c.trim().toLowerCase());
  const originCode = (app.branchCode || '').trim().toLowerCase();
  const serviceCode = (app.serviceBranchCode || app.branchCode || '').trim().toLowerCase();
  if (assigned.includes(originCode) || assigned.includes(serviceCode)) return true;

  if (
    (app.verificationUnits || []).some((u) =>
      assigned.includes((u.serviceBranchCode || '').trim().toLowerCase())
    )
  ) {
    return true;
  }

  return (app.borrowers || []).some((b) =>
    (b.addresses || []).some((a) =>
      assigned.includes((a.serviceBranchCode || '').trim().toLowerCase())
    )
  );
}

/**
 * FI Service Branch operational authority rule (mirrors Valuation's isActionPermittedForServiceBranch).
 * Actions (Agency allocation, reallocation, report approval, reopen, cancellation)
 * can ONLY be executed by officers assigned to the FI application's SERVICE BRANCH (or BANK_ADMIN).
 */
export function isActionPermittedForFiServiceBranch(
  app: FiApplication,
  user?: UserProfile | null,
  branches: BankBranch[] = []
): ServiceBranchActionResult {
  const originBranchCode = app.branchCode || 'BLR-HSR';
  const originBranchName = app.branchName || 'Origin Branch';

  const serviceBranchCode = app.serviceBranchCode || originBranchCode;
  const serviceBranchObj = branches.find(
    (b) => b.branchCode.toLowerCase() === serviceBranchCode.toLowerCase()
  );
  const serviceBranchName =
    app.serviceBranchName || serviceBranchObj?.branchName || `${serviceBranchCode} Service Branch`;

  const isCrossBranch =
    Boolean(app.isCrossBranchService) ||
    originBranchCode.toLowerCase() !== serviceBranchCode.toLowerCase();

  if (hasAllBranchAccess(user)) {
    return {
      allowed: true,
      serviceBranchCode,
      serviceBranchName,
      originBranchCode,
      originBranchName,
      isCrossBranch,
    };
  }

  if (
    user?.userType === 'VENDOR_USER' ||
    user?.role === 'VENDOR_PARENT_ADMIN' ||
    user?.role === 'VENDOR_FIELD_VALUER'
  ) {
    return {
      allowed: true,
      serviceBranchCode,
      serviceBranchName,
      originBranchCode,
      originBranchName,
      isCrossBranch,
    };
  }

  const assignedCodes = getUserAssignedBranchCodes(user).map((c) => c.trim().toLowerCase());
  const isAssignedToService = assignedCodes.includes(serviceBranchCode.trim().toLowerCase());

  if (isAssignedToService) {
    return {
      allowed: true,
      serviceBranchCode,
      serviceBranchName,
      originBranchCode,
      originBranchName,
      isCrossBranch,
    };
  }

  return {
    allowed: false,
    reason: `Action restricted: This action can only be executed by officers assigned to the Service Branch (${serviceBranchName} [${serviceBranchCode}]). Your assigned branches: ${getUserAssignedBranchCodes(user).join(', ')}.`,
    serviceBranchCode,
    serviceBranchName,
    originBranchCode,
    originBranchName,
    isCrossBranch,
  };
}

