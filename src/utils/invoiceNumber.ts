import { BillingInvoice, ParentVendor } from '../types';
import { normalizeValuationRequestId } from './statusHelpers';
import { normalizeFiRequestId } from './fiStatusHelpers';

const MONTH_ABBR = [
  'JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN',
  'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC',
] as const;

const FULL_MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
] as const;

const MONTH_NAME_TO_INDEX: Record<string, number> = {
  jan: 0, january: 0,
  feb: 1, february: 1,
  mar: 2, march: 2,
  apr: 3, april: 3,
  may: 4,
  jun: 5, june: 5,
  jul: 6, july: 6,
  aug: 7, august: 7,
  sep: 8, sept: 8, september: 8,
  oct: 9, october: 9,
  nov: 10, november: 10,
  dec: 11, december: 11,
};

/**
 * Checks whether an invoice number already conforms to the standard format:
 * INV/{AGENCY_TYPE}/{MMM}-{YYYY}/{SEQ}
 * Example: INV/VAL/AUG-2026/0001, INV/LGL/NOV-2026/0012
 */
export function isStandardInvoiceNumber(invoiceNumber?: string): boolean {
  if (!invoiceNumber) return false;
  return /^INV\/[A-Z0-9]{2,6}\/(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)-\d{4}\/\d{3,}$/i.test(
    invoiceNumber.trim()
  );
}

/**
 * Maps an agency type code or name to a standardized uppercase identifier code
 * used inside invoice numbers:
 *  - VALUER -> VAL
 *  - LEGAL -> LGL
 *  - TECHNICAL -> TECH
 *  - RCU -> RCU
 *  - Custom types -> first 4 uppercase alphanumeric characters
 */
export function normalizeAgencyTypeShortCode(
  agencyType?: string,
  agencyTypeName?: string,
  agencyNameHint?: string
): string {
  const raw = (agencyType || agencyTypeName || '').trim().toUpperCase();

  if (raw === 'VALUER' || raw === 'VAL' || raw.includes('VALU')) return 'VAL';
  if (raw === 'LEGAL' || raw === 'LGL' || raw.includes('LEGAL') || raw.includes('ADVOCATE')) return 'LGL';
  if (raw === 'TECHNICAL' || raw === 'TECH' || raw.includes('TECH') || raw.includes('ENGINEER')) return 'TECH';
  if (raw === 'RCU' || raw.includes('CONTAINMENT') || raw.includes('FRAUD')) return 'RCU';
  if (raw === 'FI' || raw.includes('FIELD INVEST') || raw === 'FIELD_INVESTIGATION') return 'FI';

  if (raw) {
    const cleaned = raw.replace(/[^A-Z0-9]/g, '');
    if (cleaned.length >= 2) {
      return cleaned.slice(0, 4);
    }
  }

  // Fallback inference from agency name when agencyType is missing on legacy records
  const hint = (agencyNameHint || '').trim().toUpperCase();
  if (hint.includes('LEGAL') || hint.includes('LEX') || hint.includes('ADVOCATE') || hint.includes('SHARDUL')) {
    return 'LGL';
  }
  if (hint.includes('RCU') || hint.includes('RISK CONTAINMENT')) {
    return 'RCU';
  }
  if (hint.includes('FIELD INVEST') || /\bFI\b/.test(hint) || hint.includes('VERITAS FI') || hint.includes('SENTINEL FI')) {
    return 'FI';
  }

  return 'VAL';
}

/**
 * Parses a date or billing cycle string into monthIndex (0-11) and 4-digit year.
 */
