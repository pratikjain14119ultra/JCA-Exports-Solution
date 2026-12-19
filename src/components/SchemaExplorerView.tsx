// GlobalTradeOS - Sovereign Prisma Database Schema & Relational Architecture Explorer
// Domain-Driven Design (DDD) Bounded Contexts, Node-Link Relational Graph, SQL Multi-Dialect Modal, Health Panel & JSON Schema Export

import React, { useState, useMemo, useRef } from 'react';
import {
  Database,
  Layers,
  Table,
  Key,
  ShieldCheck,
  CheckCircle2,
  Code,
  FileCode,
  Search,
  ArrowRight,
  GitBranch,
  Check,
  Copy,
  Zap,
  Cpu,
  Download,
  History,
  FileText,
  Sparkles,
  AlertTriangle,
  X,
  Eye,
  Activity,
  HeartPulse,
  Maximize2,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Sliders,
  Share2,
  Terminal,
  ExternalLink,
  ChevronRight,
  Info,
} from 'lucide-react';
import { DDD_BOUNDED_CONTEXTS, SchemaModel } from '../data/schemaData';
import { SCHEMA_SNAPSHOTS } from '../data/schemaVersions';
import {
  downloadFile,
  generateFullPostgresMigrationScript,
  generateFullMysqlMigrationScript,
  generateMermaidErDiagram,
  generateEnterpriseJsonSchema,
  analyzeSchemaArchitecturalHealth,
  searchSchema,
  SchemaHealthReport,
} from '../utils/schemaGenerators';

