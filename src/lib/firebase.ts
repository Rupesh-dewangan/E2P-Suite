import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import {
  initializeFirestore,
  setLogLevel,
  collection,
  doc,
  setDoc,
  deleteDoc,
  getDocs,
  getDoc,
  getDocFromServer,
  onSnapshot,
  writeBatch,
  Unsubscribe,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  ValuationApplication,
  ParentVendor,
  BankEmployee,
  BankBranch,
  BillingInvoice,
  SlaMasterRule,
  ReasonCodeMaster,
  SourceLosSystem,
  UamAuditLog,
  VendorAgreement,
  AgencyAgreement,
  AgencyAgreementWorkflowRequest,
  AgencyTypeMaster,
  FiApplication,
} from '../types';

// Silence internal Firestore connection retries and offline state notices
setLogLevel('silent');

// Intercept benign Firestore connection warnings in sandboxed preview containers
if (typeof window !== 'undefined') {
  const originalConsoleError = console.error;
  console.error = (...args: unknown[]) => {
    const message = args
      .map((a) => (typeof a === 'string' ? a : a instanceof Error ? a.message : ''))
      .join(' ');
    if (
      message.includes('Could not reach Cloud Firestore backend') ||
      (message.includes('@firebase/firestore') && message.includes('unavailable'))
    ) {
      console.info('[Firestore Sync Notice] Operating with offline cache/sync:', message);
      return;
    }
    originalConsoleError.apply(console, args);
  };
}

// Initialize Firebase App
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

// Initialize Firestore with configured databaseId and forced long-polling
// This bypasses WebSocket restrictions in sandboxed iframes and cloud proxies immediately
export const db = initializeFirestore(
  app,
  {
    experimentalForceLongPolling: true,
  },
  firebaseConfig.firestoreDatabaseId && firebaseConfig.firestoreDatabaseId !== '(default)'
    ? firebaseConfig.firestoreDatabaseId
    : undefined
);
export const auth = getAuth(app);

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
if (typeof window !== 'undefined') {
  void testConnection();
}

// Collections
export const COLLECTIONS = {
  APPLICATIONS: 'applications',
  FI_APPLICATIONS: 'fiApplications',
  INVOICES: 'invoices',
  VENDORS: 'vendors',
  AGREEMENTS: 'agreements',
  AGREEMENT_WORKFLOWS: 'agreementWorkflows',
  EMPLOYEES: 'employees',
  BRANCHES: 'branches',
  MASTERS: 'masters',
} as const;

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errCode = (error as any)?.code;
  const errMsg = error instanceof Error ? error.message : String(error);
  if (
    errCode === 'unavailable' ||
    errMsg.includes('unavailable') ||
    errMsg.includes('Could not reach Cloud Firestore backend')
  ) {
    console.info(`[Firestore Sync] [${operationType}] for path '${path}': Operating in offline mode or waiting for backend connection.`);
    return;
  }
  const currentUser = auth.currentUser;
  const errInfo: FirestoreErrorInfo = {
    error: errMsg,
    authInfo: currentUser
      ? {
          userId: currentUser.uid,
          email: currentUser.email,
          emailVerified: currentUser.emailVerified,
          isAnonymous: currentUser.isAnonymous,
          tenantId: currentUser.tenantId,
          providerInfo:
            currentUser.providerData?.map((provider) => ({
              providerId: provider.providerId,
              email: provider.email,
            })) || [],
        }
      : {},
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
}

/**
 * Recursively cleans any object/array before writing to Firestore.
 * Strips all `undefined` values, converting nested structures safely.
 */
export function sanitizeForFirestore<T>(data: T): T {
  if (data === undefined) {
    return null as unknown as T;
  }
  if (data === null || typeof data !== 'object') {
    return data;
  }
  if (data instanceof Date) {
    return data.toISOString() as unknown as T;
  }
  if (Array.isArray(data)) {
    return data
      .filter((item) => item !== undefined)
      .map((item) => sanitizeForFirestore(item)) as unknown as T;
  }
  const cleaned: Record<string, any> = {};
  for (const [key, value] of Object.entries(data)) {
    if (value !== undefined) {
      cleaned[key] = sanitizeForFirestore(value);
    }
  }
  return cleaned as T;
}

