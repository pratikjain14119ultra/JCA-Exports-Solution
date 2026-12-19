// GlobalTradeOS - TaxAuditContext
// Multimodal OCR Purchase Ingestion & Sovereign GST Math Auditor
// Place of Supply Rules (POS), Line-Item Arithmetic Verification, and 1-Click Auto-Correction

import React, { useState, useEffect } from 'react';
import {
  ScanLine,
  AlertTriangle,
  CheckCircle2,
  Zap,
  FileText,
  Upload,
  RefreshCw,
  History,
  ShieldCheck,
  Building,
} from 'lucide-react';
import { PurchaseBillAuditData } from '../types';

export const TaxAuditView: React.FC = () => {
  const [bills, setBills] = useState<PurchaseBillAuditData[]>([]);
  const [selectedBill, setSelectedBill] = useState<PurchaseBillAuditData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isAutoCorrecting, setIsAutoCorrecting] = useState(false);

  const fetchBills = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/tax-audit/bills');
      const data = await res.json();
      if (Array.isArray(data)) {
        setBills(data);
        if (data.length > 0 && !selectedBill) {
          setSelectedBill(data[0]);
        } else if (selectedBill) {
          const updated = data.find((b: PurchaseBillAuditData) => b.id === selectedBill.id);
          if (updated) setSelectedBill(updated);
        }
      }
    } catch (err) {
      console.error('Failed to load tax audit bills:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchBills();
  }, []);

  const handleAutoCorrect = async (billId: string) => {
    setIsAutoCorrecting(true);
    try {
      const res = await fetch('/api/tax-audit/auto-correct', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ billId }),
      });
      const corrected = await res.json();
      setSelectedBill(corrected);
      setBills((prev) => prev.map((b) => (b.id === corrected.id ? corrected : b)));
    } catch (err) {
      console.error('Failed to auto-correct bill:', err);
    } finally {
      setIsAutoCorrecting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Title Header */}
      <div className="bg-slate-900/60 p-5 rounded-2xl border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20">
            <ScanLine className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white tracking-wide">
              Multimodal OCR Purchase Ingestion & GST Math Auditor
            </h2>
            <p className="text-xs text-slate-400">
              Automated Place of Supply (POS) detection, line-item arithmetic verification ($Qty \times Rate - Disc \ne Taxable$), and 1-Click CA Auto-Correction
            </p>
          </div>
        </div>

        <button
          onClick={fetchBills}
          className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-slate-950 hover:bg-slate-900 border border-slate-800 text-slate-300 text-xs font-semibold cursor-pointer transition-all"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          <span>Refresh Bills</span>
        </button>
      </div>

      {/* Main Grid: Purchase Bills Queue (4 Cols) + Deep Auditor Inspector (8 Cols) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left Column: Bills Queue */}
        <div className="xl:col-span-4 space-y-3">
          <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center justify-between">
            <span>Ingested Purchase Invoices</span>
            <span className="text-[11px] font-mono text-slate-400">{bills.length} Records</span>
          </h3>

          <div className="space-y-2.5 max-h-[600px] overflow-y-auto pr-1">
            {bills.map((bill) => {
              const isSelected = selectedBill?.id === bill.id;
              return (
                <div
                  key={bill.id}
                  id={`purchase-bill-${bill.id}`}
                  onClick={() => setSelectedBill(bill)}
                  className={`p-4 rounded-xl border transition-all cursor-pointer space-y-2 ${
                    isSelected
                      ? 'bg-blue-950/60 border-blue-500 ring-1 ring-blue-500 shadow-lg'
                      : 'bg-slate-900/80 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <span className="font-mono text-xs font-bold text-slate-100">{bill.billNumber}</span>
                    <span
                      className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded-full flex items-center gap-1 ${
                        bill.isClean
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                          : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                      }`}
                    >
                      {bill.isClean ? (
                        <>
                          <CheckCircle2 className="w-3 h-3" />
                          <span>CLEAN</span>
                        </>
                      ) : (
                        <>
                          <AlertTriangle className="w-3 h-3 animate-pulse" />
                          <span>MISMATCH</span>
                        </>
                      )}
                    </span>
                  </div>

                  <div className="text-xs font-semibold text-slate-300 line-clamp-1">{bill.vendorName}</div>

                  <div className="flex justify-between items-center text-[11px] font-mono text-slate-400 pt-1 border-t border-slate-800/60">
                    <span>Declared: ₹{bill.declaredTotal.toLocaleString()}</span>
                    {bill.mathDiscrepancyAmount !== 0 ? (
                      <span className="text-rose-400 font-bold">
                        Diff: {bill.mathDiscrepancyAmount > 0 ? '+' : ''}₹
                        {bill.mathDiscrepancyAmount.toLocaleString()}
                      </span>
                    ) : (
                      <span className="text-emerald-400">0.00 Diff</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Deep Auditor & Math Auto-Correction Console (8 Cols) */}
        <div className="xl:col-span-8 space-y-4">
          {selectedBill ? (
            <div className="p-6 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-5 shadow-2xl">
              {/* Header Info */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-white font-mono">{selectedBill.billNumber}</h3>
                    <span className="text-xs text-slate-400">({selectedBill.billDate})</span>
                  </div>
                  <div className="text-xs text-slate-400 pt-0.5">
                    Vendor: <span className="text-slate-200 font-semibold">{selectedBill.vendorName}</span> (GSTIN:{' '}
                    <span className="font-mono text-blue-400">{selectedBill.vendorGstin}</span>)
                  </div>
                </div>

                {/* POS Badge */}
                <div className="flex items-center gap-2">
                  <span className="px-3 py-1 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-slate-300">
                    POS:{' '}
                    <span className="text-emerald-400 font-bold">
                      {selectedBill.vendorState} $\to$ {selectedBill.buyerState} (
                      {selectedBill.placeOfSupplyType === 'INTER_STATE_IGST' ? 'IGST 18%' : 'CGST 9% + SGST 9%'})
                    </span>
                  </span>
                </div>
              </div>

              {/* Math Discrepancy Banner / 1-Click Auto-Correct Button */}
              {!selectedBill.isClean && (
                <div className="p-4 rounded-xl bg-rose-950/40 border border-rose-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="text-xs font-bold text-rose-200">
                        GST Arithmetic Discrepancy Detected: ₹{selectedBill.mathDiscrepancyAmount.toLocaleString()}
                      </h4>
                      <p className="text-[11px] text-rose-300/80 leading-relaxed">
                        Vendor invoice math differs from verified line arithmetic ($Qty \times Rate - Discount = Correct\,Taxable$).
                      </p>
                    </div>
                  </div>

                  <button
                    id="auto-correct-button"
                    onClick={() => handleAutoCorrect(selectedBill.id)}
                    disabled={isAutoCorrecting}
                    className="flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shadow-lg shadow-rose-600/30 cursor-pointer transition-all whitespace-nowrap"
                  >
                    <Zap className="w-4 h-4" />
                    <span>{isAutoCorrecting ? 'Applying Auto-Correction...' : '1-Click Math Auto-Correct'}</span>
                  </button>
                </div>
              )}

              {selectedBill.isClean && (
                <div className="p-3.5 rounded-xl bg-emerald-950/30 border border-emerald-500/30 flex items-center gap-3 text-xs text-emerald-300">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                  <span>
                    All line arithmetic, Place of Supply classification, and GST totals are strictly reconciled.
                  </span>
                </div>
              )}

              {/* Line Items Table */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                  OCR Extracted Line-Item Math Breakdown
                </h4>
                <div className="overflow-x-auto rounded-xl border border-slate-800">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-950 border-b border-slate-800 text-[11px] font-mono text-slate-400 uppercase">
                        <th className="p-3">Description & HS</th>
                        <th className="p-3 text-right">Qty × Unit Rate</th>
                        <th className="p-3 text-right">Declared Taxable</th>
                        <th className="p-3 text-right text-emerald-400">Audited Taxable</th>
                        <th className="p-3 text-right">GST Rate</th>
                        <th className="p-3 text-right text-emerald-400">Audited GST</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60 font-mono">
                      {selectedBill.lineItems.map((line, idx) => (
                        <tr
                          key={idx}
                          className={line.hasMathError ? 'bg-rose-500/10 text-rose-200' : 'hover:bg-slate-800/30'}
                        >
                          <td className="p-3 font-sans">
                            <div className="font-semibold text-slate-100">{line.itemDescription}</div>
                            <div className="text-[10px] text-slate-400 font-mono">HS Code: {line.hsCode}</div>
                            {line.hasMathError && (
                              <div className="text-[10px] text-rose-400 font-sans pt-1 font-semibold">
                                ⚠ {line.errorReason}
                              </div>
                            )}
                          </td>
                          <td className="p-3 text-right text-slate-300">
                            {line.quantity} × ₹{line.unitPrice}
                          </td>
                          <td className={`p-3 text-right ${line.hasMathError ? 'line-through text-rose-400' : 'text-slate-300'}`}>
                            ₹{line.declaredTaxable.toLocaleString()}
                          </td>
                          <td className="p-3 text-right font-bold text-emerald-400 bg-emerald-500/5">
                            ₹{line.calculatedTaxable.toLocaleString()}
                          </td>
                          <td className="p-3 text-right text-slate-300">{line.gstRate}%</td>
                          <td className="p-3 text-right font-bold text-emerald-400 bg-emerald-500/5">
                            ₹{line.calculatedTax.toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Tax Summary Math Matrix */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Declared vs Audited Totals */}
                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2 text-xs font-mono">
                  <div className="text-slate-400 font-semibold mb-2">Invoice Summary Breakdown:</div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Total Taxable Value:</span>
                    <span className="text-slate-100 font-bold">₹{selectedBill.calculatedTaxableAmount.toLocaleString()}</span>
                  </div>
                  {selectedBill.calculatedIgst > 0 && (
                    <div className="flex justify-between">
                      <span className="text-slate-400">IGST (Interstate):</span>
                      <span className="text-blue-400 font-bold">₹{selectedBill.calculatedIgst.toLocaleString()}</span>
                    </div>
                  )}
                  {selectedBill.calculatedCgst > 0 && (
                    <div className="flex justify-between">
                      <span className="text-slate-400">CGST (9%):</span>
                      <span className="text-blue-400 font-bold">₹{selectedBill.calculatedCgst.toLocaleString()}</span>
                    </div>
                  )}
                  {selectedBill.calculatedSgst > 0 && (
                    <div className="flex justify-between">
                      <span className="text-slate-400">SGST (9%):</span>
                      <span className="text-blue-400 font-bold">₹{selectedBill.calculatedSgst.toLocaleString()}</span>
                    </div>
                  )}
                  <div className="flex justify-between pt-2 border-t border-slate-800 text-sm">
                    <span className="text-slate-300 font-bold">Audited Gross Total:</span>
                    <span className="text-emerald-400 font-bold">₹{selectedBill.calculatedTotal.toLocaleString()}</span>
                  </div>
                </div>

                {/* Immutable Audit Log */}
                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2 text-xs">
                  <div className="flex items-center gap-2 text-slate-300 font-semibold mb-2">
                    <History className="w-3.5 h-3.5 text-blue-400" />
                    <span>Immutable Audit Trail:</span>
                  </div>
                  <div className="space-y-2 max-h-[140px] overflow-y-auto pr-1">
                    {selectedBill.auditLogs.map((log, idx) => (
                      <div key={idx} className="p-2 rounded bg-slate-900 border border-slate-800 text-[11px] space-y-1">
                        <div className="flex justify-between text-slate-500 font-mono text-[10px]">
                          <span>{new Date(log.timestamp).toLocaleTimeString()}</span>
                          <span className="text-blue-400">{log.user}</span>
                        </div>
                        <p className="text-slate-300 leading-relaxed">{log.action}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-12 text-center text-slate-500 bg-slate-900/40 rounded-2xl border border-slate-800">
              Select a purchase invoice from the left to view OCR audit telemetry.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
