import React, { useState, useMemo } from 'react';
import {
  Building2,
  Users,
  GitBranch,
  ShieldCheck,
  Plus,
  Search,
  CheckCircle2,
  AlertCircle,
  Edit3,
  Trash2,
  HardHat,
  Phone,
  Mail,
  Award,
  Layers,
  MapPin,
  Check,
  X,
  Eye,
  FileText,
  Clock,
  Calendar,
  Sparkles,
  Compass,
  FileSignature,
  KeyRound,
  Copy,
  Lock,
  ArrowRight,
  Shield,
  HelpCircle,
  ExternalLink,
  ChevronRight,
  ChevronDown,
  SlidersHorizontal,
  Save,
  Filter,
  RotateCcw,
} from 'lucide-react';
import {
  ParentVendor,
  VendorChildAccount,
  BankBranch,
  ServiceTierMaster,
  AgencyTypeMaster,
  AgencyAgreement,
} from '../../types';
import { DependencyBlockedModal } from '../Modals/DependencyBlockedModal';
import { validateVendorDeactivation, DeactivationValidationResult } from '../../utils/masterValidation';
import { INITIAL_SERVICE_TIER_MASTERS } from '../../utils/tariffHelpers';
import { INITIAL_AGENCY_TYPE_MASTERS } from '../../data/mockData';
import { INITIAL_AGENCY_AGREEMENTS } from '../../data/agreementData';

