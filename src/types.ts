// GlobalTradeOS - Unified Enterprise & Gov Edition
// Comprehensive Domain Types & Interfaces

export type Incoterm = 'EXW' | 'FCA' | 'FOB' | 'CFR' | 'CIF' | 'DAP' | 'DDP';

export type ContainerType = '20GP' | '40GP' | '40HC' | '45HC' | 'LCL_PALLET';

export interface Product {
  id: string;
  sku: string;
  hsCode: string;
  name: string;
  description: string;
  unitOfMeasure: string;
  
  // Dimensions & Weight
  pieceLengthCm: number;
  pieceWidthCm: number;
  pieceHeightCm: number;
  pieceGrossWeightKg: number;
  pieceNetWeightKg: number;
  pieceVolumeCbm: number;

  // Master Carton Specification
  piecesPerCarton: number;
  cartonLengthCm: number;
  cartonWidthCm: number;
  cartonHeightCm: number;
  cartonGrossWeightKg: number;
  cartonNetWeightKg: number;
  cartonVolumeCbm: number;
  maxStackingTier: number;
  isFragile: boolean;

  // Default Tax & Pricing
  gstRatePercent: number;
  rodtepRatePercent: number;
  drawbackRatePercent: number;
  baseExportPriceUsd: number;
  baseDomesticPriceInr: number;
  supplierName: string;
  purchaseCostUsd: number;
}

export interface IncotermCostBreakdown {
  incoterm: Incoterm;
  totalCostUsd: number;
  unitCostPerCartonUsd: number;
  components: {
    exwSubtotal: number;
    exportPackaging: number;
    domesticTrucking: number;
    chaPortHandling: number;
    originCustoms: number;
    oceanFreight: number;
    marineInsurance: number;
    destinationPortCharges: number;
    destinationCustomsDuty: number;
    destinationTrucking: number;
  };
}

export interface QuotationItem {
  id: string;
  productId: string;
  product: Product;
  quantityCartons: number;
  totalPieces: number;
  totalCbm: number;
  totalGrossWeightKg: number;
  unitExwRateUsd: number;
  lineExwAmountUsd: number;
}

export interface Quotation {
  id: string;
  quotationNumber: string;
  buyerName: string;
  buyerCountry: string;
  buyerEmail: string;
  targetCurrency: string;
  fxRateToBase: number;
  status: 'DRAFT' | 'ISSUED' | 'ACCEPTED' | 'CONVERTED_TO_PI' | 'EXPIRED';
  issuedAt: string;
  expiresAt: string;
  originPort: string;
  destinationPort: string;
  items: QuotationItem[];
  incotermTiers: Record<Incoterm, IncotermCostBreakdown>;
  recommendedContainer: ContainerType;
}

export interface ProformaInvoice {
  id: string;
  piNumber: string;
  quotationId?: string;
  buyerName: string;
  buyerTaxId: string;
  buyerAddress: string;
  buyerCountry: string;
  selectedIncoterm: Incoterm;
  currency: string;
  fxRate: number;
  status: 'ACTIVE_RESERVED' | 'PARTIALLY_ADVANCED' | 'FULL_REMITTANCE_CONFIRMED' | 'CONVERTED_TO_DUAL_INVOICE' | 'EXPIRED_RELEASED';
  totalAmountUsd: number;
  advancePercentage: number;
  advanceAmountDueUsd: number;
  advanceAmountPaidUsd: number;
  reservationExpiresAt: string;
  isStockReleased: boolean;
  
  // Banking Routing
  beneficiaryName: string;
  beneficiaryBank: string;
  accountIban: string;
  swiftBicCode: string;
  intermediaryBankName: string;
  intermediarySwiftCode: string;
  adCode: string;

  items: {
    id: string;
    productId: string;
    product: Product;
    quantityCartons: number;
    totalPieces: number;
    unitRateUsd: number;
    totalAmountUsd: number;
    totalCbm: number;
    totalGrossWeightKg: number;
  }[];
}

