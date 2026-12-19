// GlobalTradeOS - FinanceContext Service
// Foundational Server-Side CRUD & N:M Allocation Engine
// Landed Costing, Duty Drawback / RoDTEP Incentives, and CA Export Audit Packages

import { CAExecutiveReport, NMAllocationRecord, Product } from '../../src/types';
import { computeNMAllocationRecord, generateCAExecutiveSummary } from './financeAllocationEngine';

export interface CreateAllocationInput {
  tenantId?: string;
  purchaseBillNo: string;
  supplierName: string;
  exportInvoiceNo: string;
  buyerName: string;
  productId: string;
  allocatedCartons: number;
  purchaseUnitCostUsd: number;
  exportSaleUnitRateUsd: number;
  oceanFreightTotalUsd?: number;
  marineInsuranceTotalUsd?: number;
  portHandlingTotalUsd?: number;
  brokerageTotalUsd?: number;
  totalShipmentCartons?: number;
}

export interface ExportIncentiveRecord {
  id: string;
  shippingBillNumber: string;
  shippingBillDate: string;
  portOfExportCode: string;
  fobValueInr: number;
  rodtepClaimedInr: number;
  rodtepRealizedInr: number;
  drawbackClaimedInr: number;
  drawbackRealizedInr: number;
  eBrcStatus: 'PENDING_BANK_REALIZATION' | 'REALIZED_MATCHED' | 'E_BRC_GENERATED' | 'CLOSED';
  isAuditVerified: boolean;
  createdAt: string;
  updatedAt: string;
}

