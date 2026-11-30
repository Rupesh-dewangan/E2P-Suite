import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ClipboardCheck,
  Edit3,
  ExternalLink,
  FileSignature,
  Plug,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import {
  AgencyTypeMaster,
  AgreementDraftChecklistMasterItem,
  AgreementLifecycleRequestType,
  AgreementTemplateMaster,
  AgreementVerificationCheckConfig,
} from '../../types';
import {
  AGREEMENT_TEMPLATE_VARIABLES,
  INITIAL_AGREEMENT_TEMPLATES,
  INITIAL_DRAFT_DOC_CHECKLIST_MASTER,
  INITIAL_VERIFICATION_CHECK_CONFIGS,
} from '../../data/agreementWorkflowData';

interface AgreementMastersConfigViewProps {
  mode: 'VERIFICATION_APIS' | 'DOC_CHECKLIST' | 'AGREEMENT_TEMPLATES';
  agencyTypes: AgencyTypeMaster[];
  verificationCheckConfigs: AgreementVerificationCheckConfig[];
  onSaveVerificationCheckConfigs: (configs: AgreementVerificationCheckConfig[]) => void;
  draftDocChecklistMaster: AgreementDraftChecklistMasterItem[];
  onSaveDraftDocChecklistMaster: (items: AgreementDraftChecklistMasterItem[]) => void;
  agreementTemplates?: AgreementTemplateMaster[];
  onSaveAgreementTemplates?: (templates: AgreementTemplateMaster[]) => void;
  onNavigateToAgreementRequests?: () => void;
}

