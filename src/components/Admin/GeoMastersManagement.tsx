import React, { useState, useMemo, useEffect } from 'react';
import {
  MapPin,
  Globe,
  Compass,
  Layers,
  Building,
  Building2,
  Plus,
  Search,
  Check,
  AlertCircle,
  Edit2,
  Power,
  X,
  ShieldCheck,
  Filter,
  Navigation,
  CheckCircle2,
  GitBranch,
  Trash2,
  ChevronDown,
  RotateCcw,
} from 'lucide-react';
import { StateMaster, RegionMaster, CityMaster, BankBranch } from '../../types';
import { DependencyBlockedModal } from '../Modals/DependencyBlockedModal';
import {
  validateRegionDeactivation,
  validateStateDeactivation,
  validateCityDeactivation,
  DeactivationValidationResult,
} from '../../utils/masterValidation';

export type GeoMasterTab = 'REGIONS' | 'STATES' | 'CITIES';

interface GeoMastersManagementProps {
  states: StateMaster[];
  regions: RegionMaster[];
  cities: CityMaster[];
  branches: BankBranch[];
  initialTab?: GeoMasterTab;
  onAddState: (state: StateMaster) => void;
  onUpdateState: (state: StateMaster) => void;
  onToggleStateStatus: (stateCode: string) => void;
  onDeleteState?: (stateCode: string) => void;
  onAddRegion: (region: RegionMaster) => void;
  onUpdateRegion: (region: RegionMaster) => void;
  onToggleRegionStatus: (regionCode: string) => void;
  onDeleteRegion?: (regionCode: string) => void;
  onAddCity: (city: CityMaster) => void;
  onUpdateCity: (city: CityMaster) => void;
  onToggleCityStatus: (cityCode: string) => void;
  onDeleteCity?: (cityCode: string) => void;
}

