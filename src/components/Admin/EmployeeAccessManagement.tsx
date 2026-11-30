import React, { useState } from 'react';
import {
  UserCheck,
  Search,
  Filter,
  Plus,
  ShieldCheck,
  Lock,
  CheckCircle2,
  AlertCircle,
  Edit3,
  RefreshCw,
  Ban,
  Fingerprint,
  X,
  Check,
  Trash2,
  AlertTriangle,
  ChevronDown,
  RotateCcw,
} from 'lucide-react';
import { BankBranch, BankEmployee, UserProfile, UserRole } from '../../types';
import { BranchSelectorPanel } from '../Common/BranchSelectorPanel';

interface EmployeeAccessManagementProps {
  currentUser?: UserProfile | null;
  employees: BankEmployee[];
  branches: BankBranch[];
  onOpenOnboardModal: () => void;
  onToggleEmployeeStatus: (employeeId: string) => void;
  onResetMfa: (employeeId: string) => void;
  onUpdateEmployee?: (employee: BankEmployee) => void;
  onDeleteEmployee?: (employeeId: string, reason: string, notes: string) => void;
}

const EMPLOYEE_DELETE_REASONS = [
  { code: 'EMPLOYEE_RESIGNED_EXITED', label: 'Employee Resigned / Exited Bank (Relieved from service)' },
  { code: 'ERRONEOUS_ONBOARDING', label: 'Erroneous Onboarding / Duplicate UAM Record' },
  { code: 'SECURITY_REVOCATION', label: 'Security Incident / Disciplinary Access Revocation' },
  { code: 'DEPARTMENT_TRANSFER', label: 'Inter-Departmental Transfer & Offboarding' },
  { code: 'ROLE_REVOCATION', label: 'Complete Role & Entitlement Revocation' },
  { code: 'TEST_ACCOUNT_PURGE', label: 'Test / Sandbox Employee Account Purge' },
  { code: 'ADMINISTRATIVE_CORRECTION', label: 'Administrative Data Cleanup' },
];