const DRAFT_DOC_CATEGORIES: Array<{
  value: AgreementDraftChecklistMasterItem['category'];
  label: string;
  badgeClass: string;
}> = [
  { value: 'LEGAL_MSA', label: 'Legal / MSA', badgeClass: 'bg-purple-50 text-purple-700 border-purple-200' },
  { value: 'COMMERCIAL_TARIFF', label: 'Commercial / Tariff', badgeClass: 'bg-blue-50 text-blue-700 border-blue-200' },
  { value: 'COMPLIANCE', label: 'Compliance', badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { value: 'SIGNATORY', label: 'Signatory Auth', badgeClass: 'bg-amber-50 text-amber-700 border-amber-200' },
  { value: 'OTHER', label: 'Other', badgeClass: 'bg-slate-100 text-slate-700 border-slate-200' },
];

const VERIFICATION_CATEGORIES: Array<{
  value: AgreementVerificationCheckConfig['category'];
  label: string;
  badgeClass: string;
}> = [
  { value: 'KYC_API', label: 'KYC API', badgeClass: 'bg-sky-50 text-sky-700 border-sky-200' },
  { value: 'TAX_COMPLIANCE', label: 'Tax / ITR', badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  { value: 'RISK_RCU', label: 'Risk / RCU', badgeClass: 'bg-amber-50 text-amber-800 border-amber-200' },
  { value: 'BANK_VERIFY', label: 'Bank Verify', badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { value: 'CUSTOM', label: 'Custom', badgeClass: 'bg-slate-100 text-slate-700 border-slate-200' },
];

const PAYLOAD_SOURCE_OPTIONS: Array<{
  value: NonNullable<AgreementVerificationCheckConfig['payloadSourceField']>;
  label: string;
}> = [
  { value: 'entityPan', label: 'Entity PAN (from Request Gen KYC)' },
  { value: 'gstin', label: 'GSTIN (from Request Gen KYC)' },
  { value: 'udyamNumber', label: 'UDYAM Reg No (from Request Gen KYC)' },
  { value: 'cinOrFirmRegNo', label: 'CIN / LLPIN / Reg No' },
  { value: 'bankAccountNo', label: 'Bank Account / IFSC' },
  { value: 'custom', label: 'Manual / Custom Identifier' },
];

export const AgreementMastersConfigView: React.FC<AgreementMastersConfigViewProps> = ({
  mode,
  agencyTypes,
  verificationCheckConfigs,
  onSaveVerificationCheckConfigs,
  draftDocChecklistMaster,
  onSaveDraftDocChecklistMaster,
  agreementTemplates = INITIAL_AGREEMENT_TEMPLATES,
  onSaveAgreementTemplates = (_templates: AgreementTemplateMaster[]) => {},
  onNavigateToAgreementRequests,
}) => {
  const activeAgencyTypes = useMemo(
    () =>
      agencyTypes.filter(
        (t) => t.isActive === true || (t.isActive === undefined && (t as any).status !== 'Inactive')
      ),
    [agencyTypes]
  );

  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const flashSaved = (msg: string) => {
    setSavedNotice(msg);
    setTimeout(() => {
      setSavedNotice((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  // =========================================================================
  // VERIFICATION APIs MASTER STATE
  // =========================================================================
  const effectiveVerConfigs =
    verificationCheckConfigs && verificationCheckConfigs.length > 0
      ? verificationCheckConfigs
      : INITIAL_VERIFICATION_CHECK_CONFIGS;

  const [editingVerId, setEditingVerId] = useState<string | null>(null);
  const [verCode, setVerCode] = useState('');
  const [verName, setVerName] = useState('');
  const [verCategory, setVerCategory] =
    useState<AgreementVerificationCheckConfig['category']>('KYC_API');
  const [verMode, setVerMode] =
    useState<AgreementVerificationCheckConfig['executionMode']>('API');
  const [verProvider, setVerProvider] = useState('');
  const [verEndpoint, setVerEndpoint] = useState('');
  const [verMethod, setVerMethod] = useState<'POST' | 'GET'>('POST');
  const [verAuthType, setVerAuthType] =
    useState<AgreementVerificationCheckConfig['authType']>('API_KEY');
  const [verSourceField, setVerSourceField] =
    useState<NonNullable<AgreementVerificationCheckConfig['payloadSourceField']>>('custom');
  const [verActionLabel, setVerActionLabel] = useState('');
  const [verTimeoutMs, setVerTimeoutMs] = useState('5000');
  const [verMandatory, setVerMandatory] = useState(true);
  const [verAgencyTypes, setVerAgencyTypes] = useState<string[]>(['ALL']);
  const [verDescription, setVerDescription] = useState('');

  // =========================================================================
  // DOCUMENT CHECKLIST MASTER STATE
  // =========================================================================
  const effectiveChecklist =
    draftDocChecklistMaster && draftDocChecklistMaster.length > 0
      ? draftDocChecklistMaster
      : INITIAL_DRAFT_DOC_CHECKLIST_MASTER;

  const [editingDocId, setEditingDocId] = useState<string | null>(null);
  const [docName, setDocName] = useState('');
  const [docCategory, setDocCategory] =
    useState<AgreementDraftChecklistMasterItem['category']>('LEGAL_MSA');
  const [docMandatory, setDocMandatory] = useState(true);
  const [docAgencyTypes, setDocAgencyTypes] = useState<string[]>(['ALL']);
  const [docDescription, setDocDescription] = useState('');

  // =========================================================================
  // AGREEMENT TEMPLATES MASTER STATE
  // =========================================================================
  const effectiveTemplates =
    agreementTemplates && agreementTemplates.length > 0
      ? agreementTemplates
      : INITIAL_AGREEMENT_TEMPLATES;

  const [editingTplId, setEditingTplId] = useState<string | null>(null);
  const [tplCode, setTplCode] = useState('');
  const [tplName, setTplName] = useState('');
  const [tplVersion, setTplVersion] = useState('v1.0');
  const [tplRequestTypes, setTplRequestTypes] = useState<
    Array<'ALL' | AgreementLifecycleRequestType>
  >(['NEW']);
  const [tplAgencyTypes, setTplAgencyTypes] = useState<string[]>(['ALL']);
  const [tplDescription, setTplDescription] = useState('');
  const [tplBody, setTplBody] = useState('');

  const resetTplForm = () => {
    setEditingTplId(null);
    setTplCode('');
    setTplName('');
    setTplVersion('v1.0');
    setTplRequestTypes(['NEW']);
    setTplAgencyTypes(['ALL']);
    setTplDescription('');
    setTplBody('');
    setFormError(null);
  };

  const toggleTplRequestType = (reqType: 'ALL' | AgreementLifecycleRequestType) => {
    if (reqType === 'ALL') {
      setTplRequestTypes(['ALL']);
      return;
    }
    const next = tplRequestTypes.filter((r) => r !== 'ALL');
    if (next.includes(reqType)) {
      const removed = next.filter((r) => r !== reqType);
      setTplRequestTypes(removed.length === 0 ? ['ALL'] : removed);
    } else {
      setTplRequestTypes([...next, reqType]);
    }
  };

  const handleSaveTemplate = () => {
    const code = tplCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '-');
    const name = tplName.trim();
    const body = tplBody.trim();
    if (!code || !name || !body) {
      setFormError('Template Code, Template Name, and Template Body Content are required.');
      return;
    }
    setFormError(null);
    const today = new Date().toISOString().split('T')[0];
    const payload: AgreementTemplateMaster = {
      id: editingTplId || `TPL-${Date.now()}`,
      templateCode: code,
      templateName: name,
      version: tplVersion.trim() || 'v1.0',
      requestTypes: tplRequestTypes.length > 0 ? tplRequestTypes : ['ALL'],
      applicableAgencyTypes: tplAgencyTypes.length > 0 ? tplAgencyTypes : ['ALL'],
      bodyTemplate: body,
      description: tplDescription.trim() || undefined,
      isActive: true,
      updatedAt: today,
      updatedBy: 'Admin / Legal',
    };
    const updated = editingTplId
      ? effectiveTemplates.map((t) => (t.id === editingTplId ? { ...t, ...payload } : t))
      : [...effectiveTemplates, payload];
    onSaveAgreementTemplates(updated);
    flashSaved(editingTplId ? `Updated template ${code}` : `Added agreement template ${code}`);
    resetTplForm();
  };

  const handleEditTemplate = (tpl: AgreementTemplateMaster) => {
    setEditingTplId(tpl.id);
    setTplCode(tpl.templateCode);
    setTplName(tpl.templateName);
    setTplVersion(tpl.version || 'v1.0');
    setTplRequestTypes(tpl.requestTypes?.length ? tpl.requestTypes : ['ALL']);
    setTplAgencyTypes(tpl.applicableAgencyTypes?.length ? tpl.applicableAgencyTypes : ['ALL']);
    setTplDescription(tpl.description || '');
    setTplBody(tpl.bodyTemplate);
    setFormError(null);
  };

  useEffect(() => {
    setFormError(null);
    setSavedNotice(null);
  }, [mode]);

  const resetVerForm = () => {
    setEditingVerId(null);
    setVerCode('');
    setVerName('');
    setVerCategory('KYC_API');
    setVerMode('API');
    setVerProvider('');
    setVerEndpoint('');
    setVerMethod('POST');
    setVerAuthType('API_KEY');
    setVerSourceField('custom');
    setVerActionLabel('');
    setVerTimeoutMs('5000');
    setVerMandatory(true);
    setVerAgencyTypes(['ALL']);
    setVerDescription('');
    setFormError(null);
  };

  const resetDocForm = () => {
    setEditingDocId(null);
    setDocName('');
    setDocCategory('LEGAL_MSA');
    setDocMandatory(true);
    setDocAgencyTypes(['ALL']);
    setDocDescription('');
    setFormError(null);
  };

  const toggleAgencyTypeSelection = (
    current: string[],
    setter: React.Dispatch<React.SetStateAction<string[]>>,
    code: string
  ) => {
    if (code === 'ALL') {
      setter(['ALL']);
      return;
    }
    const next = current.filter((c) => c !== 'ALL');
    if (next.includes(code)) {
      const removed = next.filter((c) => c !== code);
      setter(removed.length === 0 ? ['ALL'] : removed);
    } else {
      setter([...next, code]);
    }
  };

  const handleSaveVerItem = () => {
    const code = verCode.trim().toUpperCase().replace(/[^A-Z0-9_]/g, '_');
    const name = verName.trim();
    const endpoint = verEndpoint.trim();
    if (!code || !name) {
      setFormError('Check Code and Display Name are required.');
      return;
    }
    if (verMode !== 'MANUAL' && !endpoint) {
      setFormError('API Endpoint URL is required for API / Workflow verification checks.');
      return;
    }
    setFormError(null);

    const payload: AgreementVerificationCheckConfig = {
      id: editingVerId || `VER-CFG-${Date.now()}`,
      checkCode: code,
      checkName: name,
      category: verCategory,
      executionMode: verMode,
      providerName: verProvider.trim() || (verMode === 'MANUAL' ? 'Internal Ops' : 'MyBank API Gateway'),
      apiEndpoint: endpoint || 'internal://manual-verification',
      httpMethod: verMethod,
      authType: verAuthType,
      payloadSourceField: verSourceField,
      actionLabel: verActionLabel.trim() || `Validate ${code}`,
      timeoutMs: Math.max(1000, Number(verTimeoutMs) || 5000),
      mandatory: verMandatory,
      applicableAgencyTypes: verAgencyTypes.length > 0 ? verAgencyTypes : ['ALL'],
      description: verDescription.trim() || undefined,
      isActive: true,
    };

    const updated = editingVerId
      ? effectiveVerConfigs.map((item) => (item.id === editingVerId ? { ...item, ...payload } : item))
      : [...effectiveVerConfigs, payload];

    onSaveVerificationCheckConfigs(updated);
    flashSaved(editingVerId ? `Updated verification check ${code}` : `Added verification check ${code}`);
    resetVerForm();
  };

  const handleEditVerItem = (cfg: AgreementVerificationCheckConfig) => {
    setEditingVerId(cfg.id);
    setVerCode(cfg.checkCode);
    setVerName(cfg.checkName);
    setVerCategory(cfg.category);
    setVerMode(cfg.executionMode);
    setVerProvider(cfg.providerName);
    setVerEndpoint(cfg.apiEndpoint);
    setVerMethod(cfg.httpMethod);
    setVerAuthType(cfg.authType);
    setVerSourceField(cfg.payloadSourceField || 'custom');
    setVerActionLabel(cfg.actionLabel || '');
    setVerTimeoutMs(String(cfg.timeoutMs || 5000));
    setVerMandatory(cfg.mandatory);
    setVerAgencyTypes(cfg.applicableAgencyTypes?.length ? cfg.applicableAgencyTypes : ['ALL']);
    setVerDescription(cfg.description || '');
    setFormError(null);
  };

  const handleSaveDocItem = () => {
    const trimmedName = docName.trim();
    if (!trimmedName) {
      setFormError('Document Name is required.');
      return;
    }
    setFormError(null);

    const payload: AgreementDraftChecklistMasterItem = {
      id: editingDocId || `DOC-CHK-${Date.now()}`,
      docName: trimmedName,
      category: docCategory,
      mandatory: docMandatory,
      applicableAgencyTypes: docAgencyTypes.length > 0 ? docAgencyTypes : ['ALL'],
      description: docDescription.trim() || undefined,
      isActive: true,
    };

    const updated = editingDocId
      ? effectiveChecklist.map((item) => (item.id === editingDocId ? { ...item, ...payload } : item))
      : [...effectiveChecklist, payload];

    onSaveDraftDocChecklistMaster(updated);
    flashSaved(editingDocId ? `Updated "${trimmedName}"` : `Added "${trimmedName}" to checklist`);
    resetDocForm();
  };

  const handleEditDocItem = (item: AgreementDraftChecklistMasterItem) => {
    setEditingDocId(item.id);
    setDocName(item.docName);
    setDocCategory(item.category);
    setDocMandatory(item.mandatory);
    setDocAgencyTypes(item.applicableAgencyTypes?.length ? item.applicableAgencyTypes : ['ALL']);
    setDocDescription(item.description || '');
    setFormError(null);
  };

  const formatAgencyTypeBadges = (types?: string[]) => {
    if (!types || types.length === 0 || types.includes('ALL')) {
      return 'All Agency Types';
    }
    return types
      .map((code) => activeAgencyTypes.find((at) => at.typeCode === code)?.typeName || code)
      .join(', ');
  };

  if (mode === 'AGREEMENT_TEMPLATES') {
    const activeTplCount = effectiveTemplates.filter((t) => t.isActive !== false).length;
    return (
      <div className="space-y-5">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-purple-600 text-white flex items-center justify-center shadow-xs shrink-0">
              <FileSignature className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 tracking-tight">
                Agreement Templates Master
              </h2>
              <p className="text-xs text-slate-500">
                Predefined Legal MSA &amp; Addendum templates with dynamic variable placeholders merged at Legal Concurrence ({activeTplCount} active)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {savedNotice && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {savedNotice}
              </span>
            )}
            <button
              type="button"
              onClick={() => {
                onSaveAgreementTemplates(INITIAL_AGREEMENT_TEMPLATES);
                resetTplForm();
                flashSaved('Restored default Agreement Templates');
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
              <span>Reset Defaults</span>
            </button>
            {onNavigateToAgreementRequests && (
              <button
                type="button"
                onClick={onNavigateToAgreementRequests}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
              >
                <span>Agreement Requests</span>
                <ExternalLink className="w-3.5 h-3.5 text-slate-500" />
              </button>
            )}
          </div>
        </div>

        {/* Add / Edit Template Form */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3.5">
          <div className="flex items-center justify-between">
            <div className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              {editingTplId ? 'Edit Agreement Template' : 'Create Predefined Agreement Template'}
            </div>
            {editingTplId && (
              <button
                type="button"
                onClick={resetTplForm}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Cancel Edit</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Template Code *
              </label>
              <input
                type="text"
                value={tplCode}
                onChange={(e) => setTplCode(e.target.value.toUpperCase())}
                placeholder="e.g., VAL-MSA-V5"
                className="w-full px-3 py-2 text-xs font-mono uppercase bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-purple-500"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Template Name *
              </label>
              <input
                type="text"
                value={tplName}
                onChange={(e) => setTplName(e.target.value)}
                placeholder="e.g., MyBank Standard Valuer Empanelment MSA v5.0"
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-purple-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Version
              </label>
              <input
                type="text"
                value={tplVersion}
                onChange={(e) => setTplVersion(e.target.value)}
                placeholder="v1.0"
                className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-purple-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Applicable Request Types
              </label>
              <div className="flex flex-wrap items-center gap-1.5">
                {(['ALL', 'NEW', 'RENEWAL', 'AMENDMENT'] as const).map((rt) => {
                  const active =
                    rt === 'ALL'
                      ? tplRequestTypes.includes('ALL')
                      : !tplRequestTypes.includes('ALL') && tplRequestTypes.includes(rt);
                  const label =
                    rt === 'ALL'
                      ? 'All Request Types'
                      : rt === 'NEW'
                      ? 'New Empanelment'
                      : rt === 'RENEWAL'
                      ? 'Renewal'
                      : 'Amendment';
                  return (
                    <button
                      key={rt}
                      type="button"
                      onClick={() => toggleTplRequestType(rt)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                        active
                          ? 'bg-purple-600 text-white border-purple-600'
                          : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Applicable Agency Types
              </label>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => toggleAgencyTypeSelection(tplAgencyTypes, setTplAgencyTypes, 'ALL')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                    tplAgencyTypes.includes('ALL')
                      ? 'bg-purple-600 text-white border-purple-600'
                      : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  All Agency Types
                </button>
                {activeAgencyTypes.map((at) => {
                  const selected =
                    !tplAgencyTypes.includes('ALL') && tplAgencyTypes.includes(at.typeCode);
                  return (
                    <button
                      key={at.typeCode}
                      type="button"
                      onClick={() =>
                        toggleAgencyTypeSelection(tplAgencyTypes, setTplAgencyTypes, at.typeCode)
                      }
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                        selected
                          ? 'bg-purple-600 text-white border-purple-600'
                          : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      {at.typeName}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Click-to-Insert Dynamic Merge Variables */}
          <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 space-y-2">
            <div className="text-[11px] font-semibold text-slate-700">
              Dynamic Request Variables (click any tag to insert into template body):
            </div>
            <div className="flex flex-wrap gap-1.5">
              {AGREEMENT_TEMPLATE_VARIABLES.map((v) => (
                <button
                  key={v.token}
                  type="button"
                  onClick={() =>
                    setTplBody((prev) => (prev ? `${prev}${prev.endsWith(' ') || prev.endsWith('\n') ? '' : ' '}${v.token}` : v.token))
                  }
                  title={v.description}
                  className="px-2 py-0.5 rounded bg-white hover:bg-purple-50 text-purple-800 border border-purple-200 text-[10px] font-mono font-semibold cursor-pointer transition-colors"
                >
                  {v.token}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
              Predefined Legal Template Content *
            </label>
            <textarea
              rows={10}
              value={tplBody}
              onChange={(e) => setTplBody(e.target.value)}
              placeholder="Write standard agreement clauses using {{AGENCY_NAME}}, {{ENTITY_PAN}}, {{CHARGES_MATRIX_TABLE}}, {{EXTRA_CHARGES_TABLE}}..."
              className="w-full px-3 py-2.5 text-xs font-mono leading-relaxed bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-purple-500"
            />
          </div>

          {formError && <div className="text-xs text-rose-600 font-medium">{formError}</div>}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <input
              type="text"
              value={tplDescription}
              onChange={(e) => setTplDescription(e.target.value)}
              placeholder="Optional template usage notes for Legal team..."
              className="flex-1 min-w-[240px] px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg"
            />
            <button
              type="button"
              onClick={handleSaveTemplate}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold cursor-pointer shrink-0"
            >
              {editingTplId ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
              <span>{editingTplId ? 'Update Template' : 'Save Agreement Template'}</span>
            </button>
          </div>
        </div>

        {/* Templates Table */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="py-2.5 px-3">Template</th>
                  <th className="py-2.5 px-3">Request Type</th>
                  <th className="py-2.5 px-3">Agency Type</th>
                  <th className="py-2.5 px-3 text-center">Status</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {effectiveTemplates.map((tpl) => (
                  <tr
                    key={tpl.id}
                    className={
                      tpl.isActive !== false ? 'bg-white hover:bg-slate-50/70' : 'bg-slate-50/60 opacity-65'
                    }
                  >
                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-purple-50 text-purple-800 border border-purple-200">
                          {tpl.templateCode}
                        </span>
                        <span className="font-semibold text-slate-900">{tpl.templateName}</span>
                        <span className="font-mono text-[10px] text-slate-500">{tpl.version}</span>
                      </div>
                      {tpl.description && (
                        <div className="text-[11px] text-slate-500 mt-0.5">{tpl.description}</div>
                      )}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap text-[11px] text-slate-700 font-medium">
                      {tpl.requestTypes.includes('ALL')
                        ? 'All Requests'
                        : tpl.requestTypes
                            .map((r) => (r === 'NEW' ? 'New' : r === 'RENEWAL' ? 'Renewal' : 'Amendment'))
                            .join(', ')}
                    </td>
                    <td className="py-2.5 px-3 text-[11px] text-slate-600">
                      {formatAgencyTypeBadges(tpl.applicableAgencyTypes)}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <button
                        type="button"
                        onClick={() => {
                          const updated = effectiveTemplates.map((t) =>
                            t.id === tpl.id ? { ...t, isActive: !t.isActive } : t
                          );
                          onSaveAgreementTemplates(updated);
                          flashSaved(`${tpl.templateCode} marked ${tpl.isActive ? 'disabled' : 'active'}`);
                        }}
                        className={`px-2 py-0.5 rounded text-[10px] font-semibold border cursor-pointer ${
                          tpl.isActive !== false
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-slate-100 text-slate-500 border-slate-200'
                        }`}
                      >
                        {tpl.isActive !== false ? 'Active' : 'Disabled'}
                      </button>
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleEditTemplate(tpl)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-purple-700 hover:bg-purple-50 cursor-pointer"
                          title="Edit template"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const updated = effectiveTemplates.filter((t) => t.id !== tpl.id);
                            onSaveAgreementTemplates(updated);
                            if (editingTplId === tpl.id) resetTplForm();
                            flashSaved(`Removed template ${tpl.templateCode}`);
                          }}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-rose-700 hover:bg-rose-50 cursor-pointer"
                          title="Delete template"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  if (mode === 'VERIFICATION_APIS') {
    const activeCount = effectiveVerConfigs.filter((c) => c.isActive).length;
    return (
      <div className="space-y-5">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-teal-600 text-white flex items-center justify-center shadow-xs shrink-0">
              <Plug className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 tracking-tight">
                Verification APIs Master
              </h2>
              <p className="text-xs text-slate-500">
                Configure post-NCM KYC, tax, bank, and RCU verification checks &amp; gateway endpoints ({activeCount} active)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {savedNotice && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {savedNotice}
              </span>
            )}
            <button
              type="button"
              onClick={() => {
                onSaveVerificationCheckConfigs(INITIAL_VERIFICATION_CHECK_CONFIGS);
                resetVerForm();
                flashSaved('Restored default Verification APIs');
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
              <span>Reset Defaults</span>
            </button>
            {onNavigateToAgreementRequests && (
              <button
                type="button"
                onClick={onNavigateToAgreementRequests}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
              >
                <span>Agreement Requests</span>
                <ExternalLink className="w-3.5 h-3.5 text-slate-500" />
              </button>
            )}
          </div>
        </div>

        {/* Add / Edit Verification Check Form */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3.5">
          <div className="flex items-center justify-between">
            <div className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              {editingVerId ? 'Edit Verification Check & API' : 'Add Verification Check / API'}
            </div>
            {editingVerId && (
              <button
                type="button"
                onClick={resetVerForm}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Cancel Edit</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Check Code *
              </label>
              <input
                type="text"
                value={verCode}
                onChange={(e) => setVerCode(e.target.value.toUpperCase())}
                placeholder="e.g., PAN, GST, UDYAM, ITR"
                className="w-full px-3 py-2 text-xs font-mono uppercase bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-teal-500"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Check Display Name *
              </label>
              <input
                type="text"
                value={verName}
                onChange={(e) => setVerName(e.target.value)}
                placeholder="e.g., MCA Director & DIN Verification"
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-teal-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Category
              </label>
              <select
                value={verCategory}
                onChange={(e) =>
                  setVerCategory(e.target.value as AgreementVerificationCheckConfig['category'])
                }
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-teal-500"
              >
                {VERIFICATION_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Execution Mode
              </label>
              <select
                value={verMode}
                onChange={(e) =>
                  setVerMode(e.target.value as AgreementVerificationCheckConfig['executionMode'])
                }
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg"
              >
                <option value="API">Sync Validation API</option>
                <option value="WORKFLOW_API">Async / Workflow API</option>
                <option value="MANUAL">Manual Verification</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Provider / Gateway
              </label>
              <input
                type="text"
                value={verProvider}
                onChange={(e) => setVerProvider(e.target.value)}
                placeholder="e.g., NSDL / Perfios"
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                HTTP Method
              </label>
              <select
                value={verMethod}
                onChange={(e) => setVerMethod(e.target.value as 'POST' | 'GET')}
                className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg"
              >
                <option value="POST">POST</option>
                <option value="GET">GET</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                API Endpoint URL *
              </label>
              <input
                type="text"
                value={verEndpoint}
                onChange={(e) => setVerEndpoint(e.target.value)}
                placeholder="https://api.mybank.internal/kyc/v2/..."
                className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Auth Mechanism
              </label>
              <select
                value={verAuthType}
                onChange={(e) =>
                  setVerAuthType(e.target.value as AgreementVerificationCheckConfig['authType'])
                }
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg"
              >
                <option value="API_KEY">API Key Header</option>
                <option value="BEARER_TOKEN">Bearer Token</option>
                <option value="OAUTH2">OAuth 2.0 Client</option>
                <option value="HMAC_SIGNATURE">HMAC Signature</option>
                <option value="NONE">None / Internal</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Payload Source Field
              </label>
              <select
                value={verSourceField}
                onChange={(e) => setVerSourceField(e.target.value as any)}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg"
              >
                {PAYLOAD_SOURCE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Action Button Label
              </label>
              <input
                type="text"
                value={verActionLabel}
                onChange={(e) => setVerActionLabel(e.target.value)}
                placeholder="e.g., Validate PAN"
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Timeout (ms)
              </label>
              <input
                type="number"
                value={verTimeoutMs}
                onChange={(e) => setVerTimeoutMs(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-center">
            <div className="md:col-span-2">
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Applicable Agency Types
              </label>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => toggleAgencyTypeSelection(verAgencyTypes, setVerAgencyTypes, 'ALL')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                    verAgencyTypes.includes('ALL')
                      ? 'bg-teal-600 text-white border-teal-600'
                      : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  All Agency Types
                </button>
                {activeAgencyTypes.map((at) => {
                  const selected =
                    !verAgencyTypes.includes('ALL') && verAgencyTypes.includes(at.typeCode);
                  return (
                    <button
                      key={at.typeCode}
                      type="button"
                      onClick={() =>
                        toggleAgencyTypeSelection(verAgencyTypes, setVerAgencyTypes, at.typeCode)
                      }
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                        selected
                          ? 'bg-teal-600 text-white border-teal-600'
                          : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      {at.typeName}
                    </button>
                  );
                })}
              </div>
            </div>
            <label className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={verMandatory}
                onChange={(e) => setVerMandatory(e.target.checked)}
                className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
              />
              <span>Mandatory before Legal</span>
            </label>
          </div>

          {formError && (
            <div className="text-xs text-rose-600 font-medium">{formError}</div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <input
              type="text"
              value={verDescription}
              onChange={(e) => setVerDescription(e.target.value)}
              placeholder="Optional verification description or SOP notes..."
              className="flex-1 min-w-[240px] px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg"
            />
            <button
              type="button"
              onClick={handleSaveVerItem}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold cursor-pointer shrink-0"
            >
              {editingVerId ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
              <span>{editingVerId ? 'Update Check & API' : 'Add Verification Check'}</span>
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="py-2.5 px-3">Check &amp; Provider</th>
                  <th className="py-2.5 px-3">API Endpoint &amp; Auth</th>
                  <th className="py-2.5 px-3">Agency Types</th>
                  <th className="py-2.5 px-3 text-center">Mandatory</th>
                  <th className="py-2.5 px-3 text-center">Status</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {effectiveVerConfigs.map((cfg) => {
                  const catMeta =
                    VERIFICATION_CATEGORIES.find((c) => c.value === cfg.category) ||
                    VERIFICATION_CATEGORIES[4];
                  return (
                    <tr
                      key={cfg.id}
                      className={cfg.isActive ? 'bg-white hover:bg-slate-50/70' : 'bg-slate-50/60 opacity-65'}
                    >
                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-800 border border-slate-200">
                            {cfg.checkCode}
                          </span>
                          <span className="font-semibold text-slate-900">{cfg.checkName}</span>
                        </div>
                        <div className="flex items-center gap-2 mt-1">
                          <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border ${catMeta.badgeClass}`}>
                            {catMeta.label}
                          </span>
                          <span className="text-[11px] text-slate-500">{cfg.providerName}</span>
                        </div>
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="font-mono text-[11px] text-slate-700 break-all">
                          <span className="font-bold text-teal-700 mr-1">{cfg.httpMethod}</span>
                          {cfg.apiEndpoint}
                        </div>
                        <div className="text-[10px] text-slate-500 mt-0.5 font-mono">
                          Auth: {cfg.authType} • Timeout: {cfg.timeoutMs}ms
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-slate-600 text-[11px]">
                        {formatAgencyTypeBadges(cfg.applicableAgencyTypes)}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <button
                          type="button"
                          onClick={() => {
                            const updated = effectiveVerConfigs.map((m) =>
                              m.id === cfg.id ? { ...m, mandatory: !m.mandatory } : m
                            );
                            onSaveVerificationCheckConfigs(updated);
                            flashSaved(`Updated mandatory rule for ${cfg.checkCode}`);
                          }}
                          className={`px-2 py-0.5 rounded text-[10px] font-semibold border cursor-pointer ${
                            cfg.mandatory
                              ? 'bg-rose-50 text-rose-700 border-rose-200'
                              : 'bg-slate-100 text-slate-600 border-slate-200'
                          }`}
                        >
                          {cfg.mandatory ? 'Mandatory' : 'Optional'}
                        </button>
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <button
                          type="button"
                          onClick={() => {
                            const updated = effectiveVerConfigs.map((m) =>
                              m.id === cfg.id ? { ...m, isActive: !m.isActive } : m
                            );
                            onSaveVerificationCheckConfigs(updated);
                            flashSaved(`${cfg.checkCode} marked ${cfg.isActive ? 'disabled' : 'active'}`);
                          }}
                          className={`px-2 py-0.5 rounded text-[10px] font-semibold border cursor-pointer ${
                            cfg.isActive
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-slate-100 text-slate-500 border-slate-200'
                          }`}
                        >
                          {cfg.isActive ? 'Active' : 'Disabled'}
                        </button>
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleEditVerItem(cfg)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-blue-700 hover:bg-blue-50 cursor-pointer"
                            title="Edit check"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const updated = effectiveVerConfigs.filter((m) => m.id !== cfg.id);
                              onSaveVerificationCheckConfigs(updated);
                              if (editingVerId === cfg.id) resetVerForm();
                              flashSaved(`Removed ${cfg.checkCode}`);
                            }}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-700 hover:bg-rose-50 cursor-pointer"
                            title="Delete check"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // DOCUMENT CHECKLIST MASTER VIEW
  // =========================================================================
  const activeDocCount = effectiveChecklist.filter((d) => d.isActive).length;
  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-xs shrink-0">
            <ClipboardCheck className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">
              Document Checklist Master
            </h2>
            <p className="text-xs text-slate-500">
              Define mandatory &amp; optional empanelment documents mapped to each Agency Type ({activeDocCount} active)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {savedNotice && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {savedNotice}
            </span>
          )}
          <button
            type="button"
            onClick={() => {
              onSaveDraftDocChecklistMaster(INITIAL_DRAFT_DOC_CHECKLIST_MASTER);
              resetDocForm();
              flashSaved('Restored default Document Checklist');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
            <span>Reset Defaults</span>
          </button>
          {onNavigateToAgreementRequests && (
            <button
              type="button"
              onClick={onNavigateToAgreementRequests}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
            >
              <span>Agreement Requests</span>
              <ExternalLink className="w-3.5 h-3.5 text-slate-500" />
            </button>
          )}
        </div>
      </div>

      {/* Add / Edit Document Form */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3.5">
        <div className="flex items-center justify-between">
          <div className="text-xs font-bold text-slate-800 uppercase tracking-wider">
            {editingDocId ? 'Edit Checklist Document' : 'Add Checklist Document'}
          </div>
          {editingDocId && (
            <button
              type="button"
              onClick={resetDocForm}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>Cancel Edit</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="md:col-span-2">
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
              Document Name *
            </label>
            <input
              type="text"
              value={docName}
              onChange={(e) => setDocName(e.target.value)}
              placeholder="e.g., IBBI Valuer Entity Registration Certificate"
              className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
              Category
            </label>
            <select
              value={docCategory}
              onChange={(e) =>
                setDocCategory(e.target.value as AgreementDraftChecklistMasterItem['category'])
              }
              className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
            >
              {DRAFT_DOC_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-center">
          <div className="md:col-span-2">
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
              Applicable Agency Types
            </label>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => toggleAgencyTypeSelection(docAgencyTypes, setDocAgencyTypes, 'ALL')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                  docAgencyTypes.includes('ALL')
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                }`}
              >
                All Agency Types
              </button>
              {activeAgencyTypes.map((at) => {
                const selected =
                  !docAgencyTypes.includes('ALL') && docAgencyTypes.includes(at.typeCode);
                return (
                  <button
                    key={at.typeCode}
                    type="button"
                    onClick={() =>
                      toggleAgencyTypeSelection(docAgencyTypes, setDocAgencyTypes, at.typeCode)
                    }
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                      selected
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    {at.typeName}
                  </button>
                );
              })}
            </div>
          </div>
          <label className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={docMandatory}
              onChange={(e) => setDocMandatory(e.target.checked)}
              className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            <span>Mandatory for Mapped Agency Type</span>
          </label>
        </div>

        {formError && <div className="text-xs text-rose-600 font-medium">{formError}</div>}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <input
            type="text"
            value={docDescription}
            onChange={(e) => setDocDescription(e.target.value)}
            placeholder="Optional collection instructions or compliance guidance..."
            className="flex-1 min-w-[240px] px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg"
          />
          <button
            type="button"
            onClick={handleSaveDocItem}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer shrink-0"
          >
            {editingDocId ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
            <span>{editingDocId ? 'Update Document' : 'Add Document'}</span>
          </button>
        </div>
      </div>

      {/* Checklist Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                <th className="py-2.5 px-3">Document Name</th>
                <th className="py-2.5 px-3">Category</th>
                <th className="py-2.5 px-3">Applicable Agency Types</th>
                <th className="py-2.5 px-3 text-center">Mandatory</th>
                <th className="py-2.5 px-3 text-center">Status</th>
                <th className="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {effectiveChecklist.map((item) => {
                const catMeta =
                  DRAFT_DOC_CATEGORIES.find((c) => c.value === item.category) ||
                  DRAFT_DOC_CATEGORIES[4];
                return (
                  <tr
                    key={item.id}
                    className={item.isActive ? 'bg-white hover:bg-slate-50/70' : 'bg-slate-50/60 opacity-65'}
                  >
                    <td className="py-2.5 px-3">
                      <div className="font-semibold text-slate-900">{item.documentName}</div>
                      {item.description && (
                        <div className="text-[11px] text-slate-500 mt-0.5">{item.description}</div>
                      )}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span
                        className={`inline-block text-[10px] font-semibold px-2 py-0.5 rounded border ${catMeta.badgeClass}`}
                      >
                        {catMeta.label}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-slate-600 text-[11px]">
                      {formatAgencyTypeBadges(item.applicableAgencyTypes)}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <button
                        type="button"
                        onClick={() => {
                          const updated = effectiveChecklist.map((d) =>
                            d.id === item.id ? { ...d, mandatory: !d.mandatory } : d
                          );
                          onSaveDraftDocChecklistMaster(updated);
                          flashSaved(`Updated mandatory rule for "${item.documentName}"`);
                        }}
                        className={`px-2 py-0.5 rounded text-[10px] font-semibold border cursor-pointer ${
                          item.mandatory
                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                            : 'bg-slate-100 text-slate-600 border-slate-200'
                        }`}
                      >
                        {item.mandatory ? 'Mandatory' : 'Optional'}
                      </button>
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <button
                        type="button"
                        onClick={() => {
                          const updated = effectiveChecklist.map((d) =>
                            d.id === item.id ? { ...d, isActive: !d.isActive } : d
                          );
                          onSaveDraftDocChecklistMaster(updated);
                          flashSaved(`"${item.documentName}" marked ${item.isActive ? 'disabled' : 'active'}`);
                        }}
                        className={`px-2 py-0.5 rounded text-[10px] font-semibold border cursor-pointer ${
                          item.isActive
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-slate-100 text-slate-500 border-slate-200'
                        }`}
                      >
                        {item.isActive ? 'Active' : 'Disabled'}
                      </button>
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleEditDocItem(item)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-blue-700 hover:bg-blue-50 cursor-pointer"
                          title="Edit document"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const updated = effectiveChecklist.filter((d) => d.id !== item.id);
                            onSaveDraftDocChecklistMaster(updated);
                            if (editingDocId === item.id) resetDocForm();
                            flashSaved(`Removed "${item.documentName}"`);
                          }}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-rose-700 hover:bg-rose-50 cursor-pointer"
                          title="Delete document"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
