import React, { useState } from 'react';
import {
  LayoutDashboard,
  ClipboardCheck,
  Building2,
  ChevronLeft,
  ChevronRight,
  ShieldAlert,
  ShieldCheck,
  Users,
  HardHat,
  Receipt,
  Landmark,
  Sliders,
  FileCheck2,
  Radio,
  FileText,
  ChevronDown,
  Clock,
  Sparkles,
  Layers,
  CheckCircle2,
  MapPin,
  Globe,
  Building,
  BookOpen,
  Trash2,
  Briefcase,
  FileSignature,
  Coins,
  GitBranch,
  Plug,
} from 'lucide-react';
import { UserProfile } from '../types';
import {
  BillingRbacMatrixState,
  RbacMatrixState,
  hasBillingPermission,
  hasOperationalPermission,
  isVendorProfile,
} from '../utils/rbac';

export type UamSubmenuType =
  | 'EMPLOYEE_UAM'
  | 'VENDOR_UAM'
  | 'BRANCH_MASTER'
  | 'REGION_MASTER'
  | 'STATE_MASTER'
  | 'CITY_MASTER'
  | 'GEO_MASTERS'
  | 'AGENCY_TYPE_MASTER'
  | 'SERVICE_TIER_MASTER'
  | 'EXTRA_CHARGE_MASTER'
  | 'INITIATION_CODE_MASTER'
  | 'AGREEMENT_VERIFICATION_APIS'
  | 'AGREEMENT_DOC_CHECKLIST'
  | 'AGREEMENT_TEMPLATES'
  | 'SLA_RULES'
  | 'REASON_CODES'
  | 'LOS_SYSTEMS'
  | 'RBAC_MATRIX'
  | 'AUDIT_LOGS'
  | 'AGENCY_RECORD_PURGE';

export type BillingSubmenuType = 'UNBILLED' | 'INVOICES';

export type AgreementSubmenuType = 'EXECUTION_WORKFLOW' | 'AGREEMENTS_LIST';

