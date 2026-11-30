import React from 'react';
import { ChevronDown, LogOut, HardHat, Route, Search, X, FileText, ArrowRight } from 'lucide-react';
import { UserProfile, BankBranch, ValuationApplication, FiApplication } from '../types';
import { getUserAssignedBranchCodes, hasAllBranchAccess } from '../utils/branchAccess';

interface HeaderProps {
  currentMenu?: string;
  currentAgreementSubmenu?: 'EXECUTION_WORKFLOW' | 'AGREEMENTS_LIST';
  selectedScope?: string;
  selectedBranch?: string;
  onScopeChange?: (scope: string) => void;
  onChangeScope?: (scope: string) => void;
  onBranchChange?: (branchCode: string) => void;
  applicationId?: string | null;
  onBackToList?: () => void;
  currentUser?: UserProfile | null;
  isFiVendor?: boolean;
  onLogout?: () => void;
  onSwitchUser?: () => void;
  onOpenWorkflowManual?: () => void;
  onOpenJourneyTracker?: () => void;
  branches?: BankBranch[];
  isLiveDbConnected?: boolean;
  isSyncing?: boolean;
  onResetDatabase?: () => void;
  applications?: ValuationApplication[];
  fiApplications?: FiApplication[];
  onSelectApplication?: (appId: string) => void;
  onSelectFiApplication?: (fiAppId: string) => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentMenu = 'dashboard',
  currentAgreementSubmenu = 'EXECUTION_WORKFLOW',
  selectedScope = 'ALL',
  selectedBranch = 'ALL',
  onScopeChange,
  onChangeScope,
  onBranchChange,
  applicationId,
  onBackToList,
  currentUser,
  isFiVendor = false,
  onLogout,
  onSwitchUser,
  onOpenWorkflowManual,
  onOpenJourneyTracker,
  branches = [],
  isLiveDbConnected = true,
  isSyncing = false,
  onResetDatabase,
  applications = [],
  fiApplications = [],
  onSelectApplication,
  onSelectFiApplication,
}) => {
  const isVendor =
    currentUser?.role === 'VENDOR_PARENT_ADMIN' ||
    currentUser?.role === 'VENDOR_FIELD_VALUER' ||
    currentUser?.role === 'VENDOR_ADMIN' ||
    currentUser?.role === 'VENDOR_VALUER';

  const activeBranches = React.useMemo(
    () => branches.filter((b) => (b.status ?? 'ACTIVE') === 'ACTIVE'),
    [branches]
  );

  const userAssignedBranchCodes = React.useMemo(
    () => getUserAssignedBranchCodes(currentUser),
    [currentUser]
  );
  const hasAllScope = hasAllBranchAccess(currentUser);

  const permittedBranches = React.useMemo(() => {
    if (hasAllScope) return activeBranches;
    const lower = userAssignedBranchCodes.map((c) => c.toLowerCase());
    const filtered = activeBranches.filter((b) => lower.includes(b.branchCode.toLowerCase()));
    return filtered.length > 0 ? filtered : activeBranches;
  }, [activeBranches, hasAllScope, userAssignedBranchCodes]);

  const effectiveBranch = selectedBranch || selectedScope || 'ALL';

  // If effectiveBranch is not ALL and is not in permittedBranches, auto-fallback to ALL (or first permitted)
  React.useEffect(() => {
    if (effectiveBranch !== 'ALL' && permittedBranches.length > 0) {
      const existsInPermitted = permittedBranches.some((b) => b.branchCode === effectiveBranch);
      if (!existsInPermitted) {
        handleBranchSelect(hasAllScope || permittedBranches.length > 1 ? 'ALL' : permittedBranches[0].branchCode);
      }
    }
  }, [effectiveBranch, permittedBranches, hasAllScope]);

  const handleBranchSelect = (branchCode: string) => {
    if (typeof onBranchChange === 'function') {
      onBranchChange(branchCode);
    }
    if (typeof onScopeChange === 'function') {
      onScopeChange(branchCode);
    }
    if (typeof onChangeScope === 'function') {
      onChangeScope(branchCode);
    }
  };

  const [globalSearchQuery, setGlobalSearchQuery] = React.useState('');
  const [isSearchFocused, setIsSearchFocused] = React.useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = React.useState(false);
  const searchContainerRef = React.useRef<HTMLDivElement>(null);
  const userMenuRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setIsSearchFocused(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setIsUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const searchResults = React.useMemo(() => {
    const q = globalSearchQuery.trim().toLowerCase();
    if (!q) return [];

    interface SearchMatch {
      appId: string;
      appNo: string;
      customerName: string;
      branchName: string;
      matchedType: 'REQUEST_ID' | 'APP_NO' | 'CUSTOMER';
      domain: 'VALUATION' | 'FI';
      requestId?: string;
      vendorStatus?: string;
      agencyName?: string;
    }

    const matches: SearchMatch[] = [];
    const seenKeys = new Set<string>();

    for (const app of applications) {
      const appIdLower = app.id.toLowerCase();
      const loanNoLower = (app.loan?.loanApplicationNo || '').toLowerCase();
      const customerLower = (app.customer?.name || '').toLowerCase();

      // Check request IDs inside collaterals and assigned vendors
      let matchedInVendor = false;
      const allAppVendors: any[] = [
        ...(app.assignedVendors || []),
        ...(app.vendor ? [app.vendor] : []),
        ...(app.collateralsList || []).flatMap((c: any) => c.assignedVendors || []),
        ...(app.collaterals || []).flatMap((c: any) => c.assignedVendors || []),
      ];

      for (const vendor of allAppVendors) {
        if (!vendor) continue;
        const reqIdLower = (vendor.requestId || vendor.assignmentId || '').toLowerCase();
        if (reqIdLower.includes(q)) {
          const key = `VAL-${vendor.requestId || vendor.assignmentId}`;
          if (!seenKeys.has(key)) {
            seenKeys.add(key);
            matches.push({
              appId: app.id,
              appNo: app.loan?.loanApplicationNo || app.id,
              customerName: app.customer?.name || 'Customer',
              branchName: app.loan?.branchName || 'Branch',
              matchedType: 'REQUEST_ID',
              domain: 'VALUATION',
              requestId: vendor.requestId || vendor.assignmentId,
              vendorStatus: vendor.vendorStatus,
              agencyName: vendor.agencyName,
            });
            matchedInVendor = true;
          }
        }
      }

      // Check Application No or App ID or Customer Name
      if (appIdLower.includes(q) || loanNoLower.includes(q)) {
        const key = `APP-${app.id}`;
        if (!seenKeys.has(key)) {
          seenKeys.add(key);
          matches.push({
            appId: app.id,
            appNo: app.loan?.loanApplicationNo || app.id,
            customerName: app.customer?.name || 'Customer',
            branchName: app.loan?.branchName || 'Branch',
            matchedType: 'APP_NO',
            domain: 'VALUATION',
          });
        }
      } else if (customerLower.includes(q) && !matchedInVendor) {
        const key = `CUST-${app.id}`;
        if (!seenKeys.has(key)) {
          seenKeys.add(key);
          matches.push({
            appId: app.id,
            appNo: app.loan?.loanApplicationNo || app.id,
            customerName: app.customer?.name || 'Customer',
            branchName: app.loan?.branchName || 'Branch',
            matchedType: 'CUSTOMER',
            domain: 'VALUATION',
          });
        }
      }

      if (matches.length >= 10) break;
    }

    // Also search Field Investigation (FI) Applications and per-address FI Request IDs
    for (const fiApp of fiApplications) {
      if (matches.length >= 12) break;
      const fiIdLower = fiApp.id.toLowerCase();
      const loanNoLower = (fiApp.loanAppNo || '').toLowerCase();
      const primaryName = fiApp.borrowers?.[0]?.name || 'Borrower';
      const anyBorrowerMatch = (fiApp.borrowers || []).some((b) =>
        (b.name || '').toLowerCase().includes(q)
      );

      let matchedInFiReq = false;
      for (const b of fiApp.borrowers || []) {
        for (const addr of b.addresses || []) {
          for (const asg of addr.assignments || []) {
            const reqLower = (asg.requestId || asg.assignmentId || '').toLowerCase();
            if (reqLower.includes(q)) {
              const key = `FIV-${asg.requestId || asg.assignmentId}`;
              if (!seenKeys.has(key)) {
                seenKeys.add(key);
                matches.push({
                  appId: fiApp.id,
                  appNo: fiApp.loanAppNo || fiApp.id,
                  customerName: `${b.name} (FI)`,
                  branchName: addr.serviceBranchName || fiApp.branchName || 'Branch',
                  matchedType: 'REQUEST_ID',
                  domain: 'FI',
                  requestId: asg.requestId || asg.assignmentId,
                  vendorStatus: asg.status,
                  agencyName: asg.agencyName,
                });
                matchedInFiReq = true;
              }
            }
          }
        }
      }

      if (fiIdLower.includes(q) || loanNoLower.includes(q)) {
        const key = `FI-APP-${fiApp.id}`;
        if (!seenKeys.has(key)) {
          seenKeys.add(key);
          matches.push({
            appId: fiApp.id,
            appNo: fiApp.loanAppNo || fiApp.id,
            customerName: `${primaryName} (FI)`,
            branchName: fiApp.branchName || 'Branch',
            matchedType: 'APP_NO',
            domain: 'FI',
          });
        }
      } else if (anyBorrowerMatch && !matchedInFiReq) {
        const key = `FI-CUST-${fiApp.id}`;
        if (!seenKeys.has(key)) {
          seenKeys.add(key);
          matches.push({
            appId: fiApp.id,
            appNo: fiApp.loanAppNo || fiApp.id,
            customerName: `${primaryName} (FI)`,
            branchName: fiApp.branchName || 'Branch',
            matchedType: 'CUSTOMER',
            domain: 'FI',
          });
        }
      }
    }

    return matches;
  }, [applications, fiApplications, globalSearchQuery]);

  return (
    <header
      id="app-header"
      className="bg-white border-b border-slate-200 px-6 py-3.5 flex items-center justify-between sticky top-0 z-30"
    >
      {/* Left Title & Breadcrumbs */}
      <div>
        {applicationId ? (
          <div className="flex items-center gap-2 text-sm">
            <button
              onClick={onBackToList}
              className="text-blue-600 hover:text-blue-700 font-semibold hover:underline flex items-center gap-1 cursor-pointer"
            >
              {currentMenu === 'fi_process' || applicationId.startsWith('FI-')
                ? isVendor
                  ? 'FI Mandate Queue'
                  : 'Field Investigation'
                : isVendor
                ? 'Valuation Queue'
                : 'Valuations'}
            </button>
            <span className="text-slate-400">/</span>
            <span className="font-bold text-slate-900 font-mono">{applicationId}</span>
          </div>
        ) : (
          <div>
            <h1 className="text-lg font-bold text-slate-900 tracking-tight">
              {currentMenu === 'dashboard'
                ? isVendor
                  ? isFiVendor
                    ? 'FI Agency Operations Portal'
                    : 'Valuer Agency Portal'
                  : 'Dashboard & Control Tower'
                : currentMenu === 'fi_process'
                ? isVendor
                  ? 'Field Investigation Worklist'
                  : 'Field Investigation (FI) Process'
                : currentMenu === 'agency_agreements'
                ? currentAgreementSubmenu === 'EXECUTION_WORKFLOW'
                  ? 'Agreement Requests'
                  : 'Agreement Register'
                : currentMenu === 'uam_management'
                ? 'User Access Management & Masters'
                : currentMenu === 'billing_hub'
                ? 'Batch Invoicing & Financial Settlement'
                : isVendor
                ? 'Valuation Worklist'
                : 'Collateral Valuations'}
            </h1>
          </div>
        )}
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-3">
        {/* Live Firestore DB Indicator */}
        <div
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border transition-all ${
            isLiveDbConnected
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-amber-50 text-amber-800 border-amber-200'
          }`}
          title={isLiveDbConnected ? 'Real-time database live synced' : 'Connecting to live database...'}
        >
          <span className="relative flex h-2 w-2">
            {isLiveDbConnected && (
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            )}
            <span
              className={`relative inline-flex rounded-full h-2 w-2 ${
                isLiveDbConnected ? 'bg-emerald-500' : 'bg-amber-500'
              }`}
            ></span>
          </span>
          <span className="font-mono text-[11px]">
            {isSyncing ? 'Syncing...' : isLiveDbConnected ? 'Live DB' : 'Connecting...'}
          </span>
        </div>

        {/* Branch Scope Dropdown - for bank users, strictly on Dashboard view only */}
        {!isVendor && currentMenu === 'dashboard' && (
          <div className="relative flex items-center bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-700 font-medium">
            <span className="text-slate-400 mr-1.5 font-normal">Branch:</span>
            <select
              id="scope-selector"
              value={effectiveBranch}
              onChange={(e) => handleBranchSelect(e.target.value)}
              className="bg-transparent font-semibold text-slate-800 focus:outline-hidden cursor-pointer pr-1"
            >
              {hasAllScope ? (
                <option value="ALL">All Active Branches ({activeBranches.length})</option>
              ) : permittedBranches.length > 1 ? (
                <option value="ALL">All Assigned Branches ({permittedBranches.length})</option>
              ) : null}
              {permittedBranches.map((b) => (
                <option key={b.branchCode} value={b.branchCode}>
                  {b.branchName} ({b.branchCode})
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 pointer-events-none" />
          </div>
        )}

        {/* Vendor Agency Pill */}
        {isVendor && (
          <div className="flex items-center gap-1.5 bg-purple-50 border border-purple-200 text-purple-900 rounded-lg px-2.5 py-1 text-xs font-semibold">
            <HardHat className="w-3.5 h-3.5 text-purple-600" />
            <span>{currentUser?.agencyName || 'Valuation Agency'}</span>
          </div>
        )}


        {/* Global Search Field for Request ID or Application No */}
        <div ref={searchContainerRef} className="relative w-44 sm:w-64 md:w-72">
          <div className="relative flex items-center">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 pointer-events-none" />
            <input
              id="global-header-search-input"
              type="text"
              value={globalSearchQuery}
              onChange={(e) => {
                setGlobalSearchQuery(e.target.value);
                setIsSearchFocused(true);
              }}
              onFocus={() => setIsSearchFocused(true)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  setIsSearchFocused(false);
                }
              }}
              placeholder="Search Request ID or App No..."
              className="w-full pl-8 pr-7 py-1.5 text-xs bg-slate-50 hover:bg-slate-100/70 focus:bg-white border border-slate-200 focus:border-blue-500 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-100 transition-all font-medium"
            />
            {globalSearchQuery && (
              <button
                type="button"
                onClick={() => {
                  setGlobalSearchQuery('');
                  setIsSearchFocused(false);
                }}
                className="absolute right-2 p-0.5 text-slate-400 hover:text-slate-600 rounded transition-colors cursor-pointer"
                title="Clear Search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Autocomplete Dropdown */}
          {isSearchFocused && globalSearchQuery.trim().length > 0 && (
            <div className="absolute right-0 sm:left-0 sm:right-auto mt-1.5 w-72 sm:w-80 md:w-96 bg-white border border-slate-200 rounded-xl shadow-xl z-50 overflow-hidden">
              <div className="px-3 py-1.5 bg-slate-50 border-b border-slate-100 text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center justify-between">
                <span>Matching Requests & Applications</span>
                <span className="font-mono text-slate-400">{searchResults.length} found</span>
              </div>

              <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                {searchResults.length === 0 ? (
                  <div className="p-4 text-center text-xs text-slate-500">
                    No request ID or application matching &ldquo;<span className="font-bold text-slate-700">{globalSearchQuery}</span>&rdquo;
                  </div>
                ) : (
                  searchResults.map((res, i) => (
                    <button
                      key={`${res.appId}-${res.requestId || i}`}
                      type="button"
                      onClick={() => {
                        if (res.domain === 'FI') {
                          onSelectFiApplication?.(res.appId);
                        } else {
                          onSelectApplication?.(res.appId);
                        }
                        setGlobalSearchQuery('');
                        setIsSearchFocused(false);
                      }}
                      className="w-full px-3 py-2 text-left hover:bg-blue-50/70 transition-colors flex items-start gap-2.5 group cursor-pointer"
                    >
                      <div className="mt-0.5 p-1 rounded-md bg-blue-50 group-hover:bg-blue-100 text-blue-600 shrink-0">
                        {res.matchedType === 'REQUEST_ID' ? (
                          <Route className="w-3.5 h-3.5" />
                        ) : (
                          <FileText className="w-3.5 h-3.5" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1 text-xs">
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-mono font-bold text-slate-900 group-hover:text-blue-700 truncate">
                            {res.requestId ? res.requestId : res.appNo}
                          </span>
                          <span className="text-[10px] font-medium text-slate-400 shrink-0">
                            {res.branchName}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-600 truncate mt-0.5 flex items-center gap-1.5">
                          <span className="font-medium text-slate-800">{res.customerName}</span>
                          <span className="text-slate-300">•</span>
                          <span className="font-mono text-[10px] text-slate-500">{res.appId}</span>
                        </div>
                        {res.requestId && res.agencyName && (
                          <div className="text-[10px] text-indigo-700 font-medium truncate mt-0.5">
                            Agency: {res.agencyName} {res.vendorStatus ? `(${res.vendorStatus})` : ''}
                          </div>
                        )}
                      </div>
                      <ArrowRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-blue-600 shrink-0 self-center opacity-0 group-hover:opacity-100 transition-opacity" />
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Minimal Avatar Circle Trigger with User Details Dropdown */}
        <div ref={userMenuRef} className="relative flex items-center pl-2.5 border-l border-slate-200">
          <button
            type="button"
            onClick={() => setIsUserMenuOpen((prev) => !prev)}
            className={`w-8 h-8 rounded-full flex items-center justify-center font-semibold text-xs text-white shrink-0 transition-all cursor-pointer ring-2 ${
              isUserMenuOpen
                ? isVendor
                  ? 'bg-purple-600 ring-purple-200'
                  : 'bg-slate-800 ring-slate-300'
                : isVendor
                ? 'bg-purple-600 ring-transparent hover:ring-purple-200'
                : 'bg-slate-800 ring-transparent hover:ring-slate-200'
            }`}
            title={currentUser?.name || 'Account'}
            aria-label="User account menu"
            aria-expanded={isUserMenuOpen}
          >
            {currentUser?.avatarInitials || 'U'}
          </button>

          {isUserMenuOpen && (
            <div className="absolute right-0 top-full mt-2 w-64 bg-white border border-slate-200 rounded-xl shadow-lg z-50 overflow-hidden">
              <div className="px-3.5 py-3 border-b border-slate-100 flex items-start gap-2.5">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center font-semibold text-xs text-white shrink-0 mt-0.5 ${
                    isVendor ? 'bg-purple-600' : 'bg-slate-800'
                  }`}
                >
                  {currentUser?.avatarInitials || 'U'}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold text-slate-900 truncate">
                    {currentUser?.name || 'User'}
                  </div>
                  {currentUser?.designation && (
                    <div className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                      {currentUser.designation}
                    </div>
                  )}
                  <div className="text-[10px] font-mono text-slate-400 mt-1 truncate">
                    {currentUser?.agencyName || currentUser?.role}
                  </div>
                  {currentUser?.email && (
                    <div className="text-[10px] text-slate-400 truncate">
                      {currentUser.email}
                    </div>
                  )}
                </div>
              </div>
              {onLogout && (
                <div className="p-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setIsUserMenuOpen(false);
                      onLogout();
                    }}
                    className="w-full px-2.5 py-1.5 rounded-lg text-xs font-medium text-rose-600 hover:bg-rose-50 flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign out</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

