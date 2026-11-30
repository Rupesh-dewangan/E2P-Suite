import React, { useState } from 'react';
import {
  X,
  CheckCircle2,
  RotateCcw,
  MapPin,
  Camera,
  Users,
  ShieldCheck,
  UserCheck,
  Link2,
  FileText,
  Download,
} from 'lucide-react';
import {
  FiAssignment,
  FiBorrower,
  FiBorrowerAddress,
  FiVerificationUnit,
} from '../../types';
import {
  FI_ADDRESS_TYPE_LABELS,
  FI_BORROWER_ROLE_LABELS,
  FI_OCCUPANCY_LABELS,
  FI_REOPEN_REASONS,
} from '../../utils/fiStatusHelpers';

interface FiReportReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  borrower: FiBorrower;
  address: FiBorrowerAddress;
  unit?: FiVerificationUnit;
  assignment: FiAssignment;
  canApprove: boolean;
  onAcceptAndClose: (borrowerId: string, addressId: string, assignmentId: string, remarks: string) => void;
  onReopenReport: (
    borrowerId: string,
    addressId: string,
    assignmentId: string,
    reasonCategory: string,
    remarks: string
  ) => void;
}

export const FiReportReviewModal: React.FC<FiReportReviewModalProps> = ({
  isOpen,
  onClose,
  borrower,
  address,
  unit,
  assignment,
  canApprove,
  onAcceptAndClose,
  onReopenReport,
}) => {
  const [actionMode, setActionMode] = useState<'REVIEW' | 'REOPEN'>('REVIEW');
  const [remarks, setRemarks] = useState('');
  const [reopenReason, setReopenReason] = useState<string>(FI_REOPEN_REASONS[0]);

  if (!isOpen || !assignment.assessment) return null;

  const rpt = assignment.assessment;
  const isLinkedZeroCharge = Boolean(
    rpt.submissionType === 'LINKED' ||
      rpt.isLinkedZeroCharge ||
      assignment.submissionType === 'LINKED' ||
      assignment.isLinkedZeroCharge
  );
  const linkedTargetReqId = rpt.linkedToRequestId || assignment.linkedToRequestId;
  const isClosed = Boolean(assignment.isAccepted || assignment.status === 'Accepted');
  const linkedBorrowers = unit?.linkedBorrowers || assignment.linkedBorrowers || [
    {
      borrowerId: borrower.borrowerId,
      borrowerName: borrower.name,
      borrowerRole: borrower.role,
      addressId: address.addressId,
      addressType: address.addressType,
    },
  ];
  const verifCount = Math.max(1, assignment.verificationCount || linkedBorrowers.length || 1);

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white w-full max-w-4xl rounded-xl border border-slate-200 shadow-2xl flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-blue-700 tabular-nums">
                {assignment.requestId}
              </span>
              <span className="text-xs text-slate-400">·</span>
              <span className="text-xs font-semibold text-slate-600">
                Report {assignment.currentReportVersion || 'V1'}
              </span>
              {isLinkedZeroCharge ? (
                <span className="px-2 py-0.5 text-[11px] font-bold rounded-md border bg-indigo-50 text-indigo-700 border-indigo-200">
                  LINKED → {linkedTargetReqId || 'Sibling Request'} · ₹0
                </span>
              ) : (
                <span
                  className={`px-2 py-0.5 text-[11px] font-bold rounded-md border ${
                    rpt.outcome === 'POSITIVE'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : rpt.outcome === 'NEGATIVE'
                      ? 'bg-rose-50 text-rose-700 border-rose-200'
                      : 'bg-amber-50 text-amber-700 border-amber-200'
                  }`}
                >
                  {rpt.outcome === 'POSITIVE'
                    ? 'POSITIVE'
                    : rpt.outcome === 'NEGATIVE'
                    ? 'NEGATIVE'
                    : 'REFER TO CREDIT'}
                </span>
              )}
              {verifCount > 1 && (
                <span className="text-[11px] font-semibold text-indigo-700 tabular-nums">
                  · {verifCount} Borrowers Consolidated
                </span>
              )}
            </div>
            <h3 className="text-base font-bold text-slate-900 mt-0.5">
              {linkedBorrowers.map((lb) => lb.borrowerName).join(' & ')} —{' '}
              {FI_ADDRESS_TYPE_LABELS[address.addressType]}
            </h3>
            <p className="text-xs text-slate-500 tabular-nums">
              Investigated by {assignment.agencyName} · Submitted {rpt.submittedAt} · Investigation Fee:{' '}
              {isLinkedZeroCharge
                ? '₹0 (Zero Charge — Linked)'
                : `₹${assignment.vendorFee.toLocaleString('en-IN')}`}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {isLinkedZeroCharge ? (
            <div className="p-4 bg-indigo-50/70 border border-indigo-200 rounded-xl space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold text-indigo-900">
                <Link2 className="w-4 h-4 text-indigo-600" />
                Linked Submission — Zero Charge (₹0)
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                <div className="p-3 bg-white border border-indigo-100 rounded-lg">
                  <div className="text-[11px] text-slate-500">Linked Target Request ID</div>
                  <div className="font-mono font-bold text-indigo-700 mt-0.5 tabular-nums">
                    {linkedTargetReqId || '—'}
                  </div>
                </div>
                <div className="p-3 bg-white border border-indigo-100 rounded-lg">
                  <div className="text-[11px] text-slate-500">Target Borrower</div>
                  <div className="font-bold text-slate-900 mt-0.5">
                    {rpt.linkedToBorrowerName || assignment.linkedToBorrowerName || 'Primary Verified Unit'}
                  </div>
                </div>
                <div className="p-3 bg-white border border-indigo-100 rounded-lg">
                  <div className="text-[11px] text-slate-500">Billing / Investigation Fee</div>
                  <div className="font-bold text-indigo-700 mt-0.5 tabular-nums">
                    ₹0 (Excluded from Invoice)
                  </div>
                </div>
              </div>
              <div className="text-xs text-slate-700 pt-1">
                <strong>Agency Linking Remarks:</strong> {rpt.investigatorRemarks || rpt.premiseObservation}
              </div>
            </div>
          ) : (
            <>
          {/* Summary Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
              <div className="text-[11px] text-slate-500">Occupancy Status</div>
              <div className="text-xs font-bold text-slate-900 mt-0.5">
                {FI_OCCUPANCY_LABELS[rpt.occupancyStatus] || rpt.occupancyStatus}
              </div>
            </div>
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
              <div className="text-[11px] text-slate-500">Years at Address</div>
              <div className="text-xs font-bold text-slate-900 mt-0.5 tabular-nums">
                {rpt.yearsAtAddress} Years
              </div>
            </div>
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
              <div className="text-[11px] text-slate-500">Person Met</div>
              <div className="text-xs font-bold text-slate-900 mt-0.5">
                {rpt.personMet} ({rpt.relationshipToBorrower})
              </div>
            </div>
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
              <div className="text-[11px] text-slate-500">Distance / Signage</div>
              <div className="text-xs font-bold text-slate-900 mt-0.5 tabular-nums">
                {rpt.actualDistanceKm} km · {rpt.nameplateVisible ? 'Nameplate Seen' : 'No Signage'}
              </div>
            </div>
          </div>

          {/* Per-Borrower Verification Confirmations */}
          {rpt.borrowerVerifications && rpt.borrowerVerifications.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <UserCheck className="w-3.5 h-3.5 text-indigo-600" />
                Per-Borrower Verification Confirmation ({rpt.borrowerVerifications.length})
              </h4>
              <div className="border border-slate-200 rounded-lg overflow-hidden">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                    <tr>
                      <th className="px-3 py-2">Borrower</th>
                      <th className="px-3 py-2">Role & Type</th>
                      <th className="px-3 py-2">Verified</th>
                      <th className="px-3 py-2">Person Met / Remarks</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {rpt.borrowerVerifications.map((bv, idx) => (
                      <tr key={`${bv.borrowerId}-${idx}`}>
                        <td className="px-3 py-2 font-semibold text-slate-900">{bv.borrowerName}</td>
                        <td className="px-3 py-2 text-slate-600">
                          {FI_BORROWER_ROLE_LABELS[bv.borrowerRole]} ·{' '}
                          {FI_ADDRESS_TYPE_LABELS[bv.addressType]}
                        </td>
                        <td className="px-3 py-2">
                          <span
                            className={`px-2 py-0.5 text-[10px] font-semibold rounded border ${
                              bv.verified
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-rose-50 text-rose-700 border-rose-200'
                            }`}
                          >
                            {bv.verified ? 'Confirmed' : 'Not Confirmed'}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-slate-600">
                          {bv.personMet ? `${bv.personMet} — ` : ''}
                          {bv.remarks || '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Uploaded Report Document */}
          {rpt.uploadedReport && (
            <div className="p-4 bg-blue-50/60 border border-blue-200 rounded-xl flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-white border border-blue-200 flex items-center justify-center shrink-0">
                  <FileText className="w-4 h-4 text-blue-600" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900 truncate">
                    {rpt.uploadedReport.fileName}
                  </div>
                  <div className="text-[11px] text-slate-500 tabular-nums">
                    {rpt.uploadedReport.fileSize || 'Attached Document'} · Uploaded{' '}
                    {rpt.uploadedReport.uploadedAt}
                  </div>
                </div>
              </div>
              {rpt.uploadedReport.fileUrl ? (
                <a
                  href={rpt.uploadedReport.fileUrl}
                  download={rpt.uploadedReport.fileName}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-white hover:bg-blue-50 border border-blue-200 rounded-lg whitespace-nowrap shrink-0 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download Report
                </a>
              ) : (
                <span className="inline-flex items-center px-2.5 py-1 text-[11px] font-medium text-blue-800 bg-white border border-blue-200 rounded-lg whitespace-nowrap shrink-0">
                  File Metadata Recorded
                </span>
              )}
            </div>
          )}

          {/* Observations */}
          <div className="p-4 border border-slate-200 rounded-xl space-y-2">
            <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-blue-600" />
              Premise Observation & Investigator Findings
            </h4>
            <p className="text-xs text-slate-700 leading-relaxed">{rpt.premiseObservation}</p>
            {rpt.businessActivitySeen && (
              <p className="text-xs text-slate-600">
                <strong>Business Activity:</strong> {rpt.businessActivitySeen}
              </p>
            )}
            <p className="text-xs text-slate-600 pt-1 border-t border-slate-100">
              <strong>Investigator Remarks:</strong> {rpt.investigatorRemarks}
            </p>
          </div>

          {/* Geo-Tagged Photos */}
          {(rpt.geoPhotos?.length || 0) > 0 && (
            <div className="space-y-2.5">
              <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <Camera className="w-3.5 h-3.5 text-blue-600" />
                Geo-Tagged Site Photographs ({rpt.geoPhotos.length})
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {rpt.geoPhotos.map((ph) => (
                  <div key={ph.id} className="border border-slate-200 rounded-lg overflow-hidden bg-slate-50">
                    <img src={ph.url} alt={ph.title} className="w-full h-32 object-cover" />
                    <div className="p-2 text-[11px]">
                      <div className="font-semibold text-slate-800 truncate">{ph.title}</div>
                      <div className="text-slate-500 tabular-nums">
                        GPS: {ph.latitude?.toFixed(4)}, {ph.longitude?.toFixed(4)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Neighbor Verification Checks */}
          {(rpt.neighborChecks?.length || 0) > 0 && (
            <div className="space-y-2.5">
              <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-blue-600" />
                Neighbor & Locality Verification ({rpt.neighborChecks.length})
              </h4>
              <div className="border border-slate-200 rounded-lg overflow-hidden">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                    <tr>
                      <th className="px-3 py-2">Neighbor / Reference</th>
                      <th className="px-3 py-2">Relation / Unit</th>
                      <th className="px-3 py-2">Check Status</th>
                      <th className="px-3 py-2">Remarks</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {rpt.neighborChecks.map((nc) => (
                      <tr key={nc.id}>
                        <td className="px-3 py-2 font-medium text-slate-800">{nc.neighborName}</td>
                        <td className="px-3 py-2 text-slate-600">{nc.relationOrShop}</td>
                        <td className="px-3 py-2">
                          <span
                            className={`px-2 py-0.5 text-[10px] font-semibold rounded border ${
                              nc.status === 'CONFIRMED'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : nc.status === 'ADVERSE'
                                ? 'bg-rose-50 text-rose-700 border-rose-200'
                                : 'bg-amber-50 text-amber-700 border-amber-200'
                            }`}
                          >
                            {nc.status}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-slate-600">{nc.remarks || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
            </>
          )}

          {/* Action Panel for Bank Reviewer */}
          {canApprove && !isClosed && (
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActionMode('REVIEW')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer ${
                    actionMode === 'REVIEW'
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-white text-slate-700 border-slate-200'
                  }`}
                >
                  Accept & Close FI Report
                </button>
                <button
                  type="button"
                  onClick={() => setActionMode('REOPEN')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer ${
                    actionMode === 'REOPEN'
                      ? 'bg-amber-600 text-white border-amber-600'
                      : 'bg-white text-slate-700 border-slate-200'
                  }`}
                >
                  Reopen for Re-Verification
                </button>
              </div>

              {actionMode === 'REOPEN' && (
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Reopen Reason Category
                  </label>
                  <select
                    value={reopenReason}
                    onChange={(e) => setReopenReason(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg"
                  >
                    {FI_REOPEN_REASONS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  {actionMode === 'REVIEW'
                    ? 'Credit Review & Closure Remarks'
                    : 'Re-verification Instructions to FI Agency *'}
                </label>
                <textarea
                  rows={2}
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Enter remarks..."
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg"
                />
              </div>
            </div>
          )}

          {isClosed && (
            <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-2 text-xs font-semibold text-emerald-800">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              FI Report accepted and permanently closed by {assignment.acceptedBy || 'Bank Reviewer'} on{' '}
              {assignment.acceptedAt}. Eligible for INV/FI billing.
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
          >
            Close
          </button>
          {canApprove && !isClosed && actionMode === 'REVIEW' && (
            <button
              type="button"
              onClick={() => {
                onAcceptAndClose(
                  borrower.borrowerId,
                  address.addressId,
                  assignment.assignmentId,
                  remarks.trim() || 'FI Report reviewed and accepted.'
                );
                onClose();
              }}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              Accept & Close Mandate
            </button>
          )}
          {canApprove && !isClosed && actionMode === 'REOPEN' && (
            <button
              type="button"
              disabled={!remarks.trim()}
              onClick={() => {
                onReopenReport(
                  borrower.borrowerId,
                  address.addressId,
                  assignment.assignmentId,
                  reopenReason,
                  remarks.trim()
                );
                onClose();
              }}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700 disabled:bg-slate-300 rounded-lg cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Reopen Report
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
