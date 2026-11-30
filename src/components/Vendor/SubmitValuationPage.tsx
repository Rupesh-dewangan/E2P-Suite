import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  AlertTriangle,
  Camera,
  CheckCircle2,
  FileCheck,
  Lock,
  RotateCcw,
  Upload,
  X,
} from 'lucide-react';
import {
  CollateralEntry,
  ParentVendor,
  UserProfile,
  ValuationApplication,
  ValuationReportAssessment,
  VendorAssignment,
} from '../../types';
import { getAssignmentRequestId } from '../../utils/statusHelpers';

interface SitePhotoItem {
  url: string;
  caption: string;
  tag: string;
}

interface SubmitValuationPageProps {
  application: ValuationApplication;
  currentUser: UserProfile | null;
  vendors?: ParentVendor[];
  assignmentId?: string;
  collateralId?: string;
  onBack: () => void;
  onConfirmSubmitValuation: (
    appId: string,
    assignmentId: string,
    assessment: ValuationReportAssessment,
    reportFileName: string,
    collateralId?: string
  ) => void;
}

const PHOTO_TAGS = [
  'Exterior Elevation',
  'Access Road',
  'Interior',
  'Boundary Demarcation',
  'Site Inspection',
];

const CONSTRUCTION_STAGES = [
  'Completed & Ready for Possession',
  'Under Construction',
  'Interior & Finishing',
  'Plinth / Superstructure',
  'Open Land / Plot',
];

const toInputDate = (val?: string): string => {
  if (val && /^\d{4}-\d{2}-\d{2}$/.test(val.trim())) {
    return val.trim();
  }
  if (val) {
    const parsed = new Date(val);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toISOString().split('T')[0];
    }
  }
  return new Date().toISOString().split('T')[0];
};

const formatInr = (val: number): string => {
  if (!Number.isFinite(val) || val <= 0) return '₹0';
  return `₹${Math.round(val).toLocaleString('en-IN')}`;
};

