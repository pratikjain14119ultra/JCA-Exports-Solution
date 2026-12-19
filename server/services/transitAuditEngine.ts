// GlobalTradeOS - TransitAuditContext
// Port Document Multimodal Cross-Verification Engine (BL, LR, Weighbridge Slips vs Packing List)

import Decimal from 'decimal.js';
import { TransitVerificationDoc } from '../../src/types';

// ISO 6346 Container Number Checksum Validator
export function validateISO6346ContainerChecksum(containerNumber: string): boolean {
  const clean = containerNumber.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (clean.length !== 11) return false;

  const letterValues: Record<string, number> = {
    A: 10, B: 12, C: 13, D: 14, E: 15, F: 16, G: 17, H: 18, I: 19, J: 20,
    K: 21, L: 23, M: 24, N: 25, O: 26, P: 27, Q: 28, R: 29, S: 30, T: 31,
    U: 32, V: 34, W: 35, X: 36, Y: 37, Z: 38,
  };

  let sum = 0;
  for (let i = 0; i < 10; i++) {
    const char = clean[i];
    const val = isNaN(Number(char)) ? letterValues[char] || 0 : Number(char);
    sum += val * Math.pow(2, i);
  }

  const checkDigit = sum % 11 % 10;
  return checkDigit === Number(clean[10]);
}

export function crossVerifyTransitDocument(doc: TransitVerificationDoc): TransitVerificationDoc {
  const isContainerMatch = doc.scannedContainerNo.trim().toUpperCase() === doc.targetContainerNo.trim().toUpperCase();
  const isSealMatch = doc.scannedSealNo.trim().toUpperCase() === doc.targetSealNo.trim().toUpperCase();
  
  const scannedWt = new Decimal(doc.scannedGrossWeightKg);
  const targetWt = new Decimal(doc.targetGrossWeightKg);
  const weightDiff = scannedWt.minus(targetWt);
  
  // SOLAS VGM / Port tolerance threshold: +/- 200 kg
  const isWeightToleranceOk = weightDiff.abs().lessThanOrEqualTo(200);

  const isCleared = isContainerMatch && isSealMatch && isWeightToleranceOk;

  let alertRemarks: string | undefined = undefined;
  if (!isContainerMatch) {
    alertRemarks = `CRITICAL: Scanned Container No (${doc.scannedContainerNo}) does NOT match Packing List (${doc.targetContainerNo}).`;
  } else if (!isSealMatch) {
    alertRemarks = `SECURITY HOLD: Scanned Seal No (${doc.scannedSealNo}) does NOT match Packing List Seal (${doc.targetSealNo}). Potential tampering!`;
  } else if (!isWeightToleranceOk) {
    alertRemarks = `VGM WEIGHT DISCREPANCY: Weighbridge difference is ${weightDiff.toNumber() > 0 ? '+' : ''}${weightDiff.toFixed(1)} kg, exceeding 200 kg tolerance!`;
  }

  return {
    ...doc,
    isContainerMatch,
    isSealMatch,
    weightDifferenceKg: Number(weightDiff.toFixed(2)),
    isWeightToleranceOk,
    isCleared,
    alertRemarks,
  };
}
