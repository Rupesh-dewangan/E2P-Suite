import { UserProfile } from '../types';

export const RBAC_MATRIX_STORAGE_KEY = 'mybank_rbac_matrix';
export const BILLING_RBAC_MATRIX_STORAGE_KEY = 'mybank_billing_rbac_matrix';
export const RBAC_UPDATED_EVENT = 'mybank-rbac-updated';

export type OperationalCapabilityKey =
  | 'dashboard'
  | 'valuationProcess'
  | 'createRequest'
  | 'fiProcess'
  | 'createFiRequest'
  | 'approveFiReport'
  | 'ackTask'
  | 'submitValuation'
  | 'approveValuation'
  | 'documentCentre'
  | 'queryWorkspace'
  | 'exceptionWorkspace'
  | 'agencyAgreements'
  | 'agreementNcmApproval'
  | 'agreementLegalConcurrence'
  | 'vendorUam'
  | 'employeeUam'
  | 'mastersConfig';

export type BillingCapabilityKey =
  | 'viewInvoices'
  | 'generateInvoice'
  | 'downloadInvoicePdf'
  | 'applyExtraCharges'
  | 'queryInvoice'
  | 'viewSettlementLedger';

export type RbacMatrixState = Record<string, Record<string, boolean>>;
export type BillingRbacMatrixState = Record<string, Record<string, boolean>>;

export const DEFAULT_RBAC_MATRIX: RbacMatrixState = {
  BANK_ADMIN: {
    dashboard: true,
    valuationProcess: true,
    createRequest: true,
    fiProcess: true,
    createFiRequest: true,
    approveFiReport: true,
    ackTask: false,
    submitValuation: false,
    approveValuation: true,
    documentCentre: true,
    queryWorkspace: true,
    exceptionWorkspace: true,
    agencyAgreements: true,
    agreementNcmApproval: false,
    agreementLegalConcurrence: false,
    vendorUam: true,
    employeeUam: true,
    mastersConfig: true,
  },
  BRANCH_OPS: {
    dashboard: true,
    valuationProcess: true,
    createRequest: true,
    fiProcess: true,
    createFiRequest: true,
    approveFiReport: false,
    ackTask: false,
    submitValuation: false,
    approveValuation: false,
    documentCentre: true,
    queryWorkspace: true,
    exceptionWorkspace: false,
    agencyAgreements: false,
    agreementNcmApproval: false,
    agreementLegalConcurrence: false,
    vendorUam: false,
    employeeUam: false,
    mastersConfig: false,
  },
  CREDIT_RISK_MANAGER: {
    dashboard: true,
    valuationProcess: true,
    createRequest: true,
    fiProcess: true,
    createFiRequest: true,
    approveFiReport: true,
    ackTask: false,
    submitValuation: false,
    approveValuation: true,
    documentCentre: true,
    queryWorkspace: true,
    exceptionWorkspace: true,
    agencyAgreements: true,
    agreementNcmApproval: true,
    agreementLegalConcurrence: false,
    vendorUam: false,
    employeeUam: false,
    mastersConfig: false,
  },
  LEGAL_TECHNICAL_OFFICER: {
    dashboard: true,
    valuationProcess: true,
    createRequest: false,
    fiProcess: true,
    createFiRequest: false,
    approveFiReport: true,
    ackTask: false,
    submitValuation: false,
    approveValuation: true,
    documentCentre: true,
    queryWorkspace: true,
    exceptionWorkspace: true,
    agencyAgreements: true,
    agreementNcmApproval: false,
    agreementLegalConcurrence: true,
    vendorUam: false,
    employeeUam: false,
    mastersConfig: true,
  },
  VIEW_ONLY: {
    dashboard: true,
    valuationProcess: true,
    createRequest: false,
    fiProcess: true,
    createFiRequest: false,
    approveFiReport: false,
    ackTask: false,
    submitValuation: false,
    approveValuation: false,
    documentCentre: false,
    queryWorkspace: false,
    exceptionWorkspace: false,
    agencyAgreements: false,
    agreementNcmApproval: false,
    agreementLegalConcurrence: false,
    vendorUam: false,
    employeeUam: false,
    mastersConfig: false,
  },
  VENDOR_PARENT_ADMIN: {
    dashboard: true,
    valuationProcess: true,
    createRequest: false,
    fiProcess: true,
    createFiRequest: false,
    approveFiReport: false,
    ackTask: true,
    submitValuation: true,
    approveValuation: false,
    documentCentre: true,
    queryWorkspace: true,
    exceptionWorkspace: false,
    agencyAgreements: false,
    agreementNcmApproval: false,
    agreementLegalConcurrence: false,
    vendorUam: false,
    employeeUam: false,
    mastersConfig: false,
  },
  VENDOR_FIELD_VALUER: {
    dashboard: true,
    valuationProcess: true,
    createRequest: false,
    fiProcess: true,
    createFiRequest: false,
    approveFiReport: false,
    ackTask: true,
    submitValuation: true,
    approveValuation: false,
    documentCentre: true,
    queryWorkspace: true,
    exceptionWorkspace: false,
    agencyAgreements: false,
    agreementNcmApproval: false,
    agreementLegalConcurrence: false,
    vendorUam: false,
    employeeUam: false,
    mastersConfig: false,
  },
};