let allocationsStore: NMAllocationRecord[] = [];
let exportIncentivesStore: ExportIncentiveRecord[] = [
  {
    id: 'inc-01',
    shippingBillNumber: 'SB-9810293',
    shippingBillDate: '2026-08-15',
    portOfExportCode: 'INNSA1', // Nhava Sheva
    fobValueInr: 4125000.0,
    rodtepClaimedInr: 90750.0, // 2.2%
    rodtepRealizedInr: 90750.0,
    drawbackClaimedInr: 61875.0, // 1.5%
    drawbackRealizedInr: 61875.0,
    eBrcStatus: 'E_BRC_GENERATED',
    isAuditVerified: true,
    createdAt: new Date(Date.now() - 14 * 24 * 3600 * 1000).toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'inc-02',
    shippingBillNumber: 'SB-9844102',
    shippingBillDate: '2026-08-26',
    portOfExportCode: 'INMUN1', // Mundra
    fobValueInr: 3950000.0,
    rodtepClaimedInr: 86900.0,
    rodtepRealizedInr: 0,
    drawbackClaimedInr: 59250.0,
    drawbackRealizedInr: 0,
    eBrcStatus: 'PENDING_BANK_REALIZATION',
    isAuditVerified: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

let financeAuditLogs: Array<{
  id: string;
  entityName: string;
  entityId: string;
  action: string;
  timestamp: string;
  details: any;
}> = [];

export class FinanceService {
  /**
   * Initialize initial allocations
   */
  public static initStore(initialAllocations: NMAllocationRecord[]) {
    allocationsStore = [...initialAllocations];
  }

  /**
   * Validate allocation parameters
   */
  public static validateAllocationInput(input: CreateAllocationInput, masterProducts: Product[]): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!input.purchaseBillNo) errors.push('Purchase bill number is required.');
    if (!input.exportInvoiceNo) errors.push('Export invoice number is required.');
    if (!input.allocatedCartons || input.allocatedCartons <= 0) errors.push('Allocated cartons must be > 0.');
    if (!input.purchaseUnitCostUsd || input.purchaseUnitCostUsd <= 0) errors.push('Purchase unit cost must be > 0.');
    if (!input.exportSaleUnitRateUsd || input.exportSaleUnitRateUsd <= 0) errors.push('Export sale unit rate must be > 0.');

    const prod = masterProducts.find((p) => p.id === input.productId);
    if (!prod) errors.push(`Product '${input.productId}' not found in catalog.`);

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Create a new N:M Purchase-to-Sale Allocation Record
   */
  public static createAllocation(input: CreateAllocationInput, masterProducts: Product[]): NMAllocationRecord {
    const validation = this.validateAllocationInput(input, masterProducts);
    if (!validation.isValid) {
      throw new Error(`Allocation Validation Failed: ${validation.errors.join('; ')}`);
    }

    const prod = masterProducts.find((p) => p.id === input.productId)!;

    const record = computeNMAllocationRecord({
      purchaseBillNo: input.purchaseBillNo,
      supplierName: input.supplierName,
      exportInvoiceNo: input.exportInvoiceNo,
      buyerName: input.buyerName,
      product: prod,
      allocatedCartons: input.allocatedCartons,
      purchaseUnitCostUsd: input.purchaseUnitCostUsd,
      exportSaleUnitRateUsd: input.exportSaleUnitRateUsd,
      oceanFreightTotalUsd: input.oceanFreightTotalUsd || 1400.0,
      marineInsuranceTotalUsd: input.marineInsuranceTotalUsd || 180.0,
      portHandlingTotalUsd: input.portHandlingTotalUsd || 400.0,
      brokerageTotalUsd: input.brokerageTotalUsd || 150.0,
      totalShipmentCartons: input.totalShipmentCartons || input.allocatedCartons,
    });

    allocationsStore.unshift(record);

    financeAuditLogs.push({
      id: `audit-${Date.now()}`,
      entityName: 'NMAllocationMap',
      entityId: record.id,
      action: 'ALLOCATION_CREATED',
      timestamp: new Date().toISOString(),
      details: {
        exportInvoiceNo: record.exportInvoiceNo,
        purchaseBillNo: record.purchaseBillNo,
        netProfitUsd: record.netTentativeProfitUsd,
      },
    });

    return record;
  }

  /**
   * List all allocations
   */
  public static listAllocations(filters?: { exportInvoiceNo?: string; purchaseBillNo?: string }): NMAllocationRecord[] {
    let result = [...allocationsStore];
    if (filters?.exportInvoiceNo) {
      result = result.filter((a) => a.exportInvoiceNo === filters.exportInvoiceNo);
    }
    if (filters?.purchaseBillNo) {
      result = result.filter((a) => a.purchaseBillNo === filters.purchaseBillNo);
    }
    return result;
  }

  /**
   * Get single allocation by ID
   */
  public static getAllocationById(id: string): NMAllocationRecord | null {
    return allocationsStore.find((a) => a.id === id) || null;
  }

  /**
   * Delete allocation by ID
   */
  public static deleteAllocation(id: string): boolean {
    const idx = allocationsStore.findIndex((a) => a.id === id);
    if (idx === -1) return false;

    const removed = allocationsStore.splice(idx, 1)[0];
    financeAuditLogs.push({
      id: `audit-${Date.now()}`,
      entityName: 'NMAllocationMap',
      entityId: id,
      action: 'ENTITY_DELETED',
      timestamp: new Date().toISOString(),
      details: { removedInvoice: removed.exportInvoiceNo },
    });

    return true;
  }

  /**
   * Generate Full CA Executive Summary Package
   */
  public static getExecutiveSummary(): CAExecutiveReport {
    return generateCAExecutiveSummary(allocationsStore);
  }

  /**
   * Export Incentives (RoDTEP / Drawback) Ledger CRUD
   */
  public static listIncentives(): ExportIncentiveRecord[] {
    return [...exportIncentivesStore];
  }

  public static recordIncentiveRealization(
    id: string,
    rodtepRealizedInr: number,
    drawbackRealizedInr: number
  ): ExportIncentiveRecord {
    const item = exportIncentivesStore.find((i) => i.id === id);
    if (!item) {
      throw new Error(`Incentive claim '${id}' not found.`);
    }

    item.rodtepRealizedInr = rodtepRealizedInr;
    item.drawbackRealizedInr = drawbackRealizedInr;
    item.eBrcStatus = 'E_BRC_GENERATED';
    item.isAuditVerified = true;
    item.updatedAt = new Date().toISOString();

    financeAuditLogs.push({
      id: `audit-${Date.now()}`,
      entityName: 'ExportIncentiveLedger',
      entityId: id,
      action: 'REMITTANCE_SETTLED_HITL',
      timestamp: new Date().toISOString(),
      details: { shippingBillNumber: item.shippingBillNumber, rodtepRealizedInr, drawbackRealizedInr },
    });

    return item;
  }

  public static getAuditLogs() {
    return [...financeAuditLogs];
  }
}
