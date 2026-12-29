"use client";

import React, { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Search, Download, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, Badge } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { Modal, ConfirmDialog } from "@/components/ui/modal";
import { PageHeader, LoadingState, EmptyState, TableShell } from "@/components/shared/page-helpers";
import { formatINR } from "@/lib/calculations/money";

const UNITS = ["Piece", "Packet", "Box", "Bundle", "Carton", "Kilogram", "Gram"];

const EMPTY_FORM = {
  name: "",
  sku: "",
  barcode: "",
  categoryId: "",
  brandId: "",
  supplierId: "",
  unitName: "Packet",
  purchasePrice: "0",
  wholesalePrice: "0",
  mrp: "",
  currentStock: "0",
  minStock: "10",
  taxRate: "18",
  cessRate: "0",
  hsnCode: "",
  description: "",
  complianceNote: "",
  isRegulated: false,
  status: "ACTIVE",
};

export default function ProductsPage() {
  const [items, setItems] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [brands, setBrands] = useState<any[]>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterCat, setFilterCat] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [deleteTarget, setDeleteTarget] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);

  async function loadAll() {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (search) qs.set("q", search);
      if (filterCat) qs.set("categoryId", filterCat);
      qs.set("limit", "100");

      const [pRes, cRes, bRes, sRes] = await Promise.all([
        fetch(`/api/products?${qs.toString()}`),
        fetch("/api/categories"),
        fetch("/api/brands"),
        fetch("/api/suppliers"),
      ]);
      const [pData, cData, bData, sData] = await Promise.all([
        pRes.json(),
        cRes.json(),
        bRes.json(),
        sRes.json(),
      ]);
      setItems(pData.items || []);
      setCategories(cData.items || []);
      setBrands(bData.items || []);
      setSuppliers(sData.items || []);
    } catch {
      toast.error("Failed to load products");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  function openAdd() {
    setEditing(null);
    setForm({ ...EMPTY_FORM, categoryId: categories[0]?._id || "" });
    setModalOpen(true);
  }

  function openEdit(p: any) {
    setEditing(p);
    setForm({
      name: p.name || "",
      sku: p.sku || "",
      barcode: p.barcode || "",
      categoryId: p.categoryId?._id || "",
      brandId: p.brandId?._id || "",
      supplierId: p.supplierId?._id || "",
      unitName: p.unitName || "Packet",
      purchasePrice: String(p.purchasePrice ?? 0),
      wholesalePrice: String(p.wholesalePrice ?? 0),
      mrp: p.mrp != null ? String(p.mrp) : "",
      currentStock: String(p.currentStock ?? 0),
      minStock: String(p.minStock ?? 10),
      taxRate: String(p.taxRate ?? 18),
      cessRate: String(p.cessRate ?? 0),
      hsnCode: p.hsnCode || "",
      description: p.description || "",
      complianceNote: p.complianceNote || "",
      isRegulated: Boolean(p.isRegulated),
      status: p.status || "ACTIVE",
    });
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        purchasePrice: Number(form.purchasePrice),
        wholesalePrice: Number(form.wholesalePrice),
        mrp: form.mrp ? Number(form.mrp) : null,
        currentStock: Number(form.currentStock),
        minStock: Number(form.minStock),
        taxRate: Number(form.taxRate),
        cessRate: Number(form.cessRate),
        brandId: form.brandId || null,
        supplierId: form.supplierId || null,
        barcode: form.barcode || null,
      };
      const res = await fetch(editing ? `/api/products/${editing._id}` : "/api/products", {
        method: editing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save product");
      toast.success(editing ? "Product updated" : "Product created");
      setModalOpen(false);
      loadAll();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/products/${deleteTarget._id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete product");
      toast.success("Product deleted");
      setDeleteTarget(null);
      loadAll();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Products"
        description="Complete wholesale SKU catalog with GST/Cess configuration, pricing, and stock thresholds."
        actions={
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => {
                window.location.href = "/api/reports/export?type=inventory";
              }}
            >
              <Download className="h-4 w-4" />
              Export Excel
            </Button>
            <Button variant="primary" onClick={openAdd}>
              <Plus className="h-4 w-4" />
              Add Product
            </Button>
          </div>
        }
      />

      <Card>
        <div className="p-4 border-b border-slate-100 flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
            <Input
              placeholder="Search name, SKU, barcode..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && loadAll()}
              className="pl-9"
            />
          </div>
          <Select
            value={filterCat}
            onChange={(e) => setFilterCat(e.target.value)}
            className="w-48"
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </Select>
          <Button variant="outline" onClick={loadAll}>
            Apply
          </Button>
        </div>

        <CardContent className="p-0">
          {loading ? (
            <LoadingState />
          ) : items.length === 0 ? (
            <EmptyState
              title="No products found"
              description="Add wholesale products to start managing purchases, sales, and stock."
              action={<Button onClick={openAdd}>Add Product</Button>}
            />
          ) : (
            <TableShell>
              <thead className="bg-slate-50 text-[11px] uppercase text-slate-500 border-b border-slate-100">
                <tr>
                  <th className="px-4 py-3">Product / SKU</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3 text-right">Purchase</th>
                  <th className="px-4 py-3 text-right">Wholesale</th>
                  <th className="px-4 py-3 text-right">GST / Cess</th>
                  <th className="px-4 py-3 text-right">Stock</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {items.map((p) => {
                  const isLow = p.currentStock <= p.minStock;
                  return (
                    <tr key={p._id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-900">{p.name}</div>
                        <div className="text-[11px] text-slate-500">
                          {p.sku}
                          {p.hsnCode ? ` • HSN ${p.hsnCode}` : ""}
                          {p.brandId?.name ? ` • ${p.brandId.name}` : ""}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        <div>{p.categoryId?.name || "—"}</div>
                        {p.isRegulated && (
                          <span className="text-[10px] text-amber-600 font-medium">Regulated</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-slate-700">
                        {formatINR(p.purchasePrice)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums font-semibold text-slate-900">
                        {formatINR(p.wholesalePrice)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-slate-600">
                        {p.taxRate}%{p.cessRate > 0 ? ` + ${p.cessRate}%` : ""}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        <span
                          className={`inline-flex items-center gap-1 font-semibold ${
                            isLow ? "text-red-600" : "text-slate-800"
                          }`}
                        >
                          {isLow && <AlertTriangle className="h-3 w-3" />}
                          {p.currentStock} {p.unitName}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={p.status === "ACTIVE" ? "success" : "neutral"}>
                          {p.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right space-x-1">
                        <Button variant="ghost" size="icon" onClick={() => openEdit(p)}>
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setDeleteTarget(p)}
                          className="text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </TableShell>
          )}
        </CardContent>
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Product" : "Add Product"}
        description={
          editing
            ? "Note: Stock quantity is managed through Purchases, Sales, and Inventory Adjustments."
            : "Configure pricing, GST/Cess tax rules, and opening stock."
        }
        size="lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <Label>Product Name *</Label>
              <Input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Premium Paan Masala Carton"
              />
            </div>
            <div>
              <Label>SKU / Code *</Label>
              <Input
                required
                value={form.sku}
                onChange={(e) => setForm({ ...form, sku: e.target.value })}
                placeholder="e.g. PM-101"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <Label>Category *</Label>
              <Select
                required
                value={form.categoryId}
                onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
              >
                <option value="">Select Category</option>
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Brand</Label>
              <Select
                value={form.brandId}
                onChange={(e) => setForm({ ...form, brandId: e.target.value })}
              >
                <option value="">None</option>
                {brands.map((b) => (
                  <option key={b._id} value={b._id}>
                    {b.name}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Primary Unit *</Label>
              <Select
                value={form.unitName}
                onChange={(e) => setForm({ ...form, unitName: e.target.value })}
              >
                {UNITS.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <Label>Purchase Price (INR) *</Label>
              <Input
                type="number"
                step="0.01"
                required
                value={form.purchasePrice}
                onChange={(e) => setForm({ ...form, purchasePrice: e.target.value })}
              />
            </div>
            <div>
              <Label>Wholesale Price (INR) *</Label>
              <Input
                type="number"
                step="0.01"
                required
                value={form.wholesalePrice}
                onChange={(e) => setForm({ ...form, wholesalePrice: e.target.value })}
              />
            </div>
            <div>
              <Label>MRP (optional)</Label>
              <Input
                type="number"
                step="0.01"
                value={form.mrp}
                onChange={(e) => setForm({ ...form, mrp: e.target.value })}
              />
            </div>
            <div>
              <Label>HSN Code</Label>
              <Input
                value={form.hsnCode}
                onChange={(e) => setForm({ ...form, hsnCode: e.target.value })}
                placeholder="e.g. 2402"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <Label>GST Rate (%)</Label>
              <Select
                value={form.taxRate}
                onChange={(e) => setForm({ ...form, taxRate: e.target.value })}
              >
                {[0, 5, 12, 18, 28].map((r) => (
                  <option key={r} value={r}>
                    {r}%
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Cess Rate (%)</Label>
              <Input
                type="number"
                step="0.01"
                value={form.cessRate}
                onChange={(e) => setForm({ ...form, cessRate: e.target.value })}
              />
            </div>
            {!editing && (
              <div>
                <Label>Opening Stock</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={form.currentStock}
                  onChange={(e) => setForm({ ...form, currentStock: e.target.value })}
                />
              </div>
            )}
            <div>
              <Label>Min Stock Alert</Label>
              <Input
                type="number"
                value={form.minStock}
                onChange={(e) => setForm({ ...form, minStock: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label>Default Supplier</Label>
              <Select
                value={form.supplierId}
                onChange={(e) => setForm({ ...form, supplierId: e.target.value })}
              >
                <option value="">None</option>
                {suppliers.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.companyName}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Barcode</Label>
              <Input
                value={form.barcode}
                onChange={(e) => setForm({ ...form, barcode: e.target.value })}
              />
            </div>
          </div>

          <div>
            <Label>Description / Compliance Note</Label>
            <Textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={form.isRegulated}
              onChange={(e) => setForm({ ...form, isRegulated: e.target.checked })}
            />
            Regulated product (restrict to legally authorized wholesale trade)
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={saving}>
              {saving ? "Saving..." : editing ? "Update Product" : "Create Product"}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={saving}
        message={`Delete product "${deleteTarget?.name}" (${deleteTarget?.sku})?`}
        confirmText="Delete"
      />
    </div>
  );
}
