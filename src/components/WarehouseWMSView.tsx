// GlobalTradeOS - WarehouseContext
// Sovereign WMS & "Sellable Stock in Front of Eyes" Spatial Matrix

import React, { useEffect, useState } from 'react';
import {
  Warehouse,
  Package,
  Layers,
  Search,
  Filter,
  CheckCircle2,
  AlertTriangle,
  Lock,
  Truck,
  Building,
  Activity,
} from 'lucide-react';
import { Product, SellableStockMatrixRow, WarehouseBin, WarehouseFacility } from '../types';

interface WarehouseWMSViewProps {
  products: Product[];
}

export const WarehouseWMSView: React.FC<WarehouseWMSViewProps> = ({ products }) => {
  const [matrix, setMatrix] = useState<SellableStockMatrixRow[]>([]);
  const [facility, setFacility] = useState<WarehouseFacility | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>('ALL');
  const [selectedBin, setSelectedBin] = useState<WarehouseBin | null>(null);

  const fetchWmsData = async () => {
    try {
      const res = await fetch('/api/warehouse/matrix');
      const data = await res.json();
      setMatrix(data.matrix || []);
      setFacility(data.facility || null);
      if (data.facility?.bins?.length > 0 && !selectedBin) {
        setSelectedBin(data.facility.bins[0]);
      }
    } catch (err) {
      console.error('Failed to load WMS data:', err);
    }
  };

  useEffect(() => {
    fetchWmsData();
  }, []);

  const filteredMatrix = matrix.filter(
    (row) =>
      row.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      row.sku.toLowerCase().includes(searchQuery.toLowerCase()) ||
      row.hsCode.includes(searchQuery)
  );

  return (
    <div className="space-y-6">
      {/* Title & Facility Summary */}
      <div className="bg-slate-900/60 p-5 rounded-2xl border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20">
            <Warehouse className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white tracking-wide">
              Warehouse WMS & "Sellable Stock in Front of Eyes"
            </h2>
            <p className="text-xs text-slate-400">
              Live physical on-hand vs PI soft-held reservations vs container staging matrix & spatial rack occupancy
            </p>
          </div>
        </div>

        {facility && (
          <div className="flex items-center gap-3 bg-slate-950 px-3.5 py-2 rounded-xl border border-slate-800 text-xs">
            <Building className="w-4 h-4 text-emerald-400" />
            <div>
              <div className="font-semibold text-slate-200">{facility.name}</div>
              <div className="text-[11px] text-slate-400 font-mono">
                {facility.occupiedCapacityCbm} / {facility.totalCapacityCbm} CBM (
                {((facility.occupiedCapacityCbm / facility.totalCapacityCbm) * 100).toFixed(1)}% Capacity)
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Main Grid: Sellable Stock Matrix Table (8 Cols) + Spatial Rack Bin Explorer (4 Cols) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left Column: High-Density Sellable Stock Matrix Table */}
        <div className="xl:col-span-8 space-y-4">
          <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  type="text"
                  placeholder="Filter by SKU, description, or HS Code..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Matrix Data Table */}
            <div className="overflow-x-auto rounded-xl border border-slate-800">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-950 border-b border-slate-800 text-[11px] font-mono text-slate-400 uppercase">
                    <th className="p-3">SKU & Product Name</th>
                    <th className="p-3 text-right">Physical On-Hand</th>
                    <th className="p-3 text-right">PI Soft-Held</th>
                    <th className="p-3 text-right">Staged Container</th>
                    <th className="p-3 text-right text-emerald-400 font-bold">Available to Sell (ATS)</th>
                    <th className="p-3 text-right">ATS (CBM / Wt)</th>
                    <th className="p-3 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-mono">
                  {filteredMatrix.map((row) => (
                    <tr key={row.sku} className="hover:bg-slate-800/30 transition-colors">
                      <td className="p-3 font-sans">
                        <div className="font-semibold text-slate-100 line-clamp-1">{row.name}</div>
                        <div className="flex items-center gap-2 text-[10px] text-slate-400 font-mono pt-0.5">
                          <span className="text-blue-400">{row.sku}</span>
                          <span>•</span>
                          <span>HS: {row.hsCode}</span>
                          <span>•</span>
                          <span>Bin: {row.primaryBinCode}</span>
                        </div>
                      </td>
                      <td className="p-3 text-right text-slate-300 font-bold">
                        {row.physicalOnHandCartons.toLocaleString()} ctns
                      </td>
                      <td className="p-3 text-right text-amber-400">
                        {row.softHeldPiCartons > 0 ? `-${row.softHeldPiCartons} ctns` : '0'}
                      </td>
                      <td className="p-3 text-right text-blue-400">
                        {row.stagedContainerCartons > 0 ? `${row.stagedContainerCartons} ctns` : '0'}
                      </td>
                      <td className="p-3 text-right text-emerald-400 font-bold text-sm bg-emerald-500/5">
                        {row.availableToSellCartons.toLocaleString()} ctns
                      </td>
                      <td className="p-3 text-right text-[11px] text-slate-400">
                        <div>{row.availableToSellCbm} CBM</div>
                        <div className="text-[10px] text-slate-500">{row.availableToSellWeightKg.toLocaleString()} kg</div>
                      </td>
                      <td className="p-3 text-center">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            row.stockStatusHealth === 'HEALTHY'
                              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                              : row.stockStatusHealth === 'COMMITTED_HIGH'
                              ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                              : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                          }`}
                        >
                          {row.stockStatusHealth}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right Column: Spatial Bin & Rack Visualizer (4 Cols) */}
        <div className="xl:col-span-4 space-y-4">
          <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-4">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center justify-between">
              <span>Spatial Warehouse Bins</span>
              <span className="text-[11px] font-mono text-slate-400">
                {facility?.bins.length || 0} Monitored Bins
              </span>
            </h3>

            {/* 2D/3D Rack Occupancy Visualizer */}
            <div className="grid grid-cols-2 gap-2.5">
              {facility?.bins.map((bin) => {
                const isSelected = selectedBin?.id === bin.id;
                const occupancyPct = ((bin.occupiedCbm / bin.maxCapacityCbm) * 100).toFixed(0);

                return (
                  <div
                    key={bin.id}
                    onClick={() => setSelectedBin(bin)}
                    className={`p-3 rounded-xl border transition-all cursor-pointer space-y-2 ${
                      isSelected
                        ? 'bg-blue-950/60 border-blue-500 ring-1 ring-blue-500'
                        : 'bg-slate-950 border-slate-800/80 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-mono font-bold text-slate-200">{bin.binCode}</span>
                      <span
                        className={`text-[9px] font-mono px-1.5 py-0.2 rounded ${
                          bin.status === 'AVAILABLE_TO_SELL'
                            ? 'bg-emerald-500/10 text-emerald-400'
                            : bin.status === 'SOFT_HELD_FOR_PI'
                            ? 'bg-amber-500/10 text-amber-400'
                            : 'bg-blue-500/10 text-blue-400'
                        }`}
                      >
                        {bin.status === 'AVAILABLE_TO_SELL' ? 'ATS' : bin.status === 'SOFT_HELD_FOR_PI' ? 'PI HOLD' : 'STAGED'}
                      </span>
                    </div>

                    <div className="text-[11px] text-slate-300 line-clamp-1 font-semibold">
                      {bin.productName}
                    </div>

                    <div className="w-full bg-slate-900 h-1.5 rounded-full overflow-hidden">
                      <div
                        className={`h-full ${
                          Number(occupancyPct) > 90 ? 'bg-amber-500' : 'bg-blue-500'
                        }`}
                        style={{ width: `${occupancyPct}%` }}
                      />
                    </div>

                    <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                      <span>{bin.cartonsStored} ctns</span>
                      <span>{occupancyPct}% CBM</span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Selected Bin Deep Inspector */}
            {selectedBin && (
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5 text-xs">
                <div className="flex justify-between items-center text-slate-200 font-bold">
                  <span>Bin Inspector: {selectedBin.binCode}</span>
                  <span className="font-mono text-emerald-400">{selectedBin.batchNumber}</span>
                </div>
                <div className="space-y-1 font-mono text-[11px] text-slate-400">
                  <div>SKU: <span className="text-slate-200">{selectedBin.sku}</span></div>
                  <div>Stored Cartons: <span className="text-slate-200 font-bold">{selectedBin.cartonsStored}</span></div>
                  <div>Stored Pieces: <span className="text-slate-200">{selectedBin.piecesStored}</span></div>
                  <div>Occupied Volume: <span className="text-slate-200">{selectedBin.occupiedCbm} / {selectedBin.maxCapacityCbm} CBM</span></div>
                  <div>Weight Load: <span className="text-slate-200">{selectedBin.currentWeightKg} / {selectedBin.maxWeightKg} kg</span></div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
