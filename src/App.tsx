// GlobalTradeOS - Unified Enterprise & Gov Edition
// Sovereign Command Center & Enterprise Application Entrypoint

import React, { useState, useEffect } from 'react';
import { ActiveTab, Navbar } from './components/Navbar';
import { Container3DVisualizer } from './components/Container3DVisualizer';
import { QuotationPIView } from './components/QuotationPIView';
import { WarehouseWMSView } from './components/WarehouseWMSView';
import { B2BCommerceView } from './components/B2BCommerceView';
import { TaxAuditView } from './components/TaxAuditView';
import { DualBillingView } from './components/DualBillingView';
import { TransitAuditView } from './components/TransitAuditView';
import { BankingHITLView } from './components/BankingHITLView';
import { FinanceAuditView } from './components/FinanceAuditView';
import { SchemaExplorerView } from './components/SchemaExplorerView';
import { Product, ProformaInvoice } from './types';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('SPATIAL_3D');
  const [products, setProducts] = useState<Product[]>([]);
  const [stagedQuotationItems, setStagedQuotationItems] = useState<
    { product: Product; quantityCartons: number }[] | undefined
  >(undefined);

  const [telemetry, setTelemetry] = useState({
    activeContainers: 4,
    totalExportFobUsd: 184500,
    openPiHoldsCount: 2,
    pendingHitlCount: 1,
    flaggedTaxDiscrepancies: 1,
  });

  // Load Master Products & System Telemetry on Mount
  useEffect(() => {
    const loadInitialData = async () => {
      try {
        const prodRes = await fetch('/api/products');
        const prods = await prodRes.json();
        if (Array.isArray(prods)) {
          setProducts(prods);
        }

        // Fetch Health / Telemetry
        const healthRes = await fetch('/api/health');
        const healthData = await healthRes.json();

        // Fetch counts from endpoints
        const billsRes = await fetch('/api/tax-audit/bills');
        const bills = await billsRes.json();
        const discrepancyCount = Array.isArray(bills) ? bills.filter((b: any) => !b.isClean).length : 0;

        const txRes = await fetch('/api/banking/transactions');
        const txs = await txRes.json();
        const hitlCount = Array.isArray(txs) ? txs.filter((t: any) => t.settlementStatus === 'PENDING_HUMAN_RESOLUTION').length : 0;

        const piRes = await fetch('/api/quotations/pi-list');
        const pis = await piRes.json();
        const piCount = Array.isArray(pis) ? pis.filter((p: any) => p.status === 'ACTIVE_RESERVED').length : 0;

        setTelemetry((prev) => ({
          ...prev,
          flaggedTaxDiscrepancies: discrepancyCount,
          pendingHitlCount: hitlCount,
          openPiHoldsCount: piCount,
        }));
      } catch (err) {
        console.error('Failed to load initial sovereign data:', err);
      }
    };

    loadInitialData();
  }, [activeTab]);

  // Seamless Cross-Module Workflows
  const handleOpenQuotationFrom3D = (items: { product: Product; quantityCartons: number }[]) => {
    setStagedQuotationItems(items);
    setActiveTab('INCOTERMS_PI');
  };

  const handleConvertToDualInvoice = (pi: ProformaInvoice) => {
    setActiveTab('DUAL_BILLING');
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-blue-600 selection:text-white">
      {/* Sovereign Top Navbar & Live Telemetry Ticker */}
      <Navbar activeTab={activeTab} setActiveTab={setActiveTab} telemetry={telemetry} />

      {/* Main Workspace Viewport */}
      <main className="flex-1 w-full max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">
        {activeTab === 'SPATIAL_3D' && (
          <Container3DVisualizer
            products={products}
            onOpenQuotation={handleOpenQuotationFrom3D}
          />
        )}

        {activeTab === 'INCOTERMS_PI' && (
          <QuotationPIView
            products={products}
            initialItems={stagedQuotationItems}
            onConvertToDualInvoice={handleConvertToDualInvoice}
          />
        )}

        {activeTab === 'WAREHOUSE_WMS' && <WarehouseWMSView products={products} />}

        {activeTab === 'B2B_COMMERCE' && (
          <B2BCommerceView
            products={products}
            onOpenContainer3D={() => setActiveTab('SPATIAL_3D')}
          />
        )}

        {activeTab === 'TAX_AUDIT' && <TaxAuditView />}

        {activeTab === 'DUAL_BILLING' && <DualBillingView />}

        {activeTab === 'TRANSIT_AUDIT' && <TransitAuditView />}

        {activeTab === 'BANKING_HITL' && <BankingHITLView />}

        {activeTab === 'FINANCE_CA' && <FinanceAuditView />}

        {activeTab === 'SCHEMA_ARCH' && <SchemaExplorerView />}
      </main>

      {/* Sovereign Footer Status */}
      <footer className="border-t border-slate-900 bg-slate-950/80 px-6 py-4 text-xs text-slate-500 flex flex-col sm:flex-row items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-mono">
          <div className="w-2 h-2 rounded-full bg-emerald-500" />
          <span>GlobalTradeOS Engine: Sovereign Multi-Tenant Active</span>
        </div>
        <div className="font-mono text-[11px]">
          Compliant with Incoterms 2020 • SOLAS VGM • ISO 6346 • GST Act 2017 • RBI e-BRC Directives
        </div>
      </footer>
    </div>
  );
}
