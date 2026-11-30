import React, { useState, useMemo } from 'react';
import {
  FileText,
  Plus,
  Search,
  Edit2,
  Trash2,
  X,
  AlertCircle,
  Layers,
  ChevronDown,
  RotateCcw,
  Filter,
  Power,
} from 'lucide-react';
import { InitiationCodeMaster, AgencyTypeMaster } from '../../types';
import { INITIAL_AGENCY_TYPE_MASTERS } from '../../data/mockData';

interface InitiationCodeMasterManagementProps {
  initiationCodes: InitiationCodeMaster[];
  agencyTypes?: AgencyTypeMaster[];
  onAddInitiationCode: (code: InitiationCodeMaster) => void;
  onUpdateInitiationCode: (code: InitiationCodeMaster) => void;
  onToggleInitiationCodeStatus: (codeId: string) => void;
  onDeleteInitiationCode?: (codeId: string) => void;
  onNavigateToAgreements?: () => void;
}

export const InitiationCodeMasterManagement: React.FC<InitiationCodeMasterManagementProps> = ({
  initiationCodes,
  agencyTypes,
  onAddInitiationCode,
  onUpdateInitiationCode,
  onToggleInitiationCodeStatus,
  onDeleteInitiationCode,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');

  // Active Agency Types from master
  const activeAgencyTypes = useMemo(() => {
    const list = agencyTypes && agencyTypes.length > 0 ? agencyTypes : INITIAL_AGENCY_TYPE_MASTERS;
    const active = list.filter((t) => t.isActive !== false);
    return active.length > 0 ? active : list;
  }, [agencyTypes]);

  // Modal States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCode, setEditingCode] = useState<InitiationCodeMaster | null>(null);
  const [codeToDelete, setCodeToDelete] = useState<InitiationCodeMaster | null>(null);
  const [openCodeMenu, setOpenCodeMenu] = useState<{
    item: InitiationCodeMaster;
    top: number;
    left: number;
    openUpward: boolean;
  } | null>(null);

  // Form State (Mapped to Agency Type Master instead of Agreement Service Type)
  const [formData, setFormData] = useState<Partial<InitiationCodeMaster>>({
    code: '',
    name: '',
    agencyTypeCode: 'VALUER',
    agencyTypeName: 'Valuer',
    description: '',
    status: 'ACTIVE',
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Stats
  const stats = useMemo(() => {
    const total = initiationCodes.length;
    const active = initiationCodes.filter(
      (c) => c.status === 'ACTIVE' || c.isActive === true
    ).length;
    const inactive = total - active;
    return { total, active, inactive };
  }, [initiationCodes]);

  // Filtered List
  const filteredList = useMemo(() => {
    return initiationCodes.filter((item) => {
      const isItemActive = item.status === 'ACTIVE' || item.isActive === true;
      if (statusFilter === 'ACTIVE' && !isItemActive) return false;
      if (statusFilter === 'INACTIVE' && isItemActive) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const c = (item.code || '').toLowerCase();
        const n = (item.name || item.codeName || '').toLowerCase();
        const d = (item.description || '').toLowerCase();
        const atc = (item.agencyTypeCode || '').toLowerCase();
        const atn = (item.agencyTypeName || '').toLowerCase();
        return c.includes(q) || n.includes(q) || d.includes(q) || atc.includes(q) || atn.includes(q);
      }
      return true;
    });
  }, [initiationCodes, statusFilter, searchQuery]);

  // Open Add Modal
  const handleOpenAdd = () => {
    const firstActiveType = activeAgencyTypes[0] || { typeCode: 'VALUER', typeName: 'Valuer' };
    setEditingCode(null);
    setFormData({
      code: '',
      name: '',
      agencyTypeCode: firstActiveType.typeCode,
      agencyTypeName: firstActiveType.typeName,
      description: '',
      status: 'ACTIVE',
    });
    setFormErrors({});
    setIsModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEdit = (item: InitiationCodeMaster) => {
    const matchedType = activeAgencyTypes.find(
      (t) =>
        t.typeCode === item.agencyTypeCode ||
        t.typeName.toLowerCase() === (item.agencyTypeName || '').toLowerCase()
    );
    const selectedTypeCode = item.agencyTypeCode || matchedType?.typeCode || 'VALUER';
    const selectedTypeName =
      item.agencyTypeName ||
      matchedType?.typeName ||
      activeAgencyTypes.find((t) => t.typeCode === selectedTypeCode)?.typeName ||
      'Valuer';

    setEditingCode(item);
    setFormData({
      code: item.code,
      name: item.name || item.codeName || '',
      agencyTypeCode: selectedTypeCode,
      agencyTypeName: selectedTypeName,
      description: item.description || '',
      status: item.status || (item.isActive ? 'ACTIVE' : 'INACTIVE'),
    });
    setFormErrors({});
    setIsModalOpen(true);
  };

  // Validate and Save
  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const errors: Record<string, string> = {};

    const codeClean = (formData.code || '').trim().toUpperCase();
    const nameClean = (formData.name || '').trim();

    if (!codeClean) {
      errors.code = 'Initiation Code is required (e.g. NEW, SUBSEQUENT, DESKTOP).';
    } else if (
      !editingCode &&
      initiationCodes.some((c) => c.code.toUpperCase() === codeClean)
    ) {
      errors.code = 'An initiation code with this identifier already exists.';
    }

    if (!nameClean) {
      errors.name = 'Initiation Name is required.';
    }

    if (!formData.description?.trim()) {
      errors.description = 'Please provide an operational description.';
    }

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    const matchedAgencyType = activeAgencyTypes.find(
      (t) => t.typeCode === formData.agencyTypeCode
    );
    const resolvedTypeCode = formData.agencyTypeCode || matchedAgencyType?.typeCode || 'VALUER';
    const resolvedTypeName =
      matchedAgencyType?.typeName || formData.agencyTypeName || 'Valuer';

    const isNewInit =
      codeClean === 'NEW' || codeClean.startsWith('NEW_') || /^new\b/i.test(nameClean);
    const isSubInit =
      codeClean === 'SUBSEQUENT' || codeClean.startsWith('SUB') || /\bsubsequent\b/i.test(nameClean);
    const isDeskInit =
      codeClean === 'DESKTOP' || codeClean.startsWith('DESK') || /\bdesktop\b/i.test(nameClean);

    const inferredServiceType = isNewInit
      ? 'New'
      : isSubInit
      ? 'Subsequent'
      : isDeskInit
      ? 'Desktop'
      : nameClean;

    if (editingCode) {
      const existingServiceType = (editingCode.serviceType || '').trim();
      const validExistingServiceType =
        existingServiceType && (existingServiceType.toLowerCase() !== 'new' || isNewInit)
          ? existingServiceType
          : inferredServiceType;
      const updated: InitiationCodeMaster = {
        ...editingCode,
        code: codeClean,
        name: nameClean,
        codeName: nameClean,
        agencyTypeCode: resolvedTypeCode,
        agencyTypeName: resolvedTypeName,
        serviceType: validExistingServiceType,
        description: formData.description?.trim() || '',
        status: formData.status || 'ACTIVE',
        isActive: formData.status === 'ACTIVE',
        updatedAt: new Date().toISOString().split('T')[0],
      };
      onUpdateInitiationCode(updated);
    } else {
      const newMaster: InitiationCodeMaster = {
        id: `INIT-${Date.now().toString().slice(-6)}`,
        code: codeClean,
        name: nameClean,
        codeName: nameClean,
        agencyTypeCode: resolvedTypeCode,
        agencyTypeName: resolvedTypeName,
        serviceType: inferredServiceType,
        description: formData.description?.trim() || '',
        status: formData.status || 'ACTIVE',
        isActive: formData.status === 'ACTIVE',
        createdAt: new Date().toISOString().split('T')[0],
        updatedAt: new Date().toISOString().split('T')[0],
      };
      onAddInitiationCode(newMaster);
    }

    setIsModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* 1. UNIFIED PAGE HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-md shadow-indigo-500/20 shrink-0">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              Initiation Code Master
            </h1>
            <p className="text-xs text-slate-500">
              {stats.total} configured ({stats.active} active) · Initiation types mapped to valuation mandates &amp; agreement rate cards
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleOpenAdd}
            className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Initiation Code</span>
          </button>
        </div>
      </div>

      {/* 2. SEPARATE SEARCH & FILTER CARD */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Search code, name, or agency type..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-8 py-2 text-xs border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-indigo-500 bg-slate-50 focus:bg-white transition-colors"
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
            <span className="text-xs text-slate-500 font-medium">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white text-slate-700 font-semibold focus:outline-hidden focus:ring-1 focus:ring-indigo-500 cursor-pointer"
            >
              <option value="ALL">All Statuses ({stats.total})</option>
              <option value="ACTIVE">Active ({stats.active})</option>
              <option value="INACTIVE">Inactive ({stats.inactive})</option>
            </select>
          </div>

          {(searchQuery || statusFilter !== 'ALL') && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setStatusFilter('ALL');
              }}
              className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* 3. UNIFIED SINGLE-ROW DATA GRID CARD */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/90 text-[11px] font-semibold text-slate-500 uppercase tracking-wider border-b border-slate-200 whitespace-nowrap">
                <th className="py-2.5 px-3">Initiation Code</th>
                <th className="py-2.5 px-3">Initiation Name</th>
                <th className="py-2.5 px-3">Mapped Agency Type</th>
                <th className="py-2.5 px-3">Operational Description</th>
                <th className="py-2.5 px-3 text-center">Status</th>
                <th className="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredList.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    No initiation codes found matching the selected filter criteria.
                  </td>
                </tr>
              ) : (
                filteredList.map((item) => {
                  const isActive = item.status === 'ACTIVE' || item.isActive === true;
                  const isMenuOpen = openCodeMenu?.item.id === item.id;

                  return (
                    <tr key={item.id} className="hover:bg-slate-50/80 transition-colors whitespace-nowrap">
                      <td className="py-2.5 px-3">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(item)}
                          className="font-mono font-bold text-indigo-700 hover:text-indigo-900 hover:underline cursor-pointer focus:outline-hidden"
                          title="Edit Initiation Code"
                        >
                          {item.code}
                        </button>
                      </td>

                      <td className="py-2.5 px-3 font-semibold text-slate-900">
                        {item.name || item.codeName}
                      </td>

                      <td className="py-2.5 px-3 text-slate-600">
                        {item.agencyTypeName || item.agencyTypeCode || 'Valuer'}
                      </td>

                      <td className="py-2.5 px-3 text-slate-500">
                        <div className="max-w-[320px] truncate" title={item.description}>
                          {item.description}
                        </div>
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
                              setOpenCodeMenu(null);
                              return;
                            }
                            const rect = e.currentTarget.getBoundingClientRect();
                            const openUpward = window.innerHeight - rect.bottom < 200;
                            setOpenCodeMenu({
                              item,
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
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Floating More Actions Menu */}
      {openCodeMenu && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setOpenCodeMenu(null)}
          />
          <div
            style={{
              top: openCodeMenu.top,
              left: openCodeMenu.left,
              transform: openCodeMenu.openUpward ? 'translateY(-100%)' : 'none',
            }}
            className="fixed w-48 bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 z-50 text-left animate-in fade-in zoom-in-95 duration-100"
          >
            <button
              type="button"
              onClick={() => {
                handleOpenEdit(openCodeMenu.item);
                setOpenCodeMenu(null);
              }}
              className="w-full text-left px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
            >
              <Edit2 className="w-3.5 h-3.5 text-indigo-600" />
              <span>Edit Initiation Code</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onToggleInitiationCodeStatus(openCodeMenu.item.id);
                setOpenCodeMenu(null);
              }}
              className={`w-full text-left px-3.5 py-2 text-xs font-medium flex items-center gap-2 cursor-pointer ${
                openCodeMenu.item.status === 'ACTIVE' || openCodeMenu.item.isActive === true
                  ? 'text-amber-700 hover:bg-amber-50'
                  : 'text-emerald-700 hover:bg-emerald-50'
              }`}
            >
              <Power className="w-3.5 h-3.5" />
              <span>
                {openCodeMenu.item.status === 'ACTIVE' || openCodeMenu.item.isActive === true
                  ? 'Mark Inactive'
                  : 'Mark Active'}
              </span>
            </button>

            {onDeleteInitiationCode && (
              <>
                <div className="my-1 border-t border-slate-100" />
                <button
                  type="button"
                  onClick={() => {
                    setCodeToDelete(openCodeMenu.item);
                    setOpenCodeMenu(null);
                  }}
                  className="w-full text-left px-3.5 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 flex items-center gap-2 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete Initiation Code</span>
                </button>
              </>
            )}
          </div>
        </>
      )}

      {/* Clean Add / Edit Modal aligned with Project Modal Template */}
      {isModalOpen && (() => {
        const isStatusActive = (formData.status || 'ACTIVE') === 'ACTIVE';
        return (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-white w-full max-w-2xl rounded-xl border border-slate-200 shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
              {/* Sticky Header */}
              <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0 bg-white">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
                    <FileText className="w-4.5 h-4.5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-base font-bold text-slate-900 leading-tight truncate">
                      {editingCode ? 'Edit Initiation Code' : 'Add Initiation Code'}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5 truncate">
                      {editingCode
                        ? `Update agency mapping and operational scope for ${editingCode.code}`
                        : 'Configure a standardized initiation code for agency mandates and rate cards'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
                  aria-label="Close modal"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Scrollable Form Body */}
              <form
                id="initiation-code-master-form"
                onSubmit={handleSave}
                className="flex-1 overflow-y-auto p-6 space-y-5"
              >
                {/* Row 1: Initiation Code & Agency Type */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Initiation Code <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. NEW, SUBSEQUENT, DESKTOP"
                      value={formData.code || ''}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          code: e.target.value.toUpperCase().replace(/\s+/g, '_'),
                        }))
                      }
                      className="w-full px-3 py-2 text-xs font-mono font-semibold uppercase text-slate-900 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 bg-white"
                    />
                    {formErrors.code ? (
                      <p className="text-[11px] text-rose-600 mt-1 font-medium">{formErrors.code}</p>
                    ) : (
                      <p className="text-[11px] text-slate-400 mt-1">
                        Unique identifier; spaces convert to underscores.
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Agency Type <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={formData.agencyTypeCode || activeAgencyTypes[0]?.typeCode || 'VALUER'}
                      onChange={(e) => {
                        const sel = activeAgencyTypes.find((t) => t.typeCode === e.target.value);
                        setFormData((prev) => ({
                          ...prev,
                          agencyTypeCode: e.target.value,
                          agencyTypeName: sel ? sel.typeName : e.target.value,
                        }));
                      }}
                      className="w-full px-3 py-2 text-xs font-medium text-slate-900 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 bg-white cursor-pointer"
                    >
                      {activeAgencyTypes.map((type) => (
                        <option key={type.typeCode} value={type.typeCode}>
                          {type.typeName} ({type.typeCode})
                        </option>
                      ))}
                    </select>
                    <p className="text-[11px] text-slate-400 mt-1">
                      Links this initiation code with Agency Type Master classification.
                    </p>
                  </div>
                </div>

                {/* Row 2: Initiation Name */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Initiation Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. New Valuation"
                    value={formData.name || ''}
                    onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
                    className="w-full px-3 py-2 text-xs text-slate-900 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 bg-white"
                  />
                  {formErrors.name && (
                    <p className="text-[11px] text-rose-600 mt-1 font-medium">{formErrors.name}</p>
                  )}
                </div>

                {/* Row 3: Operational Description */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Operational Description <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Detail the appraisal scope and documentation rules..."
                    value={formData.description || ''}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, description: e.target.value }))
                    }
                    className="w-full px-3 py-2 text-xs text-slate-900 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 bg-white resize-none"
                  />
                  {formErrors.description && (
                    <p className="text-[11px] text-rose-600 mt-1 font-medium">{formErrors.description}</p>
                  )}
                </div>

                {/* Row 4: Master Status */}
                <div className="flex items-center justify-between gap-4 px-4 py-3 rounded-lg bg-slate-50 border border-slate-200">
                  <div>
                    <div className="text-xs font-semibold text-slate-800">Master Status</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      Control whether this initiation code is available for mandates and rate cards
                    </div>
                  </div>
                  <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setFormData((prev) => ({ ...prev, status: 'ACTIVE' }))}
                      className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                        isStatusActive
                          ? 'bg-blue-600 text-white shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Active
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormData((prev) => ({ ...prev, status: 'INACTIVE' }))}
                      className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                        !isStatusActive
                          ? 'bg-slate-700 text-white shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Inactive
                    </button>
                  </div>
                </div>
              </form>

              {/* Sticky Footer */}
              <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between shrink-0">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  form="initiation-code-master-form"
                  className="px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs transition-colors cursor-pointer"
                >
                  {editingCode ? 'Save Changes' : 'Create Initiation Code'}
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Delete Confirmation Modal */}
      {codeToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-xl border border-slate-200 shadow-2xl max-w-md w-full overflow-hidden flex flex-col">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-white">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center shrink-0">
                  <Trash2 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 leading-tight">Delete Initiation Code</h3>
                  <p className="text-xs text-slate-500 mt-0.5">This action cannot be undone</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCodeToDelete(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-3 text-xs">
              <p className="text-slate-600 leading-relaxed">
                Are you sure you want to permanently delete initiation code{' '}
                <strong className="text-slate-900 font-semibold">
                  [{codeToDelete.code}] {codeToDelete.name || codeToDelete.codeName}
                </strong>
                ?
              </p>
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 flex items-start gap-2 text-[11px] text-amber-800">
                <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                <span>
                  This code will no longer be available when allocating mandates or creating agreement tariff rate cards.
                </span>
              </div>
            </div>

            <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setCodeToDelete(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (codeToDelete && onDeleteInitiationCode) {
                    onDeleteInitiationCode(codeToDelete.id || codeToDelete.code);
                  }
                  setCodeToDelete(null);
                }}
                className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-xs transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Code</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