interface VendorAccessManagementProps {
  vendors: ParentVendor[];
  branches: BankBranch[];
  serviceTiers?: ServiceTierMaster[];
  agencyTypes?: AgencyTypeMaster[];
  agreements?: AgencyAgreement[];
  onOpenOnboardModal: () => void;
  onOpenAddChildModal: (parentVendorId: string) => void;
  onToggleVendorStatus: (parentVendorId: string) => void;
  onToggleChildStatus: (parentVendorId: string, childId: string, status?: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED') => void;
  onOpenEditBranchMapping: (parentVendor: ParentVendor) => void;
  onUpdateVendorServiceTiers?: (
    parentVendorId: string,
    assignedTiers: string[],
    assignedServiceTierRates?: any[]
  ) => void;
  onUpdateAgencyType?: (parentVendorId: string, agencyTypeCode: string) => void;
  onOpenAgencyPurge?: (agencyId?: string) => void;
  onNavigateToTariffMatrix?: () => void;
  onNavigateToRbacMatrix?: () => void;
  onUpdateChildBranches?: (
    parentVendorId: string,
    childId: string,
    branchCodes: string[],
    branchNames: string[]
  ) => void;
  onUpdateVendorEmail?: (parentVendorId: string, newEmail: string) => void;
  onUpdateVendor?: (vendor: ParentVendor) => void;
  onDeleteVendor?: (parentVendorId: string) => void;
}

export const VendorAccessManagement: React.FC<VendorAccessManagementProps> = ({
  vendors,
  branches,
  serviceTiers = INITIAL_SERVICE_TIER_MASTERS,
  agencyTypes = INITIAL_AGENCY_TYPE_MASTERS,
  agreements = [],
  onOpenOnboardModal,
  onOpenAddChildModal,
  onToggleVendorStatus,
  onToggleChildStatus,
  onOpenEditBranchMapping,
  onUpdateVendorServiceTiers,
  onUpdateAgencyType,
  onOpenAgencyPurge,
  onNavigateToTariffMatrix,
  onNavigateToRbacMatrix,
  onUpdateChildBranches,
  onUpdateVendorEmail,
  onUpdateVendor,
  onDeleteVendor,
}) => {
  // Only Search Query and Agency Type Filter are retained (KPI cards and other filters removed)
  const [searchQuery, setSearchQuery] = useState('');
  const [agencyTypeFilter, setAgencyTypeFilter] = useState<string>('ALL');
  const [blockedValidation, setBlockedValidation] = useState<DeactivationValidationResult | null>(null);

  // In-app Delete Confirmation Modal State
  const [vendorToDelete, setVendorToDelete] = useState<ParentVendor | null>(null);

  // In-app Edit Modal State
  const [vendorToEdit, setVendorToEdit] = useState<ParentVendor | null>(null);
  const [editFormData, setEditFormData] = useState<{
    agencyName: string;
    agreementId: string;
    agencyType: string;
    agencyTypeName: string;
    primaryEmail: string;
    primaryPhone: string;
    contactPerson: string;
    role: 'VENDOR_PARENT_ADMIN' | 'VENDOR_FIELD_VALUER';
    status: 'ACTIVE' | 'SUSPENDED';
  }>({
    agencyName: '',
    agreementId: '',
    agencyType: 'VALUER',
    agencyTypeName: 'Valuer',
    primaryEmail: '',
    primaryPhone: '',
    contactPerson: '',
    role: 'VENDOR_PARENT_ADMIN',
    status: 'ACTIVE',
  });
  const [editFormErrors, setEditFormErrors] = useState<Record<string, string>>({});

  // Agency User Detail Modal State
  const [selectedVendorForModal, setSelectedVendorForModal] = useState<ParentVendor | null>(null);
  // RBAC Matrix Permissions tab is removed. Available tabs: agreement, valuers, branches
  const [modalTab, setModalTab] = useState<'agreement' | 'valuers' | 'branches'>('agreement');

  // Multi-branch assignment state for a field valuer inside the Agency Detail modal
  const [editingValuerChildId, setEditingValuerChildId] = useState<string | null>(null);
  const [editingValuerBranches, setEditingValuerBranches] = useState<string[]>([]);

  // Parent Agency Email Editing state
  const [isEditingAgencyEmail, setIsEditingAgencyEmail] = useState(false);
  const [editingAgencyEmailValue, setEditingAgencyEmailValue] = useState('');
  const [agencyEmailError, setAgencyEmailError] = useState('');
  const [agencyEmailSaveSuccess, setAgencyEmailSaveSuccess] = useState(false);

  // Local state to track modified child valuer branch assignments for instant UI feedback
  const [localValuerOverrides, setLocalValuerOverrides] = useState<
    Record<string, { codes: string[]; names: string[] }>
  >({});

  // Copy feedback state
  const [copiedUserId, setCopiedUserId] = useState<string | null>(null);

  // Floating More Menu State
  const [openVendorMenu, setOpenVendorMenu] = useState<{
    vendor: ParentVendor;
    top: number;
    left: number;
    openUpward: boolean;
  } | null>(null);

  const handleCopyUserId = (idToCopy: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    navigator.clipboard.writeText(idToCopy);
    setCopiedUserId(idToCopy);
    setTimeout(() => setCopiedUserId(null), 2000);
  };

  const handleToggleVendorStatusSafe = (vendor: ParentVendor, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (vendor.status === 'ACTIVE') {
      const res = validateVendorDeactivation(vendor);
      if (!res.canDeactivate) {
        setBlockedValidation(res);
        return;
      }
    }
    onToggleVendorStatus(vendor.parentVendorId);
    if (selectedVendorForModal?.parentVendorId === vendor.parentVendorId) {
      setSelectedVendorForModal({
        ...selectedVendorForModal,
        status: selectedVendorForModal.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE',
      });
    }
  };

  // Helper to resolve linked agreement for a vendor
  const getLinkedAgreement = (vendor: ParentVendor): AgencyAgreement | undefined => {
    if (!vendor) return undefined;
    const vAgrId = (vendor.agreementId || '').trim().toLowerCase();
    const vName = (vendor.agencyName || '').trim().toLowerCase();
    const vParentId = (vendor.parentVendorId || '').trim().toLowerCase();

    return (agreements || []).find((a) => {
      if (!a) return false;
      const aAgrId = (a.agreementId || '').trim().toLowerCase();
      const aName = (a.agencyName || '').trim().toLowerCase();
      const aLinkedId = (a.linkedVendorId || '').trim().toLowerCase();

      return (
        (Boolean(aAgrId) && Boolean(vAgrId) && aAgrId === vAgrId) ||
        (Boolean(aName) && Boolean(vName) && aName === vName) ||
        (Boolean(aLinkedId) && Boolean(vParentId) && aLinkedId === vParentId)
      );
    });
  };

  // Filter vendors: Strictly Search and Agency Type Dropdown Filter
  const filteredVendors = useMemo(() => {
    return vendors.filter((v) => {
      const q = (searchQuery || '').toLowerCase().trim();
      const linkedAgr = getLinkedAgreement(v);
      const effectiveAgrId = v.agreementId || linkedAgr?.agreementId || '';
      const effectiveEmail = v.userId || v.primaryEmail || '';

      const matchesSearch =
        !q ||
        effectiveEmail.toLowerCase().includes(q) ||
        (v.agencyName || '').toLowerCase().includes(q) ||
        effectiveAgrId.toLowerCase().includes(q) ||
        (v.contactPerson || '').toLowerCase().includes(q) ||
        (v.primaryPhone || '').toLowerCase().includes(q) ||
        (v.agencyType || '').toLowerCase().includes(q) ||
        (v.agencyTypeName || '').toLowerCase().includes(q) ||
        (v.parentVendorId || '').toLowerCase().includes(q);

      const matchesAgencyType =
        agencyTypeFilter === 'ALL' ||
        (v.agencyType && v.agencyType.toUpperCase() === agencyTypeFilter.toUpperCase()) ||
        (v.agencyTypeName && v.agencyTypeName.toUpperCase() === agencyTypeFilter.toUpperCase());

      return matchesSearch && matchesAgencyType;
    });
  }, [vendors, searchQuery, agencyTypeFilter, agreements]);

  // Resolve service jurisdiction branches for the modal's currently selected vendor
  const modalLinkedAgreement = selectedVendorForModal
    ? getLinkedAgreement(selectedVendorForModal)
    : undefined;

  const modalJurisdictionBranchCodes = useMemo(() => {
    if (modalLinkedAgreement?.serviceBranchCodes && modalLinkedAgreement.serviceBranchCodes.length > 0) {
      return modalLinkedAgreement.serviceBranchCodes;
    }
    if (selectedVendorForModal?.mappedBranchCodes && selectedVendorForModal.mappedBranchCodes.length > 0) {
      return selectedVendorForModal.mappedBranchCodes;
    }
    return branches.slice(0, 4).map((b) => b.branchCode);
  }, [modalLinkedAgreement, selectedVendorForModal, branches]);

  const modalJurisdictionBranches = useMemo(() => {
    return branches.filter((b) => modalJurisdictionBranchCodes.includes(b.branchCode));
  }, [branches, modalJurisdictionBranchCodes]);

  // Open multi-branch assignment for a specific field valuer
  const handleStartEditValuerBranches = (child: VendorChildAccount) => {
    setEditingValuerChildId(child.childId);
    const existing =
      localValuerOverrides[child.childId]?.codes ||
      child.mappedBranchCodes ||
      (child.mappedBranchCode ? [child.mappedBranchCode] : []);
    setEditingValuerBranches(existing.length > 0 ? existing : [modalJurisdictionBranchCodes[0] || 'BLR-HSR']);
  };

  const handleToggleValuerBranchSelection = (code: string) => {
    setEditingValuerBranches((prev) => {
      if (prev.includes(code)) {
        if (prev.length === 1) return prev; // At least one branch required
        return prev.filter((c) => c !== code);
      } else {
        return [...prev, code];
      }
    });
  };

  const handleSelectAllJurisdictionBranches = () => {
    setEditingValuerBranches(modalJurisdictionBranches.map((b) => b.branchCode));
  };

  const handleSaveValuerBranches = (childId: string) => {
    if (!selectedVendorForModal) return;
    const branchNames = editingValuerBranches.map((code) => {
      const bObj = branches.find((b) => b.branchCode === code);
      return bObj ? bObj.branchName : code;
    });

    // Save locally
    setLocalValuerOverrides((prev) => ({
      ...prev,
      [childId]: {
        codes: editingValuerBranches,
        names: branchNames,
      },
    }));

    // Update selected vendor state
    const updatedChildren = (selectedVendorForModal.childAccounts || []).map((ch) => {
      if (ch.childId === childId) {
        return {
          ...ch,
          mappedBranchCode: editingValuerBranches[0] || ch.mappedBranchCode,
          mappedBranchName: branchNames[0] || ch.mappedBranchName,
          mappedBranchCodes: editingValuerBranches,
          mappedBranchNames: branchNames,
        };
      }
      return ch;
    });

    setSelectedVendorForModal({
      ...selectedVendorForModal,
      childAccounts: updatedChildren,
    });

    // Notify parent if handler is present
    if (onUpdateChildBranches) {
      onUpdateChildBranches(
        selectedVendorForModal.parentVendorId,
        childId,
        editingValuerBranches,
        branchNames
      );
    }

    setEditingValuerChildId(null);
  };

  // Start editing parent agency email
  const handleStartEditEmail = () => {
    if (!selectedVendorForModal) return;
    setEditingAgencyEmailValue(selectedVendorForModal.primaryEmail || selectedVendorForModal.userId || '');
    setIsEditingAgencyEmail(true);
    setAgencyEmailError('');
    setAgencyEmailSaveSuccess(false);
  };

  // Save modified parent agency email
  const handleSaveAgencyEmail = () => {
    if (!selectedVendorForModal) return;
    const cleanEmail = editingAgencyEmailValue.trim().toLowerCase();
    const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!cleanEmail) {
      setAgencyEmailError('Email ID cannot be blank');
      return;
    }
    if (!EMAIL_REGEX.test(cleanEmail)) {
      setAgencyEmailError('Please enter a valid email address');
      return;
    }

    const updated: ParentVendor = {
      ...selectedVendorForModal,
      primaryEmail: cleanEmail,
      userId: cleanEmail,
    };
    setSelectedVendorForModal(updated);

    if (onUpdateVendorEmail) {
      onUpdateVendorEmail(selectedVendorForModal.parentVendorId, cleanEmail);
    }
    setIsEditingAgencyEmail(false);
    setAgencyEmailSaveSuccess(true);
    setTimeout(() => setAgencyEmailSaveSuccess(false), 3000);
  };