function parseMonthAndYear(input?: string | Date): { monthIndex: number; year: number } {
  const now = new Date();
  if (!input) {
    return { monthIndex: now.getMonth(), year: now.getFullYear() };
  }

  if (input instanceof Date && !isNaN(input.getTime())) {
    return { monthIndex: input.getMonth(), year: input.getFullYear() };
  }

  const str = String(input).trim();
  if (!str) {
    return { monthIndex: now.getMonth(), year: now.getFullYear() };
  }

  // 1. Named month + year: "August 2026", "AUG-2026", "15 Nov 2026, 06:30 am", "July, 2026"
  const namedMatch = str.match(
    /\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t|tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\b[\s,/-]*(\d{4})/i
  );
  if (namedMatch) {
    const mIdx = MONTH_NAME_TO_INDEX[namedMatch[1].toLowerCase()];
    const yr = Number(namedMatch[2]);
    if (mIdx !== undefined && yr >= 2000 && yr <= 2100) {
      return { monthIndex: mIdx, year: yr };
    }
  }

  // 2. YYYY-MM or YYYY-MM-DD (ISO-like): "2026-07-29 11:30 AM", "2026-08-05"
  const isoMatch = str.match(/\b(\d{4})[-/](\d{1,2})(?:[-/]\d{1,2})?\b/);
  if (isoMatch) {
    const yr = Number(isoMatch[1]);
    const mo = Number(isoMatch[2]);
    if (yr >= 2000 && yr <= 2100 && mo >= 1 && mo <= 12) {
      return { monthIndex: mo - 1, year: yr };
    }
  }

  // 3. DD/MM/YYYY or D/M/YYYY (e.g. en-IN toLocaleString "21/08/2026, 10:20:00 am")
  const dmyMatch = str.match(/\b(\d{1,2})[-/](\d{1,2})[-/](\d{4})\b/);
  if (dmyMatch) {
    const first = Number(dmyMatch[1]);
    const second = Number(dmyMatch[2]);
    const yr = Number(dmyMatch[3]);
    // In Indian locale DD/MM/YYYY, second is month (1-12); handle US fallback if second > 12
    const mo = second >= 1 && second <= 12 ? second : first >= 1 && first <= 12 ? first : now.getMonth() + 1;
    if (yr >= 2000 && yr <= 2100) {
      return { monthIndex: mo - 1, year: yr };
    }
  }

  // 4. Native Date parse fallback
  const parsed = new Date(str);
  if (!isNaN(parsed.getTime())) {
    return { monthIndex: parsed.getMonth(), year: parsed.getFullYear() };
  }

  return { monthIndex: now.getMonth(), year: now.getFullYear() };
}

/**
 * Formats a billing cycle or date into an unambiguous MMM-YYYY token (e.g. "AUG-2026").
 */
export function formatBillingMonthToken(billingCycleOrDate?: string | Date): string {
  const { monthIndex, year } = parseMonthAndYear(billingCycleOrDate);
  return `${MONTH_ABBR[monthIndex]}-${year}`;
}

/**
 * Formats a billing cycle or date into a human-readable month label (e.g. "August 2026").
 */
export function formatBillingCycleLabel(billingCycleOrDate?: string | Date): string {
  const { monthIndex, year } = parseMonthAndYear(billingCycleOrDate);
  return `${FULL_MONTH_NAMES[monthIndex]} ${year}`;
}

export interface GenerateInvoiceNumberOptions {
  agencyType?: string;
  agencyTypeName?: string;
  agencyName?: string;
  billingMonthOrDate?: string | Date;
  existingInvoices?: Pick<BillingInvoice, 'invoiceNumber'>[];
  preferredSequence?: string | number;
}

/**
 * Generates a standardized Invoice Number in the format:
 * INV/{AGENCY_TYPE}/{MMM}-{YYYY}/{NNNN}
 * Example: INV/VAL/AUG-2026/0001
 */
export function generateStandardInvoiceNumber({
  agencyType,
  agencyTypeName,
  agencyName,
  billingMonthOrDate,
  existingInvoices = [],
  preferredSequence,
}: GenerateInvoiceNumberOptions): string {
  const typeCode = normalizeAgencyTypeShortCode(agencyType, agencyTypeName, agencyName);
  const monthToken = formatBillingMonthToken(billingMonthOrDate);
  const prefix = `INV/${typeCode}/${monthToken}/`;

  if (preferredSequence !== undefined && preferredSequence !== null && String(preferredSequence).trim() !== '') {
    const numeric = String(preferredSequence).replace(/\D/g, '');
    const seq = (numeric || '1').padStart(4, '0');
    return `${prefix}${seq}`;
  }

  let maxSeq = 0;
  for (const inv of existingInvoices) {
    const num = (inv.invoiceNumber || '').trim().toUpperCase();
    if (!num) continue;
    if (num.startsWith(prefix)) {
      const tail = num.slice(prefix.length).replace(/\D/g, '');
      const parsed = parseInt(tail, 10);
      if (!isNaN(parsed) && parsed > maxSeq) {
        maxSeq = parsed;
      }
    }
  }

  const nextSeq = String(maxSeq + 1).padStart(4, '0');
  return `${prefix}${nextSeq}`;
}

/**
 * Updates the month segment (and optionally agency type) of a standard invoice number
 * when the user edits Billing Cycle Month in a modal, preserving the trailing sequence.
 */
export function syncInvoiceNumberMonth(
  currentInvoiceNumber: string,
  newBillingMonth: string,
  agencyType?: string,
  agencyTypeName?: string,
  agencyName?: string
): string {
  const trimmed = (currentInvoiceNumber || '').trim();
  const monthToken = formatBillingMonthToken(newBillingMonth);
  const parts = trimmed.split('/').filter(Boolean);

  // Extract trailing sequence digits if present
  const lastPart = parts[parts.length - 1] || '';
  const seqDigits = lastPart.replace(/\D/g, '');
  const seq = (seqDigits || '1').slice(-4).padStart(4, '0');

  // Preserve or resolve agency type code
  let typeCode = normalizeAgencyTypeShortCode(agencyType, agencyTypeName, agencyName);
  if (!agencyType && !agencyTypeName && parts.length >= 4 && parts[0].toUpperCase() === 'INV') {
    typeCode = normalizeAgencyTypeShortCode(parts[1], undefined, agencyName);
  }

  return `INV/${typeCode}/${monthToken}/${seq}`;
}

