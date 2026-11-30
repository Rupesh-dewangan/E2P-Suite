import React, { useState } from 'react';
import {
  X,
  Route,
  Clock,
  MessageSquare,
  ArrowRight,
  ShieldCheck,
  Scale,
  Printer,
  Copy,
  Check,
  FileText,
} from 'lucide-react';
import { ValuationApplication, VendorAssignment, CollateralEntry } from '../../types';
import {
  buildAssignmentJourney,
  AssignmentJourneySummary,
  getRequestTypeCode,
  getRequestTypeBadge,
} from '../../utils/statusHelpers';

interface AgencyRequestJourneyModalProps {
  isOpen: boolean;
  onClose: () => void;
  assignment: VendorAssignment | null;
  application: ValuationApplication | null;
  collateral?: CollateralEntry | null;
  onViewReport?: (vendor: VendorAssignment) => void;
  onOpenQuery?: (vendorId?: string, collateralId?: string) => void;
  isBankUser?: boolean;
}

export const AgencyRequestJourneyModal: React.FC<AgencyRequestJourneyModalProps> = ({
  isOpen,
  onClose,
  assignment,
  application,
  collateral,
  onViewReport,
  onOpenQuery,
}) => {
  const [copiedId, setCopiedId] = useState(false);

  if (!isOpen || !assignment || !application) return null;

  const journey: AssignmentJourneySummary = buildAssignmentJourney(
    assignment,
    application,
    collateral
  );

  const reqId = journey.requestId;
  const colObj =
    collateral ||
    application.collateralsList?.find((c) => c.collateralId === assignment.collateralId) ||
    application.collateral;

  const typeCode = getRequestTypeCode(application, assignment, application.id);
  const typeBadge = getRequestTypeBadge(typeCode);
  const completedStages = journey.milestones.filter((m) => m.status === 'COMPLETED').length;

  const handleCopyRequestId = () => {
    navigator.clipboard.writeText(reqId);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 2000);
  };

  const handlePrintJourney = () => {
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    const printDoc = iframe.contentWindow?.document;
    if (!printDoc) return;

    printDoc.open();
    printDoc.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Agency Request Journey Audit - ${reqId}</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; padding: 28px; color: #0f172a; line-height: 1.5; font-size: 13px; }
            .header { display: flex; justify-content: space-between; border-bottom: 2px solid #0284c7; padding-bottom: 12px; margin-bottom: 20px; }
            .badge { display: inline-block; padding: 3px 8px; border-radius: 4px; font-weight: bold; font-size: 11px; background: #f0fdf4; color: #166534; border: 1px solid #bbf7d0; }
            .req-id { font-size: 18px; font-weight: 800; color: #0369a1; font-family: monospace; }
            .meta-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 24px; }
            .meta-card { border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px; background: #f8fafc; }
            .meta-label { font-size: 10px; text-transform: uppercase; color: #64748b; font-weight: bold; }
            .meta-val { font-size: 12px; font-weight: 700; color: #0f172a; margin-top: 2px; }
            .timeline { margin-top: 20px; border-left: 2px solid #cbd5e1; margin-left: 12px; padding-left: 20px; }
            .step { margin-bottom: 18px; position: relative; }
            .dot { position: absolute; left: -27px; top: 2px; width: 12px; height: 12px; border-radius: 50%; background: #0284c7; border: 2px solid #fff; }
            .step-title { font-weight: 800; font-size: 13px; color: #0f172a; }
            .step-meta { font-size: 11px; color: #64748b; margin-top: 2px; }
            .step-desc { font-size: 12px; color: #334155; margin-top: 4px; background: #fff; padding: 6px 10px; border-radius: 6px; border: 1px solid #f1f5f9; }
            .footer { margin-top: 36px; border-top: 1px dashed #cbd5e1; padding-top: 12px; font-size: 11px; color: #64748b; text-align: center; }
          </style>
        </head>
        <body>
          <div class="header">
            <div>
              <div class="req-id">Unique Request ID: ${reqId}</div>
              <div style="font-size: 13px; color: #475569; margin-top: 3px;">
                Application: <strong>${application.id}</strong> • Security: <strong>${journey.collateralId}</strong>
              </div>
            </div>
            <div style="text-align: right;">
              <span class="badge">Status: ${journey.currentStatus}</span>
              <div style="font-size: 11px; color: #64748b; margin-top: 4px;">SLA Target: ${journey.slaTargetHours}h</div>
            </div>
          </div>

          <div class="meta-grid">
            <div class="meta-card">
              <div class="meta-label">Assigned Agency</div>
              <div class="meta-val">${journey.agencyName}</div>
              <div style="font-size: 10px; color: #64748b;">${journey.parentVendorId}</div>
            </div>
            <div class="meta-card">
              <div class="meta-label">Appraiser</div>
              <div class="meta-val">${journey.valuerName}</div>
              <div style="font-size: 10px; color: #64748b;">${journey.valuerContact}</div>
            </div>
            <div class="meta-card">
              <div class="meta-label">Borrower & Contact</div>
              <div class="meta-val">${application.customer?.name || 'Borrower'}</div>
              <div style="font-size: 10px; color: #64748b;">${application.customer?.mobile || 'N/A'}</div>
            </div>
            <div class="meta-card">
              <div class="meta-label">Sourcing Branch</div>
              <div class="meta-val">${application.loan?.branchName || 'Main Branch'}</div>
              <div style="font-size: 10px; color: #64748b;">City: ${colObj?.city || 'Bengaluru'}</div>
            </div>
          </div>

          <h3 style="font-size: 14px; font-weight: 800; border-bottom: 1px solid #e2e8f0; padding-bottom: 6px; margin-bottom: 14px;">
            Complete Request Journey Lifecycle (${journey.completionPercentage}% Completed)
          </h3>

          <div class="timeline">
            ${journey.milestones
              .map(
                (m) => `
              <div class="step">
                <div class="dot" style="background: ${m.status === 'COMPLETED' ? '#10b981' : m.status === 'IN_PROGRESS' ? '#0284c7' : '#94a3b8'};"></div>
                <div class="step-title">${m.title}</div>
                <div class="step-meta">
                  Stage: <strong>${m.stage}</strong> • Actor: <strong>${m.actor}</strong> (${m.actorRole}) • Date: <strong>${m.timestamp || 'Pending'}</strong>
                </div>
                <div class="step-desc">${m.description}</div>
              </div>
            `
              )
              .join('')}
          </div>

          <div class="footer">
            Bank Collateral Valuation & Agency Gateway • Immutable Journey Audit Log • Generated: ${new Date().toLocaleString('en-IN')}
          </div>
        </body>
      </html>
    `);
    printDoc.close();
    setTimeout(() => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } catch (err) {
        console.error('Print error:', err);
      } finally {
        setTimeout(() => {
          if (document.body.contains(iframe)) {
            document.body.removeChild(iframe);
          }
        }, 1500);
      }
    }, 300);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5">
      <div className="bg-white rounded-xl shadow-xl max-w-3xl w-full border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* CLEAN LIGHT HEADER */}
        <div className="px-5 py-3.5 border-b border-slate-200 bg-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-700 border border-slate-200 flex items-center justify-center shrink-0">
              <Route className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm font-bold text-slate-900 tracking-tight">
                  Agency Request Journey
                </h2>
                <div className="inline-flex items-center gap-1 bg-slate-50 border border-slate-200 px-2 py-0.5 rounded-md">
                  <span className="font-mono font-bold text-xs text-blue-700">{reqId}</span>
                  <button
                    type="button"
                    onClick={handleCopyRequestId}
                    className="p-0.5 text-slate-400 hover:text-slate-700 cursor-pointer transition-colors"
                    title="Copy Request ID"
                  >
                    {copiedId ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                  </button>
                </div>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">
                  {journey.currentStatus}
                </span>
                <span className="text-[11px] font-medium text-slate-500">
                  {typeBadge.label}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                Application <span className="font-mono font-semibold text-slate-700">{application.id}</span> · Security{' '}
                <span className="font-mono font-semibold text-slate-700">{journey.collateralId}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handlePrintJourney}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-lg border border-slate-200 transition-colors cursor-pointer"
              title="Print Journey Audit Sheet"
            >
              <Printer className="w-3.5 h-3.5 text-slate-500" />
              <span className="hidden sm:inline">Print</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-700 flex items-center justify-center transition-colors cursor-pointer"
              title="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* COMPACT SUMMARY STRIP */}
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 border-b border-slate-200 bg-slate-50/70 shrink-0 text-xs">
          <div className="px-4 py-2.5 min-w-0">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block">
              Agency
            </span>
            <div className="font-semibold text-slate-900 truncate mt-0.5">{journey.agencyName}</div>
            <div className="text-[11px] text-slate-500 truncate">
              {journey.valuerName} · <span className="font-mono">₹{(assignment.vendorFee || 7500).toLocaleString('en-IN')}</span>
            </div>
          </div>

          <div className="px-4 py-2.5 min-w-0">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block">
              Collateral
            </span>
            <div className="font-semibold text-slate-900 truncate mt-0.5">
              {colObj?.propertyType || 'Residential Property'}
            </div>
            <div className="text-[11px] text-slate-500 truncate">
              {colObj?.city || 'Bengaluru'} · {journey.collateralId}
            </div>
          </div>

          <div className="px-4 py-2.5 min-w-0">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block">
              SLA Target
            </span>
            <div className="font-semibold text-slate-900 flex items-center gap-1 mt-0.5">
              <Clock className="w-3 h-3 text-slate-400 shrink-0" />
              <span>{journey.slaTargetHours}h Benchmark</span>
            </div>
            <div className="text-[11px] text-slate-500 truncate">
              Due: <span className="font-medium text-slate-700">{journey.slaDeadline}</span>
            </div>
          </div>

          <div className="px-4 py-2.5 min-w-0">
            <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              <span>Progress</span>
              <span className="font-mono text-slate-600">
                {completedStages}/{journey.milestones.length}
              </span>
            </div>
            <div className="font-bold text-slate-900 mt-0.5 tabular-nums">
              {journey.completionPercentage}% Completed
            </div>
            <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden mt-1.5">
              <div
                className="bg-emerald-600 h-full rounded-full transition-all duration-500"
                style={{ width: `${journey.completionPercentage}%` }}
              />
            </div>
          </div>
        </div>

        {/* MINIMAL SCROLLABLE TIMELINE BODY */}
        <div className="px-5 py-4 overflow-y-auto space-y-4 flex-1 bg-white">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
            <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              Stage Lifecycle
            </span>
            <div className="flex items-center gap-3 text-[11px] text-slate-500">
              <span className="inline-flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Completed
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-sky-500" /> Active
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-slate-300" /> Pending
              </span>
            </div>
          </div>

          <div className="relative pl-6 space-y-0 before:absolute before:left-[9px] before:top-2 before:bottom-2 before:w-px before:bg-slate-200">
            {journey.milestones.map((milestone, idx) => {
              const isDone = milestone.status === 'COMPLETED';
              const isCurrent = milestone.status === 'IN_PROGRESS';
              const isReverted = milestone.status === 'REVERTED';
              const isPending = !isDone && !isCurrent && !isReverted;

              return (
                <div
                  key={milestone.key}
                  className={`relative pb-3.5 last:pb-0 ${isPending ? 'opacity-60' : ''}`}
                >
                  {/* Step Node */}
                  <div
                    className={`absolute -left-6 top-0.5 w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold transition-colors ${
                      isDone
                        ? 'bg-emerald-600 text-white'
                        : isCurrent
                        ? 'bg-sky-600 text-white ring-4 ring-sky-100'
                        : isReverted
                        ? 'bg-amber-500 text-white'
                        : 'bg-white border border-slate-300 text-slate-400'
                    }`}
                  >
                    {isDone ? <Check className="w-3 h-3 stroke-[3]" /> : <span>{idx + 1}</span>}
                  </div>

                  {/* Flat, Clean Stage Row */}
                  <div
                    className={`rounded-lg px-3 py-2 border transition-colors ${
                      isCurrent
                        ? 'bg-sky-50/50 border-sky-200'
                        : isReverted
                        ? 'bg-amber-50/40 border-amber-200'
                        : isDone
                        ? 'bg-white border-slate-200/80'
                        : 'bg-slate-50/40 border-transparent'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="font-semibold text-xs text-slate-900">{milestone.title}</h4>
                          <span
                            className={`text-[10px] font-semibold px-1.5 py-0.2 rounded ${
                              isDone
                                ? 'bg-emerald-50 text-emerald-700'
                                : isCurrent
                                ? 'bg-sky-100 text-sky-800'
                                : isReverted
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-slate-100 text-slate-500'
                            }`}
                          >
                            {isCurrent ? 'In Progress' : isDone ? 'Completed' : isReverted ? 'Reverted' : 'Pending'}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-600 mt-0.5 leading-snug">
                          {milestone.description}
                        </p>
                      </div>

                      <div className="text-right shrink-0 text-[11px]">
                        <div className="font-medium text-slate-700 tabular-nums">
                          {milestone.timestamp || 'Pending'}
                        </div>
                        <div className="text-[10px] text-slate-400 truncate max-w-[180px]">
                          {milestone.actor}
                        </div>
                      </div>
                    </div>

                    {(milestone.key === 'REPORT_SUBMISSION' && isDone && onViewReport) ||
                    (milestone.key === 'ACKNOWLEDGMENT' && isCurrent) ? (
                      <div className="mt-1.5 flex items-center justify-end gap-3">
                        {milestone.key === 'ACKNOWLEDGMENT' && isCurrent && (
                          <span className="text-[11px] text-amber-700 font-medium">
                            Awaiting Agency Acceptance
                          </span>
                        )}
                        {milestone.key === 'REPORT_SUBMISSION' && isDone && onViewReport && (
                          <button
                            type="button"
                            onClick={() => onViewReport(assignment)}
                            className="text-purple-700 hover:text-purple-900 font-semibold inline-flex items-center gap-1 cursor-pointer hover:underline text-[11px]"
                          >
                            <FileText className="w-3 h-3" />
                            <span>View Submitted Report</span>
                          </button>
                        )}
                      </div>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>

          {/* TECHNICAL APPRAISAL SNAPSHOT (If Completed) */}
          {journey.isCompleted && assignment.valuationAssessment && (
            <div className="border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-3.5 py-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <Scale className="w-3.5 h-3.5 text-purple-600" />
                  <span>Appraisal Summary</span>
                </span>
                {onViewReport && (
                  <button
                    type="button"
                    onClick={() => onViewReport(assignment)}
                    className="text-[11px] font-semibold text-purple-700 hover:text-purple-900 flex items-center gap-1 cursor-pointer hover:underline"
                  >
                    <span>Full Report</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 bg-white text-xs">
                <div className="p-2.5">
                  <span className="text-[10px] text-slate-400 font-semibold block uppercase">FMV</span>
                  <span className="font-bold text-slate-900 font-mono tabular-nums mt-0.5 block">
                    ₹{(assignment.valuationAssessment.fairMarketValue || 0).toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="p-2.5">
                  <span className="text-[10px] text-slate-400 font-semibold block uppercase">Realizable</span>
                  <span className="font-bold text-slate-900 font-mono tabular-nums mt-0.5 block">
                    ₹{(assignment.valuationAssessment.realizableValue || 0).toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="p-2.5">
                  <span className="text-[10px] text-slate-400 font-semibold block uppercase">Distress</span>
                  <span className="font-bold text-slate-900 font-mono tabular-nums mt-0.5 block">
                    ₹{(assignment.valuationAssessment.distressValue || 0).toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="p-2.5">
                  <span className="text-[10px] text-slate-400 font-semibold block uppercase">Guidance</span>
                  <span className="font-bold text-slate-900 font-mono tabular-nums mt-0.5 block">
                    ₹{(assignment.valuationAssessment.governmentGuidanceValue || 0).toLocaleString('en-IN')}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* CLEAN FOOTER */}
        <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>
              Audit Trail · <span className="font-mono font-semibold text-slate-700">{reqId}</span>
            </span>
          </div>

          <div className="flex items-center gap-2">
            {onOpenQuery && (
              <button
                type="button"
                onClick={() => onOpenQuery(assignment.parentVendorId, assignment.collateralId)}
                className="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-700 font-semibold rounded-lg border border-slate-200 text-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5 text-slate-500" />
                <span>Queries ({application.queries?.length || 0})</span>
              </button>
            )}

            {journey.isCompleted && onViewReport && (
              <button
                type="button"
                onClick={() => onViewReport(assignment)}
                className="px-3.5 py-1.5 bg-purple-600 hover:bg-purple-700 text-white font-semibold rounded-lg text-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Open Report</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-lg text-xs transition-colors cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
