import React, { useState } from 'react';
import {
  Briefcase,
  Plus,
  Search,
  CheckCircle2,
  XCircle,
  Edit2,
  Trash2,
  Building2,
  ShieldCheck,
  Scale,
  HardHat,
  Eye,
  Check,
  X,
  Layers,
  ArrowRight,
  Sparkles,
  ChevronDown,
  RotateCcw,
  Filter,
  Power,
} from 'lucide-react';
import { AgencyTypeMaster, ParentVendor } from '../../types';

interface AgencyTypeMasterManagementProps {
  agencyTypes: AgencyTypeMaster[];
  vendors: ParentVendor[];
  onAddAgencyType: (newType: AgencyTypeMaster) => void;
  onUpdateAgencyType: (updatedType: AgencyTypeMaster) => void;
  onToggleAgencyTypeStatus: (typeCodeOrId: string) => void;
  onDeleteAgencyType?: (typeCodeOrId: string) => void;
  onNavigateToVendorMaster?: () => void;
}

const TYPE_BADGE_STYLES: Record<string, { bg: string; text: string; border: string; icon: any }> = {
  VALUER: { bg: 'bg-indigo-50', text: 'text-indigo-700', border: 'border-indigo-200', icon: Building2 },
  LEGAL: { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200', icon: Scale },
  TECHNICAL: { bg: 'bg-amber-50', text: 'text-amber-800', border: 'border-amber-200', icon: HardHat },
  RCU: { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200', icon: ShieldCheck },
};

export const AgencyTypeMasterManagement: React.FC<AgencyTypeMasterManagementProps> = ({
  agencyTypes,
  vendors,
  onAddAgencyType,
  onUpdateAgencyType,
  onToggleAgencyTypeStatus,
  onDeleteAgencyType,
  onNavigateToVendorMaster,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingType, setEditingType] = useState<AgencyTypeMaster | null>(null);

  // In-app Delete Confirmation Modal State (replaces blocked window.confirm)
  const [typeToDelete, setTypeToDelete] = useState<{
    id: string;
    typeCode: string;
    typeName: string;
    mappedCount: number;
  } | null>(null);
  const [openTypeMenu, setOpenTypeMenu] = useState<{
    type: AgencyTypeMaster;
    mappedCount: number;
    top: number;
    left: number;
    openUpward: boolean;
  } | null>(null);

  // Form State
  const [formData, setFormData] = useState<Partial<AgencyTypeMaster>>({
    typeCode: '',
    typeName: '',
    category: '',
    registrationAuthority: '',
    description: '',
    isActive: true,
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Reset or Open Create Modal
  const handleOpenCreateModal = () => {
    setEditingType(null);
    setFormData({
      typeCode: '',
      typeName: '',
      category: '',
      registrationAuthority: '',
      description: '',
      isActive: true,
    });
    setFormErrors({});
    setIsModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEditModal = (type: AgencyTypeMaster) => {
    setEditingType(type);
    setFormData({
      typeCode: type.typeCode,
      typeName: type.typeName,
      category: type.category,
      registrationAuthority: type.registrationAuthority,
      description: type.description,
      isActive: type.isActive,
    });
    setFormErrors({});
    setIsModalOpen(true);
  };

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};
    if (!formData.typeCode?.trim()) {
      errors.typeCode = 'Type Code is required (e.g. VALUER, LEGAL)';
    } else if (
      !editingType &&
      agencyTypes.some((t) => t.typeCode.toUpperCase() === formData.typeCode?.trim().toUpperCase())
    ) {
      errors.typeCode = 'An Agency Type with this Code already exists';
    }

    if (!formData.typeName?.trim()) {
      errors.typeName = 'Type Name is required (e.g. Valuer, Legal)';
    }

    if (!formData.category?.trim()) {
      errors.category = 'Functional Category is required';
    }

    if (!formData.registrationAuthority?.trim()) {
      errors.registrationAuthority = 'Regulatory / Registration Authority is required';
    }

    if (!formData.description?.trim()) {
      errors.description = 'Description is required';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    const nowIso = new Date().toISOString().split('T')[0];

    if (editingType) {
      const updated: AgencyTypeMaster = {
        ...editingType,
        typeCode: formData.typeCode!.trim().toUpperCase(),
        typeName: formData.typeName!.trim(),
        category: formData.category!.trim(),
        registrationAuthority: formData.registrationAuthority!.trim(),
        description: formData.description!.trim(),
        isActive: formData.isActive ?? true,
        updatedAt: nowIso,
      };
      onUpdateAgencyType(updated);
    } else {
      const created: AgencyTypeMaster = {
        id: `ATM-${Date.now().toString().slice(-4)}`,
        typeCode: formData.typeCode!.trim().toUpperCase(),
        typeName: formData.typeName!.trim(),
        category: formData.category!.trim(),
        registrationAuthority: formData.registrationAuthority!.trim(),
        description: formData.description!.trim(),
        isActive: formData.isActive ?? true,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      onAddAgencyType(created);
    }

    setIsModalOpen(false);
  };

  // Filtered List
  const filteredTypes = agencyTypes.filter((t) => {
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !q ||
      t.typeCode.toLowerCase().includes(q) ||
      t.typeName.toLowerCase().includes(q) ||
      t.category.toLowerCase().includes(q) ||
      t.registrationAuthority.toLowerCase().includes(q) ||
      t.description.toLowerCase().includes(q);

    const matchesStatus =
      statusFilter === 'ALL' ||
      (statusFilter === 'ACTIVE' && t.isActive) ||
      (statusFilter === 'INACTIVE' && !t.isActive);

    return matchesSearch && matchesStatus;
  });

  // Count agencies mapped to each type
  const getMappedAgencies = (typeCode: string) => {
    return vendors.filter(
      (v) =>
        (v.agencyType && v.agencyType.toUpperCase() === typeCode.toUpperCase()) ||
        (v.agencyTypeName && v.agencyTypeName.toLowerCase() === typeCode.toLowerCase())
    );
  };

  const totalMappedAgencies = vendors.length;

  const activeTypesCount = agencyTypes.filter((t) => t.isActive).length;

  return (
    <div className="space-y-6">
      {/* 1. UNIFIED PAGE HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-purple-600 flex items-center justify-center text-white shadow-md shadow-purple-500/20 shrink-0">
            <Briefcase className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              Agency Type Master
            </h1>
            <p className="text-xs text-slate-500">
              {agencyTypes.length} configured ({activeTypesCount} active) · Standardized agency types, regulatory authorities &amp; empanelment scopes
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onNavigateToVendorMaster && (
            <button
              type="button"
              onClick={onNavigateToVendorMaster}
              className="px-3.5 py-2 rounded-lg text-xs font-semibold text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-50 border border-slate-200 inline-flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
            >
              <Building2 className="w-4 h-4 text-slate-500" />
              <span>Agency Master ({totalMappedAgencies})</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleOpenCreateModal}
            className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-purple-600 hover:bg-purple-700 shadow-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Agency Type</span>
          </button>
        </div>
      </div>

      {/* 2. SEPARATE SEARCH & FILTER CARD */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Search by code, type name, authority..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-8 py-2 text-xs border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-purple-500 bg-slate-50 focus:bg-white transition-colors"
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
              className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white text-slate-700 font-semibold focus:outline-hidden focus:ring-1 focus:ring-purple-500 cursor-pointer"
            >
              <option value="ALL">All Statuses ({agencyTypes.length})</option>
              <option value="ACTIVE">Active Only</option>
              <option value="INACTIVE">Inactive Only</option>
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
                <th className="py-2.5 px-3">Type Code</th>
                <th className="py-2.5 px-3">Type Name</th>
                <th className="py-2.5 px-3">Category</th>
                <th className="py-2.5 px-3">Registration Authority</th>
                <th className="py-2.5 px-3 text-center">Mapped Agencies</th>
                <th className="py-2.5 px-3 text-center">Status</th>
                <th className="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredTypes.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    No agency types found matching the selected filter criteria.
                  </td>
                </tr>
              ) : (
                filteredTypes.map((type) => {
                  const mapped = getMappedAgencies(type.typeCode);
                  const isMenuOpen = openTypeMenu?.type.typeCode === type.typeCode;

                  return (
                    <tr
                      key={type.id || type.typeCode}
                      className="hover:bg-slate-50/80 transition-colors whitespace-nowrap"
                    >
                      <td className="py-2.5 px-3">
                        <button
                          type="button"
                          onClick={() => handleOpenEditModal(type)}
                          className="font-mono font-bold text-purple-700 hover:text-purple-900 hover:underline cursor-pointer focus:outline-hidden"
                          title="Edit Agency Type"
                        >
                          {type.typeCode}
                        </button>
                      </td>

                      <td className="py-2.5 px-3 font-semibold text-slate-900">
                        {type.typeName}
                      </td>

                      <td className="py-2.5 px-3 text-slate-600">
                        {type.category}
                      </td>

                      <td className="py-2.5 px-3 text-slate-600">
                        <div className="max-w-[240px] truncate" title={type.registrationAuthority || '—'}>
                          {type.registrationAuthority || '—'}
                        </div>
                      </td>

                      <td className="py-2.5 px-3 text-center text-slate-700 font-semibold tabular-nums">
                        {mapped.length} {mapped.length === 1 ? 'Agency' : 'Agencies'}
                      </td>

                      <td className="py-2.5 px-3 text-center">
                        <span
                          className={`inline-block text-[10px] font-bold px-2.5 py-0.5 rounded-full border whitespace-nowrap ${
                            type.isActive
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-rose-50 text-rose-700 border-rose-200'
                          }`}
                        >
                          {type.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>

                      <td className="py-2.5 px-3 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (isMenuOpen) {
                              setOpenTypeMenu(null);
                              return;
                            }
                            const rect = e.currentTarget.getBoundingClientRect();
                            const openUpward = window.innerHeight - rect.bottom < 200;
                            setOpenTypeMenu({
                              type,
                              mappedCount: mapped.length,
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
      {openTypeMenu && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setOpenTypeMenu(null)}
          />
          <div
            style={{
              top: openTypeMenu.top,
              left: openTypeMenu.left,
              transform: openTypeMenu.openUpward ? 'translateY(-100%)' : 'none',
            }}
            className="fixed w-48 bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 z-50 text-left animate-in fade-in zoom-in-95 duration-100"
          >
            <button
              type="button"
              onClick={() => {
                handleOpenEditModal(openTypeMenu.type);
                setOpenTypeMenu(null);
              }}
              className="w-full text-left px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
            >
              <Edit2 className="w-3.5 h-3.5 text-purple-600" />
              <span>Edit Agency Type</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onToggleAgencyTypeStatus(openTypeMenu.type.typeCode || openTypeMenu.type.id);
                setOpenTypeMenu(null);
              }}
              className={`w-full text-left px-3.5 py-2 text-xs font-medium flex items-center gap-2 cursor-pointer ${
                openTypeMenu.type.isActive
                  ? 'text-amber-700 hover:bg-amber-50'
                  : 'text-emerald-700 hover:bg-emerald-50'
              }`}
            >
              <Power className="w-3.5 h-3.5" />
              <span>{openTypeMenu.type.isActive ? 'Mark Inactive' : 'Mark Active'}</span>
            </button>

            {onDeleteAgencyType && (
              <>
                <div className="my-1 border-t border-slate-100" />
                <button
                  type="button"
                  onClick={() => {
                    setTypeToDelete({
                      id: openTypeMenu.type.id,
                      typeCode: openTypeMenu.type.typeCode,
                      typeName: openTypeMenu.type.typeName,
                      mappedCount: openTypeMenu.mappedCount,
                    });
                    setOpenTypeMenu(null);
                  }}
                  className="w-full text-left px-3.5 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 flex items-center gap-2 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete Agency Type</span>
                </button>
              </>
            )}
          </div>
        </>
      )}

      {/* CREATE / EDIT AGENCY TYPE MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white w-full max-w-xl rounded-xl border border-slate-200 shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
            {/* Sticky White Header */}
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0 bg-white">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
                  <Briefcase className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-slate-900 leading-tight truncate">
                    {editingType ? 'Edit Agency Type' : 'Create Agency Type'}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5 truncate">
                    Define classification parameters, regulatory authority, and governance scope.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <form id="agency-type-master-form" onSubmit={handleSaveForm} className="flex-1 overflow-y-auto p-6 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Type Code */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Agency Type Code <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. VALUER, LEGAL, TECHNICAL"
                    value={formData.typeCode || ''}
                    disabled={!!editingType}
                    onChange={(e) => {
                      setFormData({ ...formData, typeCode: e.target.value.toUpperCase().replace(/\s+/g, '_') });
                      if (formErrors.typeCode) setFormErrors({ ...formErrors, typeCode: '' });
                    }}
                    className={`w-full px-3 py-2 text-xs font-mono font-semibold text-slate-900 bg-white border rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/15 disabled:bg-slate-100 disabled:text-slate-500 ${
                      formErrors.typeCode ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500' : 'border-slate-200 focus:border-blue-500'
                    }`}
                  />
                  {formErrors.typeCode && (
                    <p className="text-[11px] text-rose-600 font-medium mt-1">{formErrors.typeCode}</p>
                  )}
                </div>

                {/* Type Name */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Agency Type Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Valuer, Legal, Technical Inspection"
                    value={formData.typeName || ''}
                    onChange={(e) => {
                      setFormData({ ...formData, typeName: e.target.value });
                      if (formErrors.typeName) setFormErrors({ ...formErrors, typeName: '' });
                    }}
                    className={`w-full px-3 py-2 text-xs text-slate-900 bg-white border rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/15 ${
                      formErrors.typeName ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500' : 'border-slate-200 focus:border-blue-500'
                    }`}
                  />
                  {formErrors.typeName && (
                    <p className="text-[11px] text-rose-600 font-medium mt-1">{formErrors.typeName}</p>
                  )}
                </div>
              </div>

              {/* Category */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Functional Category <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. Valuation & Technical Appraisal, Legal Scrutiny & Title Search"
                  value={formData.category || ''}
                  onChange={(e) => {
                    setFormData({ ...formData, category: e.target.value });
                    if (formErrors.category) setFormErrors({ ...formErrors, category: '' });
                  }}
                  className={`w-full px-3 py-2 text-xs text-slate-900 bg-white border rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/15 ${
                    formErrors.category ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500' : 'border-slate-200 focus:border-blue-500'
                  }`}
                />
                {formErrors.category && (
                  <p className="text-[11px] text-rose-600 font-medium mt-1">{formErrors.category}</p>
                )}
              </div>

              {/* Registration Authority */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Registration Authority <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. IBBI / IOV, Bar Council of India, Institution of Engineers"
                  value={formData.registrationAuthority || ''}
                  onChange={(e) => {
                    setFormData({ ...formData, registrationAuthority: e.target.value });
                    if (formErrors.registrationAuthority) setFormErrors({ ...formErrors, registrationAuthority: '' });
                  }}
                  className={`w-full px-3 py-2 text-xs text-slate-900 bg-white border rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/15 ${
                    formErrors.registrationAuthority ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500' : 'border-slate-200 focus:border-blue-500'
                  }`}
                />
                {formErrors.registrationAuthority && (
                  <p className="text-[11px] text-rose-600 font-medium mt-1">{formErrors.registrationAuthority}</p>
                )}
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Description &amp; Operational Mandate <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={3}
                  placeholder="Describe scope of work, compliance mandates, and report types..."
                  value={formData.description || ''}
                  onChange={(e) => {
                    setFormData({ ...formData, description: e.target.value });
                    if (formErrors.description) setFormErrors({ ...formErrors, description: '' });
                  }}
                  className={`w-full px-3 py-2 text-xs text-slate-900 bg-white border rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/15 resize-none ${
                    formErrors.description ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500' : 'border-slate-200 focus:border-blue-500'
                  }`}
                />
                {formErrors.description && (
                  <p className="text-[11px] text-rose-600 font-medium mt-1">{formErrors.description}</p>
                )}
              </div>

              {/* Master Status Segmented Toggle */}
              <div className="flex items-center justify-between gap-4 px-4 py-3 rounded-lg bg-slate-50 border border-slate-200">
                <div>
                  <p className="text-xs font-semibold text-slate-800">Master Status</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Inactive agency types are hidden when onboarding new agencies.
                  </p>
                </div>
                <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, isActive: true })}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                      (formData.isActive ?? true)
                        ? 'bg-blue-600 text-white shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Active
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, isActive: false })}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                      !(formData.isActive ?? true)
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
                form="agency-type-master-form"
                className="px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{editingType ? 'Update Agency Type' : 'Save Agency Type'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* In-app Delete Confirmation Modal */}
      {typeToDelete && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white w-full max-w-md rounded-xl border border-slate-200 shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
            {/* Sticky White Header */}
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0 bg-white">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${
                    typeToDelete.mappedCount > 0
                      ? 'bg-amber-50 border-amber-200 text-amber-600'
                      : 'bg-rose-50 border-rose-200 text-rose-600'
                  }`}
                >
                  {typeToDelete.mappedCount > 0 ? (
                    <ShieldCheck className="w-4 h-4" />
                  ) : (
                    <Trash2 className="w-4 h-4" />
                  )}
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-slate-900 leading-tight">
                    {typeToDelete.mappedCount > 0 ? 'Cannot Delete Agency Type' : 'Delete Agency Type'}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {typeToDelete.mappedCount > 0 ? 'Active agency dependencies detected' : 'This action cannot be undone'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setTypeToDelete(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto">
              {typeToDelete.mappedCount > 0 ? (
                <>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Agency Type <strong className="text-slate-900 font-semibold">{typeToDelete.typeName} ({typeToDelete.typeCode})</strong> cannot be deleted because <strong className="text-amber-700 font-semibold">{typeToDelete.mappedCount} empanelled {typeToDelete.mappedCount === 1 ? 'agency' : 'agencies'}</strong> are currently mapped to this classification.
                  </p>
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-800">
                    Please reassign mapped agencies in Agency Master before deleting this master record.
                  </div>
                </>
              ) : (
                <p className="text-xs text-slate-600 leading-relaxed">
                  Are you sure you want to permanently delete Agency Type{' '}
                  <strong className="text-slate-900 font-semibold">{typeToDelete.typeName} ({typeToDelete.typeCode})</strong> from the master?
                </p>
              )}
            </div>

            {/* Sticky Footer */}
            <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between shrink-0">
              {typeToDelete.mappedCount > 0 ? (
                <div className="w-full flex justify-end">
                  <button
                    type="button"
                    onClick={() => setTypeToDelete(null)}
                    className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setTypeToDelete(null)}
                    className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (onDeleteAgencyType) {
                        onDeleteAgencyType(typeToDelete.typeCode || typeToDelete.id);
                      }
                      setTypeToDelete(null);
                    }}
                    className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-xs transition-colors cursor-pointer flex items-center gap-1.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete Agency Type</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
