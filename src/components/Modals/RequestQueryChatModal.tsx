import React, { useState } from 'react';
import {
  X,
  RotateCcw,
  AlertCircle,
  MessageSquare,
  Building2,
  HardHat,
  Send,
  Clock,
  User,
  CheckCircle2,
  Phone,
  Sparkles,
  Paperclip,
} from 'lucide-react';
import { QueryThread, ValuationApplication, UserProfile, VendorAssignment } from '../../types';

interface RequestQueryChatModalProps {
  isOpen: boolean;
  onClose: () => void;
  requestId: string;
  assignment?: VendorAssignment | null;
  application: ValuationApplication;
  currentUser?: UserProfile | null;
  onRevertQuery: (appId: string, queryId: string, revertMessage: string) => void;
  onAddQueryReply?: (appId: string, queryId: string, replyText: string) => void;
}

export const RequestQueryChatModal: React.FC<RequestQueryChatModalProps> = ({
  isOpen,
  onClose,
  requestId,
  assignment,
  application,
  currentUser,
  onRevertQuery,
  onAddQueryReply,
}) => {
  const [revertMessage, setRevertMessage] = useState('');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  // Locate the query thread associated with this Request ID or Agency
  const matchedQuery: QueryThread | undefined = (application.queries || []).find((q) => {
    if (q.requestId && q.requestId === requestId) return true;
    if (assignment?.parentVendorId && (q.targetVendorId === assignment.parentVendorId || q.raisingVendorId === assignment.parentVendorId || q.vendorId === assignment.parentVendorId)) {
      return true;
    }
    return false;
  });

  const query: QueryThread = matchedQuery || {
    id: `QRY-${requestId.replace(/^(VAL-|FIV-|REQ-|FI-REQ-)/i, '')}`,
    queryNo: `Q-${requestId.slice(-5)}`,
    requestId: requestId,
    appId: application.id,
    subject: `Technical Clarification for Request ${requestId}`,
    category: 'Property Demarcation & Boundary Clarification',
    priority: 'HIGH',
    status: assignment?.vendorStatus === 'Query Raised' ? 'Query Raised' : 'Open',
    raisedBy: assignment?.valuerName || assignment?.agencyName || 'Empanelled Valuer',
    raisedByRole: 'Agency Lead Valuer',
    raisedTo: 'Credit Risk Operations',
    raisedToRole: 'Credit Officer',
    createdAt: new Date().toISOString().split('T')[0],
    messages: [
      {
        id: `msg-${Date.now()}-1`,
        sender: assignment?.valuerName || 'Lead Certified Valuer',
        senderRole: 'Agency Valuer',
        message:
          'Clarification needed regarding physical demarcation at site. Please provide approved municipal layout plan / survey sketch to verify adjacent northern boundary.',
        timestamp: new Date().toLocaleDateString('en-IN') + ' 10:30 AM',
      },
    ],
  };

  const agencyName =
    assignment?.agencyName ||
    query.vendorName ||
    query.targetVendorName ||
    'Valuation Agency';

  const quickRevertPresets = [
    {
      label: 'Title Deed & e-Khata Uploaded',
      text: 'Dear Valuer, the certified title sale deed and latest e-Khata certificate extract have been uploaded to the document repository for boundary verification. Please proceed with report completion.',
    },
    {
      label: 'Approved Sanction Plan Available',
      text: 'Municipal approved floor sanction plan and Occupancy Certificate (OC) have been uploaded to the document repository. Built-up area and setback parameters can now be verified.',
    },
    {
      label: 'Borrower Contact Confirmed',
      text: 'Borrower has been contacted and site access is confirmed. Please reach out to site supervisor at +91 98450 11223 for physical property inspection.',
    },
    {
      label: 'Setback / Demolition Risk Clarification',
      text: 'Boundary clarification verified: Compound fine / regularisation challan receipt uploaded. Setback deviation is within municipal permissible regularisation limits with zero demolition risk.',
    },
  ];

  const handleApplyPreset = (text: string) => {
    setRevertMessage(text);
    if (error) setError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!revertMessage.trim()) {
      setError('Please type your revert remarks or clarification message.');
      return;
    }

    if (onRevertQuery) {
      onRevertQuery(application.id, query.id, revertMessage.trim());
    } else if (onAddQueryReply) {
      onAddQueryReply(application.id, query.id, revertMessage.trim());
    }

    setRevertMessage('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-3xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh] animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-6 py-4 border-b border-amber-200 bg-gradient-to-r from-amber-50 via-orange-50 to-amber-50 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-600 text-white flex items-center justify-center shrink-0 shadow-xs">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm sm:text-base font-bold text-slate-900">
                  Request Query Chat Window
                </h2>
                <span className="font-mono font-bold text-xs bg-amber-100 text-amber-900 border border-amber-300 px-2 py-0.5 rounded shadow-2xs">
                  {requestId}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-amber-200 text-amber-900 text-[10px] font-bold border border-amber-300">
                  {query.status || 'Query Active'}
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                Agency: <strong className="text-slate-800">{agencyName}</strong> • Query Subject: <strong className="text-slate-800">{query.subject}</strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Agency Info Bar */}
        <div className="px-6 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-3 text-xs flex-wrap">
          <div className="flex items-center gap-2 text-slate-700">
            <HardHat className="w-4 h-4 text-amber-600" />
            <span>Valuer: <strong className="text-slate-900">{assignment?.valuerName || query.raisedBy || 'Lead Valuer'}</strong></span>
            {assignment?.valuerContact && (
              <span className="text-slate-500 font-mono">({assignment.valuerContact})</span>
            )}
          </div>
          <div className="text-[11px] text-slate-500">
            Application: <strong className="font-mono text-slate-800">{application.id}</strong> • Security: <strong className="font-mono text-slate-800">{assignment?.collateralId || application.collateralId || 'COL-001'}</strong>
          </div>
        </div>

        {/* Chat History Messages Screen */}
        <div className="p-6 space-y-4 overflow-y-auto flex-1 bg-slate-50/50">
          <div className="space-y-3">
            {(query.messages || []).map((msg, idx) => {
              const isBankSender =
                msg.senderRole?.toLowerCase().includes('bank') ||
                msg.senderRole?.toLowerCase().includes('credit') ||
                msg.senderRole?.toLowerCase().includes('admin') ||
                msg.sender?.toLowerCase().includes('credit') ||
                msg.sender?.toLowerCase().includes('bank');

              return (
                <div
                  key={msg.id || idx}
                  className={`flex flex-col ${isBankSender ? 'items-end' : 'items-start'}`}
                >
                  <div className="flex items-center gap-1.5 mb-1 px-1 text-[11px] text-slate-500">
                    <span className="font-bold text-slate-700">{msg.sender}</span>
                    <span className="text-slate-400">({msg.senderRole || (isBankSender ? 'Bank Officer' : 'Valuer')})</span>
                    <span className="text-slate-300">•</span>
                    <span className="text-[10px] text-slate-400">{msg.timestamp}</span>
                  </div>

                  <div
                    className={`max-w-[85%] p-3.5 rounded-2xl text-xs leading-relaxed shadow-2xs ${
                      isBankSender
                        ? 'bg-blue-600 text-white rounded-tr-xs'
                        : 'bg-white border border-slate-200 text-slate-800 rounded-tl-xs'
                    }`}
                  >
                    <p>{msg.message}</p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Quick Presets for Revert */}
          <div className="pt-2">
            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-blue-600" />
              <span>1-Click Standard Revert Presets</span>
            </label>
            <div className="flex flex-wrap gap-1.5">
              {quickRevertPresets.map((preset, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => handleApplyPreset(preset.text)}
                  className="text-[11px] font-semibold bg-white hover:bg-blue-50 text-slate-700 hover:text-blue-700 border border-slate-200 hover:border-blue-300 px-2.5 py-1 rounded-md transition-colors text-left cursor-pointer shadow-2xs"
                >
                  + {preset.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Chat Input & Revert Box */}
        <form onSubmit={handleSubmit} className="p-4 border-t border-slate-200 bg-white space-y-2">
          <div className="relative">
            <textarea
              rows={3}
              value={revertMessage}
              onChange={(e) => {
                setRevertMessage(e.target.value);
                if (error) setError('');
              }}
              placeholder={`Type query revert for ${requestId} to ${agencyName}...`}
              className={`w-full p-3 pr-12 text-xs border rounded-xl focus:outline-hidden bg-slate-50 focus:bg-white leading-relaxed ${
                error ? 'border-rose-400 bg-rose-50/40' : 'border-slate-300 focus:border-blue-500'
              }`}
            />
          </div>

          {error && (
            <p className="text-[11px] text-rose-600 font-semibold flex items-center gap-1">
              <AlertCircle className="w-3 h-3" />
              <span>{error}</span>
            </p>
          )}

          <div className="flex items-center justify-between gap-3 pt-1">
            <span className="text-[11px] text-slate-400">
              Submitting sends immediate revert to {agencyName} and sets status to <strong>Query Reverted</strong>.
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-1.5 border border-slate-300 text-slate-700 hover:bg-slate-100 text-xs font-semibold rounded-lg cursor-pointer"
              >
                Close
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shadow-xs transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Send Query Revert</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