// 3D Spatial Types
export interface PackedBox {
  id: string;
  productId: string;
  productName: string;
  sku: string;
  boxIndex: number;
  posX: number; // in cm
  posY: number;
  posZ: number;
  dimX: number; // box length oriented in container
  dimY: number; // box width
  dimZ: number; // box height
  weightKg: number;
  layer: number;
  colorHex: string;
}

export interface ContainerSpec {
  type: ContainerType;
  name: string;
  internalLengthCm: number;
  internalWidthCm: number;
  internalHeightCm: number;
  maxPayloadKg: number;
  maxVolumeCbm: number;
  tareWeightKg: number;
  wheelbaseCm: number;
  frontAxleTareKg: number;
  rearAxleTareKg: number;
  maxFrontAxleKg: number;
  maxRearAxleKg: number;
}

export interface StuffingTelemetry {
  containerType: ContainerType;
  containerSpec: ContainerSpec;
  containerNumber: string;
  sealNumber: string;
  totalBoxesPacked: number;
  totalPackedCbm: number;
  totalCargoWeightKg: number;
  totalGrossVehicleWeightKg: number;
  cbmUtilizationPct: number;
  weightUtilizationPct: number;
  isWarning90: boolean;
  isLocked100: boolean;
  
  // Center of Gravity
  cogXCm: number;
  cogYCm: number;
  cogZCm: number;
  cogDeviationLongitudinalPct: number;
  
  // Axle Loads
  frontAxleLoadKg: number;
  rearAxleLoadKg: number;
  isAxleBalanced: boolean;
  frontAxleUtilizationPct: number;
  rearAxleUtilizationPct: number;

  packedBoxes: PackedBox[];
}

// Warehouse Context Types
export interface WarehouseBin {
  id: string;
  binCode: string;
  aisle: string;
  rack: string;
  level: number;
  maxCapacityCbm: number;
  occupiedCbm: number;
  maxWeightKg: number;
  currentWeightKg: number;
  productId?: string;
  sku?: string;
  productName?: string;
  batchNumber?: string;
  cartonsStored: number;
  piecesStored: number;
  status: 'AVAILABLE_TO_SELL' | 'SOFT_HELD_FOR_PI' | 'STAGED_FOR_CONTAINER' | 'QUALITY_HOLD';
}

export interface WarehouseFacility {
  id: string;
  facilityCode: string;
  name: string;
  city: string;
  state: string;
  country: string;
  totalCapacityCbm: number;
  occupiedCapacityCbm: number;
  bins: WarehouseBin[];
}

export interface SellableStockMatrixRow {
  productId: string;
  sku: string;
  name: string;
  hsCode: string;
  cartonCbm: number;
  cartonGrossWeightKg: number;
  physicalOnHandCartons: number;
  softHeldPiCartons: number;
  stagedContainerCartons: number;
  inTransitCartons: number;
  availableToSellCartons: number;
  availableToSellCbm: number;
  availableToSellWeightKg: number;
  nearestBatchLot: string;
  primaryBinCode: string;
  stockStatusHealth: 'HEALTHY' | 'CRITICAL_LOW' | 'COMMITTED_HIGH';
}

// Multimodal OCR Tax & GST Types
export interface OCRLineItemData {
  itemDescription: string;
  hsCode: string;
  quantity: number;
  unitPrice: number;
  discount: number;
  declaredTaxable: number;
  calculatedTaxable: number;
  gstRate: number;
  declaredTax: number;
  calculatedTax: number;
  hasMathError: boolean;
  errorReason?: string;
}

export interface PurchaseBillAuditData {
  id: string;
  billNumber: string;
  billDate: string;
  vendorName: string;
  vendorGstin: string;
  vendorState: string;
  buyerState: string;
  placeOfSupplyType: 'INTRA_STATE_CGST_SGST' | 'INTER_STATE_IGST';
  
  declaredTaxableAmount: number;
  calculatedTaxableAmount: number;
  declaredCgst: number;
  calculatedCgst: number;
  declaredSgst: number;
  calculatedSgst: number;
  declaredIgst: number;
  calculatedIgst: number;
  declaredTotal: number;
  calculatedTotal: number;
  
