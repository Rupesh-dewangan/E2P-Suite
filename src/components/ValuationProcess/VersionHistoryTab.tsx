import React, { useState, useMemo } from 'react';
import {
  Layers,
  GitCompare,
  CheckCircle2,
  Clock,
  RotateCcw,
  FileText,
  Download,
  AlertTriangle,
  ArrowRight,
  TrendingUp,
  TrendingDown,
  Lock,
  User,
  Building2,
  Calendar,
  Hash,
  Sparkles,
  ChevronRight,
  History,
  ShieldCheck,
  PauseCircle,
  PlayCircle,
  StopCircle,
} from 'lucide-react';
import {
  ValuationApplication,
  ReportVersion,
  RequestReopenHistory,
  SlaEventHistory,
  ApplicationDocument,
} from '../../types';
import { getVersionLabelForCycle } from '../../data/reopenVersioningData';

interface VersionHistoryTabProps {
  application: ValuationApplication;
  reportVersions: ReportVersion[];
  reopenHistory: RequestReopenHistory[];
  slaEvents: SlaEventHistory[];
  onPreviewDoc?: (doc: ApplicationDocument) => void;
  onOpenReopenModal?: () => void;
  canReopen?: boolean;
}

export const VersionHistoryTab: React.FC<VersionHistoryTabProps> = ({
  application,
  reportVersions,
  reopenHistory,
  slaEvents,
  onPreviewDoc,
  onOpenReopenModal,
  canReopen = true,
}) => {
  // Sort versions by cycle/version descending or ascending
  const sortedVersionsAsc = useMemo(() => {
    return [...reportVersions].sort((a, b) => (a.versionNumber || a.cycleNumber) - (b.versionNumber || b.cycleNumber));
  }, [reportVersions]);

  const sortedVersionsDesc = useMemo(() => {
    return [...reportVersions].sort((a, b) => (b.versionNumber || b.cycleNumber) - (a.versionNumber || a.cycleNumber));
  }, [reportVersions]);

  // Comparator states: Select two versions to compare side-by-side
  const [comparatorVersionAId, setComparatorVersionAId] = useState<string>(() => {
    if (sortedVersionsAsc.length >= 2) return sortedVersionsAsc[0].id;
    return sortedVersionsAsc[0]?.id || '';
  });

  const [comparatorVersionBId, setComparatorVersionBId] = useState<string>(() => {
    if (sortedVersionsAsc.length >= 2) return sortedVersionsAsc[sortedVersionsAsc.length - 1].id;
    return sortedVersionsAsc[0]?.id || '';
  });

  // Keep comparator selections sane when versions update
  const versionA = useMemo(() => {
    return sortedVersionsAsc.find((v) => v.id === comparatorVersionAId) || sortedVersionsAsc[0];
  }, [sortedVersionsAsc, comparatorVersionAId]);

  const versionB = useMemo(() => {
    return (
      sortedVersionsAsc.find((v) => v.id === comparatorVersionBId) ||
      sortedVersionsAsc[sortedVersionsAsc.length - 1] ||
      sortedVersionsAsc[0]
    );
  }, [sortedVersionsAsc, comparatorVersionBId]);

  // Active Cycle & Version computation
  const activeCycle = application.cycleNumber || 1;
  const currentVersionLabel = application.currentReportVersion || getVersionLabelForCycle(activeCycle);
  const isFinalAccepted = application.isPermanentlyClosed || application.currentStage === 'ACCEPTED';

  // Format currency in Indian format
  const formatInr = (val?: number) => {
    if (val === undefined || val === null || isNaN(val)) return '—';
    return `₹${val.toLocaleString('en-IN')}`;
  };

  // Delta calculation helper
  const calcDelta = (base?: number, curr?: number) => {
    if (base === undefined || curr === undefined || isNaN(base) || isNaN(curr)) {
      return { diff: 0, pct: 0, formattedDiff: '—', isPositive: false, isZero: true };
    }
    const diff = curr - base;
    const pct = base > 0 ? (diff / base) * 100 : 0;
    return {
      diff,
      pct,
      formattedDiff: `${diff > 0 ? '+' : ''}${formatInr(diff)}`,
      formattedPct: `${pct > 0 ? '+' : ''}${pct.toFixed(2)}%`,
      isPositive: diff > 0,
      isZero: diff === 0,
    };
  };

  const fmvDelta = calcDelta(versionA?.fairMarketValue, versionB?.fairMarketValue);
  const rvDelta = calcDelta(versionA?.realizableValue, versionB?.realizableValue);
  const rateDelta = calcDelta(versionA?.ratePerSqFt, versionB?.ratePerSqFt);

  return (
    <div className="p-4 space-y-4">
      {/* 1. COMPACT CYCLE & VERSION STRIP */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 flex-wrap text-xs">
          <span className="font-bold text-slate-900">Cycle &amp; Version History</span>
          <span className="px-2 py-0.5 rounded-md font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
            Cycle {activeCycle}
          </span>
          <span className="px-2 py-0.5 rounded-md font-semibold font-mono bg-emerald-50 text-emerald-700 border border-emerald-200">
            {currentVersionLabel}
          </span>
          <span className="text-slate-500">
            · {sortedVersionsAsc.length} {sortedVersionsAsc.length === 1 ? 'version' : 'versions'} archived
          </span>
          {isFinalAccepted ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-semibold bg-slate-200/70 text-slate-700">
              <Lock className="w-3 h-3 text-slate-600" />
              <span>Final Acceptance · Locked</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-semibold bg-amber-50 text-amber-800 border border-amber-200">
              <Clock className="w-3 h-3" />
              <span>{application.status || 'Report Resubmitted'}</span>
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {canReopen && !isFinalAccepted && (
            <button
              type="button"
              onClick={onOpenReopenModal}
              className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reopen Request</span>
            </button>
          )}
          {isFinalAccepted && (
            <div className="px-2.5 py-1 bg-white border border-slate-200 rounded-lg text-[11px] text-slate-600 flex items-center gap-1.5">
              <Lock className="w-3 h-3 text-amber-600" />
              <span>Closed · Reopening Disabled</span>
            </div>
          )}
        </div>
      </div>

      {/* 2. TABLE OF REPORT VERSIONS (Database Table: Report_Version) */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs">
        <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-indigo-600" />
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
              Report Versions Master Record (Report_Version Table)
            </h4>
          </div>
          <div className="text-[11px] text-slate-500 font-medium">
            Rule: Never overwrite previously submitted reports
          </div>
        </div>

        {sortedVersionsDesc.length === 0 ? (
          <div className="p-8 text-center space-y-2">
            <Layers className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-xs font-semibold text-slate-700">No report versions recorded yet</p>
            <p className="text-[11px] text-slate-500 max-w-md mx-auto">
              When the valuation agency submits appraisal reports, original and revised versions will appear here
              with version identifiers (V1, V2, etc.) and audit statuses.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50/70 border-b border-slate-200 text-slate-600 font-bold uppercase text-[10px] tracking-wider">
                  <th className="py-2.5 px-3">Request ID</th>
                  <th className="py-2.5 px-3">Cycle</th>
                  <th className="py-2.5 px-3">Report Version</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 text-right">Fair Market Value (₹)</th>
                  <th className="py-2.5 px-3 text-right">Realizable Value (₹)</th>
                  <th className="py-2.5 px-3">Submitted By / Agency</th>
                  <th className="py-2.5 px-3">Submission Date</th>
                  <th className="py-2.5 px-3">Reopen Reason</th>
                  <th className="py-2.5 px-3 text-center">Action / PDF</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sortedVersionsDesc.map((ver) => {
                  const isSuperseded = ver.status === 'Superseded';
                  const isAccepted = ver.status === 'Accepted';
                  const isUnderReview = ver.status === 'Under Review';

                  return (
                    <tr
                      key={ver.id}
                      className={`hover:bg-slate-50/80 transition-colors ${
                        isAccepted
                          ? 'bg-emerald-50/20'
                          : isUnderReview
                          ? 'bg-amber-50/20'
                          : 'opacity-85'
                      }`}
                    >
                      <td className="py-3 px-3 font-mono font-bold text-slate-900 text-[11px]">
                        {ver.requestId || application.id}
                      </td>

                      <td className="py-3 px-3 font-semibold text-slate-700">
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-800 border border-slate-200">
                          Cycle {ver.cycleNumber}
                        </span>
                      </td>

                      <td className="py-3 px-3">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-md font-bold font-mono text-[11px] ${
                              isAccepted
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                : isUnderReview
                                ? 'bg-indigo-100 text-indigo-800 border border-indigo-300'
                                : 'bg-slate-100 text-slate-600 border border-slate-200 line-through decoration-slate-400'
                            }`}
                          >
                            {ver.versionLabel || `V${ver.versionNumber}`}
                          </span>
                          {ver.versionNumber > 1 && (
                            <span className="text-[10px] text-amber-700 font-bold bg-amber-50 px-1 rounded border border-amber-200">
                              Revision
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-3 px-3">
                        {isAccepted ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            <span>Accepted</span>
                          </span>
                        ) : isUnderReview ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-800 border border-indigo-200">
                            <Clock className="w-3 h-3 text-indigo-600" />
                            <span>Under Review</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200">
                            <span>Superseded</span>
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-3 text-right font-bold font-mono text-slate-900">
                        {formatInr(ver.fairMarketValue)}
                      </td>

                      <td className="py-3 px-3 text-right font-semibold font-mono text-slate-700">
                        {formatInr(ver.realizableValue)}
                      </td>

                      <td className="py-3 px-3">
                        <div className="font-semibold text-slate-800 text-[11px]">{ver.submittedBy}</div>
                        <div className="text-[10px] text-slate-500 truncate max-w-xs">{ver.agencyName}</div>
                      </td>

                      <td className="py-3 px-3 text-[11px] text-slate-600 whitespace-nowrap">
                        {ver.submittedAt}
                      </td>

                      <td className="py-3 px-3 text-[11px] max-w-xs">
                        {ver.reopenId ? (
                          <div className="space-y-0.5">
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold font-mono text-amber-800 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">
                              <RotateCcw className="w-2.5 h-2.5" />
                              <span>{ver.reopenId}</span>
                            </span>
                            {reopenHistory.find((r) => r.reopenId === ver.reopenId) && (
                              <p className="text-[10px] text-slate-600 line-clamp-1 italic">
                                {reopenHistory.find((r) => r.reopenId === ver.reopenId)?.reasonCategory}
                              </p>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400 italic">Initial Submission</span>
                        )}
                      </td>

                      <td className="py-3 px-3 text-center whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => {
                            if (onPreviewDoc) {
                              onPreviewDoc({
                                id: ver.reportDocumentId || `DOC-${ver.id}`,
                                title: `Valuation Report (${ver.versionLabel}) - ${ver.agencyName || 'Agency'}`,
                                category: 'Valuation Report',
                                fileName: ver.reportFileName || `Valuation_Report_${ver.versionLabel}.pdf`,
                                fileSize: '3.4 MB',
                                fileType: 'PDF',
                                uploadedBy: ver.submittedBy,
                                uploadedRole: ver.submittedRole,
                                uploadedAt: ver.submittedAt,
                                verificationStatus: 'Verified',
                                verifiedBy: ver.submittedBy,
                                verifiedAt: ver.submittedAt,
                                isSharedWithVendor: true,
                              });
                            }
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-md border border-indigo-200 transition-colors cursor-pointer"
                        >
                          <FileText className="w-3 h-3" />
                          <span>View {ver.versionLabel} PDF</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 3. SIDE-BY-SIDE INTERACTIVE VERSION COMPARATOR */}
      {sortedVersionsAsc.length >= 2 && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs">
          <div className="px-4 py-3 bg-gradient-to-r from-indigo-50/80 via-white to-purple-50/80 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <GitCompare className="w-4 h-4 text-indigo-600" />
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Interactive Side-by-Side Version Comparator
              </h4>
            </div>

            <div className="flex items-center gap-2 flex-wrap text-xs">
              <div className="flex items-center gap-1.5">
                <span className="font-semibold text-slate-600 text-[11px]">Compare:</span>
                <select
                  value={versionA?.id || ''}
                  onChange={(e) => setComparatorVersionAId(e.target.value)}
                  className="bg-white border border-slate-300 rounded-lg px-2 py-1 text-xs font-bold text-slate-800 shadow-2xs focus:border-indigo-500"
                >
                  {sortedVersionsAsc.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.versionLabel} (Cycle {v.cycleNumber} • {formatInr(v.fairMarketValue)})
                    </option>
                  ))}
                </select>
              </div>

              <ArrowRight className="w-3.5 h-3.5 text-slate-400" />

              <div className="flex items-center gap-1.5">
                <span className="font-semibold text-slate-600 text-[11px]">With:</span>
                <select
                  value={versionB?.id || ''}
                  onChange={(e) => setComparatorVersionBId(e.target.value)}
                  className="bg-white border border-slate-300 rounded-lg px-2 py-1 text-xs font-bold text-slate-800 shadow-2xs focus:border-indigo-500"
                >
                  {sortedVersionsAsc.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.versionLabel} (Cycle {v.cycleNumber} • {formatInr(v.fairMarketValue)})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="p-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* VERSION A CARD */}
              <div className="bg-slate-50/70 border border-slate-200 rounded-xl p-4 space-y-3.5 shadow-2xs">
                <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                  <div className="flex items-center gap-2">
                    <span className="w-7 h-7 rounded-lg bg-slate-200 text-slate-800 font-bold font-mono text-xs flex items-center justify-center">
                      {versionA?.versionLabel || 'V1'}
                    </span>
                    <div>
                      <h5 className="text-xs font-bold text-slate-900">
                        Base Version · Cycle {versionA?.cycleNumber}
                      </h5>
                      <span className="text-[10px] text-slate-500">
                        Status: <strong className="text-slate-700">{versionA?.status}</strong>
                      </span>
                    </div>
                  </div>

                  <span className="text-[10px] font-mono text-slate-500 bg-white px-2 py-0.5 rounded border border-slate-200">
                    {versionA?.submittedAt}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="bg-white p-2.5 rounded-lg border border-slate-200 space-y-0.5">
                    <div className="text-[10px] text-slate-500 font-semibold uppercase">Fair Market Value</div>
                    <div className="text-sm font-bold font-mono text-slate-900">
                      {formatInr(versionA?.fairMarketValue)}
                    </div>
                  </div>

                  <div className="bg-white p-2.5 rounded-lg border border-slate-200 space-y-0.5">
                    <div className="text-[10px] text-slate-500 font-semibold uppercase">Realizable Value</div>
                    <div className="text-sm font-bold font-mono text-slate-800">
                      {formatInr(versionA?.realizableValue)}
                    </div>
                  </div>

                  <div className="bg-white p-2.5 rounded-lg border border-slate-200 space-y-0.5">
                    <div className="text-[10px] text-slate-500 font-semibold uppercase">Distress Value</div>
                    <div className="text-xs font-bold font-mono text-slate-700">
                      {formatInr(versionA?.distressValue)}
                    </div>
                  </div>

                  <div className="bg-white p-2.5 rounded-lg border border-slate-200 space-y-0.5">
                    <div className="text-[10px] text-slate-500 font-semibold uppercase">Rate / Sq.Ft</div>
                    <div className="text-xs font-bold font-mono text-slate-700">
                      {versionA?.ratePerSqFt ? `₹${versionA.ratePerSqFt.toLocaleString('en-IN')}` : '—'}
                    </div>
                  </div>
                </div>

                <div className="space-y-1 text-xs">
                  <div className="text-[10px] font-bold text-slate-500 uppercase">Valuer Remarks</div>
                  <p className="text-[11px] text-slate-700 bg-white p-2.5 rounded-lg border border-slate-200 leading-relaxed italic">
                    "{versionA?.valuationAssessment?.remarks || 'Original assessment based on standard baseline inspection.'}"
                  </p>
                </div>

                <div className="text-[11px] text-slate-600 flex items-center justify-between pt-1">
                  <span>Valuer: <strong>{versionA?.submittedBy}</strong></span>
                  <span className="truncate max-w-[150px]">{versionA?.agencyName}</span>
                </div>
              </div>

              {/* VERSION B CARD */}
              <div className="bg-indigo-50/40 border-2 border-indigo-200 rounded-xl p-4 space-y-3.5 shadow-2xs">
                <div className="flex items-center justify-between pb-2 border-b border-indigo-100">
                  <div className="flex items-center gap-2">
                    <span className="w-7 h-7 rounded-lg bg-indigo-600 text-white font-bold font-mono text-xs flex items-center justify-center shadow-xs">
                      {versionB?.versionLabel || 'V2'}
                    </span>
                    <div>
                      <h5 className="text-xs font-bold text-indigo-950">
                        Comparison Target · Cycle {versionB?.cycleNumber}
                      </h5>
                      <span className="text-[10px] text-indigo-700">
                        Status: <strong className="text-indigo-900">{versionB?.status}</strong>
                      </span>
                    </div>
                  </div>

                  <span className="text-[10px] font-mono text-indigo-800 bg-white px-2 py-0.5 rounded border border-indigo-200">
                    {versionB?.submittedAt}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="bg-white p-2.5 rounded-lg border border-indigo-100 space-y-0.5">
                    <div className="flex items-center justify-between text-[10px] text-slate-500 font-semibold uppercase">
                      <span>Fair Market Value</span>
                      {!fmvDelta.isZero && (
                        <span
                          className={`text-[9px] font-bold px-1.5 py-0.2 rounded ${
                            fmvDelta.isPositive
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {fmvDelta.formattedPct}
                        </span>
                      )}
                    </div>
                    <div className="text-sm font-bold font-mono text-indigo-900">
                      {formatInr(versionB?.fairMarketValue)}
                    </div>
                    {!fmvDelta.isZero && (
                      <div className="text-[10px] font-semibold text-slate-500 font-mono">
                        Δ {fmvDelta.formattedDiff}
                      </div>
                    )}
                  </div>

                  <div className="bg-white p-2.5 rounded-lg border border-indigo-100 space-y-0.5">
                    <div className="flex items-center justify-between text-[10px] text-slate-500 font-semibold uppercase">
                      <span>Realizable Value</span>
                      {!rvDelta.isZero && (
                        <span
                          className={`text-[9px] font-bold px-1.5 py-0.2 rounded ${
                            rvDelta.isPositive
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {rvDelta.formattedPct}
                        </span>
                      )}
                    </div>
                    <div className="text-sm font-bold font-mono text-slate-800">
                      {formatInr(versionB?.realizableValue)}
                    </div>
                    {!rvDelta.isZero && (
                      <div className="text-[10px] font-semibold text-slate-500 font-mono">
                        Δ {rvDelta.formattedDiff}
                      </div>
                    )}
                  </div>

                  <div className="bg-white p-2.5 rounded-lg border border-indigo-100 space-y-0.5">
                    <div className="text-[10px] text-slate-500 font-semibold uppercase">Distress Value</div>
                    <div className="text-xs font-bold font-mono text-slate-700">
                      {formatInr(versionB?.distressValue)}
                    </div>
                  </div>

                  <div className="bg-white p-2.5 rounded-lg border border-indigo-100 space-y-0.5">
                    <div className="text-[10px] text-slate-500 font-semibold uppercase">Rate / Sq.Ft</div>
                    <div className="text-xs font-bold font-mono text-slate-700">
                      {versionB?.ratePerSqFt ? `₹${versionB.ratePerSqFt.toLocaleString('en-IN')}` : '—'}
                    </div>
                  </div>
                </div>

                <div className="space-y-1 text-xs">
                  <div className="text-[10px] font-bold text-indigo-900 uppercase">Revised Valuer Remarks</div>
                  <p className="text-[11px] text-slate-800 bg-white p-2.5 rounded-lg border border-indigo-100 leading-relaxed italic">
                    "{versionB?.valuationAssessment?.remarks || 'Revised assessment post bank queries and site re-examination.'}"
                  </p>
                </div>

                <div className="text-[11px] text-slate-600 flex items-center justify-between pt-1">
                  <span>Valuer: <strong>{versionB?.submittedBy}</strong></span>
                  <span className="truncate max-w-[150px]">{versionB?.agencyName}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4. REOPEN HISTORY & SLA AUDIT TRAIL (Database Tables: Request_Reopen_History & SLA_Event_History) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Table: Request_Reopen_History */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs">
          <div className="px-4 py-3 bg-amber-50/70 border-b border-amber-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <RotateCcw className="w-4 h-4 text-amber-700" />
              <h4 className="text-xs font-bold text-amber-950 uppercase tracking-wider">
                Reopening Events Audit (Request_Reopen_History)
              </h4>
            </div>
            <span className="text-[10px] font-bold bg-amber-100 text-amber-900 px-2 py-0.5 rounded border border-amber-300">
              {reopenHistory.length} {reopenHistory.length === 1 ? 'event' : 'events'}
            </span>
          </div>

          {reopenHistory.length === 0 ? (
            <div className="p-6 text-center text-slate-500 text-xs">
              No reopening events logged for this request yet. Mandate has progressed without rework.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {reopenHistory.map((reopen) => (
                <div key={reopen.id} className="p-4 space-y-2 hover:bg-amber-50/20 transition-colors">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-xs text-amber-900 bg-amber-100 px-2 py-0.5 rounded border border-amber-200">
                        {reopen.reopenId}
                      </span>
                      <span className="text-[10px] font-bold text-indigo-800 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                        Cycle {reopen.cycleNumber} Trigger
                      </span>
                    </div>
                    <span className="text-[10px] text-slate-500 font-mono">{reopen.reopenedAt}</span>
                  </div>

                  <div className="text-xs font-bold text-slate-900">
                    Reason: <span className="text-amber-800 font-semibold">{reopen.reasonCategory}</span>
                  </div>

                  <p className="text-xs text-slate-700 bg-slate-50 p-2.5 rounded-lg border border-slate-200 italic leading-relaxed">
                    "{reopen.remarks}"
                  </p>

                  <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                    <span>
                      Reopened by: <strong className="text-slate-800">{reopen.reopenedByName}</strong> ({reopen.reopenedByRole})
                    </span>
                    <span>
                      Previous Version: <strong className="font-mono text-slate-800">{reopen.previousReportVersion}</strong>
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Table: SLA_Event_History */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs">
          <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-blue-600" />
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                SLA State Engine Timeline (SLA_Event_History)
              </h4>
            </div>
            <span className="text-[10px] font-bold bg-slate-200 text-slate-800 px-2 py-0.5 rounded">
              {slaEvents.length} events
            </span>
          </div>

          {slaEvents.length === 0 ? (
            <div className="p-6 text-center text-slate-500 text-xs">
              No SLA transitions recorded yet.
            </div>
          ) : (
            <div className="p-4 space-y-3">
              {slaEvents.map((evt, idx) => {
                const isStart = evt.eventType === 'START';
                const isPause = evt.eventType === 'PAUSE';
                const isResume = evt.eventType === 'RESUME';
                const isStop = evt.eventType === 'STOP';

                return (
                  <div key={evt.id || idx} className="flex items-start gap-3 text-xs">
                    <div className="mt-0.5 shrink-0">
                      {isStart && (
                        <div className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
                          <PlayCircle className="w-3.5 h-3.5" />
                        </div>
                      )}
                      {isPause && (
                        <div className="w-6 h-6 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center font-bold">
                          <PauseCircle className="w-3.5 h-3.5" />
                        </div>
                      )}
                      {isResume && (
                        <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
                          <PlayCircle className="w-3.5 h-3.5" />
                        </div>
                      )}
                      {isStop && (
                        <div className="w-6 h-6 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center font-bold">
                          <StopCircle className="w-3.5 h-3.5" />
                        </div>
                      )}
                    </div>

                    <div className="flex-1 min-w-0 bg-slate-50 p-2.5 rounded-lg border border-slate-200 space-y-1">
                      <div className="flex items-center justify-between gap-1 flex-wrap">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`font-bold uppercase text-[10px] px-1.5 py-0.2 rounded ${
                              isStart
                                ? 'bg-emerald-100 text-emerald-800'
                                : isPause
                                ? 'bg-amber-100 text-amber-800'
                                : isResume
                                ? 'bg-blue-100 text-blue-800'
                                : 'bg-purple-100 text-purple-800'
                            }`}
                          >
                            {evt.eventType}
                          </span>
                          <span className="font-semibold text-slate-800">
                            Cycle {evt.cycleNumber}
                          </span>
                        </div>
                        <span className="text-[10px] text-slate-500 font-mono">{evt.timestamp}</span>
                      </div>

                      <p className="text-[11px] text-slate-700 leading-relaxed">{evt.remarks}</p>

                      <div className="text-[10px] text-slate-500 flex items-center justify-between pt-0.5">
                        <span>Actor: <strong>{evt.actorName}</strong> ({evt.actorRole})</span>
                        {evt.remainingTargetHours !== undefined && (
                          <span className="font-mono">Remaining: {evt.remainingTargetHours}h</span>
                        )}
                        {evt.durationMinutesElapsed !== undefined && (
                          <span className="font-mono">Elapsed: {Math.round(evt.durationMinutesElapsed / 60)}h</span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
