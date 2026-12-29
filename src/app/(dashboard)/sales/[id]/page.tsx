"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Printer,
  Download,
  Wallet,
  RotateCcw,
} from "lucide-react";
import { toast } from "sonner";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { Card, CardContent, Badge } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { PageHeader, LoadingState } from "@/components/shared/page-helpers";
import { amountToWordsINR, formatINR } from "@/lib/calculations/money";
import { format } from "date-fns";

export default function SaleDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [sale, setSale] = useState<any>(null);
  const [settings, setSettings] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [pmtOpen, setPmtOpen] = useState(false);
  const [pmtAmount, setPmtAmount] = useState("");
  const [pmtMethod, setPmtMethod] = useState("UPI");
  const [pmtRef, setPmtRef] = useState("");

  const [retOpen, setRetOpen] = useState(false);
  const [retQty, setRetQty] = useState<Record<string, number>>({});
  const [retReason, setRetReason] = useState("Customer return");

  async function load() {
    setLoading(true);
    try {
      const res = await fetch(`/api/sales/${id}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setSale(data.item);
      setSettings(data.settings);
      setPmtAmount(String(data.item?.dueAmount || ""));
    } catch (err: any) {
      toast.error(err.message || "Failed to load invoice");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [id]);

  async function handleFinalize() {
    setBusy(true);
    try {
      const res = await fetch(`/api/sales/${id}/finalize`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      toast.success("Sale finalized! Stock deducted & GST Invoice issued.");
      load();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handlePayment(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          partyType: "CUSTOMER",
          partyId: sale.customerId._id,
          referenceType: "SALE",
          referenceId: sale._id,
          amount: Number(pmtAmount),
          method: pmtMethod,
          transactionRef: pmtRef,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      toast.success(`Payment receipt ${data.item.receiptNumber} recorded!`);
      setPmtOpen(false);
      load();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleReturn(e: React.FormEvent) {
    e.preventDefault();
    const items = Object.entries(retQty)
      .filter(([, q]) => q > 0)
      .map(([productId, quantity]) => ({ productId, quantity }));
    if (items.length === 0) {
      toast.error("Enter return quantity for at least one item");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch(`/api/sales/${id}/return`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items, reason: retReason }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      toast.success(`Sales return ${data.item.returnNumber} approved & stock restored!`);
      setRetOpen(false);
      load();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  function handleDownloadPDF() {
    if (!sale) return;
    const doc = new jsPDF();
    const bName = settings?.businessName || "Shree Wholesale Distributors";
    doc.setFontSize(16);
    doc.text(bName, 14, 18);
    doc.setFontSize(9);
    doc.text(
      `${settings?.address || ""} ${settings?.city || ""} ${settings?.state || ""}`,
      14,
      24
    );
    doc.text(`GSTIN: ${settings?.gstin || "—"} | Phone: ${settings?.phone || "—"}`, 14, 29);

    doc.setFontSize(13);
    doc.text("TAX INVOICE", 155, 18);
    doc.setFontSize(9);
    doc.text(`Invoice #: ${sale.invoiceNumber}`, 155, 24);
    doc.text(`Date: ${format(new Date(sale.invoiceDate), "dd MMM yyyy")}`, 155, 29);

    doc.text("Bill To:", 14, 42);
    doc.setFont("helvetica", "bold");
    doc.text(sale.customerId?.shopName || sale.customerId?.name || "", 14, 47);
    doc.setFont("helvetica", "normal");
    doc.text(
      `Phone: ${sale.customerId?.phone || "—"} | GSTIN: ${sale.customerId?.gstin || "—"}`,
      14,
      52
    );

    autoTable(doc, {
      startY: 60,
      head: [["Product", "HSN", "Qty", "Rate", "Taxable", "GST/Cess", "Total"]],
      body: sale.items.map((i: any) => [
        i.productName,
        i.hsnCode || "—",
        `${i.quantity} ${i.unit}`,
        i.rate.toFixed(2),
        i.taxableAmount.toFixed(2),
        i.taxAmount.toFixed(2),
        i.total.toFixed(2),
      ]),
    });

    const finalY = (doc as any).lastAutoTable?.finalY || 110;
    doc.setFontSize(10);
    doc.text(`Grand Total: INR ${sale.grandTotal.toFixed(2)}`, 140, finalY + 10);
    doc.text(`Paid: INR ${sale.paidAmount.toFixed(2)}`, 140, finalY + 16);
    doc.text(`Due Balance: INR ${sale.dueAmount.toFixed(2)}`, 140, finalY + 22);
    doc.setFontSize(8);
    doc.text(`Amount in Words: ${amountToWordsINR(sale.grandTotal)}`, 14, finalY + 34);
    doc.save(`${sale.invoiceNumber}.pdf`);
  }

  if (loading) return <LoadingState />;
  if (!sale) return <div className="text-sm text-slate-500">Invoice not found.</div>;

  return (
    <div className="space-y-4">
      <PageHeader
        title={`Invoice ${sale.invoiceNumber}`}
        description={`Customer: ${sale.customerId?.shopName || "—"} • ${format(
          new Date(sale.invoiceDate),
          "dd MMM yyyy"
        )}`}
        actions={
          <div className="flex flex-wrap gap-2 no-print">
            <Link href="/sales">
              <Button variant="outline" size="sm">
                <ArrowLeft className="h-4 w-4" /> Back
              </Button>
            </Link>
            {sale.status === "DRAFT" && (
              <Button variant="primary" size="sm" onClick={handleFinalize} disabled={busy}>
                <CheckCircle2 className="h-4 w-4" />
                {busy ? "Finalizing..." : "Finalize & Issue Invoice"}
              </Button>
            )}
            {sale.status === "FINALIZED" && sale.dueAmount > 0 && (
              <Button variant="primary" size="sm" onClick={() => setPmtOpen(true)}>
                <Wallet className="h-4 w-4" /> Record Payment
              </Button>
            )}
            {sale.status === "FINALIZED" && (
              <Button variant="outline" size="sm" onClick={() => setRetOpen(true)}>
                <RotateCcw className="h-4 w-4" /> Sales Return
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={handleDownloadPDF}>
              <Download className="h-4 w-4" /> PDF
            </Button>
            <Button variant="outline" size="sm" onClick={() => window.print()}>
              <Printer className="h-4 w-4" /> Print
            </Button>
          </div>
        }
      />

      {/* GST Tax Invoice Preview */}
      <Card className="print-area">
        <CardContent className="p-8 space-y-6">
          <div className="flex flex-col sm:flex-row justify-between gap-4 border-b border-slate-200 pb-5">
            <div>
              <h2 className="text-xl font-bold text-[#0b1628]">
                {settings?.businessName || "Shree Wholesale Distributors"}
              </h2>
              <p className="text-xs text-slate-600 mt-1">
                {settings?.address}, {settings?.city}, {settings?.state} {settings?.pincode}
              </p>
              <p className="text-xs text-slate-600">
                Phone: {settings?.phone} • Email: {settings?.email}
              </p>
              <p className="text-xs font-semibold text-slate-800 mt-1">
                GSTIN: {settings?.gstin || "—"}
              </p>
            </div>
            <div className="sm:text-right space-y-1">
              <div className="text-sm font-bold uppercase tracking-wider text-blue-700">
                Tax Invoice
              </div>
              <div className="text-base font-semibold">{sale.invoiceNumber}</div>
              <div className="text-xs text-slate-500">
                Date: {format(new Date(sale.invoiceDate), "dd MMM yyyy")}
              </div>
              <div className="pt-1 flex sm:justify-end gap-1.5">
                <Badge variant={sale.status === "FINALIZED" ? "success" : "warning"}>
                  {sale.status}
                </Badge>
                <Badge variant={sale.paymentStatus === "PAID" ? "success" : "info"}>
                  {sale.paymentStatus}
                </Badge>
              </div>
            </div>
          </div>

          {/* Buyer */}
          <div className="grid sm:grid-cols-2 gap-4 text-xs">
            <div className="rounded-lg bg-slate-50 p-3.5 border border-slate-100">
              <div className="text-[10px] uppercase font-semibold text-slate-400 mb-1">
                Bill To
              </div>
              <div className="font-semibold text-slate-900 text-sm">
                {sale.customerId?.shopName}
              </div>
              <div className="text-slate-600">{sale.customerId?.name}</div>
              <div className="text-slate-600">{sale.customerId?.billingAddress}</div>
              <div className="text-slate-600">Phone: {sale.customerId?.phone}</div>
              {sale.customerId?.gstin && (
                <div className="font-medium text-slate-800 mt-0.5">
                  GSTIN: {sale.customerId.gstin}
                </div>
              )}
            </div>
          </div>

          {/* Items table */}
          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-[11px] uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-3 py-2.5 text-left">Item</th>
                  <th className="px-2 py-2.5 text-left">HSN</th>
                  <th className="px-2 py-2.5 text-right">Qty</th>
                  <th className="px-2 py-2.5 text-right">Rate</th>
                  <th className="px-2 py-2.5 text-right">Disc</th>
                  <th className="px-2 py-2.5 text-right">Taxable</th>
                  <th className="px-2 py-2.5 text-right">GST/Cess</th>
                  <th className="px-3 py-2.5 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sale.items.map((item: any, idx: number) => (
                  <tr key={idx}>
                    <td className="px-3 py-2.5">
                      <div className="font-medium text-slate-900">{item.productName}</div>
                      <div className="text-[10px] text-slate-500">{item.sku}</div>
                    </td>
                    <td className="px-2 py-2.5 text-slate-600">{item.hsnCode || "—"}</td>
                    <td className="px-2 py-2.5 text-right tabular-nums">
                      {item.quantity} {item.unit}
                    </td>
                    <td className="px-2 py-2.5 text-right tabular-nums">
                      {formatINR(item.rate)}
                    </td>
                    <td className="px-2 py-2.5 text-right tabular-nums">
                      {formatINR(item.discountAmount)}
                    </td>
                    <td className="px-2 py-2.5 text-right tabular-nums">
                      {formatINR(item.taxableAmount)}
                    </td>
                    <td className="px-2 py-2.5 text-right tabular-nums">
                      {formatINR(item.taxAmount)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-semibold tabular-nums">
                      {formatINR(item.total)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals */}
          <div className="flex flex-col sm:flex-row justify-between gap-6 pt-2">
            <div className="text-xs text-slate-600 max-w-md space-y-2">
              <div>
                <span className="font-semibold text-slate-800">Amount in Words: </span>
                {amountToWordsINR(sale.grandTotal)}
              </div>
              {settings?.invoiceTerms && (
                <div className="pt-2 text-[11px] whitespace-pre-line text-slate-500">
                  <div className="font-semibold text-slate-700 mb-0.5">Terms &amp; Conditions</div>
                  {settings.invoiceTerms}
                </div>
              )}
            </div>

            <div className="w-full sm:w-72 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Taxable Value</span>
                <span className="tabular-nums">{formatINR(sale.taxableTotal)}</span>
              </div>
              {sale.isInterState ? (
                <div className="flex justify-between">
                  <span className="text-slate-500">IGST</span>
                  <span className="tabular-nums">{formatINR(sale.igstTotal)}</span>
                </div>
              ) : (
                <>
                  <div className="flex justify-between">
                    <span className="text-slate-500">CGST</span>
                    <span className="tabular-nums">{formatINR(sale.cgstTotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">SGST</span>
                    <span className="tabular-nums">{formatINR(sale.sgstTotal)}</span>
                  </div>
                </>
              )}
              {sale.cessTotal > 0 && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Compensation Cess</span>
                  <span className="tabular-nums">{formatINR(sale.cessTotal)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-bold border-t border-slate-300 pt-2">
                <span>Grand Total</span>
                <span className="tabular-nums">{formatINR(sale.grandTotal)}</span>
              </div>
              <div className="flex justify-between text-emerald-700 font-medium">
                <span>Paid Amount</span>
                <span className="tabular-nums">{formatINR(sale.paidAmount)}</span>
              </div>
              <div className="flex justify-between text-amber-700 font-semibold">
                <span>Balance Due</span>
                <span className="tabular-nums">{formatINR(sale.dueAmount)}</span>
              </div>
            </div>
          </div>

          <div className="pt-8 flex justify-end">
            <div className="text-center border-t border-slate-300 pt-2 px-8 text-xs text-slate-600">
              Authorized Signatory
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Record Payment Modal */}
      <Modal open={pmtOpen} onClose={() => setPmtOpen(false)} title="Record Customer Payment">
        <form onSubmit={handlePayment} className="space-y-4">
          <div>
            <Label>Amount (INR) *</Label>
            <Input
              type="number"
              step="0.01"
              min="0.01"
              max={sale.dueAmount}
              required
              value={pmtAmount}
              onChange={(e) => setPmtAmount(e.target.value)}
            />
          </div>
          <div>
            <Label>Payment Method</Label>
            <Select value={pmtMethod} onChange={(e) => setPmtMethod(e.target.value)}>
              <option value="CASH">Cash</option>
              <option value="UPI">UPI</option>
              <option value="BANK_TRANSFER">Bank Transfer</option>
              <option value="CHEQUE">Cheque</option>
            </Select>
          </div>
          <div>
            <Label>Reference / UTR / Cheque #</Label>
            <Input value={pmtRef} onChange={(e) => setPmtRef(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setPmtOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={busy}>
              {busy ? "Recording..." : "Save Payment"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Sales Return Modal */}
      <Modal open={retOpen} onClose={() => setRetOpen(false)} title="Process Sales Return">
        <form onSubmit={handleReturn} className="space-y-4">
          {sale.items.map((item: any) => (
            <div key={item.productId} className="flex items-center justify-between gap-3 text-xs">
              <div>
                <div className="font-medium">{item.productName}</div>
                <div className="text-slate-500">Sold: {item.quantity}</div>
              </div>
              <Input
                type="number"
                min="0"
                max={item.quantity}
                className="w-24"
                placeholder="0"
                value={retQty[item.productId] || ""}
                onChange={(e) =>
                  setRetQty({ ...retQty, [item.productId]: Number(e.target.value) })
                }
              />
            </div>
          ))}
          <div>
            <Label>Reason</Label>
            <Input value={retReason} onChange={(e) => setRetReason(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setRetOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="danger" disabled={busy}>
              {busy ? "Processing..." : "Approve Return & Restore Stock"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
