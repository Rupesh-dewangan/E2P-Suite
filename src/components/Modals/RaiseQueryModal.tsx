import React, { useState } from 'react';
import {
  X,
  MessageSquare,
  AlertCircle,
  Send,
  FileQuestion,
  HelpCircle,
  HardHat,
  Building2,
  Lock,
} from 'lucide-react';
import { Priority, UserProfile, ValuationApplication, ParentVendor, VendorAssignment } from '../../types';

interface RaiseQueryModalProps {
  isOpen: boolean;
  onClose: () => void;
  appId: string;
  application?: ValuationApplication;
  currentUser?: UserProfile | null;
  defaultVendorId?: string;
  onRaise: (
    appId: string,
    subject: string,
    category: any,
    message: string,
    recipient: string,
    priority: Priority,
    targetVendorId?: string,
    targetVendorName?: string,
    collateralId?: string
  ) => void;
}

export const RaiseQueryModal: React.FC<RaiseQueryModalProps> = ({
  isOpen,
  onClose,
  appId,
  application,
  currentUser,
  defaultVendorId,
  onRaise,
}) => {
  const isVendorUser =
    currentUser?.role === 'VENDOR_PARENT_ADMIN' ||
    currentUser?.role === 'VENDOR_FIELD_VALUER' ||
    currentUser?.userType === 'VENDOR_USER' ||
    Boolean(currentUser?.parentVendorId);

  const assignedVendors = application?.assignedVendors || (application?.vendor ? [application.vendor] : []);
  const collaterals = application?.collateralsList || [
    {
      collateralId: application?.collateralId || 'COL-001',
      propertyType: application?.collateral?.propertyType || 'Property',
      propertyAddress: application?.collateral?.propertyAddress || '',
      city: application?.collateral?.city || '',
      assignedVendors: assignedVendors,
    },
  ];

  const initialVendor =
    defaultVendorId || currentUser?.parentVendorId || (assignedVendors.length > 0 ? assignedVendors[0].parentVendorId : 'ALL');

  const [subject, setSubject] = useState(
    isVendorUser
      ? 'Missing Property Title Document / Clarification Required'
      : 'Valuation Rate Discrepancy / Boundary Verification'
  );
  const [category, setCategory] = useState<
    'Document Missing' | 'Rate Discrepancy' | 'Boundary Verification' | 'Area Mismatch' | 'Site Access / Contact Issue' | 'General'
  >(isVendorUser ? 'Document Missing' : 'Rate Discrepancy');

  const [targetVendorId, setTargetVendorId] = useState<string>(initialVendor);
  const [selectedCollateralId, setSelectedCollateralId] = useState<string>('ALL');
  const [recipient, setRecipient] = useState(
    isVendorUser ? 'Branch Loan Sourcing Officer & Operations' : 'Selected Empanelled Valuer'
  );
  const [message, setMessage] = useState('');
  const [priority, setPriority] = useState<Priority>('HIGH');
  const [errors, setErrors] = useState<Record<string, string>>({});

  if (!isOpen) return null;

  const quickTemplates = isVendorUser
    ? [
        {
          label: 'Missing e-Khata / Title Deed',
          cat: 'Document Missing' as const,
          sub: 'Missing Certified Title Deed / e-Khata Extract for Boundary Check',
          msg: 'Dear Loan Operations Team, the uploaded document repository is missing the certified title sale deed / latest e-Khata certificate required for physical boundary verification. Please upload the required annexure.',
        },
        {
          label: 'Approved Sanction Plan Missing',
          cat: 'Document Missing' as const,
          sub: 'Municipal Approved Sanction Plan / OC Not Available in Repository',
          msg: 'Please provide the municipal/BDA approved floor sanction plan and occupancy certificate to verify authorized built-up area and setbacks.',
        },
        {
          label: 'Site Access / Borrower Contact',
          cat: 'Site Access / Contact Issue' as const,
          sub: 'Unable to Reach Borrower for Physical Site Inspection',
          msg: 'The borrower contact number is switched off / unreachable. Please provide alternate contact details or confirm site access timings.',
        },
        {
          label: 'Physical Boundary Mismatch',
          cat: 'Boundary Verification' as const,
          sub: 'Physical Site Boundaries Differ from Sale Deed Schedule',
          msg: 'During physical survey, the Northern boundary was observed to be adjacent to a 30ft road, whereas deed schedule states 40ft road. Clarification required.',
        },
      ]
    : [
        {
          label: 'Guidance Value Variance',
          cat: 'Rate Discrepancy' as const,
          sub: 'Valuation Rate Exceeds Prevailing Guidance Rate by >25%',
          msg: 'Please provide justification for the assessed rate per sq.ft as it exceeds the prevailing government guidance rate by more than 25%.',
        },
        {
          label: 'Carpet Area Calculation',
          cat: 'Area Mismatch' as const,
          sub: 'Discrepancy in Carpet vs Super Built-up Area Ratio',
          msg: 'The carpet area efficiency ratio reported is 92%, which appears higher than standard residential typology (80-85%). Please clarify.',
        },
        {
          label: 'Additional Document Dispatched',
          cat: 'Document Missing' as const,
          sub: 'Additional Title Deed & Encumbrance Certificate Dispatched',
          msg: 'We have uploaded the latest certified Encumbrance Certificate (Form 15) and revised sanction plan to the document center for your review.',
        },
      ];

  const handleApplyTemplate = (tpl: typeof quickTemplates[0]) => {
    setCategory(tpl.cat);
    setSubject(tpl.sub);
    setMessage(tpl.msg);
    if (errors.subject) setErrors((prev) => ({ ...prev, subject: '' }));
    if (errors.message) setErrors((prev) => ({ ...prev, message: '' }));
  };

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!subject.trim()) {
      errs.subject = 'Query subject is required';
    }
    if (!message.trim()) {
      errs.message = 'Detailed message is required';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const effectiveVendorId = isVendorUser
      ? currentUser?.parentVendorId || targetVendorId || (assignedVendors.length > 0 ? assignedVendors[0].parentVendorId : 'ALL')
      : targetVendorId;

    const chosenVendor = assignedVendors.find((v) => v.parentVendorId === effectiveVendorId);
    const targetVendorName =
      effectiveVendorId === 'ALL'
        ? 'All Empanelled Valuers (Broadcast)'
        : currentUser?.agencyName || chosenVendor?.agencyName || chosenVendor?.vendorName || recipient;

    onRaise(
      appId,
      subject.trim(),
      category,
      message.trim(),
      isVendorUser ? 'Bank Operations & Credit Team' : targetVendorName,
      priority,
      effectiveVendorId,
      targetVendorName,
      selectedCollateralId
    );
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center shadow-xs">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                {isVendorUser ? 'Raise Clarification Query to Bank' : 'Start Vendor-Specific Query Thread'}
              </h2>
              <p className="text-[11px] text-slate-500 font-medium">Application ID: <strong className="text-slate-800">{appId}</strong></p>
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
          {/* Quick Presets */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5 flex items-center gap-1">
              <FileQuestion className="w-3.5 h-3.5 text-amber-600" />
              <span>Quick Query Templates</span>
            </label>
            <div className="flex flex-wrap gap-1.5">
              {quickTemplates.map((tpl, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => handleApplyTemplate(tpl)}
                  className="text-[11px] font-semibold bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 px-2.5 py-1 rounded-md transition-colors text-left cursor-pointer"
                >
                  + {tpl.label}
                </button>
              ))}
            </div>
          </div>

          {/* Vendor-Wise Segregation Selector (Bank User) */}
          {!isVendorUser && (
            <div className="bg-amber-50/60 border border-amber-200 rounded-xl p-3">
              <label className="block text-xs font-bold text-amber-950 mb-1 flex items-center gap-1.5">
                <HardHat className="w-3.5 h-3.5 text-amber-700" />
                <span>Target Vendor Channel (Segregated Thread) *</span>
              </label>
              <select
                value={targetVendorId}
                onChange={(e) => {
                  setTargetVendorId(e.target.value);
                  const vObj = assignedVendors.find((v) => v.parentVendorId === e.target.value);
                  if (vObj) setRecipient(vObj.agencyName || vObj.vendorName);
                }}
                className="w-full bg-white border border-amber-300 rounded-lg px-3 py-2 text-xs font-bold text-slate-900 focus:outline-hidden focus:border-amber-500"
              >
                {assignedVendors.map((v, vIdx) => (
                  <option key={`${v.parentVendorId || 'vendor'}-${v.assignmentId || v.requestId || vIdx}`} value={v.parentVendorId}>
                    {v.agencyName || v.vendorName} ({v.valuerName} - {v.valuerContact})
                  </option>
                ))}
                <option value="ALL">🌐 Broadcast to All Assigned Valuers</option>
              </select>
              <p className="text-[11px] text-amber-800 mt-1 flex items-center gap-1">
                <Lock className="w-3 h-3 text-amber-600" />
                <span>This query will open a dedicated chat thread with the selected agency.</span>
              </p>
            </div>
          )}

          {/* Collateral Association */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-blue-600" />
              <span>Related Collateral / Property</span>
            </label>
            <select
              value={selectedCollateralId}
              onChange={(e) => setSelectedCollateralId(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-semibold text-slate-900 focus:border-amber-500 focus:outline-hidden bg-slate-50"
            >
              <option value="ALL">All Collaterals (General)</option>
              {collaterals.map((col, idx) => (
                <option key={col.collateralId || idx} value={col.collateralId || `COL-00${idx + 1}`}>
                  {col.collateralId || `Property #${idx + 1}`}: {col.propertyType} ({col.city || col.propertyAddress?.slice(0, 25)})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Query Subject *</label>
            <input
              type="text"
              placeholder="e.g. Missing certified sale deed for boundary check"
              value={subject}
              onChange={(e) => {
                setSubject(e.target.value);
                if (errors.subject) setErrors((prev) => ({ ...prev, subject: '' }));
              }}
              className={`w-full px-3 py-2 border rounded-lg text-xs font-medium focus:outline-hidden bg-slate-50 ${
                errors.subject ? 'border-rose-400 bg-rose-50/40' : 'border-slate-200 focus:border-amber-500'
              }`}
            />
            {errors.subject && (
              <p className="text-[11px] text-rose-600 font-semibold mt-1 flex items-center gap-1">
                <AlertCircle className="w-3 h-3" />
                <span>{errors.subject}</span>
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Query Category *</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as any)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-medium focus:border-amber-500 focus:outline-hidden bg-slate-50"
              >
                <option value="Document Missing">Document Missing / Additional Requirement</option>
                <option value="Boundary Verification">Boundary Verification</option>
                <option value="Site Access / Contact Issue">Site Access / Contact Issue</option>
                <option value="Rate Discrepancy">Rate Discrepancy vs Guidance Value</option>
                <option value="Area Mismatch">Area & Efficiency Mismatch</option>
                <option value="General">General Clarification</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Turnaround Priority</label>
              <div className="grid grid-cols-4 gap-1.5">
                {(['LOW', 'MEDIUM', 'HIGH', 'URGENT'] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPriority(p)}
                    className={`py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                      priority === p
                        ? 'bg-amber-600 text-white border-amber-600 shadow-xs'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Detailed Query Message <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={3}
              placeholder="Describe the missing document, technical question, or boundary clarification in detail..."
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                if (errors.message) setErrors((prev) => ({ ...prev, message: '' }));
              }}
              className={`w-full px-3 py-2 border rounded-lg text-xs font-medium focus:outline-hidden bg-slate-50 ${
                errors.message ? 'border-rose-400 bg-rose-50/40' : 'border-slate-200 focus:border-amber-500'
              }`}
            />
            {errors.message && (
              <p className="text-[11px] text-rose-600 font-semibold mt-1 flex items-center gap-1">
                <AlertCircle className="w-3 h-3" />
                <span>{errors.message}</span>
              </p>
            )}
          </div>

          <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-lg transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs rounded-lg flex items-center gap-1.5 shadow-md shadow-amber-500/20 transition-all cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Submit Query</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
