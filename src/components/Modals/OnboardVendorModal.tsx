import React, { useState, useMemo, useEffect } from 'react';
import {
  X,
  Search,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Mail,
  Phone,
  KeyRound,
  ChevronDown,
  Check,
  Ban,
  Info,
} from 'lucide-react';
import {
  BankBranch,
  ParentVendor,
  ServiceTierMaster,
  AgencyTypeMaster,
  AgencyAgreement,
  BankEmployee,
} from '../../types';
import { INITIAL_AGENCY_TYPE_MASTERS } from '../../data/mockData';

interface OnboardVendorModalProps {
  branches?: BankBranch[];
  serviceTiers?: ServiceTierMaster[];
  agencyTypes?: AgencyTypeMaster[];
  agreements?: AgencyAgreement[];
  existingVendors?: ParentVendor[];
  employees?: BankEmployee[];
  isOpen: boolean;
  onClose: () => void;
  onSave: (vendor: ParentVendor) => void;
}

const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const PHONE_REGEX = /^(\+91[\-\s]?)?[6789]\d{9}$/;

export const OnboardVendorModal: React.FC<OnboardVendorModalProps> = ({
  branches = [],
  agreements = [],
  existingVendors = [],
  employees = [],
  isOpen,
  onClose,
  onSave,
}) => {
  // Use provided agreements directly from Agency Agreement Master (strictly no mock fallback)
  const availableAgreements = useMemo(() => {
    return (agreements || []).filter((a): a is AgencyAgreement => Boolean(a && a.agreementId));
  }, [agreements]);

  // Index existing agreements already linked to provisioned Agency User IDs to enforce strict uniqueness
  const linkedAgreementMap = useMemo(() => {
    const map = new Map<string, ParentVendor>();
    (existingVendors || []).forEach((v) => {
      if (v.agreementId) {
        map.set(v.agreementId.trim().toUpperCase(), v);
      }
    });
    return map;
  }, [existingVendors]);

  // Index all existing emails/userIDs across parent vendors, child valuers, and bank employees
  const existingUserIds = useMemo(() => {
    const idSet = new Set<string>();
    (existingVendors || []).forEach((v) => {
      if (v.userId) idSet.add(v.userId.trim().toLowerCase());
      if (v.primaryEmail) idSet.add(v.primaryEmail.trim().toLowerCase());
      (v.childAccounts || []).forEach((c) => {
        if (c.email) idSet.add(c.email.trim().toLowerCase());
      });
    });
    (employees || []).forEach((emp) => {
      if (emp.email) idSet.add(emp.email.trim().toLowerCase());
    });
    return idSet;
  }, [existingVendors, employees]);

  const [agreementSearchQuery, setAgreementSearchQuery] = useState('');
  const [isAgreementDropdownOpen, setIsAgreementDropdownOpen] = useState(false);
  const [selectedAgreement, setSelectedAgreement] = useState<AgencyAgreement | null>(null);

  const [agencyName, setAgencyName] = useState('');
  const [agencyType, setAgencyType] = useState('VALUER');
  const [agencyTypeName, setAgencyTypeName] = useState('Valuer');

  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');

  // User ID is strictly live synchronized with email ID
  const userId = email.trim();

  // Role: User Selection From RBAC Access matrix (Default: Vendor Parent Agency Admin)
  const [selectedRole, setSelectedRole] = useState<'VENDOR_PARENT_ADMIN' | 'VENDOR_FIELD_VALUER'>(
    'VENDOR_PARENT_ADMIN'
  );

  const [errors, setErrors] = useState<Record<string, string>>({});

  // Reset form when modal opens
  useEffect(() => {
    if (isOpen) {
      setAgreementSearchQuery('');
      setIsAgreementDropdownOpen(false);
      setSelectedAgreement(null);
      setAgencyName('');
      setAgencyType('VALUER');
      setAgencyTypeName('Valuer');
      setEmail('');
      setPhone('');
      setSelectedRole('VENDOR_PARENT_ADMIN');
      setErrors({});
    }
  }, [isOpen]);

  // Filter agreements matching search query
  const filteredAgreements = useMemo(() => {
    const q = agreementSearchQuery.trim().toLowerCase();
    if (!q) return availableAgreements;
    return availableAgreements.filter(
      (a) =>
        Boolean(a) &&
        ((a.agreementId || '').toLowerCase().includes(q) ||
          (a.agencyName || '').toLowerCase().includes(q) ||
          (a.agencyType || '').toLowerCase().includes(q) ||
          (a.agencyTypeName || '').toLowerCase().includes(q) ||
          (a.registrationNo || '').toLowerCase().includes(q))
    );
  }, [availableAgreements, agreementSearchQuery]);

  // Count unlinked/available agreements
  const unlinkedAgreementsCount = useMemo(() => {
    return availableAgreements.filter(
      (agr) => !linkedAgreementMap.has((agr.agreementId || '').trim().toUpperCase())
    ).length;
  }, [availableAgreements, linkedAgreementMap]);

  // Auto-match when user types or pastes exact Agreement ID
  useEffect(() => {
    const q = agreementSearchQuery.trim().toUpperCase();
    if (!q) return;

    const alreadyLinked = linkedAgreementMap.get(q);
    if (alreadyLinked) {
      setErrors((prev) => ({
        ...prev,
        agreementId: `Agreement ID ${q} is already linked to Agency User ID [${alreadyLinked.userId || alreadyLinked.agencyName}]. Duplicate creation is prohibited.`,
      }));
      return;
    }

    const exactMatch = availableAgreements.find(
      (a) => (a.agreementId || '').trim().toUpperCase() === q
    );

    if (
      exactMatch &&
      (!selectedAgreement || selectedAgreement.agreementId !== exactMatch.agreementId)
    ) {
      setSelectedAgreement(exactMatch);
      setAgencyName(exactMatch.agencyName || '');
      setAgencyType(exactMatch.agencyType || 'VALUER');
      setAgencyTypeName(exactMatch.agencyTypeName || exactMatch.agencyType || 'Valuer');
      if (exactMatch.emailId && !email) setEmail(exactMatch.emailId);
      if (exactMatch.mobileNo && !phone) setPhone(exactMatch.mobileNo);
      if (errors.agreementId) setErrors((prev) => ({ ...prev, agreementId: '' }));
    }
  }, [
    agreementSearchQuery,
    availableAgreements,
    linkedAgreementMap,
    email,
    phone,
    errors.agreementId,
    selectedAgreement,
  ]);

  // When user selects an Agreement from search dropdown
  const handleSelectAgreement = (agr: AgencyAgreement) => {
    const cleanAgrId = (agr.agreementId || '').trim().toUpperCase();
    const existing = linkedAgreementMap.get(cleanAgrId);

    if (existing) {
      setErrors((prev) => ({
        ...prev,
        agreementId: `Agreement ID ${agr.agreementId} is already linked to Agency User ID [${existing.userId || existing.agencyName}]. Duplicate creation with the same agreement is prohibited.`,
      }));
      return;
    }

    setSelectedAgreement(agr);
    setAgreementSearchQuery(agr.agreementId);
    setIsAgreementDropdownOpen(false);

    setAgencyName(agr.agencyName || '');
    setAgencyType(agr.agencyType || 'VALUER');
    setAgencyTypeName(agr.agencyTypeName || agr.agencyType || 'Valuer');

    if (agr.emailId && !email) {
      setEmail(agr.emailId);
    }
    if (agr.mobileNo && !phone) {
      setPhone(agr.mobileNo);
    }

    if (errors.agreementId) {
      setErrors((prev) => ({ ...prev, agreementId: '' }));
    }
  };

  const validate = () => {
    const errs: Record<string, string> = {};

    if (!selectedAgreement) {
      errs.agreementId = 'Please search and select a valid, unlinked Agreement ID from the Master';
    } else {
      const cleanAgrId = (selectedAgreement.agreementId || '').trim().toUpperCase();
      const existing = linkedAgreementMap.get(cleanAgrId);
      if (existing) {
        errs.agreementId = `Agreement ID ${selectedAgreement.agreementId} is already linked to Agency User ID [${existing.userId || existing.agencyName}]. Duplicate user creation for the same Agreement ID is prohibited.`;
      }
    }

    if (!agencyName.trim()) {
      errs.agreementId = 'Selected agreement does not have an Agency Name auto-filled from Master';
    }

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      errs.email = 'Email ID is required (User ID will match this email)';
    } else if (!EMAIL_REGEX.test(cleanEmail)) {
      errs.email = 'Please enter a valid email address';
    } else if (existingUserIds.has(cleanEmail)) {
      errs.email = `User ID / Email '${cleanEmail}' is already in use by an existing user. Duplicate User IDs are not allowed.`;
    }

    if (!phone.trim()) {
      errs.phone = 'Mobile number is required';
    } else if (!PHONE_REGEX.test(phone.trim().replace(/[\s\-]/g, ''))) {
      errs.phone = 'Please enter a valid 10-digit mobile number';
    }

    if (!selectedRole) {
      errs.role = 'Please select a role from RBAC Access matrix';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    if (!selectedAgreement) return;

    const agreementIdVal = selectedAgreement.agreementId;
    const prefixName = (agencyName || 'VEND')
      .replace(/[^a-zA-Z0-9]/g, '')
      .substring(0, 4)
      .toUpperCase();
    const uniqueParentVendorId =
      selectedAgreement.linkedVendorId ||
      selectedAgreement.parentVendorId ||
      `PVEN-${prefixName}-${Date.now().toString().slice(-3)}`;

    const newVendorUser: ParentVendor = {
      parentVendorId: uniqueParentVendorId,
      agencyName: agencyName.trim(),
      agencyType: agencyType || 'VALUER',
      agencyTypeName: agencyTypeName || agencyType || 'Valuer',
      corporateCin: selectedAgreement.corporateCin || 'U74140KA2026PTC099123',
      ibbiFirmRegistration: selectedAgreement.registrationNo || 'IBBI/RV-E/02/2026/1109',
      empanelmentDate:
        selectedAgreement.contractStartDate || new Date().toISOString().split('T')[0],
      contractExpiryDate: selectedAgreement.contractExpiryDate || '2027-12-31',
      status: 'ACTIVE',
      primaryEmail: email.trim(),
      userId: email.trim(),
      primaryPhone: phone.trim(),
      contactPerson: selectedAgreement.agencyPrincipalName || agencyName.trim(),
      address: selectedAgreement.serviceGeoLimit || 'Corporate Office',
      city: 'Bengaluru',
      slaHours: 24,
      baseFee: selectedAgreement.tariffs?.[0]?.charge || 7500,
      agreementId: agreementIdVal,
      agreementStatus: selectedAgreement.status || 'Active',
      role: selectedRole,
      performanceRating: 5.0,
      totalValuationsCompleted: 0,
      activeRequestsCount: 0,
      mappedBranchCodes:
        selectedAgreement.serviceBranchCodes ||
        (branches.length > 0
          ? branches.slice(0, 3).map((b) => b.branchCode)
          : ['BLR-HSR', 'BLR-MGR', 'MUM-BKC']),
      childAccounts: [],
    };

    onSave(newVendorUser);
    onClose();
  };

  if (!isOpen) return null;

  const inputBaseClass =
    'w-full px-3 py-2 text-xs text-slate-900 bg-white border rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/15 transition-colors';

  const isSubmitDisabled = !selectedAgreement || availableAgreements.length === 0;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white w-full max-w-2xl rounded-xl border border-slate-200 shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
        {/* Sticky Header (Project Modal Template) */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0 bg-white">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
              <KeyRound className="w-4.5 h-4.5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-bold text-slate-900 leading-tight truncate">
                Create Agency User ID
              </h3>
              <p className="text-xs text-slate-500 mt-0.5 truncate">
                Link an approved Master Agreement to provision portal access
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

        {/* Scrollable Form Body */}
        <form
          id="onboard-vendor-form"
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto p-6 space-y-5"
        >
          {/* Availability Notice */}
          {availableAgreements.length === 0 ? (
            <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-2.5 text-xs text-amber-900">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <div className="font-semibold text-amber-900">
                  No Registered Agreements in Master
                </div>
                <p className="text-[11px] text-amber-800 leading-relaxed">
                  Register and approve an agreement in <strong>Agency Agreements</strong> first
                  before creating an Agency User ID.
                </p>
              </div>
            </div>
          ) : unlinkedAgreementsCount === 0 && !selectedAgreement ? (
            <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-2.5 text-xs text-amber-900">
              <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <div className="font-semibold text-amber-900">
                  All Master Agreements Already Provisioned
                </div>
                <p className="text-[11px] text-amber-800 leading-relaxed">
                  All <strong>{availableAgreements.length}</strong> approved agreements already
                  have a primary Agency User ID. Register a new agreement in Agency Agreements to
                  onboard another agency.
                </p>
              </div>
            </div>
          ) : null}

          {/* Row 1: Master-Linked Agreement ID */}
          {selectedAgreement ? (
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs min-w-0">
                  <span className="font-mono font-bold text-slate-900">
                    {selectedAgreement.agreementId}
                  </span>
                  <span className="text-slate-300">·</span>
                  <span className="font-semibold text-emerald-700">
                    {selectedAgreement.status} Agreement
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedAgreement(null);
                    setAgreementSearchQuery('');
                    setAgencyName('');
                    setAgencyType('VALUER');
                    setAgencyTypeName('Valuer');
                    if (errors.agreementId) setErrors((prev) => ({ ...prev, agreementId: '' }));
                  }}
                  className="text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline cursor-pointer shrink-0"
                >
                  Change Agreement
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-white p-3 rounded-lg border border-slate-200">
                <div>
                  <span className="text-[11px] text-slate-500 block">Agency Name</span>
                  <span className="font-semibold text-slate-900 block truncate">
                    {selectedAgreement.agencyName}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 block">Agency Type</span>
                  <span className="font-semibold text-slate-900 block truncate">
                    {selectedAgreement.agencyTypeName || selectedAgreement.agencyType}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 block">Principal Signatory</span>
                  <span className="font-medium text-slate-800 block truncate">
                    {selectedAgreement.agencyPrincipalName || 'N/A'}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 block">Contract Expiry</span>
                  <span className="font-medium text-slate-800 tabular-nums">
                    {selectedAgreement.contractExpiryDate || 'N/A'}
                  </span>
                </div>
                {selectedAgreement.registrationNo && (
                  <div className="col-span-2 sm:col-span-4 pt-2 border-t border-slate-100 text-[11px] text-slate-600">
                    <span className="text-slate-500">Registration / IBBI: </span>
                    <span className="font-mono font-medium text-slate-800">
                      {selectedAgreement.registrationNo}
                    </span>
                  </div>
                )}
              </div>

              {selectedAgreement.serviceBranchCodes &&
                selectedAgreement.serviceBranchCodes.length > 0 && (
                  <div className="text-[11px] text-slate-600 flex items-center gap-1.5 flex-wrap">
                    <span className="font-semibold text-slate-700">
                      Mapped Branches ({selectedAgreement.serviceBranchCodes.length}):
                    </span>
                    <span className="font-mono text-slate-700">
                      {selectedAgreement.serviceBranchCodes.join(', ')}
                    </span>
                  </div>
                )}
            </div>
          ) : (
            <div className="relative">
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Agreement ID <span className="text-rose-500">*</span>
                </label>
                <span className="text-[11px] text-slate-500 tabular-nums">
                  {unlinkedAgreementsCount} unlinked available
                </span>
              </div>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder={
                    availableAgreements.length === 0
                      ? 'No agreements registered in Master...'
                      : 'Search or enter Agreement ID (e.g. AGR-2026-001)...'
                  }
                  value={agreementSearchQuery}
                  disabled={availableAgreements.length === 0}
                  onChange={(e) => {
                    setAgreementSearchQuery(e.target.value);
                    setIsAgreementDropdownOpen(true);
                    if (errors.agreementId) setErrors((prev) => ({ ...prev, agreementId: '' }));
                  }}
                  onFocus={() => {
                    if (availableAgreements.length > 0) setIsAgreementDropdownOpen(true);
                  }}
                  className={`${inputBaseClass} pl-8 pr-8 font-mono font-semibold disabled:bg-slate-100 disabled:text-slate-500 ${
                    errors.agreementId
                      ? 'border-rose-400 bg-rose-50/30 focus:border-rose-500'
                      : 'border-slate-200 focus:border-blue-500'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setIsAgreementDropdownOpen(!isAgreementDropdownOpen)}
                  disabled={availableAgreements.length === 0}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer disabled:cursor-not-allowed"
                >
                  <ChevronDown
                    className={`w-4 h-4 transition-transform ${
                      isAgreementDropdownOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
              </div>

              {errors.agreementId && (
                <p className="text-[11px] text-rose-600 font-medium mt-1 flex items-start gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>{errors.agreementId}</span>
                </p>
              )}

              {/* Master Agreements Dropdown Results */}
              {isAgreementDropdownOpen && availableAgreements.length > 0 && (
                <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-lg shadow-lg z-20 max-h-56 overflow-y-auto divide-y divide-slate-100">
                  <div className="px-3 py-2 bg-slate-50 text-[11px] font-semibold text-slate-500 flex items-center justify-between border-b border-slate-200">
                    <span>Approved Agreements ({filteredAgreements.length})</span>
                    <span>Select unlinked agreement</span>
                  </div>

                  {filteredAgreements.length === 0 ? (
                    <div className="p-4 text-center text-xs text-slate-400">
                      No master agreements match &quot;{agreementSearchQuery}&quot;
                    </div>
                  ) : (
                    filteredAgreements.map((agr) => {
                      const cleanAgrId = (agr.agreementId || '').trim().toUpperCase();
                      const existingVendor = linkedAgreementMap.get(cleanAgrId);
                      const isAlreadyLinked = Boolean(existingVendor);
                      const isSelected = selectedAgreement?.agreementId === agr.agreementId;

                      return (
                        <div
                          key={agr.agreementId}
                          onClick={() => {
                            if (!isAlreadyLinked) {
                              handleSelectAgreement(agr);
                            }
                          }}
                          className={`px-3 py-2.5 transition-colors flex items-center justify-between gap-3 ${
                            isAlreadyLinked
                              ? 'bg-slate-50/70 opacity-60 cursor-not-allowed'
                              : isSelected
                              ? 'bg-blue-50 cursor-pointer'
                              : 'hover:bg-slate-50 cursor-pointer'
                          }`}
                          title={
                            isAlreadyLinked
                              ? `Already linked to Agency User: ${existingVendor?.agencyName} (${existingVendor?.userId || existingVendor?.primaryEmail})`
                              : 'Click to select and auto-fill agency profile'
                          }
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-mono text-xs font-semibold text-blue-700">
                                {agr.agreementId}
                              </span>
                              <span className="font-semibold text-slate-900 text-xs">
                                {agr.agencyName}
                              </span>
                              {isAlreadyLinked && (
                                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-rose-600">
                                  <Ban className="w-3 h-3" />
                                  <span>Already Provisioned</span>
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5">
                              <span>{agr.agencyTypeName || agr.agencyType}</span>
                              <span>·</span>
                              <span>{agr.agencyPrincipalName || 'N/A'}</span>
                              <span>·</span>
                              <span
                                className={`font-medium ${
                                  agr.status === 'Active' ? 'text-emerald-600' : 'text-amber-600'
                                }`}
                              >
                                {agr.status}
                              </span>
                            </div>
                          </div>
                          {isSelected && <Check className="w-4 h-4 text-blue-600 shrink-0" />}
                          {isAlreadyLinked && (
                            <span className="text-[11px] text-slate-500 font-mono truncate max-w-[160px] shrink-0">
                              {existingVendor?.userId || existingVendor?.primaryEmail}
                            </span>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          )}

          {/* Row 2: Agency Name & Agency Type (Auto-filled from Agreement) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Agency Name
              </label>
              <input
                type="text"
                value={agencyName}
                readOnly
                disabled
                placeholder="Auto-filled from Master Agreement"
                className="w-full px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 border border-slate-200 rounded-lg cursor-not-allowed"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Agency Type
              </label>
              <input
                type="text"
                value={
                  selectedAgreement
                    ? agencyTypeName && agencyType
                      ? `${agencyTypeName} (${agencyType})`
                      : agencyTypeName || agencyType
                    : ''
                }
                readOnly
                disabled
                placeholder="Auto-filled from Master Agreement"
                className="w-full px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 border border-slate-200 rounded-lg cursor-not-allowed"
              />
            </div>
          </div>

          {/* Row 3: Email ID & Mobile Number */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Email ID <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Mail className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="email"
                  placeholder="e.g. contracts@agency-india.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errors.email) setErrors((prev) => ({ ...prev, email: '' }));
                  }}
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
                Mobile Number <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="tel"
                  placeholder="e.g. 9845012345"
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    if (errors.phone) setErrors((prev) => ({ ...prev, phone: '' }));
                  }}
                  className={`${inputBaseClass} pl-8 tabular-nums ${
                    errors.phone
                      ? 'border-rose-400 bg-rose-50/30 focus:border-rose-500'
                      : 'border-slate-200 focus:border-blue-500'
                  }`}
                />
              </div>
              {errors.phone && (
                <p className="text-[11px] text-rose-600 font-medium mt-1">{errors.phone}</p>
              )}
            </div>
          </div>

          {/* Row 4: Login User ID (Mirrors Email ID) */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Login User ID
            </label>
            <input
              type="text"
              readOnly
              disabled
              value={userId}
              placeholder="Automatically mirrors the Email ID entered above"
              className="w-full px-3 py-2 text-xs font-mono font-semibold text-slate-700 bg-slate-100 border border-slate-200 rounded-lg cursor-not-allowed"
            />
            <p className="text-[11px] text-slate-400 mt-1">
              Login User ID is synced to the official Email ID. Duplicate User IDs are prohibited.
            </p>
          </div>

          {/* Row 5: RBAC Role Selection & Permissions Preview */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              RBAC Portal Role <span className="text-rose-500">*</span>
            </label>
            <select
              value={selectedRole}
              onChange={(e) => setSelectedRole(e.target.value as any)}
              className={`${inputBaseClass} border-slate-200 focus:border-blue-500 font-medium cursor-pointer`}
            >
              <option value="VENDOR_PARENT_ADMIN">
                Vendor Parent Agency Admin (Full Agency Portal Access)
              </option>
              <option value="VENDOR_FIELD_VALUER">
                Branch Child Field Valuer (Inspection &amp; Report Submission)
              </option>
            </select>

            <div className="mt-3 px-4 py-3 rounded-lg bg-slate-50 border border-slate-200 space-y-2">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold text-slate-700">
                  Included Permissions (
                  {selectedRole === 'VENDOR_PARENT_ADMIN'
                    ? 'Vendor Parent Agency Admin'
                    : 'Field Valuer'}
                  )
                </span>
                <span className="text-slate-500">All mapped branches</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px] text-slate-600">
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>Agency Portal Dashboard</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>Mandate Acceptance (4h SLA)</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>Submit Valuation &amp; Coordinates</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>Query Revert &amp; Verification</span>
                </div>
              </div>
            </div>
          </div>
        </form>

        {/* Sticky Footer (Project Modal Template) */}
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
            form="onboard-vendor-form"
            disabled={isSubmitDisabled}
            className={`px-5 py-2 text-xs font-semibold rounded-lg transition-colors inline-flex items-center gap-1.5 ${
              isSubmitDisabled
                ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                : 'text-white bg-blue-600 hover:bg-blue-700 shadow-xs cursor-pointer'
            }`}
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>Create Agency User ID</span>
          </button>
        </div>
      </div>
    </div>
  );
};
