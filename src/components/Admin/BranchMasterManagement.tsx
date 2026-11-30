import React, { useState, useMemo } from 'react';
import {
  GitBranch,
  Building2,
  Plus,
  Search,
  MapPin,
  CheckCircle2,
  AlertCircle,
  Edit2,
  Power,
  X,
  ShieldCheck,
  Filter,
  HardHat,
  Globe,
  Layers,
  Building,
  Trash2,
  ChevronDown,
  RotateCcw,
} from 'lucide-react';
import { BankBranch, ParentVendor, StateMaster, RegionMaster, CityMaster, BankEmployee } from '../../types';
import { INITIAL_STATE_MASTERS, INITIAL_REGION_MASTERS, INITIAL_CITY_MASTERS } from '../../data/mockData';
import { DependencyBlockedModal } from '../Modals/DependencyBlockedModal';
import { validateBranchDeactivation, DeactivationValidationResult } from '../../utils/masterValidation';

interface BranchMasterManagementProps {
  branches: BankBranch[];
  vendors: ParentVendor[];
  employees?: BankEmployee[];
  states?: StateMaster[];
  regions?: RegionMaster[];
  cities?: CityMaster[];
  onAddBranch: (newBranch: BankBranch) => void;
  onUpdateBranch: (updatedBranch: BankBranch) => void;
  onToggleBranchStatus?: (branchCode: string) => void;
  onDeleteBranch?: (branchCode: string) => void;
}

