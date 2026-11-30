import React, { useState, useMemo } from 'react';
import {
  Building2,
  ShieldCheck,
  Lock,
  Mail,
  UserCheck,
  Briefcase,
  ArrowRight,
  Landmark,
  HardHat,
  ChevronRight,
  ShieldAlert,
  Eye,
  EyeOff,
  RefreshCw,
  Fingerprint,
  CheckCircle2,
  Search,
  Users,
  MapPin,
  Check,
  Clock,
  Scale,
} from 'lucide-react';
import {
  UserProfile,
  UserRole,
  ParentVendor,
  VendorChildAccount,
  BankEmployee,
  BankBranch,
} from '../../types';
import { DEMO_USERS, BANK_BRANCHES, INITIAL_EMPANELLED_VENDORS, INITIAL_BANK_EMPLOYEES } from '../../data/mockData';

interface LoginViewProps {
  onLogin: (user: UserProfile) => void;
  vendors?: ParentVendor[];
  employees?: BankEmployee[];
  branches?: BankBranch[];
}

export const LoginView: React.FC<LoginViewProps> = ({
  onLogin,
  vendors = [],
  employees = [],
  branches = BANK_BRANCHES,
}) => {
  const [activeTab, setActiveTab] = useState<'vendor_portal' | 'enterprise_sso' | 'quick_personas'>('vendor_portal');

  // Agency / Valuer Login State
  const [vendorEmail, setVendorEmail] = useState(
    vendors[0]?.primaryEmail || ''
  );
  const [vendorPassword, setVendorPassword] = useState('Valuer#2026@Pass');
  const [showVendorPassword, setShowVendorPassword] = useState(false);

  // Bank SSO Form State
  const activeBranches = useMemo(
    () => (branches || []).filter((b) => (b.status ?? 'ACTIVE') === 'ACTIVE'),
    [branches]
  );

  const [bankEmployeeId, setBankEmployeeId] = useState('EMP-BNK-1045');
  const [bankEmail, setBankEmail] = useState('anand.murthy@mybank.in');
  const [bankPassword, setBankPassword] = useState('MyBank#2026@Secure');
  const [bankRole, setBankRole] = useState<UserRole>('BRANCH_OPS');
  const [selectedBranch, setSelectedBranch] = useState(
    activeBranches[0]?.branchCode || branches[0]?.branchCode || 'BLR-HSR'
  );
  const [showPassword, setShowPassword] = useState(false);
  const [mfaStep, setMfaStep] = useState(false);
  const [otpCode, setOtpCode] = useState('');

  // Keep selected branch on active branch
  React.useEffect(() => {
    if (activeBranches.length > 0 && !activeBranches.some((b) => b.branchCode === selectedBranch)) {
      setSelectedBranch(activeBranches[0].branchCode);
    }
  }, [activeBranches, selectedBranch]);

  // Persona Search & Filter State
  const [personaSearch, setPersonaSearch] = useState('');
  const [personaFilter, setPersonaFilter] = useState<'ALL' | 'BANK' | 'VENDOR'>('ALL');

  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Derive all active and suspended users dynamically from live state
  const dynamicPersonas = useMemo(() => {
    const list: (UserProfile & { status?: string; corporateCin?: string })[] = [];

    // 1. Add Bank Employees (live from database/state)
    employees.forEach((emp) => {
      const primaryBranchCode = emp.assignedBranchCodes?.[0] || 'BLR-HSR';
      const branchObj = branches.find(
        (b) =>
          b.branchCode === primaryBranchCode ||
          b.branchName.toLowerCase().includes(primaryBranchCode.toLowerCase())
      );

      list.push({
        id: `USR-${emp.employeeId}`,
        employeeId: emp.employeeId,
        name: emp.name,
        email: emp.email,
        role: emp.role,
        userType: 'BANK_USER',
        designation: emp.designation,
        department: emp.department,
        branchCode: primaryBranchCode,
        branchName: branchObj ? branchObj.branchName : 'Bengaluru - HSR Layout',
        assignedBranchCodes: emp.assignedBranchCodes,
        avatarInitials: emp.name
          .split(' ')
          .map((n) => n[0])
          .join('')
          .slice(0, 2)
          .toUpperCase(),
        phone: emp.mobile,
        permissions: emp.permissions,
        status: emp.status,
        mfaVerified: true,
      });
    });

    // 2. Add Vendor Agencies & Field Valuers (live from database/state)
    vendors.forEach((pv) => {
      // Parent Admin
      list.push({
        id: `USR-VEND-${pv.parentVendorId}`,
        name: pv.contactPerson || pv.agencyName,
        email: pv.primaryEmail,
        role: 'VENDOR_PARENT_ADMIN',
        userType: 'VENDOR_USER',
        designation: 'Agency Principal / Admin',
        parentVendorId: pv.parentVendorId,
        agencyName: pv.agencyName,
        agreementId: pv.agreementId,
        agreementStatus: pv.agreementStatus,
        corporateCin: pv.corporateCin,
        avatarInitials: (pv.agencyName || 'AG').slice(0, 2).toUpperCase(),
        phone: pv.primaryPhone,
        status: pv.status,
        mfaVerified: true,
      });

      // Child Accounts / Valuers
      (pv.childAccounts || []).forEach((ch) => {
        list.push({
          id: `USR-VEND-${ch.childId}`,
          name: ch.valuerName,
          email: ch.email,
          role: 'VENDOR_FIELD_VALUER',
          userType: 'VENDOR_USER',
          designation: ch.designation || 'Registered Valuer',
          parentVendorId: pv.parentVendorId,
          vendorChildId: ch.childId,
          agencyName: pv.agencyName,
          agreementId: ch.agreementId || pv.agreementId,
          agreementStatus: ch.agreementStatus || pv.agreementStatus,
          branchCode: ch.mappedBranchCode,
          branchName: ch.mappedBranchName,
          avatarInitials: (ch.valuerName || 'VA')
            .split(' ')
            .filter(Boolean)
            .map((n) => n[0])
            .join('')
            .slice(0, 2)
            .toUpperCase(),
          phone: ch.phone,
          status: ch.status,
          mfaVerified: true,
        });
      });
    });

    return list;
  }, [employees, vendors, branches]);

  // Filtered Personas for 1-Click quick switch
  const filteredPersonas = useMemo(() => {
    const q = personaSearch.trim().toLowerCase();
    return dynamicPersonas.filter((p) => {
      if (personaFilter === 'BANK' && p.userType !== 'BANK_USER') return false;
      if (personaFilter === 'VENDOR' && p.userType !== 'VENDOR_USER') return false;

      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.email.toLowerCase().includes(q) ||
        (p.employeeId && p.employeeId.toLowerCase().includes(q)) ||
        (p.role && p.role.toLowerCase().includes(q)) ||
        (p.designation && p.designation.toLowerCase().includes(q)) ||
        (p.agencyName && p.agencyName.toLowerCase().includes(q)) ||
        (p.branchName && p.branchName.toLowerCase().includes(q)) ||
        (p.branchCode && p.branchCode.toLowerCase().includes(q))
      );
    });
  }, [dynamicPersonas, personaSearch, personaFilter]);

  // Handle Simplified Vendor Portal Submission
  const handleVendorSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setIsAuthenticating(true);

    setTimeout(() => {
      setIsAuthenticating(false);
      const cleanEmail = vendorEmail.trim().toLowerCase();

      // Find matching vendor hierarchy in live vendor master
      let matchedParent: ParentVendor | undefined;
      let matchedChild: VendorChildAccount | undefined;

      for (const pVendor of vendors) {
        if (
          pVendor.primaryEmail?.toLowerCase() === cleanEmail ||
          pVendor.contactPerson?.toLowerCase().includes(cleanEmail.split('@')[0])
        ) {
          matchedParent = pVendor;
          break;
        }
        const foundChild = (pVendor.childAccounts || []).find(
          (c) => (c.email || '').toLowerCase() === cleanEmail
        );
        if (foundChild) {
          matchedParent = pVendor;
          matchedChild = foundChild;
          break;
        }
      }

      // Check Suspension
      if (matchedParent && matchedParent.status === 'SUSPENDED') {
        setAuthError(
          `Access Revoked: ${matchedParent.agencyName} (${matchedParent.parentVendorId}) has been suspended by Bank Administration.`
        );
        return;
      }

      if (matchedChild && matchedChild.status === 'SUSPENDED') {
        setAuthError(
          `Access Revoked: The valuer account for ${matchedChild.valuerName} (${matchedChild.childId}) has been suspended.`
        );
        return;
      }

      if (matchedChild && matchedParent) {
        onLogin({
          id: `USR-VEND-${matchedChild.childId}`,
          name: matchedChild.valuerName,
          email: matchedChild.email,
          role: 'VENDOR_FIELD_VALUER',
          userType: 'VENDOR_USER',
          designation: matchedChild.designation || 'Registered Valuer',
          parentVendorId: matchedParent.parentVendorId,
          vendorChildId: matchedChild.childId,
          agencyName: matchedParent.agencyName,
          agreementId: matchedChild.agreementId || matchedParent.agreementId,
          agreementStatus: matchedChild.agreementStatus || matchedParent.agreementStatus,
          branchCode: matchedChild.mappedBranchCode,
          branchName: matchedChild.mappedBranchName,
          avatarInitials: matchedChild.valuerName
            .split(' ')
            .map((n) => n[0])
            .join('')
            .slice(0, 2)
            .toUpperCase(),
          phone: matchedChild.phone,
          mfaVerified: true,
        });
      } else if (matchedParent) {
        onLogin({
          id: `USR-VEND-${matchedParent.parentVendorId}`,
          name: matchedParent.contactPerson || matchedParent.agencyName,
          email: matchedParent.primaryEmail,
          role: 'VENDOR_PARENT_ADMIN',
          userType: 'VENDOR_USER',
          designation: 'Agency Principal',
          parentVendorId: matchedParent.parentVendorId,
          agencyName: matchedParent.agencyName,
          agreementId: matchedParent.agreementId,
          agreementStatus: matchedParent.agreementStatus,
          avatarInitials: (matchedParent.agencyName || 'AG').slice(0, 2).toUpperCase(),
          phone: matchedParent.primaryPhone,
          mfaVerified: true,
        });
      } else {
        setAuthError(
          `Access Denied: No active empanelled agency or valuer found with credentials "${vendorEmail}". This agency may have been removed, deregistered, or purged by Bank Administration.`
        );
      }
    }, 350);
  };

  // Handle Bank SSO Submission
  const handleBankSsoSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (!mfaStep) {
      setIsAuthenticating(true);
      setTimeout(() => {
        setIsAuthenticating(false);
        setMfaStep(true);
        setOtpCode('839201');
      }, 300);
      return;
    }

    const cleanEmail = (bankEmail || '').trim().toLowerCase();
    const cleanEmpId = (bankEmployeeId || '').trim().toUpperCase();

    // Look up in live bank employees list first
    const matchedEmployee = employees.find(
      (emp) =>
        (emp.email && emp.email.toLowerCase() === cleanEmail) ||
        (emp.employeeId && emp.employeeId.toUpperCase() === cleanEmpId) ||
        (emp.name && emp.name.toLowerCase() === cleanEmail.split('@')[0])
    );

    if (matchedEmployee) {
      if (matchedEmployee.status === 'SUSPENDED' || matchedEmployee.status === 'INACTIVE') {
        setAuthError(
          `Access Denied: Account for ${matchedEmployee.name} (${matchedEmployee.employeeId}) is currently ${matchedEmployee.status}. Contact Bank Admin.`
        );
        setMfaStep(false);
        return;
      }

      const isSelectedActive = activeBranches.some((b) => b.branchCode === selectedBranch);
      const fallbackActiveBranch = isSelectedActive ? selectedBranch : (activeBranches[0]?.branchCode || 'BLR-HSR');
      const rawBranch = matchedEmployee.assignedBranchCodes?.[0] || fallbackActiveBranch;
      const isRawActive = activeBranches.some((b) => b.branchCode === rawBranch);
      const primaryBranch = isRawActive ? rawBranch : fallbackActiveBranch;
      const branchObj = activeBranches.find(
        (b) => b.branchCode === primaryBranch || b.branchName.toLowerCase().includes(primaryBranch.toLowerCase())
      );

      onLogin({
        id: `USR-${matchedEmployee.employeeId}`,
        employeeId: matchedEmployee.employeeId,
        name: matchedEmployee.name,
        email: matchedEmployee.email,
        role: matchedEmployee.role,
        userType: 'BANK_USER',
        designation: matchedEmployee.designation,
        department: matchedEmployee.department,
        branchCode: primaryBranch,
        branchName: branchObj ? branchObj.branchName : 'Bengaluru - HSR Layout',
        assignedBranchCodes: matchedEmployee.assignedBranchCodes,
        avatarInitials: matchedEmployee.name
          .split(' ')
          .map((n) => n[0])
          .join('')
          .slice(0, 2)
          .toUpperCase(),
        phone: matchedEmployee.mobile,
        permissions: matchedEmployee.permissions,
        mfaVerified: true,
      });
      return;
    }

    // Fallback matching in DEMO_USERS
    const matchedDemo = DEMO_USERS.find(
      (u) =>
        u.userType === 'BANK_USER' &&
        ((u.email || '').toLowerCase() === cleanEmail ||
          u.employeeId === bankEmployeeId ||
          u.role === bankRole)
    );

    if (matchedDemo) {
      onLogin(matchedDemo);
    } else {
      const branchObj = branches.find((b) => b.branchCode === selectedBranch);
      onLogin({
        id: `USR-CUSTOM-${Date.now()}`,
        employeeId: bankEmployeeId || 'EMP-BNK-9999',
        name: bankEmail.split('@')[0].replace('.', ' ').toUpperCase(),
        email: bankEmail,
        role: bankRole,
        userType: 'BANK_USER',
        designation: bankRole === 'BANK_ADMIN' ? 'Bank Administrator' : 'Branch Operations Officer',
        branchCode: selectedBranch,
        branchName: branchObj?.branchName || 'Bengaluru - Rajajinagar',
        assignedBranchCodes: [selectedBranch],
        avatarInitials: 'BO',
        permissions: {
          dashboard: true,
          valuationProcess: true,
          createRequest: true,
          approveValuation: bankRole === 'CREDIT_RISK_MANAGER' || bankRole === 'BANK_ADMIN',
          documentCentre: true,
          queryWorkspace: true,
          exceptionWorkspace: bankRole !== 'BRANCH_OPS',
          auditTrail: true,
          vendorUamManagement: bankRole === 'BANK_ADMIN',
          employeeUamManagement: bankRole === 'BANK_ADMIN',
          mastersConfiguration: bankRole === 'BANK_ADMIN',
        },
        mfaVerified: true,
      });
    }
  };

  // Helper when user selects an employee from the dropdown
  const handleSelectStaffEmployee = (empId: string) => {
    const emp = employees.find((e) => e.employeeId === empId);
    if (!emp) return;
    setBankEmployeeId(emp.employeeId);
    setBankEmail(emp.email);
    setBankRole(emp.role);
    if (emp.assignedBranchCodes && emp.assignedBranchCodes.length > 0) {
      const activeTarget = emp.assignedBranchCodes.find((bc) =>
        activeBranches.some((b) => b.branchCode === bc)
      );
      if (activeTarget) {
        setSelectedBranch(activeTarget);
      } else if (activeBranches.length > 0) {
        setSelectedBranch(activeBranches[0].branchCode);
      }
    }
  };

  // Helper when user selects a vendor from the dropdown
  const handleSelectAgency = (email: string) => {
    setVendorEmail(email);
    // Find vendor for password preview
    if (email.includes('knight')) setVendorPassword('KnightFrank#Val26');
    else if (email.includes('cbre')) setVendorPassword('CBRE#Val2026');
    else if (email.includes('apex')) setVendorPassword('Apex#Valuer2026');
    else if (email.includes('jll')) setVendorPassword('JLL#India2026');
    else setVendorPassword('ValuerSecure#2026');
    setAuthError(null);
  };

  return (
    <div className="relative min-h-screen bg-slate-950 overflow-hidden flex flex-col justify-between text-slate-800 font-sans selection:bg-blue-600 selection:text-white">
      {/* PROFESSIONAL HIGH-TECH ANIMATED BACKGROUND ELEMENTS */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-0">
        {/* Animated dynamic grid matrices */}
        <div className="absolute inset-0 login-grid-bg opacity-40" />
        <div className="absolute inset-0 login-grid-dark opacity-45" />

        {/* Ambient Shifting Aurora Mesh */}
        <div className="absolute top-1/3 left-1/4 w-[42rem] h-[42rem] rounded-full bg-gradient-to-tr from-blue-700/20 via-indigo-600/15 to-purple-600/20 blur-3xl animate-aurora" />

        {/* Ambient Floating Glowing Orbs */}
        <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full bg-blue-600/30 blur-3xl animate-float-slow" />
        <div className="absolute top-1/4 -right-32 w-[32rem] h-[32rem] rounded-full bg-indigo-600/25 blur-3xl animate-float-reverse" />
        <div className="absolute -bottom-32 left-1/4 w-[34rem] h-[34rem] rounded-full bg-purple-600/22 blur-3xl animate-pulse-glow" />
        <div className="absolute top-1/2 left-1/3 w-80 h-80 rounded-full bg-cyan-500/15 blur-3xl animate-float-slow" />

        {/* Luminous diagonal light beam sweep */}
        <div className="absolute -inset-x-full top-0 h-full w-[200%] bg-gradient-to-r from-transparent via-blue-500/5 to-transparent pointer-events-none animate-light-beam" />

        {/* Subtle radial vignette */}
        <div className="absolute inset-0 bg-radial from-transparent via-slate-950/40 to-slate-950/85" />
      </div>

      {/* 1. TOP HEADER */}
      <header className="relative z-10 w-full px-6 py-3.5 bg-slate-900/80 backdrop-blur-md border-b border-slate-800 shadow-sm">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-blue-600 flex items-center justify-center text-white font-bold shadow-md shadow-blue-500/20">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <span className="font-bold text-base text-white tracking-tight">Valuation Hub</span>
              <p className="text-[11px] text-slate-400">Bank Collateral Valuation & Agency Gateway</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2 text-xs font-semibold text-slate-300 bg-slate-800/80 px-2.5 py-1 rounded-md border border-slate-700">
              <Users className="w-3.5 h-3.5 text-blue-400" />
              <span>{employees.length} Staff • {vendors.length} Agencies</span>
            </div>
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400 bg-emerald-950/60 px-2.5 py-1 rounded-md border border-emerald-800/70">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Enterprise Ready</span>
            </div>
          </div>
        </div>
      </header>

      {/* 2. MAIN CONTAINER */}
      <main className="relative z-10 flex-1 max-w-5xl w-full mx-auto px-4 py-8 flex flex-col items-center justify-center">
        {/* Title */}
        <div className="text-center mb-6">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">Sign In to Valuation Portal</h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-md mx-auto">
            Secure gateway for collateral assessments, site inspection records, and bank valuations
          </p>
        </div>

        {/* Tab Selection */}
        <div className="flex items-center bg-slate-900/90 border border-slate-800 p-1 rounded-xl mb-6 text-xs font-semibold shadow-xl backdrop-blur-md">
          <button
            id="tab-agency-login"
            onClick={() => {
              setActiveTab('vendor_portal');
              setMfaStep(false);
              setAuthError(null);
            }}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg transition-all cursor-pointer ${
              activeTab === 'vendor_portal'
                ? 'bg-purple-600 text-white shadow-md font-bold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <HardHat className="w-4 h-4" />
            <span>Agency / Valuer Login</span>
          </button>

          <button
            id="tab-bank-sso"
            onClick={() => {
              setActiveTab('enterprise_sso');
              setMfaStep(false);
              setAuthError(null);
            }}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg transition-all cursor-pointer ${
              activeTab === 'enterprise_sso'
                ? 'bg-blue-600 text-white shadow-md font-bold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Landmark className="w-4 h-4" />
            <span>Bank Staff SSO</span>
          </button>

          <button
            id="tab-quick-personas"
            onClick={() => {
              setActiveTab('quick_personas');
              setMfaStep(false);
              setAuthError(null);
            }}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg transition-all cursor-pointer ${
              activeTab === 'quick_personas'
                ? 'bg-emerald-600 text-white shadow-md font-bold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <UserCheck className="w-4 h-4" />
            <span>1-Click Switch ({dynamicPersonas.length})</span>
          </button>
        </div>

        {/* TAB 1: AGENCY / VALUER LOGIN */}
        {activeTab === 'vendor_portal' && (
          <div className="w-full max-w-lg bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
            <div className="flex items-center justify-between pb-3.5 mb-4 border-b border-slate-100">
              <div>
                <h2 className="font-bold text-base text-slate-900">Agency & Valuer Access</h2>
                <p className="text-xs text-slate-500 mt-0.5">Empanelled Valuers & Agency Administrators</p>
              </div>
              <div className="p-2.5 rounded-xl bg-purple-50 text-purple-600">
                <HardHat className="w-5 h-5" />
              </div>
            </div>

            {authError && (
              <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2">
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <strong className="block font-semibold">Access Error</strong>
                  <span>{authError}</span>
                </div>
              </div>
            )}

            {vendors.length === 0 ? (
              <div className="mb-4 bg-amber-50 border border-amber-200 rounded-xl p-3.5 flex items-start gap-2.5 text-xs text-amber-900">
                <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">No Active Empanelled Valuation Agencies</p>
                  <p className="text-amber-800 mt-0.5 leading-relaxed">
                    All agency empanelment records have been purged or deleted from the bank directory. Login with deleted Agency IDs is strictly prohibited. Please sign in via Bank Enterprise SSO to empanel new agencies in UAM.
                  </p>
                </div>
              </div>
            ) : (
              /* Quick Vendor Select Bar */
              <div className="mb-4 bg-slate-50 border border-slate-200 rounded-xl p-3">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
                    <HardHat className="w-3.5 h-3.5 text-purple-600" />
                    <span>Empanelled Valuation Agency Directory</span>
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-100 text-purple-800 border border-purple-200">
                    {vendors.length} Active Agencies
                  </span>
                </div>
                <select
                  id="select-quick-vendor"
                  onChange={(e) => {
                    if (e.target.value) handleSelectAgency(e.target.value);
                  }}
                  className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-hidden cursor-pointer"
                >
                  <option value="">-- Choose Agency / Field Valuer --</option>
                  {vendors
                    .filter((pv, idx, arr) => arr.findIndex((x) => x.parentVendorId === pv.parentVendorId) === idx)
                    .map((pv, pvIdx) => (
                    <optgroup key={`${pv.parentVendorId}-${pvIdx}`} label={`${pv.agencyName} (${pv.parentVendorId})`}>
                      <option value={pv.primaryEmail}>
                        {pv.contactPerson || pv.agencyName} (Principal Admin) - {pv.primaryEmail}
                      </option>
                      {(pv.childAccounts || []).map((ch) => (
                        <option key={ch.childId} value={ch.email}>
                          ↳ {ch.valuerName} ({ch.mappedBranchName || ch.mappedBranchCode}) - {ch.email}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>
            )}

            <form onSubmit={handleVendorSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Registered Agency Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    id="input-agency-email"
                    type="email"
                    value={vendorEmail}
                    onChange={(e) => setVendorEmail(e.target.value)}
                    required
                    placeholder="valuer@agency.in"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-9 pr-3 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-hidden focus:border-purple-500 font-medium"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    id="input-agency-password"
                    type={showVendorPassword ? 'text' : 'password'}
                    value={vendorPassword}
                    onChange={(e) => setVendorPassword(e.target.value)}
                    required
                    placeholder="Enter password"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-9 pr-10 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-hidden focus:border-purple-500 font-medium"
                  />
                  <button
                    type="button"
                    onClick={() => setShowVendorPassword(!showVendorPassword)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 p-0.5"
                  >
                    {showVendorPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <button
                id="btn-sign-in-agency"
                type="submit"
                disabled={isAuthenticating}
                className="w-full bg-purple-600 hover:bg-purple-700 text-white font-semibold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-2 shadow-xs transition-colors cursor-pointer mt-1"
              >
                {isAuthenticating ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Signing in...</span>
                  </>
                ) : (
                  <>
                    <span>Sign In to Valuer Portal</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            </form>
          </div>
        )}

        {/* TAB 2: BANK SSO */}
        {activeTab === 'enterprise_sso' && (
          <div className="w-full max-w-lg bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
            <div className="flex items-center justify-between pb-3.5 mb-4 border-b border-slate-100">
              <div>
                <h2 className="font-bold text-base text-slate-900">Bank Staff Login (SSO)</h2>
                <p className="text-xs text-slate-500 mt-0.5">Branch Ops, Credit Approvers & Bank Administrators</p>
              </div>
              <div className="p-2.5 rounded-xl bg-blue-50 text-blue-600">
                <Landmark className="w-5 h-5" />
              </div>
            </div>

            {authError && (
              <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2">
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <strong className="block font-semibold">Authentication Error</strong>
                  <span>{authError}</span>
                </div>
              </div>
            )}

            {!mfaStep ? (
              <form onSubmit={handleBankSsoSubmit} className="space-y-3.5">
                {/* Dynamic Staff Quick Select Dropdown */}
                <div className="bg-blue-50/60 border border-blue-200 rounded-xl p-3">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-bold text-blue-950 flex items-center gap-1.5">
                      <Landmark className="w-3.5 h-3.5 text-blue-600" />
                      <span>Bank Staff Directory & SSO Profile</span>
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 border border-blue-200">
                      {employees.length} Authorized Staff
                    </span>
                  </div>
                  <select
                    id="select-quick-staff"
                    value={bankEmployeeId}
                    onChange={(e) => handleSelectStaffEmployee(e.target.value)}
                    className="w-full bg-white border border-blue-200 rounded-lg px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-hidden cursor-pointer"
                  >
                    {employees.map((emp) => (
                      <option key={emp.employeeId} value={emp.employeeId}>
                        {emp.name} ({emp.employeeId}) • {emp.role.replace(/_/g, ' ')} • {emp.status}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Employee ID
                    </label>
                    <input
                      id="input-bank-employee-id"
                      type="text"
                      value={bankEmployeeId}
                      onChange={(e) => setBankEmployeeId(e.target.value)}
                      required
                      placeholder="EMP-BNK-1045"
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 font-mono font-medium focus:outline-hidden focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Assigned Role
                    </label>
                    <select
                      id="select-bank-role"
                      value={bankRole}
                      onChange={(e) => setBankRole(e.target.value as UserRole)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2 text-xs text-slate-800 focus:outline-hidden font-medium"
                    >
                      <option value="BRANCH_OPS">Branch Ops</option>
                      <option value="CREDIT_RISK_MANAGER">Credit Approver</option>
                      <option value="BANK_ADMIN">Bank Admin</option>
                      <option value="VIEW_ONLY">View Only</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Corporate Email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      id="input-bank-email"
                      type="email"
                      value={bankEmail}
                      onChange={(e) => setBankEmail(e.target.value)}
                      required
                      placeholder="name@mybank.in"
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-9 pr-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:outline-hidden focus:border-blue-500 font-medium"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Operating Branch Scope
                  </label>
                  <select
                    id="select-bank-branch"
                    value={selectedBranch}
                    onChange={(e) => setSelectedBranch(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-800 focus:outline-hidden font-medium cursor-pointer"
                  >
                    {activeBranches.map((b) => (
                      <option key={b.branchCode} value={b.branchCode}>
                        {b.branchName} ({b.branchCode})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      id="input-bank-password"
                      type={showPassword ? 'text' : 'password'}
                      value={bankPassword}
                      onChange={(e) => setBankPassword(e.target.value)}
                      required
                      placeholder="Enter password"
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-9 pr-10 py-2 text-xs text-slate-900 placeholder-slate-400 focus:outline-hidden focus:border-blue-500 font-medium"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                <button
                  id="btn-sign-in-bank"
                  type="submit"
                  disabled={isAuthenticating}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-2 shadow-xs transition-colors cursor-pointer mt-1"
                >
                  {isAuthenticating ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Authenticating...</span>
                    </>
                  ) : (
                    <>
                      <span>Continue to 2FA Verification</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </>
                  )}
                </button>
              </form>
            ) : (
              <div className="space-y-4">
                <div className="p-3.5 bg-blue-50 border border-blue-200 rounded-xl flex items-center gap-3 text-xs text-blue-900">
                  <Fingerprint className="w-6 h-6 text-blue-600 shrink-0" />
                  <div>
                    <strong className="block font-semibold text-sm">2FA Security Authentication</strong>
                    <span className="text-blue-700">Enter the verification code sent to your registered device</span>
                  </div>
                </div>

                <div className="flex justify-center gap-2 py-2">
                  {['8', '3', '9', '2', '0', '1'].map((digit, idx) => (
                    <div
                      key={idx}
                      className="w-10 h-12 bg-slate-50 border border-slate-300 rounded-xl flex items-center justify-center font-mono font-bold text-base text-slate-900 shadow-2xs"
                    >
                      {digit}
                    </div>
                  ))}
                </div>

                <div className="flex gap-2.5">
                  <button
                    type="button"
                    onClick={() => setMfaStep(false)}
                    className="flex-1 py-2.5 px-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl text-xs cursor-pointer transition-colors"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={handleBankSsoSubmit}
                    className="flex-2 py-2.5 px-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-xs transition-colors"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Verify & Enter Dashboard</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: 1-CLICK PERSONAS (FULL LIVE DIRECTORY) */}
        {activeTab === 'quick_personas' && (
          <div className="w-full space-y-4">
            {/* Search & Category Filter */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="relative w-full sm:w-80">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Search user, ID, branch, agency..."
                  value={personaSearch}
                  onChange={(e) => setPersonaSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-900 placeholder-slate-400 focus:outline-hidden focus:border-blue-500"
                />
              </div>

              <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto">
                <button
                  onClick={() => setPersonaFilter('ALL')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    personaFilter === 'ALL'
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  All ({dynamicPersonas.length})
                </button>
                <button
                  onClick={() => setPersonaFilter('BANK')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    personaFilter === 'BANK'
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'bg-blue-50 text-blue-700 hover:bg-blue-100'
                  }`}
                >
                  Bank Staff ({employees.length})
                </button>
                <button
                  onClick={() => setPersonaFilter('VENDOR')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    personaFilter === 'VENDOR'
                      ? 'bg-purple-600 text-white shadow-xs'
                      : 'bg-purple-50 text-purple-700 hover:bg-purple-100'
                  }`}
                >
                  Valuers & Agencies
                </button>
              </div>
            </div>

            {/* Grid of Users */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {filteredPersonas.map((user) => {
                const isVendor = user.userType === 'VENDOR_USER';
                const isSuspended = user.status === 'SUSPENDED' || user.status === 'INACTIVE';

                return (
                  <div
                    key={user.id}
                    onClick={() => {
                      if (isSuspended) {
                        setAuthError(`Cannot login: Account for ${user.name} is ${user.status}.`);
                        return;
                      }
                      onLogin(user);
                    }}
                    className={`bg-white border p-4 rounded-2xl shadow-2xs hover:shadow-md transition-all cursor-pointer group flex flex-col justify-between ${
                      isSuspended
                        ? 'border-rose-300 opacity-60 bg-rose-50/30'
                        : isVendor
                        ? 'border-slate-200 hover:border-purple-400'
                        : 'border-slate-200 hover:border-blue-400'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                            isSuspended
                              ? 'bg-rose-100 text-rose-700'
                              : isVendor
                              ? 'bg-purple-50 text-purple-700'
                              : 'bg-blue-50 text-blue-700'
                          }`}
                        >
                          {user.role.replace(/_/g, ' ')}
                        </span>

                        <div className="flex items-center gap-1.5">
                          {user.status && (
                            <span
                              className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                                user.status === 'ACTIVE'
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-rose-50 text-rose-700'
                              }`}
                            >
                              {user.status}
                            </span>
                          )}
                          <div className="w-7 h-7 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-xs font-black text-slate-700 group-hover:scale-105 transition-transform">
                            {user.avatarInitials}
                          </div>
                        </div>
                      </div>

                      <h3 className="font-bold text-xs text-slate-900 group-hover:text-blue-600 transition-colors">
                        {user.name}
                      </h3>
                      <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">
                        {user.designation} {user.agencyName ? `• ${user.agencyName}` : ''}
                      </p>

                      <div className="mt-2 text-[11px] text-slate-400 flex items-center gap-1.5">
                        <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                        <span className="truncate">
                          {user.branchName || user.branchCode || 'All Operating Branches'}
                        </span>
                      </div>
                    </div>

                    <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-slate-600 group-hover:text-blue-600">
                      <span className="font-mono text-[10px] text-slate-400">
                        {user.employeeId || user.parentVendorId || user.vendorChildId || user.email}
                      </span>
                      <div className="flex items-center gap-1">
                        <span>Sign In</span>
                        <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                      </div>
                    </div>
                  </div>
                );
              })}

              {filteredPersonas.length === 0 && (
                <div className="col-span-full py-12 text-center bg-white rounded-2xl border border-dashed border-slate-200">
                  <p className="text-xs text-slate-500">No users found matching "{personaSearch}".</p>
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* 3. FOOTER */}
      <footer className="relative z-10 w-full px-6 py-3 border-t border-slate-800 bg-slate-900/80 backdrop-blur-md text-center text-xs text-slate-400">
        Valuation & Collateral Management Platform • Authorized Personnel & Empanelled Valuers Only • 256-Bit SSL Encrypted
      </footer>
    </div>
  );
};