export const SubmitValuationPage: React.FC<SubmitValuationPageProps> = ({
  application,
  currentUser,
  vendors = [],
  assignmentId,
  collateralId,
  onBack,
  onConfirmSubmitValuation,
}) => {
  const allAssignments: VendorAssignment[] = useMemo(() => {
    const list: VendorAssignment[] = [];
    const seen = new Set<string>();

    const add = (v?: VendorAssignment, colId?: string) => {
      if (!v) return;
      const effectiveColId = v.collateralId || colId;
      const key = v.assignmentId || `${v.parentVendorId}-${effectiveColId}`;
      if (!seen.has(key)) {
        seen.add(key);
        list.push({ ...v, collateralId: effectiveColId });
      }
    };

    (application.assignedVendors || []).forEach((v) => add(v));
    if (application.vendor) add(application.vendor);

    (application.collateralsList || []).forEach((col) => {
      (col.assignedVendors || []).forEach((v) => add(v, col.collateralId));
    });
    (application.collaterals || []).forEach((col) => {
      (col.assignedVendors || []).forEach((v) => add(v, col.collateralId));
    });

    return list;
  }, [application]);

  const myAssignments = allAssignments.filter((v) => {
    if (!v) return false;
    if (currentUser?.parentVendorId && v.parentVendorId) {
      if (currentUser.parentVendorId.trim().toUpperCase() === v.parentVendorId.trim().toUpperCase()) {
        return true;
      }
    }
    if (currentUser?.vendorChildId && v.vendorChildId) {
      if (currentUser.vendorChildId.trim().toUpperCase() === v.vendorChildId.trim().toUpperCase()) {
        return true;
      }
    }
    const userAgency = (currentUser?.agencyName || '').trim().toLowerCase();
    const vAgency = (v.agencyName || '').trim().toLowerCase();
    const vName = (v.vendorName || '').trim().toLowerCase();
    if (userAgency && userAgency !== 'valuation agency' && userAgency !== 'pending allocation') {
      if (vAgency && (vAgency === userAgency || vAgency.includes(userAgency) || userAgency.includes(vAgency))) {
        return true;
      }
      if (vName && (vName === userAgency || vName.includes(userAgency) || userAgency.includes(vName))) {
        return true;
      }
    }
    return false;
  });

  const relevantAssignment: VendorAssignment =
    (assignmentId && myAssignments.find((v) => v.assignmentId === assignmentId || v.requestId === assignmentId)) ||
    (assignmentId && allAssignments.find((v) => v.assignmentId === assignmentId || v.requestId === assignmentId)) ||
    (collateralId && myAssignments.find((v) => v.collateralId === collateralId)) ||
    myAssignments[0] ||
    allAssignments[0] || {
      assignmentId: assignmentId || `ASG-${application.id}-${collateralId || '1'}`,
      parentVendorId: currentUser?.parentVendorId || 'PVEN-01',
      vendorName: currentUser?.agencyName || 'Valuation Agency',
      agencyName: currentUser?.agencyName || 'Valuation Agency',
      valuerName: currentUser?.name || '',
      valuerContact: currentUser?.phone || '',
      valuerEmail: currentUser?.email || '',
      assignedDate: application.createdAt || 'Today',
      slaTargetHours: 24,
      slaDeadline: '24 Hours',
      vendorStatus: 'Acknowledged',
      vendorFee: 7500,
      collateralId: collateralId || 'COL-001',
    };

  const targetCollateralId =
    relevantAssignment.collateralId || collateralId || application.collateralId || 'COL-001';

  const allColls: CollateralEntry[] =
    application.collateralsList && application.collateralsList.length > 0
      ? application.collateralsList
      : application.collaterals && application.collaterals.length > 0
      ? application.collaterals
      : application.collateral
      ? [application.collateral]
      : [];

  const targetCol: Partial<CollateralEntry> =
    allColls.find((c) => c.collateralId === targetCollateralId) ||
    allColls[0] ||
    application.collateral ||
    {};

  const existingAssessment = relevantAssignment.valuationAssessment;

  const isReopenedCase = Boolean(
    relevantAssignment.vendorStatus !== 'Report Submitted' &&
      relevantAssignment.vendorStatus !== 'Accepted' &&
      relevantAssignment.vendorStatus !== 'Valuation Accepted' &&
      relevantAssignment.revisionStatus !== 'Submitted' &&
      relevantAssignment.revisionStatus !== 'Closed' &&
      !(relevantAssignment as any).reopenResolved &&
      (relevantAssignment.isReopened ||
        relevantAssignment.revisionStatus === 'Reopened' ||
        relevantAssignment.vendorStatus === 'Reopened' ||
        relevantAssignment.vendorStatus === 'Revision Requested' ||
        relevantAssignment.revisionRequested ||
        relevantAssignment.reopenDetails)
  );

  const agencyVendorId = relevantAssignment.parentVendorId;

  const blockingQuery = isReopenedCase
    ? null
    : (application.queries || []).find((q) => {
        const isForThisAgency =
          !q.targetVendorId ||
          q.targetVendorId === 'ALL' ||
          q.targetVendorId === agencyVendorId ||
          q.vendorId === agencyVendorId ||
          q.raisingVendorId === agencyVendorId;
        return (
          isForThisAgency &&
          (q.status === 'Open' || q.status === 'Query Raised' || q.status === 'Query Reverted')
        );
      });

  const initialFmv =
    existingAssessment?.fairMarketValue ||
    relevantAssignment.fairMarketValue ||
    targetCol.financials?.fairMarketValue ||
    targetCol.estimatedFmv ||
    (targetCol.financials as any)?.estimatedValue ||
    application.collateral?.financials?.fairMarketValue ||
    0;

  const initialBuiltUp =
    existingAssessment?.builtUpAreaSqFt ||
    targetCol.builtUpAreaSqFt ||
    application.collateral?.builtUpAreaSqFt ||
    1450;

  const initialCarpet =
    existingAssessment?.carpetAreaSqFt ||
    existingAssessment?.assessedCarpetAreaSqFt ||
    targetCol.carpetAreaSqFt ||
    application.collateral?.carpetAreaSqFt ||
    Math.round(initialBuiltUp * 0.78);

  const initialPlotArea =
    existingAssessment?.landAreaSqFt ||
    existingAssessment?.totalPlotAreaSqFt ||
    (targetCol as any)?.landAreaSqFt ||
    (application.collateral as any)?.landAreaSqFt ||
    0;

  // Appraisal Financials
  const [fmv, setFmv] = useState<number>(initialFmv);
  const [realizable, setRealizable] = useState<number>(
    existingAssessment?.realizableValue ||
      relevantAssignment.realizableValue ||
      (initialFmv > 0 ? Math.round(initialFmv * 0.9) : 0)
  );
  const [distress, setDistress] = useState<number>(
    existingAssessment?.distressValue ||
      (initialFmv > 0 ? Math.round(initialFmv * 0.8) : 0)
  );
  const [guidanceValue, setGuidanceValue] = useState<number>(
    existingAssessment?.governmentGuidanceValue ||
      targetCol.financials?.governmentGuidanceValue ||
      (initialFmv > 0 ? Math.round(initialFmv * 0.72) : 0)
  );
  const [rvManuallyEdited, setRvManuallyEdited] = useState<boolean>(
    Boolean(existingAssessment?.realizableValue)
  );
  const [distressManuallyEdited, setDistressManuallyEdited] = useState<boolean>(
    Boolean(existingAssessment?.distressValue)
  );

  // Property & Inspection
  const [builtUpAreaSqFt, setBuiltUpAreaSqFt] = useState<number>(initialBuiltUp);
  const [carpetAreaSqFt, setCarpetAreaSqFt] = useState<number>(initialCarpet);
  const [landAreaSqFt, setLandAreaSqFt] = useState<number>(initialPlotArea);
  const [constructionStage, setConstructionStage] = useState<string>(
    existingAssessment?.constructionStage ||
      (targetCol as any)?.constructionStatus ||
      'Completed & Ready for Possession'
  );
  const [ageOfBuildingYears, setAgeOfBuildingYears] = useState<number>(
    existingAssessment?.ageOfBuildingYears ??
      (targetCol as any)?.ageOfBuildingYears ??
      4
  );
  const [siteVisitDate, setSiteVisitDate] = useState<string>(
    toInputDate(
      existingAssessment?.siteVisitDate ||
        relevantAssignment.siteVisitDate ||
        relevantAssignment.inspectionDate
    )
  );
  const [marketability, setMarketability] = useState<'High' | 'Good' | 'Fair' | 'Poor'>(
    existingAssessment?.marketability || 'High'
  );

  // Compliance & Remarks
  const [riskOfDemolition, setRiskOfDemolition] = useState<string>(
    existingAssessment?.riskOfDemolition || 'Low / None'
  );
  const [setbackViolation, setSetbackViolation] = useState<string>(
    existingAssessment?.setbackViolation || 'No Violation - Within Permissible Byelaws'
  );
  const [demolitionValue, setDemolitionValue] = useState<number>(
    existingAssessment?.demolitionValue ?? 0
  );
  const [boundariesMatch, setBoundariesMatch] = useState<boolean>(
    existingAssessment?.boundariesMatchDeed ?? true
  );
  const [violationsNoted, setViolationsNoted] = useState<boolean>(
    existingAssessment?.violationsNoted ?? false
  );
  const [valuerRemarks, setValuerRemarks] = useState<string>(
    existingAssessment?.valuerRecommendation ||
      existingAssessment?.remarks ||
      relevantAssignment.remarks ||
      'Physical inspection completed. Boundaries verified against records and structure is in sound condition.'
  );

  // Distance & Outstation
  const matchedVendor =
    vendors.find((v) => v.parentVendorId === relevantAssignment.parentVendorId) ||
    vendors.find((v) => v.parentVendorId === currentUser?.parentVendorId) ||
    null;

  const serviceGeoLimit =
    matchedVendor?.serviceGeoLimitKm ??
    relevantAssignment.serviceGeoLimitKm ??
    25;
  const outstationRate = matchedVendor?.outstationRatePerKm ?? 20;
  const outstationBase = matchedVendor?.outstationBaseAllowance ?? 0;

  const [actualDistanceKm, setActualDistanceKm] = useState<number>(
    relevantAssignment.actualDistanceKm ??
      relevantAssignment.actualPropertyDistanceKm ??
      existingAssessment?.actualDistanceKm ??
      existingAssessment?.actualPropertyDistanceKm ??
      (targetCol as any)?.actualDistanceKm ??
      (targetCol as any)?.actualPropertyDistanceKm ??
      18
  );

  const excessDistanceKm = Math.max(0, (actualDistanceKm || 0) - serviceGeoLimit);
  const isOutstation = excessDistanceKm > 0;
  const calculatedOutstationCharge = isOutstation
    ? outstationBase + excessDistanceKm * outstationRate
    : 0;

  // Report Document & Site Photos
  const activeCycle = relevantAssignment.cycleNumber || application.cycleNumber || (isReopenedCase ? 2 : 1);
  const targetVersionLabel = `V${activeCycle}`;
  const previousVersionLabel = `V${Math.max(1, activeCycle - 1)}`;

  const [reportFileName, setReportFileName] = useState<string>(
    existingAssessment?.pdfReportFileName ||
      `Valuation_Report_${application.id}_${targetCollateralId}_${targetVersionLabel}.pdf`
  );

  const [photos, setPhotos] = useState<SitePhotoItem[]>(() => {
    if (existingAssessment?.photos && existingAssessment.photos.length > 0) {
      return existingAssessment.photos.map((p, idx) =>
        typeof p === 'string'
          ? { url: p, caption: `Site Photo ${idx + 1}`, tag: 'Site Inspection' }
          : {
              url: p.url,
              caption: p.caption || `Site Photo ${idx + 1}`,
              tag: p.tag || 'Site Inspection',
            }
      );
    }
    return [];
  });

  const [validationError, setValidationError] = useState<string | null>(null);
  const pageRef = useRef<HTMLDivElement>(null);
  const pdfInputRef = useRef<HTMLInputElement>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const scrollParent = pageRef.current?.closest('.overflow-y-auto');
    if (scrollParent) {
      scrollParent.scrollTo({ top: 0 });
    }
  }, []);

  const assessedBaseRate = useMemo(() => {
    const divisor = builtUpAreaSqFt > 0 ? builtUpAreaSqFt : carpetAreaSqFt > 0 ? carpetAreaSqFt : 0;
    if (fmv > 0 && divisor > 0) {
      return Math.round(fmv / divisor);
    }
    return 0;
  }, [fmv, builtUpAreaSqFt, carpetAreaSqFt]);

  const handleFmvChange = (val: number) => {
    setFmv(val);
    if (!rvManuallyEdited) {
      setRealizable(Math.round(val * 0.9));
    }
    if (!distressManuallyEdited) {
      setDistress(Math.round(val * 0.8));
    }
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files: File[] = e.target.files ? Array.from(e.target.files) : [];
    files.forEach((file, idx) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setPhotos((prev) => [
            ...prev,
            {
              url: reader.result as string,
              caption: file.name.replace(/\.[^/.]+$/, ''),
              tag: PHOTO_TAGS[(prev.length + idx) % PHOTO_TAGS.length],
            },
          ]);
        }
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (blockingQuery) return;

    if (!fmv || fmv <= 0) {
      setValidationError('Fair Market Value (FMV) must be greater than zero.');
      return;
    }
    if (!builtUpAreaSqFt || builtUpAreaSqFt <= 0 || !carpetAreaSqFt || carpetAreaSqFt <= 0) {
      setValidationError('Built-Up Area and Carpet Area must be greater than zero.');
      return;
    }
    if (!valuerRemarks.trim()) {
      setValidationError('Inspection & valuation remarks are required.');
      return;
    }
    if (!reportFileName.trim()) {
      setValidationError('Valuation report PDF file name is required.');
      return;
    }

    setValidationError(null);

    const nowTimeStr = new Date().toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });

    const trimmedRemarks = valuerRemarks.trim();

    const assessment: ValuationReportAssessment = {
      fairMarketValue: Number(fmv),
      realizableValue: Number(realizable),
      distressValue: Number(distress),
      governmentGuidanceValue: Number(guidanceValue),
      ratePerSqFt: assessedBaseRate,
      assessedCarpetAreaSqFt: Number(carpetAreaSqFt),
      carpetAreaSqFt: Number(carpetAreaSqFt),
      builtUpAreaSqFt: Number(builtUpAreaSqFt),
      landAreaSqFt: Number(landAreaSqFt),
      totalPlotAreaSqFt: Number(landAreaSqFt),
      constructionStage,
      stageOfConstruction: constructionStage,
      ageOfBuildingYears: Number(ageOfBuildingYears),
      propertyAgeYears: Number(ageOfBuildingYears),
      siteVisitDate,
      landValue: existingAssessment?.landValue ?? Math.round(fmv * 0.6),
      constructionValue: existingAssessment?.constructionValue ?? Math.round(fmv * 0.4),
      depreciationAmount: existingAssessment?.depreciationAmount ?? 0,
      residualAgeYears: existingAssessment?.residualAgeYears ?? Math.max(5, 60 - Number(ageOfBuildingYears || 0)),
      marketability,
      boundariesMatchDeed: boundariesMatch,
      violationsNoted,
      violationDetails: violationsNoted ? trimmedRemarks : undefined,
      riskOfDemolition,
      setbackViolation,
      demolitionValue: Number(demolitionValue) || 0,
      demolitionRemarks: trimmedRemarks,
      valuerRecommendation: trimmedRemarks,
      remarks: trimmedRemarks,
      reportDocumentId: `DOC-${Date.now()}`,
      pdfReportFileName: reportFileName.trim(),
      submittedAt: nowTimeStr,
      actualPropertyDistanceKm: Number(actualDistanceKm),
      actualDistanceKm: Number(actualDistanceKm),
      serviceGeoLimitKm: serviceGeoLimit,
      isOutstation,
      excessDistanceKm,
      outstationChargesCalculated: calculatedOutstationCharge,
      photos: photos.length > 0 ? photos : undefined,
    };

    onConfirmSubmitValuation(
      application.id,
      relevantAssignment.assignmentId,
      assessment,
      reportFileName.trim(),
      targetCollateralId
    );
  };

  const requestId = getAssignmentRequestId(relevantAssignment, application.id, 0, application);
  const propertyAddressLine = [
    targetCol.propertyAddress || application.collateral?.propertyAddress,
    targetCol.city || application.collateral?.city,
    targetCol.pinCode || application.collateral?.pinCode,
  ]
    .filter(Boolean)
    .join(', ');

  const agencyLabel = relevantAssignment.agencyName || currentUser?.agencyName || 'Empanelled Agency';
  const branchDisplay = application.serviceBranchName || application.branchName || application.loan?.branchName || '—';

  const inputClass =
    'w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 transition-colors';

  return (
    <div ref={pageRef} className="p-6 max-w-[1500px] mx-auto space-y-4">
      {/* 1. MINIMAL PAGE HEADER (Aligned with ApplicationDetailView & VendorPortalView template) */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3.5 border-b border-slate-200/80">
        <div className="flex items-start gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="mt-0.5 p-1.5 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
            title="Back to Assigned Mandates"
            aria-label="Back to Assigned Mandates"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-lg font-semibold tracking-tight text-slate-900">
                {isReopenedCase
                  ? `Submit Revised Valuation Report (${targetVersionLabel})`
                  : 'Submit Valuation Report'}
              </h1>
              <span className="text-slate-300 select-none" aria-hidden="true">·</span>
              <span className="font-mono text-xs font-medium text-slate-600 tabular-nums">
                {requestId}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5 truncate">
              {application.loan?.loanProduct || 'Valuation Mandate'} · {branchDisplay}
            </p>
          </div>
        </div>
      </div>

      {/* 2. FLAT MANDATE CONTEXT STRIP (Matches ApplicationDetailView summary strip) */}
      <div className="bg-white rounded-xl border border-slate-200/80 px-5 py-3.5">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-y-3 gap-x-5 items-start">
          <div className="min-w-0">
            <div className="text-xs text-slate-500">Application ID</div>
            <div className="text-sm font-semibold text-slate-900 font-mono tabular-nums mt-0.5 truncate">
              {application.id}
            </div>
          </div>

          <div className="lg:border-l lg:border-slate-100 lg:pl-5 min-w-0">
            <div className="text-xs text-slate-500">Collateral No</div>
            <div className="text-sm font-semibold text-slate-900 font-mono tabular-nums mt-0.5 truncate">
              {targetCol.collateralNumber || targetCollateralId}
            </div>
          </div>

          <div className="lg:border-l lg:border-slate-100 lg:pl-5 min-w-0">
            <div className="text-xs text-slate-500">Applicant</div>
            <div className="text-sm font-medium text-slate-900 mt-0.5 truncate">
              {application.customer?.name || '—'}
            </div>
          </div>

          <div className="lg:border-l lg:border-slate-100 lg:pl-5 min-w-0">
            <div className="text-xs text-slate-500">Property Type</div>
            <div className="text-sm font-medium text-slate-800 mt-0.5 truncate">
              {targetCol.propertyType || 'Property'}
            </div>
          </div>

          <div className="col-span-2 lg:col-span-2 lg:border-l lg:border-slate-100 lg:pl-5 min-w-0">
            <div className="text-xs text-slate-500">Property Location</div>
            <div
              className="text-sm font-medium text-slate-800 mt-0.5 truncate"
              title={propertyAddressLine || '—'}
            >
              {propertyAddressLine || '—'}
            </div>
          </div>
        </div>
      </div>

      {/* Conditional Notices */}
      {isReopenedCase && (
        <div className="px-4 py-3 bg-amber-50/70 border border-amber-200 rounded-xl text-xs text-amber-950 space-y-1">
          <p className="font-semibold flex items-center gap-1.5">
            <RotateCcw className="w-3.5 h-3.5 text-amber-700 shrink-0" />
            <span>
              Reopened Mandate · Cycle {activeCycle} ({targetVersionLabel} supersedes {previousVersionLabel})
            </span>
          </p>
          {(relevantAssignment.reopenDetails?.reasonCategory ||
            (relevantAssignment as any).revisionReasonCategory) && (
            <p className="text-amber-900">
              Reason:{' '}
              {relevantAssignment.reopenDetails?.reasonCategory ||
                (relevantAssignment as any).revisionReasonCategory}
            </p>
          )}
          {(relevantAssignment.reopenDetails?.remarks ||
            (relevantAssignment as any).revisionRemarks) && (
            <p className="text-amber-900/90">
              &ldquo;
              {relevantAssignment.reopenDetails?.remarks ||
                (relevantAssignment as any).revisionRemarks}
              &rdquo;
            </p>
          )}
        </div>
      )}

      {blockingQuery && (
        <div className="px-4 py-3 bg-amber-50/70 border border-amber-200 rounded-xl text-xs text-amber-950 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">
              Submission Blocked — Open Query {blockingQuery.queryNo || blockingQuery.id}
            </p>
            <p className="text-amber-900 mt-0.5">
              {blockingQuery.status === 'Query Reverted'
                ? 'Bank Operations has responded. Review and close the query from your queue to submit.'
                : 'Awaiting response from Bank Operations. Submission unlocks once resolved.'}
            </p>
          </div>
        </div>
      )}

      {validationError && (
        <div className="px-4 py-2.5 bg-rose-50/70 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-center justify-between gap-2">
          <span className="font-medium">{validationError}</span>
          <button
            type="button"
            onClick={() => setValidationError(null)}
            className="text-rose-500 hover:text-rose-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 3. UNIFIED WORKSPACE FORM SHEET (Matches ApplicationDetailView flat workspace card) */}
      <form
        id="submit-valuation-form"
        onSubmit={handleSubmit}
        className="bg-white rounded-xl border border-slate-200/80 divide-y divide-slate-100"
      >
        {/* Valuation Figures */}
        <section className="px-5 py-5 space-y-4">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-sm font-semibold text-slate-900">Valuation Figures</h2>
            {assessedBaseRate > 0 && (
              <span className="text-xs font-mono tabular-nums text-slate-500">
                Base rate:{' '}
                <strong className="font-semibold text-slate-900">
                  ₹{assessedBaseRate.toLocaleString('en-IN')} / sq.ft
                </strong>
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                Fair Market Value (FMV) <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                required
                min={1}
                value={fmv || ''}
                onChange={(e) => handleFmvChange(Number(e.target.value))}
                placeholder="e.g. 18000000"
                className={`${inputClass} font-mono font-semibold tabular-nums`}
              />
              <span className="text-[11px] font-mono tabular-nums text-slate-400 mt-1 block">
                {formatInr(fmv)}
              </span>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                Realizable Value (RV) <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                required
                min={1}
                value={realizable || ''}
                onChange={(e) => {
                  setRvManuallyEdited(true);
                  setRealizable(Number(e.target.value));
                }}
                placeholder="90% of FMV"
                className={`${inputClass} font-mono font-medium tabular-nums`}
              />
              <span className="text-[11px] font-mono tabular-nums text-slate-400 mt-1 block">
                {formatInr(realizable)}
              </span>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                Distress Value <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                required
                min={1}
                value={distress || ''}
                onChange={(e) => {
                  setDistressManuallyEdited(true);
                  setDistress(Number(e.target.value));
                }}
                placeholder="80% of FMV"
                className={`${inputClass} font-mono font-medium tabular-nums`}
              />
              <span className="text-[11px] font-mono tabular-nums text-slate-400 mt-1 block">
                {formatInr(distress)}
              </span>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                Govt Guidance Value (₹)
              </label>
              <input
                type="number"
                min={0}
                value={guidanceValue}
                onChange={(e) => setGuidanceValue(Number(e.target.value))}
                placeholder="Circle value"
                className={`${inputClass} font-mono font-medium tabular-nums`}
              />
              <span className="text-[11px] font-mono tabular-nums text-slate-400 mt-1 block">
                {formatInr(guidanceValue)}
              </span>
            </div>
          </div>
        </section>

        {/* Property & Inspection */}
        <section className="px-5 py-5 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900">Property &amp; Inspection</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                Built-Up Area (sq.ft) <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                required
                min={1}
                value={builtUpAreaSqFt || ''}
                onChange={(e) => setBuiltUpAreaSqFt(Number(e.target.value))}
                className={`${inputClass} font-mono tabular-nums`}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                Carpet Area (sq.ft) <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                required
                min={1}
                value={carpetAreaSqFt || ''}
                onChange={(e) => setCarpetAreaSqFt(Number(e.target.value))}
                className={`${inputClass} font-mono tabular-nums`}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                Plot / Land Area (sq.ft)
              </label>
              <input
                type="number"
                min={0}
                value={landAreaSqFt}
                onChange={(e) => setLandAreaSqFt(Number(e.target.value))}
                className={`${inputClass} font-mono tabular-nums`}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                Construction Stage
              </label>
              <select
                value={constructionStage}
                onChange={(e) => setConstructionStage(e.target.value)}
                className={`${inputClass} cursor-pointer`}
              >
                {CONSTRUCTION_STAGES.map((stage) => (
                  <option key={stage} value={stage}>
                    {stage}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                Structure Age (Years)
              </label>
              <input
                type="number"
                min={0}
                max={150}
                value={ageOfBuildingYears}
                onChange={(e) => setAgeOfBuildingYears(Number(e.target.value))}
                className={`${inputClass} font-mono tabular-nums`}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                Site Inspection Date <span className="text-rose-500">*</span>
              </label>
              <input
                type="date"
                required
                value={siteVisitDate}
                onChange={(e) => setSiteVisitDate(e.target.value)}
                className={`${inputClass} font-mono tabular-nums`}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                Marketability
              </label>
              <select
                value={marketability}
                onChange={(e) => setMarketability(e.target.value as 'High' | 'Good' | 'Fair' | 'Poor')}
                className={`${inputClass} cursor-pointer`}
              >
                <option value="High">High</option>
                <option value="Good">Good</option>
                <option value="Fair">Fair</option>
                <option value="Poor">Poor</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                Distance from Branch (KM) <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                required
                min={0}
                max={500}
                value={actualDistanceKm}
                onChange={(e) => setActualDistanceKm(Number(e.target.value))}
                className={`${inputClass} font-mono tabular-nums`}
              />
              <span
                className={`text-[11px] font-mono tabular-nums mt-1 block ${
                  isOutstation ? 'text-amber-700 font-medium' : 'text-slate-400'
                }`}
              >
                {isOutstation
                  ? `Exceeds ${serviceGeoLimit} KM · +${formatInr(calculatedOutstationCharge)}`
                  : `Within ${serviceGeoLimit} KM limit`}
              </span>
            </div>
          </div>
        </section>

        {/* Compliance & Remarks */}
        <section className="px-5 py-5 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900">Compliance &amp; Remarks</h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                Risk of Demolition
              </label>
              <select
                value={riskOfDemolition}
                onChange={(e) => setRiskOfDemolition(e.target.value)}
                className={`${inputClass} cursor-pointer`}
              >
                <option value="Low / None">Low / None</option>
                <option value="Moderate">Moderate</option>
                <option value="High">High</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                Setback &amp; Byelaw Status
              </label>
              <select
                value={setbackViolation}
                onChange={(e) => setSetbackViolation(e.target.value)}
                className={`${inputClass} cursor-pointer`}
              >
                <option value="No Violation - Within Permissible Byelaws">
                  Within Permissible Byelaws
                </option>
                <option value="Minor Deviation Noted">Minor Deviation Noted</option>
                <option value="Major Structural Violation">Major Structural Violation</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                Demolition Value (₹)
              </label>
              <input
                type="number"
                min={0}
                value={demolitionValue}
                onChange={(e) => setDemolitionValue(Number(e.target.value))}
                className={`${inputClass} font-mono tabular-nums`}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs text-slate-700">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={boundariesMatch}
                onChange={(e) => setBoundariesMatch(e.target.checked)}
                className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <span>Physical boundaries match registered deed</span>
            </label>

            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={violationsNoted}
                onChange={(e) => setViolationsNoted(e.target.checked)}
                className="rounded border-slate-300 text-rose-600 focus:ring-rose-500"
              />
              <span>Deviation or violation noted on site</span>
            </label>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">
              Inspection &amp; Valuation Remarks <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={2}
              required
              value={valuerRemarks}
              onChange={(e) => setValuerRemarks(e.target.value)}
              placeholder="Summarize physical verification, structural condition, compliance, and valuation basis..."
              className={inputClass}
            />
          </div>
        </section>

        {/* Report Document & Site Photos */}
        <section className="px-5 py-5 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900">Report &amp; Site Photographs</h2>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
            <div className="lg:col-span-8">
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                Valuation Report PDF <span className="text-rose-500">*</span>
              </label>
              <div className="flex items-center gap-2">
                <div className="flex-1 flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-3 py-2 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/15">
                  <FileCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <input
                    type="text"
                    required
                    value={reportFileName}
                    onChange={(e) => setReportFileName(e.target.value)}
                    className="bg-transparent w-full text-xs font-mono text-slate-800 focus:outline-hidden"
                  />
                </div>
                <input
                  ref={pdfInputRef}
                  type="file"
                  accept=".pdf,application/pdf"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      setReportFileName(file.name);
                    }
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  onClick={() => pdfInputRef.current?.click()}
                  className="px-3 py-2 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                >
                  <Upload className="w-3.5 h-3.5 text-slate-400" />
                  <span>Choose PDF</span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-4 flex items-center justify-between lg:justify-end gap-3 pb-0.5">
              <span className="text-xs text-slate-500 tabular-nums">
                {photos.length === 0 ? 'No photos attached' : `${photos.length} photo${photos.length > 1 ? 's' : ''} attached`}
              </span>
              <input
                ref={photoInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={handlePhotoUpload}
              />
              <button
                type="button"
                onClick={() => photoInputRef.current?.click()}
                className="px-3 py-2 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <Camera className="w-3.5 h-3.5 text-slate-400" />
                <span>Upload Photos</span>
              </button>
            </div>
          </div>

          {photos.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
              {photos.map((photo, idx) => (
                <div
                  key={idx}
                  className="border border-slate-200/80 rounded-lg overflow-hidden bg-white"
                >
                  <div className="relative aspect-4/3 bg-slate-100">
                    <img
                      src={photo.url}
                      alt={photo.caption}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setPhotos((prev) => prev.filter((_, i) => i !== idx))}
                      className="absolute top-1.5 right-1.5 p-1 rounded-full bg-slate-900/75 text-white hover:bg-slate-900 cursor-pointer"
                      title="Remove photo"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                  <div className="p-2 space-y-1.5">
                    <select
                      value={photo.tag}
                      onChange={(e) =>
                        setPhotos((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, tag: e.target.value } : item))
                        )
                      }
                      className="w-full bg-white border border-slate-200 rounded px-2 py-1 text-[11px] text-slate-700 focus:outline-hidden"
                    >
                      {PHOTO_TAGS.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={photo.caption}
                      onChange={(e) =>
                        setPhotos((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, caption: e.target.value } : item))
                        )
                      }
                      placeholder="Photo caption"
                      className="w-full bg-white border border-slate-200 rounded px-2 py-1 text-[11px] text-slate-800 focus:outline-hidden"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Integrated Action Footer */}
        <div className="px-5 py-3.5 bg-slate-50/60 rounded-b-xl flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-slate-500">
            Agency: <strong className="font-medium text-slate-700">{agencyLabel}</strong>
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onBack}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg cursor-pointer transition-colors whitespace-nowrap shrink-0"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!!blockingQuery}
              className={`px-4 py-2 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                blockingQuery
                  ? 'bg-slate-200 text-slate-400 border border-slate-300 cursor-not-allowed'
                  : isReopenedCase
                  ? 'bg-amber-600 hover:bg-amber-700 text-white cursor-pointer'
                  : 'bg-blue-600 hover:bg-blue-700 text-white cursor-pointer'
              }`}
            >
              {blockingQuery ? (
                <Lock className="w-3.5 h-3.5" />
              ) : isReopenedCase ? (
                <RotateCcw className="w-3.5 h-3.5" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5" />
              )}
              <span>
                {blockingQuery
                  ? 'Submission Blocked'
                  : isReopenedCase
                  ? `Submit Revised (${targetVersionLabel})`
                  : 'Submit Valuation Report'}
              </span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
