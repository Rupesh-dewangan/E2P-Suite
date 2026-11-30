import React, { useState } from 'react';
import {
  ShieldCheck,
  Search,
  Filter,
  Download,
  X,
  RotateCcw,
} from 'lucide-react';
import { UamAuditLog } from '../../types';

interface UamAuditTrailViewProps {
  logs: UamAuditLog[];
}

export const UamAuditTrailView: React.FC<UamAuditTrailViewProps> = ({ logs = [] }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterAction, setFilterAction] = useState('ALL');

  const filteredLogs = logs.filter((log) => {
    const q = (searchQuery || '').toLowerCase().trim();
    const matchesSearch =
      !q ||
      (log.action || '').toLowerCase().includes(q) ||
      (log.targetUser || '').toLowerCase().includes(q) ||
      (log.performedBy || '').toLowerCase().includes(q) ||
      (log.details || '').toLowerCase().includes(q);

    const matchesAction = filterAction === 'ALL' || (log.action || '').includes(filterAction);

    return matchesSearch && matchesAction;
  });

  return (
    <div className="space-y-6">
      {/* Unified Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-emerald-600 flex items-center justify-center text-white shadow-md shadow-emerald-500/20 shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              UAM Audit Trail
            </h1>
            <p className="text-xs text-slate-500">
              {logs.length} Events · Immutable log of provisioning, role modifications, and status changes
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(logs, null, 2));
            const downloadAnchor = document.createElement('a');
            downloadAnchor.setAttribute('href', dataStr);
            downloadAnchor.setAttribute('download', `uam-audit-trail-${Date.now()}.json`);
            document.body.appendChild(downloadAnchor);
            downloadAnchor.click();
            downloadAnchor.remove();
          }}
          className="px-3.5 py-2 rounded-lg text-xs font-semibold text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-50 border border-slate-200 inline-flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export Audit Trail</span>
        </button>
      </div>

      {/* Separate Search & Filter Card */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search action, target user, actor or IP..."
            className="w-full pl-9 pr-8 py-2 text-xs border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500 bg-slate-50 focus:bg-white transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              title="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto flex-wrap">
          <div className="flex items-center gap-2">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-xs text-slate-500 font-medium">Event Type:</span>
            <select
              value={filterAction}
              onChange={(e) => setFilterAction(e.target.value)}
              className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white text-slate-700 font-semibold focus:outline-hidden focus:ring-1 focus:ring-blue-500 cursor-pointer"
            >
              <option value="ALL">All Event Types ({logs.length})</option>
              <option value="EMPLOYEE">Employee Provisioning</option>
              <option value="VENDOR">Vendor Empanelment</option>
              <option value="MFA">MFA / Password Resets</option>
              <option value="STATUS">Status Modifications</option>
            </select>
          </div>

          {(searchQuery || filterAction !== 'ALL') && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setFilterAction('ALL');
              }}
              className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* Unified Single-Row Data Grid */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/90 text-[11px] font-semibold text-slate-500 uppercase tracking-wider border-b border-slate-200 whitespace-nowrap">
                <th className="py-2.5 px-3">Event ID</th>
                <th className="py-2.5 px-3">Timestamp</th>
                <th className="py-2.5 px-3">Action Event</th>
                <th className="py-2.5 px-3">Target User / Entity</th>
                <th className="py-2.5 px-3">Performed By</th>
                <th className="py-2.5 px-3">Origin IP</th>
                <th className="py-2.5 px-3">Audit Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredLogs.map((log, idx) => {
                const uniqueKey = log.id ? `uam-id-${log.id}` : log.logId ? `uam-log-${log.logId}` : `uam-row-${idx}`;
                const displayId = log.logId || log.id || `LOG-${idx + 1}`;
                const actor = log.performedBy || log.adminActor || 'System Admin';

                return (
                  <tr key={uniqueKey} className="hover:bg-slate-50/80 transition-colors whitespace-nowrap">
                    <td className="py-2.5 px-3 font-mono font-bold text-slate-900">
                      {displayId}
                    </td>

                    <td className="py-2.5 px-3 text-slate-500 tabular-nums">
                      {log.timestamp}
                    </td>

                    <td className="py-2.5 px-3">
                      <span className="inline-block text-[10px] font-bold px-2.5 py-0.5 rounded-full border bg-blue-50 text-blue-700 border-blue-200">
                        {(log.action || '').replace(/_/g, ' ')}
                      </span>
                    </td>

                    <td className="py-2.5 px-3 font-semibold text-slate-800">
                      {log.targetUser || 'Target Entity'}
                    </td>

                    <td className="py-2.5 px-3 text-slate-700">
                      {actor}
                    </td>

                    <td className="py-2.5 px-3 font-mono text-slate-500 tabular-nums">
                      {log.ipAddress || '10.14.82.11'}
                    </td>

                    <td className="py-2.5 px-3">
                      <div className="text-slate-600 max-w-xs truncate" title={log.details || '-'}>
                        {log.details || '-'}
                      </div>
                    </td>
                  </tr>
                );
              })}

              {filteredLogs.length === 0 && (
                <tr key="no-uam-logs-found">
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    No UAM audit records matched your filter criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
