// GlobalTradeOS - FinanceContext
// N:M Purchase-to-Sale Allocation Matrix, Landed Costing & 1-Click CA Audit Pipeline

import React, { useState, useEffect } from 'react';
import {
  TrendingUp,
  DollarSign,
  Download,
  FileSpreadsheet,
  CheckCircle2,
  PieChart,
  Layers,
  ArrowRight,
  Shield,
} from 'lucide-react';
import { CAExecutiveReport, NMAllocationRecord } from '../types';

export const FinanceAuditView: React.FC = () => {
  const [allocations, setAllocations] = useState<NMAllocationRecord[]>([]);
  const [executiveSummary, setExecutiveSummary] = useState<CAExecutiveReport | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const fetchFinanceData = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/finance/allocations');
      const data = await res.json();
      setAllocations(data.allocations || []);
      setExecutiveSummary(data.executiveSummary || null);
    } catch (err) {
      console.error('Failed to load finance data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchFinanceData();
  }, []);

  const exportCaJson = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify({ executiveSummary, allocations }, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `GlobalTradeOS_CA_Audit_Report_${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-slate-900/60 p-5 rounded-2xl border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white tracking-wide">
              N:M Purchase-to-Sale Allocation & CA Audit Pipeline
            </h2>
            <p className="text-xs text-slate-400">
              True landed costing, real-time tentative profitability waterfall, RoDTEP/Drawback claims & Chartered Accountant export
            </p>
          </div>
        </div>

        <button
          onClick={exportCaJson}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-bold shadow-lg shadow-blue-600/30 cursor-pointer transition-all"
        >
          <Download className="w-4 h-4" />
          <span>Export CA Audit Package (JSON)</span>
        </button>
      </div>

      {/* Executive Summary Metrics Grid */}
      {executiveSummary && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-1">
            <div className="text-[11px] text-slate-400 font-mono uppercase tracking-wider">Total Export FOB Realized</div>
            <div className="text-xl font-bold font-mono text-white">
              ${executiveSummary.totalExportFobUsd.toLocaleString()}
            </div>
            <div className="text-[10px] text-emerald-400 font-mono">
              Bank Realized: ${executiveSummary.totalRealizedBankUsd.toLocaleString()}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-1">
            <div className="text-[11px] text-slate-400 font-mono uppercase tracking-wider">Total Landed Costs</div>
            <div className="text-xl font-bold font-mono text-slate-200">
              ${(executiveSummary.totalPurchaseCostUsd + executiveSummary.totalLandedLogisticsUsd).toLocaleString()}
            </div>
            <div className="text-[10px] text-slate-400 font-mono">
              Purchase: ${executiveSummary.totalPurchaseCostUsd.toLocaleString()} | Log: ${executiveSummary.totalLandedLogisticsUsd.toLocaleString()}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-1">
            <div className="text-[11px] text-slate-400 font-mono uppercase tracking-wider">Export Incentives (RoDTEP + DBK)</div>
            <div className="text-xl font-bold font-mono text-blue-400">
              ₹{(executiveSummary.totalRoDTEPClaimedInr + executiveSummary.totalDrawbackClaimedInr).toLocaleString()}
            </div>
            <div className="text-[10px] text-slate-400 font-mono">
              RoDTEP: ₹{executiveSummary.totalRoDTEPClaimedInr.toLocaleString()}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900/80 border border-emerald-500/30 space-y-1 bg-emerald-950/10">
            <div className="text-[11px] text-emerald-400 font-mono uppercase tracking-wider">Net Tentative Profit</div>
            <div className="text-xl font-bold font-mono text-emerald-400">
              +${executiveSummary.netTentativeProfitUsd.toLocaleString()}
            </div>
            <div className="text-[10px] text-emerald-300 font-mono">
              Average Net Margin: {executiveSummary.averageMarginPct}%
            </div>
          </div>
        </div>
      )}

      {/* N:M Allocation Records Table */}
      <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-4">
        <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center justify-between">
          <span>N:M Purchase-to-Sale Batch Allocations</span>
          <span className="text-[11px] font-mono text-slate-400">{allocations.length} Allocations</span>
        </h3>

        <div className="overflow-x-auto rounded-xl border border-slate-800">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-950 border-b border-slate-800 text-[11px] font-mono text-slate-400 uppercase">
                <th className="p-3">Purchase Bill $\to$ Export Invoice</th>
                <th className="p-3">SKU & Product</th>
                <th className="p-3 text-right">Cartons</th>
                <th className="p-3 text-right">Purchase Cost</th>
                <th className="p-3 text-right">Landed Logistics</th>
                <th className="p-3 text-right">Export Revenue</th>
                <th className="p-3 text-right">Incentives</th>
                <th className="p-3 text-right text-emerald-400 font-bold">Net Profit (Margin)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono">
              {allocations.map((alloc) => (
                <tr key={alloc.id} className="hover:bg-slate-800/30 transition-colors">
                  <td className="p-3">
                    <div className="font-bold text-slate-200">{alloc.exportInvoiceNo}</div>
                    <div className="text-[10px] text-slate-400">From: {alloc.purchaseBillNo}</div>
                    <div className="text-[10px] text-blue-400 font-sans">{alloc.buyerName}</div>
                  </td>
                  <td className="p-3 font-sans">
                    <div className="font-semibold text-slate-100 line-clamp-1">{alloc.productName}</div>
                    <div className="text-[10px] text-slate-400 font-mono">{alloc.sku}</div>
                  </td>
                  <td className="p-3 text-right text-slate-300 font-bold">{alloc.allocatedCartons} ctns</td>
                  <td className="p-3 text-right text-slate-400">${alloc.purchaseCostUsd.toLocaleString()}</td>
                  <td className="p-3 text-right text-slate-400">
                    ${(alloc.freightUsd + alloc.insuranceUsd + alloc.portHandlingUsd + alloc.brokerageUsd).toFixed(2)}
                  </td>
                  <td className="p-3 text-right text-slate-200 font-bold">${alloc.exportRevenueUsd.toLocaleString()}</td>
                  <td className="p-3 text-right text-blue-400">
                    +${(alloc.dutyDrawbackUsd + alloc.rodtepUsd).toFixed(2)}
                  </td>
                  <td className="p-3 text-right text-emerald-400 font-bold text-sm bg-emerald-500/5">
                    +${alloc.netTentativeProfitUsd.toLocaleString()}{' '}
                    <span className="text-[10px] text-emerald-300 font-normal">({alloc.netMarginPct}%)</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
