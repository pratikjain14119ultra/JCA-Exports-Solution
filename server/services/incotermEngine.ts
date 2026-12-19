// GlobalTradeOS - QuotationPIContext
// Multi-Incoterm Cost Matrix Engine (Incoterms 2020: EXW -> FCA -> FOB -> CFR -> CIF -> DAP -> DDP)
// Automated Stock Soft-Hold Reservation & Conversion

import Decimal from 'decimal.js';
import { Incoterm, IncotermCostBreakdown, Product, Quotation, QuotationItem } from '../../src/types';

export interface IncotermBenchmarkParams {
  originPort: string;
  destinationPort: string;
  domesticTruckingPerCbm: number; // e.g., $18 / CBM
  chaCustomsOriginPerCbm: number;  // e.g., $12 / CBM
  oceanFreightPerCbm: number;      // e.g., $45 / CBM
  marineInsuranceRatePct: number;  // e.g., 0.35% of 110% CIF
  destinationPortPerCbm: number;   // e.g., $25 / CBM
  destinationDutyRatePct: number;  // e.g., 6.5% of CIF
  destinationTruckingPerCbm: number; // e.g., $30 / CBM
}

export const DEFAULT_INCOTERM_BENCHMARKS: IncotermBenchmarkParams = {
  originPort: 'Nhava Sheva (INNSA1), India',
  destinationPort: 'Port of Rotterdam (NLRTM), Netherlands',
  domesticTruckingPerCbm: 18.50,
  chaCustomsOriginPerCbm: 12.00,
  oceanFreightPerCbm: 42.00,
  marineInsuranceRatePct: 0.35, // 0.35%
  destinationPortPerCbm: 24.00,
  destinationDutyRatePct: 6.50, // 6.5%
  destinationTruckingPerCbm: 28.00,
};

