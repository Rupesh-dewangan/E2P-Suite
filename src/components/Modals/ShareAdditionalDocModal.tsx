import React, { useState } from 'react';
import {
  X,
  Share2,
  FileText,
  Building2,
  Upload,
  CheckCircle2,
  AlertCircle,
  HardHat,
  Send,
  FileCheck2,
  Clock,
  HelpCircle,
  Plus,
} from 'lucide-react';
import {
  ValuationApplication,
  ParentVendor,
  VendorAssignment,
  ApplicationDocument,
  DocumentCategory,
  Priority,
} from '../../types';

interface ShareAdditionalDocModalProps {
  application: ValuationApplication;
  isOpen: boolean;
  onClose: () => void;
  onShareDocument: (
    appId: string,
    newDoc: ApplicationDocument,
    targetVendorIds: string[],
    instructionNotes: string
  ) => void;
}

export const ShareAdditionalDocModal: React.FC<ShareAdditionalDocModalProps> = ({
  application,
  isOpen,
  onClose,
  onShareDocument,
}) => {
  const assignedVendors = application?.assignedVendors || (application?.vendor ? [application.vendor] : []);
  const collaterals = application?.collateralsList || [
    {
      collateralId: application?.collateralId || 'COL-001',
      propertyType: application?.collateral?.propertyType || 'Residential Property',
      propertyAddress: application?.collateral?.propertyAddress || '',
      city: application?.collateral?.city || '',
      assignedVendors: assignedVendors,
    },
  ];

  // State
  const [shareMode, setShareMode] = useState<'DISPATCH_FILE' | 'REQUIREMENT_NOTICE'>('DISPATCH_FILE');
  const [selectedVendorIds, setSelectedVendorIds] = useState<string[]>(
    assignedVendors.map((v) => v.parentVendorId)
  );
  const [selectedCollateralId, setSelectedCollateralId] = useState<string>('ALL');
  const [docTitle, setDocTitle] = useState('');
  const [category, setCategory] = useState<DocumentCategory>('Technical & Approvals');
  const [fileName, setFileName] = useState('Revised_Sanction_Plan_2026.pdf');
  const [instructionNotes, setInstructionNotes] = useState('');
  const [priority, setPriority] = useState<Priority>('HIGH');
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Quick Preset Templates for post-submission documents
  const documentPresets = [
    {
      title: 'Latest Encumbrance Certificate (Form 15 - 30 Years)',
      category: 'Title & Legal',
      fileName: 'Form15_Encumbrance_Certificate_30Y.pdf',
      note: 'Updated sub-registrar Form 15 NIL encumbrance certificate for previous 30 years provided by borrower.',
    },
    {
      title: 'BBMP / Municipal Revised Sanctioned Plan & OC',
      category: 'Technical & Approvals',
      fileName: 'Sanction_Plan_BDA_Approved_RevB.pdf',
      note: 'Municipal approved building sanction plan with revised floor-wise setback demarcations.',
    },
    {
      title: 'Tahsildar Mutation Register Extract & 7/12 RTC',
      category: 'Title & Legal',
      fileName: 'Mutation_Extract_RTC_2026.pdf',
      note: 'Revenue mutation register copy evidencing clear title chain and land conversion order.',
    },
    {
      title: 'Borrower Site Access Authorization Letter',
      category: 'KYC & Loan',
      fileName: 'Borrower_Site_Inspection_NOC.pdf',
      note: 'Signed consent and alternate contact number for physical property survey and measurements.',
    },
  ];

  const handleApplyPreset = (p: typeof documentPresets[0]) => {
    setDocTitle(p.title);
    setCategory(p.category);
    setFileName(p.fileName);
    setInstructionNotes(p.note);
    if (errors.docTitle) setErrors((prev) => ({ ...prev, docTitle: '' }));
  };

  const handleToggleVendor = (vendorId: string) => {
    setSelectedVendorIds((prev) =>
      prev.includes(vendorId) ? prev.filter((id) => id !== vendorId) : [...prev, vendorId]
    );
    if (errors.vendors) setErrors((prev) => ({ ...prev, vendors: '' }));
  };

  const handleSelectAllVendors = () => {
    if (selectedVendorIds.length === assignedVendors.length) {
      setSelectedVendorIds([]);
    } else {
      setSelectedVendorIds(assignedVendors.map((v) => v.parentVendorId));
    }
    if (errors.vendors) setErrors((prev) => ({ ...prev, vendors: '' }));
  };

  const validate = () => {
    const errs: Record<string, string> = {};
    if (selectedVendorIds.length === 0) {
      errs.vendors = 'Select at least one vendor to share this document with';
    }
    if (!docTitle.trim()) {
      errs.docTitle = 'Document title is required';
    } else if (docTitle.trim().length < 4) {
      errs.docTitle = 'Title must be at least 4 characters';
    }
    if (!fileName.trim()) {
      errs.fileName = 'File name is required';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const targetVendorNames = assignedVendors
      .filter((v) => selectedVendorIds.includes(v.parentVendorId))
      .map((v) => v.agencyName || v.vendorName);

    const collateralObj = collaterals.find((c) => c.collateralId === selectedCollateralId);
    const collateralName =
      selectedCollateralId === 'ALL'
        ? 'All Collaterals'
        : `${collateralObj?.collateralId || selectedCollateralId} - ${collateralObj?.propertyType || 'Property'}`;

    const newDoc: ApplicationDocument = {
      id: `DOC-POST-${Date.now().toString().slice(-4)}`,
      title: docTitle.trim(),
      category,
      fileName: fileName.trim(),
      fileSize: '3.6 MB',
      fileType: fileName.toLowerCase().endsWith('.dwg')
        ? 'DWG'
        : fileName.toLowerCase().endsWith('.jpg') || fileName.toLowerCase().endsWith('.png')
        ? 'JPG'
        : 'PDF',
      uploadedBy: 'Bank Loan Operations Officer',
      uploadedRole: 'Branch Operations',
      uploadedAt: new Date().toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
      verificationStatus: 'Verified',
      isSharedWithVendor: true,
      sharedWithVendors: true,
      collateralId: selectedCollateralId,
      collateralName,
      targetVendorIds: selectedVendorIds,
      targetVendorNames,
      sharedPostSubmission: true,
      sharedPostSubmissionDate: new Date().toLocaleString('en-IN'),
      additionalRequirementNotes: instructionNotes.trim() || 'Shared post-submission for technical verification.',
    };

    onShareDocument(application.id, newDoc, selectedVendorIds, instructionNotes.trim());
    onClose();
  };

  if (!isOpen || !application) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-xl w-full shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-gradient-to-r from-purple-50/80 to-blue-50/80">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-600 text-white flex items-center justify-center shadow-md shadow-purple-500/20">
              <Share2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">
                Share Additional Documents with Valuers
              </h2>
              <p className="text-[11px] text-slate-500 font-medium">
                Application: <strong className="text-slate-800">{application.id}</strong> • Customer: <strong className="text-slate-800">{application.customer.name}</strong>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          {/* Quick Preset Buttons */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wider flex items-center gap-1">
                <FileCheck2 className="w-3.5 h-3.5 text-purple-600" />
                <span>Quick Post-Submission Document Presets</span>
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {documentPresets.map((preset, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleApplyPreset(preset)}
                  className="text-left text-[11px] p-2 rounded-lg bg-purple-50/70 hover:bg-purple-100/80 border border-purple-200 text-purple-900 transition-colors flex items-start gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5 text-purple-600 shrink-0 mt-0.5" />
                  <span className="font-semibold line-clamp-1">{preset.title}</span>
                </button>
              ))}
            </div>
          </div>

          {/* 1. Target Vendor Selection (Multi-Vendor Aware) */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5">
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <HardHat className="w-4 h-4 text-purple-600" />
                <span>Select Target Empanelled Valuer(s)</span>
                <span className="text-rose-500">*</span>
              </label>
              <button
                type="button"
                onClick={handleSelectAllVendors}
                className="text-[11px] font-bold text-purple-700 hover:text-purple-900 cursor-pointer"
              >
                {selectedVendorIds.length === assignedVendors.length ? 'Deselect All' : 'Select All'}
              </button>
            </div>

            <div className="space-y-2">
              {assignedVendors.map((vendor, vIdx) => {
                const isSelected = selectedVendorIds.includes(vendor.parentVendorId);
                return (
                  <label
                    key={`${vendor.parentVendorId || 'vendor'}-${vendor.assignmentId || vIdx}`}
                    className={`flex items-center justify-between p-2.5 rounded-lg border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-purple-50/80 border-purple-300 ring-1 ring-purple-200'
                        : 'bg-white border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => handleToggleVendor(vendor.parentVendorId)}
                        className="w-4 h-4 text-purple-600 rounded border-slate-300 focus:ring-purple-500"
                      />
                      <div>
                        <div className="text-xs font-bold text-slate-900">
                          {vendor.agencyName || vendor.vendorName}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          Valuer: <strong>{vendor.valuerName}</strong> • {vendor.valuerContact} • Status: <span className="text-blue-700 font-medium">{vendor.vendorStatus}</span>
                        </div>
                      </div>
                    </div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                      ID: {vendor.parentVendorId}
                    </span>
                  </label>
                );
              })}
            </div>
            {errors.vendors && (
              <p className="text-[11px] text-rose-600 font-semibold mt-1.5 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5" />
                <span>{errors.vendors}</span>
              </p>
            )}
          </div>

          {/* 2. Collateral Association */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-blue-600" />
              <span>Associate with Collateral / Property</span>
            </label>
            <select
              value={selectedCollateralId}
              onChange={(e) => setSelectedCollateralId(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-semibold text-slate-900 focus:outline-hidden focus:border-purple-500"
            >
              <option value="ALL">All Collaterals (Common Application Documents)</option>
              {collaterals.map((col, idx) => (
                <option key={col.collateralId || idx} value={col.collateralId || `COL-00${idx + 1}`}>
                  {col.collateralId || `Property #${idx + 1}`}: {col.propertyType} - {col.city || col.propertyAddress?.slice(0, 30) || 'Collateral Property'}
                </option>
              ))}
            </select>
          </div>

          {/* 3. Document Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Document Title <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                placeholder="e.g. Revised Sanction Plan with Tahsildar Endorsement"
                value={docTitle}
                onChange={(e) => {
                  setDocTitle(e.target.value);
                  if (errors.docTitle) setErrors((prev) => ({ ...prev, docTitle: '' }));
                }}
                className={`w-full bg-slate-50 border rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-hidden ${
                  errors.docTitle ? 'border-rose-400 bg-rose-50/40' : 'border-slate-200 focus:border-purple-500'
                }`}
              />
              {errors.docTitle && (
                <p className="text-[11px] text-rose-600 font-semibold mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" />
                  <span>{errors.docTitle}</span>
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Document Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as any)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-semibold text-slate-900 focus:outline-hidden focus:border-purple-500"
              >
                <option value="Title & Legal">Title & Legal (Sale Deed, EC, Khata, Mutation)</option>
                <option value="Technical & Approvals">Technical & Approvals (Sanction Plan, OC, CC)</option>
                <option value="Valuation Report">Valuation Report & Annexures</option>
                <option value="Site Photos">Site Inspection Photos / Boundaries</option>
                <option value="KYC & Loan">KYC, Sanction Note & NOC Letters</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Attached File Name</label>
              <input
                type="text"
                value={fileName}
                onChange={(e) => setFileName(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-mono text-slate-900 focus:outline-hidden focus:border-purple-500"
              />
            </div>
          </div>

          {/* 4. Notes to Valuer Desk */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Notes to Valuer Desk
            </label>
            <textarea
              rows={2}
              placeholder="e.g. Please consider the attached revised setback dimensions for your valuation report."
              value={instructionNotes}
              onChange={(e) => setInstructionNotes(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-hidden focus:border-purple-500"
            />
          </div>

          {/* Footer */}
          <div className="pt-4 border-t border-slate-200 flex items-center justify-between">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-bold text-white bg-purple-600 hover:bg-purple-700 rounded-lg shadow-md shadow-purple-500/20 transition-all cursor-pointer flex items-center gap-1.5"
            >
              <Send className="w-4 h-4" />
              <span>Share & Notify Selected Valuer(s)</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