interface SidebarProps {
  currentMenu: 'dashboard' | 'valuation_process' | 'fi_process' | 'agency_agreements' | 'uam_management' | 'billing_hub';
  currentUamSubmenu?: UamSubmenuType;
  currentBillingSubmenu?: BillingSubmenuType;
  currentAgreementSubmenu?: AgreementSubmenuType;
  onSelectMenu: (
    menu: 'dashboard' | 'valuation_process' | 'fi_process' | 'agency_agreements' | 'uam_management' | 'billing_hub',
    submenu?: UamSubmenuType | BillingSubmenuType | AgreementSubmenuType
  ) => void;
  currentUser?: UserProfile | null;
  isFiVendor?: boolean;
  rbacMatrix?: RbacMatrixState;
  billingRbacMatrix?: BillingRbacMatrixState;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  onOpenWorkflowManual?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentMenu,
  currentUamSubmenu = 'EMPLOYEE_UAM',
  currentBillingSubmenu = 'INVOICES',
  currentAgreementSubmenu = 'EXECUTION_WORKFLOW',
  onSelectMenu,
  currentUser,
  isFiVendor = false,
  rbacMatrix,
  billingRbacMatrix,
  collapsed = false,
  onToggleCollapse,
  onOpenWorkflowManual,
}) => {
  const isVendor = isVendorProfile(currentUser);
  const canDashboard = hasOperationalPermission(currentUser, 'dashboard', rbacMatrix);
  const canValuationProcess = hasOperationalPermission(currentUser, 'valuationProcess', rbacMatrix);
  const canFiProcess = hasOperationalPermission(currentUser, 'fiProcess', rbacMatrix);
  const canAgencyAgreements = hasOperationalPermission(currentUser, 'agencyAgreements', rbacMatrix);
  const canEmployeeUam = !isVendor && hasOperationalPermission(currentUser, 'employeeUam', rbacMatrix);
  const canVendorUam = !isVendor && hasOperationalPermission(currentUser, 'vendorUam', rbacMatrix);
  const canMastersConfig = !isVendor && hasOperationalPermission(currentUser, 'mastersConfig', rbacMatrix);
  const canViewInvoices = isVendor
    ? hasBillingPermission(currentUser, 'viewInvoices', billingRbacMatrix)
    : currentUser?.role !== 'VIEW_ONLY';
  const canGenerateInvoice = isVendor
    ? hasBillingPermission(currentUser, 'generateInvoice', billingRbacMatrix)
    : false;
  const canBillingHub = canViewInvoices || canGenerateInvoice;
  const showUamGroup = canEmployeeUam || canVendorUam;
  const showMastersGroup = canMastersConfig;

  const [dashboardGroupOpen, setDashboardGroupOpen] = useState(true);
  const [verificationGroupOpen, setVerificationGroupOpen] = useState(true);
  const [billingGroupOpen, setBillingGroupOpen] = useState(true);
  const [agreementsGroupOpen, setAgreementsGroupOpen] = useState(true);
  const [uamGroupOpen, setUamGroupOpen] = useState(true);
  const [mastersGroupOpen, setMastersGroupOpen] = useState(true);

  const showValuationSubmenu = canValuationProcess && (!isVendor || !isFiVendor);
  const showFiSubmenu = canFiProcess && (!isVendor || isFiVendor);
  const showVerificationMenu = showValuationSubmenu || showFiSubmenu;

  return (
    <aside
      id="sidebar-navigation"
      className={`bg-[#081226] text-white flex flex-col transition-all duration-300 z-30 shrink-0 ${
        collapsed ? 'w-20' : 'w-64'
      } min-h-screen border-r border-slate-800`}
    >
      {/* Brand Header */}
      <div className="h-16 flex items-center justify-between px-4 border-b border-slate-800/80">
        <div
          className="flex items-center gap-3 overflow-hidden cursor-pointer"
          onClick={() => onSelectMenu('dashboard')}
        >
          <div className={`w-10 h-10 rounded-lg flex items-center justify-center text-white shrink-0 shadow-md ${
            isVendor ? 'bg-purple-600 shadow-purple-500/20' : 'bg-blue-600 shadow-blue-500/20'
          }`}>
            {isVendor ? <HardHat className="w-5 h-5" /> : <Building2 className="w-5 h-5" />}
          </div>
          {!collapsed && (
            <div className="flex flex-col">
              <span className="font-bold text-lg tracking-tight text-white flex items-center gap-1.5">
                {isVendor ? 'Vendor Portal' : 'MyBank'}
              </span>
              <span className="text-[10px] text-slate-400 font-medium tracking-wider uppercase">
                {isVendor ? (isFiVendor ? 'FI Agency Desk' : 'Valuation Desk') : 'Collateral Ops'}
              </span>
            </div>
          )}
        </div>

        {onToggleCollapse && (
          <button
            id="toggle-sidebar-btn"
            onClick={onToggleCollapse}
            aria-label="Toggle Sidebar"
            className="text-slate-400 hover:text-white p-1 rounded-md hover:bg-slate-800 transition-colors"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        )}
      </div>

      {/* Navigation */}
      <div className="p-3 flex-1 flex flex-col gap-1.5 overflow-y-auto custom-scrollbar">
        <div className="px-3 py-1 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
          {!collapsed ? 'Core Operations' : 'Core'}
        </div>

        {/* Menu 1: Dashboard with Valuation Dashboard Submenu */}
        {canDashboard && (
          <div className="space-y-1">
            <button
              id="nav-menu-dashboard"
              onClick={() => {
                if (collapsed) {
                  onSelectMenu('dashboard');
                } else {
                  setDashboardGroupOpen(!dashboardGroupOpen);
                  if (currentMenu !== 'dashboard') {
                    onSelectMenu('dashboard');
                  }
                }
              }}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl font-medium text-sm transition-all cursor-pointer ${
                currentMenu === 'dashboard'
                  ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30 font-semibold'
                  : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
              }`}
              title="Dashboard"
            >
              <div className="flex items-center gap-3 min-w-0">
                <LayoutDashboard
                  className={`w-4 h-4 shrink-0 ${currentMenu === 'dashboard' ? 'text-white' : 'text-slate-400'}`}
                />
                {!collapsed && <span className="truncate">Dashboard</span>}
              </div>
              {!collapsed && (
                <ChevronDown
                  className={`w-3.5 h-3.5 shrink-0 transition-transform ${
                    dashboardGroupOpen ? 'rotate-180' : ''
                  }`}
                />
              )}
            </button>

            {!collapsed && dashboardGroupOpen && (
              <div className="pl-4 pr-1 space-y-1 mt-1">
                <button
                  id="nav-submenu-valuation-dashboard"
                  onClick={() => onSelectMenu('dashboard')}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                    currentMenu === 'dashboard'
                      ? 'bg-blue-700 text-white shadow-sm font-semibold border-l-2 border-blue-300'
                      : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                  }`}
                  title="Valuation Dashboard"
                >
                  <LayoutDashboard className="w-3.5 h-3.5 shrink-0 text-sky-400" />
                  <span>Valuation Dashboard</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* Menu 2: Verification with Valuation Process & FI Process Submenus */}
        {showVerificationMenu && (
          <div className="space-y-1">
            <button
              id="nav-menu-verification"
              onClick={() => {
                const defaultTarget = showValuationSubmenu ? 'valuation_process' : 'fi_process';
                if (collapsed) {
                  onSelectMenu(defaultTarget);
                } else {
                  setVerificationGroupOpen(!verificationGroupOpen);
                  if (currentMenu !== 'valuation_process' && currentMenu !== 'fi_process') {
                    onSelectMenu(defaultTarget);
                  }
                }
              }}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl font-medium text-sm transition-all cursor-pointer ${
                currentMenu === 'valuation_process' || currentMenu === 'fi_process'
                  ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30 font-semibold'
                  : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
              }`}
              title="Verification"
            >
              <div className="flex items-center gap-3 min-w-0">
                <ShieldCheck
                  className={`w-4 h-4 shrink-0 ${
                    currentMenu === 'valuation_process' || currentMenu === 'fi_process'
                      ? 'text-white'
                      : 'text-sky-400'
                  }`}
                />
                {!collapsed && <span className="truncate">Verification</span>}
              </div>
              {!collapsed && (
                <ChevronDown
                  className={`w-3.5 h-3.5 shrink-0 transition-transform ${
                    verificationGroupOpen ? 'rotate-180' : ''
                  }`}
                />
              )}
            </button>

            {!collapsed && verificationGroupOpen && (
              <div className="pl-4 pr-1 space-y-1 mt-1">
                {showValuationSubmenu && (
                  <button
                    id="nav-menu-valuation-process"
                    onClick={() => onSelectMenu('valuation_process')}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                      currentMenu === 'valuation_process'
                        ? 'bg-blue-700 text-white shadow-sm font-semibold border-l-2 border-blue-300'
                        : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                    }`}
                    title="Valuation Process"
                  >
                    <ClipboardCheck className="w-3.5 h-3.5 shrink-0 text-sky-400" />
                    <span>{isVendor ? 'Valuation Queue' : 'Valuation Process'}</span>
                  </button>
                )}

                {showFiSubmenu && (
                  <button
                    id="nav-menu-fi-process"
                    onClick={() => onSelectMenu('fi_process')}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                      currentMenu === 'fi_process'
                        ? 'bg-blue-700 text-white shadow-sm font-semibold border-l-2 border-blue-300'
                        : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                    }`}
                    title="Field Investigation (FI) Process"
                  >
                    <FileCheck2 className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
                    <span>{isVendor ? 'FI Mandates Queue' : 'FI Process'}</span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Menu 3: Billing & Invoicing Hub with Submenus */}
        {canBillingHub && (
          <div className="space-y-1">
            <button
              id="nav-menu-billing-hub"
              onClick={() => {
                const defaultVendorSubmenu = canGenerateInvoice ? 'UNBILLED' : 'INVOICES';
                if (collapsed) {
                  onSelectMenu('billing_hub', isVendor ? defaultVendorSubmenu : 'INVOICES');
                } else {
                  setBillingGroupOpen(!billingGroupOpen);
                  if (currentMenu !== 'billing_hub') {
                    onSelectMenu(
                      'billing_hub',
                      isVendor
                        ? currentBillingSubmenu === 'UNBILLED' && canGenerateInvoice
                          ? 'UNBILLED'
                          : canViewInvoices
                          ? 'INVOICES'
                          : defaultVendorSubmenu
                        : 'INVOICES'
                    );
                  }
                }
              }}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl font-medium text-sm transition-all cursor-pointer ${
                currentMenu === 'billing_hub'
                  ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/30 font-semibold'
                  : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
              }`}
              title="Billing & Invoices"
            >
              <div className="flex items-center gap-3">
                <Receipt
                  className={`w-4 h-4 shrink-0 ${
                    currentMenu === 'billing_hub' ? 'text-white' : 'text-emerald-400'
                  }`}
                />
                {!collapsed && <span>Billing &amp; Invoices</span>}
              </div>
              {!collapsed && (
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${
                    billingGroupOpen ? 'rotate-180' : ''
                  }`}
                />
              )}
            </button>

            {!collapsed && billingGroupOpen && (
              <div className="pl-4 pr-1 space-y-1 mt-1">
                {/* Agency login ONLY: Unbilled Cases (when Generate Invoice allowed) */}
                {isVendor && canGenerateInvoice && (
                  <button
                    id="nav-submenu-billing-unbilled"
                    onClick={() => onSelectMenu('billing_hub', 'UNBILLED')}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                      currentMenu === 'billing_hub' && currentBillingSubmenu === 'UNBILLED'
                        ? 'bg-emerald-700 text-white shadow-sm font-semibold border-l-2 border-emerald-300'
                        : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                    }`}
                    title="Unbilled Cases"
                  >
                    <Clock className="w-3.5 h-3.5 shrink-0 text-amber-400" />
                    <span>Unbilled Cases</span>
                  </button>
                )}

                {/* Invoices submenu */}
                {canViewInvoices && (
                  <button
                    id="nav-submenu-billing-invoices"
                    onClick={() => onSelectMenu('billing_hub', 'INVOICES')}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                      currentMenu === 'billing_hub' && currentBillingSubmenu === 'INVOICES'
                        ? 'bg-emerald-700 text-white shadow-sm font-semibold border-l-2 border-emerald-300'
                        : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                    }`}
                    title="Invoices"
                  >
                    <FileCheck2 className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
                    <span>Invoices</span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Menu 4: Agency Agreement Execution Workflow with Agency Agreements Submenu */}
        {canAgencyAgreements && (
          <div className="space-y-1">
            <button
              id="nav-menu-agency-agreements"
              onClick={() => {
                if (collapsed) {
                  onSelectMenu('agency_agreements', 'EXECUTION_WORKFLOW');
                } else {
                  setAgreementsGroupOpen(!agreementsGroupOpen);
                  if (currentMenu !== 'agency_agreements') {
                    onSelectMenu('agency_agreements', currentAgreementSubmenu || 'EXECUTION_WORKFLOW');
                  }
                }
              }}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl font-medium text-sm transition-all cursor-pointer ${
                currentMenu === 'agency_agreements'
                  ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30 font-semibold'
                  : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
              }`}
              title="Agency Agreements"
            >
              <div className="flex items-center gap-3 min-w-0">
                <FileSignature
                  className={`w-4 h-4 shrink-0 ${
                    currentMenu === 'agency_agreements' ? 'text-white' : 'text-blue-400'
                  }`}
                />
                {!collapsed && <span className="truncate">Agency Agreements</span>}
              </div>
              {!collapsed && (
                <ChevronDown
                  className={`w-3.5 h-3.5 shrink-0 transition-transform ${
                    agreementsGroupOpen ? 'rotate-180' : ''
                  }`}
                />
              )}
            </button>

            {!collapsed && agreementsGroupOpen && (
              <div className="pl-4 pr-1 space-y-1 mt-1">
                <button
                  id="nav-submenu-agreement-execution-workflow"
                  onClick={() => onSelectMenu('agency_agreements', 'EXECUTION_WORKFLOW')}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                    currentMenu === 'agency_agreements' && currentAgreementSubmenu === 'EXECUTION_WORKFLOW'
                      ? 'bg-blue-700 text-white shadow-sm font-semibold border-l-2 border-blue-300'
                      : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                  }`}
                  title="Empanelment, Renewal & Amendment Requests"
                >
                  <GitBranch className="w-3.5 h-3.5 shrink-0 text-sky-400" />
                  <span>Agreement Requests</span>
                </button>

                <button
                  id="nav-submenu-agency-agreements-register"
                  onClick={() => onSelectMenu('agency_agreements', 'AGREEMENTS_LIST')}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                    currentMenu === 'agency_agreements' && currentAgreementSubmenu === 'AGREEMENTS_LIST'
                      ? 'bg-blue-700 text-white shadow-sm font-semibold border-l-2 border-blue-300'
                      : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                  }`}
                  title="Active Agency Agreement Register"
                >
                  <FileSignature className="w-3.5 h-3.5 shrink-0 text-blue-300" />
                  <span>Agreement Register</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* Admin Section: UAM & System Masters */}
        {(showUamGroup || showMastersGroup) && (
          <div className="pt-2 mt-2 border-t border-slate-800/70 space-y-2">
            {/* SUBMENU GROUP 1: User Access Management (UAM) */}
            {showUamGroup && (
              <div>
                <div
                  onClick={() => !collapsed && setUamGroupOpen(!uamGroupOpen)}
                  className="px-3 py-1.5 flex items-center justify-between text-[10px] font-bold text-slate-400 uppercase tracking-wider cursor-pointer hover:text-slate-200 transition-colors"
                >
                  <span>{!collapsed ? 'User Access Management' : 'UAM'}</span>
                  {!collapsed && (
                    <ChevronDown className={`w-3.5 h-3.5 transition-transform ${uamGroupOpen ? 'rotate-180' : ''}`} />
                  )}
                </div>

                {(uamGroupOpen || collapsed) && (
                  <div className="space-y-1 mt-1">
                    {/* UAM Submenu: Bank Employees */}
                    {canEmployeeUam && (
                      <button
                        id="nav-submenu-employee-uam"
                        onClick={() => onSelectMenu('uam_management', 'EMPLOYEE_UAM')}
                        className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                          currentMenu === 'uam_management' && currentUamSubmenu === 'EMPLOYEE_UAM'
                            ? 'bg-blue-600 text-white shadow-sm font-semibold'
                            : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                        }`}
                        title="Bank Employees"
                      >
                        <Landmark className="w-4 h-4 shrink-0 text-blue-400" />
                        {!collapsed && <span>Bank Employees</span>}
                      </button>
                    )}

                    {/* UAM Submenu: Agency User Access */}
                    {canVendorUam && (
                      <button
                        id="nav-submenu-vendor-uam"
                        onClick={() => onSelectMenu('uam_management', 'VENDOR_UAM')}
                        className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                          currentMenu === 'uam_management' && currentUamSubmenu === 'VENDOR_UAM'
                            ? 'bg-purple-600 text-white shadow-sm font-semibold'
                            : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                        }`}
                        title="Agency User Access & ID Management"
                      >
                        <HardHat className="w-4 h-4 shrink-0 text-purple-400" />
                        {!collapsed && <span>Agency User Access</span>}
                      </button>
                    )}

                    {/* UAM Submenu: RBAC Matrix */}
                    {canEmployeeUam && (
                      <button
                        id="nav-submenu-rbac-matrix"
                        onClick={() => onSelectMenu('uam_management', 'RBAC_MATRIX')}
                        className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                          currentMenu === 'uam_management' && currentUamSubmenu === 'RBAC_MATRIX'
                            ? 'bg-indigo-600 text-white shadow-sm font-semibold'
                            : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                        }`}
                        title="RBAC Matrix"
                      >
                        <Users className="w-4 h-4 shrink-0 text-indigo-400" />
                        {!collapsed && <span>RBAC Matrix</span>}
                      </button>
                    )}

                    {/* UAM Submenu: Agency Records Purge */}
                    {canVendorUam && (
                      <button
                        id="nav-submenu-agency-record-purge"
                        onClick={() => onSelectMenu('uam_management', 'AGENCY_RECORD_PURGE')}
                        className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                          currentMenu === 'uam_management' && currentUamSubmenu === 'AGENCY_RECORD_PURGE'
                            ? 'bg-rose-600 text-white shadow-sm font-semibold'
                            : 'text-rose-300/80 hover:bg-rose-950/40 hover:text-rose-200'
                        }`}
                        title="Agency Records Purge"
                      >
                        <Trash2 className="w-4 h-4 shrink-0 text-rose-400" />
                        {!collapsed && <span>Agency Records Purge</span>}
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* SUBMENU GROUP 2: System Masters */}
            {showMastersGroup && (
              <div>
              <div
                onClick={() => !collapsed && setMastersGroupOpen(!mastersGroupOpen)}
                className="px-3 py-1 flex items-center justify-between text-[10px] font-bold text-teal-400 uppercase tracking-wider cursor-pointer hover:text-teal-300"
              >
                <span>{!collapsed ? 'System Masters' : 'Masters'}</span>
                {!collapsed && (
                  <ChevronDown className={`w-3.5 h-3.5 transition-transform ${mastersGroupOpen ? 'rotate-180' : ''}`} />
                )}
              </div>

              {(mastersGroupOpen || collapsed) && (
                <div className="space-y-1 mt-1">

                  {/* Master Submenu 1: Branch Master */}
                  <button
                    id="nav-submenu-branch-master"
                    onClick={() => onSelectMenu('uam_management', 'BRANCH_MASTER')}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                      currentMenu === 'uam_management' && currentUamSubmenu === 'BRANCH_MASTER'
                        ? 'bg-amber-600 text-white shadow-sm font-semibold'
                        : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                    }`}
                    title="Branch Master"
                  >
                    <Building2 className="w-4 h-4 shrink-0 text-amber-400" />
                    {!collapsed && <span>Branch Master</span>}
                  </button>

                  {/* Master Submenu 2: Region Master */}
                  <button
                    id="nav-submenu-region-master"
                    onClick={() => onSelectMenu('uam_management', 'REGION_MASTER')}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                      currentMenu === 'uam_management' && (currentUamSubmenu === 'REGION_MASTER' || currentUamSubmenu === 'GEO_MASTERS')
                        ? 'bg-indigo-600 text-white shadow-sm font-semibold'
                        : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                    }`}
                    title="Region Master"
                  >
                    <Layers className="w-4 h-4 shrink-0 text-indigo-400" />
                    {!collapsed && <span>Region Master</span>}
                  </button>

                  {/* Master Submenu 3: State Master */}
                  <button
                    id="nav-submenu-state-master"
                    onClick={() => onSelectMenu('uam_management', 'STATE_MASTER')}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                      currentMenu === 'uam_management' && currentUamSubmenu === 'STATE_MASTER'
                        ? 'bg-blue-600 text-white shadow-sm font-semibold'
                        : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                    }`}
                    title="State Master"
                  >
                    <Globe className="w-4 h-4 shrink-0 text-blue-400" />
                    {!collapsed && <span>State Master</span>}
                  </button>

                  {/* Master Submenu 4: City Master */}
                  <button
                    id="nav-submenu-city-master"
                    onClick={() => onSelectMenu('uam_management', 'CITY_MASTER')}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                      currentMenu === 'uam_management' && currentUamSubmenu === 'CITY_MASTER'
                        ? 'bg-teal-600 text-white shadow-sm font-semibold'
                        : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                    }`}
                    title="City Master"
                  >
                    <Building className="w-4 h-4 shrink-0 text-teal-400" />
                    {!collapsed && <span>City Master</span>}
                  </button>

                  {/* Master Submenu: Agency Type Master */}
                  <button
                    id="nav-submenu-agency-type-master"
                    onClick={() => onSelectMenu('uam_management', 'AGENCY_TYPE_MASTER')}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                      currentMenu === 'uam_management' && currentUamSubmenu === 'AGENCY_TYPE_MASTER'
                        ? 'bg-purple-600 text-white shadow-sm font-semibold'
                        : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                    }`}
                    title="Agency Type Master"
                  >
                    <Briefcase className="w-4 h-4 shrink-0 text-purple-400" />
                    {!collapsed && <span>Agency Type Master</span>}
                  </button>

                  {/* Master Submenu: Service Tier Category Master */}
                  <button
                    id="nav-submenu-service-tier-master"
                    onClick={() => onSelectMenu('uam_management', 'SERVICE_TIER_MASTER')}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                      currentMenu === 'uam_management' && currentUamSubmenu === 'SERVICE_TIER_MASTER'
                        ? 'bg-indigo-600 text-white shadow-sm font-semibold'
                        : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                    }`}
                    title="Service Tier Master"
                  >
                    <Layers className="w-4 h-4 shrink-0 text-indigo-400" />
                    {!collapsed && <span>Service Tier Master</span>}
                  </button>

                  {/* Master Submenu: Extra Charges & Surcharges Master */}
                  <button
                    id="nav-submenu-extra-charge-master"
                    onClick={() => onSelectMenu('uam_management', 'EXTRA_CHARGE_MASTER')}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                      currentMenu === 'uam_management' && currentUamSubmenu === 'EXTRA_CHARGE_MASTER'
                        ? 'bg-rose-600 text-white shadow-sm font-semibold'
                        : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                    }`}
                    title="Extra Charges Master"
                  >
                    <Coins className="w-4 h-4 shrink-0 text-rose-400" />
                    {!collapsed && <span>Extra Charges Master</span>}
                  </button>

                  {/* Master Submenu: Initiation Code Master (New, Subsequent, Desktop) */}
                  <button
                    id="nav-submenu-initiation-code-master"
                    onClick={() => onSelectMenu('uam_management', 'INITIATION_CODE_MASTER')}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                      currentMenu === 'uam_management' && currentUamSubmenu === 'INITIATION_CODE_MASTER'
                        ? 'bg-indigo-600 text-white shadow-sm font-semibold'
                        : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                    }`}
                    title="Initiation Code Master"
                  >
                    <Radio className="w-4 h-4 shrink-0 text-indigo-400" />
                    {!collapsed && <span>Initiation Code Master</span>}
                  </button>

                  {/* Master Submenu: Verification APIs Master */}
                  <button
                    id="nav-submenu-agreement-verification-apis"
                    onClick={() => onSelectMenu('uam_management', 'AGREEMENT_VERIFICATION_APIS')}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                      currentMenu === 'uam_management' && currentUamSubmenu === 'AGREEMENT_VERIFICATION_APIS'
                        ? 'bg-teal-600 text-white shadow-sm font-semibold'
                        : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                    }`}
                    title="Verification APIs Master"
                  >
                    <Plug className="w-4 h-4 shrink-0 text-teal-400" />
                    {!collapsed && <span>Verification APIs</span>}
                  </button>

                  {/* Master Submenu: Document Checklist Master */}
                  <button
                    id="nav-submenu-agreement-doc-checklist"
                    onClick={() => onSelectMenu('uam_management', 'AGREEMENT_DOC_CHECKLIST')}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                      currentMenu === 'uam_management' && currentUamSubmenu === 'AGREEMENT_DOC_CHECKLIST'
                        ? 'bg-blue-600 text-white shadow-sm font-semibold'
                        : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                    }`}
                    title="Document Checklist Master"
                  >
                    <ClipboardCheck className="w-4 h-4 shrink-0 text-blue-400" />
                    {!collapsed && <span>Document Checklist</span>}
                  </button>

                  {/* Master Submenu: Agreement Templates Master */}
                  <button
                    id="nav-submenu-agreement-templates"
                    onClick={() => onSelectMenu('uam_management', 'AGREEMENT_TEMPLATES')}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                      currentMenu === 'uam_management' && currentUamSubmenu === 'AGREEMENT_TEMPLATES'
                        ? 'bg-purple-600 text-white shadow-sm font-semibold'
                        : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                    }`}
                    title="Agreement Templates Master"
                  >
                    <FileSignature className="w-4 h-4 shrink-0 text-purple-400" />
                    {!collapsed && <span>Agreement Templates</span>}
                  </button>

                  {/* Master Submenu 2: SLA & TAT Rules Master */}
                  <button
                    id="nav-submenu-sla-rules"
                    onClick={() => onSelectMenu('uam_management', 'SLA_RULES')}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                      currentMenu === 'uam_management' && currentUamSubmenu === 'SLA_RULES'
                        ? 'bg-emerald-600 text-white shadow-sm font-semibold'
                        : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                    }`}
                    title="SLA & TAT Master"
                  >
                    <Clock className="w-4 h-4 shrink-0 text-emerald-400" />
                    {!collapsed && <span>SLA & TAT Master</span>}
                  </button>

                  {/* Master Submenu 3: Reason Codes Master */}
                  <button
                    id="nav-submenu-reason-codes"
                    onClick={() => onSelectMenu('uam_management', 'REASON_CODES')}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                      currentMenu === 'uam_management' && currentUamSubmenu === 'REASON_CODES'
                        ? 'bg-rose-600 text-white shadow-sm font-semibold'
                        : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                    }`}
                    title="Reason Codes Master"
                  >
                    <FileText className="w-4 h-4 shrink-0 text-rose-400" />
                    {!collapsed && <span>Reason Codes Master</span>}
                  </button>

                  {/* Master Submenu 4: LOS Source Systems Master */}
                  <button
                    id="nav-submenu-los-systems"
                    onClick={() => onSelectMenu('uam_management', 'LOS_SYSTEMS')}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                      currentMenu === 'uam_management' && currentUamSubmenu === 'LOS_SYSTEMS'
                        ? 'bg-cyan-600 text-white shadow-sm font-semibold'
                        : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                    }`}
                    title="Source LOS Systems"
                  >
                    <Radio className="w-4 h-4 shrink-0 text-cyan-400" />
                    {!collapsed && <span>Source LOS Systems</span>}
                  </button>

                  {/* Master Submenu 5: Security Audit Trail */}
                  <button
                    id="nav-submenu-audit-logs"
                    onClick={() => onSelectMenu('uam_management', 'AUDIT_LOGS')}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                      currentMenu === 'uam_management' && currentUamSubmenu === 'AUDIT_LOGS'
                        ? 'bg-slate-700 text-white shadow-sm font-semibold'
                        : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                    }`}
                    title="Security Audit Logs"
                  >
                    <FileCheck2 className="w-4 h-4 shrink-0 text-slate-400" />
                    {!collapsed && <span>Security Audit Logs</span>}
                  </button>
                </div>
              )}
            </div>
            )}
          </div>
        )}
        {/* System Workflow Manual & Guide Button */}
        {onOpenWorkflowManual && (
          <div className="pt-2 mt-2 border-t border-slate-800/70">
            <button
              id="sidebar-workflow-manual-btn"
              onClick={onOpenWorkflowManual}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-blue-300 hover:text-white hover:bg-blue-900/30 border border-blue-800/40 transition-all cursor-pointer"
              title="Open System Workflow Manual & Architectural Guide"
            >
              <BookOpen className="w-3.5 h-3.5 shrink-0 text-blue-400" />
              {!collapsed && <span>Workflow Manual</span>}
            </button>
          </div>
        )}
      </div>

      {/* Footer Info */}
      <div className="p-3 border-t border-slate-800/80 shrink-0">
        <div className="bg-slate-900/60 rounded-xl p-3 border border-slate-800/60">
          <div className="flex items-center gap-2.5">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0 ${
              isVendor ? 'bg-purple-600' : 'bg-blue-600'
            }`}>
              {currentUser?.avatarInitials || 'US'}
            </div>
            {!collapsed && (
              <div className="overflow-hidden">
                <div className="text-xs font-semibold text-slate-200 truncate">
                  {currentUser?.name || 'User Profile'}
                </div>
                <div className="text-[10px] text-slate-400 truncate">
                  {currentUser?.designation || currentUser?.role}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
};