  mathDiscrepancyAmount: number;
  isClean: boolean;
  status: 'OCR_EXTRACTED' | 'MATH_VERIFIED_CLEAN' | 'DISCREPANCY_FLAGGED' | 'AUTO_CORRECTED' | 'POSTED';
  lineItems: OCRLineItemData[];
  auditLogs: { timestamp: string; action: string; user: string }[];
}

// Transit Document Cross-Verification Types
export interface TransitVerificationDoc {
  id: string;
  docType: 'BILL_OF_LADING' | 'LORRY_RECEIPT' | 'WEIGHBRIDGE_SLIP' | 'CUSTOMS_SHIPPING_BILL';
  docNumber: string;
  carrierName: string;
  scannedContainerNo: string;
  scannedSealNo: string;
  scannedGrossWeightKg: number;
  scannedNetWeightKg: number;
  
  // Cross check against packing list
  targetContainerNo: string;
  targetSealNo: string;
  targetGrossWeightKg: number;
  
  isContainerMatch: boolean;
  isSealMatch: boolean;
  weightDifferenceKg: number;
  isWeightToleranceOk: boolean; // within 200 kg tolerance
  isCleared: boolean;
  alertRemarks?: string;
}

// Dual Billing Types
export interface SynchronizedDualInvoiceData {
  id: string;
  sharedInvoiceNumber: string; // e.g. "EXP-2026-0042"
  piNumber: string;
  buyerName: string;
  buyerCountry: string;
  invoiceDate: string;
  currency: string;
  standardFxRate: number;
  negotiatedFxRate: number;
  fxGainLossUsd: number;
  
  exportInvoiceTotalUsd: number;
  domesticTaxInvoiceTotalInr: number;
  taxableValueInr: number;
  igstAmountInr: number;
  cgstAmountInr: number;
  sgstAmountInr: number;

  swiftFeeDeductedUsd: number;
  intermediaryFeeDeductedUsd: number;
  brokerageDeductedUsd: number;
  netBankRealizationUsd: number;

  eWayBillNumber: string;
  eWayBillValidUntil: string;
  vehicleNumber: string;
  transporterId: string;

  whatsAppStatus: 'PENDING' | 'SENT' | 'DELIVERED' | 'READ';
  emailStatus: 'SENT' | 'OPENED';
}

// Banking HITL Settlement Types
export interface BankTransactionItem {
  id: string;
  transactionRef: string;
  valueDate: string;
  remitterName: string;
  remitterCountry: string;
  amountUsd: number;
  swiftChargesUsd: number;
  narration: string;
  confidenceScore: number; // 0 to 100%
  settlementStatus: 'AUTO_CLEARED' | 'PENDING_HUMAN_RESOLUTION' | 'MANUALLY_SETTLED';
  matchedInvoiceNumber?: string;
  candidateMatches?: {
    invoiceNumber: string;
    buyerName: string;
    invoiceAmountUsd: number;
    similarityScore: number;
    matchReasons: string[];
  }[];
}

// N:M Allocation & CA Profitability Types
export interface NMAllocationRecord {
  id: string;
  purchaseBillNo: string;
  supplierName: string;
  exportInvoiceNo: string;
  buyerName: string;
  sku: string;
  productName: string;
  allocatedCartons: number;
  allocatedPieces: number;
  purchaseCostUsd: number;
  exportRevenueUsd: number;
  
  // Landed Cost Allocations
  freightUsd: number;
  insuranceUsd: number;
  portHandlingUsd: number;
  brokerageUsd: number;
  totalLandedCostUsd: number;

  // Incentives
  dutyDrawbackUsd: number;
  rodtepUsd: number;

  netTentativeProfitUsd: number;
  netMarginPct: number;
}

export interface CAExecutiveReport {
  period: string;
  totalExportFobUsd: number;
  totalRealizedBankUsd: number;
  unrealizedBalanceUsd: number;
  totalPurchaseCostUsd: number;
  totalLandedLogisticsUsd: number;
  totalRoDTEPClaimedInr: number;
  totalDrawbackClaimedInr: number;
  netTentativeProfitUsd: number;
  averageMarginPct: number;
  openAuditFlagsCount: number;
  settledRemittanceCount: number;
}