export const DEFAULT_BILLING_RBAC_MATRIX: BillingRbacMatrixState = {
  VENDOR_PARENT_ADMIN: {
    viewInvoices: true,
    generateInvoice: true,
    downloadInvoicePdf: true,
    applyExtraCharges: true,
    queryInvoice: true,
    viewSettlementLedger: true,
  },
  VENDOR_FIELD_VALUER: {
    viewInvoices: true,
    generateInvoice: true,
    downloadInvoicePdf: true,
    applyExtraCharges: true,
    queryInvoice: true,
    viewSettlementLedger: true,
  },
};

export function loadRbacMatrix(): RbacMatrixState {
  if (typeof window === 'undefined') return DEFAULT_RBAC_MATRIX;
  try {
    const saved = window.localStorage.getItem(RBAC_MATRIX_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      const merged: RbacMatrixState = {};
      Object.keys(DEFAULT_RBAC_MATRIX).forEach((role) => {
        merged[role] = {
          ...DEFAULT_RBAC_MATRIX[role],
          ...(parsed?.[role] || {}),
        };
      });
      return merged;
    }
  } catch {
    // ignore corrupted localStorage payload
  }
  return DEFAULT_RBAC_MATRIX;
}

export function loadBillingRbacMatrix(): BillingRbacMatrixState {
  if (typeof window === 'undefined') return DEFAULT_BILLING_RBAC_MATRIX;
  try {
    const saved = window.localStorage.getItem(BILLING_RBAC_MATRIX_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      return {
        VENDOR_PARENT_ADMIN: {
          ...DEFAULT_BILLING_RBAC_MATRIX.VENDOR_PARENT_ADMIN,
          ...(parsed?.VENDOR_PARENT_ADMIN || {}),
        },
        VENDOR_FIELD_VALUER: {
          ...DEFAULT_BILLING_RBAC_MATRIX.VENDOR_FIELD_VALUER,
          ...(parsed?.VENDOR_FIELD_VALUER || {}),
        },
      };
    }
  } catch {
    // ignore corrupted localStorage payload
  }
  return DEFAULT_BILLING_RBAC_MATRIX;
}

export function saveRbacMatrices(matrix: RbacMatrixState, billingMatrix: BillingRbacMatrixState): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(RBAC_MATRIX_STORAGE_KEY, JSON.stringify(matrix));
  window.localStorage.setItem(BILLING_RBAC_MATRIX_STORAGE_KEY, JSON.stringify(billingMatrix));
  window.dispatchEvent(
    new CustomEvent(RBAC_UPDATED_EVENT, {
      detail: { matrix, billingMatrix },
    })
  );
}

export function resolveEffectiveRoleKey(user?: UserProfile | null): string {
  if (!user) return 'BANK_ADMIN';
  if (user.role && DEFAULT_RBAC_MATRIX[user.role]) {
    return user.role;
  }
  if (user.userType === 'VENDOR_USER') {
    return user.vendorChildId ? 'VENDOR_FIELD_VALUER' : 'VENDOR_PARENT_ADMIN';
  }
  return 'BRANCH_OPS';
}

export function isVendorProfile(user?: UserProfile | null): boolean {
  if (!user) return false;
  return (
    user.role === 'VENDOR_PARENT_ADMIN' ||
    user.role === 'VENDOR_FIELD_VALUER' ||
    user.userType === 'VENDOR_USER'
  );
}

export function hasOperationalPermission(
  user: UserProfile | null | undefined,
  capability: OperationalCapabilityKey,
  matrixOverride?: RbacMatrixState
): boolean {
  const roleKey = resolveEffectiveRoleKey(user);
  const matrix = matrixOverride || loadRbacMatrix();
  const roleEntry = matrix[roleKey] || DEFAULT_RBAC_MATRIX[roleKey];
  if (roleEntry && typeof roleEntry[capability] === 'boolean') {
    return roleEntry[capability];
  }
  return false;
}

export function hasBillingPermission(
  user: UserProfile | null | undefined,
  capability: BillingCapabilityKey,
  billingMatrixOverride?: BillingRbacMatrixState
): boolean {
  // Internal bank users validate/view invoices; Vendor Billing RBAC matrix governs Vendor roles
  if (!isVendorProfile(user)) {
    return capability === 'viewInvoices' || capability === 'downloadInvoicePdf' || capability === 'queryInvoice' || capability === 'viewSettlementLedger';
  }
  const roleKey =
    user?.role === 'VENDOR_FIELD_VALUER' || user?.vendorChildId
      ? 'VENDOR_FIELD_VALUER'
      : 'VENDOR_PARENT_ADMIN';
  const matrix = billingMatrixOverride || loadBillingRbacMatrix();
  const roleEntry = matrix[roleKey] || DEFAULT_BILLING_RBAC_MATRIX[roleKey];
  if (roleEntry && typeof roleEntry[capability] === 'boolean') {
    return roleEntry[capability];
  }
  return true;
}
