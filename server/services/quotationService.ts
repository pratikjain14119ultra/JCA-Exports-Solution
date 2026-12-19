// GlobalTradeOS - QuotationPIContext Service
// Foundational Server-Side CRUD & Validation Architecture
// Supports Quotations, Incoterms Cost Engine, Proforma Invoices & 7-Day Soft-Hold Reservations

import { Incoterm, IncotermCostBreakdown, Product, ProformaInvoice } from '../../src/types';
import { calculateIncotermTiers, DEFAULT_INCOTERM_BENCHMARKS } from './incotermEngine';

export interface CreateQuotationInput {
  tenantId?: string;
  buyerName: string;
  buyerCountry: string;
  targetCurrency?: string;
  fxRateToBase?: number;
  validityDays?: number;
  originPortName?: string;
  destinationPortName?: string;
  items: {
    productId: string;
    quantityCartons: number;
  }[];
}

export interface QuotationRecord {
  id: string;
  tenantId: string;
  quotationNumber: string;
  buyerName: string;
  buyerCountry: string;
  targetCurrency: string;
  fxRateToBase: number;
  status: 'DRAFT' | 'ISSUED_TO_BUYER' | 'NEGOTIATING' | 'ACCEPTED' | 'CONVERTED_TO_PI' | 'EXPIRED' | 'REJECTED';
  validityDays: number;
  issuedAt: string;
  expiresAt: string;
  originPortName: string;
  destinationPortName: string;
  items: {
    id: string;
    productId: string;
    product: Product;
    quantityCartons: number;
    totalPieces: number;
    totalCbm: number;
    totalGrossWeightKg: number;
    unitExwRate: number;
    lineExwAmount: number;
  }[];
  incotermMatrix: Record<Incoterm, IncotermCostBreakdown>;
  createdAt: string;
  updatedAt: string;
}

export interface CreatePIInput {
  tenantId?: string;
  quotationId?: string;
  buyerName: string;
  buyerTaxId?: string;
  buyerAddress: string;
  buyerCountry: string;
  selectedIncoterm: Incoterm;
  currency?: string;
  fxRate?: number;
  advanceRequiredPct?: number;
  items: {
    productId: string;
    quantityCartons: number;
    unitRateUsd?: number;
  }[];
}

// In-Memory Repository Store
let quotationsDb: QuotationRecord[] = [];
let proformaInvoicesDb: ProformaInvoice[] = [];

// Audit Trail in-memory log
interface ServiceAuditEntry {
  id: string;
  entityName: string;
  entityId: string;
  action: string;
  timestamp: string;
  details: any;
}
let quotationAuditLogs: ServiceAuditEntry[] = [];

