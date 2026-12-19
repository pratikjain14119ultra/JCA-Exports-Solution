// GlobalTradeOS - Sovereign Navigation & Live Telemetry Bar

import React from 'react';
import {
  Box,
  Globe2,
  Layers,
  FileSpreadsheet,
  Warehouse,
  Receipt,
  ScanLine,
  Truck,
  Building2,
  TrendingUp,
  Database,
  Activity,
  AlertCircle,
  CheckCircle2,
  DollarSign,
  ShieldCheck,
} from 'lucide-react';

export type ActiveTab =
  | 'SPATIAL_3D'
  | 'INCOTERMS_PI'
  | 'WAREHOUSE_WMS'
  | 'B2B_COMMERCE'
  | 'TAX_AUDIT'
  | 'DUAL_BILLING'
  | 'TRANSIT_AUDIT'
  | 'BANKING_HITL'
  | 'FINANCE_CA'
  | 'SCHEMA_ARCH';

interface NavbarProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  telemetry: {
    activeContainers: number;
    totalExportFobUsd: number;
    openPiHoldsCount: number;
    pendingHitlCount: number;
    flaggedTaxDiscrepancies: number;
  };
}

export const Navbar: React.FC<NavbarProps> = ({ activeTab, setActiveTab, telemetry }) => {
  const navItems = [
    { id: 'SPATIAL_3D' as ActiveTab, label: '3D Container & Physics', icon: Box, badge: 'Sovereign 3D' },
    { id: 'INCOTERMS_PI' as ActiveTab, label: 'Incoterms & PI Hub', icon: Globe2, badge: '7 Incoterms' },
    { id: 'WAREHOUSE_WMS' as ActiveTab, label: 'WMS & Sellable Stock', icon: Warehouse, badge: 'Spatial ATS' },
    { id: 'B2B_COMMERCE' as ActiveTab, label: 'Wholesale & Cart Builder', icon: Layers, badge: 'Container Cart' },
    { id: 'TAX_AUDIT' as ActiveTab, label: 'OCR Tax & GST Auditor', icon: ScanLine, alertCount: telemetry.flaggedTaxDiscrepancies },
    { id: 'DUAL_BILLING' as ActiveTab, label: 'Synchronized Dual-Billing', icon: Receipt, badge: '1:1 Invoice' },
    { id: 'TRANSIT_AUDIT' as ActiveTab, label: 'Transit & Port Verifier', icon: Truck, badge: 'ISO 6346' },
    { id: 'BANKING_HITL' as ActiveTab, label: 'Bank HITL Settlement', icon: Building2, alertCount: telemetry.pendingHitlCount },
    { id: 'FINANCE_CA' as ActiveTab, label: 'N:M Allocation & CA Profit', icon: TrendingUp, badge: 'True Landed' },
    { id: 'SCHEMA_ARCH' as ActiveTab, label: 'Prisma Schema & Architecture', icon: Database, badge: 'Phase 1 Core' },
  ];

  return (
    <header className="sticky top-0 z-50 bg-slate-950/95 backdrop-blur-md border-b border-slate-800/80">
      {/* Top Sovereign Status Bar */}
      <div className="px-4 py-2 border-b border-slate-900 bg-slate-900/60 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <span className="font-bold text-slate-100 tracking-wider">GLOBALTRADEOS UNIFIED ENTERPRISE</span>
          </div>
          <span className="px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20 font-mono text-[10px]">
            v2026.8 SOVEREIGN
          </span>
          <span className="hidden md:inline px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-mono text-[10px]">
            DECIMAL(18, 4) STRICT PRECISION
          </span>
        </div>

        {/* Global Live Financial & Operational Ticker */}
        <div className="flex items-center gap-4 text-slate-300 font-mono text-[11px] overflow-x-auto">
          <div className="flex items-center gap-1.5 bg-slate-800/50 px-2.5 py-1 rounded border border-slate-700/50">
            <DollarSign className="w-3.5 h-3.5 text-emerald-400" />
            <span className="text-slate-400">Total FOB:</span>
            <span className="font-semibold text-emerald-400">${telemetry.totalExportFobUsd.toLocaleString()}</span>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-800/50 px-2.5 py-1 rounded border border-slate-700/50">
            <Box className="w-3.5 h-3.5 text-blue-400" />
            <span className="text-slate-400">Active Containers:</span>
            <span className="font-semibold text-blue-400">{telemetry.activeContainers}</span>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-800/50 px-2.5 py-1 rounded border border-slate-700/50">
            <Activity className="w-3.5 h-3.5 text-amber-400" />
            <span className="text-slate-400">PI Soft-Holds:</span>
            <span className="font-semibold text-amber-400">{telemetry.openPiHoldsCount} Active</span>
          </div>

          {telemetry.flaggedTaxDiscrepancies > 0 && (
            <div className="flex items-center gap-1.5 bg-rose-500/10 px-2.5 py-1 rounded border border-rose-500/30 text-rose-400">
              <AlertCircle className="w-3.5 h-3.5 animate-bounce" />
              <span>{telemetry.flaggedTaxDiscrepancies} Tax Audit Mismatch</span>
            </div>
          )}

          {telemetry.pendingHitlCount > 0 && (
            <div className="flex items-center gap-1.5 bg-amber-500/10 px-2.5 py-1 rounded border border-amber-500/30 text-amber-400">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{telemetry.pendingHitlCount} HITL Pending</span>
            </div>
          )}
        </div>
      </div>

      {/* Main Navigation Tabs */}
      <div className="px-4 overflow-x-auto no-scrollbar">
        <nav className="flex items-center gap-1 py-2 min-w-max">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                id={`nav-btn-${item.id.toLowerCase()}`}
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30 font-semibold'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900/80'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                <span>{item.label}</span>
                {item.alertCount !== undefined && item.alertCount > 0 ? (
                  <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-500 text-white">
                    {item.alertCount}
                  </span>
                ) : item.badge ? (
                  <span
                    className={`text-[9px] px-1.5 py-0.2 rounded font-mono ${
                      isActive ? 'bg-blue-700 text-blue-100' : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {item.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
};
