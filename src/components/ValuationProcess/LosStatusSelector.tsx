import React, { useState } from 'react';
import {
  RefreshCw,
  CheckCircle2,
  Clock,
  Coins,
  Lock,
  Unlock,
  AlertCircle,
  Sparkles,
  ChevronDown,
} from 'lucide-react';
import { LosApplicationStatus } from '../../types';

interface LosStatusSelectorProps {
  currentStatus: LosApplicationStatus;
  isBankUser?: boolean;
  onChangeStatus?: (newStatus: LosApplicationStatus) => void;
  onStatusChange?: (newStatus: LosApplicationStatus) => void;
  compact?: boolean;
  hideExtraLabels?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export const LOS_STATUS_CONFIG: Record<
  LosApplicationStatus,
  {
    label: string;
    description: string;
    short: string;
    badgeStyle: string;
    dotColor: string;
    icon: React.ComponentType<{ className?: string }>;
    policyNotes: string;
    allowsInitiation: boolean;
    allowsRevision: boolean;
    allowsReappraisal: boolean;
  }
> = {
  WIP: {
    label: 'WIP (Work In Progress)',
    description: 'Loan underwriting active in LOS. Valuation initiation & report revision allowed.',
    short: 'WIP',
    badgeStyle: 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100',
    dotColor: 'bg-blue-600',
    icon: Clock,
    policyNotes: 'Valuer agency initiation and report revisions are fully permitted.',
    allowsInitiation: true,
    allowsRevision: true,
    allowsReappraisal: false,
  },
  Approved: {
    label: 'Approved / Sanctioned',
    description: 'Sanctioned in LOS. Valuer agency initiation and report revision are locked.',
    short: 'Approved',
    badgeStyle: 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100',
    dotColor: 'bg-emerald-600',
    icon: CheckCircle2,
    policyNotes: 'Valuer agency initiation and revisions are locked by policy.',
    allowsInitiation: false,
    allowsRevision: false,
    allowsReappraisal: false,
  },
  Disbursed: {
    label: 'Disbursed (Loan Disbursed)',
    description: 'Disbursed in LOS. Reappraisal enabled for subsequent tranches / NPA.',
    short: 'Disbursed',
    badgeStyle: 'bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-100',
    dotColor: 'bg-purple-600',
    icon: Coins,
    policyNotes: 'Locked for initial revision. Reappraisal option enabled for tranches/NPA.',
    allowsInitiation: false,
    allowsRevision: false,
    allowsReappraisal: true,
  },
};

export const LosStatusSelector: React.FC<LosStatusSelectorProps> = ({
  currentStatus,
  isBankUser = true,
  onChangeStatus,
  onStatusChange,
  compact = false,
  hideExtraLabels = false,
  size,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const config = LOS_STATUS_CONFIG[currentStatus] || LOS_STATUS_CONFIG.WIP;
  const Icon = config.icon;

  const triggerChange = (newStatus: LosApplicationStatus) => {
    if (onChangeStatus) onChangeStatus(newStatus);
    if (onStatusChange) onStatusChange(newStatus);
  };

  const isInteractive = isBankUser && Boolean(onChangeStatus || onStatusChange);
  const isCompact = compact || size === 'sm';

  if (isCompact) {
    return (
      <div className="relative inline-block">
        <button
          type="button"
          onClick={() => isInteractive && setIsOpen(!isOpen)}
          disabled={!isInteractive}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border border-slate-200 bg-white text-slate-700 transition-colors whitespace-nowrap ${
            isInteractive ? 'cursor-pointer hover:bg-slate-50 hover:border-slate-300' : 'cursor-default opacity-80'
          }`}
          title={`LOS Status: ${config.label}${isInteractive ? ' (Click to update)' : ''}`}
        >
          <span className="text-slate-400 font-normal">LOS</span>
          <span className="font-semibold text-slate-800">{config.short}</span>
          {isInteractive && <ChevronDown className="w-3 h-3 text-slate-400" />}
        </button>

        {isOpen && (
          <>
            <div
              className="fixed inset-0 z-40"
              onClick={() => setIsOpen(false)}
            />
            <div className="absolute left-0 mt-1.5 z-50 w-64 bg-white rounded-xl shadow-lg border border-slate-200 p-1.5 text-xs">
              <div className="px-2.5 py-1.5 text-[11px] font-medium text-slate-400">
                LOS application status
              </div>
              {(Object.keys(LOS_STATUS_CONFIG) as LosApplicationStatus[]).map((statusKey) => {
                const item = LOS_STATUS_CONFIG[statusKey];
                const isSelected = statusKey === currentStatus;
                return (
                  <button
                    key={statusKey}
                    type="button"
                    onClick={() => {
                      triggerChange(statusKey);
                      setIsOpen(false);
                    }}
                    className={`w-full text-left px-2.5 py-2 rounded-lg transition-colors flex items-start justify-between gap-2 cursor-pointer ${
                      isSelected
                        ? 'bg-slate-100 text-slate-900 font-semibold'
                        : 'hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <div>
                      <div className="text-xs">{item.label}</div>
                      <div className="text-[11px] text-slate-500 font-normal leading-snug mt-0.5">
                        {item.policyNotes}
                      </div>
                    </div>
                    {isSelected && <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />}
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="relative">
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-1.5">
          {!hideExtraLabels && (
            <span className="text-[11px] font-semibold text-slate-500">LOS Status:</span>
          )}
          <button
            type="button"
            onClick={() => isInteractive && setIsOpen(!isOpen)}
            disabled={!isInteractive}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold border transition-all shadow-2xs ${
              config.badgeStyle
            } ${isInteractive ? 'cursor-pointer hover:shadow-xs' : 'cursor-default'}`}
            title={`Click to edit LOS Status: ${config.label}`}
          >
            <Icon className="w-3.5 h-3.5" />
            <span>{hideExtraLabels ? config.short : config.label}</span>
            {isInteractive && <ChevronDown className="w-3 h-3 ml-0.5 opacity-70" />}
          </button>
        </div>

        {!hideExtraLabels && (
          <span
            className="text-[10px] font-medium text-slate-400 hidden sm:inline-block cursor-help"
            title="Status is synced from LOS. Directly editable in this application for staging & policy rule enforcement."
          >
            (LOS Sync / Editable)
          </span>
        )}
      </div>

      {isOpen && (
        <div className="absolute left-0 mt-2 z-50 w-80 bg-white rounded-xl shadow-2xl border border-slate-200 p-2 text-xs animate-in fade-in zoom-in-95 duration-150">
          <div className="p-2 border-b border-slate-100 mb-1">
            <div className="font-bold text-xs text-slate-900">
              <span>Change Application LOS Status</span>
            </div>
          </div>

          <div className="space-y-1">
            {(Object.keys(LOS_STATUS_CONFIG) as LosApplicationStatus[]).map((statusKey) => {
              const item = LOS_STATUS_CONFIG[statusKey];
              const isSelected = statusKey === currentStatus;
              const StatusIcon = item.icon;

              return (
                <button
                  key={statusKey}
                  type="button"
                  onClick={() => {
                    triggerChange(statusKey);
                    setIsOpen(false);
                  }}
                  className={`w-full text-left p-2.5 rounded-lg transition-all flex items-start gap-2.5 cursor-pointer ${
                    isSelected
                      ? 'bg-blue-50/80 border border-blue-200 ring-1 ring-blue-300'
                      : 'hover:bg-slate-50 border border-transparent'
                  }`}
                >
                  <div
                    className={`w-6 h-6 rounded-md shrink-0 flex items-center justify-center text-xs ${
                      isSelected ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    <StatusIcon className="w-3.5 h-3.5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-slate-900">{item.label}</span>
                      {isSelected && (
                        <span className="text-[10px] font-bold text-blue-600">Active</span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-600 mt-0.5">{item.description}</p>
                    <div className="mt-1 flex items-center gap-2 text-[10px]">
                      <span
                        className={`font-semibold ${
                          item.allowsInitiation ? 'text-emerald-700' : 'text-slate-400'
                        }`}
                      >
                        {item.allowsInitiation ? '✓ Initiation allowed' : '✕ Initiation locked'}
                      </span>
                      <span>•</span>
                      <span
                        className={`font-semibold ${
                          item.allowsRevision ? 'text-emerald-700' : 'text-slate-400'
                        }`}
                      >
                        {item.allowsRevision ? '✓ Revision allowed' : '✕ Revision locked'}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="p-2 border-t border-slate-100 mt-1.5 text-[10px] text-slate-400 flex items-center gap-1.5">
            <Sparkles className="w-3 h-3 text-amber-500 shrink-0" />
            <span>Once integrated with LOS API, this will sync automatically via webhook.</span>
          </div>
        </div>
      )}
    </div>
  );
};