export class QuotationService {
  /**
   * Validate Quotation Input Schema & Arithmetic Boundaries
   */
  public static validateQuotationInput(input: CreateQuotationInput, masterProducts: Product[]): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!input.buyerName || input.buyerName.trim().length < 2) {
      errors.push('Buyer name is required and must be at least 2 characters.');
    }
    if (!input.buyerCountry || input.buyerCountry.trim().length !== 3) {
      errors.push('Buyer country must be a valid 3-letter ISO-3166-1 alpha-3 code (e.g., "ARE", "USA", "DEU").');
    }
    if (!input.items || !Array.isArray(input.items) || input.items.length === 0) {
      errors.push('Quotation must contain at least one product line item.');
    } else {
      input.items.forEach((item, idx) => {
        if (!item.productId) {
          errors.push(`Item #${idx + 1}: productId is required.`);
        } else {
          const prodExists = masterProducts.some((p) => p.id === item.productId);
          if (!prodExists) {
            errors.push(`Item #${idx + 1}: Product with ID '${item.productId}' not found in master catalog.`);
          }
        }
        if (!item.quantityCartons || item.quantityCartons <= 0 || !Number.isInteger(item.quantityCartons)) {
          errors.push(`Item #${idx + 1}: quantityCartons must be a positive integer.`);
        }
      });
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Create a new Quotation with multi-Incoterm mathematical matrix
   */
  public static createQuotation(input: CreateQuotationInput, masterProducts: Product[]): QuotationRecord {
    const validation = this.validateQuotationInput(input, masterProducts);
    if (!validation.isValid) {
      throw new Error(`Quotation Validation Failed: ${validation.errors.join('; ')}`);
    }

    const tenantId = input.tenantId || 'TEN-US-GLOBAL-01';
    const quotationNumber = `QTN-2026-${String(quotationsDb.length + 891).padStart(4, '0')}`;
    const now = new Date();
    const validityDays = input.validityDays || 14;
    const expiresAt = new Date(now.getTime() + validityDays * 24 * 60 * 60 * 1000).toISOString();

    const mappedItems = input.items.map((item, idx) => {
      const prod = masterProducts.find((p) => p.id === item.productId)!;
      const totalPieces = item.quantityCartons * prod.piecesPerCarton;
      const totalCbm = Number((item.quantityCartons * prod.cartonVolumeCbm).toFixed(4));
      const totalGrossWeightKg = Number((item.quantityCartons * prod.cartonGrossWeightKg).toFixed(4));
      const unitExwRate = prod.baseExportPriceUsd;
      const lineExwAmount = Number((unitExwRate * item.quantityCartons).toFixed(4));

      return {
        id: `qtn-item-${Date.now()}-${idx + 1}`,
        productId: prod.id,
        product: prod,
        quantityCartons: item.quantityCartons,
        totalPieces,
        totalCbm,
        totalGrossWeightKg,
        unitExwRate,
        lineExwAmount,
      };
    });

    const incotermCalculation = calculateIncotermTiers(
      mappedItems.map((it) => ({ product: it.product, quantityCartons: it.quantityCartons })),
      DEFAULT_INCOTERM_BENCHMARKS
    );

    const newQuotation: QuotationRecord = {
      id: `qtn-${Date.now()}`,
      tenantId,
      quotationNumber,
      buyerName: input.buyerName.trim(),
      buyerCountry: input.buyerCountry.trim().toUpperCase(),
      targetCurrency: input.targetCurrency || 'USD',
      fxRateToBase: input.fxRateToBase || 1.0,
      status: 'ISSUED_TO_BUYER',
      validityDays,
      issuedAt: now.toISOString(),
      expiresAt,
      originPortName: input.originPortName || 'Mundra Port, Gujarat (INMUN1)',
      destinationPortName: input.destinationPortName || 'Jebel Ali, Dubai (AEJEA)',
      items: mappedItems,
      incotermMatrix: incotermCalculation.tiers,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };

    quotationsDb.unshift(newQuotation);

    quotationAuditLogs.push({
      id: `audit-${Date.now()}`,
      entityName: 'Quotation',
      entityId: newQuotation.id,
      action: 'ENTITY_CREATED',
      timestamp: now.toISOString(),
      details: { quotationNumber, buyerName: newQuotation.buyerName },
    });

    return newQuotation;
  }

  /**
   * List Quotations with optional status and buyer filters
   */
  public static listQuotations(filters?: { status?: string; buyerName?: string }): QuotationRecord[] {
    let result = [...quotationsDb];
    if (filters?.status) {
      result = result.filter((q) => q.status === filters.status);
    }
    if (filters?.buyerName) {
      result = result.filter((q) => q.buyerName.toLowerCase().includes(filters.buyerName!.toLowerCase()));
    }
    return result;
  }

  /**
   * Get Quotation by ID
   */
  public static getQuotationById(id: string): QuotationRecord | null {
    return quotationsDb.find((q) => q.id === id) || null;
  }

  /**
   * Convert Quotation to Formal Proforma Invoice (PI) with 7-day soft-hold
   */
  public static convertQuotationToPI(
    quotationId: string,
    buyerTaxId: string,
    buyerAddress: string,
    selectedIncoterm: Incoterm,
    advancePercentage: number = 30
  ): ProformaInvoice {
    const qtn = this.getQuotationById(quotationId);
    if (!qtn) {
      throw new Error(`Quotation with ID '${quotationId}' not found.`);
    }

    const piNumber = `PI-2026-${String(proformaInvoicesDb.length + 42).padStart(4, '0')}`;
    const selectedRateMultiplier =
      selectedIncoterm === 'EXW'
        ? 1.0
        : selectedIncoterm === 'FOB'
        ? 1.05
        : selectedIncoterm === 'CIF'
        ? 1.12
        : selectedIncoterm === 'DDP'
        ? 1.25
        : 1.08;

    const piItems = qtn.items.map((it, idx) => {
      const unitRateUsd = Number((it.unitExwRate * selectedRateMultiplier).toFixed(4));
      const totalAmountUsd = Number((unitRateUsd * it.quantityCartons).toFixed(4));
      return {
        id: `pi-item-${Date.now()}-${idx + 1}`,
        productId: it.productId,
        product: it.product,
        quantityCartons: it.quantityCartons,
        totalPieces: it.totalPieces,
        unitRateUsd,
        totalAmountUsd,
        totalCbm: it.totalCbm,
        totalGrossWeightKg: it.totalGrossWeightKg,
      };
    });

    const totalAmountUsd = Number(piItems.reduce((acc, it) => acc + it.totalAmountUsd, 0).toFixed(4));
    const advanceDueUsd = Number(((totalAmountUsd * advancePercentage) / 100).toFixed(4));

    const newPI: ProformaInvoice = {
      id: `pi-${Date.now()}`,
      piNumber,
      buyerName: qtn.buyerName,
      buyerTaxId: buyerTaxId || 'VAT-TRN-981023910',
      buyerAddress: buyerAddress || 'Industrial Free Zone, Dubai, United Arab Emirates',
      buyerCountry: qtn.buyerCountry,
      selectedIncoterm,
      currency: qtn.targetCurrency,
      fxRate: 87.2,
      status: 'ACTIVE_RESERVED',
      totalAmountUsd,
      advancePercentage,
      advanceAmountDueUsd: advanceDueUsd,
      advanceAmountPaidUsd: advanceDueUsd,
      reservationExpiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      isStockReleased: false,
      beneficiaryName: 'GLOBAL TRADE OS EXPORTS PVT LTD',
      beneficiaryBank: 'Standard Chartered Bank Mumbai',
      accountIban: 'IN98SCBL00001928471029',
      swiftBicCode: 'SCBLINBBXXX',
      intermediaryBankName: 'Standard Chartered Bank New York',
      intermediarySwiftCode: 'SCBLUS33XXX',
      adCode: '0300182',
      items: piItems,
    };

    proformaInvoicesDb.unshift(newPI);
    qtn.status = 'CONVERTED_TO_PI';
    qtn.updatedAt = new Date().toISOString();

    quotationAuditLogs.push({
      id: `audit-${Date.now()}`,
      entityName: 'ProformaInvoice',
      entityId: newPI.id,
      action: 'CONVERTED_TO_PI',
      timestamp: new Date().toISOString(),
      details: { piNumber, quotationNumber: qtn.quotationNumber, totalAmountUsd },
    });

    return newPI;
  }

  /**
   * Release Soft-Hold Stock for Expired or Cancelled PIs
   */
  public static releaseStockHold(piId: string, reason: string = 'PI_EXPIRED'): ProformaInvoice {
    const pi = proformaInvoicesDb.find((p) => p.id === piId);
    if (!pi) {
      throw new Error(`Proforma Invoice '${piId}' not found.`);
    }

    pi.isStockReleased = true;
    pi.status = 'EXPIRED_RELEASED';

    quotationAuditLogs.push({
      id: `audit-${Date.now()}`,
      entityName: 'ProformaInvoice',
      entityId: pi.id,
      action: 'STOCK_RELEASED',
      timestamp: new Date().toISOString(),
      details: { piNumber: pi.piNumber, reason },
    });

    return pi;
  }

  /**
   * Seed Initial Demo Data
   */
  public static seedInitialData(initialPis: ProformaInvoice[], masterProducts: Product[]) {
    proformaInvoicesDb = [...initialPis];
    if (quotationsDb.length === 0 && masterProducts.length >= 2) {
      this.createQuotation(
        {
          buyerName: 'Al-Mansoor Trading LLC',
          buyerCountry: 'ARE',
          targetCurrency: 'USD',
          items: [
            { productId: masterProducts[0].id, quantityCartons: 1800 },
            { productId: masterProducts[2].id, quantityCartons: 500 },
          ],
        },
        masterProducts
      );
    }
  }

  public static getAuditLogs(): ServiceAuditEntry[] {
    return [...quotationAuditLogs];
  }
}
