import React from 'react';
import { X, Download, Printer, ShieldCheck, FileCheck, CheckCircle } from 'lucide-react';
import { ApplicationDocument } from '../../types';

interface DocumentPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  document: ApplicationDocument | null;
}

export const DocumentPreviewModal: React.FC<DocumentPreviewModalProps> = ({
  isOpen,
  onClose,
  document,
}) => {
  if (!isOpen || !document) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-3xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-xs">
              {document.fileType}
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">{document.title}</h2>
              <p className="text-[11px] text-slate-500">{document.fileName} • {document.fileSize}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-700 hover:bg-slate-200/60"
              title="Print"
            >
              <Printer className="w-4 h-4" />
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/60"
              title="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Document Content Simulation */}
        <div className="p-8 overflow-y-auto bg-slate-100 flex-1 flex items-center justify-center">
          <div className="bg-white p-8 rounded-xl shadow-md border border-slate-300 max-w-xl w-full space-y-6 text-slate-800 text-xs font-serif leading-relaxed">
            {/* Bank Header Seal */}
            <div className="text-center border-b pb-4 border-slate-300">
              <div className="font-sans font-bold text-base tracking-tight text-blue-900 uppercase">
                MyBank Collateral Valuation & Investigation System
              </div>
              <div className="text-[11px] text-slate-600 font-sans mt-0.5">
                Official Certified Record • Department of Credit Risk & Secured Assets
              </div>
            </div>

            {/* Document Details */}
            <div className="font-sans space-y-2">
              <div className="flex justify-between border-b pb-1 text-slate-600 text-[11px]">
                <span>Document ID: <strong className="text-slate-900">{document.id}</strong></span>
                <span>Category: <strong className="text-slate-900">{document.category}</strong></span>
              </div>
              <div className="flex justify-between border-b pb-1 text-slate-600 text-[11px]">
                <span>Uploaded By: <strong className="text-slate-900">{document.uploadedBy}</strong></span>
                <span>Timestamp: <strong className="text-slate-900">{document.uploadedAt}</strong></span>
              </div>
            </div>

            {/* Simulated certificate excerpt */}
            <div className="p-4 bg-slate-50 rounded-lg border border-slate-200 text-xs font-mono space-y-2 text-slate-700">
              <p className="font-bold text-slate-900">CERTIFICATE OF PHYSICAL & LEGAL PROPERTY VERIFICATION</p>
              <p>This is to endorse that the collateral document titled "{document.title}" has been reviewed against the bank's title search guidelines and technical valuation guidelines.</p>
              {document.notes && <p className="italic text-slate-600">Review Notes: "{document.notes}"</p>}
            </div>

            {/* Verification Watermark */}
            <div className="flex items-center justify-between pt-4 border-t border-slate-200 font-sans">
              <div className="flex items-center gap-2 text-emerald-700 font-bold text-xs">
                <CheckCircle className="w-4 h-4" />
                <span>Verification Status: {document.verificationStatus}</span>
              </div>
              <div className="text-[10px] text-slate-400">
                Digital Hash: 88f2a991bce4012c
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
          <span className="text-[11px] text-slate-500 font-medium">Verified by MyBank Secured Credit Committee</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-lg shadow-xs"
          >
            Close Preview
          </button>
        </div>
      </div>
    </div>
  );
};
