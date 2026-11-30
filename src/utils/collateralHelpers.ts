import { ValuationApplication, CollateralEntry } from '../types';

/**
 * Normalizes a reference string for case-insensitive and whitespace-trimmed comparison.
 */
export const normalizeRef = (str?: string): string => {
  return (str || '').trim().toUpperCase();
};

/**
 * Collects all existing Case Reference Numbers across all applications.
 */
export const getAllExistingCaseReferenceNumbers = (
  applications: ValuationApplication[] = []
): Set<string> => {
  const set = new Set<string>();
  applications.forEach((app) => {
    if (app.caseReferenceNumber) {
      set.add(normalizeRef(app.caseReferenceNumber));
    }
    if (app.loan?.caseReferenceNumber) {
      set.add(normalizeRef(app.loan.caseReferenceNumber));
    }
    if (app.loan?.loanAppNo) {
      set.add(normalizeRef(app.loan.loanAppNo));
    }
  });
  return set;
};

/**
 * Checks whether a Case Reference Number is unique across all applications.
 */
export const isCaseReferenceNumberUnique = (
  crn: string,
  applications: ValuationApplication[] = [],
  currentAppId?: string
): boolean => {
  const cleanCrn = normalizeRef(crn);
  if (!cleanCrn) return false;

  return !applications.some((app) => {
    if (currentAppId && app.id === currentAppId) return false;

    const appCrn = normalizeRef(app.caseReferenceNumber);
    const loanCrn = normalizeRef(app.loan?.caseReferenceNumber);
    const loanAppNo = normalizeRef(app.loan?.loanAppNo);

    return cleanCrn === appCrn || cleanCrn === loanCrn || cleanCrn === loanAppNo;
  });
};

/**
 * Auto-generates a guaranteed unique Case Reference Number for standalone or API requests.
 */
export const generateUniqueCaseReferenceNumber = (
  applications: ValuationApplication[] = [],
  prefix: string = 'CRN'
): string => {
  const existingSet = getAllExistingCaseReferenceNumbers(applications);
  const currentYear = new Date().getFullYear();

  let candidate = '';
  let counter = 1000 + Math.floor(Math.random() * 9000);

  do {
    counter = Math.floor(10000 + Math.random() * 90000);
    candidate = `${prefix}-${currentYear}-${counter}`;
  } while (existingSet.has(candidate));

  return candidate;
};

/**
 * Collects all existing Collateral Numbers across all applications.
 */
export const getAllExistingCollateralNumbers = (
  applications: ValuationApplication[] = []
): Set<string> => {
  const set = new Set<string>();

  applications.forEach((app) => {
    if (app.collateral?.collateralNumber) {
      set.add(normalizeRef(app.collateral.collateralNumber));
    }
    if (app.collateral?.collateralId) {
      set.add(normalizeRef(app.collateral.collateralId));
    }
    if (app.collateralId) {
      set.add(normalizeRef(app.collateralId));
    }
    if (app.collateralsList && Array.isArray(app.collateralsList)) {
      app.collateralsList.forEach((col) => {
        if (col.collateralNumber) {
          set.add(normalizeRef(col.collateralNumber));
        }
        if (col.collateralId) {
          set.add(normalizeRef(col.collateralId));
        }
      });
    }
  });

  return set;
};

/**
 * Checks whether a Collateral Number is unique across all applications and modal list.
 */
