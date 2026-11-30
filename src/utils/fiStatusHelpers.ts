import {
  FiApplication,
  FiAssignment,
  FiAssignmentStatus,
  FiBorrowerAddress,
  FiLinkedBorrowerRef,
  FiVerificationUnit,
  FiWorkflowStage,
  ParentVendor,
  UserProfile,
} from '../types';

export const FI_REOPEN_REASONS = [
  'Address / Landmark Discrepancy',
  'Neighbor Check Insufficient or Contradictory',
  'Occupancy / Duration Proof Clarification',
  'Geo-Tagged Photos Blurry or Missing Coordinates',
  'Business Activity / Signage Not Captured',
  'Credit Risk Re-Verification Mandate',
] as const;

export const FI_ADDRESS_TYPE_LABELS: Record<string, string> = {
  RESIDENCE: 'Current Residence',
  PERMANENT: 'Permanent Residence',
  BUSINESS: 'Business Premises',
  OFFICE: 'Office / Workplace',
  FACTORY: 'Factory / Plant',
  OTHER: 'Other Address',
};

export const FI_BORROWER_ROLE_LABELS: Record<string, string> = {
  PRIMARY_APPLICANT: 'Primary Applicant',
  CO_APPLICANT: 'Co-Applicant',
  GUARANTOR: 'Guarantor',
  DIRECTOR_PARTNER: 'Director / Partner',
  TENANT: 'Tenant',
  SELLER_LESSOR: 'Seller/Lessor',
};

export const FI_OCCUPANCY_LABELS: Record<string, string> = {
  SELF_OWNED: 'Self-Owned',
  RENTED: 'Rented / Leased',
  PARENTAL: 'Parental / Family Owned',
  COMPANY_PROVIDED: 'Company Provided',
  COMMERCIAL_OWNED: 'Commercial Owned',
  COMMERCIAL_LEASED: 'Commercial Leased',
  CO_WORKING: 'Co-Working Space',
  LOCKED_PREMISES: 'Locked / Unoccupied',
};

