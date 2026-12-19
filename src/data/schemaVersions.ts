// GlobalTradeOS - Schema Version Snapshots & Migration Audit Diff Engine
// Compares current sovereign schema (v2026.8) with historical architectural revisions

export interface SchemaDiffChange {
  id: string;
  type: 'ADDED_MODEL' | 'MODIFIED_MODEL' | 'REMOVED_MODEL' | 'PRECISION_UPGRADE' | 'SECURITY_INDEX' | 'TENANT_ISOLATION';
  modelName: string;
  context: string;
  title: string;
  description: string;
  impactLevel: 'CRITICAL_UPGRADE' | 'HIGH' | 'MEDIUM' | 'INFO';
  previousState?: string;
  currentState: string;
  caAuditSignificance: string;
}

export interface SchemaSnapshot {
  version: string;
  releaseDate: string;
  codename: string;
  description: string;
  totalModels: number;
  totalFields: number;
  decimalPrecisionEnforced: boolean;
  multiTenantIsolated: boolean;
  changesAgainstCurrent: SchemaDiffChange[];
  migrationNotes: string[];
}

export const SCHEMA_SNAPSHOTS: Record<string, SchemaSnapshot> = {
  'v2025_4_legacy': {
    version: 'v2025.4',
    releaseDate: '2025-04-15',
    codename: 'Legacy Monolith Foundation',
    description: 'Initial legacy flat database without multi-tenancy partitions, using IEEE 754 float types for currencies and lacking automated tax audit ledgers.',
    totalModels: 6,
    totalFields: 58,
    decimalPrecisionEnforced: false,
    multiTenantIsolated: false,
    migrationNotes: [
      'Breaking Change: Upgraded all currency columns from float8 to NUMERIC(18, 4) to eliminate fractional cent rounding drift.',
      'Security: Introduced global tenantId foreign key on all domain entities for sovereign row-level tenant partition.',
      'Concurrency: Added StockReservationHold table with TTL expiration to prevent double-booking on proforma invoices.',
      'Logistics: Implemented 3D spatial stuffing models with carton orientation matrices for high-cube container optimization.'
    ],
    changesAgainstCurrent: [
      {
        id: 'diff-01',
        type: 'PRECISION_UPGRADE',
        modelName: 'QuotationItem & ProformaInvoiceItem',
        context: 'QuotationPIContext',
        title: 'Float to Decimal(18, 4) Precision Standard',
        description: 'Converted unitRate, lineTotal, and tax amounts from IEEE 754 double precision to exact NUMERIC(18, 4) to satisfy statutory customs audit requirements.',
        impactLevel: 'CRITICAL_UPGRADE',
        previousState: 'unitRate DOUBLE PRECISION, lineTotal FLOAT',
        currentState: 'unitRate DECIMAL(18, 4) NOT NULL, lineTotal DECIMAL(18, 4) NOT NULL',
        caAuditSignificance: 'Eliminates $0.01 - $0.05 cumulative rounding errors on multi-container shipments.'
      },
      {
        id: 'diff-02',
        type: 'TENANT_ISOLATION',
        modelName: 'All Domain Models (22 Tables)',
        context: 'TenantContext',
        title: 'Sovereign Multi-Tenant Partition Key',
        description: 'Enforced tenantId UUID NOT NULL across all tables referencing Tenant(id) with Cascade/Restrict constraints.',
        impactLevel: 'CRITICAL_UPGRADE',
        previousState: 'No tenantId partition (Shared single-tenant database)',
        currentState: 'tenantId UUID NOT NULL REFERENCES tenants(id)',
        caAuditSignificance: 'Guarantees sovereign data boundary between competing enterprise export accounts.'
      },
      {
        id: 'diff-03',
        type: 'ADDED_MODEL',
        modelName: 'StockReservationHold',
        context: 'QuotationPIContext',
        title: 'PI Inventory Lock & Auto-Release Engine',
        description: 'New table dedicated to managing soft inventory holds with expiry timestamps (reservationExpiresAt).',
        impactLevel: 'HIGH',
        previousState: 'Direct subtraction from warehouse stock without timeout',
        currentState: 'model StockReservationHold with status, expiresAt, and auto-release trigger',
        caAuditSignificance: 'Prevents dead stock lockups when buyers do not wire 30% advance within 7 business days.'
      },
      {
        id: 'diff-04',
        type: 'ADDED_MODEL',
        modelName: 'NMAllocationMap & ExportIncentiveLedger',
        context: 'FinanceContext',
        title: 'N:M Purchase Bill Allocation & Duty Incentive Ledger',
        description: 'Added fractional landed cost reconciliation matrix and RoDTEP/Duty Drawback incentive tracking.',
        impactLevel: 'HIGH',
        previousState: 'Manual spreadsheet allocation with unmapped vendor invoices',
        currentState: 'model NMAllocationMap & ExportIncentiveLedger with CA certificate hash',
        caAuditSignificance: 'Provides 100% auditable proof for DGFT incentive claims and statutory CA sign-off.'
      },
      {
        id: 'diff-05',
        type: 'ADDED_MODEL',
        modelName: 'HITLSettlementTicket',
        context: 'BankingContext',
        title: 'Human-In-The-Loop Forex Reconciliation',
        description: 'Dedicated ledger for flagging banking discrepancy tolerances (> $50 FX variance or missing invoice references).',
        impactLevel: 'MEDIUM',
        previousState: 'Silent un-reconciled bank ledger entries',
        currentState: 'model HITLSettlementTicket with audit trails and settlement notes',
        caAuditSignificance: 'Ensures zero foreign exchange leakage and instant e-BRC generation readiness.'
      },
      {
        id: 'diff-06',
        type: 'SECURITY_INDEX',
        modelName: 'All Models',
        context: 'Cross-Domain',
        title: 'Composite B-Tree Multi-Tenant Performance Indexes',
        description: 'Added composite indexes @@index([tenantId, createdAt]) and @@index([tenantId, status]) across all high-throughput tables.',
        impactLevel: 'MEDIUM',
        previousState: 'Single-column primary key indexes only',
        currentState: '42 composite B-tree indexes across all 9 bounded contexts',
        caAuditSignificance: 'Maintains sub-15ms query latency under multi-tenant concurrent read operations.'
      }
    ]
  },
  'v2026_1_pre_decimal': {
    version: 'v2026.1',
    releaseDate: '2026-01-20',
    codename: 'Pre-Decimal Bounded Contexts',
    description: 'Separated domains into DDD Bounded Contexts but retained legacy numeric representations and lacked transit cross-audits.',
    totalModels: 16,
    totalFields: 168,
    decimalPrecisionEnforced: false,
    multiTenantIsolated: true,
    migrationNotes: [
      'Refactored product dimensional specs into separate piece vs. master carton dimensions.',
      'Upgraded transit audit scanning to include container seal mismatch auto-detection.',
      'Enforced NUMERIC(18, 4) on all financial calculations in v2026.8.'
    ],
    changesAgainstCurrent: [
      {
        id: 'diff-11',
        type: 'PRECISION_UPGRADE',
        modelName: 'ProductMaster & WarehouseBin',
        context: 'WarehouseContext',
        title: 'CBM Volume & Weight Exact Precision',
        description: 'Upgraded cartonVolumeCbm, occupiedCbm, and pieceGrossWeightKg to Decimal(18, 4).',
        impactLevel: 'HIGH',
        previousState: 'occupiedCbm FLOAT (prone to floating point inaccuracy)',
        currentState: 'occupiedCbm DECIMAL(18, 4) @db.Decimal(18, 4)',
        caAuditSignificance: 'Prevents container overstuffing and SOLAS VGM gross weight penalties at Mundra port.'
      },
      {
        id: 'diff-12',
        type: 'ADDED_MODEL',
        modelName: 'TransitDocumentScan',
        context: 'TransitAuditContext',
        title: 'Multi-Modal Logistics Discrepancy Verification',
        description: 'Added automated cross-audit table comparing Bill of Lading, Weight Slips, and Container Seals.',
        impactLevel: 'MEDIUM',
        previousState: 'Unverified manual paper document entry',
        currentState: 'model TransitDocumentScan with discrepancySeverity enum',
        caAuditSignificance: 'Reduces port customs clearance holds from 72 hours to under 15 minutes.'
      },
      {
        id: 'diff-13',
        type: 'MODIFIED_MODEL',
        modelName: 'SynchronizedDualInvoice',
        context: 'BillingContext',
        title: 'Dual-Leg Currency & WhatsApp Dispatch Payload',
        description: 'Linked domestic GST invoice to export commercial invoice with real-time dispatch tracking.',
        impactLevel: 'MEDIUM',
        previousState: 'Independent domestic and export invoices with separate numbering',
        currentState: 'Unified model with foreignExchangeRate and dispatchStatus fields',
        caAuditSignificance: 'Eliminates mismatch between GST-01 filings and ICEGATE export shipping bills.'
      }
    ]
  }
};
