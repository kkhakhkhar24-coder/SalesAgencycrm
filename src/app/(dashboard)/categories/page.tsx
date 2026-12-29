"use client";

import React, { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Search, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, Badge } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { Modal, ConfirmDialog } from "@/components/ui/modal";
import { PageHeader, LoadingState, EmptyState, TableShell } from "@/components/shared/page-helpers";

export default function CategoriesPage() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [deleteTarget, setDeleteTarget] = useState<any>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    name: "",
    parentId: "",
    description: "",
    isRegulated: false,
    status: "ACTIVE",
  });

  async function load() {
    setLoading(true);
    try {
      const res = await fetch(`/api/categories?q=${encodeURIComponent(search)}`);
      const data = await res.json();
      setItems(data.items || []);
    } catch {
      toast.error("Failed to load categories");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  function openAdd() {
    setEditing(null);
    setForm({ name: "", parentId: "", description: "", isRegulated: false, status: "ACTIVE" });
    setModalOpen(true);
  }

  function openEdit(item: any) {
    setEditing(item);
    setForm({
      name: item.name,
      parentId: item.parentId?._id || "",
      description: item.description || "",
      isRegulated: Boolean(item.isRegulated),
      status: item.status || "ACTIVE",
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
        body: JSON.stringify({ ...form, parentId: form.parentId || null }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save");
      toast.success(editing ? "Category updated" : "Category created");
      setModalOpen(false);
      load();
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
      setDeleteTarget(null);
      load();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  const parents = items.filter((i) => !i.parentId);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Categories & Subcategories"
        description="Manage tobacco, paan, bidi, general shop, and custom product categories."
        actions={
          <Button variant="primary" onClick={openAdd}>
            <Plus className="h-4 w-4" />
            Add Category
          </Button>
        }
      />

      <Card>
        <div className="p-4 border-b border-slate-100 flex items-center gap-2">
          <div className="relative flex-1 max-w-xs">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
            <Input
              placeholder="Search categories..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && load()}
              className="pl-9"
            />
          </div>
          <Button variant="outline" onClick={load}>
            Filter
          </Button>
        </div>

        <CardContent className="p-0">
          {loading ? (
            <LoadingState />
          ) : items.length === 0 ? (
            <EmptyState
              title="No categories found"
              description="Add Tobacco Products, Paan Products, Bidi Products, or General Shop Products."
              action={<Button onClick={openAdd}>Add Category</Button>}
            />
          ) : (
            <TableShell>
              <thead className="bg-slate-50 text-[11px] uppercase text-slate-500 border-b border-slate-100">
                <tr>
                  <th className="px-4 py-3">Category Name</th>
                  <th className="px-4 py-3">Parent Category</th>
                  <th className="px-4 py-3">Compliance</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {items.map((item) => (
                  <tr key={item._id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900">{item.name}</div>
                      {item.description && (
                        <div className="text-[11px] text-slate-500 truncate max-w-sm">
                          {item.description}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {item.parentId?.name || "— Root —"}
                    </td>
                    <td className="px-4 py-3">
                      {item.isRegulated ? (
                        <Badge variant="warning">
                          <ShieldAlert className="h-3 w-3 mr-1" /> Regulated
                        </Badge>
                      ) : (
                        <Badge variant="neutral">Standard</Badge>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={item.status === "ACTIVE" ? "success" : "neutral"}>
                        {item.status}
                      </Badge>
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
        title={editing ? "Edit Category" : "Add Category"}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <Label>Category Name *</Label>
            <Input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Tobacco Products"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Parent Category (optional)</Label>
              <Select
                value={form.parentId}
                onChange={(e) => setForm({ ...form, parentId: e.target.value })}
              >
                <option value="">None (Main Category)</option>
                {parents
                  .filter((p) => p._id !== editing?._id)
                  .map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.name}
                    </option>
                  ))}
              </Select>
            </div>
            <div>
              <Label>Status</Label>
              <Select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
              >
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
              </Select>
            </div>
          </div>
          <div>
            <Label>Description</Label>
            <Textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Optional description..."
            />
          </div>
          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={form.isRegulated}
              onChange={(e) => setForm({ ...form, isRegulated: e.target.checked })}
              className="rounded border-slate-300"
            />
            Regulated category (requires applicable trade compliance)
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={saving}>
              {saving ? "Saving..." : editing ? "Update Category" : "Create Category"}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={saving}
        message={`Delete category "${deleteTarget?.name}"? Categories linked to products cannot be deleted.`}
        confirmText="Delete"
      />
    </div>
  );
}
