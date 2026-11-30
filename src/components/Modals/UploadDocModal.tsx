import React, { useState, useEffect } from 'react';
import {
  X,
  Upload,
  FileText,
  Building2,
  HardHat,
  AlertCircle,
  CheckCircle2,
  Layers,
} from 'lucide-react';
import { DocumentCategory, ApplicationDocument, ValuationApplication } from '../../types';

interface UploadDocModalProps {
  isOpen: boolean;
  onClose: () => void;
  appId: string;
  application?: ValuationApplication;
  defaultCollateralId?: string;
  onUpload: (appId: string, doc: Partial<ApplicationDocument>) => void;
}

export const UploadDocModal: React.FC<UploadDocModalProps> = ({
  isOpen,
  onClose,
  appId,
  application,
  defaultCollateralId,
  onUpload,
}) => {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<DocumentCategory>('Technical & Approvals');
  const [fileName, setFileName] = useState('Khata_Extract_Property_2026.pdf');
  const [notes, setNotes] = useState('');
  const [selectedCollateralId, setSelectedCollateralId] = useState<string>(defaultCollateralId || 'ALL');
  const [vendorScope, setVendorScope] = useState<'ALL' | 'SPECIFIC'>('ALL');
  const [selectedVendorIds, setSelectedVendorIds] = useState<string[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (isOpen) {
      if (defaultCollateralId) {
        setSelectedCollateralId(defaultCollateralId);
      } else {
        setSelectedCollateralId('ALL');
      }
    }
  }, [defaultCollateralId, isOpen]);

  if (!isOpen) return null;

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

  const handleToggleVendor = (vId: string) => {
    setSelectedVendorIds((prev) =>
      prev.includes(vId) ? prev.filter((id) => id !== vId) : [...prev, vId]
    );
  };

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!title.trim()) {
      errs.title = 'Document title is required';
    } else if (title.trim().length < 3) {
      errs.title = 'Title must be at least 3 characters';
    }
    if (vendorScope === 'SPECIFIC' && selectedVendorIds.length === 0) {
      errs.vendors = 'Please select at least one vendor to tag';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const targetVendorNames =
      vendorScope === 'ALL'
        ? ['All Assigned Valuers']
        : assignedVendors
            .filter((v) => selectedVendorIds.includes(v.parentVendorId))
            .map((v) => v.agencyName || v.vendorName);

    const collateralObj = collaterals.find((c) => c.collateralId === selectedCollateralId);
    const collateralName =
      selectedCollateralId === 'ALL'
        ? 'All Collaterals'
        : `${collateralObj?.collateralId || selectedCollateralId} - ${collateralObj?.propertyType || 'Property'}`;

    const newDoc: Partial<ApplicationDocument> = {
      id: `DOC-${Date.now().toString().slice(-4)}`,
      title: title.trim(),
      category,
      fileName: fileName.trim() || 'Uploaded_Document.pdf',
      fileSize: '3.4 MB',
      fileType: fileName.endsWith('.jpg') || fileName.endsWith('.png') ? 'JPG' : 'PDF',
      uploadedBy: 'Rahul Sharma (Operations)',
      uploadedRole: 'Operations User',
      uploadedAt: new Date().toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
      verificationStatus: 'Verified',
      notes: notes.trim() || 'Uploaded during collateral investigation review.',
      collateralId: selectedCollateralId,
      collateralName,
      targetVendorIds: vendorScope === 'ALL' ? ['ALL'] : selectedVendorIds,
      targetVendorNames,
      isSharedWithVendor: true,
      sharedWithVendors: true,
    };

    onUpload(appId, newDoc);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-purple-600 text-white flex items-center justify-center shadow-xs">
              <Upload className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">Upload Collateral Document</h2>
              <p className="text-[11px] text-slate-500 font-medium">Target Application: <strong className="text-slate-800">{appId}</strong></p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          {/* Document Title */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Document Title <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              placeholder="e.g. BBMP Khata Certificate & Tax Endorsement"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (errors.title) setErrors((prev) => ({ ...prev, title: '' }));
              }}
              className={`w-full px-3 py-2 border rounded-lg text-xs font-medium focus:outline-hidden ${
                errors.title ? 'border-rose-400 bg-rose-50/40' : 'border-slate-200 focus:border-purple-500'
              }`}
            />
            {errors.title && (
              <p className="text-[11px] text-rose-600 font-semibold mt-1 flex items-center gap-1">
                <AlertCircle className="w-3 h-3" />
                <span>{errors.title}</span>
              </p>
            )}
          </div>

          {/* Collateral Association (Collateral Wise) */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-blue-600" />
              <span>Target Collateral / Property *</span>
            </label>
            <select
              value={selectedCollateralId}
              onChange={(e) => setSelectedCollateralId(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-semibold text-slate-900 focus:border-purple-500 focus:outline-hidden bg-slate-50"
            >
              <option value="ALL">All Collaterals (Common Application Documents)</option>
              {collaterals.map((col, idx) => (
                <option key={col.collateralId || idx} value={col.collateralId || `COL-00${idx + 1}`}>
                  {col.collateralId || `Property #${idx + 1}`}: {col.propertyType} - {col.city || col.propertyAddress?.slice(0, 30)}
                </option>
              ))}
            </select>
          </div>

          {/* Vendor Tagging / Visibility */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
            <label className="block text-xs font-bold text-slate-800 mb-1.5 flex items-center gap-1.5">
              <HardHat className="w-3.5 h-3.5 text-purple-600" />
              <span>Vendor Visibility & Tagging</span>
            </label>
            <div className="grid grid-cols-2 gap-2 mb-2">
              <button
                type="button"
                onClick={() => setVendorScope('ALL')}
                className={`py-1.5 px-2 rounded-lg text-xs font-bold border transition-colors ${
                  vendorScope === 'ALL'
                    ? 'bg-purple-600 text-white border-purple-600'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                All Assigned Valuers
              </button>
              <button
                type="button"
                onClick={() => setVendorScope('SPECIFIC')}
                className={`py-1.5 px-2 rounded-lg text-xs font-bold border transition-colors ${
                  vendorScope === 'SPECIFIC'
                    ? 'bg-purple-600 text-white border-purple-600'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                Tag Specific Valuer(s)
              </button>
            </div>

            {vendorScope === 'SPECIFIC' && (
              <div className="space-y-1.5 pt-1">
                {assignedVendors.length > 0 ? (
                  assignedVendors.map((v, i) => (
                    <label
                      key={`${v.parentVendorId || 'vendor'}-${v.assignmentId || i}`}
                      className="flex items-center gap-2 p-1.5 rounded-md bg-white border border-slate-200 text-xs font-medium text-slate-800 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={selectedVendorIds.includes(v.parentVendorId)}
                        onChange={() => handleToggleVendor(v.parentVendorId)}
                        className="w-3.5 h-3.5 text-purple-600 rounded border-slate-300"
                      />
                      <span>{v.agencyName || v.vendorName} ({v.valuerName})</span>
                    </label>
                  ))
                ) : (
                  <p className="text-[11px] text-slate-500">No external vendors currently assigned.</p>
                )}
                {errors.vendors && (
                  <p className="text-[11px] text-rose-600 font-semibold mt-1">{errors.vendors}</p>
                )}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Document Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as any)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-medium focus:border-purple-500 focus:outline-hidden bg-slate-50"
              >
                <option value="Title & Legal">Title & Legal (Sale Deed, EC, Khata)</option>
                <option value="Technical & Approvals">Technical & Approvals (Sanctioned Plan, OC, CC)</option>
                <option value="Valuation Report">Valuation Report & Certificates</option>
                <option value="Site Photos">Site Inspection Photos</option>
                <option value="KYC & Loan">Customer KYC & Sanction Note</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">File Name</label>
              <input
                type="text"
                value={fileName}
                onChange={(e) => setFileName(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono font-medium focus:border-purple-500 focus:outline-hidden bg-slate-50"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Remarks / Endorsement Notes</label>
            <textarea
              rows={2}
              placeholder="e.g. Scanned copy verified against original document presented at branch."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-medium focus:border-purple-500 focus:outline-hidden bg-slate-50"
            />
          </div>

          <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-100 text-slate-700 font-bold text-xs rounded-lg hover:bg-slate-200 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs rounded-lg flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload Document</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
