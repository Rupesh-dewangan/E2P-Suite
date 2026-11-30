import React, { useState, useMemo } from 'react';
import {
  X,
  Search,
  Route,
  Building2,
  Calendar,
  Clock,
  CheckCircle2,
  User,
  ArrowRight,
  Copy,
  Check,
  ExternalLink,
  ShieldCheck,
  AlertCircle,
  HardHat,
} from 'lucide-react';
import { ValuationApplication, VendorAssignment, CollateralEntry } from '../../types';
import {
  getAssignmentRequestId,
  getRequestTypeCode,
  getRequestTypeBadge,
} from '../../utils/statusHelpers';

interface QuickRequestTrackerModalProps {
  isOpen: boolean;
  onClose: () => void;
  applications: ValuationApplication[];
  onSelectJourney: (assignment: VendorAssignment, application: ValuationApplication, collateral?: CollateralEntry) => void;
  onOpenApplication?: (appId: string) => void;
}

export const QuickRequestTrackerModal: React.FC<QuickRequestTrackerModalProps> = ({
  isOpen,
  onClose,
  applications,
  onSelectJourney,
  onOpenApplication,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Flatten all vendor assignments across all applications
  const allRequests = useMemo(() => {
    const list: {
      requestId: string;
      assignment: VendorAssignment;
      application: ValuationApplication;
      collateral?: CollateralEntry;
    }[] = [];

    applications.forEach((app) => {
      const colls = app.collateralsList && app.collateralsList.length > 0
        ? app.collateralsList
        : app.collateral ? [app.collateral] : [];

      // Check application-level assignedVendors
      const appVendors = (app.assignedVendors && app.assignedVendors.length > 0)
        ? app.assignedVendors
        : app.vendor ? [app.vendor] : [];

      appVendors.forEach((asg, idx) => {
        const reqId = getAssignmentRequestId(asg, app.id, idx, app);
        const col = colls.find((c) => c.collateralId === asg.collateralId) || colls[0];
        list.push({
          requestId: reqId,
          assignment: asg,
          application: app,
          collateral: col,
        });
      });

      // Also check individual collateral assignedVendors
      colls.forEach((col) => {
        (col.assignedVendors || []).forEach((asg, idx) => {
          const reqId = getAssignmentRequestId(asg, app.id, idx, app);
          // Avoid duplicate entry if already added
          if (!list.some((item) => item.requestId === reqId && item.application.id === app.id)) {
            list.push({
              requestId: reqId,
              assignment: asg,
              application: app,
              collateral: col,
            });
          }
        });
      });
    });

    return list;
  }, [applications]);

  // Filter requests by search term
  const filteredRequests = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return allRequests;

    return allRequests.filter((item) => {
      const reqIdMatch = item.requestId.toLowerCase().includes(q);
      const appIdMatch = item.application.id.toLowerCase().includes(q);
      const caseRefMatch = (item.application.caseReferenceNumber || '').toLowerCase().includes(q);
      const custMatch = (item.application.customer?.name || '').toLowerCase().includes(q);
      const agencyMatch = (item.assignment.agencyName || item.assignment.vendorName || '').toLowerCase().includes(q);
      const valuerMatch = (item.assignment.valuerName || '').toLowerCase().includes(q);
      const statusMatch = (item.assignment.vendorStatus || '').toLowerCase().includes(q);
      const branchMatch = (item.application.loan?.branchName || item.application.branchName || '').toLowerCase().includes(q);

      return (
        reqIdMatch ||
        appIdMatch ||
        caseRefMatch ||
        custMatch ||
        agencyMatch ||
        valuerMatch ||
        statusMatch ||
        branchMatch
      );
    });
  }, [allRequests, searchTerm]);

  const handleCopy = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(id);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full border border-slate-200 overflow-hidden flex flex-col max-h-[88vh]">
        {/* Header */}
        <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 text-white p-5 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-500/20 border border-sky-400/30 flex items-center justify-center text-sky-400">
              <Route className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-lg text-white">Agency Request Journey Tracker</h3>
                <span className="px-2 py-0.5 rounded-full bg-sky-500/20 border border-sky-400/40 text-sky-300 text-[10px] font-mono font-bold">
                  {allRequests.length} Active Requests
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                Track full life-cycle milestones, turnaround times, and audit logs by Unique Request ID
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            title="Close Tracker"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search Bar */}
        <div className="p-4 border-b border-slate-200 bg-slate-50 space-y-3 shrink-0">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by Request ID (e.g. VAL-100012-C01-01, FIV-100012-U01-01), App ID, Customer Name, or Agency..."
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-medium text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-sky-500 focus:border-sky-500 shadow-2xs placeholder:text-slate-400"
              autoFocus
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 rounded-md"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Quick Filter Pills */}
          <div className="flex items-center gap-1.5 flex-wrap text-xs">
            <span className="text-slate-500 font-medium">Quick Suggestions:</span>
            {['VAL-100012-C01-01', 'VAL-100012-C01-02', 'VAL-2026MUMBLR-C01-01', 'VAL-100039-C01-01', 'CBRE', 'Knight Frank'].map((quick) => (
              <button
                key={quick}
                type="button"
                onClick={() => setSearchTerm(quick)}
                className={`px-2 py-0.5 rounded-md font-mono text-[11px] font-semibold border transition-colors cursor-pointer ${
                  searchTerm === quick
                    ? 'bg-sky-600 text-white border-sky-600'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {quick}
              </button>
            ))}
          </div>
        </div>

        {/* Request List Results */}
        <div className="p-4 overflow-y-auto space-y-3 flex-1 bg-slate-50/50">
          {filteredRequests.length === 0 ? (
            <div className="p-8 text-center bg-white rounded-xl border border-dashed border-slate-200 space-y-2">
              <AlertCircle className="w-8 h-8 text-slate-400 mx-auto" />
              <div className="font-semibold text-slate-700 text-sm">No agency requests found</div>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                No active assignment matched "{searchTerm}". Check the Request ID or try searching by Borrower Name or Agency.
              </p>
            </div>
          ) : (
            filteredRequests.map((item) => {
              const status = item.assignment.vendorStatus || 'Assigned';
              const isSubmitted = status === 'Report Submitted' || !!item.assignment.reportSubmittedDate;
              const isScheduled = status === 'Site Inspection Scheduled';
              const isAck = status === 'Acknowledged';

              return (
                <div
                  key={`${item.application.id}-${item.requestId}`}
                  onClick={() => {
                    onSelectJourney(item.assignment, item.application, item.collateral);
                    onClose();
                  }}
                  className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs hover:shadow-md hover:border-sky-300 transition-all cursor-pointer group flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  {/* Left Column: IDs & Customer */}
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <div className="flex items-center gap-1 font-mono font-bold text-xs bg-sky-50 text-sky-800 border border-sky-200 px-2 py-0.5 rounded">
                        <Route className="w-3 h-3 text-sky-600" />
                        <span>{item.requestId}</span>
                        <button
                          type="button"
                          onClick={(e) => handleCopy(item.requestId, e)}
                          className="ml-1 text-sky-500 hover:text-sky-800"
                          title="Copy Request ID"
                        >
                          {copiedId === item.requestId ? (
                            <Check className="w-3 h-3 text-emerald-600" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                        </button>
                      </div>

                      {(() => {
                        const typeCode = getRequestTypeCode(item.application, item.assignment, item.application.id);
                        const typeBadge = getRequestTypeBadge(typeCode);
                        return (
                          <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded border ${typeBadge.badgeClass}`}>
                            {typeBadge.label}
                          </span>
                        );
                      })()}

                      <span className="font-mono text-xs font-semibold text-slate-500">
                        App: <strong className="text-slate-800">{item.application.id}</strong>
                      </span>

                      {item.collateral && (
                        <span className="text-[11px] font-mono text-slate-400">
                          ({item.collateral.collateralNumber || item.collateral.collateralId})
                        </span>
                      )}

                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                          isSubmitted
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : isScheduled
                            ? 'bg-purple-50 text-purple-700 border-purple-200'
                            : isAck
                            ? 'bg-blue-50 text-blue-700 border-blue-200'
                            : 'bg-amber-50 text-amber-700 border-amber-200'
                        }`}
                      >
                        {status}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-bold text-slate-800">
                        {item.application.customer?.name || 'Borrower Account'}
                      </span>
                      <span className="text-slate-300">•</span>
                      <span className="text-slate-500">
                        {item.application.collateral?.propertyType || item.collateral?.propertyType || 'Residential Security'}
                      </span>
                      <span className="text-slate-300">•</span>
                      <span className="text-slate-500 font-medium">
                        {item.application.loan?.branchName || item.application.branchName || 'Branch'}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-[11px] text-slate-500">
                      <Building2 className="w-3 h-3 text-slate-400" />
                      <strong className="text-slate-700">{item.assignment.agencyName || item.assignment.vendorName}</strong>
                      <span>(Lead: {item.assignment.valuerName || 'Appraiser'})</span>
                      <span>•</span>
                      <Clock className="w-3 h-3 text-slate-400" />
                      <span>SLA: {item.assignment.slaTargetHours || 24}h</span>
                    </div>
                  </div>

                  {/* Right Actions */}
                  <div className="flex items-center gap-2 shrink-0" onClick={(e) => e.stopPropagation()}>
                    {onOpenApplication && (
                      <button
                        type="button"
                        onClick={() => {
                          onOpenApplication(item.application.id);
                          onClose();
                        }}
                        className="px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer flex items-center gap-1"
                        title="Open Application View"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span className="hidden md:inline">Open App</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        onSelectJourney(item.assignment, item.application, item.collateral);
                        onClose();
                      }}
                      className="px-3 py-1.5 text-xs font-bold text-white bg-sky-600 hover:bg-sky-700 group-hover:bg-sky-700 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 shadow-2xs"
                      title="View complete milestone journey & audit sheet"
                    >
                      <Route className="w-3.5 h-3.5" />
                      <span>Track Journey</span>
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-3 bg-white border-t border-slate-200 px-5 flex items-center justify-between text-xs text-slate-500 shrink-0">
          <span className="flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>End-to-End Immutable Valuation Mandate Tracking</span>
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-medium transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
