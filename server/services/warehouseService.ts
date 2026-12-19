// GlobalTradeOS - WarehouseContext Service
// Foundational Server-Side CRUD & Spatial Inventory Operations
// Multi-Facility WMS, Bin Matrix, Lot Tracking, and Sellable Stock (ATS) Engine

import { Product, SellableStockMatrixRow, WarehouseBin, WarehouseFacility } from '../../src/types';
import { computeSellableStockMatrix } from './wmsSpatialEngine';

export interface CreateFacilityInput {
  tenantId?: string;
  facilityCode: string;
  name: string;
  city: string;
  stateProvince: string;
  countryCode: string;
  totalCapacityCbm: number;
  totalFloorAreaSqM: number;
}

export interface CreateBinInput {
  binCode: string;
  aisle: string;
  rack: string;
  level: number;
  maxWeightKg?: number;
  maxCapacityCbm?: number;
}

export interface ReceiveStockInput {
  binCode: string;
  productId: string;
  batchNumber: string;
  quantityCartons: number;
  unitCostPriceUsd: number;
  supplierBillNumber?: string;
}

export interface AdjustStockInput {
  binCode: string;
  adjustmentCartons: number; // positive to add, negative to deduct
  reason: 'PHYSICAL_AUDIT_SURPLUS' | 'PHYSICAL_AUDIT_SHORTAGE' | 'DAMAGE_WRITE_OFF' | 'QUALITY_QUARANTINE';
  adjustedBy: string;
}

let facilityStore: WarehouseFacility;
let stockAuditLogs: Array<{
  id: string;
  entityName: string;
  entityId: string;
  action: string;
  timestamp: string;
  details: any;
}> = [];

export class WarehouseService {
  /**
   * Initialize facility store with default state
   */
  public static initStore(initialFacility: WarehouseFacility) {
    facilityStore = JSON.parse(JSON.stringify(initialFacility));
  }

  /**
   * Get Current Facility details with aggregated capacity metrics
   */
  public static getFacilityOverview(): {
    facility: WarehouseFacility;
    totalBins: number;
    occupiedBins: number;
    totalCapacityCbm: number;
    currentOccupiedCbm: number;
    cbmUtilizationPct: number;
    totalStockValueUsd: number;
  } {
    const totalBins = facilityStore.bins.length;
    const occupiedBins = facilityStore.bins.filter((b) => b.cartonsStored > 0).length;
    const totalCapacityCbm = facilityStore.bins.reduce((acc, b) => acc + b.maxCapacityCbm, 0);
    const currentOccupiedCbm = facilityStore.bins.reduce((acc, b) => acc + b.occupiedCbm, 0);
    const cbmUtilizationPct = totalCapacityCbm > 0 ? Number(((currentOccupiedCbm / totalCapacityCbm) * 100).toFixed(2)) : 0;
    const totalStockValueUsd = facilityStore.bins.reduce((acc, b) => {
      if (b.cartonsStored <= 0) return acc;
      return acc + b.cartonsStored * 38.5; // Average estimated stock value
    }, 0);

    return {
      facility: facilityStore,
      totalBins,
      occupiedBins,
      totalCapacityCbm: Number(totalCapacityCbm.toFixed(2)),
      currentOccupiedCbm: Number(currentOccupiedCbm.toFixed(2)),
      cbmUtilizationPct,
      totalStockValueUsd: Number(totalStockValueUsd.toFixed(2)),
    };
  }

  /**
   * List all bins with optional filter
   */
  public static listBins(filters?: { aisle?: string; isOccupied?: boolean }): WarehouseBin[] {
    let bins = [...facilityStore.bins];
    if (filters?.aisle) {
      bins = bins.filter((b) => b.aisle === filters.aisle);
    }
    if (filters?.isOccupied !== undefined) {
      bins = bins.filter((b) => (filters.isOccupied ? b.cartonsStored > 0 : b.cartonsStored === 0));
    }
    return bins;
  }

  /**
   * Get single bin by Code
   */
  public static getBinByCode(binCode: string): WarehouseBin | null {
    return facilityStore.bins.find((b) => b.binCode === binCode) || null;
  }

  /**
   * Add new Bin to Facility
   */
  public static createBin(input: CreateBinInput): WarehouseBin {
    const existing = facilityStore.bins.find((b) => b.binCode === input.binCode);
    if (existing) {
      throw new Error(`Bin with code '${input.binCode}' already exists in facility.`);
    }

    const newBin: WarehouseBin = {
      id: `bin-${Date.now()}`,
      binCode: input.binCode,
      aisle: input.aisle,
      rack: input.rack,
      level: input.level,
      maxWeightKg: input.maxWeightKg || 2500,
      maxCapacityCbm: input.maxCapacityCbm || 6.5,
      currentWeightKg: 0,
      occupiedCbm: 0,
      cartonsStored: 0,
      piecesStored: 0,
      status: 'AVAILABLE_TO_SELL',
    };

    facilityStore.bins.push(newBin);
    stockAuditLogs.push({
      id: `audit-${Date.now()}`,
      entityName: 'WarehouseBin',
      entityId: newBin.binCode,
      action: 'BIN_CREATED',
      timestamp: new Date().toISOString(),
      details: { binCode: newBin.binCode, aisle: newBin.aisle, rack: newBin.rack },
    });

    return newBin;
  }

