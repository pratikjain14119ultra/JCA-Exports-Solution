// GlobalTradeOS - Unified Enterprise & Gov Edition
// Sovereign Server-Side Computational Engine & Express API Hub

import express, { Request, Response } from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import {
  INITIAL_BANK_TRANSACTIONS,
  INITIAL_DUAL_INVOICES,
  INITIAL_PURCHASE_BILLS,
  INITIAL_TRANSIT_DOCS,
  MASTER_PRODUCTS,
  MASTER_WAREHOUSE_FACILITY,
} from './server/data/masterMockData';
import { compute3DContainerStuffing, optimizeMasterCartonSize } from './server/services/spatial3DEngine';
import { calculateIncotermTiers, DEFAULT_INCOTERM_BENCHMARKS } from './server/services/incotermEngine';
import { autoCorrectPurchaseBill, auditPurchaseBillMath, parsePurchaseBillWithGemini } from './server/services/taxGstAuditEngine';
import { crossVerifyTransitDocument } from './server/services/transitAuditEngine';
import { generateSynchronizedDualInvoice, simulateWhatsAppDispatch } from './server/services/dualBillingEngine';
import { computeNMAllocationRecord, generateCAExecutiveSummary } from './server/services/financeAllocationEngine';
import { computeSellableStockMatrix } from './server/services/wmsSpatialEngine';
import { QuotationService } from './server/services/quotationService';
import { WarehouseService } from './server/services/warehouseService';
import { FinanceService } from './server/services/financeService';
import { ContainerType, ProformaInvoice, PurchaseBillAuditData, SynchronizedDualInvoiceData, TransitVerificationDoc, BankTransactionItem, NMAllocationRecord } from './src/types';

// In-Memory Sovereign State Store (Simulating PostgreSQL transactional storage)
let productsState = [...MASTER_PRODUCTS];
let warehouseFacilityState = { ...MASTER_WAREHOUSE_FACILITY };
let purchaseBillsState: PurchaseBillAuditData[] = [...INITIAL_PURCHASE_BILLS];
let dualInvoicesState: SynchronizedDualInvoiceData[] = [...INITIAL_DUAL_INVOICES];
let transitDocsState: TransitVerificationDoc[] = [...INITIAL_TRANSIT_DOCS];
let bankTransactionsState: BankTransactionItem[] = [...INITIAL_BANK_TRANSACTIONS];
let proformaInvoicesState: ProformaInvoice[] = [
  {
    id: 'pi-01',
    piNumber: 'PI-2026-0042',
    buyerName: 'Al-Mansoor Trading LLC',
    buyerTaxId: 'TRN-100293847100003',
    buyerAddress: 'Plot 418, Al Quoz Industrial Area 3, Dubai, UAE',
    buyerCountry: 'ARE',
    selectedIncoterm: 'FOB',
    currency: 'USD',
    fxRate: 87.2,
    status: 'ACTIVE_RESERVED',
    totalAmountUsd: 47520.0,
    advancePercentage: 30,
    advanceAmountDueUsd: 14256.0,
    advanceAmountPaidUsd: 14256.0,
    reservationExpiresAt: new Date(Date.now() + 6 * 24 * 3600 * 1000).toISOString(),
    isStockReleased: false,
    beneficiaryName: 'GLOBAL TRADE OS EXPORTS PVT LTD',
    beneficiaryBank: 'Standard Chartered Bank Mumbai',
    accountIban: 'IN98SCBL00001928471029',
    swiftBicCode: 'SCBLINBBXXX',
    intermediaryBankName: 'Standard Chartered Bank New York',
    intermediarySwiftCode: 'SCBLUS33XXX',
    adCode: '0300182',
    items: [
      {
        id: 'pi-item-1',
        productId: 'prod-01',
        product: MASTER_PRODUCTS[0],
        quantityCartons: 1800,
        totalPieces: 3600,
        unitRateUsd: 15.60,
        totalAmountUsd: 28080.0,
        totalCbm: 33.624,
        totalGrossWeightKg: 53100.0,
      },
      {
        id: 'pi-item-2',
        productId: 'prod-03',
        product: MASTER_PRODUCTS[2],
        quantityCartons: 500,
        totalPieces: 500,
        unitRateUsd: 38.88,
        totalAmountUsd: 19440.0,
        totalCbm: 21.2,
        totalGrossWeightKg: 4900.0,
      },
    ],
  },
];

