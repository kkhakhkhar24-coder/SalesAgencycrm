"use client";

import React, { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Search } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Modal, ConfirmDialog } from "@/components/ui/modal";
import { PageHeader, LoadingState, EmptyState, TableShell } from "@/components/shared/page-helpers";
import { usePreferences } from "@/components/providers/AppPreferencesProvider";
import { getCached, setCached, invalidateCache } from "@/lib/utils/clientCache";

export default function CategoriesPage() {
  const { t, localize } = usePreferences();
  const cachedCats = getCached<any[]>("categories:all") || [];
  const [items, setItems] = useState<any[]>(cachedCats);
  const [loading, setLoading] = useState(cachedCats.length === 0);
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [deleteTarget, setDeleteTarget] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const isFirstMount = React.useRef(true);

  const [form, setForm] = useState({
    name: "",
  });

  async function load(silent = false) {
    if (!silent && items.length === 0) setLoading(true);
    try {
      const res = await fetch(`/api/categories?q=${encodeURIComponent(search)}`);
      const data = await res.json();
      const next = data.items || [];
      setItems(next);
      if (!search) setCached("categories:all", next);
    } catch {
      toast.error("Failed to load categories");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      load(cachedCats.length > 0);
      return;
    }
    const timer = setTimeout(() => {
      load(true);
    }, 150);
    return () => clearTimeout(timer);
  }, [search]);

  function openAdd() {
    setEditing(null);
    setForm({ name: "" });
    setModalOpen(true);
  }

  function openEdit(item: any) {
    setEditing(item);
    setForm({
      name: item.name,
    });
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const url = editing ? `/api/categories/${editing._id}` : "/api/categories";
      const method = editing ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, parentId: null }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save");
      toast.success(editing ? "Category updated" : "Category created");
      invalidateCache("categories:");
      invalidateCache("dashboard");
      setModalOpen(false);
      load(true);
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
      const res = await fetch(`/api/categories/${deleteTarget._id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Delete failed");
      toast.success("Category deleted");
      invalidateCache("categories:");
      invalidateCache("dashboard");
      setDeleteTarget(null);
      load(true);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title={t("categoriesTitle")}
        description={t("categoriesDesc")}
        actions={
          <Button variant="primary" onClick={openAdd}>
            <Plus className="h-4 w-4" />
            {t("addCategory")}
          </Button>
        }
      />

      <Card>
        <div className="p-4 border-b border-slate-100 flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[180px] sm:max-w-xs">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
            <Input
              placeholder={t("searchCategoriesPlaceholder")}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && load()}
              className="pl-9"
            />
          </div>
          <Button variant="outline" onClick={() => load()}>
            {t("filter")}
          </Button>
        </div>

        <CardContent className="p-0">
          {loading ? (
            <LoadingState />
          ) : items.length === 0 ? (
            <EmptyState
              title={t("noCategoriesFound")}
              description={t("noCategoriesDesc")}
              action={<Button onClick={openAdd}>{t("addCategory")}</Button>}
            />
          ) : (
            <TableShell>
              <thead className="bg-slate-50 text-[11px] uppercase text-slate-500 border-b border-slate-100">
                <tr>
                  <th className="px-4 py-3">{t("categoryName")}</th>
                  <th className="px-4 py-3 text-right">{t("actions")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {items.map((item) => (
                  <tr key={item._id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900">{localize(item.name)}</div>
                    </td>
                    <td className="px-4 py-3 text-right space-x-1">
                      <Button variant="ghost" size="icon" onClick={() => openEdit(item)}>
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setDeleteTarget(item)}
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
        title={editing ? t("editCategory") : t("addCategory")}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <Label>{t("categoryName")} *</Label>
            <Input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder={t("categoryNamePlaceholder")}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              {t("cancel")}
            </Button>
            <Button type="submit" variant="primary" disabled={saving}>
              {saving ? t("saving") : editing ? t("updateCategory") : t("createCategory")}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={saving}
        message={t("deleteCategoryConfirm")}
        confirmText={t("delete")}
      />
    </div>
  );
}