  /**
   * Receive Goods / Inward Stock into specific Bin
   */
  public static receiveStock(input: ReceiveStockInput, masterProducts: Product[]): WarehouseBin {
    const bin = facilityStore.bins.find((b) => b.binCode === input.binCode);
    if (!bin) {
      throw new Error(`Target Bin '${input.binCode}' not found.`);
    }

    const prod = masterProducts.find((p) => p.id === input.productId);
    if (!prod) {
      throw new Error(`Product '${input.productId}' not found.`);
    }

    const addedCbm = input.quantityCartons * prod.cartonVolumeCbm;
    const addedWeight = input.quantityCartons * prod.cartonGrossWeightKg;

    if (bin.occupiedCbm + addedCbm > bin.maxCapacityCbm) {
      throw new Error(
        `Volume Capacity Exceeded for Bin ${bin.binCode}: Max ${bin.maxCapacityCbm} CBM, Requested ${bin.occupiedCbm + addedCbm} CBM.`
      );
    }
    if (bin.currentWeightKg + addedWeight > bin.maxWeightKg) {
      throw new Error(
        `Weight Capacity Exceeded for Bin ${bin.binCode}: Max ${bin.maxWeightKg} kg, Requested ${bin.currentWeightKg + addedWeight} kg.`
      );
    }

    bin.productId = prod.id;
    bin.sku = prod.sku;
    bin.productName = prod.name;
    bin.batchNumber = input.batchNumber || `LOT-${Date.now()}`;
    bin.cartonsStored += input.quantityCartons;
    bin.piecesStored += input.quantityCartons * prod.piecesPerCarton;
    bin.occupiedCbm = Number((bin.occupiedCbm + addedCbm).toFixed(4));
    bin.currentWeightKg = Number((bin.currentWeightKg + addedWeight).toFixed(4));
    bin.status = 'AVAILABLE_TO_SELL';

    stockAuditLogs.push({
      id: `audit-${Date.now()}`,
      entityName: 'InventoryStockItem',
      entityId: bin.binCode,
      action: 'STOCK_INWARD_RECEIVED',
      timestamp: new Date().toISOString(),
      details: {
        binCode: bin.binCode,
        sku: prod.sku,
        quantityCartons: input.quantityCartons,
        batchNumber: bin.batchNumber,
      },
    });

    return bin;
  }

  /**
   * Physical Inventory Adjustments (Surplus / Shortage / Damage)
   */
  public static adjustStock(input: AdjustStockInput): WarehouseBin {
    const bin = facilityStore.bins.find((b) => b.binCode === input.binCode);
    if (!bin || bin.cartonsStored <= 0) {
      throw new Error(`Bin '${input.binCode}' is empty or does not exist.`);
    }

    const previousCartons = bin.cartonsStored;
    const newCartons = bin.cartonsStored + input.adjustmentCartons;
    if (newCartons < 0) {
      throw new Error(`Adjustment of ${input.adjustmentCartons} would result in negative stock (${newCartons}).`);
    }

    bin.cartonsStored = newCartons;
    if (bin.piecesStored > 0 && previousCartons > 0) {
      const piecesPerBox = Math.round(bin.piecesStored / previousCartons);
      bin.piecesStored = newCartons * piecesPerBox;
    }
    // Adjust CBM and weight proportionally
    if (previousCartons > 0) {
      const cbmPerBox = bin.occupiedCbm / previousCartons;
      const weightPerBox = bin.currentWeightKg / previousCartons;
      bin.occupiedCbm = Number((newCartons * cbmPerBox).toFixed(4));
      bin.currentWeightKg = Number((newCartons * weightPerBox).toFixed(4));
    }

    if (newCartons === 0) {
      bin.productId = undefined;
      bin.sku = undefined;
      bin.productName = undefined;
      bin.batchNumber = undefined;
      bin.piecesStored = 0;
      bin.occupiedCbm = 0;
      bin.currentWeightKg = 0;
    }

    stockAuditLogs.push({
      id: `audit-${Date.now()}`,
      entityName: 'InventoryStockItem',
      entityId: bin.binCode,
      action: 'STOCK_ADJUSTMENT',
      timestamp: new Date().toISOString(),
      details: {
        binCode: bin.binCode,
        previousCartons,
        newCartons,
        delta: input.adjustmentCartons,
        reason: input.reason,
        adjustedBy: input.adjustedBy,
      },
    });

    return bin;
  }

  /**
   * Get Computed Sellable Stock Matrix (ATS) across all products
   */
  public static getSellableStockMatrix(masterProducts: Product[]): SellableStockMatrixRow[] {
    return computeSellableStockMatrix(masterProducts, facilityStore.bins);
  }

  public static getAuditLogs() {
    return [...stockAuditLogs];
  }
}
