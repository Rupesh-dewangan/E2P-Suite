import React, { useState } from 'react';
import {
  X,
  UserCheck,
  Mail,
  Phone,
  Check,
  ArrowRight,
  ArrowLeft,
} from 'lucide-react';
import { BankBranch, BankEmployee, FeaturePermissions, UserRole } from '../../types';
import { BranchSelectorPanel } from '../Common/BranchSelectorPanel';

interface OnboardEmployeeModalProps {
  branches: BankBranch[];
  isOpen: boolean;
  onClose: () => void;
  onSave: (employee: BankEmployee) => void;
}

export const OnboardEmployeeModal: React.FC<OnboardEmployeeModalProps> = ({
  branches,
  isOpen,
  onClose,
  onSave,
}) => {
  const [activeStep, setActiveStep] = useState<1 | 2>(1);

  // Form State
  const [employeeId, setEmployeeId] = useState(
    `EMP-BNK-${Math.floor(1000 + Math.random() * 9000)}`
  );
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [department, setDepartment] = useState<
    | 'Branch Banking'
    | 'Credit Risk & Underwriting'
    | 'Operations & Administration'
    | 'Audit & Compliance'
  >('Branch Banking');
  const [role, setRole] = useState<UserRole>('BRANCH_OPS');
  const [designation, setDesignation] = useState('Loan Sourcing Officer');
  const [branchScope, setBranchScope] = useState<'ALL' | 'SINGLE' | 'MULTI'>('SINGLE');
  const activeBranches = branches.filter((b) => (b.status ?? 'ACTIVE') === 'ACTIVE');
  const [selectedBranches, setSelectedBranches] = useState<string[]>(
    activeBranches.length > 0 ? [activeBranches[0].branchCode] : []
  );
  const [mfaEnabled, setMfaEnabled] = useState(true);
  const [mfaMethod, setMfaMethod] = useState<'SMS_OTP' | 'AUTH_APP' | 'RSA_TOKEN'>('SMS_OTP');
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Feature Permissions State
  const [permissions, setPermissions] = useState<FeaturePermissions>({
    dashboard: true,
    valuationProcess: true,
    createRequest: true,
    approveValuation: false,
    documentCentre: true,
    queryWorkspace: true,
    exceptionWorkspace: false,
    auditTrail: true,
    vendorUamManagement: false,
    employeeUamManagement: false,
    mastersConfiguration: false,
  });

  // Auto configure permissions when role changes
  const handleRoleChange = (newRole: UserRole) => {
    setRole(newRole);
    if (newRole === 'BANK_ADMIN') {
      setDepartment('Operations & Administration');
      setDesignation('VP & Head of Collateral Operations');
      setBranchScope('ALL');
      setPermissions({
        dashboard: true,
        valuationProcess: true,
        createRequest: true,
        approveValuation: true,
        documentCentre: true,
        queryWorkspace: true,
        exceptionWorkspace: true,
        auditTrail: true,
        vendorUamManagement: true,
        employeeUamManagement: true,
        mastersConfiguration: true,
      });
    } else if (newRole === 'CREDIT_RISK_MANAGER') {
      setDepartment('Credit Risk & Underwriting');
      setDesignation('Chief Credit Risk Approver');
      setBranchScope('MULTI');
      setPermissions({
        dashboard: true,
        valuationProcess: true,
        createRequest: true,
        approveValuation: true,
        documentCentre: true,
        queryWorkspace: true,
        exceptionWorkspace: true,
        auditTrail: true,
        vendorUamManagement: false,
        employeeUamManagement: false,
        mastersConfiguration: false,
      });
    } else if (newRole === 'LEGAL_TECHNICAL_OFFICER') {
      setDepartment('Credit Risk & Underwriting');
      setDesignation('Lead Technical Valuations Auditor');
      setBranchScope('ALL');
      setPermissions({
        dashboard: true,
        valuationProcess: true,
        createRequest: false,
        approveValuation: true,
        documentCentre: true,
        queryWorkspace: true,
        exceptionWorkspace: true,
        auditTrail: true,
        vendorUamManagement: false,
        employeeUamManagement: false,
        mastersConfiguration: true,
      });
    } else if (newRole === 'AUDIT_COMPLIANCE') {
      setDepartment('Audit & Compliance');
      setDesignation('VP - Internal Audit & Quality Assurance');
      setBranchScope('ALL');
      setPermissions({
        dashboard: true,
        valuationProcess: true,
        createRequest: false,
        approveValuation: false,
        documentCentre: true,
        queryWorkspace: true,
        exceptionWorkspace: true,
        auditTrail: true,
        vendorUamManagement: false,
        employeeUamManagement: false,
        mastersConfiguration: false,
      });
    } else {
      // BRANCH_OPS
      setDepartment('Branch Banking');
      setDesignation('Senior Loan Sourcing Officer');
      setBranchScope('SINGLE');
      if (selectedBranches.length > 1) {
        setSelectedBranches([selectedBranches[0]]);
      }
      setPermissions({
        dashboard: true,
        valuationProcess: true,
        createRequest: true,
        approveValuation: false,
        documentCentre: true,
        queryWorkspace: true,
        exceptionWorkspace: false,
        auditTrail: true,
        vendorUamManagement: false,
        employeeUamManagement: false,
        mastersConfiguration: false,
      });
    }
  };

  const handleScopeChange = (nextScope: 'SINGLE' | 'MULTI' | 'ALL') => {
    setBranchScope(nextScope);
    if (nextScope === 'SINGLE' && selectedBranches.length > 1) {
      setSelectedBranches([selectedBranches[0]]);
    } else if (nextScope !== 'ALL' && selectedBranches.length === 0 && activeBranches.length > 0) {
      setSelectedBranches([activeBranches[0].branchCode]);
    }
    if (errors.branches) {
      setErrors((prev) => ({ ...prev, branches: '' }));
    }
  };

  const togglePermission = (key: keyof FeaturePermissions) => {
    setPermissions((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const validate = () => {
    const errs: Record<string, string> = {};

    if (!name.trim()) {
      errs.name = 'Employee full name is required';
    } else if (name.trim().length < 3) {
      errs.name = 'Name must be at least 3 characters';
    }

    if (!employeeId.trim()) {
      errs.employeeId = 'Employee ID is required';
    }

    if (!email.trim()) {
      errs.email = 'Official Bank Email is required';
    } else if (!/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(email.trim())) {
      errs.email = 'Enter a valid email address';
    }

    if (
      mobile.trim() &&
      !/^(\+91[\-\s]?)?[6789]\d{9}$/.test(mobile.trim().replace(/[\s\-]/g, ''))
    ) {
      errs.mobile = 'Enter a valid 10-digit mobile number';
    }

    if (branchScope !== 'ALL' && selectedBranches.length === 0) {
      errs.branches = 'Select at least one branch for branch jurisdiction scope';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) {
      setActiveStep(1);
      return;
    }

    const newEmployee: BankEmployee = {
      employeeId: employeeId.trim(),
      name: name.trim(),
      email: email.trim().toLowerCase(),
      mobile: mobile.trim() || '+91 99000 11223',
      role,
      designation,
      department,
      branchScope,
      assignedBranchCodes:
        branchScope === 'ALL' ? activeBranches.map((b) => b.branchCode) : selectedBranches,
      permissions,
      status: 'ACTIVE',
      mfaEnabled,
      mfaMethod,
      lastLoginAt: 'Never (New Account)',
      effectiveFrom: new Date().toISOString().split('T')[0],
      createdDate: new Date().toISOString().split('T')[0],
    };

    onSave(newEmployee);
    onClose();
  };

  if (!isOpen) return null;

  const inputBaseClass =
    'w-full px-3 py-2 text-xs text-slate-900 bg-white border rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/15 transition-colors';

  const permissionItems: { key: keyof FeaturePermissions; label: string; desc: string }[] = [
    { key: 'dashboard', label: 'Control Tower Dashboard', desc: 'View high-level KPIs, SLA health & analytics' },
    { key: 'valuationProcess', label: 'Valuation Process Queue', desc: 'Search & enquire application statuses' },
    { key: 'createRequest', label: 'Initiate Valuation Requests', desc: 'Create initial & subsequent requests' },
    { key: 'approveValuation', label: 'Approve & Sanction Valuations', desc: 'Credit risk acceptance & variance review' },
    { key: 'documentCentre', label: 'Document Management', desc: 'Upload, verify and toggle vendor sharing' },
    { key: 'queryWorkspace', label: 'Discrepancy Query Desk', desc: 'Raise, respond and close valuer queries' },
    { key: 'exceptionWorkspace', label: 'Exception Resolution', desc: 'Extend SLA, reallocate vendor, waive issues' },
    { key: 'auditTrail', label: 'Immutable Audit Trail', desc: 'View historical event records' },
    { key: 'vendorUamManagement', label: 'Vendor Empanelment (UAM)', desc: 'Empanel agencies & provision child valuers' },
    { key: 'employeeUamManagement', label: 'Employee Access (UAM)', desc: 'Onboard & manage bank staff credentials' },
    { key: 'mastersConfiguration', label: 'Masters & Rules Config', desc: 'Manage SLA rules, reasons & LOS adapters' },
  ];

  const enabledPermCount = permissionItems.filter((item) => permissions[item.key]).length;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white w-full max-w-2xl rounded-xl border border-slate-200 shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
        {/* Sticky Header (Project Modal Template) */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0 bg-white">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
              <UserCheck className="w-4.5 h-4.5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-bold text-slate-900 leading-tight truncate">
                Provision Bank Employee Access
              </h3>
              <p className="text-xs text-slate-500 mt-0.5 truncate">
                Grant role permissions &amp; branch jurisdiction scope for internal bank personnel
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Clean Underline Step Bar */}
        <div className="px-6 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => setActiveStep(1)}
              className={`py-2.5 text-xs font-semibold border-b-2 -mb-px flex items-center gap-2 transition-colors cursor-pointer ${
                activeStep === 1
                  ? 'border-blue-600 text-blue-700'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <span
                className={`w-5 h-5 rounded-md flex items-center justify-center text-[11px] font-bold tabular-nums ${
                  activeStep === 1
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-200 text-slate-600'
                }`}
              >
                1
              </span>
              <span>Identity &amp; Operational Role</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveStep(2)}
              className={`py-2.5 text-xs font-semibold border-b-2 -mb-px flex items-center gap-2 transition-colors cursor-pointer ${
                activeStep === 2
                  ? 'border-blue-600 text-blue-700'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <span
                className={`w-5 h-5 rounded-md flex items-center justify-center text-[11px] font-bold tabular-nums ${
                  activeStep === 2
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-200 text-slate-600'
                }`}
              >
                2
              </span>
              <span>Permissions &amp; Security</span>
            </button>
          </div>

          <span className="text-xs font-mono font-semibold text-slate-600 tabular-nums shrink-0">
            {employeeId}
          </span>
        </div>

        {/* Scrollable Form Body */}
        <form
          id="onboard-employee-form"
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto p-6 space-y-5"
        >
          {activeStep === 1 && (
            <>
              {/* Row 1: Name & Employee ID */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Employee Full Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (errors.name) setErrors((prev) => ({ ...prev, name: '' }));
                      if (!email) {
                        setEmail(
                          `${e.target.value.toLowerCase().replace(/\s+/g, '.')}@mybank.in`
                        );
                      }
                    }}
                    placeholder="e.g. Rahul Sharma"
                    className={`${inputBaseClass} ${
                      errors.name
                        ? 'border-rose-400 bg-rose-50/30 focus:border-rose-500'
                        : 'border-slate-200 focus:border-blue-500'
                    }`}
                  />
                  {errors.name && (
                    <p className="text-[11px] text-rose-600 font-medium mt-1">{errors.name}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Corporate Employee ID <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={employeeId}
                    onChange={(e) => {
                      setEmployeeId(e.target.value.toUpperCase());
                      if (errors.employeeId) setErrors((prev) => ({ ...prev, employeeId: '' }));
                    }}
                    className={`${inputBaseClass} font-mono font-semibold uppercase ${
                      errors.employeeId
                        ? 'border-rose-400 bg-rose-50/30 focus:border-rose-500'
                        : 'border-slate-200 focus:border-blue-500'
                    }`}
                  />
                  {errors.employeeId && (
                    <p className="text-[11px] text-rose-600 font-medium mt-1">
                      {errors.employeeId}
                    </p>
                  )}
                </div>
              </div>

              {/* Row 2: Email & Mobile */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Official Bank Email <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <Mail className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (errors.email) setErrors((prev) => ({ ...prev, email: '' }));
                      }}
                      placeholder="rahul.sharma@mybank.in"
                      className={`${inputBaseClass} pl-8 ${
                        errors.email
                          ? 'border-rose-400 bg-rose-50/30 focus:border-rose-500'
                          : 'border-slate-200 focus:border-blue-500'
                      }`}
                    />
                  </div>
                  {errors.email && (
                    <p className="text-[11px] text-rose-600 font-medium mt-1">{errors.email}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Mobile Phone (For 2FA OTP)
                  </label>
                  <div className="relative">
                    <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="tel"
                      value={mobile}
                      onChange={(e) => {
                        setMobile(e.target.value);
                        if (errors.mobile) setErrors((prev) => ({ ...prev, mobile: '' }));
                      }}
                      placeholder="e.g. 9845012345"
                      className={`${inputBaseClass} pl-8 tabular-nums ${
                        errors.mobile
                          ? 'border-rose-400 bg-rose-50/30 focus:border-rose-500'
                          : 'border-slate-200 focus:border-blue-500'
                      }`}
                    />
                  </div>
                  {errors.mobile && (
                    <p className="text-[11px] text-rose-600 font-medium mt-1">{errors.mobile}</p>
                  )}
                </div>
              </div>

              {/* Row 3: Role & Designation */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Assigned Bank Role <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={role}
                    onChange={(e) => handleRoleChange(e.target.value as UserRole)}
                    className={`${inputBaseClass} border-slate-200 focus:border-blue-500 font-medium cursor-pointer`}
                  >
                    <option value="BRANCH_OPS">Branch Sourcing &amp; Operations Officer</option>
                    <option value="CREDIT_RISK_MANAGER">Senior Credit Risk Approver</option>
                    <option value="LEGAL_TECHNICAL_OFFICER">
                      Legal &amp; Technical Valuations Auditor
                    </option>
                    <option value="AUDIT_COMPLIANCE">Audit &amp; Quality Assurance</option>
                    <option value="BANK_ADMIN">Bank Administrator (National Head)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Designation / Title
                  </label>
                  <input
                    type="text"
                    value={designation}
                    onChange={(e) => setDesignation(e.target.value)}
                    placeholder="e.g. Loan Sourcing Officer"
                    className={`${inputBaseClass} border-slate-200 focus:border-blue-500`}
                  />
                </div>
              </div>

              {/* Row 4: Department */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Department
                </label>
                <select
                  value={department}
                  onChange={(e) => setDepartment(e.target.value as any)}
                  className={`${inputBaseClass} border-slate-200 focus:border-blue-500 font-medium cursor-pointer`}
                >
                  <option value="Branch Banking">Branch Banking</option>
                  <option value="Credit Risk & Underwriting">Credit Risk &amp; Underwriting</option>
                  <option value="Operations & Administration">Operations &amp; Administration</option>
                  <option value="Audit & Compliance">Audit &amp; Compliance</option>
                </select>
              </div>

              {/* Row 5: Branch Jurisdiction Access Scope */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Branch Jurisdiction Access Scope <span className="text-rose-500">*</span>
                </label>
                <div className="grid grid-cols-3 rounded-lg border border-slate-200 bg-slate-50 p-1 gap-1 mb-3">
                  {[
                    { id: 'SINGLE' as const, label: 'Single Branch' },
                    { id: 'MULTI' as const, label: 'Multi-Branch Cluster' },
                    { id: 'ALL' as const, label: 'All Pan-India Branches' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleScopeChange(opt.id)}
                      className={`py-1.5 px-3 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                        branchScope === opt.id
                          ? 'bg-blue-600 text-white shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                {branchScope !== 'ALL' && (
                  <BranchSelectorPanel
                    branches={activeBranches}
                    mode={branchScope}
                    selectedBranchCodes={selectedBranches}
                    onChange={(nextCodes) => {
                      setSelectedBranches(nextCodes);
                      if (errors.branches && nextCodes.length > 0) {
                        setErrors((prev) => ({ ...prev, branches: '' }));
                      }
                    }}
                    error={errors.branches}
                  />
                )}
              </div>
            </>
          )}

          {activeStep === 2 && (
            <>
              {/* Granular Feature Permissions */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    Granular Feature Permissions (RBAC)
                    <span className="ml-1.5 text-[11px] font-normal text-slate-400 tabular-nums">
                      ({enabledPermCount} of {permissionItems.length} enabled)
                    </span>
                  </label>
                  <button
                    type="button"
                    onClick={() => handleRoleChange(role)}
                    className="text-[11px] font-semibold text-blue-600 hover:text-blue-700 hover:underline cursor-pointer"
                  >
                    Reset to Role Defaults
                  </button>
                </div>
                <p className="text-[11px] text-slate-500 mb-3">
                  Select the operational modules and actions this employee is authorized to execute.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {permissionItems.map((item) => {
                    const isEnabled = permissions[item.key];
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => togglePermission(item.key)}
                        className={`p-3 rounded-lg border text-left cursor-pointer transition-colors ${
                          isEnabled
                            ? 'bg-blue-50/60 border-blue-300 text-slate-900'
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="text-xs font-semibold text-slate-900">{item.label}</span>
                          <span
                            className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                              isEnabled
                                ? 'bg-blue-600 border-blue-600 text-white'
                                : 'border-slate-300 bg-white'
                            }`}
                          >
                            {isEnabled && <Check className="w-3 h-3 stroke-[3]" />}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 leading-snug">{item.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Security & MFA Settings */}
              <div className="px-4 py-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <div className="text-xs font-semibold text-slate-800">
                      Two-Factor Authentication (2FA / MFA)
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      Require secondary verification upon signing in
                    </div>
                  </div>
                  <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setMfaEnabled(true)}
                      className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                        mfaEnabled
                          ? 'bg-blue-600 text-white shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Enabled
                    </button>
                    <button
                      type="button"
                      onClick={() => setMfaEnabled(false)}
                      className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                        !mfaEnabled
                          ? 'bg-slate-700 text-white shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Disabled
                    </button>
                  </div>
                </div>

                {mfaEnabled && (
                  <div className="grid grid-cols-3 gap-2 pt-1 border-t border-slate-200/80">
                    {[
                      { id: 'SMS_OTP' as const, label: 'SMS / Email OTP' },
                      { id: 'AUTH_APP' as const, label: 'Authenticator App' },
                      { id: 'RSA_TOKEN' as const, label: 'Corporate RSA Token' },
                    ].map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setMfaMethod(m.id)}
                        className={`py-1.5 px-2.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                          mfaMethod === m.id
                            ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </form>

        {/* Sticky Footer (Project Modal Template) */}
        <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between shrink-0">
          {activeStep === 1 ? (
            <>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => setActiveStep(2)}
                className="px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs transition-colors cursor-pointer inline-flex items-center gap-1.5"
              >
                <span>Configure Permissions</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setActiveStep(1)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors cursor-pointer inline-flex items-center gap-1.5"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Identity</span>
              </button>
              <button
                type="submit"
                form="onboard-employee-form"
                className="px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs transition-colors cursor-pointer inline-flex items-center gap-1.5"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Provision Employee</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
