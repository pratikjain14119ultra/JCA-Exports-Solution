// GlobalTradeOS - BankingContext
// Bank Statement Parsing, SHA-256 Deduplication & Human-in-the-Loop (HITL) Settlement Queue

import React, { useState, useEffect } from 'react';
import {
  Building2,
  ShieldCheck,
  CheckCircle2,
  Clock,
  ArrowRight,
  DollarSign,
  AlertCircle,
  FileCheck,
  Zap,
  RefreshCw,
} from 'lucide-react';
import { BankTransactionItem } from '../types';

export const BankingHITLView: React.FC = () => {
  const [transactions, setTransactions] = useState<BankTransactionItem[]>([]);
  const [selectedTx, setSelectedTx] = useState<BankTransactionItem | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSettling, setIsSettling] = useState(false);

  const fetchTransactions = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/banking/transactions');
      const data = await res.json();
      if (Array.isArray(data)) {
        setTransactions(data);
        if (data.length > 0 && !selectedTx) {
          setSelectedTx(data[0]);
        } else if (selectedTx) {
          const updated = data.find((t: BankTransactionItem) => t.id === selectedTx.id);
          if (updated) setSelectedTx(updated);
        }
      }
    } catch (err) {
      console.error('Failed to load bank transactions:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, []);

  const handleSettleHitl = async (transactionId: string, invoiceNumber: string) => {
    setIsSettling(true);
    try {
      const res = await fetch('/api/banking/settle-hitl', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          transactionId,
          selectedInvoiceNumber: invoiceNumber,
          notes: 'Settled manually via Sovereign HITL Resolution Wizard',
        }),
      });
      const updated = await res.json();
      setSelectedTx(updated);
      setTransactions((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
    } catch (err) {
      console.error('Failed to settle HITL transaction:', err);
    } finally {
      setIsSettling(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Title Header */}
      <div className="bg-slate-900/60 p-5 rounded-2xl border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white tracking-wide">
              Bank Statement Ingestion & Human-in-the-Loop (HITL) Settlement Queue
            </h2>
            <p className="text-xs text-slate-400">
              SHA-256 deduplicated statement ingestion, fuzzy SWIFT remittance matching & candidate resolution cards
            </p>
          </div>
        </div>

        <button
          onClick={fetchTransactions}
          className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-slate-950 hover:bg-slate-900 border border-slate-800 text-slate-300 text-xs font-semibold cursor-pointer transition-all"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          <span>Refresh Bank Feed</span>
        </button>
      </div>

      {/* Main Grid: Transactions List (4 Cols) + HITL Resolution Console (8 Cols) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left Column: Bank Transactions List */}
        <div className="xl:col-span-4 space-y-3">
          <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center justify-between">
            <span>Inward SWIFT Remittances</span>
            <span className="text-[11px] font-mono text-slate-400">{transactions.length} Records</span>
          </h3>

          <div className="space-y-2.5 max-h-[600px] overflow-y-auto pr-1">
            {transactions.map((tx) => {
              const isSelected = selectedTx?.id === tx.id;
              return (
                <div
                  key={tx.id}
                  id={`bank-tx-${tx.id}`}
                  onClick={() => setSelectedTx(tx)}
                  className={`p-4 rounded-xl border transition-all cursor-pointer space-y-2 ${
                    isSelected
                      ? 'bg-blue-950/60 border-blue-500 ring-1 ring-blue-500 shadow-lg'
                      : 'bg-slate-900/80 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <span className="font-mono text-xs font-bold text-slate-100">{tx.transactionRef}</span>
                    <span
                      className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded-full flex items-center gap-1 ${
                        tx.settlementStatus === 'AUTO_CLEARED'
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                          : tx.settlementStatus === 'MANUALLY_SETTLED'
                          ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                          : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                      }`}
                    >
                      {tx.settlementStatus === 'AUTO_CLEARED' ? (
                        <>
                          <CheckCircle2 className="w-3 h-3" />
                          <span>AUTO-MATCHED</span>
                        </>
                      ) : tx.settlementStatus === 'MANUALLY_SETTLED' ? (
                        <>
                          <CheckCircle2 className="w-3 h-3" />
                          <span>SETTLED</span>
                        </>
                      ) : (
                        <>
                          <Clock className="w-3 h-3 animate-pulse" />
                          <span>HITL QUEUE</span>
                        </>
                      )}
                    </span>
                  </div>

                  <div className="text-xs font-semibold text-slate-300 line-clamp-1">{tx.remitterName}</div>

                  <div className="flex justify-between items-center text-[11px] font-mono text-slate-400 pt-1 border-t border-slate-800/60">
                    <span className="text-emerald-400 font-bold">${tx.amountUsd.toLocaleString()} USD</span>
                    <span>Score: {tx.confidenceScore}%</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: HITL Resolution Inspector */}
        <div className="xl:col-span-8 space-y-4">
          {selectedTx ? (
            <div className="p-6 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-5 shadow-2xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-white font-mono">{selectedTx.transactionRef}</h3>
                    <span className="text-xs text-slate-400 font-mono">({selectedTx.valueDate})</span>
                  </div>
                  <div className="text-xs text-slate-400 pt-0.5">
                    Remitter: <span className="text-slate-200 font-semibold">{selectedTx.remitterName}</span> ({selectedTx.remitterCountry})
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="px-3 py-1 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-emerald-400 font-bold">
                    +${selectedTx.amountUsd.toLocaleString()} USD
                  </span>
                </div>
              </div>

              {/* SWIFT Narration Box */}
              <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
                <div className="text-[11px] text-slate-400 font-mono uppercase tracking-wider">SWIFT Inward Wire Narration:</div>
                <div className="font-mono text-xs text-slate-200 leading-relaxed bg-slate-900/80 p-2.5 rounded-lg border border-slate-800">
                  {selectedTx.narration}
                </div>
              </div>

              {/* Matched Status Banner */}
              {selectedTx.matchedInvoiceNumber && (
                <div className="p-4 rounded-xl bg-emerald-950/30 border border-emerald-500/30 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs text-emerald-300">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                    <span>
                      Reconciled and Settled against Export Invoice{' '}
                      <span className="font-mono font-bold text-white">{selectedTx.matchedInvoiceNumber}</span>
                    </span>
                  </div>
                  <span className="font-mono text-xs bg-emerald-500/20 text-emerald-400 px-2.5 py-1 rounded-lg">
                    100% Confidence
                  </span>
                </div>
              )}

              {/* HITL Candidate Resolution Cards */}
              {selectedTx.settlementStatus === 'PENDING_HUMAN_RESOLUTION' && selectedTx.candidateMatches && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-amber-300 uppercase tracking-wider flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 text-amber-400" />
                      <span>Human-in-the-Loop Candidate Matches ({selectedTx.candidateMatches.length})</span>
                    </h4>
                    <span className="text-[11px] text-slate-400 font-mono">Review & Approve</span>
                  </div>

                  <div className="space-y-3">
                    {selectedTx.candidateMatches.map((cand) => (
                      <div
                        key={cand.invoiceNumber}
                        className="p-4 rounded-xl bg-slate-950 border border-amber-500/40 space-y-3 shadow-lg"
                      >
                        <div className="flex justify-between items-start">
                          <div>
                            <div className="font-mono text-sm font-bold text-white">{cand.invoiceNumber}</div>
                            <div className="text-xs text-slate-300">Buyer: {cand.buyerName}</div>
                          </div>
                          <div className="text-right font-mono">
                            <div className="text-xs text-slate-400">Invoice FOB:</div>
                            <div className="text-sm font-bold text-white">${cand.invoiceAmountUsd.toLocaleString()}</div>
                          </div>
                        </div>

                        {/* Match Reasons List */}
                        <div className="space-y-1 text-[11px] text-slate-400 font-mono bg-slate-900/60 p-2.5 rounded-lg border border-slate-800">
                          {cand.matchReasons.map((r, idx) => (
                            <div key={idx} className="flex items-center gap-1.5 text-slate-300">
                              <span className="text-amber-400">✔</span>
                              <span>{r}</span>
                            </div>
                          ))}
                        </div>

                        {/* Action Button */}
                        <button
                          onClick={() => handleSettleHitl(selectedTx.id, cand.invoiceNumber)}
                          disabled={isSettling}
                          className="w-full py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-slate-950 font-bold text-xs shadow-md shadow-amber-600/30 cursor-pointer transition-all flex items-center justify-center gap-2"
                        >
                          <Zap className="w-4 h-4" />
                          <span>Approve Remittance Settlement ({cand.invoiceNumber})</span>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="p-12 text-center text-slate-500 bg-slate-900/40 rounded-2xl border border-slate-800">
              Select a transaction to inspect inward remittance telemetry.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
