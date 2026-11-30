import React, { useState } from 'react';
import {
  Coins,
  Plus,
  Search,
  CheckCircle2,
  XCircle,
  Edit2,
  Trash2,
  AlertTriangle,
  Tag,
  Filter,
  Check,
  X,
  RotateCcw,
  Info,
  DollarSign,
  Car,
  Clock,
  ShieldAlert,
  HelpCircle,
  Layers,
  ChevronDown,
  Power,
  ArrowLeft,
  Briefcase,
} from 'lucide-react';
import { ExtraChargeMaster, AgencyTypeMaster } from '../../types';
import { INITIAL_AGENCY_TYPE_MASTERS } from '../../data/mockData';

interface ExtraChargeMasterManagementProps {
  extraCharges: ExtraChargeMaster[];
  agencyTypes?: AgencyTypeMaster[];
  onAddExtraCharge: (newCharge: ExtraChargeMaster) => void;
  onUpdateExtraCharge: (updatedCharge: ExtraChargeMaster) => void;
  onToggleExtraChargeStatus: (chargeId: string) => void;
  onDeleteExtraCharge?: (chargeId: string) => void;
  onNavigateToAgreements?: () => void;
}

const CATEGORY_STYLES: Record<string, { bg: string; text: string; border: string; label: string }> = {
  TRAVEL: { bg: 'bg-teal-50', text: 'text-teal-700', border: 'border-teal-200', label: 'Travel & OGL' },
  URGENCY: { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200', label: 'Urgency & Express' },
  INSPECTION: { bg: 'bg-indigo-50', text: 'text-indigo-700', border: 'border-indigo-200', label: 'Technical & Survey' },
  GOVERNMENT: { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200', label: 'Govt & SRO Search' },
  OTHER: { bg: 'bg-slate-50', text: 'text-slate-700', border: 'border-slate-200', label: 'Other Allowance' },
};

export const ExtraChargeMasterManagement: React.FC<ExtraChargeMasterManagementProps> = ({
  extraCharges,
  agencyTypes = INITIAL_AGENCY_TYPE_MASTERS,
  onAddExtraCharge,
  onUpdateExtraCharge,
  onToggleExtraChargeStatus,
  onDeleteExtraCharge,
  onNavigateToAgreements,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [agencyTypeFilter, setAgencyTypeFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCharge, setEditingCharge] = useState<ExtraChargeMaster | null>(null);

  // In-app Delete Confirmation Modal State (replaces blocked window.confirm)
  const [chargeToDelete, setChargeToDelete] = useState<{
    id: string;
    chargeCode: string;
    chargeName: string;
  } | null>(null);
  const [openChargeMenu, setOpenChargeMenu] = useState<{
    charge: ExtraChargeMaster;
    top: number;
    left: number;
    openUpward: boolean;
  } | null>(null);

  // Form State
  const [formData, setFormData] = useState<Partial<ExtraChargeMaster>>({
    chargeCode: '',
    chargeName: '',
    category: 'TRAVEL',
    defaultAmount: 25,
    unit: 'PER_KM',
    description: '',
    mappedAgencyTypeCodes: ['VALUER'],
    isActive: true,
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Reset or Open Create Modal
  const handleOpenCreateModal = () => {
    setEditingCharge(null);
    setFormData({
      chargeCode: '',
      chargeName: '',
      category: 'TRAVEL',
      defaultAmount: 25,
      unit: 'PER_KM',
      description: '',
      mappedAgencyTypeCodes: agencyTypes.map((t) => t.typeCode),
      isActive: true,
    });
    setFormErrors({});
    setIsModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEditModal = (charge: ExtraChargeMaster) => {
    setEditingCharge(charge);
    setFormData({
      chargeCode: charge.chargeCode,
      chargeName: charge.chargeName,
      category: charge.category || 'OTHER',
      defaultAmount: charge.defaultAmount,
      unit: charge.unit || 'FIXED',
      description: charge.description || '',
      mappedAgencyTypeCodes: charge.mappedAgencyTypeCodes && charge.mappedAgencyTypeCodes.length > 0
        ? [...charge.mappedAgencyTypeCodes]
        : agencyTypes.map((t) => t.typeCode),
      isActive: charge.isActive,
    });
    setFormErrors({});
    setIsModalOpen(true);
  };

  // Validate form
  const validate = () => {
    const errors: Record<string, string> = {};
    if (!formData.chargeCode?.trim()) {
      errors.chargeCode = 'Charge code is required (e.g. OGL, URGENT_TAT)';
    } else if (
      !editingCharge &&
      extraCharges.some((c) => c.chargeCode.toLowerCase() === formData.chargeCode?.trim().toLowerCase())
    ) {
      errors.chargeCode = 'A surcharge with this code already exists';
    }

    if (!formData.chargeName?.trim()) {
      errors.chargeName = 'Display charge name is required';
    }

    if (formData.defaultAmount === undefined || formData.defaultAmount < 0) {
      errors.defaultAmount = 'Default amount must be 0 or higher';
    }

    if (!formData.mappedAgencyTypeCodes || formData.mappedAgencyTypeCodes.length === 0) {
      errors.mappedAgencyTypeCodes = 'Select at least one mapped agency type';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Handle Form Submit
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const mappedCodes = formData.mappedAgencyTypeCodes && formData.mappedAgencyTypeCodes.length > 0
      ? formData.mappedAgencyTypeCodes
      : agencyTypes.map((t) => t.typeCode);

    if (editingCharge) {
      const updated: ExtraChargeMaster = {
        ...editingCharge,
        chargeCode: formData.chargeCode!.trim().toUpperCase(),
        chargeName: formData.chargeName!.trim(),
        category: (formData.category as any) || 'OTHER',
        defaultAmount: Number(formData.defaultAmount) || 0,
        unit: formData.unit || 'FIXED',
        description: formData.description?.trim() || '',
        mappedAgencyTypeCodes: mappedCodes,
        isActive: formData.isActive ?? true,
        updatedAt: new Date().toISOString().split('T')[0],
      };
      onUpdateExtraCharge(updated);
    } else {
      const newCharge: ExtraChargeMaster = {
        id: `EXC-${Date.now().toString().slice(-5)}`,
        chargeCode: formData.chargeCode!.trim().toUpperCase(),
        chargeName: formData.chargeName!.trim(),
        category: (formData.category as any) || 'OTHER',
        defaultAmount: Number(formData.defaultAmount) || 0,
        unit: formData.unit || 'FIXED',
        description: formData.description?.trim() || '',
        mappedAgencyTypeCodes: mappedCodes,
        isActive: formData.isActive ?? true,
        createdAt: new Date().toISOString().split('T')[0],
      };
      onAddExtraCharge(newCharge);
    }

    setIsModalOpen(false);
  };

  // Filtered List
  const filteredCharges = extraCharges.filter((charge) => {
    const matchesSearch =
      charge.chargeCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
      charge.chargeName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (charge.description && charge.description.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesCategory = categoryFilter === 'ALL' || charge.category === categoryFilter;

    const matchesAgencyType =
      agencyTypeFilter === 'ALL' ||
      (charge.mappedAgencyTypeCodes
        ? charge.mappedAgencyTypeCodes.includes(agencyTypeFilter)
        : true);

    const matchesStatus =
      statusFilter === 'ALL' ||
      (statusFilter === 'ACTIVE' && charge.isActive) ||
      (statusFilter === 'INACTIVE' && !charge.isActive);

    return matchesSearch && matchesCategory && matchesAgencyType && matchesStatus;
  });

  // Metric counts
  const totalCount = extraCharges.length;
  const activeCount = extraCharges.filter((c) => c.isActive).length;
  const travelCount = extraCharges.filter((c) => c.category === 'TRAVEL').length;
  const urgencyCount = extraCharges.filter((c) => c.category === 'URGENCY').length;

  return (
    <div className="space-y-6">
      {/* 1. UNIFIED PAGE HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-rose-600 flex items-center justify-center text-white shadow-md shadow-rose-500/20 shrink-0">
            <Coins className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              Extra Charges &amp; Surcharges Master
            </h1>
            <p className="text-xs text-slate-500">
              {totalCount} configured ({activeCount} active) · Standardized allowances, OGL travel rates, express fees &amp; inspection surcharges
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onNavigateToAgreements && (
            <button
              type="button"
              onClick={onNavigateToAgreements}
              className="px-3.5 py-2 rounded-lg text-xs font-semibold text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-50 border border-slate-200 inline-flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Agreements</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleOpenCreateModal}
            className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 shadow-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Surcharge Type</span>
          </button>
        </div>
      </div>

      {/* 2. SEPARATE SEARCH & FILTER CARD */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Search by code, charge name or description..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-8 py-2 text-xs border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-rose-500 bg-slate-50 focus:bg-white transition-colors"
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
            <span className="text-xs text-slate-500 font-medium">Type:</span>
            <select
              value={agencyTypeFilter}
              onChange={(e) => setAgencyTypeFilter(e.target.value)}
              className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white text-slate-700 font-semibold focus:outline-hidden focus:ring-1 focus:ring-rose-500 cursor-pointer"
            >
              <option value="ALL">All Agency Types</option>
              {agencyTypes.map((type) => (
                <option key={type.id || type.typeCode} value={type.typeCode}>
                  {type.typeName} ({type.typeCode})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <Tag className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-xs text-slate-500 font-medium">Category:</span>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white text-slate-700 font-semibold focus:outline-hidden focus:ring-1 focus:ring-rose-500 cursor-pointer"
            >
              <option value="ALL">All Categories</option>
              <option value="TRAVEL">Travel &amp; OGL</option>
              <option value="URGENCY">Urgency &amp; Express</option>
              <option value="INSPECTION">Technical &amp; Survey</option>
              <option value="GOVERNMENT">Govt &amp; SRO Search</option>
              <option value="OTHER">Other Allowance</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-xs text-slate-500 font-medium">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white text-slate-700 font-semibold focus:outline-hidden focus:ring-1 focus:ring-rose-500 cursor-pointer"
            >
              <option value="ALL">All Statuses ({extraCharges.length})</option>
              <option value="ACTIVE">Active Only</option>
              <option value="INACTIVE">Inactive Only</option>
            </select>
          </div>

          {(searchQuery || agencyTypeFilter !== 'ALL' || categoryFilter !== 'ALL' || statusFilter !== 'ALL') && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setAgencyTypeFilter('ALL');
                setCategoryFilter('ALL');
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
                <th className="py-2.5 px-3">Charge Code</th>
                <th className="py-2.5 px-3">Charge Name</th>
                <th className="py-2.5 px-3">Mapped Agency Types</th>
                <th className="py-2.5 px-3">Category</th>
                <th className="py-2.5 px-3 text-right">Default Rate / Unit</th>
                <th className="py-2.5 px-3 text-center">Status</th>
                <th className="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredCharges.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    No extra charges found matching the selected filter criteria.
                  </td>
                </tr>
              ) : (
                filteredCharges.map((charge) => {
                  const cat = charge.category || 'OTHER';
                  const catStyle = CATEGORY_STYLES[cat] || CATEGORY_STYLES.OTHER;
                  const mapped = charge.mappedAgencyTypeCodes || ['VALUER'];
                  const mappedLabels = mapped
                    .map((typeCode) => agencyTypes.find((t) => t.typeCode === typeCode)?.typeName || typeCode)
                    .join(', ');
                  const isMenuOpen = openChargeMenu?.charge.id === charge.id;

                  return (
                    <tr
                      key={charge.id}
                      className={`hover:bg-slate-50/80 transition-colors whitespace-nowrap ${
                        !charge.isActive ? 'opacity-75' : ''
                      }`}
                    >
                      <td className="py-2.5 px-3">
                        <button
                          type="button"
                          onClick={() => handleOpenEditModal(charge)}
                          className="font-mono font-bold text-rose-700 hover:text-rose-900 hover:underline cursor-pointer focus:outline-hidden"
                          title="Edit Surcharge"
                        >
                          {charge.chargeCode}
                        </button>
                      </td>

                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-slate-900 max-w-[210px] truncate" title={charge.chargeName}>
                          {charge.chargeName}
                        </div>
                      </td>

                      <td className="py-2.5 px-3 text-slate-600">
                        <div className="max-w-[200px] truncate" title={mappedLabels}>
                          {mappedLabels}
                        </div>
                      </td>

                      <td className="py-2.5 px-3 text-slate-600">
                        {catStyle.label}
                      </td>

                      <td className="py-2.5 px-3 text-right tabular-nums">
                        <span className="font-semibold text-slate-900">
                          ₹{charge.defaultAmount.toLocaleString('en-IN')}
                        </span>
                        <span className="text-slate-400 text-[11px] ml-1">
                          {charge.unit === 'PER_KM' ? '/ KM' : charge.unit === 'PERCENT' ? '%' : 'Fixed'}
                        </span>
                      </td>

                      <td className="py-2.5 px-3 text-center">
                        <span
                          className={`inline-block text-[10px] font-bold px-2.5 py-0.5 rounded-full border whitespace-nowrap ${
                            charge.isActive
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-rose-50 text-rose-700 border-rose-200'
                          }`}
                        >
                          {charge.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>

                      <td className="py-2.5 px-3 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (isMenuOpen) {
                              setOpenChargeMenu(null);
                              return;
                            }
                            const rect = e.currentTarget.getBoundingClientRect();
                            const openUpward = window.innerHeight - rect.bottom < 200;
                            setOpenChargeMenu({
                              charge,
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
      {openChargeMenu && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setOpenChargeMenu(null)}
          />
          <div
            style={{
              top: openChargeMenu.top,
              left: openChargeMenu.left,
              transform: openChargeMenu.openUpward ? 'translateY(-100%)' : 'none',
            }}
            className="fixed w-48 bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 z-50 text-left animate-in fade-in zoom-in-95 duration-100"
          >
            <button
              type="button"
              onClick={() => {
                handleOpenEditModal(openChargeMenu.charge);
                setOpenChargeMenu(null);
              }}
              className="w-full text-left px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
            >
              <Edit2 className="w-3.5 h-3.5 text-rose-600" />
              <span>Edit Surcharge</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onToggleExtraChargeStatus(openChargeMenu.charge.id);
                setOpenChargeMenu(null);
              }}
              className={`w-full text-left px-3.5 py-2 text-xs font-medium flex items-center gap-2 cursor-pointer ${
                openChargeMenu.charge.isActive
                  ? 'text-amber-700 hover:bg-amber-50'
                  : 'text-emerald-700 hover:bg-emerald-50'
              }`}
            >
              <Power className="w-3.5 h-3.5" />
              <span>{openChargeMenu.charge.isActive ? 'Mark Inactive' : 'Mark Active'}</span>
            </button>

            {onDeleteExtraCharge && (
              <>
                <div className="my-1 border-t border-slate-100" />
                <button
                  type="button"
                  onClick={() => {
                    setChargeToDelete({
                      id: openChargeMenu.charge.id,
                      chargeCode: openChargeMenu.charge.chargeCode,
                      chargeName: openChargeMenu.charge.chargeName,
                    });
                    setOpenChargeMenu(null);
                  }}
                  className="w-full text-left px-3.5 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 flex items-center gap-2 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete Surcharge</span>
                </button>
              </>
            )}
          </div>
        </>
      )}

      {/* 5. Modal for Add / Edit */}
      {isModalOpen && (() => {
        const currentUnit = formData.unit || 'FIXED';
        const isPercent = currentUnit === 'PERCENT';
        const isPerKm = currentUnit === 'PER_KM';
        const rateLabel = isPercent
          ? 'Default Rate (%)'
          : isPerKm
          ? 'Default Rate (₹ / km)'
          : 'Default Flat Fee (₹)';
        const ratePlaceholder = isPercent ? '10' : isPerKm ? '25' : '1500';
        const rateHelper = isPercent
          ? 'Calculated as a percentage of the request base tariff.'
          : isPerKm
          ? 'Charged per excess KM beyond the agency geo limit.'
          : 'Applied as a flat fee per request regardless of distance.';
        const selectedAgencyTypeCount = formData.mappedAgencyTypeCodes?.length ?? 0;

        return (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-white w-full max-w-2xl rounded-xl border border-slate-200 shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
              {/* Sticky Header */}
              <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0 bg-white">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
                    <Coins className="w-4.5 h-4.5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-base font-bold text-slate-900 leading-tight truncate">
                      {editingCharge ? 'Edit Extra Charge Master' : 'Add Extra Charge Type'}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5 truncate">
                      {editingCharge
                        ? `Update rate configuration and agency applicability for ${editingCharge.chargeCode}`
                        : 'Configure a reusable surcharge rule for agency agreements and invoicing'}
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
                id="extra-charge-master-form"
                onSubmit={handleSubmit}
                className="flex-1 overflow-y-auto p-6 space-y-5"
              >
                {/* Row 1: Charge Code & Category */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Charge Code <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. OGL, URGENT_TAT"
                      value={formData.chargeCode || ''}
                      disabled={!!editingCharge}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          chargeCode: e.target.value.toUpperCase().replace(/\s+/g, '_'),
                        })
                      }
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 font-mono font-semibold uppercase text-slate-900 disabled:bg-slate-100 disabled:text-slate-500"
                    />
                    {formErrors.chargeCode ? (
                      <p className="text-[11px] text-rose-600 mt-1 font-medium">{formErrors.chargeCode}</p>
                    ) : (
                      <p className="text-[11px] text-slate-400 mt-1">
                        {editingCharge
                          ? 'Charge code is locked after creation.'
                          : 'Unique identifier; spaces convert to underscores.'}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Category <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={formData.category || 'TRAVEL'}
                      onChange={(e) => setFormData({ ...formData, category: e.target.value as any })}
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 font-medium text-slate-900 cursor-pointer"
                    >
                      <option value="TRAVEL">Travel & OGL</option>
                      <option value="URGENCY">Urgency & Express</option>
                      <option value="INSPECTION">Technical & Survey</option>
                      <option value="GOVERNMENT">Govt & SRO Search</option>
                      <option value="OTHER">Other Allowance</option>
                    </select>
                  </div>
                </div>

                {/* Row 2: Charge Name */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Charge Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Out of Geo Limit Travel Allowance"
                    value={formData.chargeName || ''}
                    onChange={(e) => setFormData({ ...formData, chargeName: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 text-slate-900"
                  />
                  {formErrors.chargeName && (
                    <p className="text-[11px] text-rose-600 mt-1 font-medium">{formErrors.chargeName}</p>
                  )}
                </div>

                {/* Row 3: Rate Unit & Dynamic Default Rate */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Rate Unit <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={currentUnit}
                      onChange={(e) => setFormData({ ...formData, unit: e.target.value as any })}
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 font-medium text-slate-900 cursor-pointer"
                    >
                      <option value="PER_KM">Per KM (Excess Distance)</option>
                      <option value="FIXED">Flat Fixed Amount (₹)</option>
                      <option value="PERCENT">Percentage of Base Tariff (%)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      {rateLabel} <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative">
                      {!isPercent && (
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400 pointer-events-none">
                          ₹
                        </span>
                      )}
                      <input
                        type="number"
                        min="0"
                        max={isPercent ? '100' : undefined}
                        step={isPercent ? '0.5' : '1'}
                        placeholder={ratePlaceholder}
                        value={formData.defaultAmount ?? ''}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            defaultAmount: e.target.value === '' ? undefined : Number(e.target.value),
                          })
                        }
                        className={`w-full py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 font-semibold text-slate-900 tabular-nums ${
                          isPercent ? 'pl-3 pr-8' : 'pl-7 pr-3'
                        }`}
                      />
                      {isPercent && (
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400 pointer-events-none">
                          %
                        </span>
                      )}
                    </div>
                    {formErrors.defaultAmount ? (
                      <p className="text-[11px] text-rose-600 mt-1 font-medium">{formErrors.defaultAmount}</p>
                    ) : (
                      <p className="text-[11px] text-slate-400 mt-1">{rateHelper}</p>
                    )}
                  </div>
                </div>

                {/* Row 4: Mapped Agency Types */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-semibold text-slate-700">
                      Mapped Agency Types <span className="text-rose-500">*</span>
                      <span className="ml-1.5 text-[11px] font-normal text-slate-400 tabular-nums">
                        ({selectedAgencyTypeCount} of {agencyTypes.length} selected)
                      </span>
                    </label>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setFormData({
                            ...formData,
                            mappedAgencyTypeCodes: agencyTypes.map((t) => t.typeCode),
                          })
                        }
                        className="text-[11px] font-semibold text-blue-600 hover:text-blue-700 hover:underline cursor-pointer"
                      >
                        Select All
                      </button>
                      <span className="text-slate-300 text-xs">|</span>
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, mappedAgencyTypeCodes: [] })}
                        className="text-[11px] font-semibold text-slate-500 hover:text-slate-700 hover:underline cursor-pointer"
                      >
                        Clear
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-3 rounded-lg border border-slate-200 bg-slate-50/70">
                    {agencyTypes.map((type) => {
                      const isChecked = formData.mappedAgencyTypeCodes?.includes(type.typeCode) ?? false;
                      return (
                        <label
                          key={type.id || type.typeCode}
                          className={`flex items-center gap-2.5 px-3 py-2 rounded-lg border text-xs cursor-pointer transition-colors ${
                            isChecked
                              ? 'bg-blue-50/80 border-blue-300 text-blue-900 font-semibold'
                              : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300 font-medium'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={(e) => {
                              const current = formData.mappedAgencyTypeCodes || [];
                              const next = e.target.checked
                                ? [...current, type.typeCode]
                                : current.filter((c) => c !== type.typeCode);
                              setFormData({ ...formData, mappedAgencyTypeCodes: next });
                            }}
                            className="rounded border-slate-300 accent-blue-600 w-3.5 h-3.5 cursor-pointer shrink-0"
                          />
                          <span className="truncate">
                            {type.typeName}{' '}
                            <span className="text-[10px] font-mono text-slate-400 font-normal">
                              ({type.typeCode})
                            </span>
                          </span>
                        </label>
                      );
                    })}
                  </div>
                  {formErrors.mappedAgencyTypeCodes ? (
                    <p className="text-[11px] text-rose-600 mt-1 font-medium">
                      {formErrors.mappedAgencyTypeCodes}
                    </p>
                  ) : (
                    <p className="text-[11px] text-slate-400 mt-1">
                      Only agreements matching the selected agency types can map this surcharge.
                    </p>
                  )}
                </div>

                {/* Row 5: Description */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Description & Applicability
                  </label>
                  <textarea
                    rows={2}
                    placeholder="e.g. Applied for inspections beyond standard municipal boundaries"
                    value={formData.description || ''}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 text-slate-900 resize-none"
                  />
                </div>

                {/* Row 6: Master Status */}
                <div className="flex items-center justify-between gap-4 px-4 py-3 rounded-lg bg-slate-50 border border-slate-200">
                  <div>
                    <div className="text-xs font-semibold text-slate-800">Master Status</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      Control whether this charge is available for agency agreement rate cards
                    </div>
                  </div>
                  <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, isActive: true })}
                      className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                        formData.isActive
                          ? 'bg-blue-600 text-white shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Active
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, isActive: false })}
                      className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                        !formData.isActive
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
                  form="extra-charge-master-form"
                  className="px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs transition-colors cursor-pointer"
                >
                  {editingCharge ? 'Save Changes' : 'Create Extra Charge'}
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* In-app Delete Confirmation Modal (100% reliable in iFrames) */}
      {chargeToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-white">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center shrink-0">
                  <Trash2 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 leading-tight">Delete Extra Charge</h3>
                  <p className="text-xs text-slate-500 mt-0.5">This action cannot be undone</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setChargeToDelete(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6">
              <p className="text-xs text-slate-600 leading-relaxed">
                Are you sure you want to permanently delete extra charge{' '}
                <strong className="text-slate-900 font-semibold">
                  [{chargeToDelete.chargeCode}] {chargeToDelete.chargeName}
                </strong>{' '}
                from the master? Existing agreements may reference this rate.
              </p>
            </div>

            <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setChargeToDelete(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (onDeleteExtraCharge) {
                    onDeleteExtraCharge(chargeToDelete.id);
                  }
                  setChargeToDelete(null);
                }}
                className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-xs transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Surcharge</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
