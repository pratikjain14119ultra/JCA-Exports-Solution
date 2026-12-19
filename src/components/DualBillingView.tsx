// GlobalTradeOS - BillingContext
// Synchronized Dual-Billing Engine (Same Invoice Number for Domestic Tax Invoice & Commercial Export Invoice)
// Manual FX Overrides, Post-Shipment Deductions & WhatsApp Cloud Dispatch

import React, { useState, useEffect } from 'react';
import {
  Receipt,
  FileText,
  DollarSign,
  TrendingUp,
  MessageSquare,
  Truck,
  CheckCircle2,
  Sliders,
  Send,
  Building,
} from 'lucide-react';
import { SynchronizedDualInvoiceData } from '../types';

export const DualBillingView: React.FC = () => {
  const [invoices, setInvoices] = useState<SynchronizedDualInvoiceData[]>([]);
  const [selectedInvoice, setSelectedInvoice] = useState<SynchronizedDualInvoiceData | null>(null);
  const [phoneForWhatsApp, setPhoneForWhatsApp] = useState('+971501234567');
  const [dispatchStatus, setDispatchStatus] = useState<string | null>(null);
  const [isDispatching, setIsDispatching] = useState(false);

  const fetchDualInvoices = async () => {
    try {
      const res = await fetch('/api/billing/dual-invoices');
      const data = await res.json();
      if (Array.isArray(data)) {
        setInvoices(data);
        if (data.length > 0 && !selectedInvoice) {
          setSelectedInvoice(data[0]);
        }
      }
    } catch (err) {
      console.error('Failed to load dual invoices:', err);
    }
  };

  useEffect(() => {
    fetchDualInvoices();
  }, []);

  const handleWhatsAppDispatch = async () => {
    if (!selectedInvoice) return;
    setIsDispatching(true);
    try {
      const res = await fetch('/api/billing/dispatch-whatsapp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          invoiceId: selectedInvoice.id,
          phone: phoneForWhatsApp,
        }),
      });
      const data = await res.json();
      setDispatchStatus(`Dispatched successfully to ${phoneForWhatsApp} with e-Way Bill ${selectedInvoice.eWayBillNumber}`);
    } catch (err) {
      console.error('Failed to dispatch WhatsApp:', err);
    } finally {
      setIsDispatching(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-slate-900/60 p-5 rounded-2xl border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20">
            <Receipt className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white tracking-wide">
              Synchronized Dual-Billing Hub & Realized Bank Flow
            </h2>
            <p className="text-xs text-slate-400">
              Synchronized 1:1 matching of Domestic Tax Invoice (INR) with Commercial Export Invoice (USD) under identical invoice numbering
            </p>
          </div>
        </div>
      </div>

      {/* Main Grid: Invoices List (4 Cols) + Dual View & WhatsApp Dispatch (8 Cols) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left Column: Dual Invoices List */}
        <div className="xl:col-span-4 space-y-3">
          <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center justify-between">
            <span>Synchronized Invoices</span>
            <span className="text-[11px] font-mono text-slate-400">{invoices.length} Invoices</span>
          </h3>

          <div className="space-y-2.5 max-h-[600px] overflow-y-auto pr-1">
            {invoices.map((inv) => {
              const isSelected = selectedInvoice?.id === inv.id;
              return (
                <div
                  key={inv.id}
                  id={`dual-invoice-${inv.id}`}
                  onClick={() => setSelectedInvoice(inv)}
                  className={`p-4 rounded-xl border transition-all cursor-pointer space-y-2 ${
                    isSelected
                      ? 'bg-blue-950/60 border-blue-500 ring-1 ring-blue-500 shadow-lg'
                      : 'bg-slate-900/80 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <span className="font-mono text-xs font-bold text-slate-100">{inv.sharedInvoiceNumber}</span>
                    <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                      PI: {inv.piNumber}
                    </span>
                  </div>

                  <div className="text-xs font-semibold text-slate-300 line-clamp-1">{inv.buyerName}</div>

                  <div className="grid grid-cols-2 gap-2 text-[11px] font-mono pt-1 border-t border-slate-800/60 text-slate-400">
                    <div>
                      USD Export: <span className="text-white font-bold">${inv.exportInvoiceTotalUsd.toLocaleString()}</span>
                    </div>
                    <div>
                      INR Tax: <span className="text-white font-bold">₹{inv.domesticTaxInvoiceTotalInr.toLocaleString()}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Side-by-Side Dual Invoice Viewer & Dispatch */}
        <div className="xl:col-span-8 space-y-4">
          {selectedInvoice ? (
            <div className="p-6 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-5 shadow-2xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-white font-mono">{selectedInvoice.sharedInvoiceNumber}</h3>
                    <span className="text-xs text-slate-400 font-mono">({selectedInvoice.invoiceDate})</span>
                  </div>
                  <div className="text-xs text-slate-400 pt-0.5">
                    Buyer: <span className="text-slate-200 font-semibold">{selectedInvoice.buyerName}</span> ({selectedInvoice.buyerCountry})
                  </div>
                </div>

                <div className="flex items-center gap-2 text-xs font-mono">
                  <span className="px-2.5 py-1 rounded bg-slate-950 border border-slate-800 text-slate-300">
                    FX Realized: <span className="text-emerald-400 font-bold">{selectedInvoice.negotiatedFxRate} INR/USD</span>
                  </span>
                </div>
              </div>

              {/* Side-by-Side Dual Documents Preview */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* 1. Commercial Export Invoice (USD) */}
                <div className="p-4 rounded-xl bg-slate-950 border border-blue-500/30 space-y-3">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-bold text-blue-400 flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5" />
                      <span>Commercial Export Invoice</span>
                    </span>
                    <span className="font-mono text-[10px] bg-blue-500/10 text-blue-300 px-2 py-0.5 rounded">
                      USD / CUSTOMS
                    </span>
                  </div>

                  <div className="space-y-1.5 font-mono text-xs text-slate-300">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Invoice Number:</span>
                      <span className="text-white font-bold">{selectedInvoice.sharedInvoiceNumber}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">FOB/CIF Export Total:</span>
                      <span className="text-emerald-400 font-bold">${selectedInvoice.exportInvoiceTotalUsd.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Negotiated Rate:</span>
                      <span>₹{selectedInvoice.negotiatedFxRate}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">FX Differential Gain:</span>
                      <span className="text-emerald-400 font-bold">+${selectedInvoice.fxGainLossUsd}</span>
                    </div>
                  </div>
                </div>

                {/* 2. Domestic GST Tax Invoice (INR) */}
                <div className="p-4 rounded-xl bg-slate-950 border border-emerald-500/30 space-y-3">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-bold text-emerald-400 flex items-center gap-1.5">
                      <Receipt className="w-3.5 h-3.5" />
                      <span>Domestic GST Tax Invoice</span>
                    </span>
                    <span className="font-mono text-[10px] bg-emerald-500/10 text-emerald-300 px-2 py-0.5 rounded">
                      INR / GST PORTAL
                    </span>
                  </div>

                  <div className="space-y-1.5 font-mono text-xs text-slate-300">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Invoice Number:</span>
                      <span className="text-white font-bold">{selectedInvoice.sharedInvoiceNumber}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Taxable INR:</span>
                      <span>₹{selectedInvoice.taxableValueInr.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">IGST (18% LUT tracking):</span>
                      <span className="text-blue-400">₹{selectedInvoice.igstAmountInr.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Total Domestic Value:</span>
                      <span className="text-emerald-400 font-bold">₹{selectedInvoice.domesticTaxInvoiceTotalInr.toLocaleString()}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Net Bank Realization & Deductions Waterfall */}
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2 text-xs font-mono">
                <div className="text-slate-300 font-bold flex items-center gap-2 mb-2">
                  <TrendingUp className="w-4 h-4 text-emerald-400" />
                  <span>Post-Shipment Net Bank Realization (e-BRC Reconciliation):</span>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-[11px] text-slate-400">
                  <div>Gross Export: <span className="text-white font-bold">${selectedInvoice.exportInvoiceTotalUsd}</span></div>
                  <div>SWIFT Wire Fee: <span className="text-rose-400">-${selectedInvoice.swiftFeeDeductedUsd}</span></div>
                  <div>Intermediary Fee: <span className="text-rose-400">-${selectedInvoice.intermediaryFeeDeductedUsd}</span></div>
                  <div>Agent Brokerage: <span className="text-rose-400">-${selectedInvoice.brokerageDeductedUsd}</span></div>
                </div>
                <div className="pt-2 border-t border-slate-800 flex justify-between items-center text-sm font-bold">
                  <span className="text-slate-200">Net Realized into Bank:</span>
                  <span className="text-emerald-400">${selectedInvoice.netBankRealizationUsd.toLocaleString()} USD</span>
                </div>
              </div>

              {/* e-Way Bill & WhatsApp Dispatch Action */}
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-xs font-bold text-white flex items-center gap-2">
                    <Truck className="w-4 h-4 text-blue-400" />
                    <span>e-Way Bill: {selectedInvoice.eWayBillNumber}</span>
                  </div>
                  <div className="text-[11px] text-slate-400 font-mono">
                    Vehicle: {selectedInvoice.vehicleNumber} | Transporter: {selectedInvoice.transporterId}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={phoneForWhatsApp}
                    onChange={(e) => setPhoneForWhatsApp(e.target.value)}
                    placeholder="+971501234567"
                    className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 font-mono text-xs"
                  />
                  <button
                    onClick={handleWhatsAppDispatch}
                    disabled={isDispatching}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md shadow-emerald-600/30 cursor-pointer transition-all"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{isDispatching ? 'Sending...' : 'Dispatch WhatsApp'}</span>
                  </button>
                </div>
              </div>

              {dispatchStatus && (
                <div className="p-3 rounded-xl bg-emerald-950/40 border border-emerald-500/40 text-emerald-300 text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>{dispatchStatus}</span>
                </div>
              )}
            </div>
          ) : (
            <div className="p-12 text-center text-slate-500 bg-slate-900/40 rounded-2xl border border-slate-800">
              Select an invoice from the left to view Synchronized Dual-Billing details.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
