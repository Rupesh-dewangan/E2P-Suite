import React, { useState, useMemo } from 'react';
import {
  X,
  HardHat,
  ShieldCheck,
  MapPin,
  AlertCircle,
  FileSignature,
  Check,
  Building2,
} from 'lucide-react';
import { BankBranch, ParentVendor, VendorChildAccount, AgencyAgreement } from '../../types';
import { INITIAL_AGENCY_AGREEMENTS } from '../../data/agreementData';

interface AddChildValuerModalProps {
  parentVendor: ParentVendor | null;
  branches: BankBranch[];
  agreements?: AgencyAgreement[];
  existingVendors?: ParentVendor[];
  isOpen: boolean;
  onClose: () => void;
  onSave: (parentVendorId: string, childAccount: VendorChildAccount) => void;
}

const PHONE_REGEX = /^(\+91[\-\s]?)?[6789]\d{9}$/;
const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

export const AddChildValuerModal: React.FC<AddChildValuerModalProps> = ({
  parentVendor,
  branches = [],
  agreements = [],
  existingVendors = [],
  isOpen,
  onClose,
  onSave,
}) => {
  // Build index of all existing child emails across all agencies to enforce strict login email uniqueness
  const allExistingValuerEmails = useMemo(() => {
    const emailSet = new Set<string>();
    (existingVendors || []).forEach((pv) => {
      (pv.childAccounts || []).forEach((c) => {
        if (c.email) emailSet.add(c.email.trim().toLowerCase());
      });
    });
    (parentVendor?.childAccounts || []).forEach((c) => {
      if (c.email) emailSet.add(c.email.trim().toLowerCase());
    });
    return emailSet;
  }, [existingVendors, parentVendor]);

  // Find linked agreement to derive authorized Service Jurisdiction
  const linkedAgreement = useMemo(() => {
    if (!parentVendor) return undefined;
    const pAgrId = (parentVendor.agreementId || '').trim().toLowerCase();
    const pVendorId = (parentVendor.parentVendorId || '').trim().toLowerCase();
    const pAgencyName = (parentVendor.agencyName || '').trim().toLowerCase();

    return (agreements || []).find((a) => {
      if (!a) return false;
      const aAgrId = (a.agreementId || '').trim().toLowerCase();
      const aVendorId = (a.linkedVendorId || '').trim().toLowerCase();
      const aAgencyName = (a.agencyName || '').trim().toLowerCase();

      return (
        (Boolean(aAgrId) && Boolean(pAgrId) && aAgrId === pAgrId) ||
        (Boolean(aVendorId) && Boolean(pVendorId) && aVendorId === pVendorId) ||
        (Boolean(aAgencyName) && Boolean(pAgencyName) && aAgencyName === pAgencyName)
      );
    });
  }, [agreements, parentVendor]);

  // Derive allowed service jurisdiction branch codes strictly from agreement (or fallback to vendor mapped branches)
  const agreementJurisdictionCodes = useMemo(() => {
    if (linkedAgreement?.serviceBranchCodes && linkedAgreement.serviceBranchCodes.length > 0) {
      return linkedAgreement.serviceBranchCodes;
    }
    if (parentVendor?.mappedBranchCodes && parentVendor.mappedBranchCodes.length > 0) {
      return parentVendor.mappedBranchCodes;
    }
    return branches.slice(0, 4).map((b) => b.branchCode);
  }, [linkedAgreement, parentVendor, branches]);

  // Filter available branches strictly to those within the service jurisdiction
  const availableBranches = useMemo(() => {
    return branches.filter((b) => agreementJurisdictionCodes.includes(b.branchCode));
  }, [branches, agreementJurisdictionCodes]);

  const [valuerName, setValuerName] = useState('');
  const [designation, setDesignation] = useState('Senior Field Valuer');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [status, setStatus] = useState<'ACTIVE' | 'INACTIVE' | 'SUSPENDED'>('ACTIVE');
  // Multiple branch selection within the service jurisdiction
  const [selectedBranches, setSelectedBranches] = useState<string[]>(() => {
    return availableBranches.length > 0 ? [availableBranches[0].branchCode] : [];
  });
  const [ibbiRegNo, setIbbiRegNo] = useState('');
  const [qualification, setQualification] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const agencyPrefix = (parentVendor?.agencyName || 'VEND')
    .replace(/[^a-zA-Z0-9]/g, '')
    .substring(0, 4)
    .toUpperCase();
  const primaryBranchCode = selectedBranches[0] || 'BR-01';
  const childId = `CH-${agencyPrefix}-${primaryBranchCode.replace(/[^a-zA-Z0-9]/g, '')}-${Date.now().toString().slice(-3)}`;

  const handleToggleBranch = (code: string) => {
    setSelectedBranches((prev) => {
      if (prev.includes(code)) {
        if (prev.length === 1) return prev; // Keep at least one branch
        return prev.filter((c) => c !== code);
      } else {
        return [...prev, code];
      }
    });
    if (errors.branches) {
      setErrors((prev) => ({ ...prev, branches: '' }));
    }
  };

  const handleSelectAllBranches = () => {
    setSelectedBranches(availableBranches.map((b) => b.branchCode));
    if (errors.branches) {
      setErrors((prev) => ({ ...prev, branches: '' }));
    }
  };

  const validate = () => {
    const errs: Record<string, string> = {};

    if (!valuerName.trim()) {
      errs.valuerName = 'Valuer full name is required';
    } else if (valuerName.trim().length < 3) {
      errs.valuerName = 'Name must be at least 3 characters';
    }

    if (selectedBranches.length === 0) {
      errs.branches = 'Select at least one branch within the service jurisdiction';
    }

    if (!email.trim()) {
      errs.email = 'Email ID (Login ID) is required';
    } else if (!EMAIL_REGEX.test(email.trim())) {
      errs.email = 'Please enter a valid email address';
    } else if (allExistingValuerEmails.has(email.trim().toLowerCase())) {
      errs.email = `Login ID '${email.trim()}' is already in use by another Field Valuer. Duplicate email IDs are not permitted.`;
    }

    if (phone.trim() && !PHONE_REGEX.test(phone.trim().replace(/[\s\-]/g, ''))) {
      errs.phone = 'Please enter a valid 10-digit mobile number';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const primaryBranch = branches.find((b) => b.branchCode === selectedBranches[0]);
    const branchNames = selectedBranches.map((code) => {
      const bObj = branches.find((b) => b.branchCode === code);
      return bObj ? bObj.branchName : code;
    });

    const newChild: VendorChildAccount = {
      childId,
      parentVendorId: parentVendor.parentVendorId,
      valuerName: valuerName.trim(),
      designation: designation.trim() || 'Field Valuer',
      email: email.trim().toLowerCase(),
      phone: phone.trim() || '+91 98450 11223',
      mappedBranchCode: selectedBranches[0] || 'BLR-HSR',
      mappedBranchName: primaryBranch ? primaryBranch.branchName : (selectedBranches[0] || 'Bangalore Central'),
      mappedBranchCodes: selectedBranches,
      mappedBranchNames: branchNames,
      ibbiRegNo: ibbiRegNo.trim() || 'IBBI/RV/02/2026/PROV',
      qualification: qualification.trim() || 'B.E. (Civil) / Registered Valuer',
      status: status,
      assignedDate: new Date().toISOString().split('T')[0],
      activeAssignments: 0,
      completedValuations: 0,
      agreementId: linkedAgreement?.agreementId || parentVendor?.agreementId || '',
    };

    if (parentVendor) {
      onSave(parentVendor.parentVendorId, newChild);
    }
    onClose();
  };

  if (!isOpen || !parentVendor) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white w-full max-w-xl rounded-xl border border-slate-200 shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
        {/* Sticky Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0 bg-white">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
              <HardHat className="w-4.5 h-4.5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-bold text-slate-900 leading-tight truncate">
                Provision Field Valuer Access ID
              </h3>
              <p className="text-xs text-slate-500 mt-0.5 truncate">
                Master Agency: <strong className="font-semibold text-slate-700">{parentVendor?.agencyName || 'Agency'}</strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <form id="add-child-valuer-form" onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Agreement Service Jurisdiction Notice */}
          <div className="px-4 py-3 bg-blue-50/70 border border-blue-200 rounded-lg text-xs space-y-1">
            <div className="flex items-center justify-between font-semibold text-blue-900">
              <span className="flex items-center gap-1.5">
                <FileSignature className="w-4 h-4 text-blue-600" />
                <span>Agreement Service Jurisdiction</span>
              </span>
              <span className="font-mono text-[11px] font-semibold bg-white text-blue-700 px-2 py-0.5 rounded border border-blue-200">
                {linkedAgreement?.agreementId || parentVendor?.agreementId || 'AGR-2026-001'}
              </span>
            </div>
            <p className="text-[11px] text-blue-700">
              Field valuers can be assigned to multiple branches within the service jurisdiction authorized under this agreement.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Generated Child Valuer User ID
            </label>
            <input
              type="text"
              readOnly
              value={childId}
              className="w-full px-3 py-2 text-xs font-mono font-semibold text-slate-700 bg-slate-100 border border-slate-200 rounded-lg focus:outline-hidden"
            />
          </div>

          {/* Multiple Branch Assignment Section */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-slate-700 flex items-center gap-1">
                <span>Assign Multiple Branches (Within Service Jurisdiction)</span>
                <span className="text-rose-500">*</span>
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSelectAllBranches}
                  className="text-[11px] font-semibold text-blue-600 hover:text-blue-700 hover:underline cursor-pointer"
                >
                  Select All ({availableBranches.length})
                </button>
                <span className="text-slate-300">|</span>
                <button
                  type="button"
                  onClick={() => setSelectedBranches(availableBranches.slice(0, 1).map((b) => b.branchCode))}
                  className="text-[11px] font-semibold text-slate-500 hover:text-slate-700 hover:underline cursor-pointer"
                >
                  Reset Primary
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto p-2.5 border border-slate-200 rounded-lg bg-slate-50">
              {availableBranches.length === 0 ? (
                <div className="col-span-2 p-3 text-center text-xs text-slate-400">
                  No service branches found in agreement jurisdiction.
                </div>
              ) : (
                availableBranches.map((br) => {
                  const isChecked = selectedBranches.includes(br.branchCode);
                  return (
                    <div
                      key={br.branchCode}
                      onClick={() => handleToggleBranch(br.branchCode)}
                      className={`p-2.5 rounded-lg border text-xs cursor-pointer transition-colors flex items-start gap-2.5 ${
                        isChecked
                          ? 'bg-blue-50 border-blue-300 text-slate-900 font-semibold'
                          : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => {}}
                        className="mt-0.5 rounded accent-blue-600 pointer-events-none"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-semibold text-slate-900">{br.branchName}</div>
                        <div className="text-[11px] text-slate-500 font-mono flex items-center gap-1.5 mt-0.5">
                          <span>{br.branchCode}</span>
                          <span>&middot;</span>
                          <span>{br.city}</span>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {errors.branches && (
              <p className="text-[11px] text-rose-600 font-medium mt-1.5 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{errors.branches}</span>
              </p>
            )}

            <p className="text-[11px] text-slate-500 mt-1.5">
              <span className="font-semibold text-slate-700">{selectedBranches.length} branch(es) selected</span>{' '}
              out of {availableBranches.length} authorized in agreement jurisdiction.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Valuer Full Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                placeholder="e.g. Er. Suresh Hegde"
                value={valuerName}
                onChange={(e) => {
                  setValuerName(e.target.value);
                  if (errors.valuerName) setErrors((prev) => ({ ...prev, valuerName: '' }));
                }}
                className={`w-full px-3 py-2 text-xs text-slate-900 bg-white border rounded-lg focus:outline-hidden focus:ring-2 ${
                  errors.valuerName
                    ? 'border-rose-400 bg-rose-50/30 focus:border-rose-500 focus:ring-rose-500/15'
                    : 'border-slate-200 focus:border-blue-500 focus:ring-blue-500/15'
                }`}
              />
              {errors.valuerName && (
                <p className="text-[11px] text-rose-600 font-medium mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3 shrink-0" />
                  <span>{errors.valuerName}</span>
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Designation
              </label>
              <input
                type="text"
                placeholder="e.g. Senior Field Valuer"
                value={designation}
                onChange={(e) => setDesignation(e.target.value)}
                className="w-full px-3 py-2 text-xs text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                IBBI Individual Reg No
              </label>
              <input
                type="text"
                placeholder="e.g. IBBI/RV/02/2026/8944"
                value={ibbiRegNo}
                onChange={(e) => setIbbiRegNo(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Technical Qualification
              </label>
              <input
                type="text"
                placeholder="e.g. B.Tech (Civil), F.I.V."
                value={qualification}
                onChange={(e) => setQualification(e.target.value)}
                className="w-full px-3 py-2 text-xs text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Valuer Mobile Phone
              </label>
              <input
                type="tel"
                placeholder="e.g. 9845012345"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  if (errors.phone) setErrors((prev) => ({ ...prev, phone: '' }));
                }}
                className={`w-full px-3 py-2 text-xs text-slate-900 bg-white border rounded-lg focus:outline-hidden focus:ring-2 ${
                  errors.phone
                    ? 'border-rose-400 bg-rose-50/30 focus:border-rose-500 focus:ring-rose-500/15'
                    : 'border-slate-200 focus:border-blue-500 focus:ring-blue-500/15'
                }`}
              />
              {errors.phone && (
                <p className="text-[11px] text-rose-600 font-medium mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3 shrink-0" />
                  <span>{errors.phone}</span>
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Email ID (Login ID) <span className="text-rose-500">*</span>
              </label>
              <input
                type="email"
                placeholder="e.g. suresh.hegde@agency.in"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errors.email) setErrors((prev) => ({ ...prev, email: '' }));
                }}
                className={`w-full px-3 py-2 text-xs text-slate-900 bg-white border rounded-lg focus:outline-hidden focus:ring-2 ${
                  errors.email
                    ? 'border-rose-400 bg-rose-50/30 focus:border-rose-500 focus:ring-rose-500/15'
                    : 'border-slate-200 focus:border-blue-500 focus:ring-blue-500/15'
                }`}
                required
              />
              {errors.email ? (
                <p className="text-[11px] text-rose-600 font-medium mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3 shrink-0" />
                  <span>{errors.email}</span>
                </p>
              ) : (
                <p className="text-[11px] text-slate-500 mt-1">
                  Serves as the unique login credential. Duplicates are prohibited.
                </p>
              )}
            </div>
          </div>

          {/* Child Account Initial Status */}
          <div className="px-4 py-3 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-slate-800">Initial Access Status</p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Set whether this field valuer account is active immediately.
              </p>
            </div>
            <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 shrink-0">
              <button
                type="button"
                onClick={() => setStatus('ACTIVE')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  status === 'ACTIVE'
                    ? 'bg-blue-600 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Active
              </button>
              <button
                type="button"
                onClick={() => setStatus('INACTIVE')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  status === 'INACTIVE'
                    ? 'bg-slate-700 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Inactive
              </button>
              <button
                type="button"
                onClick={() => setStatus('SUSPENDED')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  status === 'SUSPENDED'
                    ? 'bg-rose-600 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Suspend
              </button>
            </div>
          </div>
        </form>

        {/* Sticky Footer */}
        <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="add-child-valuer-form"
            className="px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs transition-colors cursor-pointer inline-flex items-center gap-1.5"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Issue Valuer Access ID</span>
          </button>
        </div>
      </div>
    </div>
  );
};