let allocationsState: NMAllocationRecord[] = [
  computeNMAllocationRecord({
    purchaseBillNo: 'MB-PUR-2026-9812',
    supplierName: 'Morbi Ceramic Mega-Works Ltd',
    exportInvoiceNo: 'EXP-2026-0042',
    buyerName: 'Al-Mansoor Trading LLC',
    product: MASTER_PRODUCTS[0],
    allocatedCartons: 1800,
    purchaseUnitCostUsd: 10.40,
    exportSaleUnitRateUsd: 15.60,
    oceanFreightTotalUsd: 1400.0,
    marineInsuranceTotalUsd: 180.0,
    portHandlingTotalUsd: 400.0,
    brokerageTotalUsd: 150.0,
    totalShipmentCartons: 2300,
  }),
  computeNMAllocationRecord({
    purchaseBillNo: 'CC-PUR-2026-4401',
    supplierName: 'CeraCraft Exports India Ltd',
    exportInvoiceNo: 'EXP-2026-0042',
    buyerName: 'Al-Mansoor Trading LLC',
    product: MASTER_PRODUCTS[2],
    allocatedCartons: 500,
    purchaseUnitCostUsd: 24.50,
    exportSaleUnitRateUsd: 38.88,
    oceanFreightTotalUsd: 1400.0,
    marineInsuranceTotalUsd: 180.0,
    portHandlingTotalUsd: 400.0,
    brokerageTotalUsd: 150.0,
    totalShipmentCartons: 2300,
  }),
];