export const BranchMasterManagement: React.FC<BranchMasterManagementProps> = ({
  branches,
  vendors,
  employees = [],
  states = INITIAL_STATE_MASTERS,
  regions = INITIAL_REGION_MASTERS,
  cities = INITIAL_CITY_MASTERS,
  onAddBranch,
  onUpdateBranch,
  onToggleBranchStatus,
  onDeleteBranch,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRegionFilter, setSelectedRegionFilter] = useState('ALL');
  const [selectedStateFilter, setSelectedStateFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingBranch, setEditingBranch] = useState<BankBranch | null>(null);
  const [viewingVendorsForBranch, setViewingVendorsForBranch] = useState<BankBranch | null>(null);
  const [blockedValidation, setBlockedValidation] = useState<DeactivationValidationResult | null>(null);
  const [branchToDelete, setBranchToDelete] = useState<BankBranch | null>(null);
  const [openBranchMenu, setOpenBranchMenu] = useState<{
    branch: BankBranch;
    top: number;
    left: number;
    openUpward: boolean;
  } | null>(null);

  // Form State for Add Branch
  const [newBranchCode, setNewBranchCode] = useState('');
  const [newBranchName, setNewBranchName] = useState('');
  const [newCityCode, setNewCityCode] = useState('');
  const [newStateCode, setNewStateCode] = useState('');
  const [newRegionCode, setNewRegionCode] = useState('');
  const [newAddressLine, setNewAddressLine] = useState('');
  const [newPincode, setNewPincode] = useState('');
  const [newStatus, setNewStatus] = useState<'ACTIVE' | 'INACTIVE'>('ACTIVE');
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Compute mapped vendors per branch
  const getMappedVendorsCount = (bCode: string) => {
    return vendors.filter((v) => (v.mappedBranchCodes || []).includes(bCode)).length;
  };

  const getMappedVendorsList = (bCode: string) => {
    const list = vendors.filter((v) => (v.mappedBranchCodes || []).includes(bCode));
    const seen = new Set<string>();
    return list.filter((v) => {
      const id = v.parentVendorId;
      if (!id || seen.has(id)) return false;
      seen.add(id);
      return true;
    });
  };

  // KPI calculations
  const branchStats = useMemo(() => {
    const total = branches.length;
    const active = branches.filter((b) => (b.status ?? 'ACTIVE') === 'ACTIVE').length;
    const inactive = total - active;
    return { total, active, inactive };
  }, [branches]);

  // Filtered branches
  const filteredBranches = useMemo(() => {
    return branches.filter((branch) => {
      const bStatus = branch.status ?? 'ACTIVE';
      if (statusFilter !== 'ALL' && bStatus !== statusFilter) {
        return false;
      }
      if (selectedRegionFilter !== 'ALL') {
        const matchesRegionCode = branch.regionCode === selectedRegionFilter;
        const matchesRegionName = branch.region === selectedRegionFilter;
        if (!matchesRegionCode && !matchesRegionName) return false;
      }
      if (selectedStateFilter !== 'ALL') {
        const matchesStateCode = branch.stateCode === selectedStateFilter;
        const matchesStateName = branch.state === selectedStateFilter;
        if (!matchesStateCode && !matchesStateName) return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesCode = (branch.branchCode || '').toLowerCase().includes(q);
        const matchesName = (branch.branchName || '').toLowerCase().includes(q);
        const matchesCity = (branch.city || '').toLowerCase().includes(q);
        const matchesState = (branch.state || '').toLowerCase().includes(q);
        const matchesRegion = (branch.region || '').toLowerCase().includes(q);
        const matchesPincode = (branch.pincode || '').includes(q);
        return matchesCode || matchesName || matchesCity || matchesState || matchesRegion || matchesPincode;
      }
      return true;
    });
  }, [branches, selectedRegionFilter, selectedStateFilter, statusFilter, searchQuery]);

  // When city is selected in Add modal, auto-populate state and region
  const handleCityChangeInAdd = (cityCode: string) => {
    setNewCityCode(cityCode);
    const matchedCity = cities.find((c) => c.cityCode === cityCode);
    if (matchedCity) {
      setNewStateCode(matchedCity.stateCode);
      setNewRegionCode(matchedCity.regionCode);
      if (formErrors.cityCode) setFormErrors((p) => ({ ...p, cityCode: '' }));
      if (formErrors.stateCode) setFormErrors((p) => ({ ...p, stateCode: '' }));
      if (formErrors.regionCode) setFormErrors((p) => ({ ...p, regionCode: '' }));
    }
  };

  // Validate Add Branch Form
  const validateAddForm = (): boolean => {
    const errs: Record<string, string> = {};
    const cleanCode = newBranchCode.trim().toUpperCase();

    if (!cleanCode) {
      errs.branchCode = 'Branch Code is required (e.g. HYD-HITEC)';
    } else if (cleanCode.length < 3) {
      errs.branchCode = 'Branch Code must be at least 3 characters';
    } else if (branches.some((b) => b.branchCode.toUpperCase() === cleanCode)) {
      errs.branchCode = 'Branch Code already exists in master';
    }

    if (!newBranchName.trim()) {
      errs.branchName = 'Branch Name is required';
    } else if (newBranchName.trim().length < 4) {
      errs.branchName = 'Branch Name must be at least 4 characters';
    }

    if (!newCityCode) {
      errs.cityCode = 'City Master mapping is required';
    }

    if (!newStateCode) {
      errs.stateCode = 'State Master mapping is required';
    }

    if (!newRegionCode) {
      errs.regionCode = 'Operating Region Master is required';
    }

    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSaveNewBranch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateAddForm()) return;

    const matchedCity = cities.find((c) => c.cityCode === newCityCode);
    const matchedState = states.find((s) => s.stateCode === newStateCode);
    const matchedRegion = regions.find((r) => r.regionCode === newRegionCode);

    const newBranch: BankBranch = {
      branchCode: newBranchCode.trim().toUpperCase(),
      branchName: newBranchName.trim(),
      city: matchedCity ? matchedCity.cityName : newCityCode,
      state: matchedState ? matchedState.stateName : newStateCode,
      region: matchedRegion ? matchedRegion.regionName : newRegionCode,
      cityCode: newCityCode,
      stateCode: newStateCode,
      regionCode: newRegionCode,
      addressLine: newAddressLine.trim() || undefined,
      pincode: newPincode.trim() || undefined,
      status: newStatus,
      activeVendorsCount: 0,
    };

    onAddBranch(newBranch);
    setIsAddModalOpen(false);
    resetForm();
  };

  const handleToggleStatus = (branch: BankBranch) => {
    const isCurrentActive = (branch.status ?? 'ACTIVE') === 'ACTIVE';
    if (isCurrentActive) {
      const res = validateBranchDeactivation(branch, vendors, employees);
      if (!res.canDeactivate) {
        setBlockedValidation(res);
        return;
      }
    }
    if (onToggleBranchStatus) {
      onToggleBranchStatus(branch.branchCode);
    } else {
      const nextStatus: 'ACTIVE' | 'INACTIVE' = isCurrentActive ? 'INACTIVE' : 'ACTIVE';
      onUpdateBranch({
        ...branch,
        status: nextStatus,
      });
    }
  };

  const handleOpenEdit = (branch: BankBranch) => {
    setEditingBranch({ ...branch });
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBranch) return;

    if (editingBranch.status === 'INACTIVE') {
      const origBranch = branches.find((b) => b.branchCode === editingBranch.branchCode);
      if ((origBranch?.status ?? 'ACTIVE') === 'ACTIVE') {
        const res = validateBranchDeactivation(editingBranch, vendors, employees);
        if (!res.canDeactivate) {
          setBlockedValidation(res);
          return;
        }
      }
    }

    const matchedCity = cities.find((c) => c.cityCode === editingBranch.cityCode);
    const matchedState = states.find((s) => s.stateCode === editingBranch.stateCode);
    const matchedRegion = regions.find((r) => r.regionCode === editingBranch.regionCode);

    const updated: BankBranch = {
      ...editingBranch,
      city: matchedCity ? matchedCity.cityName : editingBranch.city,
      state: matchedState ? matchedState.stateName : editingBranch.state,
      region: matchedRegion ? matchedRegion.regionName : editingBranch.region,
    };

    onUpdateBranch(updated);
    setEditingBranch(null);
  };

  const resetForm = () => {
    setNewBranchCode('');
    setNewBranchName('');
    setNewCityCode('');
    setNewStateCode('');
    setNewRegionCode('');
    setNewAddressLine('');
    setNewPincode('');
    setNewStatus('ACTIVE');
    setFormErrors({});
  };

  const handleDeleteConfirm = () => {
    if (branchToDelete && onDeleteBranch) {
      onDeleteBranch(branchToDelete.branchCode);
    }
    setBranchToDelete(null);
  };

  return (
    <div className="space-y-6">
      {/* 1. UNIFIED PAGE HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-md shadow-blue-500/20 shrink-0">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              Branch Master
            </h1>
            <p className="text-xs text-slate-500">
              {branches.length} registered ({branchStats.active} active) · Bank branch locations, jurisdictional hierarchy &amp; empanelled agencies
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              resetForm();
              setIsAddModalOpen(true);
            }}
            className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 shadow-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Map New Branch</span>
          </button>
        </div>
      </div>

      {/* 2. SEPARATE SEARCH & FILTER CARD */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Search code, branch name, city, state, PIN..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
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
            <span className="text-xs text-slate-500 font-medium">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white text-slate-700 font-semibold focus:outline-hidden focus:ring-1 focus:ring-blue-500 cursor-pointer"
            >
              <option value="ALL">All Statuses ({branchStats.total})</option>
              <option value="ACTIVE">Active ({branchStats.active})</option>
              <option value="INACTIVE">Inactive ({branchStats.inactive})</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <Layers className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-xs text-slate-500 font-medium">Region:</span>
            <select
              value={selectedRegionFilter}
              onChange={(e) => setSelectedRegionFilter(e.target.value)}
              className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white text-slate-700 font-semibold focus:outline-hidden focus:ring-1 focus:ring-blue-500 cursor-pointer"
            >
              <option value="ALL">All Regions</option>
              {regions.map((r) => (
                <option key={r.regionCode} value={r.regionCode}>
                  {r.regionName} ({r.regionCode})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <Globe className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-xs text-slate-500 font-medium">State:</span>
            <select
              value={selectedStateFilter}
              onChange={(e) => setSelectedStateFilter(e.target.value)}
              className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white text-slate-700 font-semibold focus:outline-hidden focus:ring-1 focus:ring-blue-500 cursor-pointer"
            >
              <option value="ALL">All States</option>
              {states.map((s) => (
                <option key={s.stateCode} value={s.stateCode}>
                  {s.stateName} ({s.stateCode})
                </option>
              ))}
            </select>
          </div>

          {(searchQuery || statusFilter !== 'ALL' || selectedRegionFilter !== 'ALL' || selectedStateFilter !== 'ALL') && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setStatusFilter('ALL');
                setSelectedRegionFilter('ALL');
                setSelectedStateFilter('ALL');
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
                <th className="py-2.5 px-3">Branch Code</th>
                <th className="py-2.5 px-3">Branch Name</th>
                <th className="py-2.5 px-3">Region / Zone</th>
                <th className="py-2.5 px-3">City &amp; State</th>
                <th className="py-2.5 px-3 text-center">Empanelled Agencies</th>
                <th className="py-2.5 px-3 text-center">Status</th>
                <th className="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredBranches.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    No branches found matching the selected filter criteria.
                  </td>
                </tr>
              ) : (
                filteredBranches.map((branch) => {
                  const mappedVendorsCount = getMappedVendorsCount(branch.branchCode);
                  const isActive = (branch.status ?? 'ACTIVE') === 'ACTIVE';
                  const isMenuOpen = openBranchMenu?.branch.branchCode === branch.branchCode;

                  const matchedCity = cities.find(
                    (c) => c.cityCode === branch.cityCode || c.cityName.toLowerCase() === (branch.city || '').toLowerCase()
                  );
                  const matchedState = states.find(
                    (s) => s.stateCode === branch.stateCode || s.stateName.toLowerCase() === (branch.state || '').toLowerCase()
                  );
                  const matchedRegion = regions.find(
                    (r) => r.regionCode === branch.regionCode || r.regionName.toLowerCase() === (branch.region || '').toLowerCase()
                  );

                  const cityDisplay = matchedCity?.cityName || branch.city || '—';
                  const stateDisplay = matchedState?.stateName || branch.state || '—';
                  const regionDisplay = matchedRegion?.regionName || branch.region || branch.regionCode || '—';

                  return (
                    <tr
                      key={branch.branchCode}
                      className="hover:bg-slate-50/80 transition-colors whitespace-nowrap"
                    >
                      {/* Branch Code */}
                      <td className="py-2.5 px-3">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(branch)}
                          className="font-mono font-bold text-blue-700 hover:text-blue-900 hover:underline cursor-pointer focus:outline-hidden"
                          title="Edit Branch Particulars"
                        >
                          {branch.branchCode}
                        </button>
                      </td>

                      {/* Branch Name */}
                      <td className="py-2.5 px-3">
                        <div
                          className="font-semibold text-slate-900 max-w-[220px] truncate"
                          title={`${branch.branchName}${branch.addressLine ? ` · ${branch.addressLine}` : ''}${branch.pincode ? ` (PIN: ${branch.pincode})` : ''}`}
                        >
                          {branch.branchName}
                        </div>
                      </td>

                      {/* Region / Zone (Unboxed) */}
                      <td className="py-2.5 px-3 text-slate-600">
                        {regionDisplay}
                      </td>

                      {/* City & State (Unboxed) */}
                      <td className="py-2.5 px-3 text-slate-700">
                        <span className="font-medium text-slate-900">{cityDisplay}</span>
                        <span className="text-slate-400"> · </span>
                        <span className="text-slate-500">{stateDisplay}</span>
                      </td>

                      {/* Empanelled Agencies */}
                      <td className="py-2.5 px-3 text-center">
                        <button
                          type="button"
                          onClick={() => setViewingVendorsForBranch(branch)}
                          className="text-blue-700 hover:text-blue-900 hover:underline font-semibold tabular-nums cursor-pointer"
                          title="View Empanelled Agencies mapped to this branch"
                        >
                          {mappedVendorsCount} {mappedVendorsCount === 1 ? 'Agency' : 'Agencies'}
                        </button>
                      </td>

                      {/* Operational Status */}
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

                      {/* Actions: Fixed Floating More Menu */}
                      <td className="py-2.5 px-3 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (isMenuOpen) {
                              setOpenBranchMenu(null);
                              return;
                            }
                            const rect = e.currentTarget.getBoundingClientRect();
                            const openUpward = window.innerHeight - rect.bottom < 200;
                            setOpenBranchMenu({
                              branch,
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
      {openBranchMenu && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setOpenBranchMenu(null)}
          />
          <div
            style={{
              top: openBranchMenu.top,
              left: openBranchMenu.left,
              transform: openBranchMenu.openUpward ? 'translateY(-100%)' : 'none',
            }}
            className="fixed w-48 bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 z-50 text-left animate-in fade-in zoom-in-95 duration-100"
          >
            <button
              type="button"
              onClick={() => {
                handleOpenEdit(openBranchMenu.branch);
                setOpenBranchMenu(null);
              }}
              className="w-full text-left px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
            >
              <Edit2 className="w-3.5 h-3.5 text-blue-600" />
              <span>Edit Branch</span>
            </button>

            <button
              type="button"
              onClick={() => {
                handleToggleStatus(openBranchMenu.branch);
                setOpenBranchMenu(null);
              }}
              className={`w-full text-left px-3.5 py-2 text-xs font-medium flex items-center gap-2 cursor-pointer ${
                (openBranchMenu.branch.status ?? 'ACTIVE') === 'ACTIVE'
                  ? 'text-amber-700 hover:bg-amber-50'
                  : 'text-emerald-700 hover:bg-emerald-50'
              }`}
            >
              <Power className="w-3.5 h-3.5" />
              <span>
                {(openBranchMenu.branch.status ?? 'ACTIVE') === 'ACTIVE'
                  ? 'Deactivate Branch'
                  : 'Activate Branch'}
              </span>
            </button>

            {onDeleteBranch && (
              <>
                <div className="my-1 border-t border-slate-100" />
                <button
                  type="button"
                  onClick={() => {
                    setBranchToDelete(openBranchMenu.branch);
                    setOpenBranchMenu(null);
                  }}
                  className="w-full text-left px-3.5 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 flex items-center gap-2 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete Branch</span>
                </button>
              </>
            )}
          </div>
        </>
      )}

      {/* Add New Branch Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white w-full max-w-2xl rounded-xl border border-slate-200 shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
            {/* Sticky White Header */}
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0 bg-white">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
                  <GitBranch className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-slate-900 leading-tight truncate">
                    Map New Bank Branch Master
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5 truncate">
                    Map branch code to Region, State, and City master records with active operational status.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsAddModalOpen(false);
                  resetForm();
                }}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <form id="add-branch-master-form" onSubmit={handleSaveNewBranch} className="flex-1 overflow-y-auto p-6 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Branch Code <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. HYD-HITEC / BLR-INDIRA"
                    value={newBranchCode}
                    onChange={(e) => {
                      setNewBranchCode(e.target.value.toUpperCase());
                      if (formErrors.branchCode) setFormErrors((p) => ({ ...p, branchCode: '' }));
                    }}
                    className={`w-full px-3 py-2 text-xs font-mono font-semibold uppercase text-slate-900 bg-white border rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/15 ${
                      formErrors.branchCode ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500' : 'border-slate-200 focus:border-blue-500'
                    }`}
                  />
                  {formErrors.branchCode && (
                    <p className="text-[11px] text-rose-600 font-medium mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3 shrink-0" />
                      <span>{formErrors.branchCode}</span>
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Branch Full Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Hyderabad - HITEC City Corporate Branch"
                    value={newBranchName}
                    onChange={(e) => {
                      setNewBranchName(e.target.value);
                      if (formErrors.branchName) setFormErrors((p) => ({ ...p, branchName: '' }));
                    }}
                    className={`w-full px-3 py-2 text-xs text-slate-900 bg-white border rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/15 ${
                      formErrors.branchName ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500' : 'border-slate-200 focus:border-blue-500'
                    }`}
                  />
                  {formErrors.branchName && (
                    <p className="text-[11px] text-rose-600 font-medium mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3 shrink-0" />
                      <span>{formErrors.branchName}</span>
                    </p>
                  )}
                </div>

                {/* City Master Selector */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    City Master Mapping <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={newCityCode}
                    onChange={(e) => handleCityChangeInAdd(e.target.value)}
                    className={`w-full px-3 py-2 text-xs text-slate-900 bg-white border rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/15 ${
                      formErrors.cityCode ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500' : 'border-slate-200 focus:border-blue-500'
                    }`}
                  >
                    <option value="">Select City Master...</option>
                    {cities
                      .filter((c) => c.status === 'ACTIVE')
                      .map((c) => (
                        <option key={c.cityCode} value={c.cityCode}>
                          {c.cityName} ({c.cityCode}) - {c.stateCode}
                        </option>
                      ))}
                  </select>
                  {formErrors.cityCode && (
                    <p className="text-[11px] text-rose-600 font-medium mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3 shrink-0" />
                      <span>{formErrors.cityCode}</span>
                    </p>
                  )}
                </div>

                {/* State Master Selector */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    State Master Mapping <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={newStateCode}
                    onChange={(e) => {
                      setNewStateCode(e.target.value);
                      const st = states.find(s => s.stateCode === e.target.value);
                      if (st?.defaultRegionCode) setNewRegionCode(st.defaultRegionCode);
                      if (formErrors.stateCode) setFormErrors((p) => ({ ...p, stateCode: '' }));
                    }}
                    className={`w-full px-3 py-2 text-xs text-slate-900 bg-white border rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/15 ${
                      formErrors.stateCode ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500' : 'border-slate-200 focus:border-blue-500'
                    }`}
                  >
                    <option value="">Select State Master...</option>
                    {states
                      .filter((s) => s.status === 'ACTIVE')
                      .map((s) => (
                        <option key={s.stateCode} value={s.stateCode}>
                          {s.stateName} ({s.stateCode})
                        </option>
                      ))}
                  </select>
                  {formErrors.stateCode && (
                    <p className="text-[11px] text-rose-600 font-medium mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3 shrink-0" />
                      <span>{formErrors.stateCode}</span>
                    </p>
                  )}
                </div>

                {/* Operating Region Master Selector */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Operating Region / Zone <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={newRegionCode}
                    onChange={(e) => {
                      setNewRegionCode(e.target.value);
                      if (formErrors.regionCode) setFormErrors((p) => ({ ...p, regionCode: '' }));
                    }}
                    className={`w-full px-3 py-2 text-xs text-slate-900 bg-white border rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/15 ${
                      formErrors.regionCode ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500' : 'border-slate-200 focus:border-blue-500'
                    }`}
                  >
                    <option value="">Select Region Master...</option>
                    {regions
                      .filter((r) => r.status === 'ACTIVE')
                      .map((r) => (
                        <option key={r.regionCode} value={r.regionCode}>
                          {r.regionName} ({r.regionCode})
                        </option>
                      ))}
                  </select>
                  {formErrors.regionCode && (
                    <p className="text-[11px] text-rose-600 font-medium mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3 shrink-0" />
                      <span>{formErrors.regionCode}</span>
                    </p>
                  )}
                </div>

                {/* Pincode */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">PIN / Postal Code</label>
                  <input
                    type="text"
                    maxLength={6}
                    placeholder="e.g. 500081"
                    value={newPincode}
                    onChange={(e) => setNewPincode(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Street Address Line</label>
                  <input
                    type="text"
                    placeholder="e.g. Level 2, Cyber Towers, Hitec City Phase 2"
                    value={newAddressLine}
                    onChange={(e) => setNewAddressLine(e.target.value)}
                    className="w-full px-3 py-2 text-xs text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
                  />
                </div>
              </div>

              {/* Master Status Segmented Toggle */}
              <div className="flex items-center justify-between gap-4 px-4 py-3 rounded-lg bg-slate-50 border border-slate-200">
                <div>
                  <p className="text-xs font-semibold text-slate-800">Master Status</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Inactive branches are excluded from new case assignment and onboarding.
                  </p>
                </div>
                <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setNewStatus('ACTIVE')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                      newStatus === 'ACTIVE'
                        ? 'bg-blue-600 text-white shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Active
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewStatus('INACTIVE')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                      newStatus === 'INACTIVE'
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
                onClick={() => {
                  setIsAddModalOpen(false);
                  resetForm();
                }}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="add-branch-master-form"
                className="px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs transition-colors cursor-pointer"
              >
                Create Branch Master
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Branch Modal */}
      {editingBranch && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white w-full max-w-xl rounded-xl border border-slate-200 shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
            {/* Sticky White Header */}
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0 bg-white">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
                  <Edit2 className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-slate-900 leading-tight truncate">
                    Edit Branch Master · {editingBranch.branchCode}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5 truncate">
                    Modify geographical jurisdiction mappings and operational status.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingBranch(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <form id="edit-branch-master-form" onSubmit={handleSaveEdit} className="flex-1 overflow-y-auto p-6 space-y-5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Branch Name</label>
                <input
                  type="text"
                  value={editingBranch.branchName}
                  onChange={(e) => setEditingBranch({ ...editingBranch, branchName: e.target.value })}
                  className="w-full px-3 py-2 text-xs text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">City Master</label>
                  <select
                    value={editingBranch.cityCode || ''}
                    onChange={(e) => {
                      const ct = cities.find(c => c.cityCode === e.target.value);
                      setEditingBranch({
                        ...editingBranch,
                        cityCode: e.target.value,
                        city: ct ? ct.cityName : editingBranch.city,
                        stateCode: ct ? ct.stateCode : editingBranch.stateCode,
                        regionCode: ct ? ct.regionCode : editingBranch.regionCode,
                      });
                    }}
                    className="w-full px-3 py-2 text-xs text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
                  >
                    <option value="">Select City...</option>
                    {cities
                      .filter((c) => c.status === 'ACTIVE' || editingBranch.cityCode === c.cityCode)
                      .map((c) => (
                        <option key={c.cityCode} value={c.cityCode}>
                          {c.cityName} ({c.cityCode})
                        </option>
                      ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">State Master</label>
                  <select
                    value={editingBranch.stateCode || ''}
                    onChange={(e) => {
                      const st = states.find(s => s.stateCode === e.target.value);
                      setEditingBranch({
                        ...editingBranch,
                        stateCode: e.target.value,
                        state: st ? st.stateName : editingBranch.state,
                      });
                    }}
                    className="w-full px-3 py-2 text-xs text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
                  >
                    <option value="">Select State...</option>
                    {states
                      .filter((s) => s.status === 'ACTIVE' || editingBranch.stateCode === s.stateCode)
                      .map((s) => (
                        <option key={s.stateCode} value={s.stateCode}>
                          {s.stateName} ({s.stateCode})
                        </option>
                      ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Region / Zone</label>
                  <select
                    value={editingBranch.regionCode || ''}
                    onChange={(e) => {
                      const reg = regions.find(r => r.regionCode === e.target.value);
                      setEditingBranch({
                        ...editingBranch,
                        regionCode: e.target.value,
                        region: reg ? reg.regionName : editingBranch.region,
                      });
                    }}
                    className="w-full px-3 py-2 text-xs text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
                  >
                    <option value="">Select Region...</option>
                    {regions
                      .filter((r) => r.status === 'ACTIVE' || editingBranch.regionCode === r.regionCode)
                      .map((r) => (
                        <option key={r.regionCode} value={r.regionCode}>
                          {r.regionName} ({r.regionCode})
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Address Line</label>
                  <input
                    type="text"
                    value={editingBranch.addressLine || ''}
                    onChange={(e) => setEditingBranch({ ...editingBranch, addressLine: e.target.value })}
                    className="w-full px-3 py-2 text-xs text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Postal Code (PIN)</label>
                  <input
                    type="text"
                    maxLength={6}
                    value={editingBranch.pincode || ''}
                    onChange={(e) => setEditingBranch({ ...editingBranch, pincode: e.target.value })}
                    className="w-full px-3 py-2 text-xs font-mono text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
                  />
                </div>
              </div>

              {/* Master Status Segmented Toggle */}
              <div className="flex items-center justify-between gap-4 px-4 py-3 rounded-lg bg-slate-50 border border-slate-200">
                <div>
                  <p className="text-xs font-semibold text-slate-800">Master Status</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Deactivation is blocked if active employees or agencies remain mapped.
                  </p>
                </div>
                <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setEditingBranch({ ...editingBranch, status: 'ACTIVE' })}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                      (editingBranch.status ?? 'ACTIVE') === 'ACTIVE'
                        ? 'bg-blue-600 text-white shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Active
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const origBranch = branches.find((b) => b.branchCode === editingBranch.branchCode);
                      if ((origBranch?.status ?? 'ACTIVE') === 'ACTIVE') {
                        const res = validateBranchDeactivation(editingBranch, vendors, employees);
                        if (!res.canDeactivate) {
                          setBlockedValidation(res);
                          return;
                        }
                      }
                      setEditingBranch({ ...editingBranch, status: 'INACTIVE' });
                    }}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                      editingBranch.status === 'INACTIVE'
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
                onClick={() => setEditingBranch(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="edit-branch-master-form"
                className="px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs transition-colors cursor-pointer"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Viewing Vendors Modal */}
      {viewingVendorsForBranch && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white w-full max-w-2xl rounded-xl border border-slate-200 shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
            {/* Sticky White Header */}
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0 bg-white">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
                  <HardHat className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-slate-900 leading-tight truncate">
                    Empanelled Agencies · {viewingVendorsForBranch.branchName}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5 truncate">
                    Branch Code: <span className="font-mono font-semibold text-slate-700">{viewingVendorsForBranch.branchCode}</span> ({viewingVendorsForBranch.city})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewingVendorsForBranch(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-3">
              {getMappedVendorsList(viewingVendorsForBranch.branchCode).length === 0 ? (
                <div className="py-10 text-center text-slate-400">
                  <HardHat className="w-9 h-9 mx-auto mb-2 text-slate-300" />
                  <p className="text-sm font-semibold text-slate-700">No agencies mapped yet</p>
                  <p className="text-xs text-slate-500 mt-1">
                    Assign this branch in Agency User Access to enable case distribution.
                  </p>
                </div>
              ) : (
                getMappedVendorsList(viewingVendorsForBranch.branchCode).map((v, vIdx) => (
                  <div
                    key={`${v.parentVendorId}-${vIdx}`}
                    className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/60 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-900 text-xs truncate">{v.companyName}</span>
                        <span className="font-mono text-[11px] bg-white border border-slate-200 text-slate-600 px-1.5 py-0.5 rounded shrink-0">
                          {v.parentVendorId}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-1">
                        Tier: {v.vendorTier || 'Empanelled'} · {v.branches?.length || 0} local branches · TAT:{' '}
                        {v.avgTurnaroundDays || 2.5}d
                      </div>
                    </div>
                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded border shrink-0 ${
                        v.status === 'ACTIVE'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-rose-50 text-rose-700 border-rose-200'
                      }`}
                    >
                      {v.status}
                    </span>
                  </div>
                ))
              )}
            </div>

            {/* Sticky Footer */}
            <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-end shrink-0">
              <button
                type="button"
                onClick={() => setViewingVendorsForBranch(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Branch Confirmation Modal */}
      {branchToDelete && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white w-full max-w-md rounded-xl border border-slate-200 shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
            {/* Sticky White Header */}
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0 bg-white">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center shrink-0">
                  <Trash2 className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-slate-900 leading-tight">Delete Branch Master</h3>
                  <p className="text-xs text-slate-500 mt-0.5">Permanent removal from bank master registry</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setBranchToDelete(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto">
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 text-xs space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 font-medium">Branch Name</span>
                  <span className="font-semibold text-slate-900 text-right">{branchToDelete.branchName}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 font-medium">Branch Code</span>
                  <span className="font-mono font-semibold text-slate-800 bg-white px-2 py-0.5 rounded border border-slate-200">
                    {branchToDelete.branchCode}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 font-medium">Jurisdiction</span>
                  <span className="font-medium text-slate-700 text-right">
                    {branchToDelete.city}, {branchToDelete.state} ({branchToDelete.region})
                  </span>
                </div>
              </div>

              {getMappedVendorsCount(branchToDelete.branchCode) > 0 ? (
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 flex items-start gap-2.5 text-xs text-amber-800">
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold">Linked Agencies Advisory</span>
                    <p className="mt-0.5 text-[11px] leading-relaxed">
                      This branch currently has {getMappedVendorsCount(branchToDelete.branchCode)} empanelled agency mappings. Deleting it will unlink these branches from agency profiles and remove it from active case selection.
                    </p>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-600 leading-relaxed">
                  Are you sure you want to permanently delete this branch master? This action cannot be undone.
                </p>
              )}
            </div>

            {/* Sticky Footer */}
            <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between shrink-0">
              <button
                type="button"
                onClick={() => setBranchToDelete(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteConfirm}
                className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Branch</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Dependency Blocked Modal */}
      <DependencyBlockedModal
        isOpen={!!blockedValidation}
        onClose={() => setBlockedValidation(null)}
        validationResult={blockedValidation}
      />
    </div>
  );
};
