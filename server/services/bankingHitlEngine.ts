// GlobalTradeOS - BankingContext
// Bank Statement Parsing, SHA-256 Deduplication & Human-in-the-Loop (HITL) Settlement Queue

import crypto from 'crypto';
import Decimal from 'decimal.js';
import { BankTransactionItem, SynchronizedDualInvoiceData } from '../../src/types';

export function computeSha256Checksum(content: string): string {
  return crypto.createHash('sha256').update(content).digest('hex');
}

export function matchRemittancesAgainstInvoices(
  transactions: BankTransactionItem[],
  openInvoices: SynchronizedDualInvoiceData[]
): BankTransactionItem[] {
  return transactions.map((tx) => {
    let bestMatch: { invoice: SynchronizedDualInvoiceData; score: number; reasons: string[] } | null = null;
    const candidates: {
      invoiceNumber: string;
      buyerName: string;
      invoiceAmountUsd: number;
      similarityScore: number;
      matchReasons: string[];
    }[] = [];

    for (const inv of openInvoices) {
      let score = 0;
      const reasons: string[] = [];

      // 1. Exact Invoice Number in Narration
      const cleanNarration = tx.narration.toUpperCase();
      const cleanInvNum = inv.sharedInvoiceNumber.toUpperCase();
      const cleanPiNum = inv.piNumber.toUpperCase();

      if (cleanNarration.includes(cleanInvNum)) {
        score += 50;
        reasons.push(`Exact Invoice No '${inv.sharedInvoiceNumber}' found in SWIFT narration`);
      } else if (cleanNarration.includes(cleanPiNum)) {
        score += 45;
        reasons.push(`Referenced Proforma Invoice '${inv.piNumber}' matched in SWIFT narration`);
      }

      // 2. Buyer Name similarity
      const cleanRemitter = tx.remitterName.toUpperCase();
      const cleanBuyer = inv.buyerName.toUpperCase();
      if (cleanRemitter.includes(cleanBuyer) || cleanBuyer.includes(cleanRemitter)) {
        score += 30;
        reasons.push(`Remitter name '${tx.remitterName}' matches Buyer '${inv.buyerName}'`);
      }

      // 3. Amount Match (Within 2% tolerance for bank deductions)
      const txAmt = new Decimal(tx.amountUsd);
      const invAmt = new Decimal(inv.exportInvoiceTotalUsd);
      const diffPct = txAmt.minus(invAmt).abs().dividedBy(invAmt).times(100);

      if (diffPct.lessThanOrEqualTo(0.1)) {
        score += 20;
        reasons.push(`Amount $${tx.amountUsd} matches invoice exact amount $${inv.exportInvoiceTotalUsd}`);
      } else if (diffPct.lessThanOrEqualTo(2.0)) {
        score += 15;
        reasons.push(`Amount $${tx.amountUsd} is within standard SWIFT fee tolerance of $${inv.exportInvoiceTotalUsd}`);
      }

      if (score > 20) {
        candidates.push({
          invoiceNumber: inv.sharedInvoiceNumber,
          buyerName: inv.buyerName,
          invoiceAmountUsd: inv.exportInvoiceTotalUsd,
          similarityScore: score,
          matchReasons: reasons,
        });
      }

      if (!bestMatch || score > bestMatch.score) {
        bestMatch = { invoice: inv, score, reasons };
      }
    }

    candidates.sort((a, b) => b.similarityScore - a.similarityScore);

    const confidenceScore = bestMatch ? Math.min(100, bestMatch.score) : 0;
    const isAutoClear = confidenceScore >= 90;

    return {
      ...tx,
      confidenceScore,
      settlementStatus: isAutoClear ? 'AUTO_CLEARED' : 'PENDING_HUMAN_RESOLUTION',
      matchedInvoiceNumber: isAutoClear && bestMatch ? bestMatch.invoice.sharedInvoiceNumber : undefined,
      candidateMatches: candidates,
    };
  });
}