  // Child ID status transition: ACTIVE / INACTIVE / SUSPENDED
  const handleSetChildStatus = (childId: string, nextStatus: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED') => {
    if (!selectedVendorForModal) return;
    const updatedChildren = (selectedVendorForModal.childAccounts || []).map((ch) => {
      if (ch.childId === childId) {
        return { ...ch, status: nextStatus };
      }
      return ch;
    });

    setSelectedVendorForModal({
      ...selectedVendorForModal,
      childAccounts: updatedChildren,
    });

    onToggleChildStatus(selectedVendorForModal.parentVendorId, childId, nextStatus);
  };

  // Open Edit Modal for Agency User ID record
  const handleOpenEditModal = (vendor: ParentVendor) => {
    setVendorToEdit(vendor);
    const linkedAgr = getLinkedAgreement(vendor);
    setEditFormData({
      agencyName: vendor.agencyName,
      agreementId: vendor.agreementId || linkedAgr?.agreementId || '',
      agencyType: vendor.agencyType || linkedAgr?.agencyType || 'VALUER',
      agencyTypeName: vendor.agencyTypeName || linkedAgr?.agencyTypeName || 'Valuer',
      primaryEmail: vendor.primaryEmail || vendor.userId || '',
      primaryPhone: vendor.primaryPhone || linkedAgr?.mobileNo || '',
      contactPerson: vendor.contactPerson || linkedAgr?.agencyPrincipalName || vendor.agencyName,
      role: (vendor.role as any) || 'VENDOR_PARENT_ADMIN',
      status: vendor.status === 'SUSPENDED' ? 'SUSPENDED' : 'ACTIVE',
    });
    setEditFormErrors({});
  };

