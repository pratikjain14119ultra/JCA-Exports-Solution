// GlobalTradeOS - TaxAuditContext
// Multimodal OCR Purchase Ingestion & Auto-GST Math Auditor
// Place of Supply Detection (POS), Line-Item Arithmetic Verification & Auto-Correction

import Decimal from 'decimal.js';
import { OCRLineItemData, PurchaseBillAuditData } from '../../src/types';
import { GoogleGenAI } from '@google/genai';

let aiClient: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI {
  if (!aiClient) {
    aiClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return aiClient;
}

export function auditPurchaseBillMath(bill: PurchaseBillAuditData): PurchaseBillAuditData {
  const isInterState = bill.vendorState.trim().toLowerCase() !== bill.buyerState.trim().toLowerCase();
  const posType = isInterState ? 'INTER_STATE_IGST' : 'INTRA_STATE_CGST_SGST';

  let calculatedTaxableDec = new Decimal(0);
  let calculatedCgstDec = new Decimal(0);
  let calculatedSgstDec = new Decimal(0);
  let calculatedIgstDec = new Decimal(0);

  let hasAnyLineMathError = false;

  const auditedLines: OCRLineItemData[] = bill.lineItems.map((line) => {
    const qty = new Decimal(line.quantity);
    const rate = new Decimal(line.unitPrice);
    const disc = new Decimal(line.discount || 0);
    const gstRatePct = new Decimal(line.gstRate);

    // Exact Arithmetic: Taxable = (Qty * UnitPrice) - Discount
    const correctTaxable = qty.times(rate).minus(disc);
    // Correct Tax = Taxable * (GSTRate / 100)
    const correctTax = correctTaxable.times(gstRatePct.dividedBy(100));

    const declaredTaxable = new Decimal(line.declaredTaxable);
    const declaredTax = new Decimal(line.declaredTax);

    const taxableDiff = correctTaxable.minus(declaredTaxable).abs();
    const taxDiff = correctTax.minus(declaredTax).abs();

    const hasLineError = taxableDiff.greaterThan(0.01) || taxDiff.greaterThan(0.01);
    if (hasLineError) {
      hasAnyLineMathError = true;
    }

    calculatedTaxableDec = calculatedTaxableDec.plus(correctTaxable);

    if (isInterState) {
      calculatedIgstDec = calculatedIgstDec.plus(correctTax);
    } else {
      const halfTax = correctTax.dividedBy(2);
      calculatedCgstDec = calculatedCgstDec.plus(halfTax);
      calculatedSgstDec = calculatedSgstDec.plus(halfTax);
    }

    return {
      itemDescription: line.itemDescription,
      hsCode: line.hsCode,
      quantity: line.quantity,
      unitPrice: line.unitPrice,
      discount: line.discount,
      declaredTaxable: line.declaredTaxable,
      calculatedTaxable: Number(correctTaxable.toFixed(2)),
      gstRate: line.gstRate,
      declaredTax: line.declaredTax,
      calculatedTax: Number(correctTax.toFixed(2)),
      hasMathError: hasLineError,
      errorReason: hasLineError
        ? `Declared taxable/tax differs from computed (Qty ${line.quantity} × Rate ${line.unitPrice} - Disc ${line.discount} = ${correctTaxable.toFixed(2)})`
        : undefined,
    };
  });

  const calculatedTotalDec = calculatedTaxableDec
    .plus(calculatedCgstDec)
    .plus(calculatedSgstDec)
    .plus(calculatedIgstDec);

  const declaredTotalDec = new Decimal(bill.declaredTotal);
  const discrepancy = calculatedTotalDec.minus(declaredTotalDec);
  const isClean = discrepancy.abs().lessThanOrEqualTo(0.05) && !hasAnyLineMathError;

  return {
    ...bill,
    placeOfSupplyType: posType,
    calculatedTaxableAmount: Number(calculatedTaxableDec.toFixed(2)),
    calculatedCgst: Number(calculatedCgstDec.toFixed(2)),
    calculatedSgst: Number(calculatedSgstDec.toFixed(2)),
    calculatedIgst: Number(calculatedIgstDec.toFixed(2)),
    calculatedTotal: Number(calculatedTotalDec.toFixed(2)),
    mathDiscrepancyAmount: Number(discrepancy.toFixed(2)),
    isClean,
    status: isClean ? 'MATH_VERIFIED_CLEAN' : 'DISCREPANCY_FLAGGED',
    lineItems: auditedLines,
  };
}

export function autoCorrectPurchaseBill(bill: PurchaseBillAuditData, userId: string = 'AUDITOR-CA-01'): PurchaseBillAuditData {
  const audited = auditPurchaseBillMath(bill);
  
  const correctedLines = audited.lineItems.map((line) => ({
    ...line,
    declaredTaxable: line.calculatedTaxable,
    declaredTax: line.calculatedTax,
    hasMathError: false,
    errorReason: undefined,
  }));

  const updatedAuditLogs = [
    ...bill.auditLogs,
    {
      timestamp: new Date().toISOString(),
      action: `One-Click Math Auto-Correction applied. Reconciled discrepancy of ${audited.mathDiscrepancyAmount >= 0 ? '+' : ''}${audited.mathDiscrepancyAmount} against verified POS rules.`,
      user: userId,
    },
  ];

  return {
    ...audited,
    declaredTaxableAmount: audited.calculatedTaxableAmount,
    declaredCgst: audited.calculatedCgst,
    declaredSgst: audited.calculatedSgst,
    declaredIgst: audited.calculatedIgst,
    declaredTotal: audited.calculatedTotal,
    mathDiscrepancyAmount: 0,
    isClean: true,
    status: 'AUTO_CORRECTED',
    lineItems: correctedLines,
    auditLogs: updatedAuditLogs,
  };
}

// Multimodal OCR Ingestion using Gemini 3.7 Flash
export async function parsePurchaseBillWithGemini(base64Image: string, mimeType: string = 'image/png'): Promise<Partial<PurchaseBillAuditData>> {
  try {
    const ai = getAiClient();
    const prompt = `You are a sovereign-grade GST and Purchase Invoice Tax Auditor.
Analyze this purchase invoice image or document and extract the exact structured data in JSON format:
{
  "billNumber": "string",
  "billDate": "YYYY-MM-DD",
  "vendorName": "string",
  "vendorGstin": "string",
  "vendorState": "string (e.g. Maharashtra, Gujarat, Tamil Nadu, etc.)",
  "buyerState": "string (e.g. Maharashtra)",
  "declaredTaxableAmount": number,
  "declaredCgst": number,
  "declaredSgst": number,
  "declaredIgst": number,
  "declaredTotal": number,
  "lineItems": [
    {
      "itemDescription": "string",
      "hsCode": "string",
      "quantity": number,
      "unitPrice": number,
      "discount": number,
      "declaredTaxable": number,
      "gstRate": number,
      "declaredTax": number
    }
  ]
}
Return ONLY pure JSON without markdown code blocks.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.7-flash',
      contents: [
        {
          parts: [
            {
              inlineData: {
                data: base64Image,
                mimeType,
              },
            },
            {
              text: prompt,
            },
          ],
        },
      ],
      config: {
        responseMimeType: 'application/json',
      },
    });

    const text = response.text || '{}';
    const parsed = JSON.parse(text);
    return parsed;
  } catch (err) {
    console.error('Gemini OCR extraction failed, using heuristic fallback', err);
    throw err;
  }
}
