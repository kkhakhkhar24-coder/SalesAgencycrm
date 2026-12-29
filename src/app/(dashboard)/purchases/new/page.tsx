"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Plus, Trash2, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { PageHeader, LoadingState } from "@/components/shared/page-helpers";
import { calculateLineItem, calculateDocumentTotals, formatINR } from "@/lib/calculations/money";

interface Line {
  productId: string;
  quantity: number;
  rate: number;
  discountPercent: number;
  taxRate: number;
  cessRate: number;
}

export default function NewPurchasePage() {
  const router = useRouter();
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [supplierId, setSupplierId] = useState("");
  const [supplierInvoiceNumber, setSupplierInvoiceNumber] = useState("");
  const [purchaseDate, setPurchaseDate] = useState(new Date().toISOString().slice(0, 10));
  const [isInterState, setIsInterState] = useState(false);
  const [paidAmount, setPaidAmount] = useState("0");
  const [notes, setNotes] = useState("");
  const [lines, setLines] = useState<Line[]>([]);

  useEffect(() => {
    async function load() {
      try {
        const [sRes, pRes] = await Promise.all([
          fetch("/api/suppliers?limit=200"),
          fetch("/api/products?limit=200"),
        ]);
        const [sData, pData] = await Promise.all([sRes.json(), pRes.json()]);
        setSuppliers(sData.items || []);
        setProducts(pData.items || []);
        if (sData.items?.[0]) setSupplierId(sData.items[0]._id);
        if (pData.items?.[0]) {
          const p = pData.items[0];
          setLines([
            {
              productId: p._id,
              quantity: 10,
              rate: p.purchasePrice || 0,
              discountPercent: 0,
              taxRate: p.taxRate || 0,
              cessRate: p.cessRate || 0,
            },
          ]);
        }
      } catch {
        toast.error("Failed to load suppliers/products");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  function addLine() {
    const p = products[0];
    if (!p) return;
    setLines([
      ...lines,
      {
        productId: p._id,
        quantity: 1,
        rate: p.purchasePrice || 0,
        discountPercent: 0,
        taxRate: p.taxRate || 0,
        cessRate: p.cessRate || 0,
      },
    ]);
  }

  function updateLine(idx: number, patch: Partial<Line>) {
    setLines(
      lines.map((l, i) => {
        if (i !== idx) return l;
        const next = { ...l, ...patch };
        if (patch.productId) {
          const p = products.find((x) => x._id === patch.productId);
          if (p) {
            next.rate = p.purchasePrice || 0;
            next.taxRate = p.taxRate || 0;
            next.cessRate = p.cessRate || 0;
          }
        }
        return next;
      })
    );
  }

  const calcs = lines.map((l) => calculateLineItem(l, isInterState));
  const totals = calculateDocumentTotals(calcs);
  const dueAmount = Math.max(0, totals.grandTotal - Number(paidAmount || 0));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!supplierId || lines.length === 0) {
      toast.error("Select a supplier and add at least one item.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/purchases", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          supplierId,
          supplierInvoiceNumber,
          purchaseDate,
          isInterState,
          paidAmount: Number(paidAmount || 0),
          notes,
          items: lines,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create purchase");
      toast.success(`Draft purchase ${data.item.purchaseNumber} created`);
      router.push(`/purchases/${data.item._id}`);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <LoadingState />;

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <PageHeader
        title="New Purchase Order"
        description="Draft purchase order. Mark Received on the next screen to add stock to inventory."
        actions={
          <Link href="/purchases">
            <Button type="button" variant="outline">
              <ArrowLeft className="h-4 w-4" /> Back
            </Button>
          </Link>
        }
      />

      <Card>
        <CardContent className="p-5 grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div>
            <Label>Supplier *</Label>
            <Select required value={supplierId} onChange={(e) => setSupplierId(e.target.value)}>
              <option value="">Select Supplier</option>
              {suppliers.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.companyName}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label>Supplier Invoice #</Label>
            <Input
              value={supplierInvoiceNumber}
              onChange={(e) => setSupplierInvoiceNumber(e.target.value)}
              placeholder="Vendor bill ref"
            />
          </div>
          <div>
            <Label>Purchase Date</Label>
            <Input
              type="date"
              value={purchaseDate}
              onChange={(e) => setPurchaseDate(e.target.value)}
            />
          </div>
          <div className="flex items-end pb-2">
            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={isInterState}
                onChange={(e) => setIsInterState(e.target.checked)}
              />
              Inter-State Purchase (IGST)
            </label>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Purchase Items</CardTitle>
          <Button type="button" size="sm" variant="outline" onClick={addLine}>
            <Plus className="h-3.5 w-3.5" /> Add Line
          </Button>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-[11px] uppercase text-slate-500 border-y border-slate-100">
              <tr>
                <th className="px-3 py-2.5 text-left min-w-[220px]">Product</th>
                <th className="px-2 py-2.5 w-20">Qty</th>
                <th className="px-2 py-2.5 w-24">Rate (INR)</th>
                <th className="px-2 py-2.5 w-20">Disc %</th>
                <th className="px-2 py-2.5 w-20">GST %</th>
                <th className="px-2 py-2.5 w-20">Cess %</th>
                <th className="px-3 py-2.5 text-right w-28">Total</th>
                <th className="px-2 py-2.5 w-10"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {lines.map((line, idx) => (
                <tr key={idx}>
                  <td className="px-3 py-2">
                    <Select
                      value={line.productId}
                      onChange={(e) => updateLine(idx, { productId: e.target.value })}
                    >
                      {products.map((p) => (
                        <option key={p._id} value={p._id}>
                          {p.name} ({p.sku})
                        </option>
                      ))}
                    </Select>
                  </td>
                  <td className="px-2 py-2">
                    <Input
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={line.quantity}
                      onChange={(e) => updateLine(idx, { quantity: Number(e.target.value) })}
                    />
                  </td>
                  <td className="px-2 py-2">
                    <Input
                      type="number"
                      min="0"
                      step="0.01"
                      value={line.rate}
                      onChange={(e) => updateLine(idx, { rate: Number(e.target.value) })}
                    />
                  </td>
                  <td className="px-2 py-2">
                    <Input
                      type="number"
                      min="0"
                      max="100"
                      step="0.1"
                      value={line.discountPercent}
                      onChange={(e) => updateLine(idx, { discountPercent: Number(e.target.value) })}
                    />
                  </td>
                  <td className="px-2 py-2">
                    <Input
                      type="number"
                      min="0"
                      max="100"
                      value={line.taxRate}
                      onChange={(e) => updateLine(idx, { taxRate: Number(e.target.value) })}
                    />
                  </td>
                  <td className="px-2 py-2">
                    <Input
                      type="number"
                      min="0"
                      max="300"
                      value={line.cessRate}
                      onChange={(e) => updateLine(idx, { cessRate: Number(e.target.value) })}
                    />
                  </td>
                  <td className="px-3 py-2 text-right font-semibold tabular-nums">
                    {formatINR(calcs[idx]?.total || 0)}
                  </td>
                  <td className="px-2 py-2">
                    {lines.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="text-red-500"
                        onClick={() => setLines(lines.filter((_, i) => i !== idx))}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardContent className="p-5 space-y-3">
            <div>
              <Label>Paid Amount Now (INR)</Label>
              <Input
                type="number"
                step="0.01"
                min="0"
                value={paidAmount}
                onChange={(e) => setPaidAmount(e.target.value)}
              />
            </div>
            <div>
              <Label>Notes</Label>
              <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 space-y-2 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span className="tabular-nums">{formatINR(totals.subtotal)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Discount</span>
              <span className="tabular-nums">- {formatINR(totals.discountTotal)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Taxable Value</span>
              <span className="tabular-nums">{formatINR(totals.taxableTotal)}</span>
            </div>
            {isInterState ? (
              <div className="flex justify-between text-slate-600">
                <span>IGST</span>
                <span className="tabular-nums">{formatINR(totals.igstTotal)}</span>
              </div>
            ) : (
              <>
                <div className="flex justify-between text-slate-600">
                  <span>CGST</span>
                  <span className="tabular-nums">{formatINR(totals.cgstTotal)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>SGST</span>
                  <span className="tabular-nums">{formatINR(totals.sgstTotal)}</span>
                </div>
              </>
            )}
            {totals.cessTotal > 0 && (
              <div className="flex justify-between text-slate-600">
                <span>Cess</span>
                <span className="tabular-nums">{formatINR(totals.cessTotal)}</span>
              </div>
            )}
            <div className="flex justify-between font-bold text-base border-t border-slate-200 pt-2">
              <span>Grand Total</span>
              <span className="tabular-nums">{formatINR(totals.grandTotal)}</span>
            </div>
            <div className="flex justify-between text-amber-700 font-semibold text-xs">
              <span>Remaining Payable</span>
              <span className="tabular-nums">{formatINR(dueAmount)}</span>
            </div>
            <div className="pt-3 flex justify-end">
              <Button type="submit" variant="primary" size="lg" disabled={saving}>
                {saving ? "Saving..." : "Save Draft Purchase"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </form>
  );
}