export function normalizeAddressKey(addressLine: string, city: string = '', pinCode: string = ''): string {
  return `${addressLine || ''} ${city || ''} ${pinCode || ''}`
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

export function isAddressPendingLinking(_addr?: FiBorrowerAddress | null): boolean {
  return false;
}

export function getPendingLinkingAddresses(_app: FiApplication): {
  borrower: FiApplication['borrowers'][number];
  address: FiBorrowerAddress;
  key: string;
}[] {
  return [];
}

export function hasPendingAddressLinks(_app: FiApplication): boolean {
  return false;
}

export function getAddressSimilarityHint(
  a: { addressLine?: string; city?: string; pinCode?: string },
  b: { addressLine?: string; city?: string; pinCode?: string }
): string | null {
  const keyA = normalizeAddressKey(a.addressLine || '', a.city || '', a.pinCode || '');
  const keyB = normalizeAddressKey(b.addressLine || '', b.city || '', b.pinCode || '');
  if (keyA && keyB && keyA === keyB) {
    return 'Exact Address Match';
  }
  const streetA = normalizeAddressKey(a.addressLine || '', '', '');
  const streetB = normalizeAddressKey(b.addressLine || '', '', '');
  const pinMatch =
    Boolean(a.pinCode?.trim()) &&
    Boolean(b.pinCode?.trim()) &&
    a.pinCode?.trim() === b.pinCode?.trim();
  if (pinMatch && streetA && streetB && (streetA.includes(streetB.slice(0, 12)) || streetB.includes(streetA.slice(0, 12)))) {
    return 'Similar Street & PIN';
  }
  if (pinMatch) {
    return `Same PIN ${a.pinCode?.trim()}`;
  }
  if (a.city && b.city && a.city.trim().toLowerCase() === b.city.trim().toLowerCase()) {
    return 'Same City';
  }
  return null;
}

export function generateFiRequestId(
  appId: string,
  unitOrBorrowerIdx: number,
  addressIdxOrSequence: number = 1,
  sequence?: number
): string {
  const stripped = (appId || '').replace(/^APP-/i, '').replace(/[^A-Z0-9]/gi, '').toUpperCase();
  const numPart = stripped || '100012';
  const uTag = `U${String(unitOrBorrowerIdx + 1).padStart(2, '0')}`;
  const effectiveSeq = typeof sequence === 'undefined' ? addressIdxOrSequence : sequence;
  const seqTag = String(Math.max(1, effectiveSeq)).padStart(2, '0');
  return `FIV-${numPart}-${uTag}-${seqTag}`;
}

export function normalizeFiRequestId(
  rawReq?: string,
  appId?: string,
  unitIdx: number = 0,
  seq: number = 1
): string {
  const trimmed = (rawReq || '').trim();
  if (!trimmed) {
    return generateFiRequestId(appId || '100012', unitIdx, seq);
  }
  if (/^FIV-/i.test(trimmed)) {
    return trimmed.toUpperCase();
  }
  if (/^FI-REQ-/i.test(trimmed)) {
    return trimmed.replace(/^FI-REQ-/i, 'FIV-').toUpperCase();
  }
  return generateFiRequestId(appId || '100012', unitIdx, seq);
}

/**
 * Idempotently converts any legacy FI-REQ-... Request IDs inside a FiApplication
 * (borrowers, verificationUnits, linkedToRequestId, queries, auditLogs) to FIV-...
 */
export function normalizeFiApplicationRequestIds(
  app: FiApplication
): { app: FiApplication; modified: boolean } {
  let modified = false;

  const normalizeText = (txt?: string): string | undefined => {
    if (!txt || !/FI-REQ-/i.test(txt)) return txt;
    modified = true;
    return txt.replace(/FI-REQ-/gi, 'FIV-');
  };

  const normalizeAssignment = (asg: FiAssignment, unitIdx: number, seq: number): FiAssignment => {
    const nextReqId = asg.requestId
      ? /^FI-REQ-/i.test(asg.requestId.trim())
        ? normalizeFiRequestId(asg.requestId, app.id, unitIdx, seq)
        : asg.requestId
      : asg.requestId;
    const nextLinked = asg.linkedToRequestId && /^FI-REQ-/i.test(asg.linkedToRequestId.trim())
      ? normalizeFiRequestId(asg.linkedToRequestId, app.id, unitIdx, seq)
      : asg.linkedToRequestId;
    const nextCancelReason = normalizeText(asg.cancellationReason);
    let milestonesChanged = false;
    const mappedMilestones = asg.journeyMilestones
      ? asg.journeyMilestones.map((m) => {
          const nextTitle = normalizeText(m.title) || m.title;
          const nextDesc = normalizeText(m.description) || m.description;
          if (nextTitle !== m.title || nextDesc !== m.description) {
            milestonesChanged = true;
            return { ...m, title: nextTitle, description: nextDesc };
          }
          return m;
        })
      : asg.journeyMilestones;
    const nextMilestones = milestonesChanged ? mappedMilestones : asg.journeyMilestones;

    if (
      nextReqId !== asg.requestId ||
      nextLinked !== asg.linkedToRequestId ||
      nextCancelReason !== asg.cancellationReason ||
      milestonesChanged
    ) {
      modified = true;
      return {
        ...asg,
        ...(nextReqId !== undefined ? { requestId: nextReqId } : {}),
        ...(nextLinked !== undefined ? { linkedToRequestId: nextLinked } : {}),
        ...(nextCancelReason !== undefined ? { cancellationReason: nextCancelReason } : {}),
        ...(nextMilestones !== undefined ? { journeyMilestones: nextMilestones } : {}),
      };
    }
    return asg;
  };

  const nextBorrowers = (app.borrowers || []).map((b, bIdx) => ({
    ...b,
    addresses: (b.addresses || []).map((addr, aIdx) => ({
      ...addr,
      assignments: (addr.assignments || []).map((asg, sIdx) =>
        normalizeAssignment(asg, bIdx + aIdx, sIdx + 1)
      ),
    })),
  }));

  const nextUnits = (app.verificationUnits || []).map((unit, uIdx) => ({
    ...unit,
    assignments: (unit.assignments || []).map((asg, sIdx) =>
      normalizeAssignment(asg, uIdx, sIdx + 1)
    ),
  }));

  const nextQueries = (app.queries || []).map((q) => {
    const nextReqId = q.requestId && /^FI-REQ-/i.test(q.requestId.trim())
      ? normalizeFiRequestId(q.requestId, app.id, 0, 1)
      : q.requestId;
    const nextMsg = normalizeText(q.message) || q.message;
    const nextReply = normalizeText(q.replyMessage);
    if (nextReqId !== q.requestId || nextMsg !== q.message || nextReply !== q.replyMessage) {
      modified = true;
      return {
        ...q,
        requestId: nextReqId,
        message: nextMsg,
        ...(nextReply !== undefined ? { replyMessage: nextReply } : {}),
      };
    }
    return q;
  });

  const nextAuditLogs = (app.auditLogs || []).map((l) => {
    const nextAction = normalizeText(l.action) || l.action;
    const nextDetails = normalizeText(l.details) || l.details;
    if (nextAction !== l.action || nextDetails !== l.details) {
      return { ...l, action: nextAction, details: nextDetails };
    }
    return l;
  });

  if (!modified) {
    return { app, modified: false };
  }

  return {
    app: {
      ...app,
      borrowers: nextBorrowers,
      verificationUnits: nextUnits,
      queries: nextQueries,
      auditLogs: nextAuditLogs,
    },
    modified: true,
  };
}

export function getFiUnitActiveAssignment(unit: FiVerificationUnit): FiAssignment | undefined {
  const list = unit.assignments || [];
  const ongoing = [...list]
    .reverse()
    .find((a) => !a.isCancelled && a.status !== 'Cancelled' && !a.isAccepted && a.status !== 'Accepted');
  if (ongoing) return ongoing;
  const nonCancelled = [...list]
    .reverse()
    .find((a) => !a.isCancelled && a.status !== 'Cancelled');
  return nonCancelled || list[list.length - 1];
}

export function getFiAddressActiveAssignment(addr: FiBorrowerAddress): FiAssignment | undefined {
  const list = addr.assignments || [];
  return (
    list.find((a) => !a.isCancelled && a.status !== 'Cancelled') ||
    list[list.length - 1]
  );
}

/**
 * Returns canonical FiVerificationUnit[] for an FI Application.
 * - Reads app.verificationUnits when present and ensures linkedBorrowers & verificationCount are accurate.
 * - Backward-compatible: synthesizes verificationUnits from legacy borrowers/addresses records cleanly.
 */
export function getFiVerificationUnits(app: FiApplication): FiVerificationUnit[] {
  const existingUnits: FiVerificationUnit[] = Array.isArray(app.verificationUnits)
    ? app.verificationUnits.map((unit) => {
        const linked =
          unit.linkedBorrowers && unit.linkedBorrowers.length > 0 ? unit.linkedBorrowers : [];
        return {
          ...unit,
          linkedBorrowers: linked,
          verificationCount: Math.max(1, unit.verificationCount || linked.length || 1),
        };
      })
    : [];

  const unitsMap = new Map<string, FiVerificationUnit>();
  existingUnits.forEach((u) => {
    unitsMap.set(u.unitId, {
      ...u,
      linkedBorrowers: [...u.linkedBorrowers],
      assignments: [...(u.assignments || [])],
    });
  });

  const isAddrAlreadyInUnits = (addressId: string, unitId?: string): boolean => {
    return Array.from(unitsMap.values()).some(
      (u) =>
        (unitId && u.unitId === unitId) ||
        u.linkedBorrowers.some((lb) => lb.addressId === addressId)
    );
  };

  let unitSeq = unitsMap.size + 1;

  (app.borrowers || []).forEach((b) => {
    (b.addresses || []).forEach((addr) => {
      if (addr.isCancelled) return;
      if (isAddrAlreadyInUnits(addr.addressId, addr.verificationUnitId)) return;

      const ref: FiLinkedBorrowerRef = {
        borrowerId: b.borrowerId,
        borrowerName: b.name,
        borrowerRole: b.role,
        phone: b.phone,
        addressId: addr.addressId,
        addressType: addr.addressType,
      };

      if (addr.isMergedAddress && (addr.verificationUnitId || addr.mergedIntoAddressId)) {
        const targetKey = addr.verificationUnitId || addr.mergedIntoAddressId!;
        const targetUnit = Array.from(unitsMap.values()).find(
          (u) =>
            u.unitId === targetKey ||
            u.linkedBorrowers.some((lb) => lb.addressId === targetKey)
        );
        if (targetUnit) {
          if (
            !targetUnit.linkedBorrowers.some(
              (lb) => lb.borrowerId === b.borrowerId && lb.addressId === addr.addressId
            )
          ) {
            targetUnit.linkedBorrowers.push(ref);
            targetUnit.verificationCount = targetUnit.linkedBorrowers.length;
          }
          return;
        }
      }

      let unitId = addr.verificationUnitId || `UNIT-${String(unitSeq++).padStart(3, '0')}`;
      while (unitsMap.has(unitId)) {
        unitId = `UNIT-${String(unitSeq++).padStart(3, '0')}`;
      }

      unitsMap.set(unitId, {
        unitId,
        addressType: addr.addressType,
        serviceTierCode: addr.serviceTierCode,
        serviceTierName: addr.serviceTierName,
        addressLine: addr.addressLine,
        landmark: addr.landmark,
        city: addr.city,
        state: addr.state,
        pinCode: addr.pinCode,
        serviceBranchCode: addr.serviceBranchCode,
        serviceBranchName: addr.serviceBranchName,
        linkedBorrowers: [ref],
        verificationCount: 1,
        isCancelled: addr.isCancelled,
        cancelledAt: addr.cancelledAt,
        cancellationReason: addr.cancellationReason,
        isReportAccepted: addr.isReportAccepted,
        isWaivedOff: addr.isWaivedOff,
        waivedOffAt: addr.waivedOffAt,
        waivedOffBy: addr.waivedOffBy,
        assignments: (addr.assignments || []).map((asg) => ({
          ...asg,
          verificationUnitId: asg.verificationUnitId || unitId,
          linkedBorrowers:
            asg.linkedBorrowers && asg.linkedBorrowers.length > 0 ? asg.linkedBorrowers : [ref],
          verificationCount: asg.verificationCount || 1,
        })),
      });
    });
  });

  return Array.from(unitsMap.values());
}

export function getAllFiAssignments(app: FiApplication): {
  borrowerId: string;
  borrowerName: string;
  borrowerRole: string;
  unit: FiVerificationUnit;
  address: FiBorrowerAddress;
  assignment: FiAssignment;
}[] {
  const result: {
    borrowerId: string;
    borrowerName: string;
    borrowerRole: string;
    unit: FiVerificationUnit;
    address: FiBorrowerAddress;
    assignment: FiAssignment;
  }[] = [];

  const units = getFiVerificationUnits(app);
  units.forEach((unit) => {
    if (unit.isWaivedOff) return;
    const primaryRef = unit.linkedBorrowers[0];
    const borrowerObj =
      (app.borrowers || []).find((b) => b.borrowerId === primaryRef?.borrowerId) ||
      app.borrowers?.[0];
    const addrObj =
      borrowerObj?.addresses.find((a) => a.addressId === primaryRef?.addressId) ||
      ({
        addressId: primaryRef?.addressId || unit.unitId,
        verificationUnitId: unit.unitId,
        addressType: unit.addressType,
        serviceTierCode: unit.serviceTierCode,
        serviceTierName: unit.serviceTierName,
        addressLine: unit.addressLine,
        landmark: unit.landmark,
        city: unit.city,
        state: unit.state,
        pinCode: unit.pinCode,
        serviceBranchCode: unit.serviceBranchCode,
        serviceBranchName: unit.serviceBranchName,
        assignments: unit.assignments,
      } as FiBorrowerAddress);

    const borrowerNamesSummary =
      unit.linkedBorrowers.length > 1
        ? `${primaryRef?.borrowerName || borrowerObj?.name || 'Borrower'} (+${unit.linkedBorrowers.length - 1})`
        : primaryRef?.borrowerName || borrowerObj?.name || 'Borrower';

    (unit.assignments || []).forEach((asg) => {
      result.push({
        borrowerId: primaryRef?.borrowerId || borrowerObj?.borrowerId || 'BOR-001',
        borrowerName: borrowerNamesSummary,
        borrowerRole: primaryRef?.borrowerRole || borrowerObj?.role || 'PRIMARY_APPLICANT',
        unit,
        address: addrObj,
        assignment: asg,
      });
    });
  });

  return result;
}

export function isFiAssignmentClosed(asg?: FiAssignment | null): boolean {
  if (!asg) return false;
  return Boolean(asg.isAccepted || asg.status === 'Accepted');
}

export function isFiAssignmentCancelled(asg?: FiAssignment | null): boolean {
  if (!asg) return false;
  return Boolean(asg.isCancelled || asg.status === 'Cancelled');
}

export function isFiAssignmentSubmitted(asg?: FiAssignment | null): boolean {
  if (!asg) return false;
  return (
    asg.status === 'Report Submitted' ||
    asg.status === 'Report Resubmitted' ||
    asg.status === 'Accepted' ||
    Boolean(asg.isAccepted)
  );
}

export function isFiAssignmentLinkedZeroCharge(asg?: FiAssignment | null): boolean {
  if (!asg) return false;
  return Boolean(
    asg.isLinkedZeroCharge ||
      asg.submissionType === 'LINKED' ||
      asg.assessment?.isLinkedZeroCharge ||
      asg.assessment?.submissionType === 'LINKED'
  );
}

export function isFiQueryActionable(app: FiApplication): boolean {
  return (app.queries || []).some((q) => q.status === 'OPEN' || q.status === 'ANSWERED');
}

export function deriveFiApplicationStage(app: FiApplication): FiWorkflowStage {
  if (app.isRevoked || app.currentStage === 'REVOKED') return 'REVOKED';

  const activeUnits = getFiVerificationUnits(app).filter((u) => !u.isCancelled);
  if (activeUnits.length === 0) return 'FI_INITIATED';

  const activeAssignments: FiAssignment[] = [];
  let unassignedCount = 0;

  activeUnits.forEach((unit) => {
    if (unit.isWaivedOff) return;
    const ongoing = (unit.assignments || []).filter((a) => !isFiAssignmentCancelled(a));
    if (ongoing.length === 0) {
      unassignedCount += 1;
    } else {
      activeAssignments.push(...ongoing);
    }
  });

  if (
    activeUnits.every((unit) => {
      if (unit.isWaivedOff) return true;
      const ongoing = (unit.assignments || []).filter((a) => !isFiAssignmentCancelled(a));
      return ongoing.length > 0 && ongoing.every((a) => isFiAssignmentClosed(a));
    })
  ) {
    return 'COMPLETED';
  }

  if (activeAssignments.length === 0) return 'FI_INITIATED';

  if (activeAssignments.some((a) => a.status === 'Reopened')) return 'REOPENED';
  if ((app.queries || []).some((q) => q.status === 'OPEN')) return 'QUERY_RAISED';
  if (
    activeAssignments.some(
      (a) => a.status === 'Report Submitted' || a.status === 'Report Resubmitted'
    )
  ) {
    return 'REPORT_SUBMITTED';
  }
  if (
    activeAssignments.some(
      (a) => a.status === 'Acknowledged' || a.status === 'Visit Scheduled'
    )
  ) {
    return 'FIELD_VISIT_IN_PROGRESS';
  }
  if (unassignedCount < activeUnits.length) return 'AGENCY_ASSIGNED';

  return 'FI_INITIATED';
}

export function getFiStageMeta(stage: FiWorkflowStage): {
  label: string;
  color: string;
  bg: string;
  border: string;
} {
  switch (stage) {
    case 'PENDING_LINKING':
      return { label: 'Pending Address Linking', color: 'text-orange-700', bg: 'bg-orange-50', border: 'border-orange-200' };
    case 'COMPLETED':
      return { label: 'Completed / Closed', color: 'text-emerald-700', bg: 'bg-emerald-50', border: 'border-emerald-200' };
    case 'REPORT_SUBMITTED':
      return { label: 'Pending Review', color: 'text-indigo-700', bg: 'bg-indigo-50', border: 'border-indigo-200' };
    case 'REOPENED':
      return { label: 'Reopened for Re-check', color: 'text-amber-700', bg: 'bg-amber-50', border: 'border-amber-200' };
    case 'QUERY_RAISED':
      return { label: 'Query Actionable', color: 'text-purple-700', bg: 'bg-purple-50', border: 'border-purple-200' };
    case 'FIELD_VISIT_IN_PROGRESS':
      return { label: 'Field Visit Underway', color: 'text-blue-700', bg: 'bg-blue-50', border: 'border-blue-200' };
    case 'AGENCY_ASSIGNED':
      return { label: 'Agency Assigned', color: 'text-sky-700', bg: 'bg-sky-50', border: 'border-sky-200' };
    case 'REVOKED':
      return { label: 'Revoked / Cancelled', color: 'text-rose-700', bg: 'bg-rose-50', border: 'border-rose-200' };
    case 'FI_INITIATED':
    default:
      return { label: 'Ready for Assignment', color: 'text-amber-700', bg: 'bg-amber-50', border: 'border-amber-200' };
  }
}

export function getFiAssignmentStatusMeta(status: FiAssignmentStatus): {
  label: string;
  color: string;
  bg: string;
  border: string;
} {
  switch (status) {
    case 'Accepted':
      return { label: 'Accepted & Closed', color: 'text-emerald-700', bg: 'bg-emerald-50', border: 'border-emerald-200' };
    case 'Report Submitted':
      return { label: 'Report Submitted', color: 'text-indigo-700', bg: 'bg-indigo-50', border: 'border-indigo-200' };
    case 'Report Resubmitted':
      return { label: 'Report Resubmitted', color: 'text-indigo-700', bg: 'bg-indigo-50', border: 'border-indigo-200' };
    case 'Reopened':
      return { label: 'Reopened', color: 'text-amber-700', bg: 'bg-amber-50', border: 'border-amber-200' };
    case 'Query Raised':
      return { label: 'Query Raised', color: 'text-purple-700', bg: 'bg-purple-50', border: 'border-purple-200' };
    case 'Visit Scheduled':
      return { label: 'Visit Scheduled', color: 'text-blue-700', bg: 'bg-blue-50', border: 'border-blue-200' };
    case 'Acknowledged':
      return { label: 'Acknowledged', color: 'text-sky-700', bg: 'bg-sky-50', border: 'border-sky-200' };
    case 'Assigned':
      return { label: 'Assigned (Awaiting Ack)', color: 'text-amber-700', bg: 'bg-amber-50', border: 'border-amber-200' };
    case 'Cancelled':
      return { label: 'Cancelled', color: 'text-rose-700', bg: 'bg-rose-50', border: 'border-rose-200' };
    default:
      return { label: status || 'Initiated', color: 'text-slate-700', bg: 'bg-slate-50', border: 'border-slate-200' };
  }
}

export function isFiVendorUser(
  user?: UserProfile | null,
  vendors: ParentVendor[] = []
): boolean {
  if (!user || user.userType !== 'VENDOR_USER') return false;
  const vendor = vendors.find((v) => v.parentVendorId === user.parentVendorId);
  const typeUpper = (vendor?.agencyType || '').trim().toUpperCase();
  const typeNameUpper = (vendor?.agencyTypeName || '').trim().toUpperCase();
  const agencyNameUpper = (vendor?.agencyName || user.agencyName || '').trim().toUpperCase();
  return (
    typeUpper === 'FI' ||
    typeNameUpper.includes('FIELD INVESTIGATION') ||
    agencyNameUpper.includes('FIELD INVESTIGATION') ||
    agencyNameUpper.includes('SENTINEL FIELD')
  );
}
