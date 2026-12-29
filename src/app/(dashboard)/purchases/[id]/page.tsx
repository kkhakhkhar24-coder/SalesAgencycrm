"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Printer, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle, Badge } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { PageHeader, LoadingState, TableShell } from "@/components/shared/page-helpers";
import { formatINR } from "@/lib/calculations/money";
import { format } from "date-fns";

export default function PurchaseDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [po, setPo] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [retOpen, setRetOpen] = useState(false);
  const [retQty, setRetQty] = useState<Record<string, number>>({});
  const [retReason, setRetReason] = useState("Damaged / returned to supplier");

  async function load() {
    setLoading(true);
    try {
      const res = await fetch(`/api/purchases/${id}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setPo(data.item);
    } catch (err: any) {
      toast.error(err.message || "Failed to load purchase");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [id]);

  async function handleReceive() {
    setBusy(true);
    try {
      const res = await fetch(`/api/purchases/${id}/receive`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      toast.success("Stock received and supplier payable updated!");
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
      const res = await fetch(`/api/purchases/${id}/return`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items, reason: retReason }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      toast.success(`Purchase return ${data.item.returnNumber} processed`);
      setRetOpen(false);
      load();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <LoadingState />;
  if (!po) return <div className="text-sm text-slate-500">Purchase not found.</div>;

  return (
    <div className="space-y-4">
      <PageHeader
        title={`Purchase ${po.purchaseNumber}`}
        description={`Supplier: ${po.supplierId?.companyName || "—"} • ${format(
          new Date(po.purchaseDate),
          "dd MMM yyyy"
        )}`}
        actions={
          <div className="flex gap-2 no-print">
            <Link href="/purchases">
              <Button variant="outline" size="sm">
                <ArrowLeft className="h-4 w-4" /> Back
              </Button>
            </Link>
            {po.status === "DRAFT" && (
              <Button variant="primary" size="sm" onClick={handleReceive} disabled={busy}>
                <CheckCircle2 className="h-4 w-4" />
                {busy ? "Processing..." : "Mark Received & Add Stock"}
              </Button>
            )}
            {po.status === "RECEIVED" && (
              <Button variant="outline" size="sm" onClick={() => setRetOpen(true)}>
                <RotateCcw className="h-4 w-4" /> Return Items
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={() => window.print()}>
              <Printer className="h-4 w-4" /> Print
            </Button>
          </div>
        }
      />

      <Card className="print-area">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>{po.supplierId?.companyName}</CardTitle>
            <p className="text-xs text-slate-500 mt-0.5">
              {po.supplierId?.address} {po.supplierId?.gstin ? `• GSTIN: ${po.supplierId.gstin}` : ""}
            </p>
          </div>
          <Badge variant={po.status === "RECEIVED" ? "success" : "warning"}>{po.status}</Badge>
        </CardHeader>
        <CardContent className="p-0">
          <TableShell>
            <thead className="bg-slate-50 text-[11px] uppercase text-slate-500 border-y border-slate-100">
              <tr>
                <th className="px-4 py-2.5">Product</th>
                <th className="px-4 py-2.5 text-right">Qty</th>
                <th className="px-4 py-2.5 text-right">Rate</th>
                <th className="px-4 py-2.5 text-right">Taxable</th>
                <th className="px-4 py-2.5 text-right">GST + Cess</th>
                <th className="px-4 py-2.5 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {po.items.map((item: any, idx: number) => (
                <tr key={idx}>
                  <td className="px-4 py-2.5">
                    <div className="font-medium text-slate-900">{item.productName}</div>
                    <div className="text-[11px] text-slate-500">{item.sku}</div>
                  </td>
                  <td className="px-4 py-2.5 text-right tabular-nums">
                    {item.quantity} {item.unit}
                  </td>
                  <td className="px-4 py-2.5 text-right tabular-nums">{formatINR(item.rate)}</td>
                  <td className="px-4 py-2.5 text-right tabular-nums">
                    {formatINR(item.taxableAmount)}
                  </td>
                  <td className="px-4 py-2.5 text-right tabular-nums">
                    {formatINR(item.taxAmount)}
                  </td>
                  <td className="px-4 py-2.5 text-right font-semibold tabular-nums">
                    {formatINR(item.total)}
                  </td>
                </tr>
              ))}
            </tbody>
          </TableShell>
          <div className="p-5 border-t border-slate-100 flex justify-end">
            <div className="w-72 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Taxable Total</span>
                <span className="tabular-nums">{formatINR(po.taxableTotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Total Tax</span>
                <span className="tabular-nums">{formatINR(po.taxTotal)}</span>
              </div>
              <div className="flex justify-between text-sm font-bold border-t border-slate-200 pt-2">
                <span>Grand Total</span>
                <span className="tabular-nums">{formatINR(po.grandTotal)}</span>
              </div>
              <div className="flex justify-between text-emerald-700">
                <span>Paid</span>
                <span className="tabular-nums">{formatINR(po.paidAmount)}</span>
              </div>
              <div className="flex justify-between text-amber-700 font-semibold">
                <span>Due Payable</span>
                <span className="tabular-nums">{formatINR(po.dueAmount)}</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Modal open={retOpen} onClose={() => setRetOpen(false)} title="Process Purchase Return">
        <form onSubmit={handleReturn} className="space-y-4">
          {po.items.map((item: any) => (
            <div key={item.productId} className="flex items-center justify-between gap-3 text-xs">
              <div>
                <div className="font-medium">{item.productName}</div>
                <div className="text-slate-500">Purchased: {item.quantity}</div>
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
              {busy ? "Processing..." : "Confirm Return"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