// Initialize foundational server-side services
QuotationService.seedInitialData(proformaInvoicesState, MASTER_PRODUCTS);
WarehouseService.initStore(MASTER_WAREHOUSE_FACILITY);
FinanceService.initStore(allocationsState);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ extended: true, limit: '50mb' }));

  // ==========================================================================
  // API ROUTE: HEALTH & SYSTEM TELEMETRY
  // ==========================================================================
  app.get('/api/health', (req: Request, res: Response) => {
    res.json({
      status: 'SOVEREIGN_OPERATIONAL',
      version: 'GlobalTradeOS Unified Enterprise v2026.8',
      enginePrecision: 'DECIMAL(18, 4)',
      serverTime: new Date().toISOString(),
      activeBoundedContexts: [
        'QuotationPIContext',
        'WarehouseContext',
        'B2BCommerceContext',
        'TaxAuditContext',
        'TransitAuditContext',
        'SpatialLogisticsContext',
        'BillingContext',
        'FinanceContext',
        'BankingContext',
      ],
    });
  });

  // ==========================================================================
  // 1. PRODUCTS & MASTER PACKAGING
  // ==========================================================================
  app.get('/api/products', (req: Request, res: Response) => {
    res.json(productsState);
  });

  // ==========================================================================
  // 2. 3D CONTAINER STUFFING & PHYSICS ENGINE
  // ==========================================================================
  app.post('/api/spatial/stuffing', (req: Request, res: Response) => {
    try {
      const { containerType, items, containerNumber, sealNumber } = req.body;
      const parsedItems = (items || []).map((it: any) => {
        const prod = productsState.find((p) => p.id === it.productId) || productsState[0];
        return {
          product: prod,
          requestedCartons: Number(it.quantityCartons || 100),
        };
      });

      const telemetry = compute3DContainerStuffing(
        (containerType as ContainerType) || '40HC',
        parsedItems,
        containerNumber || 'MSCU7821940',
        sealNumber || 'SL-IND-89102'
      );

      res.json(telemetry);
    } catch (err: any) {
      console.error('Error computing 3D container stuffing:', err);
      res.status(500).json({ error: err.message || 'Spatial stuffing calculation failed' });
    }
  });

  app.post('/api/spatial/optimize-carton', (req: Request, res: Response) => {
    try {
      const { pieceLengthCm, pieceWidthCm, pieceHeightCm, targetPiecesPerCarton } = req.body;
      const result = optimizeMasterCartonSize(
        Number(pieceLengthCm || 60),
        Number(pieceWidthCm || 60),
        Number(pieceHeightCm || 1),
        Number(targetPiecesPerCarton || 4)
      );
      res.json(result);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // ==========================================================================
  // 3. MULTI-INCOTERM QUOTATION & PROFORMA INVOICE (PI)
  // ==========================================================================
  app.get('/api/quotations', (req: Request, res: Response) => {
    const { status, buyerName } = req.query;
    const list = QuotationService.listQuotations({
      status: status as string,
      buyerName: buyerName as string,
    });
    res.json(list);
  });

  app.post('/api/quotations', (req: Request, res: Response) => {
    try {
      const quotation = QuotationService.createQuotation(req.body, productsState);
      res.status(201).json(quotation);
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  });

  app.post('/api/quotations/calculate', (req: Request, res: Response) => {
    try {
      const { items, benchmarks } = req.body;
      const parsedItems = (items || []).map((it: any) => {
        const prod = productsState.find((p) => p.id === it.productId) || productsState[0];
        return {
          product: prod,
          quantityCartons: Number(it.quantityCartons || 500),
        };
      });

      const result = calculateIncotermTiers(parsedItems, benchmarks || DEFAULT_INCOTERM_BENCHMARKS);
      res.json(result);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/quotations/pi-list', (req: Request, res: Response) => {
    res.json(proformaInvoicesState);
  });

  app.post('/api/quotations/pi/:id/release-hold', (req: Request, res: Response) => {
    try {
      const { reason } = req.body;
      const pi = QuotationService.releaseStockHold(req.params.id, reason);
      const idx = proformaInvoicesState.findIndex((p) => p.id === req.params.id);
      if (idx !== -1) {
        proformaInvoicesState[idx] = pi;
      }
      res.json(pi);
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  });

  app.get('/api/quotations/audit-logs', (req: Request, res: Response) => {
    res.json(QuotationService.getAuditLogs());
  });

  app.get('/api/quotations/:id', (req: Request, res: Response) => {
    const quotation = QuotationService.getQuotationById(req.params.id);
    if (!quotation) {
      return res.status(404).json({ error: 'Quotation not found' });
    }
    res.json(quotation);
  });

  app.post('/api/quotations/:id/convert-to-pi', (req: Request, res: Response) => {
    try {
      const { buyerTaxId, buyerAddress, selectedIncoterm, advancePercentage } = req.body;
      const pi = QuotationService.convertQuotationToPI(
        req.params.id,
        buyerTaxId,
        buyerAddress,
        selectedIncoterm || 'FOB',
        advancePercentage || 30
      );
      proformaInvoicesState.unshift(pi);
      res.status(201).json(pi);
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  });

  app.post('/api/quotations/create-pi', (req: Request, res: Response) => {
    try {
      const { buyerName, buyerTaxId, buyerAddress, buyerCountry, selectedIncoterm, items } = req.body;
      const newPiNum = `PI-2026-00${proformaInvoicesState.length + 43}`;
      
      const parsedItems = (items || []).map((it: any, idx: number) => {
        const prod = productsState.find((p) => p.id === it.productId) || productsState[0];
        const cartons = Number(it.quantityCartons || 100);
        const pieces = cartons * prod.piecesPerCarton;
        const unitRate = prod.baseExportPriceUsd;
        const totalAmount = unitRate * cartons;
        const cbm = prod.cartonVolumeCbm * cartons;
        const grossWeight = prod.cartonGrossWeightKg * cartons;

        return {
          id: `pi-item-${idx + 1}`,
          productId: prod.id,
          product: prod,
          quantityCartons: cartons,
          totalPieces: pieces,
          unitRateUsd: unitRate,
          totalAmountUsd: Number(totalAmount.toFixed(2)),
          totalCbm: Number(cbm.toFixed(3)),
          totalGrossWeightKg: Number(grossWeight.toFixed(2)),
        };
      });

      const totalAmountUsd = parsedItems.reduce((acc: number, it: any) => acc + it.totalAmountUsd, 0);
      const advanceDue = totalAmountUsd * 0.3;

      const newPi: ProformaInvoice = {
        id: `pi-${Date.now()}`,
        piNumber: newPiNum,
        buyerName: buyerName || 'Global Importers BV',
        buyerTaxId: buyerTaxId || 'NL882910294B01',
        buyerAddress: buyerAddress || 'Havennummer 2040, Rotterdam, Netherlands',
        buyerCountry: buyerCountry || 'NLD',
        selectedIncoterm: selectedIncoterm || 'CIF',
        currency: 'USD',
        fxRate: 86.8,
        status: 'ACTIVE_RESERVED',
        totalAmountUsd: Number(totalAmountUsd.toFixed(2)),
        advancePercentage: 30,
        advanceAmountDueUsd: Number(advanceDue.toFixed(2)),
        advanceAmountPaidUsd: 0,
        reservationExpiresAt: new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString(),
        isStockReleased: false,
        beneficiaryName: 'GLOBAL TRADE OS EXPORTS PVT LTD',
        beneficiaryBank: 'Standard Chartered Bank Mumbai',
        accountIban: 'IN98SCBL00001928471029',
        swiftBicCode: 'SCBLINBBXXX',
        intermediaryBankName: 'Standard Chartered Bank New York',
        intermediarySwiftCode: 'SCBLUS33XXX',
        adCode: '0300182',
        items: parsedItems,
      };

      proformaInvoicesState.unshift(newPi);
      res.json(newPi);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // ==========================================================================
  // 4. WAREHOUSE & "SELLABLE STOCK IN FRONT OF EYES" MATRIX
  // ==========================================================================
  app.get('/api/warehouse/overview', (req: Request, res: Response) => {
    res.json(WarehouseService.getFacilityOverview());
  });

  app.get('/api/warehouse/bins', (req: Request, res: Response) => {
    const { aisle, isOccupied } = req.query;
    const bins = WarehouseService.listBins({
      aisle: aisle as string,
      isOccupied: isOccupied !== undefined ? isOccupied === 'true' : undefined,
    });
    res.json(bins);
  });

  app.post('/api/warehouse/bins', (req: Request, res: Response) => {
    try {
      const bin = WarehouseService.createBin(req.body);
      res.status(201).json(bin);
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  });

  app.post('/api/warehouse/receive-stock', (req: Request, res: Response) => {
    try {
      const bin = WarehouseService.receiveStock(req.body, productsState);
      res.json(bin);
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  });

  app.post('/api/warehouse/adjust-stock', (req: Request, res: Response) => {
    try {
      const bin = WarehouseService.adjustStock(req.body);
      res.json(bin);
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  });

  app.get('/api/warehouse/matrix', (req: Request, res: Response) => {
    try {
      const matrix = WarehouseService.getSellableStockMatrix(productsState);
      res.json({
        facility: warehouseFacilityState,
        matrix,
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/warehouse/audit-logs', (req: Request, res: Response) => {
    res.json(WarehouseService.getAuditLogs());
  });

  // ==========================================================================
  // 5. MULTIMODAL OCR TAX & GST MATH AUDITOR
  // ==========================================================================
  app.get('/api/tax-audit/bills', (req: Request, res: Response) => {
    res.json(purchaseBillsState);
  });

  app.post('/api/tax-audit/auto-correct', (req: Request, res: Response) => {
    try {
      const { billId } = req.body;
      const billIndex = purchaseBillsState.findIndex((b) => b.id === billId);
      if (billIndex === -1) {
        return res.status(404).json({ error: 'Purchase bill not found' });
      }

      const corrected = autoCorrectPurchaseBill(purchaseBillsState[billIndex], 'CHIEF-CA-AUDITOR');
      purchaseBillsState[billIndex] = corrected;
      res.json(corrected);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/tax-audit/ocr-parse', async (req: Request, res: Response) => {
    try {
      const { base64Image, mimeType } = req.body;
      if (!base64Image) {
        return res.status(400).json({ error: 'Base64 image is required' });
      }

      const parsed = await parsePurchaseBillWithGemini(base64Image, mimeType || 'image/png');
      const audited = auditPurchaseBillMath({
        id: `pb-${Date.now()}`,
        billNumber: parsed.billNumber || `SCAN-${Math.floor(1000 + Math.random() * 9000)}`,
        billDate: parsed.billDate || new Date().toISOString().split('T')[0],
        vendorName: parsed.vendorName || 'Extracted Vendor Corp',
        vendorGstin: parsed.vendorGstin || '24AAACM0000A1Z1',
        vendorState: parsed.vendorState || 'Gujarat',
        buyerState: parsed.buyerState || 'Maharashtra',
        placeOfSupplyType: 'INTER_STATE_IGST',
        declaredTaxableAmount: parsed.declaredTaxableAmount || 100000,
        calculatedTaxableAmount: 100000,
        declaredCgst: parsed.declaredCgst || 0,
        calculatedCgst: 0,
        declaredSgst: parsed.declaredSgst || 0,
        calculatedSgst: 0,
        declaredIgst: parsed.declaredIgst || 18000,
        calculatedIgst: 18000,
        declaredTotal: parsed.declaredTotal || 118000,
        calculatedTotal: 118000,
        mathDiscrepancyAmount: 0,
        isClean: true,
        status: 'OCR_EXTRACTED',
        lineItems: (parsed.lineItems || []).map((li: any) => ({
          itemDescription: li.itemDescription || 'Ceramic Floor Tiles',
          hsCode: li.hsCode || '6907.21.00',
          quantity: li.quantity || 100,
          unitPrice: li.unitPrice || 1000,
          discount: li.discount || 0,
          declaredTaxable: li.declaredTaxable || 100000,
          calculatedTaxable: 100000,
          gstRate: li.gstRate || 18,
          declaredTax: li.declaredTax || 18000,
          calculatedTax: 18000,
          hasMathError: false,
        })),
        auditLogs: [
          {
            timestamp: new Date().toISOString(),
            action: 'Multimodal OCR Ingested via Gemini 3.7 Flash API.',
            user: 'TAX-AUDIT-ENGINE',
          },
        ],
      });

      purchaseBillsState.unshift(audited);
      res.json(audited);
    } catch (err: any) {
      console.error('OCR parse route failed:', err);
      res.status(500).json({ error: err.message || 'Gemini OCR processing failed' });
    }
  });

  // ==========================================================================
  // 6. SYNCHRONIZED DUAL-BILLING & DISPATCH
  // ==========================================================================
  app.get('/api/billing/dual-invoices', (req: Request, res: Response) => {
    res.json(dualInvoicesState);
  });

  app.post('/api/billing/generate', (req: Request, res: Response) => {
    try {
      const {
        sharedInvoiceNumber,
        piNumber,
        buyerName,
        buyerCountry,
        exportTotalUsd,
        standardFxRate,
        negotiatedFxRate,
        vehicleNumber,
        transporterId,
      } = req.body;

      const newDual = generateSynchronizedDualInvoice({
        sharedInvoiceNumber: sharedInvoiceNumber || `EXP-2026-00${dualInvoicesState.length + 44}`,
        piNumber: piNumber || 'PI-2026-0042',
        buyerName: buyerName || 'Al-Mansoor Trading LLC',
        buyerCountry: buyerCountry || 'ARE',
        exportTotalUsd: Number(exportTotalUsd || 47520.0),
        standardFxRate: Number(standardFxRate || 86.5),
        negotiatedFxRate: Number(negotiatedFxRate || 87.2),
        vehicleNumber,
        transporterId,
      });

      dualInvoicesState.unshift(newDual);
      res.json(newDual);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/billing/dispatch-whatsapp', (req: Request, res: Response) => {
    try {
      const { invoiceId, phone } = req.body;
      const inv = dualInvoicesState.find((i) => i.id === invoiceId) || dualInvoicesState[0];
      const result = simulateWhatsAppDispatch(inv, phone || '+971501234567');
      res.json(result);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // ==========================================================================
  // 7. TRANSIT DOCUMENT CROSS-VERIFICATION
  // ==========================================================================
  app.get('/api/transit/documents', (req: Request, res: Response) => {
    res.json(transitDocsState);
  });

  app.post('/api/transit/verify', (req: Request, res: Response) => {
    try {
      const docInput = req.body;
      const verified = crossVerifyTransitDocument(docInput);
      const existingIdx = transitDocsState.findIndex((d) => d.id === verified.id);
      if (existingIdx !== -1) {
        transitDocsState[existingIdx] = verified;
      } else {
        transitDocsState.unshift(verified);
      }
      res.json(verified);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // ==========================================================================
  // 8. BANK STATEMENT INGESTION & HITL SETTLEMENT
  // ==========================================================================
  app.get('/api/banking/transactions', (req: Request, res: Response) => {
    res.json(bankTransactionsState);
  });

  app.post('/api/banking/settle-hitl', (req: Request, res: Response) => {
    try {
      const { transactionId, selectedInvoiceNumber, notes } = req.body;
      const txIndex = bankTransactionsState.findIndex((t) => t.id === transactionId);
      if (txIndex === -1) {
        return res.status(404).json({ error: 'Transaction not found' });
      }

      bankTransactionsState[txIndex] = {
        ...bankTransactionsState[txIndex],
        settlementStatus: 'MANUALLY_SETTLED',
        matchedInvoiceNumber: selectedInvoiceNumber,
        confidenceScore: 100,
      };

      res.json(bankTransactionsState[txIndex]);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // ==========================================================================
  // 9. N:M ALLOCATION, LANDED COST & CA AUDIT PIPELINES
  // ==========================================================================
  app.get('/api/finance/allocations', (req: Request, res: Response) => {
    const { exportInvoiceNo, purchaseBillNo } = req.query;
    const allocations = FinanceService.listAllocations({
      exportInvoiceNo: exportInvoiceNo as string,
      purchaseBillNo: purchaseBillNo as string,
    });
    const summary = FinanceService.getExecutiveSummary();
    res.json({
      allocations,
      executiveSummary: summary,
    });
  });

  app.get('/api/finance/allocations/:id', (req: Request, res: Response) => {
    const record = FinanceService.getAllocationById(req.params.id);
    if (!record) {
      return res.status(404).json({ error: 'Allocation record not found' });
    }
    res.json(record);
  });

  app.post('/api/finance/allocations', (req: Request, res: Response) => {
    try {
      const record = FinanceService.createAllocation(req.body, productsState);
      res.status(201).json(record);
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  });

  app.delete('/api/finance/allocations/:id', (req: Request, res: Response) => {
    const success = FinanceService.deleteAllocation(req.params.id);
    if (!success) {
      return res.status(404).json({ error: 'Allocation not found or already removed' });
    }
    res.json({ success: true, deletedId: req.params.id });
  });

  app.get('/api/finance/summary', (req: Request, res: Response) => {
    res.json(FinanceService.getExecutiveSummary());
  });

  app.get('/api/finance/incentives', (req: Request, res: Response) => {
    res.json(FinanceService.listIncentives());
  });

  app.post('/api/finance/incentives/:id/realize', (req: Request, res: Response) => {
    try {
      const { rodtepRealizedInr, drawbackRealizedInr } = req.body;
      const updated = FinanceService.recordIncentiveRealization(
        req.params.id,
        Number(rodtepRealizedInr || 0),
        Number(drawbackRealizedInr || 0)
      );
      res.json(updated);
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  });

  app.get('/api/finance/audit-logs', (req: Request, res: Response) => {
    res.json(FinanceService.getAuditLogs());
  });

  // ==========================================================================
  // VITE MIDDLEWARE (Single-Page Application Fallback)
  // ==========================================================================
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[GlobalTradeOS] Sovereign Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
