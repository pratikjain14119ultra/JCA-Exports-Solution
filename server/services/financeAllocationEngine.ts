// GlobalTradeOS - FinanceContext
// N:M Purchase-to-Sale Batch Allocation, True Landed Costing, Tentative Profitability & CA Audit Reporting

import Decimal from 'decimal.js';
import { CAExecutiveReport, NMAllocationRecord, Product } from '../../src/types';

export interface AllocationInput {
  purchaseBillNo: string;
  supplierName: string;
  exportInvoiceNo: string;
  buyerName: string;
  product: Product;
  allocatedCartons: number;
  purchaseUnitCostUsd: number;
  exportSaleUnitRateUsd: number;
  oceanFreightTotalUsd: number;
  marineInsuranceTotalUsd: number;
  portHandlingTotalUsd: number;
  brokerageTotalUsd: number;
  totalShipmentCartons: number;
}

export function computeNMAllocationRecord(input: AllocationInput): NMAllocationRecord {
  const cartons = new Decimal(input.allocatedCartons);
  const totalShipCartons = new Decimal(input.totalShipmentCartons || input.allocatedCartons);
  const pieces = cartons.times(input.product.piecesPerCarton);

  const purchaseUnitCost = new Decimal(input.purchaseUnitCostUsd);
  const saleUnitRate = new Decimal(input.exportSaleUnitRateUsd);

  const totalPurchaseCost = purchaseUnitCost.times(cartons);
  const grossExportRevenue = saleUnitRate.times(cartons);

  // Pro-rata landed cost allocation by carton ratio
  const ratio = cartons.dividedBy(totalShipCartons);
  const freight = new Decimal(input.oceanFreightTotalUsd).times(ratio);
  const insurance = new Decimal(input.marineInsuranceTotalUsd).times(ratio);
  const portHandling = new Decimal(input.portHandlingTotalUsd).times(ratio);
  const brokerage = new Decimal(input.brokerageTotalUsd).times(ratio);

  const totalLogisticsLanded = freight.plus(insurance).plus(portHandling).plus(brokerage);
  const totalLandedCost = totalPurchaseCost.plus(totalLogisticsLanded);

  // Export Incentives (RoDTEP & Duty Drawback)
  const rodtepRate = new Decimal(input.product.rodtepRatePercent).dividedBy(100);
  const drawbackRate = new Decimal(input.product.drawbackRatePercent).dividedBy(100);

  const rodtepUsd = grossExportRevenue.times(rodtepRate);
  const drawbackUsd = grossExportRevenue.times(drawbackRate);

  // Net Tentative Profit = (Gross Export Revenue + Incentives) - Total Landed Cost
  const netProfit = grossExportRevenue.plus(rodtepUsd).plus(drawbackUsd).minus(totalLandedCost);
  const netMarginPct = grossExportRevenue.isZero() ? new Decimal(0) : netProfit.dividedBy(grossExportRevenue).times(100);

  return {
    id: `alloc-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    purchaseBillNo: input.purchaseBillNo,
    supplierName: input.supplierName,
    exportInvoiceNo: input.exportInvoiceNo,
    buyerName: input.buyerName,
    sku: input.product.sku,
    productName: input.product.name,
    allocatedCartons: input.allocatedCartons,
    allocatedPieces: pieces.toNumber(),
    purchaseCostUsd: Number(totalPurchaseCost.toFixed(2)),
    exportRevenueUsd: Number(grossExportRevenue.toFixed(2)),
    freightUsd: Number(freight.toFixed(2)),
    insuranceUsd: Number(insurance.toFixed(2)),
    portHandlingUsd: Number(portHandling.toFixed(2)),
    brokerageUsd: Number(brokerage.toFixed(2)),
    totalLandedCostUsd: Number(totalLandedCost.toFixed(2)),
    dutyDrawbackUsd: Number(drawbackUsd.toFixed(2)),
    rodtepUsd: Number(rodtepUsd.toFixed(2)),
    netTentativeProfitUsd: Number(netProfit.toFixed(2)),
    netMarginPct: Number(netMarginPct.toFixed(2)),
  };
}

export function generateCAExecutiveSummary(allocations: NMAllocationRecord[]): CAExecutiveReport {
  let totalExportRevenue = new Decimal(0);
  let totalPurchaseCost = new Decimal(0);
  let totalLandedLogistics = new Decimal(0);
  let totalDrawback = new Decimal(0);
  let totalRodtep = new Decimal(0);
  let totalNetProfit = new Decimal(0);

  for (const a of allocations) {
    totalExportRevenue = totalExportRevenue.plus(a.exportRevenueUsd);
    totalPurchaseCost = totalPurchaseCost.plus(a.purchaseCostUsd);
    totalLandedLogistics = totalLandedLogistics.plus(a.freightUsd + a.insuranceUsd + a.portHandlingUsd + a.brokerageUsd);
    totalDrawback = totalDrawback.plus(a.dutyDrawbackUsd);
    totalRodtep = totalRodtep.plus(a.rodtepUsd);
    totalNetProfit = totalNetProfit.plus(a.netTentativeProfitUsd);
  }

  const avgMargin = totalExportRevenue.isZero() ? 0 : totalNetProfit.dividedBy(totalExportRevenue).times(100).toNumber();

  return {
    period: 'Q3 2026 / Fiscal Year 2026-27',
    totalExportFobUsd: Number(totalExportRevenue.toFixed(2)),
    totalRealizedBankUsd: Number(totalExportRevenue.times(0.85).toFixed(2)),
    unrealizedBalanceUsd: Number(totalExportRevenue.times(0.15).toFixed(2)),
    totalPurchaseCostUsd: Number(totalPurchaseCost.toFixed(2)),
    totalLandedLogisticsUsd: Number(totalLandedLogistics.toFixed(2)),
    totalRoDTEPClaimedInr: Number(totalRodtep.times(86.5).toFixed(2)),
    totalDrawbackClaimedInr: Number(totalDrawback.times(86.5).toFixed(2)),
    netTentativeProfitUsd: Number(totalNetProfit.toFixed(2)),
    averageMarginPct: Number(avgMargin.toFixed(2)),
    openAuditFlagsCount: 0,
    settledRemittanceCount: allocations.length,
  };
}
