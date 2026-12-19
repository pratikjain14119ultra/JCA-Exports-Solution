// GlobalTradeOS - B2BCommerceContext
// Private Wholesale Buyer Showroom & Dynamic Container-Load Cart Builder

import React, { useState } from 'react';
import {
  Layers,
  ShoppingCart,
  DollarSign,
  Box,
  Truck,
  Plus,
  Minus,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
} from 'lucide-react';
import { ContainerType, Product } from '../types';

interface B2BCommerceViewProps {
  products: Product[];
  onOpenContainer3D?: () => void;
}

export const B2BCommerceView: React.FC<B2BCommerceViewProps> = ({ products, onOpenContainer3D }) => {
  const [selectedCurrency, setSelectedCurrency] = useState<'USD' | 'EUR' | 'AED' | 'GBP'>('USD');
  const [targetContainer, setTargetContainer] = useState<ContainerType>('40HC');
  const [cartQuantities, setCartQuantities] = useState<Record<string, number>>({
    'prod-01': 1200,
    'prod-02': 300,
  });

  const currencyRates: Record<string, number> = {
    USD: 1.0,
    EUR: 0.92,
    AED: 3.67,
    GBP: 0.79,
  };

  const containerSpecs: Record<ContainerType, { maxCbm: number; maxPayloadKg: number }> = {
    '20GP': { maxCbm: 33.2, maxPayloadKg: 28180 },
    '40GP': { maxCbm: 67.7, maxPayloadKg: 26680 },
    '40HC': { maxCbm: 76.4, maxPayloadKg: 26580 },
    '45HC': { maxCbm: 86.0, maxPayloadKg: 25600 },
    'LCL_PALLET': { maxCbm: 2.2, maxPayloadKg: 1200 },
  };

  let totalCartons = 0;
  let totalCbm = 0;
  let totalWeightKg = 0;
  let totalSubtotalUsd = 0;

  Object.entries(cartQuantities).forEach(([prodId, rawQty]) => {
    const qty = Number(rawQty) || 0;
    const prod = products.find((p) => p.id === prodId);
    if (prod && qty > 0) {
      totalCartons += qty;
      totalCbm += prod.cartonVolumeCbm * qty;
      totalWeightKg += prod.cartonGrossWeightKg * qty;
      totalSubtotalUsd += prod.baseExportPriceUsd * qty;
    }
  });

  const targetSpec = containerSpecs[targetContainer];
  const cbmUtilizationPct = Math.min(100, Math.round((totalCbm / targetSpec.maxCbm) * 100));
  const weightUtilizationPct = Math.min(100, Math.round((totalWeightKg / targetSpec.maxPayloadKg) * 100));

  const convertPrice = (usd: number) => {
    const rate = currencyRates[selectedCurrency];
    const converted = usd * rate;
    return `${selectedCurrency === 'USD' ? '$' : selectedCurrency === 'EUR' ? '€' : selectedCurrency === 'GBP' ? '£' : 'AED '} ${converted.toFixed(2)}`;
  };

  return (
    <div className="space-y-6">
      {/* Showroom Header */}
      <div className="bg-slate-900/60 p-5 rounded-2xl border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white tracking-wide">
              Private Wholesale Buyer Showroom & Container Cart Builder
            </h2>
            <p className="text-xs text-slate-400">
              Contract wholesale pricing, live volume/weight stuffing gauges, and multi-currency catalog
            </p>
          </div>
        </div>

        {/* Currency Selector */}
        <div className="flex items-center gap-2 bg-slate-950 p-1 rounded-xl border border-slate-800">
          {(['USD', 'EUR', 'AED', 'GBP'] as const).map((curr) => (
            <button
              key={curr}
              onClick={() => setSelectedCurrency(curr)}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer ${
                selectedCurrency === curr ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {curr}
            </button>
          ))}
        </div>
      </div>

      {/* Main Grid: Catalog Cards (8 cols) + Container Load Cart (4 cols) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left Column: Product Cards */}
        <div className="xl:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-4">
          {products.map((prod) => {
            const qtyInCart = cartQuantities[prod.id] || 0;
            return (
              <div
                key={prod.id}
                className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 flex flex-col justify-between space-y-4 hover:border-slate-700 transition-all shadow-lg"
              >
                <div className="space-y-2">
                  <div className="flex justify-between items-start">
                    <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20">
                      {prod.sku}
                    </span>
                    <span className="font-mono text-xs text-emerald-400 font-bold">
                      {convertPrice(prod.baseExportPriceUsd)} / ctn
                    </span>
                  </div>

                  <h3 className="text-sm font-bold text-slate-100 line-clamp-1">{prod.name}</h3>
                  <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">{prod.description}</p>
                </div>

                {/* Packaging & Tax Meta */}
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800/80 text-[11px] font-mono grid grid-cols-2 gap-2 text-slate-400">
                  <div>Ctn Size: <span className="text-slate-200">{prod.cartonLengthCm}×{prod.cartonWidthCm}×{prod.cartonHeightCm} cm</span></div>
                  <div>Ctn Volume: <span className="text-slate-200">{prod.cartonVolumeCbm} CBM</span></div>
                  <div>Ctn Weight: <span className="text-slate-200">{prod.cartonGrossWeightKg} kg</span></div>
                  <div>Pcs/Carton: <span className="text-slate-200">{prod.piecesPerCarton}</span></div>
                </div>

                {/* Cart Quantity Controller */}
                <div className="flex items-center justify-between pt-2 border-t border-slate-800/60">
                  <span className="text-xs text-slate-400">Order Quantity:</span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() =>
                        setCartQuantities({
                          ...cartQuantities,
                          [prod.id]: Math.max(0, qtyInCart - 50),
                        })
                      }
                      className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="font-mono text-xs font-bold text-white w-14 text-center">
                      {qtyInCart}
                    </span>
                    <button
                      onClick={() =>
                        setCartQuantities({
                          ...cartQuantities,
                          [prod.id]: qtyInCart + 50,
                        })
                      }
                      className="p-1.5 rounded-lg bg-blue-600 text-white hover:bg-blue-500 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Right Column: Dynamic Container-Load Cart Builder */}
        <div className="xl:col-span-4 space-y-4">
          <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <ShoppingCart className="w-4 h-4 text-blue-400" />
                <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                  Container-Load Cart Builder
                </h3>
              </div>
              <span className="font-mono text-xs text-slate-400 font-bold">{totalCartons} Cartons</span>
            </div>

            {/* Target Container Size Selector */}
            <div className="space-y-1.5">
              <label className="text-xs text-slate-400">Target Container Spec:</label>
              <div className="grid grid-cols-4 gap-1.5">
                {(['20GP', '40GP', '40HC', '45HC'] as ContainerType[]).map((type) => (
                  <button
                    key={type}
                    onClick={() => setTargetContainer(type)}
                    className={`py-1 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer ${
                      targetContainer === type ? 'bg-blue-600 text-white' : 'bg-slate-950 text-slate-400'
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>

            {/* Volume Utilization Meter */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">Volume Filled:</span>
                <span className="font-mono font-bold text-blue-400">
                  {totalCbm.toFixed(2)} / {targetSpec.maxCbm} CBM ({cbmUtilizationPct}%)
                </span>
              </div>
              <div className="w-full bg-slate-950 h-3 rounded-full overflow-hidden p-0.5 border border-slate-800">
                <div
                  className={`h-full rounded-full transition-all ${
                    cbmUtilizationPct >= 99 ? 'bg-rose-500' : cbmUtilizationPct >= 85 ? 'bg-amber-500' : 'bg-blue-500'
                  }`}
                  style={{ width: `${cbmUtilizationPct}%` }}
                />
              </div>
            </div>

            {/* Weight Utilization Meter */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">Weight Filled:</span>
                <span className="font-mono font-bold text-emerald-400">
                  {totalWeightKg.toLocaleString()} / {targetSpec.maxPayloadKg.toLocaleString()} kg ({weightUtilizationPct}%)
                </span>
              </div>
              <div className="w-full bg-slate-950 h-3 rounded-full overflow-hidden p-0.5 border border-slate-800">
                <div
                  className={`h-full rounded-full transition-all ${
                    weightUtilizationPct >= 99
                      ? 'bg-rose-500'
                      : weightUtilizationPct >= 85
                      ? 'bg-amber-500'
                      : 'bg-emerald-500'
                  }`}
                  style={{ width: `${weightUtilizationPct}%` }}
                />
              </div>
            </div>

            {/* Total Value Summary */}
            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
              <div className="flex justify-between text-xs text-slate-400">
                <span>Estimated FOB Subtotal:</span>
                <span className="font-mono text-white font-bold">{convertPrice(totalSubtotalUsd)}</span>
              </div>
              <div className="text-[10px] text-slate-500 leading-relaxed">
                Full Container Load (FCL) ensures maximum shipping rate efficiency and eliminates LCL handling surcharges.
              </div>
            </div>

            {/* CTA Button */}
            {onOpenContainer3D && (
              <button
                onClick={onOpenContainer3D}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-xs shadow-lg shadow-blue-600/30 cursor-pointer transition-all flex items-center justify-center gap-2"
              >
                <Box className="w-4 h-4" />
                <span>Simulate 3D Container Stuffing</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
