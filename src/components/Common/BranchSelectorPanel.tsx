import React, { useMemo, useState } from 'react';
import { Search, Check, X, MapPin } from 'lucide-react';
import { BankBranch } from '../../types';

interface BranchSelectorPanelProps {
  branches: BankBranch[];
  mode: 'SINGLE' | 'MULTI';
  selectedBranchCodes: string[];
  onChange: (nextCodes: string[]) => void;
  error?: string;
}

export const BranchSelectorPanel: React.FC<BranchSelectorPanelProps> = ({
  branches,
  mode,
  selectedBranchCodes,
  onChange,
  error,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRegions, setSelectedRegions] = useState<string[]>([]);
  const [selectedStates, setSelectedStates] = useState<string[]>([]);
  const [showAllSelectedTags, setShowAllSelectedTags] = useState(false);

  const activeBranches = useMemo(
    () => (branches || []).filter((b) => (b.status ?? 'ACTIVE') === 'ACTIVE'),
    [branches]
  );

  const selectedSet = useMemo(() => new Set(selectedBranchCodes), [selectedBranchCodes]);

  const uniqueRegions = useMemo(() => {
    const set = new Set<string>();
    activeBranches.forEach((b) => {
      if (b.region?.trim()) set.add(b.region.trim());
    });
    return Array.from(set).sort();
  }, [activeBranches]);

  const availableStates = useMemo(() => {
    const set = new Set<string>();
    activeBranches.forEach((b) => {
      if (selectedRegions.length > 0 && !selectedRegions.includes(b.region?.trim() || '')) {
        return;
      }
      if (b.state?.trim()) set.add(b.state.trim());
    });
    return Array.from(set).sort();
  }, [activeBranches, selectedRegions]);

  const filteredBranches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeBranches.filter((b) => {
      const regionVal = b.region?.trim() || '';
      const stateVal = b.state?.trim() || '';
      if (selectedRegions.length > 0 && !selectedRegions.includes(regionVal)) {
        return false;
      }
      if (selectedStates.length > 0 && !selectedStates.includes(stateVal)) {
        return false;
      }
      if (!q) return true;
      return (
        b.branchName.toLowerCase().includes(q) ||
        b.branchCode.toLowerCase().includes(q) ||
        (b.city || '').toLowerCase().includes(q) ||
        stateVal.toLowerCase().includes(q) ||
        regionVal.toLowerCase().includes(q)
      );
    });
  }, [activeBranches, searchQuery, selectedRegions, selectedStates]);

  const hasActiveFilters =
    searchQuery.trim().length > 0 || selectedRegions.length > 0 || selectedStates.length > 0;

  const toggleRegionFilter = (region: string) => {
    setSelectedRegions((prev) => {
      const next = prev.includes(region) ? prev.filter((r) => r !== region) : [...prev, region];
      if (next.length > 0) {
        const validStates = new Set(
          activeBranches
            .filter((b) => next.includes(b.region?.trim() || ''))
            .map((b) => b.state?.trim() || '')
        );
        setSelectedStates((prevStates) => prevStates.filter((s) => validStates.has(s)));
      }
      return next;
    });
  };

  const toggleStateFilter = (stateName: string) => {
    setSelectedStates((prev) =>
      prev.includes(stateName) ? prev.filter((s) => s !== stateName) : [...prev, stateName]
    );
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedRegions([]);
    setSelectedStates([]);
  };

  const handleToggleBranch = (branchCode: string) => {
    if (mode === 'SINGLE') {
      onChange([branchCode]);
      return;
    }
    if (selectedSet.has(branchCode)) {
      onChange(selectedBranchCodes.filter((c) => c !== branchCode));
    } else {
      onChange([...selectedBranchCodes, branchCode]);
    }
  };

  const allShownSelected =
    filteredBranches.length > 0 && filteredBranches.every((b) => selectedSet.has(b.branchCode));

  const handleToggleSelectShown = () => {
    if (mode !== 'MULTI' || filteredBranches.length === 0) return;
    const shownCodes = filteredBranches.map((b) => b.branchCode);
    if (allShownSelected) {
      const shownSet = new Set(shownCodes);
      onChange(selectedBranchCodes.filter((c) => !shownSet.has(c)));
    } else {
      const merged = new Set(selectedBranchCodes);
      shownCodes.forEach((c) => merged.add(c));
      onChange(Array.from(merged));
    }
  };

  const selectedBranchObjects = useMemo(
    () =>
      selectedBranchCodes
        .map((code) => activeBranches.find((b) => b.branchCode === code))
        .filter((b): b is BankBranch => Boolean(b)),
    [selectedBranchCodes, activeBranches]
  );

  const visibleSelectedTags = showAllSelectedTags
    ? selectedBranchObjects
    : selectedBranchObjects.slice(0, 6);

  return (
    <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-3">
      {/* Search Bar */}
      <div className="relative">
        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search branch name, code, city, state, or region..."
          className="w-full pl-8 pr-8 py-2 text-xs text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-slate-600 cursor-pointer"
            title="Clear search"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Region & State Multi-Filter Combinations */}
      {(uniqueRegions.length > 0 || availableStates.length > 0) && (
        <div className="space-y-2 pt-0.5">
          {uniqueRegions.length > 0 && (
            <div className="flex items-start gap-2">
              <span className="text-[11px] font-semibold text-slate-500 w-12 shrink-0 pt-1">
                Region:
              </span>
              <div className="flex flex-wrap gap-1.5 flex-1">
                {uniqueRegions.map((region) => {
                  const isActive = selectedRegions.includes(region);
                  const regionBranches = activeBranches.filter(
                    (b) => (b.region?.trim() || '') === region
                  );
                  const selectedInRegion = regionBranches.filter((b) =>
                    selectedSet.has(b.branchCode)
                  ).length;
                  return (
                    <button
                      key={region}
                      type="button"
                      onClick={() => toggleRegionFilter(region)}
                      className={`px-2 py-1 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                        isActive
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      <span>{region}</span>
                      <span
                        className={`text-[10px] font-mono tabular-nums ${
                          isActive
                            ? 'text-blue-100'
                            : selectedInRegion > 0
                            ? 'text-blue-600 font-bold'
                            : 'text-slate-400'
                        }`}
                      >
                        {mode === 'MULTI' && selectedInRegion > 0
                          ? `${selectedInRegion}/${regionBranches.length}`
                          : regionBranches.length}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {availableStates.length > 0 && (
            <div className="flex items-start gap-2">
              <span className="text-[11px] font-semibold text-slate-500 w-12 shrink-0 pt-1">
                State:
              </span>
              <div className="flex flex-wrap gap-1.5 flex-1">
                {availableStates.map((stateName) => {
                  const isActive = selectedStates.includes(stateName);
                  const stateBranches = activeBranches.filter(
                    (b) =>
                      (b.state?.trim() || '') === stateName &&
                      (selectedRegions.length === 0 ||
                        selectedRegions.includes(b.region?.trim() || ''))
                  );
                  const selectedInState = stateBranches.filter((b) =>
                    selectedSet.has(b.branchCode)
                  ).length;
                  return (
                    <button
                      key={stateName}
                      type="button"
                      onClick={() => toggleStateFilter(stateName)}
                      className={`px-2 py-1 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                        isActive
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      <span>{stateName}</span>
                      <span
                        className={`text-[10px] font-mono tabular-nums ${
                          isActive
                            ? 'text-blue-100'
                            : selectedInState > 0
                            ? 'text-blue-600 font-bold'
                            : 'text-slate-400'
                        }`}
                      >
                        {mode === 'MULTI' && selectedInState > 0
                          ? `${selectedInState}/${stateBranches.length}`
                          : stateBranches.length}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Results & Bulk Selection Toolbar */}
      <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/80 text-[11px]">
        <div className="flex items-center gap-2 text-slate-500">
          <span>
            Showing <strong className="text-slate-800 tabular-nums">{filteredBranches.length}</strong>{' '}
            of {activeBranches.length}
          </span>
          <span className="text-slate-300">&middot;</span>
          <span className="font-semibold text-blue-700 tabular-nums">
            {selectedBranchCodes.length} selected
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="text-slate-500 hover:text-slate-800 underline cursor-pointer ml-1"
            >
              Reset filters
            </button>
          )}
        </div>

        {mode === 'MULTI' && (
          <div className="flex items-center gap-2 shrink-0">
            {filteredBranches.length > 0 && (
              <button
                type="button"
                onClick={handleToggleSelectShown}
                className="font-semibold text-blue-600 hover:text-blue-700 hover:underline cursor-pointer"
              >
                {allShownSelected
                  ? `Unselect Shown (${filteredBranches.length})`
                  : `Select Shown (${filteredBranches.length})`}
              </button>
            )}
            {selectedBranchCodes.length > 0 && (
              <>
                <span className="text-slate-300">|</span>
                <button
                  type="button"
                  onClick={() => onChange([])}
                  className="font-semibold text-slate-500 hover:text-rose-600 hover:underline cursor-pointer"
                >
                  Clear All
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {/* Selected Summary Strip */}
      {selectedBranchObjects.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-lg px-3 py-2">
          {mode === 'SINGLE' ? (
            <div className="flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <MapPin className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                <span className="font-semibold text-slate-900 truncate">
                  {selectedBranchObjects[0].branchName}
                </span>
                <span className="font-mono text-[11px] text-slate-500 shrink-0">
                  ({selectedBranchObjects[0].branchCode})
                </span>
              </div>
              <span className="text-[11px] text-slate-500 truncate shrink-0">
                {[selectedBranchObjects[0].state, selectedBranchObjects[0].region]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-1.5">
              {visibleSelectedTags.map((b) => (
                <span
                  key={b.branchCode}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-50 border border-blue-200 text-[11px] font-medium text-blue-900"
                >
                  <span className="truncate max-w-[160px]">{b.branchName}</span>
                  <span className="font-mono text-[10px] text-blue-600">({b.branchCode})</span>
                  <button
                    type="button"
                    onClick={() => handleToggleBranch(b.branchCode)}
                    className="text-blue-500 hover:text-rose-600 cursor-pointer ml-0.5"
                    title={`Remove ${b.branchName}`}
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
              {selectedBranchObjects.length > 6 && (
                <button
                  type="button"
                  onClick={() => setShowAllSelectedTags((prev) => !prev)}
                  className="text-[11px] font-semibold text-blue-600 hover:text-blue-700 hover:underline px-1 cursor-pointer"
                >
                  {showAllSelectedTags
                    ? 'Show less'
                    : `+${selectedBranchObjects.length - 6} more`}
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Filtered Branch Selection Grid */}
      {filteredBranches.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-lg py-6 px-4 text-center">
          <p className="text-xs font-medium text-slate-600">No branches match your filter criteria.</p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="mt-2 text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline cursor-pointer"
            >
              Reset search &amp; filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-0.5">
          {filteredBranches.map((b) => {
            const isChecked = selectedSet.has(b.branchCode);
            return (
              <button
                key={b.branchCode}
                type="button"
                onClick={() => handleToggleBranch(b.branchCode)}
                className={`flex items-start gap-2.5 p-2.5 rounded-lg text-xs text-left cursor-pointer border transition-colors ${
                  isChecked
                    ? 'bg-blue-50/80 border-blue-300 text-slate-900'
                    : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50/70'
                }`}
              >
                {mode === 'SINGLE' ? (
                  <span
                    className={`w-4 h-4 mt-0.5 rounded-full border flex items-center justify-center shrink-0 ${
                      isChecked ? 'border-blue-600 bg-blue-600' : 'border-slate-300 bg-white'
                    }`}
                  >
                    {isChecked && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                  </span>
                ) : (
                  <span
                    className={`w-4 h-4 mt-0.5 rounded border flex items-center justify-center shrink-0 ${
                      isChecked
                        ? 'bg-blue-600 border-blue-600 text-white'
                        : 'border-slate-300 bg-white'
                    }`}
                  >
                    {isChecked && <Check className="w-3 h-3 stroke-[3]" />}
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="font-semibold text-slate-900 truncate">{b.branchName}</span>
                    <span className="text-[10px] font-mono text-slate-400 shrink-0">
                      ({b.branchCode})
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 truncate mt-0.5">
                    {[b.city, b.state, b.region].filter(Boolean).join(' · ')}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {error && <p className="text-[11px] text-rose-600 font-medium">{error}</p>}
    </div>
  );
};
