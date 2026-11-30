import React, { useState } from 'react';
import {
  Layers,
  Plus,
  Search,
  CheckCircle2,
  XCircle,
  Edit2,
  Trash2,
  ShieldCheck,
  Clock,
  Coins,
  AlertTriangle,
  Building2,
  Tag,
  Filter,
  Check,
  X,
  RotateCcw,
  Info,
  Briefcase,
  ChevronDown,
  Power,
} from 'lucide-react';
import { ServiceTierMaster, ServiceCategoryType, ParentVendor, AgencyTypeMaster } from '../../types';
import { INITIAL_AGENCY_TYPE_MASTERS } from '../../data/mockData';

interface ServiceTierMasterManagementProps {
  serviceTiers: ServiceTierMaster[];
  agencyTypes?: AgencyTypeMaster[];
  vendors: ParentVendor[];
  onAddServiceTier: (newTier: ServiceTierMaster) => void;
  onUpdateServiceTier: (updatedTier: ServiceTierMaster) => void;
  onToggleServiceTierStatus: (tierCodeOrId: string) => void;
  onDeleteServiceTier?: (tierCodeOrId: string) => void;
  onNavigateToVendorEmpanelment?: () => void;
}

const CATEGORY_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  RESIDENTIAL: { bg: 'bg-indigo-50', text: 'text-indigo-700', border: 'border-indigo-200' },
  COMMERCIAL: { bg: 'bg-amber-50', text: 'text-amber-800', border: 'border-amber-200' },
  SPECIALIZED: { bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-200' },
  EXPRESS: { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200' },
  STANDARD: { bg: 'bg-slate-50', text: 'text-slate-700', border: 'border-slate-200' },
};

export const ServiceTierMasterManagement: React.FC<ServiceTierMasterManagementProps> = ({
  serviceTiers,
  agencyTypes = INITIAL_AGENCY_TYPE_MASTERS,
  vendors,
  onAddServiceTier,
  onUpdateServiceTier,
  onToggleServiceTierStatus,
  onDeleteServiceTier,
  onNavigateToVendorEmpanelment,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [agencyTypeFilter, setAgencyTypeFilter] = useState<string>('ALL');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTier, setEditingTier] = useState<ServiceTierMaster | null>(null);

  // In-app Delete Confirmation Modal State (replaces blocked window.confirm)
  const [tierToDelete, setTierToDelete] = useState<{
    id: string;
    tierCode: string;
    tierName: string;
  } | null>(null);
  const [openTierMenu, setOpenTierMenu] = useState<{
    tier: ServiceTierMaster;
    top: number;
    left: number;
    openUpward: boolean;
  } | null>(null);

  // Form State
  const [formData, setFormData] = useState<Partial<ServiceTierMaster>>({
    tierCode: '',
    tierName: '',
    agencyTypeCode: 'VALUER',
    agencyTypeName: 'Valuer',
    description: '',
    isActive: true,
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Reset or Open Create Modal
  const handleOpenCreateModal = () => {
    setEditingTier(null);
    setFormData({
      tierCode: `TIER_${serviceTiers.length + 1}_CUSTOM`,
      tierName: '',
      agencyTypeCode: 'VALUER',
      agencyTypeName: 'Valuer',
      description: '',
      isActive: true,
    });
    setFormErrors({});
    setIsModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEditModal = (tier: ServiceTierMaster) => {
    setEditingTier(tier);
    setFormData({
      tierCode: tier.tierCode,
      tierName: tier.tierName,
      agencyTypeCode: tier.agencyTypeCode || 'VALUER',
      agencyTypeName: tier.agencyTypeName || (agencyTypes.find(at => at.typeCode === tier.agencyTypeCode)?.typeName || 'Valuer'),
      description: tier.description,
      isActive: tier.isActive,
    });
    setFormErrors({});
    setIsModalOpen(true);
  };

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};
    if (!formData.tierCode?.trim()) {
      errors.tierCode = 'Tier Code is required (e.g. TIER_1_STANDARD)';
    } else if (
      !editingTier &&
      serviceTiers.some((st) => st.tierCode.toUpperCase() === formData.tierCode?.trim().toUpperCase())
    ) {
      errors.tierCode = 'A Service Tier with this Code already exists';
    }

    if (!formData.tierName?.trim()) {
      errors.tierName = 'Tier Name is required';
    }

    if (!formData.agencyTypeCode) {
      errors.agencyTypeCode = 'Agency Type selection is required';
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
    const defaultCategory = 'STANDARD' as ServiceCategoryType;
    const selectedAgencyTypeObj = agencyTypes.find(
      (at) => at.typeCode === formData.agencyTypeCode
    );
    const resolvedAgencyTypeName = selectedAgencyTypeObj?.typeName || formData.agencyTypeName || 'Valuer';

    if (editingTier) {
      const updated: ServiceTierMaster = {
        ...editingTier,
        tierCode: formData.tierCode!.trim().toUpperCase(),
        tierName: formData.tierName!.trim(),
        serviceCategory: editingTier.serviceCategory || defaultCategory,
        agencyTypeCode: formData.agencyTypeCode || 'VALUER',
        agencyTypeName: resolvedAgencyTypeName,
        description: formData.description!.trim(),
        standardBaseFee: editingTier.standardBaseFee || 0,
        standardSlaHours: editingTier.standardSlaHours || 24,
        outstationAllowance: editingTier.outstationAllowance || 0,
        fastTrackSurcharge: editingTier.fastTrackSurcharge || 0,
        isActive: formData.isActive ?? true,
        updatedAt: nowIso,
      };
      onUpdateServiceTier(updated);
    } else {
      const created: ServiceTierMaster = {
        id: `STM-${Date.now().toString().slice(-4)}`,
        tierCode: formData.tierCode!.trim().toUpperCase(),
        tierName: formData.tierName!.trim(),
        serviceCategory: defaultCategory,
        agencyTypeCode: formData.agencyTypeCode || 'VALUER',
        agencyTypeName: resolvedAgencyTypeName,
        description: formData.description!.trim(),
        standardBaseFee: 0,
        standardSlaHours: 24,
        outstationAllowance: 0,
        fastTrackSurcharge: 0,
        isActive: formData.isActive ?? true,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      onAddServiceTier(created);
    }

    setIsModalOpen(false);
  };

  // Filtered List
  const filteredTiers = serviceTiers.filter((tier) => {
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !q ||
      tier.tierCode.toLowerCase().includes(q) ||
      tier.tierName.toLowerCase().includes(q) ||
      (tier.agencyTypeName || '').toLowerCase().includes(q) ||
      (tier.agencyTypeCode || '').toLowerCase().includes(q) ||
      tier.description.toLowerCase().includes(q);

    const matchesStatus =
      statusFilter === 'ALL' ||
      (statusFilter === 'ACTIVE' && tier.isActive) ||
      (statusFilter === 'INACTIVE' && !tier.isActive);

    const tierAgencyType = tier.agencyTypeCode || 'VALUER';
    const matchesAgencyType =
      agencyTypeFilter === 'ALL' ||
      tierAgencyType.toUpperCase() === agencyTypeFilter.toUpperCase();

    return matchesSearch && matchesStatus && matchesAgencyType;
  });

  const formatCurrency = (val?: number) => {
    if (val === undefined || isNaN(val)) return '₹0';
    return `₹${val.toLocaleString('en-IN')}`;
  };

  const activeTierCount = serviceTiers.filter((t) => t.isActive).length;

  return (
    <div className="space-y-6">
      {/* 1. UNIFIED PAGE HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-md shadow-indigo-500/20 shrink-0">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              Service Tier Category Master
            </h1>
            <p className="text-xs text-slate-500">
              {serviceTiers.length} configured ({activeTierCount} active) · Standardized service tier categories &amp; assessment scopes
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleOpenCreateModal}
            className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Service Tier Category</span>
          </button>
        </div>
      </div>

      {/* 2. SEPARATE SEARCH & FILTER CARD */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Search by code, tier name, description..."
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
            <Briefcase className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-xs text-slate-500 font-medium">Agency Type:</span>
            <select
              value={agencyTypeFilter}
              onChange={(e) => setAgencyTypeFilter(e.target.value)}
              className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white text-slate-700 font-semibold focus:outline-hidden focus:ring-1 focus:ring-indigo-500 cursor-pointer"
            >
              <option value="ALL">All Agency Types ({serviceTiers.length})</option>
              {agencyTypes.map((at) => (
                <option key={at.typeCode} value={at.typeCode}>
                  {at.typeName} ({serviceTiers.filter((s) => (s.agencyTypeCode || 'VALUER').toUpperCase() === at.typeCode.toUpperCase()).length})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-xs text-slate-500 font-medium">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white text-slate-700 font-semibold focus:outline-hidden focus:ring-1 focus:ring-indigo-500 cursor-pointer"
            >
              <option value="ALL">All Statuses</option>
              <option value="ACTIVE">Active Only</option>
              <option value="INACTIVE">Inactive Only</option>
            </select>
          </div>

          {(searchQuery || statusFilter !== 'ALL' || agencyTypeFilter !== 'ALL') && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setStatusFilter('ALL');
                setAgencyTypeFilter('ALL');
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
                <th className="py-2.5 px-3">Tier Code</th>
                <th className="py-2.5 px-3">Tier Name</th>
                <th className="py-2.5 px-3">Assessment Scope</th>
                <th className="py-2.5 px-3">Mapped Agency Type</th>
                <th className="py-2.5 px-3 text-center">Status</th>
                <th className="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredTiers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    No service tier categories found matching the selected filter criteria.
                  </td>
                </tr>
              ) : (
                filteredTiers.map((tier) => {
                  const currentAgencyType = (tier.agencyTypeCode || 'VALUER').toUpperCase();
                  const currentAgencyTypeName =
                    tier.agencyTypeName ||
                    (agencyTypes.find((at) => at.typeCode.toUpperCase() === currentAgencyType)?.typeName || 'Valuer');
                  const isMenuOpen = openTierMenu?.tier.tierCode === tier.tierCode;

                  return (
                    <tr
                      key={tier.id || tier.tierCode}
                      className="hover:bg-slate-50/80 transition-colors whitespace-nowrap"
                    >
                      <td className="py-2.5 px-3">
                        <button
                          type="button"
                          onClick={() => handleOpenEditModal(tier)}
                          className="font-mono font-bold text-indigo-700 hover:text-indigo-900 hover:underline cursor-pointer focus:outline-hidden"
                          title="Edit Service Tier Category"
                        >
                          {tier.tierCode}
                        </button>
                      </td>

                      <td className="py-2.5 px-3 font-semibold text-slate-900">
                        {tier.tierName}
                      </td>

                      <td className="py-2.5 px-3 text-slate-500">
                        <div className="max-w-[260px] truncate" title={tier.description}>
                          {tier.description}
                        </div>
                      </td>

                      <td className="py-2.5 px-3 text-slate-700">
                        {currentAgencyTypeName}
                        <span className="text-slate-400 font-mono text-[11px]"> · {currentAgencyType}</span>
                      </td>

                      <td className="py-2.5 px-3 text-center">
                        <span
                          className={`inline-block text-[10px] font-bold px-2.5 py-0.5 rounded-full border whitespace-nowrap ${
                            tier.isActive
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-rose-50 text-rose-700 border-rose-200'
                          }`}
                        >
                          {tier.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>

                      <td className="py-2.5 px-3 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (isMenuOpen) {
                              setOpenTierMenu(null);
                              return;
                            }
                            const rect = e.currentTarget.getBoundingClientRect();
                            const openUpward = window.innerHeight - rect.bottom < 200;
                            setOpenTierMenu({
                              tier,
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
      {openTierMenu && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setOpenTierMenu(null)}
          />
          <div
            style={{
              top: openTierMenu.top,
              left: openTierMenu.left,
              transform: openTierMenu.openUpward ? 'translateY(-100%)' : 'none',
            }}
            className="fixed w-48 bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 z-50 text-left animate-in fade-in zoom-in-95 duration-100"
          >
            <button
              type="button"
              onClick={() => {
                handleOpenEditModal(openTierMenu.tier);
                setOpenTierMenu(null);
              }}
              className="w-full text-left px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
            >
              <Edit2 className="w-3.5 h-3.5 text-indigo-600" />
              <span>Edit Service Tier</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onToggleServiceTierStatus(openTierMenu.tier.tierCode || openTierMenu.tier.id);
                setOpenTierMenu(null);
              }}
              className={`w-full text-left px-3.5 py-2 text-xs font-medium flex items-center gap-2 cursor-pointer ${
                openTierMenu.tier.isActive
                  ? 'text-amber-700 hover:bg-amber-50'
                  : 'text-emerald-700 hover:bg-emerald-50'
              }`}
            >
              <Power className="w-3.5 h-3.5" />
              <span>{openTierMenu.tier.isActive ? 'Mark Inactive' : 'Mark Active'}</span>
            </button>

            {onDeleteServiceTier && (
              <>
                <div className="my-1 border-t border-slate-100" />
                <button
                  type="button"
                  onClick={() => {
                    setTierToDelete({
                      id: openTierMenu.tier.id,
                      tierCode: openTierMenu.tier.tierCode,
                      tierName: openTierMenu.tier.tierName,
                    });
                    setOpenTierMenu(null);
                  }}
                  className="w-full text-left px-3.5 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 flex items-center gap-2 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete Service Tier</span>
                </button>
              </>
            )}
          </div>
        </>
      )}

      {/* CREATE / EDIT SERVICE TIER MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white w-full max-w-xl rounded-xl border border-slate-200 shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
            {/* Sticky White Header */}
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0 bg-white">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
                  <Layers className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-slate-900 leading-tight truncate">
                    {editingTier ? 'Edit Service Tier Category' : 'Create Service Tier Category'}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5 truncate">
                    Configure service tier parameters mapped to Agency Type for empanelment &amp; billing.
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
            <form id="service-tier-master-form" onSubmit={handleSaveForm} className="flex-1 overflow-y-auto p-6 space-y-5">
              {/* Agency Type Selection */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Applicable Agency Type <span className="text-rose-500">*</span>
                </label>
                <select
                  value={formData.agencyTypeCode || 'VALUER'}
                  onChange={(e) => {
                    const selectedTypeCode = e.target.value;
                    const matchedObj = agencyTypes.find((at) => at.typeCode === selectedTypeCode);
                    setFormData({
                      ...formData,
                      agencyTypeCode: selectedTypeCode,
                      agencyTypeName: matchedObj?.typeName || selectedTypeCode,
                    });
                    if (formErrors.agencyTypeCode) setFormErrors({ ...formErrors, agencyTypeCode: '' });
                  }}
                  className={`w-full px-3 py-2 text-xs text-slate-900 bg-white border rounded-lg cursor-pointer focus:outline-hidden focus:ring-2 focus:ring-blue-500/15 ${
                    formErrors.agencyTypeCode
                      ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500'
                      : 'border-slate-200 focus:border-blue-500'
                  }`}
                >
                  {agencyTypes.map((at) => (
                    <option key={at.typeCode} value={at.typeCode}>
                      {at.typeName} ({at.typeCode}) — {at.category || at.description}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-slate-500 mt-1.5 flex items-center gap-1.5">
                  <Briefcase className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>
                    Maps this service tier to agencies of type <strong className="text-slate-700">{agencyTypes.find(at => at.typeCode === (formData.agencyTypeCode || 'VALUER'))?.typeName || 'Valuer'}</strong>.
                  </span>
                </p>
                {formErrors.agencyTypeCode && (
                  <p className="text-[11px] text-rose-600 font-medium mt-1">{formErrors.agencyTypeCode}</p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Tier Code */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Tier Code <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. TIER_1_STANDARD"
                    value={formData.tierCode || ''}
                    disabled={!!editingTier}
                    onChange={(e) => {
                      setFormData({ ...formData, tierCode: e.target.value.toUpperCase().replace(/\s+/g, '_') });
                      if (formErrors.tierCode) setFormErrors({ ...formErrors, tierCode: '' });
                    }}
                    className={`w-full px-3 py-2 text-xs font-mono font-semibold text-slate-900 bg-white border rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/15 disabled:bg-slate-100 disabled:text-slate-500 ${
                      formErrors.tierCode ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500' : 'border-slate-200 focus:border-blue-500'
                    }`}
                  />
                  {formErrors.tierCode && (
                    <p className="text-[11px] text-rose-600 font-medium mt-1">{formErrors.tierCode}</p>
                  )}
                </div>

                {/* Tier Name */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Service Tier Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Tier 1: Standard Residential Units"
                    value={formData.tierName || ''}
                    onChange={(e) => {
                      setFormData({ ...formData, tierName: e.target.value });
                      if (formErrors.tierName) setFormErrors({ ...formErrors, tierName: '' });
                    }}
                    className={`w-full px-3 py-2 text-xs text-slate-900 bg-white border rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/15 ${
                      formErrors.tierName ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500' : 'border-slate-200 focus:border-blue-500'
                    }`}
                  />
                  {formErrors.tierName && (
                    <p className="text-[11px] text-rose-600 font-medium mt-1">{formErrors.tierName}</p>
                  )}
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Scope &amp; Property Description <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={3}
                  placeholder="Describe property eligibility, survey depth, and assessment guidelines..."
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
                    Inactive service tiers are hidden from new agency assignments.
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
                form="service-tier-master-form"
                className="px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{editingTier ? 'Update Service Tier' : 'Save Service Tier'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* In-app Delete Confirmation Modal */}
      {tierToDelete && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white w-full max-w-md rounded-xl border border-slate-200 shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
            {/* Sticky White Header */}
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0 bg-white">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-slate-900 leading-tight">Delete Service Tier</h3>
                  <p className="text-xs text-slate-500 mt-0.5">This action cannot be undone</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setTierToDelete(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto">
              <p className="text-xs text-slate-600 leading-relaxed">
                Are you sure you want to delete service tier{' '}
                <strong className="font-semibold text-slate-900">&ldquo;{tierToDelete.tierName}&rdquo;</strong>{' '}
                <span className="font-mono text-slate-700">({tierToDelete.tierCode})</span>? This will remove this service tier category from available dropdown options.
              </p>
            </div>

            {/* Sticky Footer */}
            <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between shrink-0">
              <button
                type="button"
                onClick={() => setTierToDelete(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (onDeleteServiceTier) {
                    onDeleteServiceTier(tierToDelete.tierCode || tierToDelete.id);
                  }
                  setTierToDelete(null);
                }}
                className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-xs transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Confirm Delete</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