export const isCollateralNumberUnique = (
  colNum: string,
  applications: ValuationApplication[] = [],
  currentAppId?: string,
  excludeIndex?: number,
  modalCollaterals?: { collateralNumber?: string }[]
): boolean => {
  const cleanCol = normalizeRef(colNum);
  if (!cleanCol) return false;

  // 1. Check against existing applications in database
  const existsInApps = applications.some((app) => {
    if (currentAppId && app.id === currentAppId) {
      // For the same application, check if other collaterals have this number
      if (app.collateralsList && Array.isArray(app.collateralsList)) {
        return app.collateralsList.some((c, idx) => {
          if (excludeIndex !== undefined && idx === excludeIndex) return false;
          return normalizeRef(c.collateralNumber) === cleanCol;
        });
      }
      return false;
    }

    const mainColNum = normalizeRef(app.collateral?.collateralNumber);
    const mainColId = normalizeRef(app.collateral?.collateralId);
    const rootColId = normalizeRef(app.collateralId);

    if (mainColNum === cleanCol || mainColId === cleanCol || rootColId === cleanCol) {
      return true;
    }

    if (app.collateralsList && Array.isArray(app.collateralsList)) {
      return app.collateralsList.some(
        (c) => normalizeRef(c.collateralNumber) === cleanCol || normalizeRef(c.collateralId) === cleanCol
      );
    }

    return false;
  });

  if (existsInApps) return false;

  // 2. Check against collaterals currently in the modal
  if (modalCollaterals && Array.isArray(modalCollaterals)) {
    const duplicateInModal = modalCollaterals.some((c, idx) => {
      if (excludeIndex !== undefined && idx === excludeIndex) return false;
      return normalizeRef(c.collateralNumber) === cleanCol;
    });
    if (duplicateInModal) return false;
  }

  return true;
};

/**
 * Auto-generates a guaranteed unique Collateral Number for standalone requests or adding collateral.
 * Format: COL-YYYY-XXXXX (or sequential COL-XXXX)
 */
export const generateUniqueCollateralNumber = (
  applications: ValuationApplication[] = [],
  modalCollateralsOrPrefix: { collateralNumber?: string }[] | string = [],
  maybePrefix: string = 'COL'
): string => {
  const modalCollaterals = Array.isArray(modalCollateralsOrPrefix) ? modalCollateralsOrPrefix : [];
  const prefix = typeof modalCollateralsOrPrefix === 'string' ? modalCollateralsOrPrefix : maybePrefix;

  const existingSet = getAllExistingCollateralNumbers(applications);
  modalCollaterals.forEach((c) => {
    if (c.collateralNumber) {
      existingSet.add(normalizeRef(c.collateralNumber));
    }
  });

  const currentYear = new Date().getFullYear();

  // Try sequential counter first e.g. COL-2026-001, COL-2026-002...
  let seq = 1;
  let candidate = '';

  while (seq <= 9999) {
    const padded = String(seq).padStart(3, '0');
    candidate = `${prefix}-${currentYear}-${padded}`;
    if (!existingSet.has(candidate)) {
      return candidate;
    }
    seq++;
  }

  // If high volume, append random 4-digit salt
  do {
    const rand = Math.floor(1000 + Math.random() * 9000);
    candidate = `${prefix}-${currentYear}-${rand}`;
  } while (existingSet.has(candidate));

  return candidate;
};

/**
 * Generates a single unified Application ID in canonical `APP-XXXXXX` format
 * guaranteed unique across both Valuation and Field Investigation (FI) modules.
 */
export const generateUniqueApplicationId = (
  valuationApplications: { id?: string }[] = [],
  fiApplications: { id?: string; applicationId?: string }[] = []
): string => {
  const existingSet = new Set<string>();
  let maxSeq = 100100;

  const inspectId = (raw?: string) => {
    const norm = normalizeRef(raw);
    if (!norm) return;
    existingSet.add(norm);
    const match = /^APP-(\d{6})$/.exec(norm);
    if (match) {
      const n = Number(match[1]);
      if (Number.isFinite(n) && n >= 100000 && n > maxSeq) {
        maxSeq = n;
      }
    }
  };

  valuationApplications.forEach((a) => inspectId(a.id));
  fiApplications.forEach((a) => {
    inspectId(a.id);
    inspectId(a.applicationId);
  });

  let next = maxSeq + 1;
  while (existingSet.has(`APP-${next}`)) {
    next++;
  }
  return `APP-${next}`;
};