export const SchemaExplorerView: React.FC = () => {
  const [selectedContextId, setSelectedContextId] = useState<string>('QuotationPIContext');
  const [selectedModelName, setSelectedModelName] = useState<string>('Quotation');
  const [activeTab, setActiveTab] = useState<'node_graph' | 'inspector' | 'health_panel' | 'version_diff' | 'mermaid_code' | 'json_schema'>('node_graph');
  const [globalSearchQuery, setGlobalSearchQuery] = useState<string>('');
  const [copiedCode, setCopiedCode] = useState<boolean>(false);
  const [selectedHistoricalVersion, setSelectedHistoricalVersion] = useState<string>('v2025_4_legacy');
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  // SQL Preview Modal State
  const [isSqlModalOpen, setIsSqlModalOpen] = useState<boolean>(false);
  const [sqlDialect, setSqlDialect] = useState<'postgres' | 'mysql'>('postgres');

  // Node-Link Graph Zoom & Pan State
  const [graphZoom, setGraphZoom] = useState<number>(1);
  const [selectedGraphNode, setSelectedGraphNode] = useState<string>('Quotation');

  // Active Bounded Context
  const activeContext = useMemo(() => {
    return DDD_BOUNDED_CONTEXTS.find((c) => c.id === selectedContextId) || DDD_BOUNDED_CONTEXTS[2];
  }, [selectedContextId]);

  // Active Model
  const activeModel: SchemaModel = useMemo(() => {
    const foundInActive = activeContext.models.find((m) => m.name === selectedModelName);
    if (foundInActive) return foundInActive;

    // Search across all contexts if selected from graph or search
    for (const ctx of DDD_BOUNDED_CONTEXTS) {
      const match = ctx.models.find((m) => m.name === selectedModelName);
      if (match) return match;
    }
    return activeContext.models[0];
  }, [activeContext, selectedModelName]);

  // Real-time Global Search results
  const searchResults = useMemo(() => {
    return searchSchema(globalSearchQuery);
  }, [globalSearchQuery]);

  // Filtered fields in active model (when inspecting)
  const filteredFields = useMemo(() => {
    if (!globalSearchQuery.trim()) return activeModel.fields;
    const q = globalSearchQuery.toLowerCase();
    return activeModel.fields.filter(
      (f) =>
        f.name.toLowerCase().includes(q) ||
        f.type.toLowerCase().includes(q) ||
        (f.dbType && f.dbType.toLowerCase().includes(q)) ||
        f.description.toLowerCase().includes(q)
    );
  }, [activeModel, globalSearchQuery]);

  // Health Report
  const healthReport: SchemaHealthReport = useMemo(() => {
    return analyzeSchemaArchitecturalHealth();
  }, []);

  // System Metrics Aggregate
  const systemMetrics = useMemo(() => {
    let totalModels = 0;
    let totalFields = 0;
    let totalDecimalFields = 0;
    let totalRelations = 0;

    DDD_BOUNDED_CONTEXTS.forEach((ctx) => {
      ctx.models.forEach((m) => {
        totalModels++;
        m.fields.forEach((f) => {
          totalFields++;
          if (f.dbType?.includes('Decimal') || f.type === 'Decimal') {
            totalDecimalFields++;
          }
          if (f.isRelation) {
            totalRelations++;
          }
        });
      });
    });

    return { totalModels, totalFields, totalDecimalFields, totalRelations };
  }, []);

  // Generated SQL according to active dialect in modal
  const generatedModalSql = useMemo(() => {
    return sqlDialect === 'postgres'
      ? generateFullPostgresMigrationScript()
      : generateFullMysqlMigrationScript();
  }, [sqlDialect]);

  // Mermaid Diagram Code
  const generatedMermaidCode = useMemo(() => {
    return generateMermaidErDiagram(globalSearchQuery);
  }, [globalSearchQuery]);

  // JSON Schema Export Code
  const generatedJsonSchemaCode = useMemo(() => {
    return generateEnterpriseJsonSchema();
  }, []);

  // Historical Snapshot Diff Selection
  const activeSnapshot = useMemo(() => {
    return SCHEMA_SNAPSHOTS[selectedHistoricalVersion] || SCHEMA_SNAPSHOTS['v2025_4_legacy'];
  }, [selectedHistoricalVersion]);

  // Copy code handler
  const handleCopyCode = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  // Export handlers
  const handleExportSqlMigration = () => {
    const sql = generateFullPostgresMigrationScript();
    downloadFile(sql, 'globaltradeos-sovereign-schema-migration.sql', 'application/sql');
    setExportNotice('Downloaded full PostgreSQL migration script (22 tables, NUMERIC(18, 4), indexes).');
    setTimeout(() => setExportNotice(null), 4000);
  };

  const handleExportMysqlMigration = () => {
    const sql = generateFullMysqlMigrationScript();
    downloadFile(sql, 'globaltradeos-mysql-migration.sql', 'application/sql');
    setExportNotice('Downloaded full MySQL 8.0+ migration script with InnoDB & DECIMAL(18, 4).');
    setTimeout(() => setExportNotice(null), 4000);
  };

  const handleExportMermaidDiagram = () => {
    const mermaid = generateMermaidErDiagram();
    downloadFile(mermaid, 'globaltradeos-er-diagram.mmd', 'text/vnd.mermaid');
    setExportNotice('Downloaded Mermaid.js ER diagram script (.mmd). Compatible with GitHub & Mermaid Live Editor.');
    setTimeout(() => setExportNotice(null), 4000);
  };

  const handleExportJsonSchema = () => {
    const json = generateEnterpriseJsonSchema();
    downloadFile(json, 'globaltradeos-enterprise-schema.json', 'application/json');
    setExportNotice('Downloaded JSON Schema (Draft-07 / OpenAPI compatible) definition.');
    setTimeout(() => setExportNotice(null), 4000);
  };

  // All relational nodes for interactive node-link graph
  const graphNodes = useMemo(() => {
    const nodes: {
      id: string;
      name: string;
      contextId: string;
      contextName: string;
      color: string;
      badgeColor: string;
      fieldCount: number;
      x: number;
      y: number;
      model: SchemaModel;
      relations: { target: string; type: string; label: string }[];
    }[] = [];

    // Spatial layout positions for each domain cluster
    const domainPositions: Record<string, { centerX: number; centerY: number }> = {
      TenantContext: { centerX: 450, centerY: 80 },
      AuthContext: { centerX: 180, centerY: 180 },
      QuotationPIContext: { centerX: 450, centerY: 260 },
      WarehouseContext: { centerX: 780, centerY: 240 },
      SpatialLogisticsContext: { centerX: 820, centerY: 440 },
      TransitAuditContext: { centerX: 540, centerY: 450 },
      FinanceContext: { centerX: 200, centerY: 390 },
      BillingContext: { centerX: 380, centerY: 560 },
      BankingContext: { centerX: 180, centerY: 560 },
    };

    DDD_BOUNDED_CONTEXTS.forEach((ctx) => {
      const cluster = domainPositions[ctx.id] || { centerX: 500, centerY: 300 };
      const count = ctx.models.length;

      ctx.models.forEach((m, idx) => {
        const angle = (idx / Math.max(1, count)) * Math.PI * 2;
        const radius = count > 1 ? 60 : 0;
        const posX = cluster.centerX + Math.cos(angle) * radius;
        const posY = cluster.centerY + Math.sin(angle) * radius;

        const relations: { target: string; type: string; label: string }[] = [];
        m.fields.forEach((f) => {
          if (f.isRelation && f.relationModel) {
            relations.push({
              target: f.relationModel,
              type: f.relationType || 'N:1',
              label: f.name,
            });
          }
        });

        nodes.push({
          id: m.name,
          name: m.name,
          contextId: ctx.id,
          contextName: ctx.name,
          color: ctx.color,
          badgeColor: ctx.badgeColor,
          fieldCount: m.fields.length,
          x: posX,
          y: posY,
          model: m,
          relations,
        });
      });
    });

    return nodes;
  }, []);

  // Filtered nodes in graph based on search query
  const filteredGraphNodes = useMemo(() => {
    if (!globalSearchQuery.trim()) return graphNodes;
    const q = globalSearchQuery.toLowerCase();
    return graphNodes.filter(
      (n) =>
        n.name.toLowerCase().includes(q) ||
        n.contextName.toLowerCase().includes(q) ||
        n.model.fields.some((f) => f.name.toLowerCase().includes(q))
    );
  }, [graphNodes, globalSearchQuery]);

  return (
    <div className="space-y-6">
      {/* Title & Sovereign Architecture Telemetry Header */}
      <div className="bg-slate-900/90 p-5 rounded-2xl border border-slate-800 flex flex-col xl:flex-row xl:items-center justify-between gap-4 shadow-xl">
        <div className="flex items-center gap-3.5">
          <div className="p-2.5 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20 shadow-inner">
            <Database className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg font-bold text-white tracking-wide">
                Sovereign Relational Architecture & Prisma ORM Schema
              </h2>
              <span className="px-2.5 py-0.5 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-[10px] font-mono font-bold">
                DECIMAL(18, 4) VERIFIED
              </span>
              <span className="px-2 py-0.5 rounded-md bg-purple-500/10 text-purple-400 border border-purple-500/30 text-[10px] font-mono font-bold">
                HEALTH: {healthReport.overallScore}% {healthReport.status}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Production-grade multi-tenant schema with interactive node-link relationship diagrams, multi-dialect SQL generators, and automated CA audit health checks.
            </p>
          </div>
        </div>

        {/* Global Persistent Export & Action Toolbar */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Preview SQL Modal Trigger */}
          <button
            id="btn-preview-sql-modal"
            onClick={() => setIsSqlModalOpen(true)}
            className="px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-mono text-xs font-bold transition-all flex items-center gap-1.5 shadow-md cursor-pointer"
            title="Preview and toggle between PostgreSQL and MySQL raw DDL scripts"
          >
            <Terminal className="w-3.5 h-3.5" />
            <span>Preview SQL</span>
          </button>

          {/* Export SQL */}
          <button
            id="btn-export-sql-migration"
            onClick={handleExportSqlMigration}
            className="px-3 py-2 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/40 text-xs font-mono font-bold transition-all flex items-center gap-1.5 shadow-sm cursor-pointer"
            title="Download complete PostgreSQL migration script (.sql)"
          >
            <Download className="w-3.5 h-3.5 text-emerald-400" />
            <span>Export SQL (.sql)</span>
          </button>

          {/* Export Mermaid */}
          <button
            id="btn-export-mermaid-diagram"
            onClick={handleExportMermaidDiagram}
            className="px-3 py-2 rounded-xl bg-cyan-600/20 hover:bg-cyan-600/30 text-cyan-300 border border-cyan-500/40 text-xs font-mono font-bold transition-all flex items-center gap-1.5 shadow-sm cursor-pointer"
            title="Download Mermaid.js Entity-Relationship diagram file (.mmd)"
          >
            <GitBranch className="w-3.5 h-3.5 text-cyan-400" />
            <span>Export Mermaid</span>
          </button>

          {/* Export JSON Schema */}
          <button
            id="btn-export-json-schema"
            onClick={handleExportJsonSchema}
            className="px-3 py-2 rounded-xl bg-amber-600/20 hover:bg-amber-600/30 text-amber-300 border border-amber-500/40 text-xs font-mono font-bold transition-all flex items-center gap-1.5 shadow-sm cursor-pointer"
            title="Export JSON Schema (Draft-07 / OpenAPI standard) for API docs and validators"
          >
            <FileCode className="w-3.5 h-3.5 text-amber-400" />
            <span>Export JSON Schema</span>
          </button>
        </div>
      </div>

      {/* Export Notification Toast */}
      {exportNotice && (
        <div className="p-3 rounded-xl bg-emerald-950/80 border border-emerald-500/50 text-xs font-mono text-emerald-300 flex items-center justify-between shadow-lg animate-fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{exportNotice}</span>
          </div>
          <button onClick={() => setExportNotice(null)} className="text-emerald-400 hover:text-white cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Global Architecture Telemetry Counters */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
        <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 text-center shadow-md">
          <span className="text-[10px] text-slate-400 font-mono uppercase block">Bounded Contexts</span>
          <span className="text-base font-bold font-mono text-blue-400">{DDD_BOUNDED_CONTEXTS.length} Domains</span>
        </div>
        <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 text-center shadow-md">
          <span className="text-[10px] text-slate-400 font-mono uppercase block">Prisma Models</span>
          <span className="text-base font-bold font-mono text-purple-400">{systemMetrics.totalModels} Tables</span>
        </div>
        <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 text-center shadow-md">
          <span className="text-[10px] text-slate-400 font-mono uppercase block">Decimal(18,4) Fields</span>
          <span className="text-base font-bold font-mono text-emerald-400">{systemMetrics.totalDecimalFields} Fields</span>
        </div>
        <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 text-center shadow-md">
          <span className="text-[10px] text-slate-400 font-mono uppercase block">FK Relations</span>
          <span className="text-base font-bold font-mono text-cyan-400">{systemMetrics.totalRelations} Links</span>
        </div>
        <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 text-center shadow-md col-span-2 sm:col-span-1">
          <span className="text-[10px] text-slate-400 font-mono uppercase block">Schema Health</span>
          <span className="text-base font-bold font-mono text-emerald-400 flex items-center justify-center gap-1">
            <HeartPulse className="w-4 h-4 text-emerald-400" />
            {healthReport.overallScore}% Safe
          </span>
        </div>
      </div>

      {/* Real-Time Universal Schema Search Bar */}
      <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-3 shadow-md">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-bold text-white uppercase tracking-wider">
            <Search className="w-4 h-4 text-blue-400" />
            <span>Real-Time Schema Search & Relation Filter</span>
          </div>

          <div className="relative flex-1 max-w-xl">
            <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="input-schema-search"
              type="text"
              placeholder="Search tables, columns, data types (e.g. Decimal, Quotation, tenantId, PiStatus)..."
              value={globalSearchQuery}
              onChange={(e) => setGlobalSearchQuery(e.target.value)}
              className="w-full pl-10 pr-9 py-2 text-xs bg-slate-950 border border-slate-700/80 rounded-xl text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all font-mono"
            />
            {globalSearchQuery && (
              <button
                onClick={() => setGlobalSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Live Search Quick Results Chips */}
        {globalSearchQuery.trim() && (
          <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between gap-2 flex-wrap text-xs">
            <div className="flex items-center gap-2 font-mono text-slate-400">
              <span>Matching:</span>
              <span className="px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 font-bold border border-blue-500/20">
                {searchResults.matchingModels.length} Tables
              </span>
              {searchResults.matchingRelationsCount > 0 && (
                <span className="px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-400 font-bold border border-cyan-500/20">
                  {searchResults.matchingRelationsCount} Relations
                </span>
              )}
            </div>

            {/* Quick jump pills */}
            <div className="flex items-center gap-1.5 flex-wrap">
              {searchResults.matchingModels.slice(0, 6).map(({ model, contextId }) => (
                <button
                  key={model.name}
                  onClick={() => {
                    setSelectedContextId(contextId);
                    setSelectedModelName(model.name);
                    setSelectedGraphNode(model.name);
                    setActiveTab('inspector');
                  }}
                  className="px-2.5 py-1 rounded-lg bg-slate-950 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700 font-mono text-[11px] transition-all flex items-center gap-1 cursor-pointer"
                >
                  <Table className="w-3 h-3 text-emerald-400" />
                  <span>{model.name}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Main View Navigation Tabs */}
      <div className="p-3 rounded-2xl bg-slate-900/90 border border-slate-800 flex items-center justify-between gap-2 flex-wrap shadow-md">
        <div className="flex items-center gap-2 flex-wrap">
          <button
            id="tab-node-graph"
            onClick={() => setActiveTab('node_graph')}
            className={`px-3.5 py-2 rounded-xl font-mono text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'node_graph'
                ? 'bg-blue-600 text-white shadow-md'
                : 'bg-slate-950 text-slate-400 hover:text-slate-200 border border-slate-800'
            }`}
          >
            <GitBranch className="w-3.5 h-3.5" />
            Node-Link Relationship Graph
          </button>

          <button
            id="tab-field-inspector"
            onClick={() => setActiveTab('inspector')}
            className={`px-3.5 py-2 rounded-xl font-mono text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'inspector'
                ? 'bg-blue-600 text-white shadow-md'
                : 'bg-slate-950 text-slate-400 hover:text-slate-200 border border-slate-800'
            }`}
          >
            <Table className="w-3.5 h-3.5" />
            Field & Constraint Inspector ({filteredFields.length})
          </button>

          <button
            id="tab-health-panel"
            onClick={() => setActiveTab('health_panel')}
            className={`px-3.5 py-2 rounded-xl font-mono text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'health_panel'
                ? 'bg-emerald-600 text-white shadow-md'
                : 'bg-slate-950 text-slate-400 hover:text-slate-200 border border-slate-800'
            }`}
          >
            <HeartPulse className="w-3.5 h-3.5 text-emerald-400" />
            Architectural Health Panel
          </button>

          <button
            id="tab-version-diff"
            onClick={() => setActiveTab('version_diff')}
            className={`px-3.5 py-2 rounded-xl font-mono text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'version_diff'
                ? 'bg-purple-600 text-white shadow-md'
                : 'bg-slate-950 text-slate-400 hover:text-slate-200 border border-slate-800'
            }`}
          >
            <History className="w-3.5 h-3.5 text-purple-400" />
            Version History & Diff
          </button>

          <button
            id="tab-json-schema"
            onClick={() => setActiveTab('json_schema')}
            className={`px-3.5 py-2 rounded-xl font-mono text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'json_schema'
                ? 'bg-amber-600 text-white shadow-md'
                : 'bg-slate-950 text-slate-400 hover:text-slate-200 border border-slate-800'
            }`}
          >
            <FileCode className="w-3.5 h-3.5 text-amber-400" />
            JSON Schema Specification
          </button>

          <button
            id="tab-mermaid-code"
            onClick={() => setActiveTab('mermaid_code')}
            className={`px-3.5 py-2 rounded-xl font-mono text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'mermaid_code'
                ? 'bg-cyan-600 text-white shadow-md'
                : 'bg-slate-950 text-slate-400 hover:text-slate-200 border border-slate-800'
            }`}
          >
            <Code className="w-3.5 h-3.5 text-cyan-400" />
            Mermaid Diagram Script
          </button>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[11px] font-mono text-slate-500 hidden sm:inline">
            Active: <strong className="text-blue-400">{activeModel.name}</strong> ({activeModel.tableName})
          </span>
        </div>
      </div>

      {/* TAB 1: VISUAL NODE-LINK DIAGRAM INTERFACE */}
      {activeTab === 'node_graph' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* Left/Center Graph Canvas Container */}
          <div className="xl:col-span-8 p-5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-4 shadow-xl flex flex-col justify-between">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-800 gap-2">
              <div>
                <h3 className="text-sm font-bold text-white font-mono flex items-center gap-1.5">
                  <GitBranch className="w-4 h-4 text-blue-400" />
                  Interactive Domain Entity Node-Link Graph
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Click any table node to inspect schema constraints, primary keys, and B-tree indexes.
                </p>
              </div>

              {/* Graph Zoom Controls */}
              <div className="flex items-center gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800">
                <button
                  onClick={() => setGraphZoom((z) => Math.max(0.6, z - 0.1))}
                  className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-all cursor-pointer"
                  title="Zoom Out"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <span className="text-[11px] font-mono text-slate-400 px-1">{Math.round(graphZoom * 100)}%</span>
                <button
                  onClick={() => setGraphZoom((z) => Math.min(1.5, z + 0.1))}
                  className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-all cursor-pointer"
                  title="Zoom In"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setGraphZoom(1)}
                  className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-all cursor-pointer"
                  title="Reset Zoom"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* SVG Node-Link Canvas Visualizer */}
            <div className="relative w-full h-[540px] bg-slate-950 rounded-xl border border-slate-800/80 overflow-hidden shadow-inner flex items-center justify-center">
              {/* Background Grid Pattern */}
              <div
                className="absolute inset-0 opacity-20 pointer-events-none"
                style={{
                  backgroundImage: `radial-gradient(#3b82f6 1px, transparent 1px)`,
                  backgroundSize: '24px 24px',
                }}
              />

              <div
                className="w-full h-full transition-transform duration-200 origin-center relative"
                style={{ transform: `scale(${graphZoom})` }}
              >
                <svg className="w-full h-full absolute inset-0 pointer-events-none">
                  <defs>
                    <marker
                      id="arrow"
                      viewBox="0 0 10 10"
                      refX="8"
                      refY="5"
                      markerWidth="6"
                      markerHeight="6"
                      orient="auto-start-reverse"
                    >
                      <path d="M 0 0 L 10 5 L 0 10 z" fill="#38bdf8" />
                    </marker>
                  </defs>

                  {/* Render Link Lines between related models */}
                  {filteredGraphNodes.map((sourceNode) => {
                    return sourceNode.relations.map((rel, rIdx) => {
                      const targetNode = graphNodes.find((n) => n.name === rel.target);
                      if (!targetNode) return null;

                      const isSelected = selectedGraphNode === sourceNode.name || selectedGraphNode === targetNode.name;
                      const strokeColor = isSelected ? '#38bdf8' : '#334155';
                      const strokeWidth = isSelected ? 2.5 : 1.2;

                      // Calculate bezier curve control points
                      const dx = targetNode.x - sourceNode.x;
                      const dy = targetNode.y - sourceNode.y;
                      const cx = (sourceNode.x + targetNode.x) / 2 - dy * 0.15;
                      const cy = (sourceNode.y + targetNode.y) / 2 + dx * 0.15;

                      return (
                        <g key={`${sourceNode.id}-${rel.target}-${rIdx}`}>
                          <path
                            d={`M ${sourceNode.x} ${sourceNode.y} Q ${cx} ${cy} ${targetNode.x} ${targetNode.y}`}
                            fill="none"
                            stroke={strokeColor}
                            strokeWidth={strokeWidth}
                            strokeDasharray={isSelected ? 'none' : '4 3'}
                            markerEnd="url(#arrow)"
                            opacity={isSelected ? 0.9 : 0.4}
                          />
                        </g>
                      );
                    });
                  })}
                </svg>

                {/* Render Interactive Nodes */}
                {filteredGraphNodes.map((node) => {
                  const isSelected = selectedGraphNode === node.name;
                  const isTargeted = activeModel.name === node.name;

                  return (
                    <div
                      key={node.id}
                      onClick={() => {
                        setSelectedGraphNode(node.name);
                        setSelectedModelName(node.name);
                        setSelectedContextId(node.contextId);
                      }}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 p-2.5 rounded-xl border font-mono text-xs cursor-pointer transition-all flex flex-col justify-between shadow-lg select-none ${
                        isSelected
                          ? 'bg-blue-900/90 border-blue-400 text-white ring-2 ring-blue-400 scale-110 z-20 shadow-blue-500/20'
                          : 'bg-slate-900/95 border-slate-700/80 text-slate-300 hover:border-blue-500 hover:scale-105 z-10'
                      }`}
                      style={{
                        left: `${node.x}px`,
                        top: `${node.y}px`,
                        minWidth: '130px',
                      }}
                    >
                      <div className="flex items-center justify-between gap-1.5 pb-1 border-b border-slate-800">
                        <span className="font-bold truncate text-[11px] flex items-center gap-1">
                          <Table className="w-3 h-3 text-emerald-400 shrink-0" />
                          {node.name}
                        </span>
                        <span className="text-[9px] px-1 py-0.5 rounded bg-slate-950 text-slate-400">
                          {node.fieldCount}c
                        </span>
                      </div>

                      <div className="flex items-center justify-between pt-1 text-[9px] text-slate-400">
                        <span className="truncate">{node.contextName.replace('Context', '')}</span>
                        {node.relations.length > 0 && (
                          <span className="text-cyan-400 font-bold">{node.relations.length} FK</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Graph Legend & Quick Stats */}
            <div className="flex items-center justify-between text-xs text-slate-400 pt-2 flex-wrap gap-2">
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-blue-500 inline-block" /> Selected Entity
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 inline-block" /> Foreign Key Reference
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 inline-block" /> Decimal(18, 4) Verified
                </span>
              </div>
              <span className="font-mono text-[11px] text-slate-500">
                Displaying {filteredGraphNodes.length} nodes across 9 DDD Bounded Contexts
              </span>
            </div>
          </div>

          {/* Right Column: Node Constraint Details & Selected Entity Inspector */}
          <div className="xl:col-span-4 space-y-4">
            <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-4 shadow-xl">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-white font-mono uppercase">Node Constraints:</span>
                    <span className="px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 font-mono text-xs font-bold border border-blue-500/30">
                      {activeModel.name}
                    </span>
                  </div>
                  <span className="text-[11px] font-mono text-slate-400">TABLE: {activeModel.tableName}</span>
                </div>

                <button
                  onClick={() => setActiveTab('inspector')}
                  className="px-2.5 py-1 rounded-lg bg-slate-950 hover:bg-slate-800 text-slate-300 text-xs font-mono border border-slate-800 flex items-center gap-1 transition-all cursor-pointer"
                >
                  <span>Full View</span>
                  <ExternalLink className="w-3 h-3" />
                </button>
              </div>

              <p className="text-xs text-slate-400 leading-relaxed">{activeModel.description}</p>

              {/* Quick Field Constraint Breakdown */}
              <div className="space-y-2">
                <span className="text-[11px] font-mono font-bold text-slate-400 uppercase block">Key Fields & Types:</span>
                <div className="space-y-1.5 max-h-[260px] overflow-y-auto pr-1">
                  {activeModel.fields.map((f) => (
                    <div
                      key={f.name}
                      className="p-2 rounded-lg bg-slate-950 border border-slate-800/80 flex items-center justify-between text-xs font-mono"
                    >
                      <div className="flex items-center gap-1.5 truncate">
                        {f.isId ? (
                          <Key className="w-3 h-3 text-amber-400 shrink-0" />
                        ) : f.isRelation ? (
                          <GitBranch className="w-3 h-3 text-cyan-400 shrink-0" />
                        ) : (
                          <span className="w-1.5 h-1.5 rounded-full bg-slate-600 shrink-0" />
                        )}
                        <span className={f.isId ? 'text-amber-400 font-bold' : f.isRelation ? 'text-cyan-300' : 'text-slate-200'}>
                          {f.name}
                        </span>
                      </div>

                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded ${
                          f.dbType?.includes('Decimal')
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                            : 'text-slate-400'
                        }`}
                      >
                        {f.dbType || f.type}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Composite Query Indexes Box */}
              {activeModel.indexes && activeModel.indexes.length > 0 && (
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
                  <span className="text-[10px] font-mono text-slate-400 uppercase font-bold flex items-center gap-1">
                    <Zap className="w-3 h-3 text-blue-400" />
                    Query Indexes ({activeModel.indexes.length})
                  </span>
                  <div className="space-y-1 text-[11px] font-mono text-cyan-300">
                    {activeModel.indexes.map((idx, i) => (
                      <div key={i} className="truncate">{idx}</div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Quick Dialect SQL Preview Box */}
            <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-3 shadow-xl">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white font-mono flex items-center gap-1.5">
                  <Terminal className="w-3.5 h-3.5 text-emerald-400" />
                  Quick DDL Generation
                </span>
                <button
                  onClick={() => setIsSqlModalOpen(true)}
                  className="text-xs text-blue-400 hover:text-blue-300 font-mono flex items-center gap-1 cursor-pointer"
                >
                  <span>Open Modal</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
              <p className="text-xs text-slate-400">
                Generate production PostgreSQL or MySQL scripts with verified <code className="text-emerald-400">NUMERIC(18, 4)</code> types.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: FIELD & CONSTRAINT INSPECTOR */}
      {activeTab === 'inspector' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* Left Context Selector */}
          <div className="xl:col-span-4 space-y-4">
            <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-3 shadow-md">
              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-blue-400" />
                  Bounded Context
                </h3>
                <span className={`text-[10px] font-mono px-2 py-0.5 rounded-md ${activeContext.badgeColor}`}>
                  {activeContext.shortName}
                </span>
              </div>

              <select
                value={selectedContextId}
                onChange={(e) => {
                  setSelectedContextId(e.target.value);
                  const ctx = DDD_BOUNDED_CONTEXTS.find((c) => c.id === e.target.value);
                  if (ctx && ctx.models.length > 0) {
                    setSelectedModelName(ctx.models[0].name);
                  }
                }}
                className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-white focus:outline-none focus:border-blue-500 cursor-pointer"
              >
                {DDD_BOUNDED_CONTEXTS.map((ctx) => (
                  <option key={ctx.id} value={ctx.id}>
                    {ctx.name} ({ctx.models.length} tables)
                  </option>
                ))}
              </select>

              <div className="space-y-1.5 pt-2 max-h-[380px] overflow-y-auto pr-1">
                {activeContext.models.map((model) => {
                  const isSelected = selectedModelName === model.name;
                  return (
                    <button
                      key={model.name}
                      onClick={() => setSelectedModelName(model.name)}
                      className={`w-full p-3 rounded-xl border transition-all text-left flex items-center justify-between cursor-pointer ${
                        isSelected
                          ? 'bg-blue-950/70 border-blue-500 text-white shadow-md'
                          : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                      }`}
                    >
                      <div className="font-mono text-xs font-bold flex items-center gap-1.5 truncate">
                        <Table className="w-3 h-3 text-emerald-400 shrink-0" />
                        <span className={isSelected ? 'text-white' : 'text-slate-300'}>{model.name}</span>
                      </div>
                      <span className="text-[10px] font-mono text-slate-500">{model.fields.length} cols</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Detailed Table Inspector */}
          <div className="xl:col-span-8 p-6 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-4 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-800 gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-white font-mono flex items-center gap-1.5">
                    <span className="text-blue-400">model</span>
                    <span>{activeModel.name}</span>
                  </h3>
                  <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-mono text-[10px]">
                    TABLE: {activeModel.tableName}
                  </span>
                  {activeModel.isMultiTenant && (
                    <span className="px-2 py-0.5 rounded bg-purple-500/10 text-purple-400 border border-purple-500/30 font-mono text-[10px]">
                      TENANT PARTITIONED
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-400 mt-1">{activeModel.description}</p>
              </div>

              <div className="flex items-center gap-2 font-mono text-xs">
                <span className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-slate-400">
                  {activeModel.fields.length} Total Columns
                </span>
              </div>
            </div>

            {/* Table Column Definitions */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 bg-slate-950/60">
                    <th className="py-2.5 px-3">Column Name</th>
                    <th className="py-2.5 px-3">Prisma Type</th>
                    <th className="py-2.5 px-3">Database Type</th>
                    <th className="py-2.5 px-3">Constraints & FK</th>
                    <th className="py-2.5 px-3">Documentation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {filteredFields.map((field) => {
                    const isDecimal = field.dbType?.includes('Decimal') || field.type === 'Decimal';
                    const isPK = field.isId;
                    const isFK = field.isRelation;

                    return (
                      <tr key={field.name} className="hover:bg-slate-800/30 transition-colors">
                        <td className="py-2.5 px-3 font-bold">
                          <div className="flex items-center gap-1.5">
                            {isPK && <Key className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
                            {isFK && <GitBranch className="w-3.5 h-3.5 text-cyan-400 shrink-0" />}
                            <span className={isPK ? 'text-amber-400' : isFK ? 'text-cyan-300' : 'text-white'}>
                              {field.name}
                            </span>
                          </div>
                        </td>

                        <td className="py-2.5 px-3">
                          <span
                            className={`px-1.5 py-0.5 rounded text-[11px] ${
                              isDecimal
                                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                : field.type === 'String'
                                ? 'text-blue-400'
                                : field.type === 'Int'
                                ? 'text-purple-400'
                                : field.type === 'Boolean'
                                ? 'text-amber-400'
                                : 'text-slate-300'
                            }`}
                          >
                            {field.type}
                          </span>
                        </td>

                        <td className="py-2.5 px-3">
                          <span className="text-[11px] text-slate-400">
                            {field.dbType || (field.type === 'Int' ? 'INTEGER' : field.type === 'Boolean' ? 'BOOLEAN' : field.type)}
                          </span>
                        </td>

                        <td className="py-2.5 px-3 space-x-1">
                          {field.isId && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20 text-[10px]">
                              @id
                            </span>
                          )}
                          {field.isUnique && (
                            <span className="px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20 text-[10px]">
                              @unique
                            </span>
                          )}
                          {field.defaultValue && (
                            <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 text-[10px]">
                              def: {field.defaultValue}
                            </span>
                          )}
                          {field.isRelation && field.relationModel && (
                            <button
                              onClick={() => {
                                setSelectedModelName(field.relationModel!);
                                for (const ctx of DDD_BOUNDED_CONTEXTS) {
                                  if (ctx.models.some((m) => m.name === field.relationModel)) {
                                    setSelectedContextId(ctx.id);
                                    break;
                                  }
                                }
                              }}
                              className="px-1.5 py-0.5 rounded bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 text-[10px] hover:bg-cyan-500/20 cursor-pointer"
                            >
                              &rarr; {field.relationModel} ({field.relationType || 'N:1'})
                            </button>
                          )}
                        </td>

                        <td className="py-2.5 px-3 text-slate-400 font-sans text-xs">{field.description}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Indexes Box */}
            {activeModel.indexes && activeModel.indexes.length > 0 && (
              <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
                <div className="text-[11px] font-mono font-bold text-slate-400 flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5 text-blue-400" />
                  Composite Query Indexes:
                </div>
                <div className="space-y-1 pl-4 border-l-2 border-slate-800 font-mono text-[11px] text-cyan-300">
                  {activeModel.indexes.map((idx, i) => (
                    <div key={i}>{idx}</div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: ARCHITECTURAL HEALTH PANEL */}
      {activeTab === 'health_panel' && (
        <div className="p-6 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-6 shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-800 gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-white font-mono flex items-center gap-1.5">
                  <HeartPulse className="w-5 h-5 text-emerald-400" />
                  Enterprise Architectural Schema Health & Statutory Audit Check
                </h3>
                <span className="px-2.5 py-0.5 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-xs font-mono font-bold">
                  SCORE: {healthReport.overallScore}/100
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Automated static analysis detecting floating-point currency drift, unindexed tenant foreign keys, missing primary keys, and circular graph dependencies.
              </p>
            </div>

            <div className="flex items-center gap-2 font-mono text-xs">
              <span className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-300">
                Audited: {healthReport.totalAuditedModels} Tables / {healthReport.totalAuditedFields} Columns
              </span>
            </div>
          </div>

          {/* Health Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between shadow-md">
              <div>
                <span className="text-[10px] font-mono text-slate-400 uppercase block">Overall Health</span>
                <span className="text-lg font-bold font-mono text-emerald-400">{healthReport.status}</span>
              </div>
              <ShieldCheck className="w-6 h-6 text-emerald-400 opacity-80" />
            </div>

            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between shadow-md">
              <div>
                <span className="text-[10px] font-mono text-slate-400 uppercase block">Critical Risks</span>
                <span className="text-lg font-bold font-mono text-red-400">{healthReport.criticalCount}</span>
              </div>
              <AlertTriangle className="w-6 h-6 text-red-400 opacity-80" />
            </div>

            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between shadow-md">
              <div>
                <span className="text-[10px] font-mono text-slate-400 uppercase block">Optimization Warnings</span>
                <span className="text-lg font-bold font-mono text-amber-400">{healthReport.warningCount}</span>
              </div>
              <Activity className="w-6 h-6 text-amber-400 opacity-80" />
            </div>

            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between shadow-md">
              <div>
                <span className="text-[10px] font-mono text-slate-400 uppercase block">Passing Invariants</span>
                <span className="text-lg font-bold font-mono text-blue-400">{healthReport.passCount} Core Invariants</span>
              </div>
              <CheckCircle2 className="w-6 h-6 text-blue-400 opacity-80" />
            </div>
          </div>

          {/* Passed Invariants List */}
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5">
            <span className="text-xs font-bold font-mono text-slate-300 uppercase flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              Verified Enterprise Sovereign Invariants:
            </span>
            <div className="space-y-1.5 text-xs text-slate-300">
              {healthReport.passedChecksSummary.map((chk, i) => (
                <div key={i} className="flex items-center gap-2 p-2 rounded-lg bg-slate-900/60 border border-slate-800/60">
                  <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>{chk}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Discovered Issues or Recommendations */}
          {healthReport.issues.length > 0 && (
            <div className="space-y-3">
              <span className="text-xs font-bold font-mono text-slate-300 uppercase flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-400" />
                Audit Observations & Recommendations:
              </span>
              <div className="space-y-2.5">
                {healthReport.issues.map((issue) => (
                  <div
                    key={issue.id}
                    className={`p-4 rounded-xl border space-y-1.5 ${
                      issue.severity === 'CRITICAL'
                        ? 'bg-red-950/30 border-red-500/40 text-red-200'
                        : 'bg-amber-950/30 border-amber-500/40 text-amber-200'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-mono font-bold">
                      <span className="flex items-center gap-1.5">
                        <span className={`px-2 py-0.5 rounded text-[10px] ${
                          issue.severity === 'CRITICAL' ? 'bg-red-500/20 text-red-400' : 'bg-amber-500/20 text-amber-400'
                        }`}>
                          {issue.severity}
                        </span>
                        <span>{issue.title}</span>
                      </span>
                      <span className="text-slate-400">Model: {issue.modelName}</span>
                    </div>
                    <p className="text-xs text-slate-300">{issue.description}</p>
                    <div className="p-2 rounded bg-slate-950 border border-slate-800 text-[11px] font-mono text-emerald-300">
                      Recommendation: {issue.recommendation}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: VERSION HISTORY & DIFF */}
      {activeTab === 'version_diff' && (
        <div className="p-6 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-6 shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-800 gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-white font-mono flex items-center gap-1.5">
                  <History className="w-5 h-5 text-purple-400" />
                  Database Schema Version History & Migration Audit Diff
                </h3>
                <span className="px-2.5 py-0.5 rounded-md bg-purple-500/10 text-purple-400 border border-purple-500/30 text-xs font-mono font-bold">
                  SOVEREIGN v2026.8 vs {activeSnapshot.version}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Visualizing statutory ledger enhancements, floating-point to DECIMAL(18, 4) precision migrations, and multi-tenant partition key enforcement.
              </p>
            </div>

            {/* Version Snapshot Selector */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono text-slate-400">Compare with:</span>
              <select
                value={selectedHistoricalVersion}
                onChange={(e) => setSelectedHistoricalVersion(e.target.value)}
                className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-purple-300 focus:outline-none focus:border-purple-500 cursor-pointer"
              >
                <option value="v2025_4_legacy">v2025.4 (Legacy Monolith Foundation)</option>
                <option value="v2026_1_pre_decimal">v2026.1 (Pre-Decimal Contexts)</option>
              </select>
            </div>
          </div>

          {/* Version Snapshot Meta Card */}
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-purple-400 font-bold">Historical Snapshot: {activeSnapshot.version} — {activeSnapshot.codename}</span>
              <span className="text-slate-500">Released: {activeSnapshot.releaseDate}</span>
            </div>
            <p className="text-xs text-slate-400">{activeSnapshot.description}</p>
          </div>

          {/* Diff Cards */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-purple-400" />
              Architectural Enhancements in Current Release ({activeSnapshot.changesAgainstCurrent.length} Key Migrations)
            </h4>

            <div className="space-y-3">
              {activeSnapshot.changesAgainstCurrent.map((change) => (
                <div key={change.id} className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5">
                  <div className="flex items-center justify-between flex-wrap gap-2 text-xs font-mono">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-purple-500/10 text-purple-400 border border-purple-500/30 text-[10px] font-bold">
                        {change.type}
                      </span>
                      <strong className="text-white text-sm">{change.title}</strong>
                    </div>
                    <span className="text-slate-400">Context: {change.context}</span>
                  </div>

                  <p className="text-xs text-slate-300">{change.description}</p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs font-mono">
                    <div className="p-2.5 rounded-lg bg-red-950/20 border border-red-500/30 text-red-300 space-y-1">
                      <span className="text-[10px] text-red-400 font-bold block uppercase">Previous State ({activeSnapshot.version}):</span>
                      <div>{change.previousState || 'N/A'}</div>
                    </div>

                    <div className="p-2.5 rounded-lg bg-emerald-950/20 border border-emerald-500/30 text-emerald-300 space-y-1">
                      <span className="text-[10px] text-emerald-400 font-bold block uppercase">Active Production (v2026.8):</span>
                      <div>{change.currentState}</div>
                    </div>
                  </div>

                  <div className="p-2 rounded bg-slate-900 border border-slate-800 text-[11px] font-mono text-cyan-300">
                    <strong>Statutory CA Significance:</strong> {change.caAuditSignificance}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: JSON SCHEMA EXPORT SPEC */}
      {activeTab === 'json_schema' && (
        <div className="p-6 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-4 shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-800 gap-3">
            <div>
              <h3 className="text-sm font-bold text-white font-mono flex items-center gap-1.5">
                <FileCode className="w-4 h-4 text-amber-400" />
                Active Schema JSON Schema Specification (Draft-07 / OpenAPI Standard)
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Machine-readable JSON schema export ready for client-side validators (Ajv, Zod) or automated OpenAPI documentation generators.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => handleCopyCode(generatedJsonSchemaCode)}
                className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-slate-300 hover:text-white hover:border-slate-700 flex items-center gap-1.5 transition-all cursor-pointer"
              >
                {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-slate-400" />}
                {copiedCode ? 'Copied!' : 'Copy JSON Schema'}
              </button>

              <button
                onClick={handleExportJsonSchema}
                className="px-3 py-1.5 rounded-xl bg-amber-600/20 hover:bg-amber-600/30 text-amber-300 border border-amber-500/40 text-xs font-mono flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-amber-400" />
                <span>Download .json</span>
              </button>
            </div>
          </div>

          <pre className="p-4 rounded-xl bg-slate-950 border border-slate-800/90 font-mono text-xs text-amber-300 overflow-x-auto leading-relaxed max-h-[500px] shadow-inner">
            {generatedJsonSchemaCode}
          </pre>
        </div>
      )}

      {/* TAB 6: MERMAID.JS CODE */}
      {activeTab === 'mermaid_code' && (
        <div className="p-6 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-4 shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-800 gap-3">
            <div>
              <h3 className="text-sm font-bold text-white font-mono flex items-center gap-1.5">
                <GitBranch className="w-4 h-4 text-cyan-400" />
                Mermaid.js Entity-Relationship (ER) Definition
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Standard Mermaid ER schema syntax ready for visual rendering, markdown documentation, or Mermaid Live Editor.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => handleCopyCode(generatedMermaidCode)}
                className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-slate-300 hover:text-white hover:border-slate-700 flex items-center gap-1.5 transition-all cursor-pointer"
              >
                {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-slate-400" />}
                {copiedCode ? 'Copied!' : 'Copy Mermaid Script'}
              </button>

              <button
                onClick={handleExportMermaidDiagram}
                className="px-3 py-1.5 rounded-xl bg-cyan-600/20 hover:bg-cyan-600/30 text-cyan-300 border border-cyan-500/40 text-xs font-mono flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-cyan-400" />
                <span>Download .mmd</span>
              </button>
            </div>
          </div>

          <pre className="p-4 rounded-xl bg-slate-950 border border-slate-800/90 font-mono text-xs text-cyan-300 overflow-x-auto leading-relaxed max-h-[480px] shadow-inner">
            {generatedMermaidCode}
          </pre>
        </div>
      )}

      {/* RAW SQL PREVIEW MODAL (PostgreSQL & MySQL Dialect Toggle) */}
      {isSqlModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-4xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-blue-500/10 text-blue-400 border border-blue-500/20">
                  <Terminal className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white font-mono flex items-center gap-2">
                    Raw SQL Migration Script Preview
                  </h3>
                  <span className="text-xs text-slate-400">All 22 Domain Tables with Exact DECIMAL(18, 4) Precision</span>
                </div>
              </div>

              {/* Dialect Switcher */}
              <div className="flex items-center gap-2">
                <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800 font-mono text-xs">
                  <button
                    onClick={() => setSqlDialect('postgres')}
                    className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                      sqlDialect === 'postgres'
                        ? 'bg-blue-600 text-white font-bold shadow'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    PostgreSQL 14+
                  </button>
                  <button
                    onClick={() => setSqlDialect('mysql')}
                    className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                      sqlDialect === 'mysql'
                        ? 'bg-emerald-600 text-white font-bold shadow'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    MySQL 8.0+
                  </button>
                </div>

                <button
                  onClick={() => setIsSqlModalOpen(false)}
                  className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-all cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Body: Code Display */}
            <div className="p-4 overflow-y-auto flex-1 bg-slate-950">
              <pre className="font-mono text-xs text-cyan-300 leading-relaxed overflow-x-auto p-4 rounded-xl bg-slate-900 border border-slate-800">
                {generatedModalSql}
              </pre>
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-800 bg-slate-950/60 flex items-center justify-between flex-wrap gap-2">
              <div className="text-xs font-mono text-slate-400">
                Dialect: <strong className="text-white">{sqlDialect.toUpperCase()}</strong> | 22 Models | Composite Indexes
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleCopyCode(generatedModalSql)}
                  className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-xs flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedCode ? 'Copied!' : 'Copy Script'}
                </button>

                <button
                  onClick={() => {
                    if (sqlDialect === 'postgres') handleExportSqlMigration();
                    else handleExportMysqlMigration();
                  }}
                  className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-mono text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-md"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download {sqlDialect.toUpperCase()} Migration</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
