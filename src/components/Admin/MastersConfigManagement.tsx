import React, { useState, useEffect } from 'react';
import {
  Sliders,
  Clock,
  AlertTriangle,
  Layers,
  Plus,
  CheckCircle2,
  Database,
  Radio,
  RefreshCw,
  Edit2,
  ShieldCheck,
  Zap,
  X,
  Check,
  Server,
  Settings2,
  Lock,
  ChevronDown,
  Power,
} from 'lucide-react';
import { SlaMasterRule, ReasonCodeMaster, SourceLosSystem } from '../../types';

interface MastersConfigManagementProps {
  slaRules: SlaMasterRule[];
  reasonCodes: ReasonCodeMaster[];
  losSystems: SourceLosSystem[];
  defaultSection?: 'sla_rules' | 'reason_codes' | 'los_adapters';
  onUpdateSlaRule?: (rule: SlaMasterRule) => void;
  onAddSlaRule?: (rule: SlaMasterRule) => void;
  onAddReasonCode?: (reason: ReasonCodeMaster) => void;
  onUpdateReasonCode?: (reason: ReasonCodeMaster) => void;
  onAddLosSystem?: (system: SourceLosSystem) => void;
  onUpdateLosSystem?: (system: SourceLosSystem) => void;
}

export const MastersConfigManagement: React.FC<MastersConfigManagementProps> = ({
  slaRules: initialSlaRules = [],
  reasonCodes: initialReasonCodes = [],
  losSystems: initialLosSystems = [],
  defaultSection = 'sla_rules',
  onUpdateSlaRule,
  onAddSlaRule,
  onAddReasonCode,
  onUpdateReasonCode,
  onAddLosSystem,
  onUpdateLosSystem,
}) => {
  const [activeTab, setActiveTab] = useState<'sla_rules' | 'reason_codes' | 'los_adapters'>(defaultSection);
  const [testedSystem, setTestedSystem] = useState<string | null>(null);
  const [pingSuccessSystem, setPingSuccessSystem] = useState<string | null>(null);

  // Local state for instant reactivity
  const [slaList, setSlaList] = useState<SlaMasterRule[]>(initialSlaRules);
  const [reasonList, setReasonList] = useState<ReasonCodeMaster[]>(initialReasonCodes);
  const [losList, setLosList] = useState<SourceLosSystem[]>(initialLosSystems);

  // Modal States
  const [editingSlaRule, setEditingSlaRule] = useState<SlaMasterRule | null>(null);
  const [isAddSlaModalOpen, setIsAddSlaModalOpen] = useState<boolean>(false);
  const [editingLosSystem, setEditingLosSystem] = useState<SourceLosSystem | null>(null);
  const [isAddLosModalOpen, setIsAddLosModalOpen] = useState<boolean>(false);
  const [isAddReasonModalOpen, setIsAddReasonModalOpen] = useState<boolean>(false);
  const [openConfigMenu, setOpenConfigMenu] = useState<{
    kind: 'SLA' | 'REASON';
    item: any;
    top: number;
    left: number;
    openUpward: boolean;
  } | null>(null);

  // Form states for new SLA rule
  const [newSlaRule, setNewSlaRule] = useState<Partial<SlaMasterRule>>({
    propertyType: 'Residential Apartment',
    loanAmountMin: 0,
    loanAmountMax: 5000000,
    ackSlaHours: 4,
    completionSlaHours: 48,
    criticalWarningHours: 12,
    dualValuationMandatory: false,
    maxAllowedVariancePercent: 15,
  });

  // Form states for new LOS System
  const [newLosSystem, setNewLosSystem] = useState<Partial<SourceLosSystem>>({
    systemCode: 'LOS-CUSTOM',
    systemName: 'Custom LOS Connector',
    protocol: 'REST / JSON API',
    syncInterval: 'Every 15 mins',
    description: 'Upstream loan origination gateway adapter for collateral intake',
    status: 'ACTIVE',
  });

  // Form states for new Reason Code
  const [newReasonCode, setNewReasonCode] = useState<Partial<ReasonCodeMaster>>({
    code: 'RC-CUSTOM',
    category: 'DISCREPANCY_HOLD',
    description: '',
    requiresApproverAuth: true,
    status: 'ACTIVE',
  });

  useEffect(() => {
    setActiveTab(defaultSection);
  }, [defaultSection]);

  useEffect(() => {
    setSlaList(initialSlaRules);
  }, [initialSlaRules]);

  useEffect(() => {
    setReasonList(initialReasonCodes);
  }, [initialReasonCodes]);

  useEffect(() => {
    setLosList(initialLosSystems);
  }, [initialLosSystems]);

  const handleTestPing = (sysId: string) => {
    setTestedSystem(sysId);
    setPingSuccessSystem(null);
    setTimeout(() => {
      setTestedSystem(null);
      setPingSuccessSystem(sysId);
      // Update last sync timestamp
      const nowStr = new Date().toLocaleDateString('en-GB') + ' ' + new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
      setLosList((prev) =>
        prev.map((s) => (s.systemId === sysId ? { ...s, lastSyncTimestamp: nowStr } : s))
      );
      setTimeout(() => setPingSuccessSystem(null), 3500);
    }, 1200);
  };

  // SLA Rule Handlers
  const handleSaveEditSla = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSlaRule) return;

    setSlaList((prev) =>
      prev.map((r) => (r.ruleId === editingSlaRule.ruleId ? editingSlaRule : r))
    );
    if (onUpdateSlaRule) {
      onUpdateSlaRule(editingSlaRule);
    }
    setEditingSlaRule(null);
  };

  const handleCreateSlaRule = (e: React.FormEvent) => {
    e.preventDefault();
    const createdRule: SlaMasterRule = {
      ruleId: `SLA-${Date.now().toString().slice(-4)}`,
      propertyType: newSlaRule.propertyType || 'Residential Apartment',
      loanAmountMin: Number(newSlaRule.loanAmountMin) || 0,
      loanAmountMax: Number(newSlaRule.loanAmountMax) || 10000000,
      ackSlaHours: Number(newSlaRule.ackSlaHours) || 4,
      completionSlaHours: Number(newSlaRule.completionSlaHours) || 48,
      criticalWarningHours: Number(newSlaRule.criticalWarningHours) || 12,
      dualValuationMandatory: !!newSlaRule.dualValuationMandatory,
      maxAllowedVariancePercent: Number(newSlaRule.maxAllowedVariancePercent) || 15,
    };

    setSlaList((prev) => [...prev, createdRule]);
    if (onAddSlaRule) {
      onAddSlaRule(createdRule);
    }
    setIsAddSlaModalOpen(false);
    setNewSlaRule({
      propertyType: 'Residential Apartment',
      loanAmountMin: 0,
      loanAmountMax: 5000000,
      ackSlaHours: 4,
      completionSlaHours: 48,
      criticalWarningHours: 12,
      dualValuationMandatory: false,
      maxAllowedVariancePercent: 15,
    });
  };

  // LOS Adapter Handlers
  const handleSaveEditLos = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingLosSystem) return;

    setLosList((prev) =>
      prev.map((s) => (s.systemId === editingLosSystem.systemId ? editingLosSystem : s))
    );
    if (onUpdateLosSystem) {
      onUpdateLosSystem(editingLosSystem);
    }
    setEditingLosSystem(null);
  };

  const handleCreateLosSystem = (e: React.FormEvent) => {
    e.preventDefault();
    const createdSys: SourceLosSystem = {
      systemId: `LOS-SYS-${Date.now().toString().slice(-4)}`,
      systemCode: (newLosSystem.systemCode || 'LOS-CUSTOM').toUpperCase(),
      systemName: newLosSystem.systemName || 'Core LOS Gateway',
      protocol: newLosSystem.protocol || 'REST / JSON API',
      syncInterval: newLosSystem.syncInterval || 'Every 15 mins',
      description: newLosSystem.description || 'Configured upstream banking LOS connector',
      lastSyncTimestamp: 'Just now',
      status: 'ACTIVE',
    };

    setLosList((prev) => [...prev, createdSys]);
    if (onAddLosSystem) {
      onAddLosSystem(createdSys);
    }
    setIsAddLosModalOpen(false);
  };

  // Reason Code Handlers
  const handleCreateReasonCode = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newReasonCode.description) return;

    const createdCode: ReasonCodeMaster = {
      code: (newReasonCode.code || `RC-${Date.now().toString().slice(-3)}`).toUpperCase(),
      category: newReasonCode.category as any || 'DISCREPANCY_HOLD',
      description: newReasonCode.description || '',
      requiresApproverAuth: !!newReasonCode.requiresApproverAuth,
      status: 'ACTIVE',
    };

    setReasonList((prev) => [...prev, createdCode]);
    if (onAddReasonCode) {
      onAddReasonCode(createdCode);
    }
    setIsAddReasonModalOpen(false);
    setNewReasonCode({
      code: 'RC-CUSTOM',
      category: 'DISCREPANCY_HOLD',
      description: '',
      requiresApproverAuth: true,
      status: 'ACTIVE',
    });
  };

  const handleToggleReasonStatus = (code: string) => {
    setReasonList((prev) =>
      prev.map((r) => {
        if (r.code === code) {
          const updated = { ...r, status: r.status === 'ACTIVE' ? ('INACTIVE' as const) : ('ACTIVE' as const) };
          if (onUpdateReasonCode) onUpdateReasonCode(updated);
          return updated;
        }
        return r;
      })
    );
  };

  return (
    <div className="space-y-6">
      {/* 1. UNIFIED PAGE HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-md shadow-indigo-500/20 shrink-0">
            {activeTab === 'sla_rules' && <Clock className="w-5 h-5" />}
            {activeTab === 'reason_codes' && <Layers className="w-5 h-5" />}
            {activeTab === 'los_adapters' && <Database className="w-5 h-5" />}
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              {activeTab === 'sla_rules' && 'Valuation SLA & TAT Master Matrix'}
              {activeTab === 'reason_codes' && 'Reason Codes Master (Holds & Exception Waivers)'}
              {activeTab === 'los_adapters' && 'Source LOS Systems & Integration Adapters'}
            </h1>
            <p className="text-xs text-slate-500">
              {activeTab === 'sla_rules' &&
                `${slaList.length} SLA rules configured · Mandatory acknowledgment & completion turnaround times by property type & loan exposure`}
              {activeTab === 'reason_codes' &&
                `${reasonList.length} reason codes configured · Standardized discrepancy, reallocation & hold reason codes with approver controls`}
              {activeTab === 'los_adapters' &&
                `${losList.length} LOS connectors active · Upstream Loan Origination System (LOS) telemetry adapters & sync intervals`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {activeTab === 'sla_rules' && (
            <button
              type="button"
              onClick={() => setIsAddSlaModalOpen(true)}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add SLA Tier Rule</span>
            </button>
          )}
          {activeTab === 'reason_codes' && (
            <button
              type="button"
              onClick={() => setIsAddReasonModalOpen(true)}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Reason Code</span>
            </button>
          )}
          {activeTab === 'los_adapters' && (
            <button
              type="button"
              onClick={() => setIsAddLosModalOpen(true)}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Connect New LOS System</span>
            </button>
          )}
        </div>
      </div>

      {/* TAB 1: SLA Rules Matrix */}
      {activeTab === 'sla_rules' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/90 text-[11px] font-semibold text-slate-500 uppercase tracking-wider border-b border-slate-200 whitespace-nowrap">
                  <th className="py-2.5 px-3">Rule ID</th>
                  <th className="py-2.5 px-3">Collateral Property Type</th>
                  <th className="py-2.5 px-3">Loan Amount Tier</th>
                  <th className="py-2.5 px-3 text-center">Ack SLA</th>
                  <th className="py-2.5 px-3 text-center">Valuation SLA</th>
                  <th className="py-2.5 px-3 text-center">Warning Alert</th>
                  <th className="py-2.5 px-3 text-center">Dual Valuation</th>
                  <th className="py-2.5 px-3 text-center">Max Variance</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {slaList.map((rule, idx) => {
                  const minAmt = typeof rule.loanAmountMin === 'number' ? rule.loanAmountMin : (Number(rule.loanAmountMin) || 0);
                  const maxAmt = typeof rule.loanAmountMax === 'number' ? rule.loanAmountMax : (Number(rule.loanAmountMax) || 10000000);
                  const rowKey = rule.ruleId ? `sla-${rule.ruleId}` : `sla-rule-idx-${idx}`;
                  const isMenuOpen = openConfigMenu?.kind === 'SLA' && openConfigMenu.item.ruleId === rule.ruleId;

                  return (
                    <tr key={rowKey} className="hover:bg-slate-50/80 transition-colors whitespace-nowrap">
                      <td className="py-2.5 px-3">
                        <button
                          type="button"
                          onClick={() => setEditingSlaRule(rule)}
                          className="font-mono font-bold text-indigo-700 hover:text-indigo-900 hover:underline cursor-pointer focus:outline-hidden"
                          title="Configure SLA Rule"
                        >
                          {rule.ruleId || `SLA-${idx + 1}`}
                        </button>
                      </td>

                      <td className="py-2.5 px-3 font-semibold text-slate-900">
                        {rule.propertyType || 'Property'}
                      </td>

                      <td className="py-2.5 px-3 text-slate-600 tabular-nums">
                        {(minAmt || 0).toLocaleString('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })}
                        {' – '}
                        {maxAmt >= 1000000000
                          ? 'Above ₹10 Cr'
                          : (maxAmt || 0).toLocaleString('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })}
                      </td>

                      <td className="py-2.5 px-3 text-center font-semibold text-slate-800 tabular-nums">
                        {rule.ackSlaHours ?? 4} hrs
                      </td>

                      <td className="py-2.5 px-3 text-center font-semibold text-indigo-700 tabular-nums">
                        {rule.completionSlaHours ?? 48} hrs ({Math.round(((rule.completionSlaHours ?? 48) / 24) * 10) / 10}d)
                      </td>

                      <td className="py-2.5 px-3 text-center text-amber-700 font-medium tabular-nums">
                        T - {rule.criticalWarningHours ?? 12} hrs
                      </td>

                      <td className="py-2.5 px-3 text-center">
                        <span
                          className={`inline-block text-[10px] font-bold px-2.5 py-0.5 rounded-full border whitespace-nowrap ${
                            rule.dualValuationMandatory
                              ? 'bg-rose-50 text-rose-700 border-rose-200'
                              : 'bg-slate-100 text-slate-600 border-slate-200'
                          }`}
                        >
                          {rule.dualValuationMandatory ? 'Mandatory' : 'Single Vendor'}
                        </span>
                      </td>

                      <td className="py-2.5 px-3 text-center font-semibold text-slate-800 tabular-nums">
                        ±{rule.maxAllowedVariancePercent ?? 15}%
                      </td>

                      <td className="py-2.5 px-3 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (isMenuOpen) {
                              setOpenConfigMenu(null);
                              return;
                            }
                            const rect = e.currentTarget.getBoundingClientRect();
                            const openUpward = window.innerHeight - rect.bottom < 200;
                            setOpenConfigMenu({
                              kind: 'SLA',
                              item: rule,
                              top: openUpward ? rect.top - 4 : rect.bottom + 4,
                              left: Math.min(rect.right - 192, window.innerWidth - 204),
                              openUpward,
                            });
                          }}
                          className={`px-2.5 py-1 text-xs font-semibold rounded-lg border inline-flex items-center gap-1 transition-colors cursor-pointer ${
                            isMenuOpen
                              ? 'bg-slate-200 border-slate-300 text-slate-900'
                              : 'bg-white hover:bg-slate-100 border-slate-200 text-slate-700'
                          }`}
                          title="More Actions"
                        >
                          <span>More</span>
                          <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: Reason Codes */}
      {activeTab === 'reason_codes' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/90 text-[11px] font-semibold text-slate-500 uppercase tracking-wider border-b border-slate-200 whitespace-nowrap">
                  <th className="py-2.5 px-3">Code Identifier</th>
                  <th className="py-2.5 px-3">Operational Category</th>
                  <th className="py-2.5 px-3">Reason Description</th>
                  <th className="py-2.5 px-3 text-center">Credit Approver Auth</th>
                  <th className="py-2.5 px-3 text-center">Status</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {reasonList.map((rc, idx) => {
                  const code = rc.code || rc.codeId || `RC-${idx + 1}`;
                  const isActive = rc.status === 'ACTIVE';
                  const isMenuOpen = openConfigMenu?.kind === 'REASON' && (openConfigMenu.item.code || openConfigMenu.item.codeId) === code;

                  return (
                    <tr key={`rc-row-${code}-${idx}`} className="hover:bg-slate-50/80 transition-colors whitespace-nowrap">
                      <td className="py-2.5 px-3 font-mono font-bold text-indigo-700">
                        {code}
                      </td>

                      <td className="py-2.5 px-3 text-slate-600">
                        {(rc.category || '').replace(/_/g, ' ')}
                      </td>

                      <td className="py-2.5 px-3 font-semibold text-slate-900">
                        <div className="max-w-[360px] truncate" title={rc.description}>
                          {rc.description}
                        </div>
                      </td>

                      <td className="py-2.5 px-3 text-center">
                        <span
                          className={`inline-block text-[10px] font-bold px-2.5 py-0.5 rounded-full border whitespace-nowrap ${
                            rc.requiresApproverAuth
                              ? 'bg-amber-50 text-amber-700 border-amber-200'
                              : 'bg-slate-100 text-slate-600 border-slate-200'
                          }`}
                        >
                          {rc.requiresApproverAuth ? 'Mandatory' : 'Auto-Logged'}
                        </span>
                      </td>

                      <td className="py-2.5 px-3 text-center">
                        <span
                          className={`inline-block text-[10px] font-bold px-2.5 py-0.5 rounded-full border whitespace-nowrap ${
                            isActive
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-rose-50 text-rose-700 border-rose-200'
                          }`}
                        >
                          {isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>

                      <td className="py-2.5 px-3 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (isMenuOpen) {
                              setOpenConfigMenu(null);
                              return;
                            }
                            const rect = e.currentTarget.getBoundingClientRect();
                            const openUpward = window.innerHeight - rect.bottom < 200;
                            setOpenConfigMenu({
                              kind: 'REASON',
                              item: { ...rc, _resolvedCode: code },
                              top: openUpward ? rect.top - 4 : rect.bottom + 4,
                              left: Math.min(rect.right - 192, window.innerWidth - 204),
                              openUpward,
                            });
                          }}
                          className={`px-2.5 py-1 text-xs font-semibold rounded-lg border inline-flex items-center gap-1 transition-colors cursor-pointer ${
                            isMenuOpen
                              ? 'bg-slate-200 border-slate-300 text-slate-900'
                              : 'bg-white hover:bg-slate-100 border-slate-200 text-slate-700'
                          }`}
                          title="More Actions"
                        >
                          <span>More</span>
                          <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: Connected Source LOS Systems */}
      {activeTab === 'los_adapters' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {losList.map((sys, idx) => {
            const isTesting = testedSystem === sys.systemId;
            const isSuccess = pingSuccessSystem === sys.systemId;

            return (
              <div
                key={sys.systemId || `los-sys-${idx}`}
                className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-600">
                        <Database className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="font-bold text-sm text-slate-900">{sys.systemName}</h4>
                        <span className="text-[11px] text-slate-400 font-mono">{sys.systemCode}</span>
                      </div>
                    </div>

                    <span
                      className={`inline-block text-[10px] font-bold px-2.5 py-0.5 rounded-full border whitespace-nowrap ${
                        sys.status === 'ACTIVE'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-slate-100 text-slate-600 border-slate-200'
                      }`}
                    >
                      {sys.status}
                    </span>
                  </div>

                  <p className="text-xs text-slate-500 mb-4">{sys.description}</p>

                  <div className="bg-slate-50 rounded-xl p-3 border border-slate-200 space-y-1.5 text-xs text-slate-600">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Endpoint Protocol:</span>
                      <span className="font-mono text-slate-800 font-semibold">{sys.protocol}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Sync Interval:</span>
                      <span className="font-semibold text-slate-800">{sys.syncInterval}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Last Telemetry Ping:</span>
                      <span className="font-mono text-slate-500 tabular-nums">{sys.lastSyncTimestamp}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {isSuccess ? (
                      <span className="text-[11px] font-bold text-emerald-600 flex items-center gap-1 tabular-nums">
                        <CheckCircle2 className="w-3.5 h-3.5" /> 200 OK · 14ms
                      </span>
                    ) : (
                      <span className="text-[11px] text-slate-400 tabular-nums">Latency: 18ms</span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingLosSystem(sys)}
                      className="p-1.5 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer transition-colors"
                      title="Configure Adapter"
                    >
                      <Settings2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleTestPing(sys.systemId)}
                      disabled={isTesting}
                      className="bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-semibold py-1.5 px-3 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      {isTesting ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          <span>Testing...</span>
                        </>
                      ) : (
                        <>
                          <Zap className="w-3.5 h-3.5 text-indigo-600" />
                          <span>Test Connectivity</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Floating More Actions Menu for SLA Rules & Reason Codes */}
      {openConfigMenu && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setOpenConfigMenu(null)}
          />
          <div
            style={{
              top: openConfigMenu.top,
              left: openConfigMenu.left,
              transform: openConfigMenu.openUpward ? 'translateY(-100%)' : 'none',
            }}
            className="fixed w-48 bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 z-50 text-left animate-in fade-in zoom-in-95 duration-100"
          >
            {openConfigMenu.kind === 'SLA' ? (
              <button
                type="button"
                onClick={() => {
                  setEditingSlaRule(openConfigMenu.item);
                  setOpenConfigMenu(null);
                }}
                className="w-full text-left px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
              >
                <Edit2 className="w-3.5 h-3.5 text-indigo-600" />
                <span>Configure SLA Rule</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  handleToggleReasonStatus(openConfigMenu.item._resolvedCode);
                  setOpenConfigMenu(null);
                }}
                className={`w-full text-left px-3.5 py-2 text-xs font-medium flex items-center gap-2 cursor-pointer ${
                  openConfigMenu.item.status === 'ACTIVE'
                    ? 'text-amber-700 hover:bg-amber-50'
                    : 'text-emerald-700 hover:bg-emerald-50'
                }`}
              >
                <Power className="w-3.5 h-3.5" />
                <span>
                  {openConfigMenu.item.status === 'ACTIVE' ? 'Mark Inactive' : 'Mark Active'}
                </span>
              </button>
            )}
          </div>
        </>
      )}

      {/* MODAL 1: Edit SLA Rule */}
      {editingSlaRule && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white w-full max-w-lg rounded-xl border border-slate-200 shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
            {/* Sticky White Header */}
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0 bg-white">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
                  <Clock className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-slate-900 leading-tight truncate">
                    Configure SLA TAT Rule
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5 truncate">
                    {editingSlaRule.propertyType} ({editingSlaRule.ruleId})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingSlaRule(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <form id="edit-sla-rule-form" onSubmit={handleSaveEditSla} className="flex-1 overflow-y-auto p-6 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Acknowledgment SLA (Hours) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={72}
                    required
                    value={editingSlaRule.ackSlaHours}
                    onChange={(e) =>
                      setEditingSlaRule({ ...editingSlaRule, ackSlaHours: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 text-xs text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Completion SLA (Hours) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    min={6}
                    max={240}
                    required
                    value={editingSlaRule.completionSlaHours}
                    onChange={(e) =>
                      setEditingSlaRule({ ...editingSlaRule, completionSlaHours: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 text-xs text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Warning Alert Trigger (Hours before TAT)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={48}
                    required
                    value={editingSlaRule.criticalWarningHours}
                    onChange={(e) =>
                      setEditingSlaRule({ ...editingSlaRule, criticalWarningHours: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 text-xs text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Max Allowed Variance (%)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    required
                    value={editingSlaRule.maxAllowedVariancePercent}
                    onChange={(e) =>
                      setEditingSlaRule({ ...editingSlaRule, maxAllowedVariancePercent: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 text-xs text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 px-4 py-3 rounded-lg bg-slate-50 border border-slate-200">
                <div>
                  <p className="text-xs font-semibold text-slate-800">Dual Valuation Mandate</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Require 2 independent valuation agencies for this tier.
                  </p>
                </div>
                <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setEditingSlaRule({ ...editingSlaRule, dualValuationMandatory: true })}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                      editingSlaRule.dualValuationMandatory
                        ? 'bg-blue-600 text-white shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Mandatory
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingSlaRule({ ...editingSlaRule, dualValuationMandatory: false })}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                      !editingSlaRule.dualValuationMandatory
                        ? 'bg-slate-700 text-white shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Optional
                  </button>
                </div>
              </div>
            </form>

            {/* Sticky Footer */}
            <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between shrink-0">
              <button
                type="button"
                onClick={() => setEditingSlaRule(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="edit-sla-rule-form"
                className="px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Save SLA Rule</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: Add SLA Rule */}
      {isAddSlaModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white w-full max-w-lg rounded-xl border border-slate-200 shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
            {/* Sticky White Header */}
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0 bg-white">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
                  <Plus className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-slate-900 leading-tight truncate">
                    Add New SLA Master Tier
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5 truncate">
                    Define TAT and variance limits for collateral appraisal.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAddSlaModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <form id="add-sla-rule-form" onSubmit={handleCreateSlaRule} className="flex-1 overflow-y-auto p-6 space-y-5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Collateral Property Type <span className="text-rose-500">*</span>
                </label>
                <select
                  value={newSlaRule.propertyType}
                  onChange={(e) => setNewSlaRule({ ...newSlaRule, propertyType: e.target.value })}
                  className="w-full px-3 py-2 text-xs text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
                >
                  <option value="Residential Apartment">Residential Apartment</option>
                  <option value="Independent Villa / Row House">Independent Villa / Row House</option>
                  <option value="Commercial Office Space">Commercial Office Space</option>
                  <option value="Retail Commercial Showroom">Retail Commercial Showroom</option>
                  <option value="Industrial Factory / Warehouse">Industrial Factory / Warehouse</option>
                  <option value="Vacant Residential Plot">Vacant Residential Plot</option>
                  <option value="Agricultural Land (Non-Agr Conversion)">Agricultural Land (Non-Agr Conversion)</option>
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Min Loan Exposure (₹)
                  </label>
                  <input
                    type="number"
                    value={newSlaRule.loanAmountMin}
                    onChange={(e) => setNewSlaRule({ ...newSlaRule, loanAmountMin: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-xs text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Max Loan Exposure (₹)
                  </label>
                  <input
                    type="number"
                    value={newSlaRule.loanAmountMax}
                    onChange={(e) => setNewSlaRule({ ...newSlaRule, loanAmountMax: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-xs text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Ack SLA (Hours) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    required
                    value={newSlaRule.ackSlaHours}
                    onChange={(e) => setNewSlaRule({ ...newSlaRule, ackSlaHours: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-xs text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Completion SLA (Hours) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    required
                    value={newSlaRule.completionSlaHours}
                    onChange={(e) => setNewSlaRule({ ...newSlaRule, completionSlaHours: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-xs text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 px-4 py-3 rounded-lg bg-slate-50 border border-slate-200">
                <div>
                  <p className="text-xs font-semibold text-slate-800">Dual Valuation Mandate</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Require 2 independent valuation agencies.
                  </p>
                </div>
                <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setNewSlaRule({ ...newSlaRule, dualValuationMandatory: true })}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                      newSlaRule.dualValuationMandatory
                        ? 'bg-blue-600 text-white shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Mandatory
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewSlaRule({ ...newSlaRule, dualValuationMandatory: false })}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                      !newSlaRule.dualValuationMandatory
                        ? 'bg-slate-700 text-white shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Optional
                  </button>
                </div>
              </div>
            </form>

            {/* Sticky Footer */}
            <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between shrink-0">
              <button
                type="button"
                onClick={() => setIsAddSlaModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="add-sla-rule-form"
                className="px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Create SLA Rule</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: Configure / Edit LOS Adapter */}
      {editingLosSystem && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white w-full max-w-lg rounded-xl border border-slate-200 shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
            {/* Sticky White Header */}
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0 bg-white">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
                  <Database className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-slate-900 leading-tight truncate">
                    Configure LOS Gateway
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5 truncate">
                    {editingLosSystem.systemName} ({editingLosSystem.systemCode})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingLosSystem(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <form id="edit-los-system-form" onSubmit={handleSaveEditLos} className="flex-1 overflow-y-auto p-6 space-y-5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Adapter System Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={editingLosSystem.systemName}
                  onChange={(e) => setEditingLosSystem({ ...editingLosSystem, systemName: e.target.value })}
                  className="w-full px-3 py-2 text-xs text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Protocol &amp; Serialization
                  </label>
                  <select
                    value={editingLosSystem.protocol}
                    onChange={(e) => setEditingLosSystem({ ...editingLosSystem, protocol: e.target.value })}
                    className="w-full px-3 py-2 text-xs text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
                  >
                    <option value="REST / JSON API">REST / JSON API</option>
                    <option value="SOAP / XML WebService">SOAP / XML WebService</option>
                    <option value="Kafka Event Stream">Kafka Event Stream</option>
                    <option value="Webhook / Async Callback">Webhook / Async Callback</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Sync Frequency
                  </label>
                  <select
                    value={editingLosSystem.syncInterval}
                    onChange={(e) => setEditingLosSystem({ ...editingLosSystem, syncInterval: e.target.value })}
                    className="w-full px-3 py-2 text-xs text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
                  >
                    <option value="Real-time Event Webhook">Real-time Event Webhook</option>
                    <option value="Every 5 mins">Every 5 mins</option>
                    <option value="Every 15 mins">Every 15 mins</option>
                    <option value="Every 1 hour">Every 1 hour</option>
                    <option value="Daily Batch at 02:00">Daily Batch at 02:00</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Description / Purpose
                </label>
                <textarea
                  rows={3}
                  value={editingLosSystem.description}
                  onChange={(e) => setEditingLosSystem({ ...editingLosSystem, description: e.target.value })}
                  className="w-full px-3 py-2 text-xs text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 resize-none"
                />
              </div>
            </form>

            {/* Sticky Footer */}
            <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between shrink-0">
              <button
                type="button"
                onClick={() => setEditingLosSystem(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="edit-los-system-form"
                className="px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Update Adapter Config</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 4: Add New LOS Adapter */}
      {isAddLosModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white w-full max-w-lg rounded-xl border border-slate-200 shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
            {/* Sticky White Header */}
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0 bg-white">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
                  <Database className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-slate-900 leading-tight truncate">
                    Connect New Source LOS System
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5 truncate">
                    Register an upstream loan origination system adapter.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAddLosModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <form id="add-los-system-form" onSubmit={handleCreateLosSystem} className="flex-1 overflow-y-auto p-6 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    System Code <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. FINNAXLE-SME"
                    value={newLosSystem.systemCode}
                    onChange={(e) => setNewLosSystem({ ...newLosSystem, systemCode: e.target.value })}
                    className="w-full px-3 py-2 text-xs font-mono font-semibold text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    System Display Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. FinnAxle SME Banking"
                    value={newLosSystem.systemName}
                    onChange={(e) => setNewLosSystem({ ...newLosSystem, systemName: e.target.value })}
                    className="w-full px-3 py-2 text-xs text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Integration Protocol
                  </label>
                  <select
                    value={newLosSystem.protocol}
                    onChange={(e) => setNewLosSystem({ ...newLosSystem, protocol: e.target.value })}
                    className="w-full px-3 py-2 text-xs text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
                  >
                    <option value="REST / JSON API">REST / JSON API</option>
                    <option value="SOAP / XML WebService">SOAP / XML WebService</option>
                    <option value="Kafka Event Stream">Kafka Event Stream</option>
                    <option value="Webhook / Async Callback">Webhook / Async Callback</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Sync Interval
                  </label>
                  <select
                    value={newLosSystem.syncInterval}
                    onChange={(e) => setNewLosSystem({ ...newLosSystem, syncInterval: e.target.value })}
                    className="w-full px-3 py-2 text-xs text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
                  >
                    <option value="Real-time Event Webhook">Real-time Event Webhook</option>
                    <option value="Every 5 mins">Every 5 mins</option>
                    <option value="Every 15 mins">Every 15 mins</option>
                    <option value="Every 1 hour">Every 1 hour</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={newLosSystem.description}
                  onChange={(e) => setNewLosSystem({ ...newLosSystem, description: e.target.value })}
                  placeholder="Details regarding the upstream loan products serviced by this LOS"
                  className="w-full px-3 py-2 text-xs text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 resize-none"
                />
              </div>
            </form>

            {/* Sticky Footer */}
            <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between shrink-0">
              <button
                type="button"
                onClick={() => setIsAddLosModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="add-los-system-form"
                className="px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Register LOS Adapter</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 5: Add Reason Code */}
      {isAddReasonModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white w-full max-w-lg rounded-xl border border-slate-200 shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
            {/* Sticky White Header */}
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0 bg-white">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
                  <Layers className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-slate-900 leading-tight truncate">
                    Add Operational Reason Code
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5 truncate">
                    Standard reason code for audit trails and operational workflows.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAddReasonModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <form id="add-reason-code-form" onSubmit={handleCreateReasonCode} className="flex-1 overflow-y-auto p-6 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Code Identifier <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. RC-DOC-09"
                    value={newReasonCode.code}
                    onChange={(e) => setNewReasonCode({ ...newReasonCode, code: e.target.value })}
                    className="w-full px-3 py-2 text-xs font-mono font-semibold text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Category <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={newReasonCode.category}
                    onChange={(e) => setNewReasonCode({ ...newReasonCode, category: e.target.value as any })}
                    className="w-full px-3 py-2 text-xs text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
                  >
                    <option value="DISCREPANCY_HOLD">Discrepancy Hold</option>
                    <option value="REALLOCATION">Vendor Reallocation</option>
                    <option value="EXCEPTION_WAIVER">Exception Waiver</option>
                    <option value="CANCELLATION">Application Cancellation</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Reason Description <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Encumbrance Certificate mismatch requiring sub-registrar search"
                  value={newReasonCode.description}
                  onChange={(e) => setNewReasonCode({ ...newReasonCode, description: e.target.value })}
                  className="w-full px-3 py-2 text-xs text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
                />
              </div>

              <div className="flex items-center justify-between gap-4 px-4 py-3 rounded-lg bg-slate-50 border border-slate-200">
                <div>
                  <p className="text-xs font-semibold text-slate-800">Credit Approver Authorization</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Requires Senior Risk Manager sign-off when selected.
                  </p>
                </div>
                <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setNewReasonCode({ ...newReasonCode, requiresApproverAuth: true })}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                      newReasonCode.requiresApproverAuth
                        ? 'bg-blue-600 text-white shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Required
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewReasonCode({ ...newReasonCode, requiresApproverAuth: false })}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                      !newReasonCode.requiresApproverAuth
                        ? 'bg-slate-700 text-white shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Standard
                  </button>
                </div>
              </div>
            </form>

            {/* Sticky Footer */}
            <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between shrink-0">
              <button
                type="button"
                onClick={() => setIsAddReasonModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="add-reason-code-form"
                className="px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Create Reason Code</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