export function calculateIncotermTiers(
  items: { product: Product; quantityCartons: number }[],
  benchmarks: IncotermBenchmarkParams = DEFAULT_INCOTERM_BENCHMARKS
): {
  quotationItems: QuotationItem[];
  totalCartons: number;
  totalPieces: number;
  totalCbm: number;
  totalGrossWeightKg: number;
  exwSubtotalUsd: number;
  tiers: Record<Incoterm, IncotermCostBreakdown>;
} {
  let totalCartons = 0;
  let totalPieces = 0;
  let totalCbmDec = new Decimal(0);
  let totalGrossWeightDec = new Decimal(0);
  let exwSubtotalDec = new Decimal(0);

  const quotationItems: QuotationItem[] = items.map((item, idx) => {
    const p = item.product;
    const cartons = item.quantityCartons;
    const pieces = cartons * p.piecesPerCarton;
    const cbm = new Decimal(p.cartonVolumeCbm).times(cartons);
    const grossWeight = new Decimal(p.cartonGrossWeightKg).times(cartons);
    const unitExw = new Decimal(p.baseExportPriceUsd);
    const lineAmount = unitExw.times(cartons);

    totalCartons += cartons;
    totalPieces += pieces;
    totalCbmDec = totalCbmDec.plus(cbm);
    totalGrossWeightDec = totalGrossWeightDec.plus(grossWeight);
    exwSubtotalDec = exwSubtotalDec.plus(lineAmount);

    return {
      id: `q-item-${idx + 1}`,
      productId: p.id,
      product: p,
      quantityCartons: cartons,
      totalPieces: pieces,
      totalCbm: Number(cbm.toFixed(4)),
      totalGrossWeightKg: Number(grossWeight.toFixed(2)),
      unitExwRateUsd: Number(unitExw.toFixed(2)),
      lineExwAmountUsd: Number(lineAmount.toFixed(2)),
    };
  });

  const totalCbm = totalCbmDec.toNumber();
  const cbm = totalCbmDec;

  // 1. EXW (Ex Works)
  const exwSubtotal = exwSubtotalDec;
  const exportPackaging = exwSubtotal.times(0.015); // 1.5% export strapping & seaworthy wrapping

  // 2. FCA (Free Carrier) = EXW + Packaging + Domestic Trucking
  const domesticTrucking = cbm.times(benchmarks.domesticTruckingPerCbm);
  const fcaTotal = exwSubtotal.plus(exportPackaging).plus(domesticTrucking);

  // 3. FOB (Free On Board) = FCA + CHA & CFS Port Handling + Origin Customs Clearance
  const chaPortHandling = cbm.times(benchmarks.chaCustomsOriginPerCbm);
  const originCustoms = new Decimal(150); // Document filing & terminal handling fee
  const fobTotal = fcaTotal.plus(chaPortHandling).plus(originCustoms);

  // 4. CFR (Cost and Freight) = FOB + Ocean Freight
  const oceanFreight = cbm.times(benchmarks.oceanFreightPerCbm);
  const cfrTotal = fobTotal.plus(oceanFreight);

  // 5. CIF (Cost, Insurance & Freight)
  // Marine Insurance Formula: Premium = (CFR * 1.10) * (Rate / 100)
  const marineInsurance = cfrTotal.times(1.10).times(benchmarks.marineInsuranceRatePct / 100);
  const cifTotal = cfrTotal.plus(marineInsurance);

  // 6. DAP (Delivered At Place) = CIF + Destination Port Handling + Destination Trucking
  const destinationPortCharges = cbm.times(benchmarks.destinationPortPerCbm);
  const destinationTrucking = cbm.times(benchmarks.destinationTruckingPerCbm);
  const dapTotal = cifTotal.plus(destinationPortCharges).plus(destinationTrucking);

  // 7. DDP (Delivered Duty Paid) = DAP + Destination Customs Duty & Import Clearance
  const destinationCustomsDuty = cifTotal.times(benchmarks.destinationDutyRatePct / 100);
  const ddpTotal = dapTotal.plus(destinationCustomsDuty);

  const makeBreakdown = (
    incoterm: Incoterm,
    total: Decimal,
    comps: {
      exwSubtotal: Decimal;
      exportPackaging: Decimal;
      domesticTrucking: Decimal;
      chaPortHandling: Decimal;
      originCustoms: Decimal;
      oceanFreight: Decimal;
      marineInsurance: Decimal;
      destinationPortCharges: Decimal;
      destinationCustomsDuty: Decimal;
      destinationTrucking: Decimal;
    }
  ): IncotermCostBreakdown => ({
    incoterm,
    totalCostUsd: Number(total.toFixed(2)),
    unitCostPerCartonUsd: totalCartons > 0 ? Number(total.dividedBy(totalCartons).toFixed(2)) : 0,
    components: {
      exwSubtotal: Number(comps.exwSubtotal.toFixed(2)),
      exportPackaging: Number(comps.exportPackaging.toFixed(2)),
      domesticTrucking: Number(comps.domesticTrucking.toFixed(2)),
      chaPortHandling: Number(comps.chaPortHandling.toFixed(2)),
      originCustoms: Number(comps.originCustoms.toFixed(2)),
      oceanFreight: Number(comps.oceanFreight.toFixed(2)),
      marineInsurance: Number(comps.marineInsurance.toFixed(2)),
      destinationPortCharges: Number(comps.destinationPortCharges.toFixed(2)),
      destinationCustomsDuty: Number(comps.destinationCustomsDuty.toFixed(2)),
      destinationTrucking: Number(comps.destinationTrucking.toFixed(2)),
    },
  });

  const zero = new Decimal(0);

  const tiers: Record<Incoterm, IncotermCostBreakdown> = {
    EXW: makeBreakdown('EXW', exwSubtotal, {
      exwSubtotal,
      exportPackaging: zero,
      domesticTrucking: zero,
      chaPortHandling: zero,
      originCustoms: zero,
      oceanFreight: zero,
      marineInsurance: zero,
      destinationPortCharges: zero,
      destinationCustomsDuty: zero,
      destinationTrucking: zero,
    }),
    FCA: makeBreakdown('FCA', fcaTotal, {
      exwSubtotal,
      exportPackaging,
      domesticTrucking,
      chaPortHandling: zero,
      originCustoms: zero,
      oceanFreight: zero,
      marineInsurance: zero,
      destinationPortCharges: zero,
      destinationCustomsDuty: zero,
      destinationTrucking: zero,
    }),
    FOB: makeBreakdown('FOB', fobTotal, {
      exwSubtotal,
      exportPackaging,
      domesticTrucking,
      chaPortHandling,
      originCustoms,
      oceanFreight: zero,
      marineInsurance: zero,
      destinationPortCharges: zero,
      destinationCustomsDuty: zero,
      destinationTrucking: zero,
    }),
    CFR: makeBreakdown('CFR', cfrTotal, {
      exwSubtotal,
      exportPackaging,
      domesticTrucking,
      chaPortHandling,
      originCustoms,
      oceanFreight,
      marineInsurance: zero,
      destinationPortCharges: zero,
      destinationCustomsDuty: zero,
      destinationTrucking: zero,
    }),
    CIF: makeBreakdown('CIF', cifTotal, {
      exwSubtotal,
      exportPackaging,
      domesticTrucking,
      chaPortHandling,
      originCustoms,
      oceanFreight,
      marineInsurance,
      destinationPortCharges: zero,
      destinationCustomsDuty: zero,
      destinationTrucking: zero,
    }),
    DAP: makeBreakdown('DAP', dapTotal, {
      exwSubtotal,
      exportPackaging,
      domesticTrucking,
      chaPortHandling,
      originCustoms,
      oceanFreight,
      marineInsurance,
      destinationPortCharges,
      destinationCustomsDuty: zero,
      destinationTrucking,
    }),
    DDP: makeBreakdown('DDP', ddpTotal, {
      exwSubtotal,
      exportPackaging,
      domesticTrucking,
      chaPortHandling,
      originCustoms,
      oceanFreight,
      marineInsurance,
      destinationPortCharges,
      destinationCustomsDuty,
      destinationTrucking,
    }),
  };

  return {
    quotationItems,
    totalCartons,
    totalPieces,
    totalCbm: Number(totalCbmDec.toFixed(3)),
    totalGrossWeightKg: Number(totalGrossWeightDec.toFixed(2)),
    exwSubtotalUsd: Number(exwSubtotalDec.toFixed(2)),
    tiers,
  };
}