// Real-time Listeners
export function subscribeApplications(
  onUpdate: (apps: ValuationApplication[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const colRef = collection(db, COLLECTIONS.APPLICATIONS);
  return onSnapshot(
    colRef,
    (snapshot) => {
      const list: ValuationApplication[] = [];
      snapshot.forEach((docSnap) => {
        list.push(docSnap.data() as ValuationApplication);
      });
      onUpdate(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.GET, COLLECTIONS.APPLICATIONS);
      if (onError) onError(err);
    }
  );
}

export function subscribeFiApplications(
  onUpdate: (apps: FiApplication[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const colRef = collection(db, COLLECTIONS.FI_APPLICATIONS);
  return onSnapshot(
    colRef,
    (snapshot) => {
      const list: FiApplication[] = [];
      snapshot.forEach((docSnap) => {
        list.push(docSnap.data() as FiApplication);
      });
      onUpdate(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.GET, COLLECTIONS.FI_APPLICATIONS);
      if (onError) onError(err);
    }
  );
}

export function subscribeInvoices(
  onUpdate: (invoices: BillingInvoice[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const colRef = collection(db, COLLECTIONS.INVOICES);
  return onSnapshot(
    colRef,
    (snapshot) => {
      const list: BillingInvoice[] = [];
      snapshot.forEach((docSnap) => {
        list.push(docSnap.data() as BillingInvoice);
      });
      onUpdate(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.GET, COLLECTIONS.INVOICES);
      if (onError) onError(err);
    }
  );
}

export function subscribeVendors(
  onUpdate: (vendors: ParentVendor[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const colRef = collection(db, COLLECTIONS.VENDORS);
  return onSnapshot(
    colRef,
    (snapshot) => {
      const seen = new Set<string>();
      const list: ParentVendor[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data() as ParentVendor;
        const id = data.parentVendorId || docSnap.id;
        if (id && !seen.has(id)) {
          seen.add(id);
          list.push({ ...data, parentVendorId: id });
        }
      });
      onUpdate(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.GET, COLLECTIONS.VENDORS);
      if (onError) onError(err);
    }
  );
}

export function subscribeEmployees(
  onUpdate: (employees: BankEmployee[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const colRef = collection(db, COLLECTIONS.EMPLOYEES);
  return onSnapshot(
    colRef,
    (snapshot) => {
      const list: BankEmployee[] = [];
      snapshot.forEach((docSnap) => {
        list.push(docSnap.data() as BankEmployee);
      });
      onUpdate(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.GET, COLLECTIONS.EMPLOYEES);
      if (onError) onError(err);
    }
  );
}

export function subscribeBranches(
  onUpdate: (branches: BankBranch[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const colRef = collection(db, COLLECTIONS.BRANCHES);
  return onSnapshot(
    colRef,
    (snapshot) => {
      const list: BankBranch[] = [];
      snapshot.forEach((docSnap) => {
        list.push(docSnap.data() as BankBranch);
      });
      onUpdate(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.GET, COLLECTIONS.BRANCHES);
      if (onError) onError(err);
    }
  );
}

export function subscribeAgreements(
  onUpdate: (agreements: AgencyAgreement[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const colRef = collection(db, COLLECTIONS.AGREEMENTS);
  return onSnapshot(
    colRef,
    (snapshot) => {
      const list: AgencyAgreement[] = [];
      snapshot.forEach((docSnap) => {
        const item = docSnap.data() as AgencyAgreement;
        if (item && (item.agreementId || docSnap.id)) {
          list.push({ ...item, agreementId: item.agreementId || docSnap.id });
        }
      });
      onUpdate(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.GET, COLLECTIONS.AGREEMENTS);
      if (onError) onError(err);
    }
  );
}

export function subscribeAgreementWorkflows(
  onUpdate: (requests: AgencyAgreementWorkflowRequest[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const colRef = collection(db, COLLECTIONS.AGREEMENT_WORKFLOWS);
  return onSnapshot(
    colRef,
    (snapshot) => {
      const list: AgencyAgreementWorkflowRequest[] = [];
      snapshot.forEach((docSnap) => {
        const item = docSnap.data() as AgencyAgreementWorkflowRequest;
        if (item && (item.requestId || docSnap.id)) {
          list.push({ ...item, requestId: item.requestId || docSnap.id });
        }
      });
      onUpdate(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.GET, COLLECTIONS.AGREEMENT_WORKFLOWS);
      if (onError) onError(err);
    }
  );
}

export function subscribeMasters(
  onUpdate: (masters: Record<string, any>) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const colRef = collection(db, COLLECTIONS.MASTERS);
  return onSnapshot(
    colRef,
    (snapshot) => {
      const data: Record<string, any> = {};
      snapshot.forEach((docSnap) => {
        data[docSnap.id] = docSnap.data();
      });
      onUpdate(data);
    },
    (err) => {
      handleFirestoreError(err, OperationType.GET, COLLECTIONS.MASTERS);
      if (onError) onError(err);
    }
  );
}

// Single Document Mutations
export async function syncApplicationDoc(appData: ValuationApplication): Promise<void> {
  const sanitized = sanitizeForFirestore({
    ...appData,
    updatedAt: new Date().toISOString(),
  });
  const docRef = doc(db, COLLECTIONS.APPLICATIONS, appData.id);
  try {
    await setDoc(docRef, sanitized, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${COLLECTIONS.APPLICATIONS}/${appData.id}`);
  }
}

export async function deleteApplicationDoc(appId: string): Promise<void> {
  const docRef = doc(db, COLLECTIONS.APPLICATIONS, appId);
  try {
    await deleteDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${COLLECTIONS.APPLICATIONS}/${appId}`);
  }
}

const FIRESTORE_SAFE_DOC_BYTES = 860_000;

const COMPACTED_PHOTO_PLACEHOLDER_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180" viewBox="0 0 320 180"><rect width="320" height="180" fill="#f1f5f9"/><text x="50%" y="48%" dominant-baseline="middle" text-anchor="middle" fill="#475569" font-family="sans-serif" font-size="13" font-weight="600">Site Photo Archived</text><text x="50%" y="63%" dominant-baseline="middle" text-anchor="middle" fill="#64748b" font-family="sans-serif" font-size="11">Metadata &amp; GPS coordinates preserved</text></svg>'
  );

function isLargeInlineDataUrl(value: unknown, maxChars = 4096): boolean {
  return typeof value === 'string' && value.startsWith('data:') && value.length > maxChars;
}

function getUtf8ByteLength(payload: unknown): number {
  const serialized = JSON.stringify(payload);
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(serialized).length;
  }
  return serialized.length * 2;
}

function stripHeavyMediaFromAssessment(assessment: any): any {
  if (!assessment || typeof assessment !== 'object') return assessment;
  const next: any = { ...assessment };

  if (next.uploadedReport && typeof next.uploadedReport === 'object') {
    if (isLargeInlineDataUrl(next.uploadedReport.fileUrl, 4096)) {
      const { fileUrl: _omitted, ...reportMeta } = next.uploadedReport;
      next.uploadedReport = reportMeta;
    }
  }

  if (Array.isArray(next.geoPhotos)) {
    next.geoPhotos = next.geoPhotos.map((photo: any) => {
      if (photo && typeof photo === 'object' && isLargeInlineDataUrl(photo.url, 8192)) {
        return {
          ...photo,
          url: COMPACTED_PHOTO_PLACEHOLDER_SVG,
        };
      }
      return photo;
    });
  }

  return next;
}

function compactFiAssignment(asg: any, keepCanonicalMedia: boolean): any {
  if (!asg || typeof asg !== 'object') return asg;
  const next: any = { ...asg };

  if (next.assessment) {
    next.assessment = keepCanonicalMedia
      ? next.assessment
      : stripHeavyMediaFromAssessment(next.assessment);
  }

  if (Array.isArray(next.reportVersions)) {
    next.reportVersions = next.reportVersions.map((rv: any) =>
      rv && typeof rv === 'object' && rv.assessment
        ? { ...rv, assessment: stripHeavyMediaFromAssessment(rv.assessment) }
        : rv
    );
  }

  return next;
}

/**
 * Prevents Firestore 1 MiB document size rejections on FI applications by:
 * 1. Always deduplicating heavy inline base64 report/photo blobs across mirrored
 *    borrower assignments and historical reportVersions (keeping one canonical copy).
 * 2. If the document still exceeds the safe byte budget (e.g. multi-file batch),
 *    compacting inline data URLs while preserving all report metadata & statuses.
 */
function compactFiApplicationForFirestore(fiApp: FiApplication): FiApplication {
  const hasUnits = Array.isArray(fiApp.verificationUnits) && fiApp.verificationUnits.length > 0;

  const deduplicated: FiApplication = {
    ...fiApp,
    verificationUnits: hasUnits
      ? fiApp.verificationUnits!.map((unit) => ({
          ...unit,
          assignments: (unit.assignments || []).map((asg) => compactFiAssignment(asg, true)),
        }))
      : fiApp.verificationUnits,
    borrowers: (fiApp.borrowers || []).map((b) => ({
      ...b,
      addresses: (b.addresses || []).map((addr) => ({
        ...addr,
        assignments: (addr.assignments || []).map((asg) =>
          compactFiAssignment(asg, !hasUnits)
        ),
      })),
    })),
  };

  if (getUtf8ByteLength(deduplicated) <= FIRESTORE_SAFE_DOC_BYTES) {
    return deduplicated;
  }

  // Fallback budget pass: strip inline data URLs from canonical assignments too
  // so status transitions, remarks, and file metadata always persist to Firestore.
  return {
    ...deduplicated,
    verificationUnits: hasUnits
      ? deduplicated.verificationUnits!.map((unit) => ({
          ...unit,
          assignments: (unit.assignments || []).map((asg) => compactFiAssignment(asg, false)),
        }))
      : deduplicated.verificationUnits,
    borrowers: (deduplicated.borrowers || []).map((b) => ({
      ...b,
      addresses: (b.addresses || []).map((addr) => ({
        ...addr,
        assignments: (addr.assignments || []).map((asg) => compactFiAssignment(asg, false)),
      })),
    })),
  };
}

export async function syncFiApplicationDoc(fiAppData: FiApplication): Promise<boolean> {
  const compacted = compactFiApplicationForFirestore(fiAppData);
  const sanitized = sanitizeForFirestore({
    ...compacted,
    updatedAt: new Date().toISOString(),
  });
  const docRef = doc(db, COLLECTIONS.FI_APPLICATIONS, fiAppData.id);
  try {
    await setDoc(docRef, sanitized, { merge: true });
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${COLLECTIONS.FI_APPLICATIONS}/${fiAppData.id}`);
    return false;
  }
}

export async function deleteFiApplicationDoc(fiAppId: string): Promise<void> {
  const docRef = doc(db, COLLECTIONS.FI_APPLICATIONS, fiAppId);
  try {
    await deleteDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${COLLECTIONS.FI_APPLICATIONS}/${fiAppId}`);
  }
}

export async function ensureFiApplicationsSeeded(initialFiApps: FiApplication[]): Promise<void> {
  if (!initialFiApps || initialFiApps.length === 0) return;
  try {
    const snap = await getDocs(collection(db, COLLECTIONS.FI_APPLICATIONS));
    if (!snap.empty) return;
    const initDoc = await getDoc(doc(db, COLLECTIONS.MASTERS, 'fiSystemInit'));
    if (initDoc.exists() && initDoc.data()?.initialized) return;

    const batch = writeBatch(db);
    initialFiApps.forEach((item) => {
      batch.set(doc(db, COLLECTIONS.FI_APPLICATIONS, item.id), sanitizeForFirestore(item));
    });
    batch.set(doc(db, COLLECTIONS.MASTERS, 'fiSystemInit'), {
      initialized: true,
      seededAt: new Date().toISOString(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'fi-initial-seed');
  }
}

export async function ensureUnifiedFiMigration(initialFiApps: FiApplication[]): Promise<void> {
  if (!initialFiApps || initialFiApps.length === 0) return;
  try {
    const migV3Doc = await getDoc(doc(db, COLLECTIONS.MASTERS, 'fiUnifiedV3Init'));
    if (migV3Doc.exists() && migV3Doc.data()?.initialized) return;

    const migDoc = await getDoc(doc(db, COLLECTIONS.MASTERS, 'fiUnifiedV2Init'));
    const v2Done = migDoc.exists() && migDoc.data()?.initialized;

    const existingSnap = await getDocs(collection(db, COLLECTIONS.FI_APPLICATIONS));
    const existingIds = new Set<string>();
    existingSnap.forEach((d) => existingIds.add(d.id));

    const batch = writeBatch(db);
    if (!v2Done) {
      ['FI-APP-200001', 'FI-APP-200002', 'FI-APP-200003'].forEach((legacyId) => {
        batch.delete(doc(db, COLLECTIONS.FI_APPLICATIONS, legacyId));
      });
      initialFiApps.forEach((item) => {
        batch.set(doc(db, COLLECTIONS.FI_APPLICATIONS, item.id), sanitizeForFirestore(item));
      });
      batch.set(doc(db, COLLECTIONS.MASTERS, 'fiUnifiedV2Init'), {
        initialized: true,
        migratedAt: new Date().toISOString(),
      });
    } else {
      initialFiApps.forEach((item) => {
        if (!existingIds.has(item.id)) {
          batch.set(doc(db, COLLECTIONS.FI_APPLICATIONS, item.id), sanitizeForFirestore(item));
        }
      });
    }

    batch.set(doc(db, COLLECTIONS.MASTERS, 'fiUnifiedV3Init'), {
      initialized: true,
      migratedAt: new Date().toISOString(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'fi-unified-v3-migration');
  }
}

export async function ensureFiReferenceDataSeeded(params: {
  fiVendors: ParentVendor[];
  fiAgreements: AgencyAgreement[];
  allAgencyTypes: AgencyTypeMaster[];
  allServiceTiers: any[];
  allInitiationCodes: any[];
}): Promise<void> {
  try {
    const refInitDoc = await getDoc(doc(db, COLLECTIONS.MASTERS, 'fiRefDataInit'));
    if (refInitDoc.exists() && refInitDoc.data()?.initialized) return;

    const batch = writeBatch(db);

    // 1. Ensure FI vendors exist if not already present
    const vendorSnap = await getDocs(collection(db, COLLECTIONS.VENDORS));
    const existingVendorIds = new Set<string>();
    vendorSnap.forEach((d) => existingVendorIds.add(d.id));
    params.fiVendors.forEach((v) => {
      if (!existingVendorIds.has(v.parentVendorId)) {
        batch.set(doc(db, COLLECTIONS.VENDORS, v.parentVendorId), sanitizeForFirestore(v));
      }
    });

    // 2. Ensure FI agreements exist if not already present
    const agrSnap = await getDocs(collection(db, COLLECTIONS.AGREEMENTS));
    const existingAgrIds = new Set<string>();
    agrSnap.forEach((d) => existingAgrIds.add(d.id));
    params.fiAgreements.forEach((a) => {
      if (!existingAgrIds.has(a.agreementId)) {
        batch.set(doc(db, COLLECTIONS.AGREEMENTS, a.agreementId), sanitizeForFirestore(a));
      }
    });

    // 3. Ensure FI agency type, service tiers, and initiation codes are merged into masters
    const mergeMasterList = async (masterKey: string, defaults: any[], idKey: string) => {
      const mSnap = await getDoc(doc(db, COLLECTIONS.MASTERS, masterKey));
      if (mSnap.exists()) {
        const raw = mSnap.data();
        const existingList: any[] = Array.isArray(raw?.list)
          ? raw.list
          : Array.isArray(raw?.data?.list)
          ? raw.data.list
          : [];
        const existingKeys = new Set(existingList.map((item) => item?.[idKey] || item?.code || item?.id));
        const missing = defaults.filter((d) => !existingKeys.has(d[idKey]) && !existingKeys.has(d.code) && !existingKeys.has(d.id));
        if (missing.length > 0) {
          batch.set(
            doc(db, COLLECTIONS.MASTERS, masterKey),
            sanitizeForFirestore({ list: [...existingList, ...missing], updatedAt: new Date().toISOString() }),
            { merge: false }
          );
        }
      }
    };

    await mergeMasterList('agencyTypeMasters', params.allAgencyTypes, 'typeCode');
    await mergeMasterList('serviceTierMasters', params.allServiceTiers, 'tierCode');
    await mergeMasterList('initiationCodeMasters', params.allInitiationCodes, 'code');

    batch.set(doc(db, COLLECTIONS.MASTERS, 'fiRefDataInit'), {
      initialized: true,
      seededAt: new Date().toISOString(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'fi-ref-data-seed');
  }
}

export async function syncInvoiceDoc(invoiceData: BillingInvoice): Promise<void> {
  const sanitized = sanitizeForFirestore(invoiceData);
  const docRef = doc(db, COLLECTIONS.INVOICES, invoiceData.invoiceId);
  try {
    await setDoc(docRef, sanitized, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${COLLECTIONS.INVOICES}/${invoiceData.invoiceId}`);
  }
}

export async function syncVendorDoc(vendorData: ParentVendor): Promise<void> {
  const sanitized = sanitizeForFirestore(vendorData);
  const docRef = doc(db, COLLECTIONS.VENDORS, vendorData.parentVendorId);
  try {
    await setDoc(docRef, sanitized, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${COLLECTIONS.VENDORS}/${vendorData.parentVendorId}`);
  }
}

export async function deleteVendorDoc(parentVendorId: string): Promise<void> {
  const docRef = doc(db, COLLECTIONS.VENDORS, parentVendorId);
  try {
    await deleteDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${COLLECTIONS.VENDORS}/${parentVendorId}`);
  }
}

export async function syncAgreementDoc(agreementData: AgencyAgreement): Promise<void> {
  const sanitized = sanitizeForFirestore({
    ...agreementData,
    updatedAt: new Date().toISOString().split('T')[0],
  });
  const docRef = doc(db, COLLECTIONS.AGREEMENTS, agreementData.agreementId);
  try {
    await setDoc(docRef, sanitized, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${COLLECTIONS.AGREEMENTS}/${agreementData.agreementId}`);
  }
}

export async function deleteAgreementDoc(agreementId: string): Promise<void> {
  const docRef = doc(db, COLLECTIONS.AGREEMENTS, agreementId);
  try {
    await deleteDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${COLLECTIONS.AGREEMENTS}/${agreementId}`);
  }
}

export async function syncAgreementWorkflowDoc(
  requestData: AgencyAgreementWorkflowRequest
): Promise<void> {
  const sanitized = sanitizeForFirestore({
    ...requestData,
    updatedAt: new Date().toISOString(),
  });
  const docRef = doc(db, COLLECTIONS.AGREEMENT_WORKFLOWS, requestData.requestId);
  try {
    await setDoc(docRef, sanitized, { merge: true });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      `${COLLECTIONS.AGREEMENT_WORKFLOWS}/${requestData.requestId}`
    );
  }
}

export async function deleteAgreementWorkflowDoc(requestId: string): Promise<void> {
  const docRef = doc(db, COLLECTIONS.AGREEMENT_WORKFLOWS, requestId);
  try {
    await deleteDoc(docRef);
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.DELETE,
      `${COLLECTIONS.AGREEMENT_WORKFLOWS}/${requestId}`
    );
  }
}

export async function ensureAgreementWorkflowsSeeded(
  initialRequests: AgencyAgreementWorkflowRequest[]
): Promise<void> {
  if (!initialRequests || initialRequests.length === 0) return;
  try {
    const initDoc = await getDoc(doc(db, COLLECTIONS.MASTERS, 'agreementWorkflowsInit'));
    if (initDoc.exists() && initDoc.data()?.initialized) return;

    const snap = await getDocs(collection(db, COLLECTIONS.AGREEMENT_WORKFLOWS));
    if (!snap.empty) {
      await setDoc(doc(db, COLLECTIONS.MASTERS, 'agreementWorkflowsInit'), {
        initialized: true,
        seededAt: new Date().toISOString(),
      });
      return;
    }

    const batch = writeBatch(db);
    initialRequests.forEach((item) => {
      batch.set(
        doc(db, COLLECTIONS.AGREEMENT_WORKFLOWS, item.requestId),
        sanitizeForFirestore(item)
      );
    });
    batch.set(doc(db, COLLECTIONS.MASTERS, 'agreementWorkflowsInit'), {
      initialized: true,
      seededAt: new Date().toISOString(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'agreement-workflows-seed');
  }
}

export async function deleteInvoiceDoc(invoiceId: string): Promise<void> {
  const docRef = doc(db, COLLECTIONS.INVOICES, invoiceId);
  try {
    await deleteDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${COLLECTIONS.INVOICES}/${invoiceId}`);
  }
}

export async function syncEmployeeDoc(employeeData: BankEmployee): Promise<void> {
  const sanitized = sanitizeForFirestore(employeeData);
  const docRef = doc(db, COLLECTIONS.EMPLOYEES, employeeData.employeeId);
  try {
    await setDoc(docRef, sanitized, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${COLLECTIONS.EMPLOYEES}/${employeeData.employeeId}`);
  }
}

export async function deleteEmployeeDoc(employeeId: string): Promise<void> {
  const docRef = doc(db, COLLECTIONS.EMPLOYEES, employeeId);
  try {
    await deleteDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${COLLECTIONS.EMPLOYEES}/${employeeId}`);
  }
}

export async function syncBranchDoc(branchData: BankBranch): Promise<void> {
  const sanitized = sanitizeForFirestore(branchData);
  const docRef = doc(db, COLLECTIONS.BRANCHES, branchData.branchCode);
  try {
    await setDoc(docRef, sanitized, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${COLLECTIONS.BRANCHES}/${branchData.branchCode}`);
  }
}

export async function deleteBranchDoc(branchCode: string): Promise<void> {
  const docRef = doc(db, COLLECTIONS.BRANCHES, branchCode);
  try {
    await deleteDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${COLLECTIONS.BRANCHES}/${branchCode}`);
  }
}

export async function syncMasterDoc(masterId: string, masterData: any): Promise<void> {
  const isArray = Array.isArray(masterData);
  const list = isArray ? masterData : (masterData?.list || masterData?.data?.list || masterData);
  const payload = {
    list: Array.isArray(list) ? list : (isArray ? masterData : []),
    data: masterData,
    updatedAt: new Date().toISOString(),
  };
  const sanitized = sanitizeForFirestore(payload);
  const docRef = doc(db, COLLECTIONS.MASTERS, masterId);
  try {
    await setDoc(docRef, sanitized, { merge: false });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${COLLECTIONS.MASTERS}/${masterId}`);
  }
}

// Database Seeding & Initialization
export async function initializeDatabaseIfEmpty(initialData: {
  applications: ValuationApplication[];
  vendors: ParentVendor[];
  agreements?: AgencyAgreement[] | VendorAgreement[];
  employees: BankEmployee[];
  branches: BankBranch[];
  invoices: BillingInvoice[];
  slaRules: SlaMasterRule[];
  reasonCodes: ReasonCodeMaster[];
  losSystems: SourceLosSystem[];
  uamLogs: UamAuditLog[];
  stateMasters?: any[];
  regionMasters?: any[];
  cityMasters?: any[];
  serviceTierMasters?: any[];
  agencyTypeMasters?: any[];
  initiationCodeMasters?: any[];
  extraChargeMasters?: any[];
}): Promise<boolean> {
  try {
    // 1. Check if database has already been initialized. If so, DO NOT re-seed deleted records!
    const initDocSnap = await getDoc(doc(db, COLLECTIONS.MASTERS, 'systemInit'));
    if (initDocSnap.exists() && initDocSnap.data()?.initialized) {
      return false; // Database already seeded and initialized
    }

    const appSnap = await getDocs(collection(db, COLLECTIONS.APPLICATIONS));
    if (!appSnap.empty) {
      // Mark as initialized so subsequent empties won't re-seed
      await setDoc(doc(db, COLLECTIONS.MASTERS, 'systemInit'), {
        initialized: true,
        seededAt: new Date().toISOString(),
      });
      return false;
    }

    console.log('Seeding initial bank data to live Firestore...');
    const batch = writeBatch(db);

    // Seed Applications
    initialData.applications.forEach((appItem) => {
      const docRef = doc(db, COLLECTIONS.APPLICATIONS, appItem.id);
      batch.set(docRef, sanitizeForFirestore(appItem));
    });

    // Seed Vendors
    initialData.vendors.forEach((vendorItem) => {
      const docRef = doc(db, COLLECTIONS.VENDORS, vendorItem.parentVendorId);
      batch.set(docRef, sanitizeForFirestore(vendorItem));
    });

    // Seed Agreements
    if (initialData.agreements && initialData.agreements.length > 0) {
      initialData.agreements.forEach((agrItem: any) => {
        const docRef = doc(db, COLLECTIONS.AGREEMENTS, agrItem.agreementId);
        batch.set(docRef, sanitizeForFirestore(agrItem));
      });
    }

    // Seed Employees
    initialData.employees.forEach((empItem) => {
      const docRef = doc(db, COLLECTIONS.EMPLOYEES, empItem.employeeId);
      batch.set(docRef, sanitizeForFirestore(empItem));
    });

    // Seed Branches
    initialData.branches.forEach((branchItem) => {
      const docRef = doc(db, COLLECTIONS.BRANCHES, branchItem.branchCode);
      batch.set(docRef, sanitizeForFirestore(branchItem));
    });

    // Seed Invoices
    initialData.invoices.forEach((invItem) => {
      const docRef = doc(db, COLLECTIONS.INVOICES, invItem.invoiceId);
      batch.set(docRef, sanitizeForFirestore(invItem));
    });

    // Seed Masters
    const slaDocRef = doc(db, COLLECTIONS.MASTERS, 'slaRules');
    batch.set(slaDocRef, sanitizeForFirestore({ list: initialData.slaRules }));

    const reasonDocRef = doc(db, COLLECTIONS.MASTERS, 'reasonCodes');
    batch.set(reasonDocRef, sanitizeForFirestore({ list: initialData.reasonCodes }));

    const losDocRef = doc(db, COLLECTIONS.MASTERS, 'losSystems');
    batch.set(losDocRef, sanitizeForFirestore({ list: initialData.losSystems }));

    const uamLogsDocRef = doc(db, COLLECTIONS.MASTERS, 'uamLogs');
    batch.set(uamLogsDocRef, sanitizeForFirestore({ list: initialData.uamLogs }));

    if (initialData.stateMasters) {
      const stateDocRef = doc(db, COLLECTIONS.MASTERS, 'stateMasters');
      batch.set(stateDocRef, sanitizeForFirestore({ list: initialData.stateMasters }));
    }

    if (initialData.regionMasters) {
      const regionDocRef = doc(db, COLLECTIONS.MASTERS, 'regionMasters');
      batch.set(regionDocRef, sanitizeForFirestore({ list: initialData.regionMasters }));
    }

    if (initialData.cityMasters) {
      const cityDocRef = doc(db, COLLECTIONS.MASTERS, 'cityMasters');
      batch.set(cityDocRef, sanitizeForFirestore({ list: initialData.cityMasters }));
    }

    if (initialData.serviceTierMasters) {
      const tierDocRef = doc(db, COLLECTIONS.MASTERS, 'serviceTierMasters');
      batch.set(tierDocRef, sanitizeForFirestore({ list: initialData.serviceTierMasters }));
    }

    if (initialData.agencyTypeMasters) {
      const typeDocRef = doc(db, COLLECTIONS.MASTERS, 'agencyTypeMasters');
      batch.set(typeDocRef, sanitizeForFirestore({ list: initialData.agencyTypeMasters }));
    }

    if (initialData.initiationCodeMasters) {
      const initCodeDocRef = doc(db, COLLECTIONS.MASTERS, 'initiationCodeMasters');
      batch.set(initCodeDocRef, sanitizeForFirestore({ list: initialData.initiationCodeMasters }));
    }

    if (initialData.extraChargeMasters) {
      const extraDocRef = doc(db, COLLECTIONS.MASTERS, 'extraChargeMasters');
      batch.set(extraDocRef, sanitizeForFirestore({ list: initialData.extraChargeMasters }));
    }

    if (initialData.agreements) {
      const agrMasterDocRef = doc(db, COLLECTIONS.MASTERS, 'agencyAgreements');
      batch.set(agrMasterDocRef, sanitizeForFirestore({ list: initialData.agreements }));
    }

    const systemInitDocRef = doc(db, COLLECTIONS.MASTERS, 'systemInit');
    batch.set(systemInitDocRef, { initialized: true, seededAt: new Date().toISOString() });

    await batch.commit();
    console.log('Live database seeding completed successfully!');
    return true;
  } catch (error: any) {
    if (error?.code === 'unavailable') {
      console.info('Firestore is connecting / offline. Will seed when connection is established.');
    } else {
      handleFirestoreError(error, OperationType.WRITE, 'initial-seed');
    }
    return false;
  }
}

// Force re-seed / reset
export async function resetDatabase(initialData: {
  applications: ValuationApplication[];
  vendors: ParentVendor[];
  agreements?: VendorAgreement[];
  employees: BankEmployee[];
  branches: BankBranch[];
  invoices: BillingInvoice[];
  slaRules: SlaMasterRule[];
  reasonCodes: ReasonCodeMaster[];
  losSystems: SourceLosSystem[];
  uamLogs: UamAuditLog[];
}): Promise<void> {
  const batch = writeBatch(db);

  initialData.applications.forEach((appItem) => {
    const docRef = doc(db, COLLECTIONS.APPLICATIONS, appItem.id);
    batch.set(docRef, sanitizeForFirestore(appItem));
  });

  initialData.vendors.forEach((vendorItem) => {
    const docRef = doc(db, COLLECTIONS.VENDORS, vendorItem.parentVendorId);
    batch.set(docRef, sanitizeForFirestore(vendorItem));
  });

  if (initialData.agreements) {
    initialData.agreements.forEach((agrItem) => {
      const docRef = doc(db, COLLECTIONS.AGREEMENTS, agrItem.agreementId);
      batch.set(docRef, sanitizeForFirestore(agrItem));
    });
  }

  initialData.employees.forEach((empItem) => {
    const docRef = doc(db, COLLECTIONS.EMPLOYEES, empItem.employeeId);
    batch.set(docRef, sanitizeForFirestore(empItem));
  });

  initialData.branches.forEach((branchItem) => {
    const docRef = doc(db, COLLECTIONS.BRANCHES, branchItem.branchCode);
    batch.set(docRef, sanitizeForFirestore(branchItem));
  });

  initialData.invoices.forEach((invItem) => {
    const docRef = doc(db, COLLECTIONS.INVOICES, invItem.invoiceId);
    batch.set(docRef, sanitizeForFirestore(invItem));
  });

  batch.set(doc(db, COLLECTIONS.MASTERS, 'slaRules'), sanitizeForFirestore({ list: initialData.slaRules }));
  batch.set(doc(db, COLLECTIONS.MASTERS, 'reasonCodes'), sanitizeForFirestore({ list: initialData.reasonCodes }));
  batch.set(doc(db, COLLECTIONS.MASTERS, 'losSystems'), sanitizeForFirestore({ list: initialData.losSystems }));
  batch.set(doc(db, COLLECTIONS.MASTERS, 'uamLogs'), sanitizeForFirestore({ list: initialData.uamLogs }));

  await batch.commit();
}