  // Save changes to Agency User ID
  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!vendorToEdit) return;
    const errs: Record<string, string> = {};
    const cleanEmail = editFormData.primaryEmail.trim().toLowerCase();
    const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!cleanEmail) {
      errs.primaryEmail = 'Email ID (Login ID) is required';
    } else if (!EMAIL_REGEX.test(cleanEmail)) {
      errs.primaryEmail = 'Please enter a valid email address';
    }
    if (!editFormData.primaryPhone.trim()) {
      errs.primaryPhone = 'Mobile number is required';
    }
    if (!editFormData.agencyName.trim()) {
      errs.agencyName = 'Agency name is required';
    }
    if (Object.keys(errs).length > 0) {
      setEditFormErrors(errs);
      return;
    }

    const updated: ParentVendor = {
      ...vendorToEdit,
      agencyName: editFormData.agencyName.trim(),
      agreementId: editFormData.agreementId,
      agencyType: editFormData.agencyType,
      agencyTypeName: editFormData.agencyTypeName,
      primaryEmail: cleanEmail,
      userId: cleanEmail,
      primaryPhone: editFormData.primaryPhone.trim(),
      contactPerson: editFormData.contactPerson.trim(),
      role: editFormData.role,
      status: editFormData.status,
    };

    if (onUpdateVendor) {
      onUpdateVendor(updated);
    }
    setVendorToEdit(null);
  };

  // Confirm delete Agency User ID
  const handleConfirmDeleteVendor = () => {
    if (!vendorToDelete) return;
    if (onDeleteVendor) {
      onDeleteVendor(vendorToDelete.parentVendorId);
    } else if (onOpenAgencyPurge) {
      onOpenAgencyPurge(vendorToDelete.parentVendorId);
    }
    setVendorToDelete(null);
  };

  return (
    <div className="space-y-6">
      {/* Unified Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-purple-600 flex items-center justify-center text-white shadow-md shadow-purple-500/20 shrink-0">
            <KeyRound className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              Agency User Access
            </h1>
            <p className="text-xs text-slate-500">
              {vendors.length} Agencies · Agreement-linked agency login credentials &amp; branch jurisdictions
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          {onNavigateToRbacMatrix && (
            <button
              type="button"
              onClick={onNavigateToRbacMatrix}
              className="px-3.5 py-2 rounded-lg text-xs font-semibold text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-50 border border-slate-200 inline-flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
              title="Open Role-Based Access Control (RBAC) Matrix"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-slate-500" />
              <span>RBAC Matrix</span>
            </button>
          )}

          {onOpenAgencyPurge && (
            <button
              type="button"
              onClick={() => onOpenAgencyPurge()}
              className="px-3.5 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:text-rose-700 bg-white hover:bg-rose-50 border border-slate-200 hover:border-rose-200 inline-flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
              title="Purge / Delete Agency Records"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Purge</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenOnboardModal}
            className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-purple-600 hover:bg-purple-700 shadow-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create Agency User ID</span>
          </button>
        </div>
      </div>

      {/* Separate Search & Filter Card */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Search user ID, agreement ID, agency, phone..."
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
            <span className="text-xs text-slate-500 font-medium">Agency Type:</span>
            <select
              value={agencyTypeFilter}
              onChange={(e) => setAgencyTypeFilter(e.target.value)}
              className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white text-slate-700 font-semibold focus:outline-hidden focus:ring-1 focus:ring-purple-500 cursor-pointer"
            >
              <option value="ALL">All Agency Types ({vendors.length})</option>
              {agencyTypes.map((at) => (
                <option key={at.typeCode} value={at.typeCode}>
                  {at.typeName}
                </option>
              ))}
            </select>
          </div>

          {(searchQuery || agencyTypeFilter !== 'ALL') && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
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

      {/* Unified Single-Row Data Grid */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/90 text-[11px] font-semibold text-slate-500 uppercase tracking-wider border-b border-slate-200 whitespace-nowrap">
                <th className="py-2.5 px-3">User ID (eMail)</th>
                <th className="py-2.5 px-3">Agreement ID</th>
                <th className="py-2.5 px-3">Agency Name</th>
                <th className="py-2.5 px-3">Type</th>
                <th className="py-2.5 px-3">Contact &amp; Mobile</th>
                <th className="py-2.5 px-3">Role</th>
                <th className="py-2.5 px-3 text-center">Status</th>
                <th className="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredVendors.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-12 text-slate-400">
                    No Agency User IDs found matching your criteria.
                  </td>
                </tr>
              ) : (
                filteredVendors.map((vendor) => {
                  const isActive = vendor.status === 'ACTIVE';
                  const linkedAgr = getLinkedAgreement(vendor);
                  const effectiveAgrId = vendor.agreementId || linkedAgr?.agreementId || 'AGR-2026-001';
                  const effectiveEmail = vendor.userId || vendor.primaryEmail || 'agency.admin@valuation.com';
                  const effectiveRole = vendor.role || 'VENDOR_PARENT_ADMIN';
                  const effectiveMobile = vendor.primaryPhone || linkedAgr?.mobileNo || '+91 98450 11000';
                  const effectiveContact = vendor.contactPerson || linkedAgr?.agencyPrincipalName || vendor.agencyName;
                  const currentAgencyType = vendor.agencyType || linkedAgr?.agencyType || 'VALUER';
                  const isMenuOpen = openVendorMenu?.vendor.parentVendorId === vendor.parentVendorId;

                  return (
                    <tr
                      key={vendor.parentVendorId}
                      className="hover:bg-slate-50/80 transition-colors whitespace-nowrap"
                    >
                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedVendorForModal(vendor);
                              setModalTab('agreement');
                              setEditingValuerChildId(null);
                            }}
                            className="font-mono font-bold text-purple-700 hover:text-purple-900 hover:underline cursor-pointer truncate max-w-[200px]"
                            title={`ID: ${vendor.parentVendorId} · View Agency Details`}
                          >
                            {effectiveEmail}
                          </button>
                          <button
                            type="button"
                            onClick={(e) => handleCopyUserId(effectiveEmail, e)}
                            className="text-slate-400 hover:text-purple-600 p-0.5 rounded transition-colors cursor-pointer"
                            title="Copy User ID"
                          >
                            {copiedUserId === effectiveEmail ? (
                              <Check className="w-3 h-3 text-emerald-600" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                          </button>
                        </div>
                      </td>

                      <td className="py-2.5 px-3 font-mono font-semibold text-slate-700">
                        {effectiveAgrId}
                      </td>

                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-slate-900 truncate max-w-[180px]" title={vendor.agencyName}>
                          {vendor.agencyName}
                        </div>
                      </td>

                      <td className="py-2.5 px-3 text-slate-600">
                        {vendor.agencyTypeName || currentAgencyType}
                      </td>

                      <td className="py-2.5 px-3">
                        <div className="max-w-[210px] truncate" title={`${effectiveContact} · ${effectiveMobile}`}>
                          <span className="font-medium text-slate-800">{effectiveContact}</span>
                          <span className="text-slate-400 font-mono text-[11px] tabular-nums"> · {effectiveMobile}</span>
                        </div>
                      </td>

                      <td className="py-2.5 px-3 text-slate-600">
                        {effectiveRole === 'VENDOR_FIELD_VALUER' ? 'Field Valuer' : 'Vendor Parent Admin'}
                      </td>

                      <td className="py-2.5 px-3 text-center">
                        <span
                          className={`inline-block text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                            isActive
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-rose-50 text-rose-700 border-rose-200'
                          }`}
                        >
                          {isActive ? 'Active' : 'Suspended'}
                        </span>
                      </td>

                      <td className="py-2.5 px-3 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (isMenuOpen) {
                              setOpenVendorMenu(null);
                              return;
                            }
                            const rect = e.currentTarget.getBoundingClientRect();
                            const openUpward = window.innerHeight - rect.bottom < 200;
                            setOpenVendorMenu({
                              vendor,
                              top: openUpward ? rect.top - 4 : rect.bottom + 4,
                              left: Math.min(rect.right - 208, window.innerWidth - 220),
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
      {openVendorMenu && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpenVendorMenu(null)} />
          <div
            style={{
              top: openVendorMenu.top,
              left: openVendorMenu.left,
              transform: openVendorMenu.openUpward ? 'translateY(-100%)' : 'none',
            }}
            className="fixed w-52 bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 z-50 text-left animate-in fade-in zoom-in-95 duration-100"
          >
            <button
              type="button"
              onClick={() => {
                setSelectedVendorForModal(openVendorMenu.vendor);
                setModalTab('agreement');
                setEditingValuerChildId(null);
                setOpenVendorMenu(null);
              }}
              className="w-full text-left px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5 text-purple-600" />
              <span>View Profile &amp; Valuers</span>
            </button>

            <button
              type="button"
              onClick={() => {
                handleOpenEditModal(openVendorMenu.vendor);
                setOpenVendorMenu(null);
              }}
              className="w-full text-left px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5 text-blue-600" />
              <span>Edit Agency User ID</span>
            </button>

            <button
              type="button"
              onClick={(e) => {
                handleToggleVendorStatusSafe(openVendorMenu.vendor, e);
                setOpenVendorMenu(null);
              }}
              className="w-full text-left px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
            >
              {openVendorMenu.vendor.status === 'ACTIVE' ? (
                <>
                  <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
                  <span>Suspend User ID</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Activate User ID</span>
                </>
              )}
            </button>

            <div className="my-1 border-t border-slate-100" />
            <button
              type="button"
              onClick={() => {
                setVendorToDelete(openVendorMenu.vendor);
                setOpenVendorMenu(null);
              }}
              className="w-full text-left px-3.5 py-2 text-xs font-medium text-rose-700 hover:bg-rose-50 flex items-center gap-2 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5 text-rose-600" />
              <span>Delete Agency User ID</span>
            </button>
          </div>
        </>
      )}

      {/* AGENCY DETAIL MODAL */}
      {selectedVendorForModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white w-full max-w-3xl rounded-xl border border-slate-200 shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
            {/* Sticky White Header */}
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0 bg-white">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
                  <KeyRound className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-base font-bold text-slate-900 leading-tight truncate">
                      {selectedVendorForModal.agencyName}
                    </h3>
                    <span className="font-mono text-[11px] font-semibold text-slate-700 bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded">
                      {selectedVendorForModal.agreementId || modalLinkedAgreement?.agreementId || 'AGR-2026-001'}
                    </span>
                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded border ${
                        selectedVendorForModal.status === 'ACTIVE'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-rose-50 text-rose-700 border-rose-200'
                      }`}
                    >
                      {selectedVendorForModal.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5 truncate">
                    User ID: <strong className="text-slate-700 font-mono">{selectedVendorForModal.userId || selectedVendorForModal.primaryEmail}</strong> · Type: {selectedVendorForModal.agencyTypeName || selectedVendorForModal.agencyType || 'Valuer'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSelectedVendorForModal(null);
                  setEditingValuerChildId(null);
                }}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Underline Tab Bar */}
            <div className="flex items-center gap-1 px-6 border-b border-slate-200 bg-white shrink-0">
              <button
                type="button"
                onClick={() => setModalTab('agreement')}
                className={`px-3 py-2.5 text-xs font-semibold flex items-center gap-1.5 border-b-2 -mb-px cursor-pointer transition-colors ${
                  modalTab === 'agreement'
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <FileSignature className="w-3.5 h-3.5" />
                <span>Agreement &amp; Agency Profile</span>
              </button>

              <button
                type="button"
                onClick={() => setModalTab('valuers')}
                className={`px-3 py-2.5 text-xs font-semibold flex items-center gap-1.5 border-b-2 -mb-px cursor-pointer transition-colors ${
                  modalTab === 'valuers'
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Field Valuers &amp; Branch Allocation ({selectedVendorForModal.childAccounts?.length || 0})</span>
              </button>

              <button
                type="button"
                onClick={() => setModalTab('branches')}
                className={`px-3 py-2.5 text-xs font-semibold flex items-center gap-1.5 border-b-2 -mb-px cursor-pointer transition-colors ${
                  modalTab === 'branches'
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <GitBranch className="w-3.5 h-3.5" />
                <span>Service Jurisdiction ({modalJurisdictionBranchCodes.length})</span>
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {/* TAB 1: Agreement & Agency Profile */}
              {modalTab === 'agreement' && (
                <div className="border border-slate-200 rounded-lg overflow-hidden divide-y divide-slate-100 text-xs">
                  <div className="px-4 py-2.5 bg-slate-50 font-semibold text-slate-800 flex items-center justify-between">
                    <span>Agency User Provisioning Profile</span>
                    <span className="text-[11px] text-slate-500 font-medium">Linked to Master Agreement</span>
                  </div>

                  <div className="px-4 py-3 grid grid-cols-3 items-center">
                    <span className="font-medium text-slate-500">Agreement ID</span>
                    <div className="col-span-2 flex items-center gap-2">
                      <span className="font-mono font-semibold text-slate-900 bg-slate-50 border border-slate-200 px-2 py-0.5 rounded">
                        {selectedVendorForModal.agreementId || modalLinkedAgreement?.agreementId || 'AGR-2026-001'}
                      </span>
                      <span className="text-[11px] text-slate-500">Auto-derives profile</span>
                    </div>
                  </div>

                  <div className="px-4 py-3 grid grid-cols-3 items-center">
                    <span className="font-medium text-slate-500">Agency Name</span>
                    <div className="col-span-2">
                      <span className="font-semibold text-slate-900">{selectedVendorForModal.agencyName}</span>
                    </div>
                  </div>

                  <div className="px-4 py-3 grid grid-cols-3 items-center">
                    <span className="font-medium text-slate-500">Agency Type</span>
                    <div className="col-span-2">
                      <span className="font-medium text-slate-800">
                        {selectedVendorForModal.agencyTypeName || selectedVendorForModal.agencyType || 'Valuer'}
                      </span>
                    </div>
                  </div>

                  {/* Editable Parent Agency eMail */}
                  {isEditingAgencyEmail ? (
                    <div className="px-4 py-3 grid grid-cols-3 items-start bg-blue-50/30">
                      <div className="pt-1.5">
                        <span className="font-semibold text-slate-800 block">eMail Id (Login ID)</span>
                        <span className="text-[10px] text-slate-500">Master Agency Contact</span>
                      </div>
                      <div className="col-span-2 space-y-1.5">
                        <div className="flex items-center gap-2">
                          <input
                            type="email"
                            value={editingAgencyEmailValue}
                            onChange={(e) => {
                              setEditingAgencyEmailValue(e.target.value);
                              if (agencyEmailError) setAgencyEmailError('');
                            }}
                            placeholder="agency.admin@valuation.in"
                            className="flex-1 px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 text-slate-900"
                            autoFocus
                          />
                          <button
                            type="button"
                            onClick={handleSaveAgencyEmail}
                            className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs rounded-lg cursor-pointer transition-colors flex items-center gap-1"
                          >
                            <Save className="w-3.5 h-3.5" />
                            <span>Save</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setIsEditingAgencyEmail(false);
                              setAgencyEmailError('');
                            }}
                            className="px-2.5 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 font-semibold text-xs rounded-lg cursor-pointer transition-colors"
                          >
                            Cancel
                          </button>
                        </div>
                        {agencyEmailError && (
                          <p className="text-[11px] text-rose-600 font-medium flex items-center gap-1">
                            <AlertCircle className="w-3 h-3 shrink-0" />
                            <span>{agencyEmailError}</span>
                          </p>
                        )}
                        <p className="text-[11px] text-slate-500">
                          Updates agency contact email and synchronizes the agency User ID.
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="px-4 py-3 grid grid-cols-3 items-center">
                      <span className="font-medium text-slate-500">eMail Id</span>
                      <div className="col-span-2 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-medium text-slate-900 truncate">
                            {selectedVendorForModal.primaryEmail}
                          </span>
                          {agencyEmailSaveSuccess && (
                            <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded inline-flex items-center gap-1">
                              <Check className="w-3 h-3" />
                              <span>Saved</span>
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={handleStartEditEmail}
                          className="px-2.5 py-1 text-xs font-semibold text-slate-700 hover:text-blue-700 bg-white hover:bg-blue-50 rounded-lg border border-slate-200 hover:border-blue-200 inline-flex items-center gap-1 transition-colors cursor-pointer shrink-0"
                          title="Edit Agency Email ID"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit Email</span>
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="px-4 py-3 grid grid-cols-3 items-center">
                    <span className="font-medium text-slate-500">Mobile Number</span>
                    <div className="col-span-2">
                      <span className="font-medium text-slate-900">{selectedVendorForModal.primaryPhone}</span>
                    </div>
                  </div>

                  <div className="px-4 py-3 grid grid-cols-3 items-center bg-slate-50/70">
                    <span className="font-medium text-slate-600">User ID</span>
                    <div className="col-span-2 flex items-center gap-2 flex-wrap">
                      <span className="font-mono font-semibold text-slate-900 bg-white border border-slate-200 px-2 py-0.5 rounded">
                        {selectedVendorForModal.userId || selectedVendorForModal.primaryEmail}
                      </span>
                      <span className="text-[11px] text-slate-500">Mirrors primary email ID</span>
                    </div>
                  </div>

                  <div className="px-4 py-3 grid grid-cols-3 items-center">
                    <span className="font-medium text-slate-500">RBAC Role</span>
                    <div className="col-span-2">
                      <span className="font-semibold text-slate-800">
                        {selectedVendorForModal.role === 'VENDOR_FIELD_VALUER'
                          ? 'Field Valuer'
                          : 'Vendor Parent Agency Admin'}
                      </span>
                    </div>
                  </div>

                  <div className="px-4 py-3 grid grid-cols-3 items-center">
                    <span className="font-medium text-slate-500">Service Geo Limit</span>
                    <div className="col-span-2 flex items-center gap-2 flex-wrap">
                      <span className="font-mono font-semibold text-slate-800 bg-slate-50 border border-slate-200 px-2 py-0.5 rounded text-xs inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-500" />
                        <span>
                          {typeof modalLinkedAgreement?.serviceGeoLimit === 'number'
                            ? modalLinkedAgreement.serviceGeoLimit
                            : parseInt(String(modalLinkedAgreement?.serviceGeoLimit || selectedVendorForModal.serviceGeoLimitKm || '25').replace(/\D+/g, ''), 10) || 25} KM
                        </span>
                      </span>
                      <span className="text-[11px] text-slate-500">
                        Authorized radial territory boundary from branch office
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: Field Valuers & Multi-Branch Allocation */}
              {modalTab === 'valuers' && (
                <div className="space-y-4">
                  {/* Service Jurisdiction Banner */}
                  <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                        <FileSignature className="w-4 h-4 text-blue-600" />
                        <span>Agreement Jurisdiction: {modalLinkedAgreement?.agreementId || selectedVendorForModal.agreementId}</span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Field valuers can be assigned to multiple branches within this authorized jurisdiction ({modalJurisdictionBranchCodes.length} branches).
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenAddChildModal(selectedVendorForModal.parentVendorId)}
                      className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0 transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Field Valuer</span>
                    </button>
                  </div>

                  {(!selectedVendorForModal.childAccounts || selectedVendorForModal.childAccounts.length === 0) ? (
                    <div className="p-8 text-center bg-slate-50 rounded-lg border border-slate-200 text-slate-400">
                      <Users className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                      <p className="text-xs font-semibold text-slate-700">No Field Valuers Registered</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Add field valuers to assign them to one or multiple branches within this agency agreement.
                      </p>
                      <button
                        type="button"
                        onClick={() => onOpenAddChildModal(selectedVendorForModal.parentVendorId)}
                        className="mt-3 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add First Field Valuer</span>
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {selectedVendorForModal.childAccounts.map((ch) => {
                        const isEditingThisValuer = editingValuerChildId === ch.childId;
                        const effectiveBranchCodes =
                          localValuerOverrides[ch.childId]?.codes ||
                          ch.mappedBranchCodes ||
                          (ch.mappedBranchCode ? [ch.mappedBranchCode] : []);

                        return (
                          <div
                            key={ch.childId}
                            className="p-4 rounded-lg border border-slate-200 bg-white space-y-3"
                          >
                            {/* Card Header */}
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2.5 border-b border-slate-100">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-700 border border-slate-200 flex items-center justify-center shrink-0">
                                  <HardHat className="w-4 h-4" />
                                </div>
                                <div className="min-w-0">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="font-semibold text-slate-900 text-xs truncate">{ch.valuerName}</span>
                                    <span className="font-mono text-[11px] text-slate-600 bg-slate-50 border border-slate-200 px-1.5 py-0.5 rounded">
                                      {ch.childId}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-1.5 text-[11px] text-slate-500 mt-0.5">
                                    <span>Login ID:</span>
                                    <span className="font-mono font-medium text-slate-800">{ch.email}</span>
                                  </div>
                                </div>
                              </div>

                              {/* Status Control */}
                              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 self-start sm:self-auto shrink-0">
                                <button
                                  type="button"
                                  onClick={() => handleSetChildStatus(ch.childId, 'ACTIVE')}
                                  className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer ${
                                    ch.status === 'ACTIVE'
                                      ? 'bg-blue-600 text-white shadow-2xs'
                                      : 'text-slate-600 hover:text-slate-900'
                                  }`}
                                  title="Mark valuer as Active"
                                >
                                  Active
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleSetChildStatus(ch.childId, 'INACTIVE')}
                                  className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer ${
                                    ch.status === 'INACTIVE'
                                      ? 'bg-slate-700 text-white shadow-2xs'
                                      : 'text-slate-600 hover:text-slate-900'
                                  }`}
                                  title="Mark valuer as Inactive"
                                >
                                  Inactive
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleSetChildStatus(ch.childId, 'SUSPENDED')}
                                  className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer ${
                                    ch.status === 'SUSPENDED'
                                      ? 'bg-rose-600 text-white shadow-2xs'
                                      : 'text-slate-600 hover:text-rose-700'
                                  }`}
                                  title="Suspend valuer access"
                                >
                                  Suspend
                                </button>
                              </div>
                            </div>

                            {/* Detail Strip */}
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] bg-slate-50 p-2.5 rounded-lg border border-slate-200/70">
                              <div>
                                <span className="text-[10px] text-slate-400 uppercase font-semibold block">Designation</span>
                                <span className="font-semibold text-slate-800">{ch.designation}</span>
                              </div>
                              <div>
                                <span className="text-[10px] text-slate-400 uppercase font-semibold block">Mobile Contact</span>
                                <span className="font-medium text-slate-800">{ch.phone}</span>
                              </div>
                              <div>
                                <span className="text-[10px] text-slate-400 uppercase font-semibold block">IBBI Reg. No.</span>
                                <span className="font-mono font-medium text-slate-700">{ch.ibbiRegNo || 'N/A'}</span>
                              </div>
                              <div>
                                <span className="text-[10px] text-slate-400 uppercase font-semibold block">Qualification</span>
                                <span className="font-medium text-slate-700 truncate block">{ch.qualification || 'Certified Valuer'}</span>
                              </div>
                            </div>

                            {/* Branch Jurisdiction & Assignment Button */}
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
                              <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                                <span className="text-[11px] font-semibold text-slate-500">
                                  Service Branches ({effectiveBranchCodes.length}):
                                </span>
                                {effectiveBranchCodes.map((bCode) => {
                                  const br = branches.find((b) => b.branchCode === bCode);
                                  return (
                                    <span
                                      key={bCode}
                                      className="inline-flex items-center gap-1 text-[11px] font-medium bg-slate-50 text-slate-800 border border-slate-200 px-2 py-0.5 rounded"
                                    >
                                      <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                                      <span className="font-semibold">{bCode}</span>
                                      <span className="text-slate-400">·</span>
                                      <span className="text-slate-600">{br?.branchName || bCode}</span>
                                    </span>
                                  );
                                })}
                              </div>

                              <button
                                type="button"
                                onClick={() => handleStartEditValuerBranches(ch)}
                                className="px-2.5 py-1 text-xs font-semibold text-slate-700 hover:text-blue-700 bg-white hover:bg-blue-50 border border-slate-200 hover:border-blue-200 rounded-lg inline-flex items-center gap-1 cursor-pointer transition-colors shrink-0 self-start sm:self-auto"
                                title="Assign multiple branches within service jurisdiction"
                              >
                                <GitBranch className="w-3.5 h-3.5" />
                                <span>Assign Branches</span>
                              </button>
                            </div>

                            {/* Multi-Branch Assignment Editor */}
                            {isEditingThisValuer && (
                              <div className="mt-3 p-3.5 bg-slate-50 border border-slate-200 rounded-lg space-y-3">
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-1.5">
                                    <SlidersHorizontal className="w-4 h-4 text-blue-600" />
                                    <span className="text-xs font-semibold text-slate-900">
                                      Assign Branches to {ch.valuerName}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={handleSelectAllJurisdictionBranches}
                                      className="text-[11px] font-semibold text-blue-600 hover:underline cursor-pointer"
                                    >
                                      Select All ({modalJurisdictionBranches.length})
                                    </button>
                                    <span className="text-slate-300">|</span>
                                    <button
                                      type="button"
                                      onClick={() => setEditingValuerBranches(modalJurisdictionBranches.slice(0, 1).map((b) => b.branchCode))}
                                      className="text-[11px] font-semibold text-slate-500 hover:underline cursor-pointer"
                                    >
                                      Reset
                                    </button>
                                  </div>
                                </div>

                                <p className="text-[11px] text-slate-500">
                                  Select the branch offices within agreement jurisdiction where this valuer is authorized to perform surveys.
                                </p>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto">
                                  {modalJurisdictionBranches.map((br) => {
                                    const isChecked = editingValuerBranches.includes(br.branchCode);
                                    return (
                                      <div
                                        key={br.branchCode}
                                        onClick={() => handleToggleValuerBranchSelection(br.branchCode)}
                                        className={`p-2 rounded-lg border text-xs cursor-pointer transition-colors flex items-start gap-2 ${
                                          isChecked
                                            ? 'bg-blue-50/70 border-blue-300 text-blue-950 font-semibold'
                                            : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                                        }`}
                                      >
                                        <input
                                          type="checkbox"
                                          checked={isChecked}
                                          onChange={() => {}}
                                          className="mt-0.5 rounded accent-blue-600 pointer-events-none"
                                        />
                                        <div className="min-w-0">
                                          <div className="text-xs font-semibold truncate">{br.branchName}</div>
                                          <div className="text-[10px] text-slate-500 font-mono">
                                            {br.branchCode} · {br.city}
                                          </div>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>

                                <div className="pt-2 flex items-center justify-between border-t border-slate-200">
                                  <span className="text-[11px] text-slate-600 font-medium">
                                    {editingValuerBranches.length} branch(es) chosen
                                  </span>
                                  <div className="flex items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => setEditingValuerChildId(null)}
                                      className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg cursor-pointer"
                                    >
                                      Cancel
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleSaveValuerBranches(ch.childId)}
                                      className="px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer shadow-xs"
                                    >
                                      Save Assignment
                                    </button>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: Service Jurisdiction Branches */}
              {modalTab === 'branches' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-semibold text-slate-900">
                        Authorized Service Jurisdiction Branches
                      </h4>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Defined in Agency Agreement {modalLinkedAgreement?.agreementId || selectedVendorForModal.agreementId}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenEditBranchMapping(selectedVendorForModal)}
                      className="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-lg text-xs font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-slate-500" />
                      <span>Edit Mapping</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {modalJurisdictionBranchCodes.map((bCode) => {
                      const br = branches.find((b) => b.branchCode === bCode);
                      return (
                        <div
                          key={bCode}
                          className="p-3 rounded-lg border border-slate-200 bg-slate-50/70 flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
                            <div className="min-w-0">
                              <div className="font-semibold text-slate-800 truncate">{br?.branchName || bCode}</div>
                              <div className="text-[10px] text-slate-500 font-mono">
                                Code: {bCode} · {br?.city || 'Jurisdiction Branch'}
                              </div>
                            </div>
                          </div>
                          <span className="text-[11px] font-semibold text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded shrink-0">
                            Empanelled
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Sticky Footer */}
            <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between shrink-0">
              <span className="text-xs text-slate-500">
                Agency Credential ID: <strong className="font-mono text-slate-800">{selectedVendorForModal.parentVendorId}</strong>
              </span>
              <button
                type="button"
                onClick={() => {
                  setSelectedVendorForModal(null);
                  setEditingValuerChildId(null);
                }}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Blocked Deactivation Modal */}
      {blockedValidation && (
        <DependencyBlockedModal
          isOpen={!!blockedValidation}
          onClose={() => setBlockedValidation(null)}
          validationResult={blockedValidation}
        />
      )}

      {/* IN-APP EDIT AGENCY USER ID MODAL */}
      {vendorToEdit && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white w-full max-w-lg rounded-xl border border-slate-200 shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
            {/* Sticky White Header */}
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0 bg-white">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
                  <Edit3 className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-slate-900 leading-tight truncate">
                    Edit Agency User ID
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5 truncate">
                    Update agency credentials and administrative details.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setVendorToEdit(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <form id="edit-agency-user-form" onSubmit={handleSaveEdit} className="flex-1 overflow-y-auto p-6 space-y-5 text-xs">
              {/* Agreement ID & Agency Type */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Agreement ID</label>
                  <select
                    value={editFormData.agreementId}
                    onChange={(e) => {
                      const selectedAgr = agreements.find((a) => a.agreementId === e.target.value);
                      if (selectedAgr) {
                        setEditFormData({
                          ...editFormData,
                          agreementId: selectedAgr.agreementId,
                          agencyName: selectedAgr.agencyName || editFormData.agencyName,
                          agencyType: selectedAgr.agencyType || editFormData.agencyType,
                          agencyTypeName: selectedAgr.agencyTypeName || editFormData.agencyTypeName,
                        });
                      } else {
                        setEditFormData({ ...editFormData, agreementId: e.target.value });
                      }
                    }}
                    className="w-full px-3 py-2 text-xs font-mono font-semibold text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
                  >
                    {(agreements || [])
                      .filter((a): a is AgencyAgreement => Boolean(a && a.agreementId))
                      .map((a) => (
                        <option key={a.agreementId} value={a.agreementId}>
                          {a.agreementId} - {a.agencyName || 'Agency'}
                        </option>
                      ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Agency Type</label>
                  <select
                    value={editFormData.agencyType}
                    onChange={(e) => {
                      const matched = agencyTypes.find((t) => t.typeCode === e.target.value);
                      setEditFormData({
                        ...editFormData,
                        agencyType: e.target.value,
                        agencyTypeName: matched?.typeName || e.target.value,
                      });
                    }}
                    className="w-full px-3 py-2 text-xs text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
                  >
                    {agencyTypes.map((t) => (
                      <option key={t.typeCode} value={t.typeCode}>
                        {t.typeName} ({t.typeCode})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Agency Name */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Agency Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={editFormData.agencyName}
                  onChange={(e) => setEditFormData({ ...editFormData, agencyName: e.target.value })}
                  className="w-full px-3 py-2 text-xs text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
                />
                {editFormErrors.agencyName && (
                  <p className="text-[11px] text-rose-600 font-medium mt-1">{editFormErrors.agencyName}</p>
                )}
              </div>

              {/* eMail Id (Login ID) & Mobile */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    eMail Id (Login ID) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="email"
                    value={editFormData.primaryEmail}
                    onChange={(e) => setEditFormData({ ...editFormData, primaryEmail: e.target.value })}
                    className="w-full px-3 py-2 text-xs font-mono text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
                  />
                  {editFormErrors.primaryEmail && (
                    <p className="text-[11px] text-rose-600 font-medium mt-1">{editFormErrors.primaryEmail}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Mobile Number <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={editFormData.primaryPhone}
                    onChange={(e) => setEditFormData({ ...editFormData, primaryPhone: e.target.value })}
                    className="w-full px-3 py-2 text-xs text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
                  />
                  {editFormErrors.primaryPhone && (
                    <p className="text-[11px] text-rose-600 font-medium mt-1">{editFormErrors.primaryPhone}</p>
                  )}
                </div>
              </div>

              {/* Contact Person */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Contact Person / Principal</label>
                <input
                  type="text"
                  value={editFormData.contactPerson}
                  onChange={(e) => setEditFormData({ ...editFormData, contactPerson: e.target.value })}
                  className="w-full px-3 py-2 text-xs text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
                />
              </div>

              {/* Role & Status */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Role (RBAC)</label>
                  <select
                    value={editFormData.role}
                    onChange={(e) =>
                      setEditFormData({
                        ...editFormData,
                        role: e.target.value as 'VENDOR_PARENT_ADMIN' | 'VENDOR_FIELD_VALUER',
                      })
                    }
                    className="w-full px-3 py-2 text-xs text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
                  >
                    <option value="VENDOR_PARENT_ADMIN">Vendor Parent Admin</option>
                    <option value="VENDOR_FIELD_VALUER">Field Valuer</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Account Status</label>
                  <div className="inline-flex w-full rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                    <button
                      type="button"
                      onClick={() => setEditFormData({ ...editFormData, status: 'ACTIVE' })}
                      className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                        editFormData.status === 'ACTIVE'
                          ? 'bg-blue-600 text-white shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Active
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditFormData({ ...editFormData, status: 'SUSPENDED' })}
                      className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                        editFormData.status === 'SUSPENDED'
                          ? 'bg-slate-700 text-white shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Suspended
                    </button>
                  </div>
                </div>
              </div>
            </form>

            {/* Sticky Footer */}
            <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between shrink-0">
              <button
                type="button"
                onClick={() => setVendorToEdit(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="edit-agency-user-form"
                className="px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save Changes</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* IN-APP DELETE AGENCY USER ID CONFIRMATION MODAL */}
      {vendorToDelete && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white w-full max-w-md rounded-xl border border-slate-200 shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
            {/* Sticky White Header */}
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0 bg-white">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center shrink-0">
                  <Trash2 className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-slate-900 leading-tight">Delete Agency User ID</h3>
                  <p className="text-xs text-slate-500 mt-0.5">This action cannot be undone</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setVendorToDelete(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto">
              <p className="text-xs text-slate-600 leading-relaxed">
                Are you sure you want to permanently delete Agency User ID{' '}
                <strong className="text-slate-900 font-semibold font-mono">
                  {vendorToDelete.userId || vendorToDelete.primaryEmail}
                </strong>{' '}
                for <strong className="text-slate-900 font-semibold">{vendorToDelete.agencyName}</strong> (Agreement:{' '}
                <strong className="text-slate-800 font-mono">{vendorToDelete.agreementId}</strong>)?
              </p>
            </div>

            {/* Sticky Footer */}
            <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between shrink-0">
              <button
                type="button"
                onClick={() => setVendorToDelete(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteVendor}
                className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-xs transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Agency ID</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