export const GeoMastersManagement: React.FC<GeoMastersManagementProps> = ({
  states,
  regions,
  cities,
  branches,
  initialTab = 'REGIONS',
  onAddState,
  onUpdateState,
  onToggleStateStatus,
  onDeleteState,
  onAddRegion,
  onUpdateRegion,
  onToggleRegionStatus,
  onDeleteRegion,
  onAddCity,
  onUpdateCity,
  onToggleCityStatus,
  onDeleteCity,
}) => {
  const [activeTab, setActiveTab] = useState<GeoMasterTab>(initialTab);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [parentFilter, setParentFilter] = useState<string>('ALL');

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  // Modal States
  const [isStateModalOpen, setIsStateModalOpen] = useState(false);
  const [editingState, setEditingState] = useState<StateMaster | null>(null);
  const [stateToDelete, setStateToDelete] = useState<StateMaster | null>(null);

  const [isRegionModalOpen, setIsRegionModalOpen] = useState(false);
  const [editingRegion, setEditingRegion] = useState<RegionMaster | null>(null);
  const [regionToDelete, setRegionToDelete] = useState<RegionMaster | null>(null);

  const [isCityModalOpen, setIsCityModalOpen] = useState(false);
  const [editingCity, setEditingCity] = useState<CityMaster | null>(null);
  const [cityToDelete, setCityToDelete] = useState<CityMaster | null>(null);

  // Deactivation Dependency Blocked Modal State
  const [blockedValidation, setBlockedValidation] = useState<DeactivationValidationResult | null>(null);

  const [openGeoMenu, setOpenGeoMenu] = useState<{
    tab: GeoMasterTab;
    code: string;
    item: any;
    top: number;
    left: number;
    openUpward: boolean;
  } | null>(null);

  // Safe status toggle handlers with dependency validation
  const handleToggleRegion = (reg: RegionMaster) => {
    if (reg.status === 'ACTIVE') {
      const res = validateRegionDeactivation(reg, states, cities, branches);
      if (!res.canDeactivate) {
        setBlockedValidation(res);
        return;
      }
    }
    onToggleRegionStatus(reg.regionCode);
  };

  const handleToggleState = (st: StateMaster) => {
    if (st.status === 'ACTIVE') {
      const res = validateStateDeactivation(st, cities, branches);
      if (!res.canDeactivate) {
        setBlockedValidation(res);
        return;
      }
    }
    onToggleStateStatus(st.stateCode);
  };

  const handleToggleCity = (ct: CityMaster) => {
    if (ct.status === 'ACTIVE') {
      const res = validateCityDeactivation(ct, branches);
      if (!res.canDeactivate) {
        setBlockedValidation(res);
        return;
      }
    }
    onToggleCityStatus(ct.cityCode);
  };

  // Form States for State Master
  const [stateForm, setStateForm] = useState({
    stateCode: '',
    stateName: '',
    country: 'India',
    defaultRegionCode: '',
    status: 'ACTIVE' as 'ACTIVE' | 'INACTIVE',
  });

  // Form States for Region Master
  const [regionForm, setRegionForm] = useState({
    regionCode: '',
    regionName: '',
    headOfficeCity: '',
    zoneHead: '',
    mappedStateCodes: [] as string[],
    description: '',
    status: 'ACTIVE' as 'ACTIVE' | 'INACTIVE',
  });

  // Form States for City Master
  const [cityForm, setCityForm] = useState({
    cityCode: '',
    cityName: '',
    stateCode: '',
    regionCode: '',
    tier: 'Tier 1' as 'Tier 1' | 'Tier 2' | 'Tier 3',
    stdCode: '',
    status: 'ACTIVE' as 'ACTIVE' | 'INACTIVE',
  });

  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Synchronize view strictly when navigating from left panel
  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
      setSearchQuery('');
      setStatusFilter('ALL');
      setParentFilter('ALL');
      setFormErrors({});
    }
  }, [initialTab]);

  // Reset filters on tab change
  const handleTabChange = (tab: GeoMasterTab) => {
    setActiveTab(tab);
    setSearchQuery('');
    setStatusFilter('ALL');
    setParentFilter('ALL');
    setFormErrors({});
  };

  // Branch count helper
  const getBranchCountByState = (stateCode: string) => {
    return branches.filter((b) => b.stateCode === stateCode || b.state?.toLowerCase() === states.find(s => s.stateCode === stateCode)?.stateName.toLowerCase()).length;
  };

  const getBranchCountByRegion = (regionCode: string) => {
    const reg = regions.find(r => r.regionCode === regionCode);
    return branches.filter((b) => b.regionCode === regionCode || (reg && b.region?.toLowerCase() === reg.regionName.toLowerCase())).length;
  };

  const getBranchCountByCity = (cityCode: string) => {
    const ct = cities.find(c => c.cityCode === cityCode);
    return branches.filter((b) => b.cityCode === cityCode || (ct && b.city?.toLowerCase() === ct.cityName.toLowerCase())).length;
  };

  const getCitiesCountByState = (stateCode: string) => {
    return cities.filter((c) => c.stateCode === stateCode).length;
  };

  // 1. FILTERED REGIONS
  const filteredRegions = useMemo(() => {
    return regions.filter((r) => {
      if (statusFilter !== 'ALL' && r.status !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesCode = r.regionCode.toLowerCase().includes(q);
        const matchesName = r.regionName.toLowerCase().includes(q);
        const matchesHead = (r.zoneHead || '').toLowerCase().includes(q);
        const matchesHo = (r.headOfficeCity || '').toLowerCase().includes(q);
        return matchesCode || matchesName || matchesHead || matchesHo;
      }
      return true;
    });
  }, [regions, statusFilter, searchQuery]);

  // 2. FILTERED STATES
  const filteredStates = useMemo(() => {
    return states.filter((s) => {
      if (statusFilter !== 'ALL' && s.status !== statusFilter) return false;
      if (parentFilter !== 'ALL' && s.defaultRegionCode !== parentFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesCode = s.stateCode.toLowerCase().includes(q);
        const matchesName = s.stateName.toLowerCase().includes(q);
        const matchesCountry = (s.country || '').toLowerCase().includes(q);
        return matchesCode || matchesName || matchesCountry;
      }
      return true;
    });
  }, [states, statusFilter, parentFilter, searchQuery]);

  // 3. FILTERED CITIES
  const filteredCities = useMemo(() => {
    return cities.filter((c) => {
      if (statusFilter !== 'ALL' && c.status !== statusFilter) return false;
      if (parentFilter !== 'ALL' && c.stateCode !== parentFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesCode = c.cityCode.toLowerCase().includes(q);
        const matchesName = c.cityName.toLowerCase().includes(q);
        const matchesState = (c.stateName || '').toLowerCase().includes(q);
        const matchesRegion = (c.regionName || '').toLowerCase().includes(q);
        const matchesStd = (c.stdCode || '').includes(q);
        return matchesCode || matchesName || matchesState || matchesRegion || matchesStd;
      }
      return true;
    });
  }, [cities, statusFilter, parentFilter, searchQuery]);

  // Summary counts
  const regionStats = useMemo(() => {
    const total = regions.length;
    const active = regions.filter((r) => r.status === 'ACTIVE').length;
    const inactive = total - active;
    return { total, active, inactive };
  }, [regions]);

  const stateStats = useMemo(() => {
    const total = states.length;
    const active = states.filter((s) => s.status === 'ACTIVE').length;
    const inactive = total - active;
    return { total, active, inactive };
  }, [states]);

  const cityStats = useMemo(() => {
    const total = cities.length;
    const active = cities.filter((c) => c.status === 'ACTIVE').length;
    const inactive = total - active;
    return { total, active, inactive };
  }, [cities]);

  // Handlers for State Modal
  const openAddStateModal = () => {
    setEditingState(null);
    setStateForm({
      stateCode: '',
      stateName: '',
      country: 'India',
      defaultRegionCode: regions[0]?.regionCode || '',
      status: 'ACTIVE',
    });
    setFormErrors({});
    setIsStateModalOpen(true);
  };

  const openEditStateModal = (s: StateMaster) => {
    setEditingState(s);
    setStateForm({
      stateCode: s.stateCode,
      stateName: s.stateName,
      country: s.country || 'India',
      defaultRegionCode: s.defaultRegionCode || '',
      status: s.status,
    });
    setFormErrors({});
    setIsStateModalOpen(true);
  };

  const handleSaveState = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    const cleanCode = stateForm.stateCode.trim().toUpperCase();

    if (!cleanCode) {
      errs.stateCode = 'State Code is required (e.g. KA)';
    } else if (cleanCode.length < 2) {
      errs.stateCode = 'State Code must be at least 2 characters';
    } else if (!editingState && states.some((s) => s.stateCode.toUpperCase() === cleanCode)) {
      errs.stateCode = 'State Code already exists';
    }

    if (!stateForm.stateName.trim()) {
      errs.stateName = 'State Name is required (e.g. Karnataka)';
    }

    if (Object.keys(errs).length > 0) {
      setFormErrors(errs);
      return;
    }

    if (editingState) {
      if (stateForm.status === 'INACTIVE') {
        const res = validateStateDeactivation(editingState, cities, branches);
        if (!res.canDeactivate) {
          setBlockedValidation(res);
          return;
        }
      }
      onUpdateState({
        ...editingState,
        stateCode: cleanCode,
        stateName: stateForm.stateName.trim(),
        country: stateForm.country.trim() || 'India',
        defaultRegionCode: stateForm.defaultRegionCode,
        status: stateForm.status,
        updatedAt: new Date().toISOString().split('T')[0],
      });
    } else {
      onAddState({
        id: `ST-${cleanCode}`,
        stateCode: cleanCode,
        stateName: stateForm.stateName.trim(),
        country: stateForm.country.trim() || 'India',
        defaultRegionCode: stateForm.defaultRegionCode,
        status: stateForm.status,
        createdAt: new Date().toISOString().split('T')[0],
        updatedAt: new Date().toISOString().split('T')[0],
      });
    }
    setIsStateModalOpen(false);
  };

  // Handlers for Region Modal
  const openAddRegionModal = () => {
    setEditingRegion(null);
    setRegionForm({
      regionCode: '',
      regionName: '',
      headOfficeCity: '',
      zoneHead: '',
      mappedStateCodes: [],
      description: '',
      status: 'ACTIVE',
    });
    setFormErrors({});
    setIsRegionModalOpen(true);
  };

  const openEditRegionModal = (r: RegionMaster) => {
    setEditingRegion(r);
    setRegionForm({
      regionCode: r.regionCode,
      regionName: r.regionName,
      headOfficeCity: r.headOfficeCity || '',
      zoneHead: r.zoneHead || '',
      mappedStateCodes: r.mappedStateCodes || [],
      description: r.description || '',
      status: r.status,
    });
    setFormErrors({});
    setIsRegionModalOpen(true);
  };

  const handleSaveRegion = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    const cleanCode = regionForm.regionCode.trim().toUpperCase();

    if (!cleanCode) {
      errs.regionCode = 'Region Code is required (e.g. REG-SZ)';
    } else if (!editingRegion && regions.some((r) => r.regionCode.toUpperCase() === cleanCode)) {
      errs.regionCode = 'Region Code already exists';
    }

    if (!regionForm.regionName.trim()) {
      errs.regionName = 'Region Name is required (e.g. South Zone)';
    }

    if (Object.keys(errs).length > 0) {
      setFormErrors(errs);
      return;
    }

    if (editingRegion) {
      if (regionForm.status === 'INACTIVE') {
        const res = validateRegionDeactivation(editingRegion, states, cities, branches);
        if (!res.canDeactivate) {
          setBlockedValidation(res);
          return;
        }
      }
      onUpdateRegion({
        ...editingRegion,
        regionCode: cleanCode,
        regionName: regionForm.regionName.trim(),
        headOfficeCity: regionForm.headOfficeCity.trim(),
        zoneHead: regionForm.zoneHead.trim(),
        mappedStateCodes: regionForm.mappedStateCodes,
        description: regionForm.description.trim(),
        status: regionForm.status,
        updatedAt: new Date().toISOString().split('T')[0],
      });
    } else {
      onAddRegion({
        id: cleanCode.startsWith('REG-') ? cleanCode : `REG-${cleanCode}`,
        regionCode: cleanCode,
        regionName: regionForm.regionName.trim(),
        headOfficeCity: regionForm.headOfficeCity.trim(),
        zoneHead: regionForm.zoneHead.trim(),
        mappedStateCodes: regionForm.mappedStateCodes,
        description: regionForm.description.trim(),
        status: regionForm.status,
        createdAt: new Date().toISOString().split('T')[0],
        updatedAt: new Date().toISOString().split('T')[0],
      });
    }
    setIsRegionModalOpen(false);
  };

  // Handlers for City Modal
  const openAddCityModal = () => {
    setEditingCity(null);
    const defaultState = states.find(s => s.status === 'ACTIVE') || states[0];
    const defaultReg = regions.find(r => r.regionCode === defaultState?.defaultRegionCode) || regions[0];

    setCityForm({
      cityCode: '',
      cityName: '',
      stateCode: defaultState?.stateCode || '',
      regionCode: defaultReg?.regionCode || '',
      tier: 'Tier 1',
      stdCode: '',
      status: 'ACTIVE',
    });
    setFormErrors({});
    setIsCityModalOpen(true);
  };

  const openEditCityModal = (c: CityMaster) => {
    setEditingCity(c);
    setCityForm({
      cityCode: c.cityCode,
      cityName: c.cityName,
      stateCode: c.stateCode,
      regionCode: c.regionCode,
      tier: c.tier,
      stdCode: c.stdCode || '',
      status: c.status,
    });
    setFormErrors({});
    setIsCityModalOpen(true);
  };

  const handleSaveCity = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    const cleanCode = cityForm.cityCode.trim().toUpperCase();

    if (!cleanCode) {
      errs.cityCode = 'City Code is required (e.g. BLR)';
    } else if (!editingCity && cities.some((c) => c.cityCode.toUpperCase() === cleanCode)) {
      errs.cityCode = 'City Code already exists';
    }

    if (!cityForm.cityName.trim()) {
      errs.cityName = 'City Name is required';
    }

    if (!cityForm.stateCode) {
      errs.stateCode = 'State mapping is required';
    }

    if (Object.keys(errs).length > 0) {
      setFormErrors(errs);
      return;
    }

    const matchedState = states.find(s => s.stateCode === cityForm.stateCode);
    const matchedRegion = regions.find(r => r.regionCode === cityForm.regionCode) ||
      regions.find(r => r.regionCode === matchedState?.defaultRegionCode);

    if (editingCity) {
      if (cityForm.status === 'INACTIVE') {
        const res = validateCityDeactivation(editingCity, branches);
        if (!res.canDeactivate) {
          setBlockedValidation(res);
          return;
        }
      }
      onUpdateCity({
        ...editingCity,
        cityCode: cleanCode,
        cityName: cityForm.cityName.trim(),
        stateCode: cityForm.stateCode,
        stateName: matchedState?.stateName || cityForm.stateCode,
        regionCode: matchedRegion?.regionCode || cityForm.regionCode || 'REG-SZ',
        regionName: matchedRegion?.regionName || 'Zone',
        tier: cityForm.tier,
        stdCode: cityForm.stdCode.trim(),
        status: cityForm.status,
        updatedAt: new Date().toISOString().split('T')[0],
      });
    } else {
      onAddCity({
        id: `CT-${cleanCode}`,
        cityCode: cleanCode,
        cityName: cityForm.cityName.trim(),
        stateCode: cityForm.stateCode,
        stateName: matchedState?.stateName || cityForm.stateCode,
        regionCode: matchedRegion?.regionCode || cityForm.regionCode || 'REG-SZ',
        regionName: matchedRegion?.regionName || 'Zone',
        tier: cityForm.tier,
        stdCode: cityForm.stdCode.trim(),
        status: cityForm.status,
        createdAt: new Date().toISOString().split('T')[0],
        updatedAt: new Date().toISOString().split('T')[0],
      });
    }
    setIsCityModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* 1. UNIFIED PAGE HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div className="flex items-center gap-2.5">
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center text-white shadow-md shrink-0 ${
              activeTab === 'REGIONS'
                ? 'bg-indigo-600 shadow-indigo-500/20'
                : activeTab === 'STATES'
                ? 'bg-teal-600 shadow-teal-500/20'
                : 'bg-purple-600 shadow-purple-500/20'
            }`}
          >
            {activeTab === 'REGIONS' && <Layers className="w-5 h-5" />}
            {activeTab === 'STATES' && <Globe className="w-5 h-5" />}
            {activeTab === 'CITIES' && <Building className="w-5 h-5" />}
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              {activeTab === 'REGIONS' && 'Region Master'}
              {activeTab === 'STATES' && 'State Master'}
              {activeTab === 'CITIES' && 'City Master'}
            </h1>
            <p className="text-xs text-slate-500">
              {activeTab === 'REGIONS' &&
                `${regionStats.total} regions (${regionStats.active} active) · Operational zones, regional leadership & state jurisdiction assignments`}
              {activeTab === 'STATES' &&
                `${stateStats.total} states (${stateStats.active} active) · Indian States and Union Territories with official codes & region mappings`}
              {activeTab === 'CITIES' &&
                `${cityStats.total} cities (${cityStats.active} active) · Urban tier classifications, STD telephony codes & hierarchical state links`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="flex items-center bg-slate-100 p-1 rounded-lg border border-slate-200 text-xs">
            <button
              type="button"
              onClick={() => {
                setActiveTab('REGIONS');
                setParentFilter('ALL');
                setOpenGeoMenu(null);
              }}
              className={`px-3 py-1 rounded-md font-semibold transition-all cursor-pointer ${
                activeTab === 'REGIONS' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Regions ({regionStats.total})
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('STATES');
                setParentFilter('ALL');
                setOpenGeoMenu(null);
              }}
              className={`px-3 py-1 rounded-md font-semibold transition-all cursor-pointer ${
                activeTab === 'STATES' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              States ({stateStats.total})
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('CITIES');
                setParentFilter('ALL');
                setOpenGeoMenu(null);
              }}
              className={`px-3 py-1 rounded-md font-semibold transition-all cursor-pointer ${
                activeTab === 'CITIES' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Cities ({cityStats.total})
            </button>
          </div>

          {activeTab === 'REGIONS' && (
            <button
              id="btn-add-region-header"
              type="button"
              onClick={openAddRegionModal}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Register Region</span>
            </button>
          )}

          {activeTab === 'STATES' && (
            <button
              id="btn-add-state-header"
              type="button"
              onClick={openAddStateModal}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-teal-600 hover:bg-teal-700 shadow-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Register State</span>
            </button>
          )}

          {activeTab === 'CITIES' && (
            <button
              id="btn-add-city-header"
              type="button"
              onClick={openAddCityModal}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-purple-600 hover:bg-purple-700 shadow-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Register City</span>
            </button>
          )}
        </div>
      </div>

      {/* 2. SEPARATE SEARCH & FILTER CARD */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder={`Search ${activeTab.toLowerCase()} by code or name...`}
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
              <option value="ALL">All Statuses</option>
              <option value="ACTIVE">Active Only</option>
              <option value="INACTIVE">Inactive Only</option>
            </select>
          </div>

          {activeTab === 'STATES' && (
            <div className="flex items-center gap-2">
              <Layers className="w-3.5 h-3.5 text-slate-400" />
              <span className="text-xs text-slate-500 font-medium">Region:</span>
              <select
                value={parentFilter}
                onChange={(e) => setParentFilter(e.target.value)}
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
          )}

          {activeTab === 'CITIES' && (
            <div className="flex items-center gap-2">
              <Globe className="w-3.5 h-3.5 text-slate-400" />
              <span className="text-xs text-slate-500 font-medium">State:</span>
              <select
                value={parentFilter}
                onChange={(e) => setParentFilter(e.target.value)}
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
          )}

          {(searchQuery || statusFilter !== 'ALL' || parentFilter !== 'ALL') && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setStatusFilter('ALL');
                setParentFilter('ALL');
              }}
              className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* ======================= TAB 1: REGION MASTER ======================= */}
      {activeTab === 'REGIONS' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/90 text-[11px] font-semibold text-slate-500 uppercase tracking-wider border-b border-slate-200 whitespace-nowrap">
                  <th className="py-2.5 px-3">Region Code</th>
                  <th className="py-2.5 px-3">Region Name</th>
                  <th className="py-2.5 px-3">Head Office &amp; Leadership</th>
                  <th className="py-2.5 px-3">Mapped States</th>
                  <th className="py-2.5 px-3 text-center">Branches</th>
                  <th className="py-2.5 px-3 text-center">Status</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRegions.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-400">
                      No regions found matching the selected filter criteria.
                    </td>
                  </tr>
                ) : (
                  filteredRegions.map((reg) => {
                    const branchCount = getBranchCountByRegion(reg.regionCode);
                    const isActive = reg.status === 'ACTIVE';
                    const isMenuOpen = openGeoMenu?.tab === 'REGIONS' && openGeoMenu.code === reg.regionCode;
                    const mappedStatesStr = (reg.mappedStateCodes || []).join(', ');

                    return (
                      <tr key={reg.regionCode} className="hover:bg-slate-50/80 transition-colors whitespace-nowrap">
                        <td className="py-2.5 px-3">
                          <button
                            type="button"
                            onClick={() => openEditRegionModal(reg)}
                            className="font-mono font-bold text-indigo-700 hover:text-indigo-900 hover:underline cursor-pointer focus:outline-hidden"
                            title="Edit Region Master"
                          >
                            {reg.regionCode}
                          </button>
                        </td>

                        <td className="py-2.5 px-3">
                          <div className="font-semibold text-slate-900 max-w-[200px] truncate" title={reg.description || reg.regionName}>
                            {reg.regionName}
                          </div>
                        </td>

                        <td className="py-2.5 px-3 text-slate-700">
                          <span className="font-medium text-slate-900">{reg.headOfficeCity || 'National HO'}</span>
                          <span className="text-slate-400"> · </span>
                          <span className="text-slate-500">{reg.zoneHead || 'Zone Administrator'}</span>
                        </td>

                        <td className="py-2.5 px-3">
                          <div className="max-w-[200px] truncate text-slate-600 font-mono text-[11px]" title={mappedStatesStr || 'None assigned'}>
                            {mappedStatesStr || '—'}
                          </div>
                        </td>

                        <td className="py-2.5 px-3 text-center text-slate-700 font-semibold tabular-nums">
                          {branchCount}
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
                                setOpenGeoMenu(null);
                                return;
                              }
                              const rect = e.currentTarget.getBoundingClientRect();
                              const openUpward = window.innerHeight - rect.bottom < 200;
                              setOpenGeoMenu({
                                tab: 'REGIONS',
                                code: reg.regionCode,
                                item: reg,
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
      )}

      {/* ======================= TAB 2: STATE MASTER ======================= */}
      {activeTab === 'STATES' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/90 text-[11px] font-semibold text-slate-500 uppercase tracking-wider border-b border-slate-200 whitespace-nowrap">
                  <th className="py-2.5 px-3">State Code</th>
                  <th className="py-2.5 px-3">State Name</th>
                  <th className="py-2.5 px-3">Country</th>
                  <th className="py-2.5 px-3">Operating Region</th>
                  <th className="py-2.5 px-3 text-center">Cities</th>
                  <th className="py-2.5 px-3 text-center">Branches</th>
                  <th className="py-2.5 px-3 text-center">Status</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredStates.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-400">
                      No states found matching the selected filter criteria.
                    </td>
                  </tr>
                ) : (
                  filteredStates.map((st) => {
                    const cityCount = getCitiesCountByState(st.stateCode);
                    const branchCount = getBranchCountByState(st.stateCode);
                    const isActive = st.status === 'ACTIVE';
                    const mappedReg = regions.find((r) => r.regionCode === st.defaultRegionCode);
                    const isMenuOpen = openGeoMenu?.tab === 'STATES' && openGeoMenu.code === st.stateCode;

                    return (
                      <tr key={st.stateCode} className="hover:bg-slate-50/80 transition-colors whitespace-nowrap">
                        <td className="py-2.5 px-3">
                          <button
                            type="button"
                            onClick={() => openEditStateModal(st)}
                            className="font-mono font-bold text-teal-700 hover:text-teal-900 hover:underline cursor-pointer focus:outline-hidden"
                            title="Edit State Master"
                          >
                            {st.stateCode}
                          </button>
                        </td>

                        <td className="py-2.5 px-3 font-semibold text-slate-900">
                          {st.stateName}
                        </td>

                        <td className="py-2.5 px-3 text-slate-600">
                          {st.country || 'India'}
                        </td>

                        <td className="py-2.5 px-3 text-slate-700">
                          {mappedReg ? mappedReg.regionName : st.defaultRegionCode || 'Unmapped'}
                        </td>

                        <td className="py-2.5 px-3 text-center text-slate-700 font-semibold tabular-nums">
                          {cityCount}
                        </td>

                        <td className="py-2.5 px-3 text-center text-slate-700 font-semibold tabular-nums">
                          {branchCount}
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
                                setOpenGeoMenu(null);
                                return;
                              }
                              const rect = e.currentTarget.getBoundingClientRect();
                              const openUpward = window.innerHeight - rect.bottom < 200;
                              setOpenGeoMenu({
                                tab: 'STATES',
                                code: st.stateCode,
                                item: st,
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
      )}

      {/* ======================= TAB 3: CITY MASTER ======================= */}
      {activeTab === 'CITIES' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/90 text-[11px] font-semibold text-slate-500 uppercase tracking-wider border-b border-slate-200 whitespace-nowrap">
                  <th className="py-2.5 px-3">City Code</th>
                  <th className="py-2.5 px-3">City Name</th>
                  <th className="py-2.5 px-3">State Master</th>
                  <th className="py-2.5 px-3">Region Zone</th>
                  <th className="py-2.5 px-3">Tier &amp; STD</th>
                  <th className="py-2.5 px-3 text-center">Branches</th>
                  <th className="py-2.5 px-3 text-center">Status</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredCities.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-400">
                      No cities found matching the selected filter criteria.
                    </td>
                  </tr>
                ) : (
                  filteredCities.map((ct) => {
                    const branchCount = getBranchCountByCity(ct.cityCode);
                    const isActive = ct.status === 'ACTIVE';
                    const isMenuOpen = openGeoMenu?.tab === 'CITIES' && openGeoMenu.code === ct.cityCode;

                    return (
                      <tr key={ct.cityCode} className="hover:bg-slate-50/80 transition-colors whitespace-nowrap">
                        <td className="py-2.5 px-3">
                          <button
                            type="button"
                            onClick={() => openEditCityModal(ct)}
                            className="font-mono font-bold text-purple-700 hover:text-purple-900 hover:underline cursor-pointer focus:outline-hidden"
                            title="Edit City Master"
                          >
                            {ct.cityCode}
                          </button>
                        </td>

                        <td className="py-2.5 px-3 font-semibold text-slate-900">
                          {ct.cityName}
                        </td>

                        <td className="py-2.5 px-3 text-slate-700">
                          <span className="font-medium text-slate-900">{ct.stateName || ct.stateCode}</span>
                          {ct.stateName && (
                            <span className="text-slate-400 font-mono text-[11px]"> · {ct.stateCode}</span>
                          )}
                        </td>

                        <td className="py-2.5 px-3 text-slate-600">
                          {ct.regionName || ct.regionCode}
                        </td>

                        <td className="py-2.5 px-3 text-slate-700 tabular-nums">
                          <span>{ct.tier || 'Tier 1'}</span>
                          {ct.stdCode && (
                            <span className="text-slate-400 font-mono text-[11px]"> · {ct.stdCode}</span>
                          )}
                        </td>

                        <td className="py-2.5 px-3 text-center text-slate-700 font-semibold tabular-nums">
                          {branchCount}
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
                                setOpenGeoMenu(null);
                                return;
                              }
                              const rect = e.currentTarget.getBoundingClientRect();
                              const openUpward = window.innerHeight - rect.bottom < 200;
                              setOpenGeoMenu({
                                tab: 'CITIES',
                                code: ct.cityCode,
                                item: ct,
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
      )}

      {/* Floating More Actions Menu */}
      {openGeoMenu && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setOpenGeoMenu(null)}
          />
          <div
            style={{
              top: openGeoMenu.top,
              left: openGeoMenu.left,
              transform: openGeoMenu.openUpward ? 'translateY(-100%)' : 'none',
            }}
            className="fixed w-48 bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 z-50 text-left animate-in fade-in zoom-in-95 duration-100"
          >
            <button
              type="button"
              onClick={() => {
                if (openGeoMenu.tab === 'REGIONS') openEditRegionModal(openGeoMenu.item);
                else if (openGeoMenu.tab === 'STATES') openEditStateModal(openGeoMenu.item);
                else openEditCityModal(openGeoMenu.item);
                setOpenGeoMenu(null);
              }}
              className="w-full text-left px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
            >
              <Edit2 className="w-3.5 h-3.5 text-indigo-600" />
              <span>
                Edit {openGeoMenu.tab === 'REGIONS' ? 'Region' : openGeoMenu.tab === 'STATES' ? 'State' : 'City'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (openGeoMenu.tab === 'REGIONS') handleToggleRegion(openGeoMenu.item);
                else if (openGeoMenu.tab === 'STATES') handleToggleState(openGeoMenu.item);
                else handleToggleCity(openGeoMenu.item);
                setOpenGeoMenu(null);
              }}
              className={`w-full text-left px-3.5 py-2 text-xs font-medium flex items-center gap-2 cursor-pointer ${
                openGeoMenu.item.status === 'ACTIVE'
                  ? 'text-amber-700 hover:bg-amber-50'
                  : 'text-emerald-700 hover:bg-emerald-50'
              }`}
            >
              <Power className="w-3.5 h-3.5" />
              <span>
                {openGeoMenu.item.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
              </span>
            </button>

            {((openGeoMenu.tab === 'REGIONS' && onDeleteRegion) ||
              (openGeoMenu.tab === 'STATES' && onDeleteState) ||
              (openGeoMenu.tab === 'CITIES' && onDeleteCity)) && (
              <>
                <div className="my-1 border-t border-slate-100" />
                <button
                  type="button"
                  onClick={() => {
                    if (openGeoMenu.tab === 'REGIONS') setRegionToDelete(openGeoMenu.item);
                    else if (openGeoMenu.tab === 'STATES') setStateToDelete(openGeoMenu.item);
                    else setCityToDelete(openGeoMenu.item);
                    setOpenGeoMenu(null);
                  }}
                  className="w-full text-left px-3.5 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 flex items-center gap-2 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>
                    Delete {openGeoMenu.tab === 'REGIONS' ? 'Region' : openGeoMenu.tab === 'STATES' ? 'State' : 'City'}
                  </span>
                </button>
              </>
            )}
          </div>
        </>
      )}

      {/* ======================= MODAL: ADD / EDIT STATE ======================= */}
      {isStateModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white w-full max-w-lg rounded-xl border border-slate-200 shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
            {/* Sticky White Header */}
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0 bg-white">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
                  <Globe className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-slate-900 leading-tight truncate">
                    {editingState ? 'Edit State Master' : 'Add New State Master'}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5 truncate">
                    Configure state ISO code, operating zone mapping, and operational status.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsStateModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <form id="state-master-form" onSubmit={handleSaveState} className="flex-1 overflow-y-auto p-6 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    State ISO / Bank Code <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    maxLength={5}
                    placeholder="e.g. KA, MH, DL, TS"
                    disabled={!!editingState}
                    value={stateForm.stateCode}
                    onChange={(e) => {
                      setStateForm({ ...stateForm, stateCode: e.target.value.toUpperCase() });
                      if (formErrors.stateCode) setFormErrors({ ...formErrors, stateCode: '' });
                    }}
                    className={`w-full px-3 py-2 text-xs font-mono font-semibold uppercase text-slate-900 bg-white border rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/15 disabled:bg-slate-100 disabled:text-slate-500 ${
                      formErrors.stateCode ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500' : 'border-slate-200 focus:border-blue-500'
                    }`}
                  />
                  {formErrors.stateCode && (
                    <p className="text-[11px] text-rose-600 font-medium mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3 shrink-0" />
                      <span>{formErrors.stateCode}</span>
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    State Full Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Karnataka"
                    value={stateForm.stateName}
                    onChange={(e) => {
                      setStateForm({ ...stateForm, stateName: e.target.value });
                      if (formErrors.stateName) setFormErrors({ ...formErrors, stateName: '' });
                    }}
                    className={`w-full px-3 py-2 text-xs text-slate-900 bg-white border rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/15 ${
                      formErrors.stateName ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500' : 'border-slate-200 focus:border-blue-500'
                    }`}
                  />
                  {formErrors.stateName && (
                    <p className="text-[11px] text-rose-600 font-medium mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3 shrink-0" />
                      <span>{formErrors.stateName}</span>
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Country</label>
                  <input
                    type="text"
                    placeholder="e.g. India"
                    value={stateForm.country}
                    onChange={(e) => setStateForm({ ...stateForm, country: e.target.value })}
                    className="w-full px-3 py-2 text-xs text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Operating Region</label>
                  <select
                    value={stateForm.defaultRegionCode}
                    onChange={(e) => setStateForm({ ...stateForm, defaultRegionCode: e.target.value })}
                    className="w-full px-3 py-2 text-xs text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
                  >
                    <option value="">Select Region...</option>
                    {regions
                      .filter((r) => r.status === 'ACTIVE' || (editingState && stateForm.defaultRegionCode === r.regionCode))
                      .map((r) => (
                        <option key={r.regionCode} value={r.regionCode}>
                          {r.regionName} ({r.regionCode})
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              {/* Master Status Segmented Toggle */}
              <div className="flex items-center justify-between gap-4 px-4 py-3 rounded-lg bg-slate-50 border border-slate-200">
                <div>
                  <p className="text-xs font-semibold text-slate-800">Master Status</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Deactivation is guarded when active cities or branches are linked.
                  </p>
                </div>
                <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setStateForm({ ...stateForm, status: 'ACTIVE' })}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                      stateForm.status === 'ACTIVE'
                        ? 'bg-blue-600 text-white shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Active
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (editingState) {
                        const res = validateStateDeactivation(editingState, cities, branches);
                        if (!res.canDeactivate) {
                          setBlockedValidation(res);
                          return;
                        }
                      }
                      setStateForm({ ...stateForm, status: 'INACTIVE' });
                    }}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                      stateForm.status === 'INACTIVE'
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
                onClick={() => setIsStateModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="state-master-form"
                className="px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs transition-colors cursor-pointer"
              >
                {editingState ? 'Save Changes' : 'Create State Master'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================= MODAL: ADD / EDIT REGION ======================= */}
      {isRegionModalOpen && (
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
                    {editingRegion ? 'Edit Region / Zone Master' : 'Add New Region Master'}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5 truncate">
                    Define regional zone metadata, leadership, and mapped jurisdiction states.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsRegionModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <form id="region-master-form" onSubmit={handleSaveRegion} className="flex-1 overflow-y-auto p-6 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Region Code <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    maxLength={10}
                    placeholder="e.g. REG-SZ, REG-WZ"
                    disabled={!!editingRegion}
                    value={regionForm.regionCode}
                    onChange={(e) => {
                      setRegionForm({ ...regionForm, regionCode: e.target.value.toUpperCase() });
                      if (formErrors.regionCode) setFormErrors({ ...formErrors, regionCode: '' });
                    }}
                    className={`w-full px-3 py-2 text-xs font-mono font-semibold uppercase text-slate-900 bg-white border rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/15 disabled:bg-slate-100 disabled:text-slate-500 ${
                      formErrors.regionCode ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500' : 'border-slate-200 focus:border-blue-500'
                    }`}
                  />
                  {formErrors.regionCode && (
                    <p className="text-[11px] text-rose-600 font-medium mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3 shrink-0" />
                      <span>{formErrors.regionCode}</span>
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Region Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. South Zone"
                    value={regionForm.regionName}
                    onChange={(e) => {
                      setRegionForm({ ...regionForm, regionName: e.target.value });
                      if (formErrors.regionName) setFormErrors({ ...formErrors, regionName: '' });
                    }}
                    className={`w-full px-3 py-2 text-xs text-slate-900 bg-white border rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/15 ${
                      formErrors.regionName ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500' : 'border-slate-200 focus:border-blue-500'
                    }`}
                  />
                  {formErrors.regionName && (
                    <p className="text-[11px] text-rose-600 font-medium mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3 shrink-0" />
                      <span>{formErrors.regionName}</span>
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Head Office City</label>
                  <input
                    type="text"
                    placeholder="e.g. Bengaluru"
                    value={regionForm.headOfficeCity}
                    onChange={(e) => setRegionForm({ ...regionForm, headOfficeCity: e.target.value })}
                    className="w-full px-3 py-2 text-xs text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Zone Head / EVP</label>
                  <input
                    type="text"
                    placeholder="e.g. Venkatesh Raghavan"
                    value={regionForm.zoneHead}
                    onChange={(e) => setRegionForm({ ...regionForm, zoneHead: e.target.value })}
                    className="w-full px-3 py-2 text-xs text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
                  />
                </div>
              </div>

              {/* Mapped States Selector */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Mapped Jurisdiction States ({regionForm.mappedStateCodes.length} selected)
                </label>
                <div className="flex flex-wrap gap-1.5 p-3 bg-slate-50 border border-slate-200 rounded-lg max-h-36 overflow-y-auto">
                  {states
                    .filter((st) => st.status === 'ACTIVE' || regionForm.mappedStateCodes.includes(st.stateCode))
                    .map((st) => {
                      const isSelected = regionForm.mappedStateCodes.includes(st.stateCode);
                      return (
                        <button
                          key={st.stateCode}
                          type="button"
                          onClick={() => {
                            const updated = isSelected
                              ? regionForm.mappedStateCodes.filter((c) => c !== st.stateCode)
                              : [...regionForm.mappedStateCodes, st.stateCode];
                            setRegionForm({ ...regionForm, mappedStateCodes: updated });
                          }}
                          className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                            isSelected
                              ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                              : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-100'
                          }`}
                        >
                          {st.stateName} ({st.stateCode})
                        </button>
                      );
                    })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Description / Notes</label>
                <textarea
                  rows={2}
                  placeholder="Operational scope notes..."
                  value={regionForm.description}
                  onChange={(e) => setRegionForm({ ...regionForm, description: e.target.value })}
                  className="w-full px-3 py-2 text-xs text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 resize-none"
                />
              </div>

              {/* Master Status Segmented Toggle */}
              <div className="flex items-center justify-between gap-4 px-4 py-3 rounded-lg bg-slate-50 border border-slate-200">
                <div>
                  <p className="text-xs font-semibold text-slate-800">Master Status</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Deactivation is guarded when active states, cities, or branches remain linked.
                  </p>
                </div>
                <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setRegionForm({ ...regionForm, status: 'ACTIVE' })}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                      regionForm.status === 'ACTIVE'
                        ? 'bg-blue-600 text-white shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Active
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (editingRegion) {
                        const res = validateRegionDeactivation(editingRegion, states, cities, branches);
                        if (!res.canDeactivate) {
                          setBlockedValidation(res);
                          return;
                        }
                      }
                      setRegionForm({ ...regionForm, status: 'INACTIVE' });
                    }}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                      regionForm.status === 'INACTIVE'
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
                onClick={() => setIsRegionModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="region-master-form"
                className="px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs transition-colors cursor-pointer"
              >
                {editingRegion ? 'Save Changes' : 'Create Region Master'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================= MODAL: ADD / EDIT CITY ======================= */}
      {isCityModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white w-full max-w-lg rounded-xl border border-slate-200 shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
            {/* Sticky White Header */}
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0 bg-white">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
                  <Building className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-slate-900 leading-tight truncate">
                    {editingCity ? 'Edit City Master' : 'Add New City Master'}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5 truncate">
                    Map city code to State, Region, and urban classification tier.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsCityModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <form id="city-master-form" onSubmit={handleSaveCity} className="flex-1 overflow-y-auto p-6 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    City Code <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    maxLength={6}
                    placeholder="e.g. BLR, BOM"
                    disabled={!!editingCity}
                    value={cityForm.cityCode}
                    onChange={(e) => {
                      setCityForm({ ...cityForm, cityCode: e.target.value.toUpperCase() });
                      if (formErrors.cityCode) setFormErrors({ ...formErrors, cityCode: '' });
                    }}
                    className={`w-full px-3 py-2 text-xs font-mono font-semibold uppercase text-slate-900 bg-white border rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/15 disabled:bg-slate-100 disabled:text-slate-500 ${
                      formErrors.cityCode ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500' : 'border-slate-200 focus:border-blue-500'
                    }`}
                  />
                  {formErrors.cityCode && (
                    <p className="text-[11px] text-rose-600 font-medium mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3 shrink-0" />
                      <span>{formErrors.cityCode}</span>
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    City Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Bengaluru"
                    value={cityForm.cityName}
                    onChange={(e) => {
                      setCityForm({ ...cityForm, cityName: e.target.value });
                      if (formErrors.cityName) setFormErrors({ ...formErrors, cityName: '' });
                    }}
                    className={`w-full px-3 py-2 text-xs text-slate-900 bg-white border rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/15 ${
                      formErrors.cityName ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500' : 'border-slate-200 focus:border-blue-500'
                    }`}
                  />
                  {formErrors.cityName && (
                    <p className="text-[11px] text-rose-600 font-medium mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3 shrink-0" />
                      <span>{formErrors.cityName}</span>
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  State Master Mapping <span className="text-rose-500">*</span>
                </label>
                <select
                  value={cityForm.stateCode}
                  onChange={(e) => {
                    const st = states.find(s => s.stateCode === e.target.value);
                    setCityForm({
                      ...cityForm,
                      stateCode: e.target.value,
                      regionCode: st?.defaultRegionCode || cityForm.regionCode,
                    });
                    if (formErrors.stateCode) setFormErrors({ ...formErrors, stateCode: '' });
                  }}
                  className={`w-full px-3 py-2 text-xs text-slate-900 bg-white border rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/15 ${
                    formErrors.stateCode ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500' : 'border-slate-200 focus:border-blue-500'
                  }`}
                >
                  <option value="">Select State...</option>
                  {states
                    .filter((s) => s.status === 'ACTIVE' || (editingCity && cityForm.stateCode === s.stateCode))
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Operating Region</label>
                  <select
                    value={cityForm.regionCode}
                    onChange={(e) => setCityForm({ ...cityForm, regionCode: e.target.value })}
                    className="w-full px-3 py-2 text-xs text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
                  >
                    <option value="">Select Region...</option>
                    {regions
                      .filter((r) => r.status === 'ACTIVE' || (editingCity && cityForm.regionCode === r.regionCode))
                      .map((r) => (
                        <option key={r.regionCode} value={r.regionCode}>
                          {r.regionName} ({r.regionCode})
                        </option>
                      ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Urban Classification Tier</label>
                  <select
                    value={cityForm.tier}
                    onChange={(e) => setCityForm({ ...cityForm, tier: e.target.value as any })}
                    className="w-full px-3 py-2 text-xs text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
                  >
                    <option value="Tier 1">Tier 1 (Metro / Mega)</option>
                    <option value="Tier 2">Tier 2 (Emerging Urban)</option>
                    <option value="Tier 3">Tier 3 (District / Rural)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Telecom STD Code</label>
                <input
                  type="text"
                  placeholder="e.g. 080, 022, 011"
                  value={cityForm.stdCode}
                  onChange={(e) => setCityForm({ ...cityForm, stdCode: e.target.value })}
                  className="w-full px-3 py-2 text-xs font-mono text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
                />
              </div>

              {/* Master Status Segmented Toggle */}
              <div className="flex items-center justify-between gap-4 px-4 py-3 rounded-lg bg-slate-50 border border-slate-200">
                <div>
                  <p className="text-xs font-semibold text-slate-800">Master Status</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Deactivation is guarded if active branches remain mapped to this city.
                  </p>
                </div>
                <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setCityForm({ ...cityForm, status: 'ACTIVE' })}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                      cityForm.status === 'ACTIVE'
                        ? 'bg-blue-600 text-white shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Active
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (editingCity) {
                        const res = validateCityDeactivation(editingCity, branches);
                        if (!res.canDeactivate) {
                          setBlockedValidation(res);
                          return;
                        }
                      }
                      setCityForm({ ...cityForm, status: 'INACTIVE' });
                    }}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                      cityForm.status === 'INACTIVE'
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
                onClick={() => setIsCityModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="city-master-form"
                className="px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs transition-colors cursor-pointer"
              >
                {editingCity ? 'Save Changes' : 'Create City Master'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete State Confirmation Modal */}
      {stateToDelete && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white w-full max-w-md rounded-xl border border-slate-200 shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
            {/* Sticky White Header */}
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0 bg-white">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center shrink-0">
                  <Trash2 className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-slate-900 leading-tight">Delete State Master</h3>
                  <p className="text-xs text-slate-500 mt-0.5">Remove state from geographic hierarchy</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setStateToDelete(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto">
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 text-xs space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 font-medium">State Name</span>
                  <span className="font-semibold text-slate-900">{stateToDelete.stateName}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 font-medium">State Code</span>
                  <span className="font-mono font-semibold text-slate-800 bg-white px-2 py-0.5 rounded border border-slate-200">
                    {stateToDelete.stateCode}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 font-medium">Operating Region</span>
                  <span className="font-medium text-slate-700">{stateToDelete.defaultRegionCode || 'National'}</span>
                </div>
              </div>

              {getCitiesCountByState(stateToDelete.stateCode) > 0 || getBranchCountByState(stateToDelete.stateCode) > 0 ? (
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 flex items-start gap-2.5 text-xs text-amber-800">
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold">Hierarchy Advisory</span>
                    <p className="mt-0.5 text-[11px] leading-relaxed">
                      This state has {getCitiesCountByState(stateToDelete.stateCode)} mapped cities and {getBranchCountByState(stateToDelete.stateCode)} bank branches. Deleting it will remove this state from the system master registry.
                    </p>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-600 leading-relaxed">
                  Are you sure you want to permanently delete this state from the master registry?
                </p>
              )}
            </div>

            {/* Sticky Footer */}
            <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between shrink-0">
              <button
                type="button"
                onClick={() => setStateToDelete(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (stateToDelete && onDeleteState) {
                    onDeleteState(stateToDelete.stateCode);
                  }
                  setStateToDelete(null);
                }}
                className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete State</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete City Confirmation Modal */}
      {cityToDelete && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white w-full max-w-md rounded-xl border border-slate-200 shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
            {/* Sticky White Header */}
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0 bg-white">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center shrink-0">
                  <Trash2 className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-slate-900 leading-tight">Delete City Master</h3>
                  <p className="text-xs text-slate-500 mt-0.5">Remove city from urban master registry</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCityToDelete(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto">
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 text-xs space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 font-medium">City Name</span>
                  <span className="font-semibold text-slate-900">{cityToDelete.cityName}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 font-medium">City Code</span>
                  <span className="font-mono font-semibold text-slate-800 bg-white px-2 py-0.5 rounded border border-slate-200">
                    {cityToDelete.cityCode}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 font-medium">State &amp; Tier</span>
                  <span className="font-medium text-slate-700">
                    {cityToDelete.stateCode} ({cityToDelete.tier})
                  </span>
                </div>
              </div>

              {getBranchCountByCity(cityToDelete.cityCode) > 0 ? (
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 flex items-start gap-2.5 text-xs text-amber-800">
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold">Branch Mapping Advisory</span>
                    <p className="mt-0.5 text-[11px] leading-relaxed">
                      This city has {getBranchCountByCity(cityToDelete.cityCode)} bank branches registered. Deleting it will permanently remove it from city lookups.
                    </p>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-600 leading-relaxed">
                  Are you sure you want to permanently delete this city from the master registry?
                </p>
              )}
            </div>

            {/* Sticky Footer */}
            <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between shrink-0">
              <button
                type="button"
                onClick={() => setCityToDelete(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (cityToDelete && onDeleteCity) {
                    onDeleteCity(cityToDelete.cityCode);
                  }
                  setCityToDelete(null);
                }}
                className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete City</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Region Confirmation Modal */}
      {regionToDelete && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white w-full max-w-md rounded-xl border border-slate-200 shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
            {/* Sticky White Header */}
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0 bg-white">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center shrink-0">
                  <Trash2 className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-slate-900 leading-tight">Delete Region Master</h3>
                  <p className="text-xs text-slate-500 mt-0.5">Remove regional operational zone</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setRegionToDelete(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto">
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 text-xs space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 font-medium">Region Name</span>
                  <span className="font-semibold text-slate-900">{regionToDelete.regionName}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 font-medium">Region Code</span>
                  <span className="font-mono font-semibold text-slate-800 bg-white px-2 py-0.5 rounded border border-slate-200">
                    {regionToDelete.regionCode}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 font-medium">Zone Head</span>
                  <span className="font-medium text-slate-700">{regionToDelete.zoneHead || 'Zone Administrator'}</span>
                </div>
              </div>

              {(regionToDelete.mappedStateCodes || []).length > 0 || getBranchCountByRegion(regionToDelete.regionCode) > 0 ? (
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 flex items-start gap-2.5 text-xs text-amber-800">
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold">Regional Cluster Advisory</span>
                    <p className="mt-0.5 text-[11px] leading-relaxed">
                      This region encompasses {(regionToDelete.mappedStateCodes || []).length} assigned states and {getBranchCountByRegion(regionToDelete.regionCode)} bank branches. Deleting it will unlink these territories from the zone.
                    </p>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-600 leading-relaxed">
                  Are you sure you want to permanently delete this region from the master registry?
                </p>
              )}
            </div>

            {/* Sticky Footer */}
            <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between shrink-0">
              <button
                type="button"
                onClick={() => setRegionToDelete(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (regionToDelete && onDeleteRegion) {
                    onDeleteRegion(regionToDelete.regionCode);
                  }
                  setRegionToDelete(null);
                }}
                className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Region</span>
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
