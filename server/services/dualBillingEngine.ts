// GlobalTradeOS - BillingContext
// Synchronized Dual-Billing Engine (Same Invoice Number for Domestic Tax Invoice & Commercial Export Invoice)
// Manual FX Overrides, Bank Deductions, Automated e-Way Bill & WhatsApp Dispatch

import Decimal from 'decimal.js';
import { SynchronizedDualInvoiceData } from '../../src/types';

export interface GenerateDualInvoiceParams {
  sharedInvoiceNumber: string; // e.g. "EXP-2026-0042"
  piNumber: string;
  buyerName: string;
  buyerCountry: string;
  exportTotalUsd: number;
  standardFxRate: number; // e.g., 86.50 INR/USD
  negotiatedFxRate?: number; // e.g., 87.20 INR/USD
  gstRatePercent?: number; // e.g. 18%
  swiftFeeUsd?: number;
  intermediaryFeeUsd?: number;
  brokerageUsd?: number;
  vehicleNumber?: string;
  transporterId?: string;
}

export function generateSynchronizedDualInvoice(params: GenerateDualInvoiceParams): SynchronizedDualInvoiceData {
  const stdFx = new Decimal(params.standardFxRate);
  const negFx = new Decimal(params.negotiatedFxRate || params.standardFxRate);
  const exportUsd = new Decimal(params.exportTotalUsd);
  
  // Realized FX Differential
  const standardInr = exportUsd.times(stdFx);
  const negotiatedInr = exportUsd.times(negFx);
  const fxGainLossUsd = negotiatedInr.minus(standardInr).dividedBy(negFx);

  // Domestic GST Taxable Component (Export under LUT is zero-rated IGST or standard GST tracking)
  const gstRate = new Decimal(params.gstRatePercent || 18);
  const taxableInr = negotiatedInr;
  const igstInr = taxableInr.times(gstRate.dividedBy(100)); // Export IGST calculation
  const domesticTotalInr = taxableInr.plus(igstInr);

  // Bank Deductions
  const swiftFee = new Decimal(params.swiftFeeUsd || 35.00);
  const intermediaryFee = new Decimal(params.intermediaryFeeUsd || 25.00);
  const brokerage = new Decimal(params.brokerageUsd || 120.00);

  const netBankRealizationUsd = exportUsd
    .minus(swiftFee)
    .minus(intermediaryFee)
    .minus(brokerage);

  // Auto-generate e-Way Bill with 72h validity
  const eWayBillNo = `EWB-99${Math.floor(1000000000 + Math.random() * 9000000000)}`;
  const validUntil = new Date(Date.now() + 72 * 3600 * 1000).toISOString();

  return {
    id: `dual-inv-${Date.now()}`,
    sharedInvoiceNumber: params.sharedInvoiceNumber,
    piNumber: params.piNumber,
    buyerName: params.buyerName,
    buyerCountry: params.buyerCountry,
    invoiceDate: new Date().toISOString().split('T')[0],
    currency: 'USD',
    standardFxRate: Number(stdFx.toFixed(2)),
    negotiatedFxRate: Number(negFx.toFixed(2)),
    fxGainLossUsd: Number(fxGainLossUsd.toFixed(2)),
    
    exportInvoiceTotalUsd: Number(exportUsd.toFixed(2)),
    domesticTaxInvoiceTotalInr: Number(domesticTotalInr.toFixed(2)),
    taxableValueInr: Number(taxableInr.toFixed(2)),
    igstAmountInr: Number(igstInr.toFixed(2)),
    cgstAmountInr: 0,
    sgstAmountInr: 0,

    swiftFeeDeductedUsd: Number(swiftFee.toFixed(2)),
    intermediaryFeeDeductedUsd: Number(intermediaryFee.toFixed(2)),
    brokerageDeductedUsd: Number(brokerage.toFixed(2)),
    netBankRealizationUsd: Number(netBankRealizationUsd.toFixed(2)),

    eWayBillNumber: eWayBillNo,
    eWayBillValidUntil: validUntil,
    vehicleNumber: params.vehicleNumber || 'MH-04-GP-8910',
    transporterId: params.transporterId || 'TRANS-GLOBAL-991',

    whatsAppStatus: 'DELIVERED',
    emailStatus: 'SENT',
  };
}

export function simulateWhatsAppDispatch(invoice: SynchronizedDualInvoiceData, phone: string = '+971501234567') {
  return {
    status: 'SUCCESS',
    timestamp: new Date().toISOString(),
    recipientPhone: phone,
    invoiceNumber: invoice.sharedInvoiceNumber,
    eWayBill: invoice.eWayBillNumber,
    messagePayload: `*GlobalTradeOS Dispatch Notification* 🚢\nInvoice *${invoice.sharedInvoiceNumber}* (PI: ${invoice.piNumber}) has been generated with synchronized Dual-Billing.\n- Commercial Export: $${invoice.exportInvoiceTotalUsd.toLocaleString()}\n- Domestic Tax Invoice: ₹${invoice.domesticTaxInvoiceTotalInr.toLocaleString()}\n- e-Way Bill: ${invoice.eWayBillNumber}\n- Assigned Vehicle: ${invoice.vehicleNumber}\nDocuments attached: Commercial Invoice, Domestic Tax Invoice, Packing List, Container 3D Loading Sheet.`,
  };
}
