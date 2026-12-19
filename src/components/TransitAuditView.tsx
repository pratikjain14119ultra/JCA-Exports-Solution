// GlobalTradeOS - TransitAuditContext
// Port Document Multimodal Cross-Verification Engine (BL, LR, Weighbridge Slips vs Packing List)

import React, { useState, useEffect } from 'react';
import {
  Truck,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  FileText,
  Scale,
  Lock,
  RefreshCw,
} from 'lucide-react';
import { TransitVerificationDoc } from '../types';

export const TransitAuditView: React.FC = () => {
  const [docs, setDocs] = useState<TransitVerificationDoc[]>([]);
  const [selectedDoc, setSelectedDoc] = useState<TransitVerificationDoc | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const fetchDocs = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/transit/documents');
      const data = await res.json();
      if (Array.isArray(data)) {
        setDocs(data);
        if (data.length > 0 && !selectedDoc) {
          setSelectedDoc(data[0]);
        }
      }
    } catch (err) {
      console.error('Failed to load transit docs:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDocs();
  }, []);

  return (
    <div className="space-y-6">
      {/* Title Header */}
      <div className="bg-slate-900/60 p-5 rounded-2xl border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20">
            <Truck className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white tracking-wide">
              Port & Logistics Document Cross-Verification Engine
            </h2>
            <p className="text-xs text-slate-400">
              Multimodal verification of Bill of Lading (BL), Lorry Receipts (LR), and Weighbridge Slips against Packing List
            </p>
          </div>
        </div>

        <button
          onClick={fetchDocs}
          className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-slate-950 hover:bg-slate-900 border border-slate-800 text-slate-300 text-xs font-semibold cursor-pointer transition-all"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          <span>Refresh Transit Logs</span>
        </button>
      </div>

      {/* Main Grid: Docs List (4 Cols) + Cross-Verification Console (8 Cols) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left Column: Documents List */}
        <div className="xl:col-span-4 space-y-3">
          <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center justify-between">
            <span>Port Scanned Documents</span>
            <span className="text-[11px] font-mono text-slate-400">{docs.length} Documents</span>
          </h3>

          <div className="space-y-2.5 max-h-[600px] overflow-y-auto pr-1">
            {docs.map((doc) => {
              const isSelected = selectedDoc?.id === doc.id;
              return (
                <div
                  key={doc.id}
                  id={`transit-doc-${doc.id}`}
                  onClick={() => setSelectedDoc(doc)}
                  className={`p-4 rounded-xl border transition-all cursor-pointer space-y-2 ${
                    isSelected
                      ? 'bg-blue-950/60 border-blue-500 ring-1 ring-blue-500 shadow-lg'
                      : 'bg-slate-900/80 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <span className="font-mono text-xs font-bold text-slate-100">{doc.docNumber}</span>
                    <span
                      className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded-full flex items-center gap-1 ${
                        doc.isCleared
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                          : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                      }`}
                    >
                      {doc.isCleared ? 'PORT CLEARED' : 'SECURITY HOLD'}
                    </span>
                  </div>

                  <div className="text-xs font-semibold text-slate-300 line-clamp-1">{doc.carrierName}</div>

                  <div className="flex justify-between items-center text-[11px] font-mono text-slate-400 pt-1 border-t border-slate-800/60">
                    <span>Container: {doc.scannedContainerNo}</span>
                    <span>{doc.scannedGrossWeightKg.toLocaleString()} kg</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Deep Verification Breakdown */}
        <div className="xl:col-span-8 space-y-4">
          {selectedDoc ? (
            <div className="p-6 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-5 shadow-2xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-white font-mono">{selectedDoc.docNumber}</h3>
                    <span className="text-xs text-slate-400 font-mono">({selectedDoc.docType})</span>
                  </div>
                  <div className="text-xs text-slate-400 pt-0.5">
                    Carrier / Terminal: <span className="text-slate-200 font-semibold">{selectedDoc.carrierName}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={`px-3 py-1 rounded-xl text-xs font-mono font-bold border ${
                      selectedDoc.isCleared
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                        : 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                    }`}
                  >
                    {selectedDoc.isCleared ? 'PASS: TRIPLE-CROSS VERIFIED' : 'FAILED: PORT SECURITY HOLD'}
                  </span>
                </div>
              </div>

              {/* Alert Remarks Banner */}
              {selectedDoc.alertRemarks && (
                <div className="p-4 rounded-xl bg-rose-950/40 border border-rose-500/40 flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-xs font-bold text-rose-200">Discrepancy Action Required</h4>
                    <p className="text-[11px] text-rose-300/80 leading-relaxed pt-0.5">{selectedDoc.alertRemarks}</p>
                  </div>
                </div>
              )}

              {/* 3-Point Audit Cross Match Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* 1. Container Number Match */}
                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-400 font-semibold">1. ISO 6346 Container</span>
                    {selectedDoc.isContainerMatch ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-rose-400" />
                    )}
                  </div>
                  <div className="font-mono text-xs text-slate-200">
                    <div>Scanned: <span className="text-white font-bold">{selectedDoc.scannedContainerNo}</span></div>
                    <div>Target: <span className="text-slate-400">{selectedDoc.targetContainerNo}</span></div>
                  </div>
                </div>

                {/* 2. High-Security Seal Number Match */}
                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-400 font-semibold">2. Bolt Seal Integrity</span>
                    {selectedDoc.isSealMatch ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-rose-400" />
                    )}
                  </div>
                  <div className="font-mono text-xs text-slate-200">
                    <div>Scanned: <span className="text-white font-bold">{selectedDoc.scannedSealNo}</span></div>
                    <div>Target: <span className="text-slate-400">{selectedDoc.targetSealNo}</span></div>
                  </div>
                </div>

                {/* 3. VGM Weighbridge Tolerance */}
                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-400 font-semibold">3. SOLAS VGM Weight (±200kg)</span>
                    {selectedDoc.isWeightToleranceOk ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-rose-400" />
                    )}
                  </div>
                  <div className="font-mono text-xs text-slate-200">
                    <div>Weighbridge: <span className="text-white font-bold">{selectedDoc.scannedGrossWeightKg} kg</span></div>
                    <div>Packing List: <span className="text-slate-400">{selectedDoc.targetGrossWeightKg} kg</span></div>
                    <div className="text-[10px] text-slate-400">
                      Delta: {selectedDoc.weightDifferenceKg > 0 ? '+' : ''}{selectedDoc.weightDifferenceKg} kg
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-12 text-center text-slate-500 bg-slate-900/40 rounded-2xl border border-slate-800">
              Select a transit document to view cross-verification telemetry.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
