"use client";

import React, { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Search } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, Badge } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { Modal, ConfirmDialog } from "@/components/ui/modal";
import { PageHeader, LoadingState, EmptyState, TableShell } from "@/components/shared/page-helpers";
import { usePreferences } from "@/components/providers/AppPreferencesProvider";
import { getCached, setCached, invalidateCache } from "@/lib/utils/clientCache";
import { formatINR } from "@/lib/calculations/money";

const EMPTY_FORM = {
  name: "",
  categoryId: "",
  purchasePrice: "",
  wholesalePrice: "",
  mrp: "",
  status: "IN-STOCK",
};

export default function ProductsPage() {
  const { t, localize, formatMoney } = usePreferences();
  const cachedProducts = getCached<any[]>("products:all") || [];
  const cachedCats = getCached<any[]>("categories:all") || [];
  const [items, setItems] = useState<any[]>(cachedProducts);
  const [categories, setCategories] = useState<any[]>(cachedCats);
  const [loading, setLoading] = useState(cachedProducts.length === 0);
  const [search, setSearch] = useState("");
  const [filterCat, setFilterCat] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [deleteTarget, setDeleteTarget] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const isFirstMount = React.useRef(true);

  async function loadAll(silent = false) {
    if (!silent && items.length === 0) setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (search) qs.set("q", search);
      if (filterCat) qs.set("categoryId", filterCat);
      qs.set("limit", "100");

      const [pRes, cRes] = await Promise.all([
        fetch(`/api/products?${qs.toString()}`),
        fetch("/api/categories"),
      ]);
      const [pData, cData] = await Promise.all([
        pRes.json(),
        cRes.json(),
      ]);
      const nextItems = pData.items || [];
      const nextCats = cData.items || [];
      setItems(nextItems);
      setCategories(nextCats);
      if (!search && !filterCat) {
        setCached("products:all", nextItems);
        setCached("categories:all", nextCats);
      }
    } catch {
      toast.error("Failed to load products");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      loadAll(cachedProducts.length > 0);
      return;
    }
    const timer = setTimeout(() => {
      loadAll(true);
    }, 150);
    return () => clearTimeout(timer);
  }, [search, filterCat]);

  function openAdd() {
    setEditing(null);
    setForm({ ...EMPTY_FORM, categoryId: categories[0]?._id || "" });
    setModalOpen(true);
  }

  function openEdit(p: any) {
    setEditing(p);
    setForm({
      name: p.name || "",
      categoryId: p.categoryId?._id || "",
      purchasePrice: String(p.purchasePrice ?? 0),
      wholesalePrice: String(p.wholesalePrice ?? 0),
      mrp: p.mrp != null ? String(p.mrp) : "",
      status: p.status === "OUT-OF-STOCK" || p.status === "INACTIVE" ? "OUT-OF-STOCK" : "IN-STOCK",
    });
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const purchaseNum = Number(form.purchasePrice);
    const sellNum = Number(form.wholesalePrice);
    const mrpNum = form.mrp !== "" ? Number(form.mrp) : null;

    if (
      !form.name.trim() ||
      !form.categoryId ||
      !form.purchasePrice ||
      !Number.isFinite(purchaseNum) ||
      purchaseNum <= 0 ||
      !form.wholesalePrice ||
      !Number.isFinite(sellNum) ||
      sellNum <= 0 ||
      (mrpNum !== null && (!Number.isFinite(mrpNum) || mrpNum <= 0))
    ) {
      toast.error("Please fill all required fields. Prices must be greater than 0.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        categoryId: form.categoryId,
        purchasePrice: purchaseNum,
        wholesalePrice: sellNum,
        mrp: mrpNum,
        status: form.status,
      };
      const res = await fetch(editing ? `/api/products/${editing._id}` : "/api/products", {
        method: editing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save product");
      toast.success(editing ? "Product updated" : "Product created");
      invalidateCache("products:");
      invalidateCache("dashboard");
      setModalOpen(false);
      loadAll(true);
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
      invalidateCache("products:");
      invalidateCache("dashboard");
      setDeleteTarget(null);
      loadAll(true);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title={t("productsTitle")}
        description={t("productsDesc")}
        actions={
          <Button variant="primary" onClick={openAdd}>
            <Plus className="h-4 w-4" />
            {t("addProduct")}
          </Button>
        }
      />

      <Card>
        <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2">
          <div className="relative w-full sm:flex-1 sm:min-w-[200px] sm:max-w-xs">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
            <Input
              placeholder={t("searchProductPlaceholder")}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && loadAll()}
              className="pl-9"
            />
          </div>
          <Select
            value={filterCat}
            onChange={(e) => setFilterCat(e.target.value)}
            className="w-full sm:w-48"
          >
            <option value="">{t("allCategories")}</option>
            {categories.map((c) => (
              <option key={c._id} value={c._id}>
                {localize(c.name)}
              </option>
            ))}
          </Select>
          <Button variant="outline" onClick={() => loadAll()}>
            {t("apply")}
          </Button>
        </div>

        <CardContent className="p-0">
          {loading ? (
            <LoadingState />
          ) : items.length === 0 ? (
            <EmptyState
              title={t("noProductsFound")}
              description={t("noProductsDesc")}
              action={<Button onClick={openAdd}>{t("addProduct")}</Button>}
            />
          ) : (
            <TableShell>
              <thead className="bg-slate-50 text-[11px] uppercase text-slate-500 border-b border-slate-100">
                <tr>
                  <th className="px-4 py-3">{t("productName")}</th>
                  <th className="px-4 py-3">{t("category")}</th>
                  <th className="px-4 py-3 text-right">{t("purchase")}</th>
                  <th className="px-4 py-3 text-right">{t("sellPrice")}</th>
                  <th className="px-4 py-3 text-right">{t("mrp")}</th>
                  <th className="px-4 py-3">{t("status")}</th>
                  <th className="px-4 py-3 text-right">{t("actions")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {items.map((p) => (
                    <tr key={p._id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-900">{localize(p.name)}</div>
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        <div>{localize(p.categoryId?.name) || "—"}</div>
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-slate-700">
                        {formatMoney(p.purchasePrice)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums font-semibold text-slate-900">
                        {formatMoney(p.wholesalePrice)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-slate-700">
                        {p.mrp != null ? formatMoney(p.mrp) : "—"}
                      </td>
                      <td className="px-4 py-3">
                        <Badge
                          variant={
                            p.status === "OUT-OF-STOCK" || p.status === "INACTIVE"
                              ? "danger"
                              : "success"
                          }
                        >
                          {p.status === "OUT-OF-STOCK" || p.status === "INACTIVE"
                            ? t("outOfStock")
                            : t("inStock")}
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
                ))}
              </tbody>
            </TableShell>
          )}
        </CardContent>
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? t("editProduct") : t("addProduct")}
        description={editing ? t("editProductDesc") : t("addProductDesc")}
        size="md"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <Label>{t("productName")} *</Label>
            <Input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder={t("productNamePlaceholder")}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label>{t("category")} *</Label>
              <Select
                required
                value={form.categoryId}
                onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
              >
                <option value="">{t("selectCategory")}</option>
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>
                    {localize(c.name)}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label>{t("status")}</Label>
              <Select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
              >
                <option value="IN-STOCK">{t("inStock")}</option>
                <option value="OUT-OF-STOCK">{t("outOfStock")}</option>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <Label>{t("purchasePriceInr")}</Label>
              <Input
                type="text"
                inputMode="decimal"
                required
                placeholder={t("purchasePricePlaceholder")}
                value={form.purchasePrice}
                onChange={(e) => {
                  const raw = e.target.value.replace(/[^0-9.]/g, "");
                  const parts = raw.split(".");
                  const clean =
                    parts.length > 2 ? `${parts[0]}.${parts.slice(1).join("")}` : raw;
                  setForm({ ...form, purchasePrice: clean });
                }}
              />
            </div>
            <div>
              <Label>{t("sellPriceInr")}</Label>
              <Input
                type="text"
                inputMode="decimal"
                required
                placeholder={t("sellPricePlaceholder")}
                value={form.wholesalePrice}
                onChange={(e) => {
                  const raw = e.target.value.replace(/[^0-9.]/g, "");
                  const parts = raw.split(".");
                  const clean =
                    parts.length > 2 ? `${parts[0]}.${parts.slice(1).join("")}` : raw;
                  setForm({ ...form, wholesalePrice: clean });
                }}
              />
            </div>
            <div>
              <Label>{t("mrpInr")}</Label>
              <Input
                type="text"
                inputMode="decimal"
                value={form.mrp}
                onChange={(e) => {
                  const raw = e.target.value.replace(/[^0-9.]/g, "");
                  const parts = raw.split(".");
                  const clean =
                    parts.length > 2 ? `${parts[0]}.${parts.slice(1).join("")}` : raw;
                  setForm({ ...form, mrp: clean });
                }}
                placeholder={t("optional")}
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              {t("cancel")}
            </Button>
            <Button type="submit" variant="primary" disabled={saving}>
              {saving ? t("saving") : editing ? t("updateProduct") : t("createProduct")}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={saving}
        message={t("deleteProductConfirm")}
        confirmText={t("delete")}
      />
    </div>
  );
}