/**
 * Normalizes a BillingInvoice loaded from legacy data so non-standard invoice numbers
 * conform to INV/{AGENCY_TYPE}/{MMM}-{YYYY}/{NNNN} without altering already-standard numbers.
 */
export function normalizeLegacyInvoiceRecord(
  invoice: BillingInvoice,
  vendors: ParentVendor[] = [],
  indexOffset: number = 0
): BillingInvoice {
  const isFiInvoice =
    invoice.serviceCategory === 'FI' ||
    (invoice.invoiceNumber || '').toUpperCase().includes('/FI/') ||
    (invoice.invoiceNumber || '').toUpperCase().includes('-FI-');

  const normalizeSingleReqId = (
    rawReq?: string,
    appId?: string,
    colId?: string,
    isFiItem?: boolean,
    idx = 0
  ): string | undefined => {
    if (!rawReq) return rawReq;
    const trimmed = rawReq.trim();
    if (/^FI-REQ-/i.test(trimmed)) {
      return normalizeFiRequestId(trimmed, appId, idx, 1);
    }
    if (/^FIV-/i.test(trimmed) || /^VAL-/i.test(trimmed)) {
      return trimmed.toUpperCase();
    }
    if (/^REQ-/i.test(trimmed)) {
      return isFiItem || isFiInvoice
        ? normalizeFiRequestId(trimmed, appId, idx, 1)
        : normalizeValuationRequestId(trimmed, appId, colId, idx);
    }
    return rawReq;
  };

  let nextInvoice = invoice;
  const normalizedTopReq = normalizeSingleReqId(
    invoice.requestId,
    invoice.appId,
    invoice.collateralId,
    isFiInvoice,
    0
  );
  let batchChanged = false;
  const normalizedBatch = Array.isArray(invoice.batchItems)
    ? invoice.batchItems.map((bi, bIdx) => {
        const isFiItem =
          isFiInvoice ||
          /^FI-REQ-|^FIV-|^FI-/i.test(bi.requestId || '') ||
          (bi.propertyType || '').startsWith('FI ');
        const nextReq = normalizeSingleReqId(bi.requestId, bi.appId, bi.collateralId, isFiItem, bIdx);
        if (nextReq !== bi.requestId) {
          batchChanged = true;
          return { ...bi, requestId: nextReq };
        }
        return bi;
      })
    : invoice.batchItems;

  if (normalizedTopReq !== invoice.requestId || batchChanged) {
    nextInvoice = {
      ...invoice,
      ...(normalizedTopReq !== undefined ? { requestId: normalizedTopReq } : {}),
      ...(normalizedBatch !== undefined ? { batchItems: normalizedBatch } : {}),
    };
  }

  if (isStandardInvoiceNumber(nextInvoice.invoiceNumber)) {
    return nextInvoice;
  }

  const matchedVendor = vendors.find(
    (v) =>
      (nextInvoice.parentVendorId && v.parentVendorId === nextInvoice.parentVendorId) ||
      (nextInvoice.agencyName && v.agencyName.toLowerCase() === nextInvoice.agencyName.toLowerCase())
  );

  const monthSource =
    nextInvoice.billingCycle ||
    nextInvoice.billingCycleMonth ||
    nextInvoice.billingPeriod ||
    nextInvoice.generatedDate ||
    nextInvoice.submittedDate ||
    nextInvoice.dateRangeFrom;

  // Preserve recognizable numeric suffix from legacy formats like CBRE/VAL/2026/0891 or 08-01
  const existingDigitsMatch = (nextInvoice.invoiceNumber || '').match(/(\d{3,4})$/);
  const tailDigitsMatch = (nextInvoice.invoiceNumber || '').match(/(\d{2})$/);
  const preferredSeq = existingDigitsMatch
    ? existingDigitsMatch[1]
    : tailDigitsMatch
    ? tailDigitsMatch[1].padStart(4, '0')
    : String(indexOffset + 1).padStart(4, '0');

  const standardizedNumber = generateStandardInvoiceNumber({
    agencyType: matchedVendor?.agencyType,
    agencyTypeName: matchedVendor?.agencyTypeName,
    agencyName: matchedVendor?.agencyName || nextInvoice.agencyName || nextInvoice.vendorName,
    billingMonthOrDate: monthSource,
    preferredSequence: preferredSeq,
  });

  return {
    ...nextInvoice,
    invoiceNumber: standardizedNumber,
  };
}
