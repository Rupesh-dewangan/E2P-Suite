import React, { useState, useMemo } from 'react';
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  MapPin,
  Plus,
  ShieldCheck,
  Trash2,
  Users,
  AlertTriangle,
  Compass,
  UserCheck,
  Link2,
} from 'lucide-react';
import {
  FiApplication,
  FiAssignment,
  FiBorrower,
  FiBorrowerAddress,
  FiBorrowerVerificationCheck,
  FiGeoPhoto,
  FiLinkedBorrowerRef,
  FiNeighborCheckEntry,
  FiOccupancyStatus,
  FiReportAssessment,
  FiReportSubmissionType,
  FiVerificationOutcome,
  FiVerificationUnit,
  UserProfile,
} from '../../types';
import {
  FI_ADDRESS_TYPE_LABELS,
  FI_BORROWER_ROLE_LABELS,
  getFiAssignmentStatusMeta,
  getFiVerificationUnits,
  isFiAssignmentCancelled,
  isFiAssignmentLinkedZeroCharge,
} from '../../utils/fiStatusHelpers';

interface SubmitFiReportPageProps {
  application: FiApplication;
  borrower: FiBorrower;
  address: FiBorrowerAddress;
  unit?: FiVerificationUnit;
  assignment: FiAssignment;
  currentUser: UserProfile | null;
  onBack: () => void;
  onSubmitReport: (
    appId: string,
    borrowerId: string,
    addressId: string,
    assignmentId: string,
    assessment: FiReportAssessment
  ) => void;
}

