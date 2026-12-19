// GlobalTradeOS - QuotationPIContext
// Multi-Incoterm 2020 Quotation Step Matrix & Proforma Invoice Soft-Hold Service

import React, { useState, useEffect } from 'react';
import {
  Globe2,
  CheckCircle2,
  Clock,
  Lock,
  ArrowRight,
  Shield,
  CreditCard,
  Building,
  FileCheck,
  Zap,
  Sliders,
  DollarSign,
  Package,
} from 'lucide-react';
import { Incoterm, IncotermCostBreakdown, Product, ProformaInvoice } from '../types';

interface QuotationPIViewProps {
  products: Product[];
  initialItems?: { product: Product; quantityCartons: number }[];
  onConvertToDualInvoice?: (pi: ProformaInvoice) => void;
}

export const QuotationPIView: React.FC<QuotationPIViewProps> = ({
  products,
  initialItems,
  onConvertToDualInvoice,
}) => {
  const [items, setItems] = useState<{ product: Product; quantityCartons: number }[]>(
    initialItems && initialItems.length > 0
      ? initialItems
      : [
          { product: products[0] || {} as any, quantityCartons: 1800 },
          { product: products[2] || {} as any, quantityCartons: 500 },
        ]
  );

  const [benchmarks, setBenchmarks] = useState({
    originPort: 'Nhava Sheva (INNSA1), India',
    destinationPort: 'Port of Rotterdam (NLRTM), Netherlands',
    domesticTruckingPerCbm: 18.5,
    chaCustomsOriginPerCbm: 12.0,
    oceanFreightPerCbm: 42.0,
    marineInsuranceRatePct: 0.35,
    destinationPortPerCbm: 24.0,
    destinationDutyRatePct: 6.5,
    destinationTruckingPerCbm: 28.0,
  });

  const [quotationData, setQuotationData] = useState<any>(null);
  const [selectedIncoterm, setSelectedIncoterm] = useState<Incoterm>('FOB');
  const [buyerName, setBuyerName] = useState('Al-Mansoor Trading LLC');
  const [buyerTaxId, setBuyerTaxId] = useState('TRN-100293847100003');
  const [buyerCountry, setBuyerCountry] = useState('ARE');
  const [buyerAddress, setBuyerAddress] = useState('Plot 418, Al Quoz Industrial Area 3, Dubai, UAE');

  const [piList, setPiList] = useState<ProformaInvoice[]>([]);
  const [activeCreatedPi, setActiveCreatedPi] = useState<ProformaInvoice | null>(null);
  const [isGeneratingPi, setIsGeneratingPi] = useState(false);

  // Recalculate quotation matrix
  const recalculate = async () => {
    try {
      const res = await fetch('/api/quotations/calculate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: items.map((it) => ({
            productId: it.product.id,
            quantityCartons: it.quantityCartons,
          })),
          benchmarks,
        }),
      });
      const data = await res.json();
      setQuotationData(data);
    } catch (err) {
      console.error('Failed to calculate quotation:', err);
    }
  };

  const loadPiList = async () => {
    try {
      const res = await fetch('/api/quotations/pi-list');
      const data = await res.json();
      if (Array.isArray(data)) {
        setPiList(data);
        if (data.length > 0 && !activeCreatedPi) {
          setActiveCreatedPi(data[0]);
        }
      }
    } catch (err) {
      console.error('Failed to load PI list:', err);
    }
  };

  useEffect(() => {
    recalculate();
    loadPiList();
  }, [items, benchmarks]);

  const handleCreateProformaInvoice = async () => {
    setIsGeneratingPi(true);
    try {
      const res = await fetch('/api/quotations/create-pi', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          buyerName,
          buyerTaxId,
          buyerCountry,
          buyerAddress,
          selectedIncoterm,
          items: items.map((it) => ({
            productId: it.product.id,
            quantityCartons: it.quantityCartons,
          })),
        }),
      });
      const newPi = await res.json();
      setActiveCreatedPi(newPi);
      setPiList([newPi, ...piList]);
    } catch (err) {
      console.error('Failed to create PI:', err);
    } finally {
      setIsGeneratingPi(false);
    }
  };

  const incotermOrder: Incoterm[] = ['EXW', 'FCA', 'FOB', 'CFR', 'CIF', 'DAP', 'DDP'];

  return (
    <div className="space-y-6">
      {/* Title Header */}
      <div className="bg-slate-900/60 p-5 rounded-2xl border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20">
            <Globe2 className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white tracking-wide">
              Multi-Incoterm 2020 Cost Engine & Proforma Invoice (PI) Service
            </h2>
            <p className="text-xs text-slate-400">
              Side-by-side Incoterm cost buildup (EXW $\to$ DDP), automated stock soft-hold reservation, and 1-click invoice conversion
            </p>
          </div>
        </div>

        {activeCreatedPi && onConvertToDualInvoice && (
          <button
            onClick={() => onConvertToDualInvoice(activeCreatedPi)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold shadow-lg shadow-emerald-600/30 cursor-pointer transition-all"
          >
            <Zap className="w-4 h-4" />
            <span>Generate Synchronized Dual-Invoice ({activeCreatedPi.piNumber})</span>
          </button>
        )}
      </div>

      {/* Main Grid: Incoterms Step Matrix + PI Issuer */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left Column: Side-by-Side 7 Incoterms Cards (8 Cols) */}
        <div className="xl:col-span-8 space-y-5">
          <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                  Incoterms 2020 Step Matrix Comparison
                </h3>
                <p className="text-xs text-slate-400">
                  Cargo Profile: {quotationData?.totalCartons || 0} Cartons | {quotationData?.totalCbm || 0} CBM |{' '}
                  {quotationData?.totalGrossWeightKg?.toLocaleString() || 0} kg
                </p>
              </div>

              {/* Benchmark Origin/Dest Tags */}
              <div className="flex items-center gap-2 text-xs font-mono">
                <span className="px-2.5 py-1 rounded bg-slate-950 border border-slate-800 text-slate-300">
                  POL: {benchmarks.originPort.split('(')[0]}
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-slate-600" />
                <span className="px-2.5 py-1 rounded bg-slate-950 border border-slate-800 text-slate-300">
                  POD: {benchmarks.destinationPort.split('(')[0]}
                </span>
              </div>
            </div>

            {/* Incoterm Cards Horizontal Flow */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
              {quotationData?.tiers &&
                incotermOrder.map((term) => {
                  const tier: IncotermCostBreakdown = quotationData.tiers[term];
                  if (!tier) return null;
                  const isSelected = selectedIncoterm === term;

                  return (
                    <div
                      key={term}
                      id={`incoterm-tier-${term.toLowerCase()}`}
                      onClick={() => setSelectedIncoterm(term)}
                      className={`p-3.5 rounded-xl border transition-all cursor-pointer space-y-2 ${
                        isSelected
                          ? 'bg-blue-950/60 border-blue-500 shadow-lg shadow-blue-500/20 ring-1 ring-blue-500'
                          : 'bg-slate-950/70 border-slate-800/80 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className={`font-mono text-xs font-black px-2 py-0.5 rounded ${
                            isSelected ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-300'
                          }`}
                        >
                          {term}
                        </span>
                        {isSelected && <CheckCircle2 className="w-4 h-4 text-blue-400" />}
                      </div>

                      <div>
                        <div className="text-[10px] text-slate-400 uppercase tracking-wider">Total Quotation</div>
                        <div className="text-base font-bold font-mono text-white">
                          ${tier.totalCostUsd.toLocaleString()}
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono">
                          ${tier.unitCostPerCartonUsd} / carton
                        </div>
                      </div>

                      {/* Micro Component Breakdown */}
                      <div className="pt-2 border-t border-slate-800/60 text-[10px] space-y-1 font-mono text-slate-400">
                        {term !== 'EXW' && tier.components.oceanFreight > 0 && (
                          <div className="flex justify-between">
                            <span>Ocean Freight:</span>
                            <span className="text-slate-200">${tier.components.oceanFreight}</span>
                          </div>
                        )}
                        {term === 'CIF' || term === 'DAP' || term === 'DDP' ? (
                          <div className="flex justify-between">
                            <span>Marine Ins:</span>
                            <span className="text-slate-200">${tier.components.marineInsurance}</span>
                          </div>
                        ) : null}
                        {term === 'DDP' && (
                          <div className="flex justify-between">
                            <span>Dest Duty:</span>
                            <span className="text-emerald-400">${tier.components.destinationCustomsDuty}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>

          {/* Dynamic Cargo Benchmarks Slider Bar */}
          <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-3">
            <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
              <Sliders className="w-3.5 h-3.5 text-blue-400" />
              <span>Real-Time Logistics Benchmark Rates</span>
            </h4>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                <label className="text-slate-400 block text-[11px] mb-1">Ocean Freight ($/CBM):</label>
                <input
                  type="number"
                  value={benchmarks.oceanFreightPerCbm}
                  onChange={(e) => setBenchmarks({ ...benchmarks, oceanFreightPerCbm: Number(e.target.value) })}
                  className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-700 text-slate-100 font-mono text-xs"
                />
              </div>

              <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                <label className="text-slate-400 block text-[11px] mb-1">Domestic Origin Trucking ($/CBM):</label>
                <input
                  type="number"
                  value={benchmarks.domesticTruckingPerCbm}
                  onChange={(e) => setBenchmarks({ ...benchmarks, domesticTruckingPerCbm: Number(e.target.value) })}
                  className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-700 text-slate-100 font-mono text-xs"
                />
              </div>

              <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                <label className="text-slate-400 block text-[11px] mb-1">Marine Ins Rate (% CIF 110%):</label>
                <input
                  type="number"
                  step="0.05"
                  value={benchmarks.marineInsuranceRatePct}
                  onChange={(e) => setBenchmarks({ ...benchmarks, marineInsuranceRatePct: Number(e.target.value) })}
                  className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-700 text-slate-100 font-mono text-xs"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Formal Proforma Invoice (PI) & Soft-Hold Details (4 Cols) */}
        <div className="xl:col-span-4 space-y-4">
          <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <FileCheck className="w-4 h-4 text-emerald-400" />
                <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                  Proforma Invoice (PI) Issuer
                </h3>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-bold">
                Selected: {selectedIncoterm}
              </span>
            </div>

            {/* Buyer Details Form */}
            <div className="space-y-2.5 text-xs">
              <div>
                <label className="text-slate-400 block text-[11px] mb-0.5">Buyer Corporate Name:</label>
                <input
                  type="text"
                  value={buyerName}
                  onChange={(e) => setBuyerName(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-slate-400 block text-[11px] mb-0.5">Buyer TRN/VAT:</label>
                  <input
                    type="text"
                    value={buyerTaxId}
                    onChange={(e) => setBuyerTaxId(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 font-mono"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block text-[11px] mb-0.5">Country ISO-3:</label>
                  <input
                    type="text"
                    value={buyerCountry}
                    onChange={(e) => setBuyerCountry(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-400 block text-[11px] mb-0.5">Delivery Address:</label>
                <input
                  type="text"
                  value={buyerAddress}
                  onChange={(e) => setBuyerAddress(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-xs"
                />
              </div>
            </div>

            {/* Soft-Hold Stock Reservation Indicator */}
            <div className="p-3 rounded-xl bg-blue-950/40 border border-blue-500/30 text-xs space-y-1.5">
              <div className="flex items-center gap-2 text-blue-400 font-bold">
                <Lock className="w-3.5 h-3.5" />
                <span>Automatic 7-Day Soft-Hold Stock Reservation</span>
              </div>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                Issuing this PI locks physical stock in warehouse inventory for 7 days pending 30% advance SWIFT wire.
              </p>
            </div>

            {/* Banking Routing Details Preview */}
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-[11px] font-mono space-y-1 text-slate-400">
              <div className="text-slate-200 font-bold mb-1 flex items-center gap-1.5">
                <Building className="w-3.5 h-3.5 text-slate-400" />
                <span>Standard Chartered Banking Wire Instructions:</span>
              </div>
              <div>IBAN: <span className="text-slate-200">IN98SCBL00001928471029</span></div>
              <div>SWIFT/BIC: <span className="text-slate-200">SCBLINBBXXX</span></div>
              <div>Intermediary: <span className="text-slate-200">SCBLUS33XXX (SCB New York)</span></div>
              <div>Authorized Dealer (AD) Code: <span className="text-slate-200">0300182</span></div>
            </div>

            {/* Generate PI Button */}
            <button
              id="generate-pi-button"
              onClick={handleCreateProformaInvoice}
              disabled={isGeneratingPi}
              className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-lg shadow-blue-600/30 cursor-pointer transition-all flex items-center justify-center gap-2"
            >
              <FileCheck className="w-4 h-4" />
              <span>{isGeneratingPi ? 'Reserving Stock & Generating PI...' : 'Issue Formal Proforma Invoice'}</span>
            </button>

            {/* Active PI Card */}
            {activeCreatedPi && (
              <div className="p-3 rounded-xl bg-slate-950 border border-emerald-500/40 space-y-2 text-xs">
                <div className="flex justify-between items-center text-emerald-400 font-bold">
                  <span>{activeCreatedPi.piNumber} Active</span>
                  <span className="font-mono text-[10px] bg-emerald-500/10 px-2 py-0.5 rounded">
                    30% ADVANCE DUE: ${activeCreatedPi.advanceAmountDueUsd.toLocaleString()}
                  </span>
                </div>
                <div className="text-[11px] text-slate-300">
                  Total PI Amount: <span className="font-bold text-white">${activeCreatedPi.totalAmountUsd.toLocaleString()} {activeCreatedPi.currency}</span>
                </div>
                <div className="text-[10px] text-slate-500 font-mono">
                  Expires: {new Date(activeCreatedPi.reservationExpiresAt).toLocaleDateString()} (Soft-Hold Active)
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
