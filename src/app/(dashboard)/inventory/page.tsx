"use client";

import React, { useEffect, useState } from "react";
import { Plus, AlertTriangle, ArrowUpDown, History } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, Badge } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { PageHeader, LoadingState, TableShell } from "@/components/shared/page-helpers";
import { formatINR } from "@/lib/calculations/money";
import { format } from "date-fns";

export default function InventoryPage() {
  const [tab, setTab] = useState<"stock" | "movements">("stock");
  const [items, setItems] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>({});
  const [movements, setMovements] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [lowOnly, setLowOnly] = useState(false);
  const [adjOpen, setAdjOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    productId: "",
    type: "ADJUSTMENT_IN",
    quantity: "",
    reason: "",
  });

  async function load() {
    setLoading(true);
    try {
      const [iRes, mRes] = await Promise.all([
        fetch(`/api/inventory?lowOnly=${lowOnly}`),
        fetch("/api/inventory/movements?limit=100"),
      ]);
      const [iData, mData] = await Promise.all([iRes.json(), mRes.json()]);
      setItems(iData.items || []);
      setSummary(iData.summary || {});
      setMovements(mData.items || []);
    } catch {
      toast.error("Failed to load inventory");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [lowOnly]);

  async function handleAdjust(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/inventory/adjustments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          quantity: Number(form.quantity),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Adjustment failed");
      toast.success("Stock adjustment recorded in immutable ledger");
      setAdjOpen(false);
      setForm({ productId: "", type: "ADJUSTMENT_IN", quantity: "", reason: "" });
      load();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Inventory & Stock Ledger"
        description="Real-time stock valuation, low stock alerts, adjustments, and immutable movement history."
        actions={
          <Button
            variant="primary"
            onClick={() => {
              setForm({
                productId: items[0]?._id || "",
                type: "ADJUSTMENT_IN",
                quantity: "",
                reason: "",
              });
              setAdjOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Stock Adjustment
          </Button>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card>
          <CardContent className="p-4">
            <div className="text-[11px] text-slate-500">Total SKUs</div>
            <div className="text-lg font-semibold mt-1">{summary.totalSkus || 0}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-[11px] text-slate-500">Total Units in Stock</div>
            <div className="text-lg font-semibold mt-1 tabular-nums">{summary.totalUnits || 0}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-[11px] text-slate-500">Inventory Valuation</div>
            <div className="text-lg font-semibold text-blue-700 mt-1 tabular-nums">
              {formatINR(summary.totalValue)}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-[11px] text-slate-500">Low Stock Items</div>
            <div className="text-lg font-semibold text-red-600 mt-1">{summary.lowStockCount || 0}</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <div className="p-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-1.5">
            <Button
              size="sm"
              variant={tab === "stock" ? "default" : "ghost"}
              onClick={() => setTab("stock")}
            >
              <ArrowUpDown className="h-3.5 w-3.5" /> Current Stock
            </Button>
            <Button
              size="sm"
              variant={tab === "movements" ? "default" : "ghost"}
              onClick={() => setTab("movements")}
            >
              <History className="h-3.5 w-3.5" /> Stock Movement Ledger
            </Button>
          </div>
          {tab === "stock" && (
            <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={lowOnly}
                onChange={(e) => setLowOnly(e.target.checked)}
              />
              Show low stock only
            </label>
          )}
        </div>

        <CardContent className="p-0">
          {loading ? (
            <LoadingState />
          ) : tab === "stock" ? (
            <TableShell>
              <thead className="bg-slate-50 text-[11px] uppercase text-slate-500 border-b border-slate-100">
                <tr>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3 text-right">Available</th>
                  <th className="px-4 py-3 text-right">Min Level</th>
                  <th className="px-4 py-3 text-right">Avg Cost</th>
                  <th className="px-4 py-3 text-right">Stock Value</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {items.map((p) => (
                  <tr key={p._id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900">{p.name}</div>
                      <div className="text-[11px] text-slate-500">{p.sku}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{p.categoryId?.name || "—"}</td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums">
                      {p.currentStock} {p.unitName}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-500 tabular-nums">
                      {p.minStock}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {formatINR(p.averageCost)}
                    </td>
                    <td className="px-4 py-3 text-right font-medium tabular-nums">
                      {formatINR(p.stockValue)}
                    </td>
                    <td className="px-4 py-3">
                      {p.isLow ? (
                        <Badge variant="danger">
                          <AlertTriangle className="h-3 w-3 mr-1" /> Low Stock
                        </Badge>
                      ) : (
                        <Badge variant="success">Healthy</Badge>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </TableShell>
          ) : (
            <TableShell>
              <thead className="bg-slate-50 text-[11px] uppercase text-slate-500 border-b border-slate-100">
                <tr>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Movement Type</th>
                  <th className="px-4 py-3">Reference</th>
                  <th className="px-4 py-3 text-right">Prev</th>
                  <th className="px-4 py-3 text-right">Change</th>
                  <th className="px-4 py-3 text-right">New Qty</th>
                  <th className="px-4 py-3">Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {movements.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center text-slate-400">
                      No stock movements recorded yet.
                    </td>
                  </tr>
                ) : (
                  movements.map((m) => (
                    <tr key={m._id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-2.5 whitespace-nowrap">
                        {format(new Date(m.date), "dd MMM yy, HH:mm")}
                      </td>
                      <td className="px-4 py-2.5 font-medium text-slate-800">
                        {m.productId?.name || "—"}
                      </td>
                      <td className="px-4 py-2.5">
                        <Badge variant={m.changedQty >= 0 ? "success" : "warning"}>
                          {m.movementType}
                        </Badge>
                      </td>
                      <td className="px-4 py-2.5 text-slate-600 font-mono text-[11px]">
                        {m.referenceNumber}
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-slate-500">
                        {m.previousQty}
                      </td>
                      <td
                        className={`px-4 py-2.5 text-right font-semibold tabular-nums ${
                          m.changedQty >= 0 ? "text-emerald-700" : "text-red-600"
                        }`}
                      >
                        {m.changedQty > 0 ? `+${m.changedQty}` : m.changedQty}
                      </td>
                      <td className="px-4 py-2.5 text-right font-semibold tabular-nums">
                        {m.newQty}
                      </td>
                      <td className="px-4 py-2.5 text-slate-500 max-w-xs truncate">
                        {m.reason || "—"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </TableShell>
          )}
        </CardContent>
      </Card>

      <Modal
        open={adjOpen}
        onClose={() => setAdjOpen(false)}
        title="Manual Stock Adjustment"
        description="Creates an immutable entry in the Stock Movement Ledger."
      >
        <form onSubmit={handleAdjust} className="space-y-4">
          <div>
            <Label>Product *</Label>
            <Select
              required
              value={form.productId}
              onChange={(e) => setForm({ ...form, productId: e.target.value })}
            >
              <option value="">Select product</option>
              {items.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name} ({p.sku}) — Current: {p.currentStock} {p.unitName}
                </option>
              ))}
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Adjustment Type *</Label>
              <Select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
              >
                <option value="ADJUSTMENT_IN">Stock In (+)</option>
                <option value="ADJUSTMENT_OUT">Stock Out (-)</option>
                <option value="DAMAGED">Damaged Stock (-)</option>
                <option value="EXPIRED">Expired Stock (-)</option>
              </Select>
            </div>
            <div>
              <Label>Quantity *</Label>
              <Input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={form.quantity}
                onChange={(e) => setForm({ ...form, quantity: e.target.value })}
              />
            </div>
          </div>
          <div>
            <Label>Reason *</Label>
            <Textarea
              required
              value={form.reason}
              onChange={(e) => setForm({ ...form, reason: e.target.value })}
              placeholder="e.g. Physical audit reconciliation"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setAdjOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={saving}>
              {saving ? "Saving..." : "Apply Adjustment"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