function makeSampleGeoSvg(title: string, category: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="360" viewBox="0 0 600 360">
    <rect width="600" height="360" fill="#0f172a"/>
    <rect x="20" y="20" width="560" height="320" rx="10" fill="#1e293b" stroke="#38bdf8" stroke-opacity="0.45" stroke-width="2"/>
    <path d="M120 215 L230 120 L340 215 M155 215 L155 160 L305 160 L305 215" fill="none" stroke="#38bdf8" stroke-width="3" stroke-linecap="round"/>
    <rect x="380" y="115" width="140" height="100" rx="6" fill="#0f172a" stroke="#475569" stroke-width="2"/>
    <text x="36" y="275" fill="#f8fafc" font-family="system-ui, sans-serif" font-size="16" font-weight="700">${title}</text>
    <text x="36" y="302" fill="#94a3b8" font-family="ui-monospace, monospace" font-size="12">${category} · GEO-TAGGED CAPTURE</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const SubmitFiReportPage: React.FC<SubmitFiReportPageProps> = ({
  application,
  borrower,
  address,
  unit,
  assignment,
  currentUser,
  onBack,
  onSubmitReport,
}) => {
  const existing = assignment.assessment;
  const isReopened = assignment.status === 'Reopened';

  const linkedBorrowers: FiLinkedBorrowerRef[] = useMemo(() => {
    if (unit?.linkedBorrowers && unit.linkedBorrowers.length > 0) {
      return unit.linkedBorrowers;
    }
    if (assignment.linkedBorrowers && assignment.linkedBorrowers.length > 0) {
      return assignment.linkedBorrowers;
    }
    return [
      {
        borrowerId: borrower.borrowerId,
        borrowerName: borrower.name,
        borrowerRole: borrower.role,
        phone: borrower.phone,
        addressId: address.addressId,
        addressType: address.addressType,
      },
    ];
  }, [unit, assignment.linkedBorrowers, borrower, address]);

  const [borrowerVerifications, setBorrowerVerifications] = useState<FiBorrowerVerificationCheck[]>(
    () => {
      if (existing?.borrowerVerifications && existing.borrowerVerifications.length > 0) {
        return existing.borrowerVerifications;
      }
      return linkedBorrowers.map((lb) => ({
        borrowerId: lb.borrowerId,
        borrowerName: lb.borrowerName,
        borrowerRole: lb.borrowerRole,
        addressType: lb.addressType,
        verified: true,
        personMet: lb.borrowerName,
        remarks: 'Residency / presence confirmed during single physical visit.',
      }));
    }
  );

  const agreedFee =
    assignment.originalAgreedFee ??
    (assignment.vendorFee > 0
      ? assignment.vendorFee
      : assignment.baseVisitFee && assignment.baseVisitFee > 0
      ? assignment.baseVisitFee
      : 1200);

  const siblingRequestOptions = useMemo(() => {
    const units = getFiVerificationUnits(application);
    const list: {
      requestId: string;
      unitId: string;
      borrowerNames: string;
      addressType: string;
      addressLine: string;
      city: string;
      agencyName: string;
      statusLabel: string;
      outcome?: FiVerificationOutcome;
    }[] = [];

    units.forEach((u) => {
      if (u.isCancelled) return;
      (u.assignments || []).forEach((asg) => {
        if (isFiAssignmentCancelled(asg)) return;
        if (asg.requestId === assignment.requestId) return;
        // Prevent chaining a link onto another request already submitted as zero-charge LINKED
        if (isFiAssignmentLinkedZeroCharge(asg)) return;
        const borrowerNames =
          u.linkedBorrowers && u.linkedBorrowers.length > 0
            ? u.linkedBorrowers.map((lb) => lb.borrowerName).join(' + ')
            : 'Borrower';
        const statusMeta = getFiAssignmentStatusMeta(asg.status);
        list.push({
          requestId: asg.requestId,
          unitId: u.unitId,
          borrowerNames,
          addressType: u.addressType,
          addressLine: u.addressLine,
          city: u.city,
          agencyName: asg.agencyName,
          statusLabel: statusMeta.label,
          outcome: asg.assessment?.outcome,
        });
      });
    });

    return list;
  }, [application, assignment.requestId]);

  const [submissionType, setSubmissionType] = useState<FiReportSubmissionType>(
    existing?.submissionType === 'LINKED' || assignment.submissionType === 'LINKED'
      ? 'LINKED'
      : 'VERIFICATION'
  );
  const [linkedToRequestId, setLinkedToRequestId] = useState<string>(
    existing?.linkedToRequestId ||
      assignment.linkedToRequestId ||
      siblingRequestOptions[0]?.requestId ||
      ''
  );
  const [linkingRemarks, setLinkingRemarks] = useState<string>(
    existing?.submissionType === 'LINKED' ? existing.investigatorRemarks || '' : ''
  );

  const [outcome, setOutcome] = useState<FiVerificationOutcome>(existing?.outcome || 'POSITIVE');
  const [verificationMode, setVerificationMode] = useState<'PHYSICAL_VISIT' | 'PHYSICAL_AND_TELE'>(
    existing?.verificationMode || 'PHYSICAL_AND_TELE'
  );
  const [addressConfirmed, setAddressConfirmed] = useState<boolean>(
    existing?.addressConfirmed ?? true
  );
  const [personMet, setPersonMet] = useState(existing?.personMet || borrower.name);
  const [relationshipToBorrower, setRelationshipToBorrower] = useState(
    existing?.relationshipToBorrower || 'Self'
  );
  const [contactVerified, setContactVerified] = useState<boolean>(existing?.contactVerified ?? true);
  const [verifiedPhone, setVerifiedPhone] = useState(existing?.verifiedPhone || borrower.phone);
  const [occupancyStatus, setOccupancyStatus] = useState<FiOccupancyStatus>(
    existing?.occupancyStatus ||
      (address.addressType === 'BUSINESS' || address.addressType === 'OFFICE'
        ? 'COMMERCIAL_LEASED'
        : 'SELF_OWNED')
  );
  const [yearsAtAddress, setYearsAtAddress] = useState<string>(
    String(existing?.yearsAtAddress ?? 3)
  );
  const [nameplateVisible, setNameplateVisible] = useState<boolean>(
    existing?.nameplateVisible ?? true
  );
  const [premiseObservation, setPremiseObservation] = useState(
    existing?.premiseObservation || ''
  );
  const [businessActivitySeen, setBusinessActivitySeen] = useState(
    existing?.businessActivitySeen || ''
  );
  const [actualDistanceKm, setActualDistanceKm] = useState<string>(
    String(existing?.actualDistanceKm ?? assignment.actualDistanceKm ?? 11)
  );
  const [latitude, setLatitude] = useState<string>(
    String(existing?.coordinates?.lat ?? 12.9352)
  );
  const [longitude, setLongitude] = useState<string>(
    String(existing?.coordinates?.lng ?? 77.6245)
  );

  const [geoPhotos, setGeoPhotos] = useState<FiGeoPhoto[]>(
    existing?.geoPhotos && existing.geoPhotos.length > 0
      ? existing.geoPhotos
      : [
          {
            id: `FPH-${Date.now()}-1`,
            title: 'Site Entrance & Nameplate',
            category: 'ENTRANCE',
            url: makeSampleGeoSvg('Site Entrance & Nameplate', 'ENTRANCE'),
            caption: 'Geo-tagged main entrance verification photo',
            latitude: 12.9352,
            longitude: 77.6245,
            capturedAt: new Date().toLocaleString('en-IN'),
          },
        ]
  );

  const [neighborChecks, setNeighborChecks] = useState<FiNeighborCheckEntry[]>(
    existing?.neighborChecks && existing.neighborChecks.length > 0
      ? existing.neighborChecks
      : [
          {
            id: 'NC-1',
            neighborName: '',
            relationOrShop: 'Adjacent Neighbor / Security',
            status: 'CONFIRMED',
            remarks: '',
          },
        ]
  );

  const [investigatorRemarks, setInvestigatorRemarks] = useState(
    existing?.submissionType !== 'LINKED' ? existing?.investigatorRemarks || '' : ''
  );
  const [revisionNotes, setRevisionNotes] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>, category: FiGeoPhoto['category']) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const lat = Number(latitude) || 12.9352;
    const lng = Number(longitude) || 77.6245;

    const appendPhoto = (url: string) => {
      setGeoPhotos((prev) => [
        ...prev,
        {
          id: `FPH-${Date.now()}`,
          title: file.name,
          category,
          url,
          caption: `Uploaded geo-tagged ${category.toLowerCase()} photo`,
          latitude: lat,
          longitude: lng,
          capturedAt: new Date().toLocaleString('en-IN'),
        },
      ]);
    };

    const fallbackSvg = makeSampleGeoSvg(file.name, category);
    const reader = new FileReader();
    reader.onerror = () => appendPhoto(fallbackSvg);
    reader.onload = () => {
      const rawUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!rawUrl) {
        appendPhoto(fallbackSvg);
        return;
      }
      if (file.size <= 180 * 1024 && rawUrl.length <= 250_000) {
        appendPhoto(rawUrl);
        return;
      }
      if (!file.type.startsWith('image/')) {
        appendPhoto(fallbackSvg);
        return;
      }
      const img = new Image();
      img.onerror = () => appendPhoto(fallbackSvg);
      img.onload = () => {
        try {
          const maxDim = 960;
          const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            appendPhoto(fallbackSvg);
            return;
          }
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const compressed = canvas.toDataURL('image/jpeg', 0.72);
          appendPhoto(compressed.length <= 280_000 ? compressed : fallbackSvg);
        } catch {
          appendPhoto(fallbackSvg);
        }
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleAddSampleGeoPhoto = (category: FiGeoPhoto['category'], title: string) => {
    const lat = Number(latitude) || 12.9352;
    const lng = Number(longitude) || 77.6245;
    setGeoPhotos((prev) => [
      ...prev,
      {
        id: `FPH-${Date.now()}-${prev.length + 1}`,
        title,
        category,
        url: makeSampleGeoSvg(title, category),
        caption: `${title} · GPS ${lat.toFixed(4)}, ${lng.toFixed(4)}`,
        latitude: lat,
        longitude: lng,
        capturedAt: new Date().toLocaleString('en-IN'),
      },
    ]);
  };

  const handleAddNeighborRow = () => {
    setNeighborChecks((prev) => [
      ...prev,
      {
        id: `NC-${Date.now()}`,
        neighborName: '',
        relationOrShop: 'Nearby Shop / Colleague',
        status: 'CONFIRMED',
        remarks: '',
      },
    ]);
  };

  const selectedTargetRequest = useMemo(
    () => siblingRequestOptions.find((o) => o.requestId === linkedToRequestId) || null,
    [siblingRequestOptions, linkedToRequestId]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    const nowLabel = new Date().toLocaleString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });

    if (submissionType === 'LINKED') {
      if (!linkedToRequestId || !selectedTargetRequest) {
        setValidationError(
          'Please select an existing Request ID within this application to link with, or switch to Provide Verification Status.'
        );
        return;
      }

      const linkedAssessment: FiReportAssessment = {
        submissionType: 'LINKED',
        linkedToRequestId: selectedTargetRequest.requestId,
        linkedToUnitId: selectedTargetRequest.unitId,
        linkedToBorrowerName: selectedTargetRequest.borrowerNames,
        isLinkedZeroCharge: true,
        outcome: selectedTargetRequest.outcome || 'POSITIVE',
        verificationMode: 'PHYSICAL_VISIT',
        addressConfirmed: true,
        personMet: selectedTargetRequest.borrowerNames,
        relationshipToBorrower: `Linked to ${selectedTargetRequest.requestId}`,
        contactVerified: true,
        verifiedPhone: verifiedPhone.trim(),
        occupancyStatus,
        yearsAtAddress: Number(yearsAtAddress) || 0,
        premiseObservation:
          linkingRemarks.trim() ||
          `Same physical premise verified under Request ID ${selectedTargetRequest.requestId} (${selectedTargetRequest.borrowerNames}). Linked at submission with zero fee.`,
        nameplateVisible: true,
        actualDistanceKm: 0,
        geoPhotos: [],
        neighborChecks: [],
        borrowerVerifications,
        investigatorRemarks:
          linkingRemarks.trim() ||
          `Linked to Request ID ${selectedTargetRequest.requestId} (${selectedTargetRequest.borrowerNames}). Investigation Fee: ₹0 (Zero Charge).`,
        submittedAt: nowLabel,
        submittedBy: currentUser?.name || assignment.investigatorName || assignment.agencyName,
        isRevision: isReopened,
        revisionNotes: isReopened ? revisionNotes.trim() || 'Linked request resubmitted' : undefined,
      };

      onSubmitReport(
        application.id,
        borrower.borrowerId,
        address.addressId,
        assignment.assignmentId,
        linkedAssessment
      );
      return;
    }

    if (!personMet.trim() || !premiseObservation.trim()) {
      setValidationError('Please enter Person Met and Premise Observation notes.');
      return;
    }
    if (geoPhotos.length === 0) {
      setValidationError('At least one Geo-Tagged Photo is mandatory for FI closure.');
      return;
    }
    if (neighborChecks.every((n) => !n.neighborName.trim())) {
      setValidationError('Please record at least one Neighbor / Locality Check name.');
      return;
    }

    const assessment: FiReportAssessment = {
      submissionType: 'VERIFICATION',
      isLinkedZeroCharge: false,
      outcome,
      verificationMode,
      addressConfirmed,
      personMet: personMet.trim(),
      relationshipToBorrower: relationshipToBorrower.trim(),
      contactVerified,
      verifiedPhone: verifiedPhone.trim(),
      occupancyStatus,
      yearsAtAddress: Number(yearsAtAddress) || 0,
      premiseObservation: premiseObservation.trim(),
      businessActivitySeen: businessActivitySeen.trim() || undefined,
      nameplateVisible,
      actualDistanceKm: Number(actualDistanceKm) || 0,
      coordinates: {
        lat: Number(latitude) || 12.9352,
        lng: Number(longitude) || 77.6245,
      },
      geoPhotos,
      neighborChecks: neighborChecks.filter((n) => n.neighborName.trim()),
      borrowerVerifications,
      investigatorRemarks:
        investigatorRemarks.trim() ||
        `Field Investigation completed (${outcome}) for ${linkedBorrowers.length} borrower(s) at ${FI_ADDRESS_TYPE_LABELS[address.addressType]}.`,
      submittedAt: nowLabel,
      submittedBy: currentUser?.name || assignment.investigatorName || assignment.agencyName,
      isRevision: isReopened,
      revisionNotes: isReopened ? revisionNotes.trim() || 'Re-verification submitted' : undefined,
    };

    onSubmitReport(
      application.id,
      borrower.borrowerId,
      address.addressId,
      assignment.assignmentId,
      assessment
    );
  };

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      {/* Header Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg border border-slate-200 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-blue-700 tabular-nums">
                {assignment.requestId}
              </span>
              <span className="text-xs text-slate-400">·</span>
              <span className="text-xs font-semibold text-slate-700">{application.id}</span>
              {isReopened && (
                <span className="px-2 py-0.5 text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200 rounded-md">
                  Reopened Revision
                </span>
              )}
            </div>
            <h1 className="text-lg font-bold text-slate-900 mt-0.5">
              Submit Consolidated FI Report —{' '}
              {linkedBorrowers.length > 1
                ? `${linkedBorrowers[0].borrowerName} + ${linkedBorrowers.length - 1} Other`
                : `${borrower.name} (${FI_BORROWER_ROLE_LABELS[borrower.role]})`}
            </h1>
            <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5">
              <MapPin className="w-3.5 h-3.5 text-blue-600" />
              {FI_ADDRESS_TYPE_LABELS[address.addressType]}: {unit?.addressLine || address.addressLine},{' '}
              {unit?.city || address.city} {unit?.pinCode || address.pinCode}
            </p>
          </div>
        </div>
        <div className="text-right">
          <div className="text-[11px] text-slate-500">Assigned FI Agency</div>
          <div className="text-xs font-bold text-slate-900">{assignment.agencyName}</div>
        </div>
      </div>

      {validationError && (
        <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs font-semibold text-rose-700 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          {validationError}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Final Submission Choice: Provide Verification Status OR Link to Request ID */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Final Submission Mode *
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Either provide a Verification Status (Investigation Fee applies) or link this Request ID to another Request ID in {application.id} (Zero Charge)
              </p>
            </div>
            <div className="text-xs font-bold tabular-nums text-slate-900">
              Applicable Charge:{' '}
              <span className={submissionType === 'LINKED' ? 'text-indigo-700' : 'text-emerald-700'}>
                {submissionType === 'LINKED'
                  ? '₹0 (Linked)'
                  : `₹${agreedFee.toLocaleString('en-IN')}`}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => {
                setSubmissionType('VERIFICATION');
                setValidationError(null);
              }}
              className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                submissionType === 'VERIFICATION'
                  ? 'bg-blue-50/70 border-blue-500 ring-1 ring-blue-500'
                  : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-blue-600" />
                  <span className="text-xs font-bold text-slate-900">
                    Provide Verification Status
                  </span>
                </div>
                <span className="text-[11px] font-bold text-emerald-700 tabular-nums">
                  Fee: ₹{agreedFee.toLocaleString('en-IN')}
                </span>
              </div>
              <p className="text-[11px] text-slate-600 mt-1">
                Record Positive / Negative / Refer to Credit outcome, site observation, geo-photos &amp; neighbor checks.
              </p>
            </button>

            <button
              type="button"
              disabled={siblingRequestOptions.length === 0}
              onClick={() => {
                setSubmissionType('LINKED');
                setValidationError(null);
                if (!linkedToRequestId && siblingRequestOptions[0]) {
                  setLinkedToRequestId(siblingRequestOptions[0].requestId);
                }
              }}
              className={`p-4 rounded-xl border text-left transition-all ${
                siblingRequestOptions.length === 0
                  ? 'bg-slate-50 border-slate-200 opacity-60 cursor-not-allowed'
                  : submissionType === 'LINKED'
                  ? 'bg-indigo-50/70 border-indigo-500 ring-1 ring-indigo-500 cursor-pointer'
                  : 'bg-white border-slate-200 hover:border-slate-300 cursor-pointer'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Link2 className="w-4 h-4 text-indigo-600" />
                  <span className="text-xs font-bold text-slate-900">
                    Link to Existing Request ID
                  </span>
                </div>
                <span className="text-[11px] font-bold text-indigo-700 tabular-nums">
                  Zero Charge (₹0)
                </span>
              </div>
              <p className="text-[11px] text-slate-600 mt-1">
                {siblingRequestOptions.length === 0
                  ? 'No other eligible Request ID in this application to link with.'
                  : 'Same physical address covered under another Request ID in this application. No Investigation Fee billed.'}
              </p>
            </button>
          </div>
        </div>

        {/* Linked Submission Card OR Full Verification Form */}
        {submissionType === 'LINKED' ? (
          <div className="bg-white border border-indigo-200 rounded-xl p-5 space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <Link2 className="w-4 h-4 text-indigo-600" />
              <h2 className="text-sm font-bold text-slate-900">
                Link {assignment.requestId} to Another Request ID (Zero Charge)
              </h2>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1.5">
                Target Request ID to Link *
              </label>
              <select
                value={linkedToRequestId}
                onChange={(e) => setLinkedToRequestId(e.target.value)}
                className="w-full px-3 py-2.5 text-xs bg-white border border-slate-300 rounded-lg font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
                required
              >
                <option value="">-- Select Target Request ID --</option>
                {siblingRequestOptions.map((opt) => (
                  <option key={opt.requestId} value={opt.requestId}>
                    {opt.requestId} — {opt.borrowerNames} ({FI_ADDRESS_TYPE_LABELS[opt.addressType]}: {opt.addressLine}, {opt.city})
                  </option>
                ))}
              </select>
            </div>

            {selectedTargetRequest && (
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg space-y-1 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono font-bold text-indigo-700 tabular-nums">
                    {selectedTargetRequest.requestId}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-600">
                    {selectedTargetRequest.statusLabel}
                    {selectedTargetRequest.outcome ? ` · ${selectedTargetRequest.outcome}` : ''}
                  </span>
                </div>
                <div className="font-semibold text-slate-900">
                  {selectedTargetRequest.borrowerNames} ({FI_ADDRESS_TYPE_LABELS[selectedTargetRequest.addressType]})
                </div>
                <div className="text-slate-600">
                  {selectedTargetRequest.addressLine}, {selectedTargetRequest.city}
                </div>
              </div>
            )}

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1.5">
                Linking Remarks (Optional)
              </label>
              <textarea
                rows={3}
                value={linkingRemarks}
                onChange={(e) => setLinkingRemarks(e.target.value)}
                placeholder="e.g. Same residential premise already verified under the selected primary Request ID..."
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
            </div>

            {isReopened && (
              <div>
                <label className="block text-xs font-bold text-amber-800 mb-1">
                  Re-Verification Revision Notes
                </label>
                <input
                  type="text"
                  value={revisionNotes}
                  onChange={(e) => setRevisionNotes(e.target.value)}
                  placeholder="Explain updates made in response to bank reopen remarks"
                  className="w-full px-3 py-2 text-xs border border-amber-200 bg-amber-50/40 rounded-lg"
                />
              </div>
            )}

            <div className="p-3 bg-indigo-50/70 border border-indigo-200 rounded-lg text-xs text-indigo-900 font-medium tabular-nums">
              Charge Rule: Investigation Fee for <strong>{assignment.requestId}</strong> will be set to{' '}
              <strong>₹0 (Zero Charge)</strong> and excluded from agency billing.
            </div>
          </div>
        ) : (
          <>
        {/* Per-Borrower Verification Checklist */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-indigo-600" />
              <h2 className="text-sm font-bold text-slate-900">
                Borrowers Covered at This Physical Address ({linkedBorrowers.length} Verification
                {linkedBorrowers.length > 1 ? 's' : ''})
              </h2>
            </div>
            <span className="text-[11px] font-semibold text-indigo-700">
              Investigation Fee: ₹{agreedFee.toLocaleString('en-IN')}
            </span>
          </div>
          <div className="space-y-2.5">
            {borrowerVerifications.map((bv, idx) => (
              <div
                key={`${bv.borrowerId}-${idx}`}
                className="p-3 bg-slate-50 border border-slate-200 rounded-lg grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center"
              >
                <div className="md:col-span-4 flex items-center gap-2.5">
                  <input
                    type="checkbox"
                    checked={bv.verified}
                    onChange={(e) =>
                      setBorrowerVerifications((prev) =>
                        prev.map((row, rIdx) =>
                          rIdx === idx ? { ...row, verified: e.target.checked } : row
                        )
                      )
                    }
                    className="rounded border-slate-300 text-blue-600"
                  />
                  <div>
                    <div className="text-xs font-bold text-slate-900">{bv.borrowerName}</div>
                    <div className="text-[11px] text-slate-500">
                      {FI_BORROWER_ROLE_LABELS[bv.borrowerRole]} ·{' '}
                      {FI_ADDRESS_TYPE_LABELS[bv.addressType]}
                    </div>
                  </div>
                </div>
                <div className="md:col-span-3">
                  <input
                    type="text"
                    placeholder="Person met / confirmed via"
                    value={bv.personMet || ''}
                    onChange={(e) =>
                      setBorrowerVerifications((prev) =>
                        prev.map((row, rIdx) =>
                          rIdx === idx ? { ...row, personMet: e.target.value } : row
                        )
                      )
                    }
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                  />
                </div>
                <div className="md:col-span-5">
                  <input
                    type="text"
                    placeholder="Verification observation for this borrower"
                    value={bv.remarks || ''}
                    onChange={(e) =>
                      setBorrowerVerifications((prev) =>
                        prev.map((row, rIdx) =>
                          rIdx === idx ? { ...row, remarks: e.target.value } : row
                        )
                      )
                    }
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Section 1: Outcome & Contact Verification */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <ShieldCheck className="w-4 h-4 text-blue-600" />
            <h2 className="text-sm font-bold text-slate-900">1. Verification Outcome & Contact Check</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {(['POSITIVE', 'NEGATIVE', 'REFER_TO_CREDIT'] as FiVerificationOutcome[]).map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => setOutcome(opt)}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                  outcome === opt
                    ? opt === 'POSITIVE'
                      ? 'bg-emerald-50 border-emerald-500 ring-1 ring-emerald-500'
                      : opt === 'NEGATIVE'
                      ? 'bg-rose-50 border-rose-500 ring-1 ring-rose-500'
                      : 'bg-amber-50 border-amber-500 ring-1 ring-amber-500'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="text-xs font-bold text-slate-900">
                  {opt === 'POSITIVE'
                    ? 'Positive (Verified)'
                    : opt === 'NEGATIVE'
                    ? 'Negative (Adverse)'
                    : 'Refer to Credit'}
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  {opt === 'POSITIVE'
                    ? 'Address, occupancy & neighbor checks confirmed'
                    : opt === 'NEGATIVE'
                    ? 'Untraceable, locked permanently, or adverse locality'
                    : 'Minor discrepancy requiring credit decision'}
                </div>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 pt-2">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Person Met at Site *
              </label>
              <input
                type="text"
                value={personMet}
                onChange={(e) => setPersonMet(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                required
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Relationship with Borrower
              </label>
              <input
                type="text"
                value={relationshipToBorrower}
                onChange={(e) => setRelationshipToBorrower(e.target.value)}
                placeholder="Self / Spouse / Colleague"
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Verified Contact Phone
              </label>
              <input
                type="text"
                value={verifiedPhone}
                onChange={(e) => setVerifiedPhone(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Verification Mode
              </label>
              <select
                value={verificationMode}
                onChange={(e) => setVerificationMode(e.target.value as any)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
              >
                <option value="PHYSICAL_AND_TELE">Physical + Tele Check</option>
                <option value="PHYSICAL_VISIT">Physical Visit Only</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap gap-6 pt-1 text-xs">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={addressConfirmed}
                onChange={(e) => setAddressConfirmed(e.target.checked)}
                className="rounded border-slate-300 text-blue-600"
              />
              <span className="font-medium text-slate-700">Exact Door/Unit Address Confirmed</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={contactVerified}
                onChange={(e) => setContactVerified(e.target.checked)}
                className="rounded border-slate-300 text-blue-600"
              />
              <span className="font-medium text-slate-700">Mobile Number Verified</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={nameplateVisible}
                onChange={(e) => setNameplateVisible(e.target.checked)}
                className="rounded border-slate-300 text-blue-600"
              />
              <span className="font-medium text-slate-700">Nameplate / Business Signage Visible</span>
            </label>
          </div>
        </div>

        {/* Section 2: Occupancy & Premise Observation */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <MapPin className="w-4 h-4 text-blue-600" />
            <h2 className="text-sm font-bold text-slate-900">2. Occupancy & Premise Stability</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Occupancy / Ownership Status
              </label>
              <select
                value={occupancyStatus}
                onChange={(e) => setOccupancyStatus(e.target.value as FiOccupancyStatus)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
              >
                <option value="SELF_OWNED">Self-Owned</option>
                <option value="RENTED">Rented / Leased</option>
                <option value="PARENTAL">Parental / Family Owned</option>
                <option value="COMPANY_PROVIDED">Company Provided</option>
                <option value="COMMERCIAL_OWNED">Commercial Owned</option>
                <option value="COMMERCIAL_LEASED">Commercial Leased</option>
                <option value="CO_WORKING">Co-Working Space</option>
                <option value="LOCKED_PREMISES">Locked / Unoccupied</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Years at Current Address
              </label>
              <input
                type="number"
                step="0.5"
                min="0"
                value={yearsAtAddress}
                onChange={(e) => setYearsAtAddress(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Actual Travel Distance (km from Branch)
              </label>
              <input
                type="number"
                min="0"
                value={actualDistanceKm}
                onChange={(e) => setActualDistanceKm(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Premise Observation & Living / Setup Standard *
              </label>
              <textarea
                rows={3}
                value={premiseObservation}
                onChange={(e) => setPremiseObservation(e.target.value)}
                placeholder="Describe property condition, floor, gated access, standard of living or office infrastructure..."
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                required
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Business / Employment Activity Observed (Optional for Residence)
              </label>
              <textarea
                rows={3}
                value={businessActivitySeen}
                onChange={(e) => setBusinessActivitySeen(e.target.value)}
                placeholder="For business/office/factory: staff strength observed, stock/machinery, daily footfall..."
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
            </div>
          </div>
        </div>

        {/* Section 3: Geo-Tagged Photos & Coordinates */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Camera className="w-4 h-4 text-blue-600" />
              <h2 className="text-sm font-bold text-slate-900">
                3. Geo-Tagged Site Photos & GPS Coordinates ({geoPhotos.length})
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <label className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg cursor-pointer">
                <Plus className="w-3.5 h-3.5" />
                Upload Photo
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handlePhotoUpload(e, 'EXTERIOR')}
                />
              </label>
              <button
                type="button"
                onClick={() => handleAddSampleGeoPhoto('SIGNAGE_NAMEPLATE', 'Signage & Street View')}
                className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
              >
                + Capture Geo-Tagged Sample
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                GPS Latitude
              </label>
              <div className="relative">
                <Compass className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={latitude}
                  onChange={(e) => setLatitude(e.target.value)}
                  className="w-full pl-8 pr-3 py-2 text-xs border border-slate-200 rounded-lg tabular-nums"
                />
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                GPS Longitude
              </label>
              <div className="relative">
                <Compass className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={longitude}
                  onChange={(e) => setLongitude(e.target.value)}
                  className="w-full pl-8 pr-3 py-2 text-xs border border-slate-200 rounded-lg tabular-nums"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {geoPhotos.map((ph) => (
              <div
                key={ph.id}
                className="border border-slate-200 rounded-lg overflow-hidden bg-slate-50 flex flex-col"
              >
                <img src={ph.url} alt={ph.title} className="w-full h-32 object-cover" />
                <div className="p-2.5 space-y-1 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="text-xs font-bold text-slate-800 truncate">{ph.title}</div>
                    <div className="text-[10px] text-slate-500 tabular-nums">
                      GPS: {ph.latitude?.toFixed(4)}, {ph.longitude?.toFixed(4)}
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[10px] text-slate-400">{ph.category}</span>
                    {geoPhotos.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setGeoPhotos((prev) => prev.filter((item) => item.id !== ph.id))}
                        className="text-rose-500 hover:text-rose-700 p-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Section 4: Neighbor / Locality Check */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-blue-600" />
              <h2 className="text-sm font-bold text-slate-900">
                4. Neighbor & Locality Confirmation Check
              </h2>
            </div>
            <button
              type="button"
              onClick={handleAddNeighborRow}
              className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Neighbor Check
            </button>
          </div>

          <div className="space-y-2.5">
            {neighborChecks.map((nc, idx) => (
              <div
                key={nc.id}
                className="grid grid-cols-1 md:grid-cols-12 gap-2.5 p-3 bg-slate-50 border border-slate-200 rounded-lg items-center"
              >
                <div className="md:col-span-3">
                  <input
                    type="text"
                    placeholder="Neighbor / Security / Shop Name *"
                    value={nc.neighborName}
                    onChange={(e) =>
                      setNeighborChecks((prev) =>
                        prev.map((row, rIdx) =>
                          rIdx === idx ? { ...row, neighborName: e.target.value } : row
                        )
                      )
                    }
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                  />
                </div>
                <div className="md:col-span-3">
                  <input
                    type="text"
                    placeholder="Relation / Flat / Adjacent Unit"
                    value={nc.relationOrShop}
                    onChange={(e) =>
                      setNeighborChecks((prev) =>
                        prev.map((row, rIdx) =>
                          rIdx === idx ? { ...row, relationOrShop: e.target.value } : row
                        )
                      )
                    }
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                  />
                </div>
                <div className="md:col-span-2">
                  <select
                    value={nc.status}
                    onChange={(e) =>
                      setNeighborChecks((prev) =>
                        prev.map((row, rIdx) =>
                          rIdx === idx ? { ...row, status: e.target.value as any } : row
                        )
                      )
                    }
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                  >
                    <option value="CONFIRMED">Confirmed</option>
                    <option value="UNKNOWN">Not Known</option>
                    <option value="ADVERSE">Adverse</option>
                  </select>
                </div>
                <div className="md:col-span-3">
                  <input
                    type="text"
                    placeholder="Neighbor statement / remarks"
                    value={nc.remarks || ''}
                    onChange={(e) =>
                      setNeighborChecks((prev) =>
                        prev.map((row, rIdx) =>
                          rIdx === idx ? { ...row, remarks: e.target.value } : row
                        )
                      )
                    }
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                  />
                </div>
                <div className="md:col-span-1 flex justify-end">
                  {neighborChecks.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setNeighborChecks((prev) => prev.filter((_, rIdx) => rIdx !== idx))
                      }
                      className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Section 5: Final Investigator Remarks */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <label className="block text-xs font-bold text-slate-800">
            Final Investigator Summary & Recommendation
          </label>
          <textarea
            rows={3}
            value={investigatorRemarks}
            onChange={(e) => setInvestigatorRemarks(e.target.value)}
            placeholder="Summarize overall FI findings, discrepancies (if any), and credit risk recommendation..."
            className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
          />
          {isReopened && (
            <div>
              <label className="block text-xs font-bold text-amber-800 mb-1">
                Re-Verification Revision Notes
              </label>
              <input
                type="text"
                value={revisionNotes}
                onChange={(e) => setRevisionNotes(e.target.value)}
                placeholder="Explain updates made in response to bank reopen remarks"
                className="w-full px-3 py-2 text-xs border border-amber-200 bg-amber-50/40 rounded-lg"
              />
            </div>
          )}
        </div>
          </>
        )}

        <div className="flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onBack}
            className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className={`flex items-center gap-1.5 px-5 py-2.5 text-xs font-semibold text-white rounded-lg shadow-xs cursor-pointer ${
              submissionType === 'LINKED'
                ? 'bg-indigo-600 hover:bg-indigo-700'
                : 'bg-blue-600 hover:bg-blue-700'
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
            {submissionType === 'LINKED'
              ? 'Submit Linked Request (₹0 Charge)'
              : isReopened
              ? 'Resubmit Revised FI Report'
              : 'Submit FI Report'}
          </button>
        </div>
      </form>
    </div>
  );
};