export const EmployeeAccessManagement: React.FC<EmployeeAccessManagementProps> = ({
  currentUser,
  employees,
  branches,
  onOpenOnboardModal,
  onToggleEmployeeStatus,
  onResetMfa,
  onUpdateEmployee,
  onDeleteEmployee,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('ALL');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Admin role check: Only Bank Administrator has employee deletion rights
  const isAdminUser =
    currentUser?.role === 'BANK_ADMIN' ||
    Boolean(currentUser?.designation?.toLowerCase().includes('admin'));

  // Editing Employee State
  const [editingEmployee, setEditingEmployee] = useState<BankEmployee | null>(null);
  const [editFormData, setEditFormData] = useState<Partial<BankEmployee>>({});

  // Deletion State (Admin Only)
  const [deletingEmployee, setDeletingEmployee] = useState<BankEmployee | null>(null);
  const [deleteReasonCode, setDeleteReasonCode] = useState(EMPLOYEE_DELETE_REASONS[0].code);
  const [deleteAdminRemarks, setDeleteAdminRemarks] = useState('');

  // Floating More Menu State
  const [openEmployeeMenu, setOpenEmployeeMenu] = useState<{
    emp: BankEmployee;
    top: number;
    left: number;
    openUpward: boolean;
  } | null>(null);

  const safeEmployees = employees || [];

  const isSelf = (emp: BankEmployee) => {
    if (!currentUser) return false;
    return (
      (currentUser.employeeId && emp.employeeId === currentUser.employeeId) ||
      (currentUser.email && emp.email.toLowerCase() === currentUser.email.toLowerCase())
    );
  };

  const handleOpenDeleteModal = (emp: BankEmployee) => {
    if (!isAdminUser) return;
    setDeletingEmployee(emp);
    setDeleteReasonCode(EMPLOYEE_DELETE_REASONS[0].code);
    setDeleteAdminRemarks('');
  };

  const handleConfirmDelete = () => {
    if (!deletingEmployee || !onDeleteEmployee || !isAdminUser) return;
    const remarks = deleteAdminRemarks.trim() || 'Record deleted by Bank Administrator.';
    onDeleteEmployee(deletingEmployee.employeeId, deleteReasonCode, remarks);
    setDeletingEmployee(null);
  };

  const handleStartEdit = (emp: BankEmployee) => {
    setEditingEmployee(emp);
    setEditFormData(JSON.parse(JSON.stringify(emp)));
  };

  const handleSaveEdit = () => {
    if (!editingEmployee || !onUpdateEmployee) return;
    const updated: BankEmployee = {
      ...editingEmployee,
      ...editFormData,
      permissions: {
        ...editingEmployee.permissions,
        ...(editFormData.permissions || {}),
      },
      assignedBranchCodes: editFormData.assignedBranchCodes || editingEmployee.assignedBranchCodes,
    } as BankEmployee;
    onUpdateEmployee(updated);
    setEditingEmployee(null);
  };

  const filteredEmployees = safeEmployees.filter((emp) => {
    const q = (searchQuery || '').toLowerCase().trim();
    const matchesSearch =
      !q ||
      (emp.name || '').toLowerCase().includes(q) ||
      (emp.email || '').toLowerCase().includes(q) ||
      (emp.employeeId || '').toLowerCase().includes(q) ||
      (emp.designation || '').toLowerCase().includes(q);

    const matchesDept = departmentFilter === 'ALL' || emp.department === departmentFilter;
    const matchesRole = roleFilter === 'ALL' || emp.role === roleFilter;
    const matchesStatus = statusFilter === 'ALL' || emp.status === statusFilter;

    return matchesSearch && matchesDept && matchesRole && matchesStatus;
  });

  // Summary counters
  const totalEmployees = safeEmployees.length;
  const activeCount = safeEmployees.filter((e) => e.status === 'ACTIVE').length;
  const mfaCompliantCount = safeEmployees.filter((e) => e.mfaEnabled).length;

  return (
    <div className="space-y-6">
      {/* Unified Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-md shadow-blue-500/20 shrink-0">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              Bank Employee Access
            </h1>
            <p className="text-xs text-slate-500">
              {totalEmployees} Enrolled ({activeCount} Active · {mfaCompliantCount} MFA Protected) · Role &amp; branch jurisdiction provisioning
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <span
            className={`hidden sm:inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1.5 rounded-lg border ${
              isAdminUser
                ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
                : 'text-slate-600 bg-slate-50 border-slate-200'
            }`}
            title={
              isAdminUser
                ? 'Bank Administrator can create, edit, suspend, and delete employee UAM records'
                : 'Standard User: Record deletion restricted to Bank Administrator'
            }
          >
            {isAdminUser ? <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> : <Lock className="w-3.5 h-3.5 text-slate-400" />}
            <span>{isAdminUser ? 'Admin Privileges' : 'Standard Access'}</span>
          </span>
          <button
            type="button"
            onClick={onOpenOnboardModal}
            className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 shadow-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Provision Bank Employee</span>
          </button>
        </div>
      </div>

      {/* Separate Search & Filter Card */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search name, ID, email, or designation..."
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
            <span className="text-xs text-slate-500 font-medium">Dept:</span>
            <select
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white text-slate-700 font-semibold focus:outline-hidden focus:ring-1 focus:ring-blue-500 cursor-pointer"
            >
              <option value="ALL">All Departments</option>
              <option value="Branch Banking">Branch Banking</option>
              <option value="Credit Risk & Underwriting">Credit Risk &amp; Underwriting</option>
              <option value="Operations & Administration">Operations &amp; Administration</option>
              <option value="Audit & Compliance">Audit &amp; Compliance</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500 font-medium">Role:</span>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white text-slate-700 font-semibold focus:outline-hidden focus:ring-1 focus:ring-blue-500 cursor-pointer"
            >
              <option value="ALL">All Roles</option>
              <option value="BRANCH_OPS">Branch Sourcing Officer</option>
              <option value="CREDIT_RISK_MANAGER">Credit Risk Approver</option>
              <option value="LEGAL_TECHNICAL_OFFICER">Technical Valuations Auditor</option>
              <option value="AUDIT_COMPLIANCE">Audit Officer</option>
              <option value="BANK_ADMIN">Bank Admin</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500 font-medium">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white text-slate-700 font-semibold focus:outline-hidden focus:ring-1 focus:ring-blue-500 cursor-pointer"
            >
              <option value="ALL">All ({totalEmployees})</option>
              <option value="ACTIVE">Active ({activeCount})</option>
              <option value="SUSPENDED">Suspended ({totalEmployees - activeCount})</option>
            </select>
          </div>

          {(searchQuery || departmentFilter !== 'ALL' || roleFilter !== 'ALL' || statusFilter !== 'ALL') && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setDepartmentFilter('ALL');
                setRoleFilter('ALL');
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

      {/* Unified Single-Row Data Grid */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/90 text-[11px] font-semibold text-slate-500 uppercase tracking-wider border-b border-slate-200 whitespace-nowrap">
                <th className="py-2.5 px-3">Employee ID</th>
                <th className="py-2.5 px-3">Name &amp; Email</th>
                <th className="py-2.5 px-3">Role &amp; Department</th>
                <th className="py-2.5 px-3">Branch Scope</th>
                <th className="py-2.5 px-3">Permissions</th>
                <th className="py-2.5 px-3 text-center">MFA</th>
                <th className="py-2.5 px-3 text-center">Status</th>
                <th className="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredEmployees.map((emp) => {
                const activePerms: string[] = [];
                if (emp.permissions.createRequest) activePerms.push('Initiate');
                if (emp.permissions.approveValuation) activePerms.push('Sanction');
                if (emp.permissions.exceptionWorkspace) activePerms.push('Exceptions');
                if (emp.permissions.vendorUamManagement) activePerms.push('UAM');
                if (emp.permissions.mastersConfiguration) activePerms.push('Masters');

                const scopeLabel =
                  emp.branchScope === 'ALL'
                    ? 'All Pan-India'
                    : emp.branchScope === 'MULTI'
                    ? `Cluster (${(emp.assignedBranchCodes || []).length})`
                    : (emp.assignedBranchCodes || [])[0] || 'Single Branch';

                const isMenuOpen = openEmployeeMenu?.emp.employeeId === emp.employeeId;

                return (
                  <tr key={emp.employeeId} className="hover:bg-slate-50/80 transition-colors whitespace-nowrap">
                    <td className="py-2.5 px-3">
                      <button
                        type="button"
                        onClick={() => handleStartEdit(emp)}
                        className="font-mono font-bold text-blue-700 hover:text-blue-900 hover:underline cursor-pointer"
                        title="Edit Employee Access & Permissions"
                      >
                        {emp.employeeId}
                      </button>
                    </td>

                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-1.5 max-w-[260px] truncate" title={`${emp.name} · ${emp.email}`}>
                        <span className="font-semibold text-slate-900">{emp.name}</span>
                        <span className="text-slate-400">· {emp.email}</span>
                      </div>
                    </td>

                    <td className="py-2.5 px-3">
                      <div className="max-w-[240px] truncate" title={`${emp.designation} · ${emp.department}`}>
                        <span className="font-medium text-slate-800">{emp.designation}</span>
                        <span className="text-slate-400"> · {emp.department}</span>
                      </div>
                    </td>

                    <td className="py-2.5 px-3">
                      <span
                        className="text-slate-600 tabular-nums"
                        title={emp.branchScope === 'ALL' ? 'Pan-India Jurisdiction' : (emp.assignedBranchCodes || []).join(', ')}
                      >
                        {scopeLabel}
                      </span>
                    </td>

                    <td className="py-2.5 px-3">
                      <span
                        className="text-slate-600 max-w-[170px] truncate inline-block align-middle"
                        title={activePerms.join(', ') || 'View Only'}
                      >
                        {activePerms.length > 0 ? activePerms.join(' · ') : 'View Only'}
                      </span>
                    </td>

                    <td className="py-2.5 px-3 text-center">
                      {emp.mfaEnabled ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                          <Fingerprint className="w-3.5 h-3.5 text-emerald-600" />
                          <span>{emp.mfaMethod.replace('_', ' ')}</span>
                        </span>
                      ) : (
                        <span className="text-[11px] text-slate-400">Disabled</span>
                      )}
                    </td>

                    <td className="py-2.5 px-3 text-center">
                      <span
                        className={`inline-block text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                          emp.status === 'ACTIVE'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-rose-50 text-rose-700 border-rose-200'
                        }`}
                      >
                        {emp.status === 'ACTIVE' ? 'Active' : 'Suspended'}
                      </span>
                    </td>

                    <td className="py-2.5 px-3 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (isMenuOpen) {
                            setOpenEmployeeMenu(null);
                            return;
                          }
                          const rect = e.currentTarget.getBoundingClientRect();
                          const openUpward = window.innerHeight - rect.bottom < 200;
                          setOpenEmployeeMenu({
                            emp,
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
              })}

              {filteredEmployees.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    No bank employees found matching your query.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Floating More Actions Menu */}
      {openEmployeeMenu && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpenEmployeeMenu(null)} />
          <div
            style={{
              top: openEmployeeMenu.top,
              left: openEmployeeMenu.left,
              transform: openEmployeeMenu.openUpward ? 'translateY(-100%)' : 'none',
            }}
            className="fixed w-52 bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 z-50 text-left animate-in fade-in zoom-in-95 duration-100"
          >
            <button
              type="button"
              onClick={() => {
                handleStartEdit(openEmployeeMenu.emp);
                setOpenEmployeeMenu(null);
              }}
              className="w-full text-left px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5 text-blue-600" />
              <span>Edit Access &amp; Permissions</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onResetMfa(openEmployeeMenu.emp.employeeId);
                setOpenEmployeeMenu(null);
              }}
              className="w-full text-left px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5 text-slate-500" />
              <span>Reset MFA Token</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onToggleEmployeeStatus(openEmployeeMenu.emp.employeeId);
                setOpenEmployeeMenu(null);
              }}
              className="w-full text-left px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
            >
              {openEmployeeMenu.emp.status === 'ACTIVE' ? (
                <>
                  <Ban className="w-3.5 h-3.5 text-amber-600" />
                  <span>Suspend Employee Access</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Activate Employee Access</span>
                </>
              )}
            </button>

            {isAdminUser && (
              <>
                <div className="my-1 border-t border-slate-100" />
                <button
                  type="button"
                  disabled={isSelf(openEmployeeMenu.emp)}
                  onClick={() => {
                    if (!isSelf(openEmployeeMenu.emp)) {
                      handleOpenDeleteModal(openEmployeeMenu.emp);
                    }
                    setOpenEmployeeMenu(null);
                  }}
                  className={`w-full text-left px-3.5 py-2 text-xs font-medium flex items-center gap-2 ${
                    isSelf(openEmployeeMenu.emp)
                      ? 'text-slate-300 cursor-not-allowed'
                      : 'text-rose-700 hover:bg-rose-50 cursor-pointer'
                  }`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete Employee</span>
                </button>
              </>
            )}
          </div>
        </>
      )}

      {/* EDIT EMPLOYEE MODAL */}
      {editingEmployee && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white w-full max-w-2xl rounded-xl border border-slate-200 shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
            {/* Sticky White Header */}
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0 bg-white">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
                  <Edit3 className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-base font-bold text-slate-900 leading-tight truncate">
                    Edit Employee Access &amp; Permissions
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5 truncate">
                    {editingEmployee.name} ({editingEmployee.employeeId})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingEmployee(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              {/* Basic Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Full Name</label>
                  <input
                    type="text"
                    value={editFormData.name || ''}
                    onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })}
                    className="w-full px-3 py-2 text-xs text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Corporate Email</label>
                  <input
                    type="email"
                    value={editFormData.email || ''}
                    onChange={(e) => setEditFormData({ ...editFormData, email: e.target.value })}
                    className="w-full px-3 py-2 text-xs text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Role</label>
                  <select
                    value={editFormData.role || 'BRANCH_OPS'}
                    onChange={(e) => {
                      const newRole = e.target.value as UserRole;
                      const isViewOnly = newRole === 'VIEW_ONLY';
                      setEditFormData({
                        ...editFormData,
                        role: newRole,
                        permissions: isViewOnly
                          ? {
                              dashboard: true,
                              valuationProcess: true,
                              createRequest: false,
                              approveValuation: false,
                              documentCentre: true,
                              queryWorkspace: false,
                              exceptionWorkspace: false,
                              auditTrail: true,
                              vendorUamManagement: false,
                              employeeUamManagement: false,
                              mastersConfiguration: false,
                            }
                          : editFormData.permissions,
                      });
                    }}
                    className="w-full px-3 py-2 text-xs text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
                  >
                    <option value="BRANCH_OPS">Branch Sourcing Officer (BRANCH_OPS)</option>
                    <option value="CREDIT_RISK_MANAGER">Credit Risk Approver (CREDIT_RISK_MANAGER)</option>
                    <option value="VIEW_ONLY">Sales User / Read-Only Tracker (VIEW_ONLY)</option>
                    <option value="LEGAL_TECHNICAL_OFFICER">Technical Valuations Auditor</option>
                    <option value="AUDIT_COMPLIANCE">Audit &amp; Compliance Officer</option>
                    <option value="BANK_ADMIN">System &amp; Portal Administrator</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Designation</label>
                  <input
                    type="text"
                    value={editFormData.designation || ''}
                    onChange={(e) => setEditFormData({ ...editFormData, designation: e.target.value })}
                    className="w-full px-3 py-2 text-xs text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
                  />
                </div>
              </div>

              {/* Branch Scope & Jurisdiction */}
              <div className="space-y-3 pt-4 border-t border-slate-200">
                <div className="flex items-center justify-between gap-3">
                  <label className="text-xs font-semibold text-slate-800">Branch Jurisdiction Scope</label>
                  <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                    {(['SINGLE', 'MULTI', 'ALL'] as const).map((scope) => (
                      <button
                        key={scope}
                        type="button"
                        onClick={() => {
                          const activeCodes = branches
                            .filter((b) => (b.status ?? 'ACTIVE') === 'ACTIVE')
                            .map((b) => b.branchCode);
                          const currentCodes = editFormData.assignedBranchCodes || [];
                          setEditFormData({
                            ...editFormData,
                            branchScope: scope,
                            assignedBranchCodes:
                              scope === 'ALL'
                                ? activeCodes
                                : scope === 'SINGLE' && currentCodes.length > 1
                                ? [currentCodes[0]]
                                : currentCodes,
                          });
                        }}
                        className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                          editFormData.branchScope === scope
                            ? 'bg-blue-600 text-white shadow-2xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {scope === 'SINGLE' ? 'Single' : scope === 'MULTI' ? 'Multi' : 'All'}
                      </button>
                    ))}
                  </div>
                </div>

                {editFormData.branchScope !== 'ALL' && (
                  <BranchSelectorPanel
                    branches={branches}
                    mode={editFormData.branchScope === 'SINGLE' ? 'SINGLE' : 'MULTI'}
                    selectedBranchCodes={editFormData.assignedBranchCodes || []}
                    onChange={(nextCodes) =>
                      setEditFormData((prev) => ({
                        ...prev,
                        assignedBranchCodes: nextCodes,
                      }))
                    }
                  />
                )}
              </div>

              {/* Feature Permissions Toggles */}
              <div className="space-y-3 pt-4 border-t border-slate-200">
                <label className="text-xs font-semibold text-slate-800 block">Feature Permissions Matrix</label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {[
                    { key: 'dashboard', label: 'Executive Dashboard' },
                    { key: 'valuationProcess', label: 'Valuation Workflow List' },
                    { key: 'createRequest', label: 'Initiate Request' },
                    { key: 'approveValuation', label: 'Sanction / Approve Report' },
                    { key: 'documentCentre', label: 'Document Repository' },
                    { key: 'queryWorkspace', label: 'Query Desk' },
                    { key: 'exceptionWorkspace', label: 'Exceptions Management' },
                    { key: 'vendorUamManagement', label: 'Vendor UAM Master' },
                    { key: 'mastersConfiguration', label: 'System Masters' },
                  ].map(({ key, label }) => {
                    const currentVal = (editFormData.permissions as any)?.[key] ?? false;
                    return (
                      <label
                        key={key}
                        className={`flex items-center gap-2 p-2.5 rounded-lg border cursor-pointer text-xs font-medium transition-colors ${
                          currentVal
                            ? 'bg-blue-50/70 border-blue-300 text-blue-900'
                            : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={currentVal}
                          onChange={(e) =>
                            setEditFormData({
                              ...editFormData,
                              permissions: {
                                ...editFormData.permissions,
                                [key]: e.target.checked,
                              },
                            })
                          }
                          className="rounded accent-blue-600 cursor-pointer"
                        />
                        <span className="truncate">{label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Account Access Status Segmented Toggle */}
              <div className="flex items-center justify-between gap-4 px-4 py-3 rounded-lg bg-slate-50 border border-slate-200">
                <div>
                  <p className="text-xs font-semibold text-slate-800">Account Access Status</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Suspended accounts cannot sign in or approve workflows.
                  </p>
                </div>
                <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setEditFormData({ ...editFormData, status: 'ACTIVE' })}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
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
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                      editFormData.status !== 'ACTIVE'
                        ? 'bg-slate-700 text-white shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Suspended
                  </button>
                </div>
              </div>
            </div>

            {/* Sticky Footer */}
            <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditingEmployee(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                {isAdminUser && editingEmployee && !isSelf(editingEmployee) && (
                  <button
                    type="button"
                    onClick={() => {
                      const emp = editingEmployee;
                      setEditingEmployee(null);
                      handleOpenDeleteModal(emp);
                    }}
                    className="px-3.5 py-2 text-xs font-semibold text-rose-700 bg-white hover:bg-rose-50 border border-rose-200 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5"
                    title="Delete this Employee Record (Admin Authorization)"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={handleSaveEdit}
                className="px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Save Changes</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE EMPLOYEE CONFIRMATION MODAL (ADMIN ONLY) */}
      {deletingEmployee && (
        <div
          id="modal-delete-employee-confirm"
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
        >
          <div className="bg-white w-full max-w-lg rounded-xl border border-slate-200 shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
            {/* Sticky White Header */}
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0 bg-white">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center shrink-0">
                  <Trash2 className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-slate-900 leading-tight truncate">
                    Delete Bank Employee UAM Record
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5 truncate">
                    Bank Administrator authorization required
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDeletingEmployee(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4 text-xs">
              <div className="bg-rose-50 border border-rose-200 rounded-lg p-3.5 flex items-start gap-2.5 text-rose-900">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Permanent UAM Record Deletion Warning</p>
                  <p className="text-rose-800 mt-0.5 leading-relaxed">
                    You are permanently removing employee{' '}
                    <strong className="font-semibold text-rose-950">{deletingEmployee.name}</strong>{' '}
                    (<span className="font-mono">{deletingEmployee.employeeId}</span>) from the bank UAM directory.
                    Their credentials, branch mappings, and portal permissions will be permanently purged.
                  </p>
                </div>
              </div>

              {/* Employee Summary Card */}
              <div className="bg-slate-50 rounded-lg border border-slate-200 p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 font-medium">Employee ID</span>
                  <span className="font-mono font-semibold text-slate-900 bg-white px-2 py-0.5 rounded border border-slate-200">
                    {deletingEmployee.employeeId}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 font-medium">Full Name</span>
                  <span className="font-semibold text-slate-900">{deletingEmployee.name}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 font-medium">Corporate Email</span>
                  <span className="text-slate-700 font-mono">{deletingEmployee.email}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 font-medium">Department &amp; Role</span>
                  <span className="text-slate-800 font-medium">
                    {deletingEmployee.department} · {deletingEmployee.role}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 font-medium">Assigned Branches</span>
                  <span className="text-slate-700 font-mono">
                    {deletingEmployee.assignedBranchCodes?.join(', ') || 'ALL'}
                  </span>
                </div>
              </div>

              {/* Mandatory Reason Code */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Reason for Deletion <span className="text-rose-500">*</span>
                </label>
                <select
                  value={deleteReasonCode}
                  onChange={(e) => setDeleteReasonCode(e.target.value)}
                  className="w-full px-3 py-2 text-xs text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 cursor-pointer"
                >
                  {EMPLOYEE_DELETE_REASONS.map((r) => (
                    <option key={r.code} value={r.code}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Mandatory Admin Operational Remarks */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Admin Operational Remarks / Justification <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={2}
                  value={deleteAdminRemarks}
                  onChange={(e) => setDeleteAdminRemarks(e.target.value)}
                  placeholder="Enter audit justification for deleting this employee UAM record..."
                  className="w-full px-3 py-2 text-xs text-slate-900 bg-white border border-slate-200 rounded-lg placeholder-slate-400 focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 resize-none"
                />
              </div>

              {/* Security confirmation notice */}
              <div className="flex items-center gap-2 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-[11px] text-slate-600">
                <ShieldCheck className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                <span>
                  Authorized by Admin: <strong className="text-slate-800">{currentUser?.name || 'Bank Administrator'}</strong>
                </span>
              </div>
            </div>

            {/* Sticky Footer */}
            <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between shrink-0">
              <button
                type="button"
                onClick={() => setDeletingEmployee(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Employee</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
