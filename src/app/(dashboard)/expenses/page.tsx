"use client";

import React, { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, Badge } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { Modal, ConfirmDialog } from "@/components/ui/modal";
import { PageHeader, LoadingState, EmptyState, TableShell } from "@/components/shared/page-helpers";
import { formatINR } from "@/lib/calculations/money";
import { format } from "date-fns";

const EXP_CATS = [
  "Rent",
  "Electricity",
  "Transportation",
  "Employee Salary",
  "Packaging",
  "Maintenance",
  "Other Expenses",
];

export default function ExpensesPage() {
  const [items, setItems] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: "",
    categoryName: "Transportation",
    amount: "",
    date: new Date().toISOString().slice(0, 10),
    paymentMethod: "CASH",
    description: "",
  });

  async function load() {
    setLoading(true);
    try {
      const res = await fetch("/api/expenses");
      const data = await res.json();
      setItems(data.items || []);
      setTotal(data.total || 0);
    } catch {
      toast.error("Failed to load expenses");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, amount: Number(form.amount) }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      toast.success("Expense recorded");
      setModalOpen(false);
      setForm({ ...form, title: "", amount: "", description: "" });
      load();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    try {
      const res = await fetch(`/api/expenses/${deleteTarget._id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete expense");
      toast.success("Expense deleted");
      setDeleteTarget(null);
      load();
    } catch (err: any) {
      toast.error(err.message);
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Expenses"
        description={`Track operating costs deducted from Gross Profit to compute Net Profit. Total listed: ${formatINR(
          total
        )}`}
        actions={
          <Button variant="primary" onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" /> Add Expense
          </Button>
        }
      />

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <LoadingState />
          ) : items.length === 0 ? (
            <EmptyState
              title="No expenses recorded"
              description="Add rent, electricity, transport, salaries, or packaging costs."
              action={<Button onClick={() => setModalOpen(true)}>Add Expense</Button>}
            />
          ) : (
            <TableShell>
              <thead className="bg-slate-50 text-[11px] uppercase text-slate-500 border-b border-slate-100">
                <tr>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Title</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Method</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {items.map((exp) => (
                  <tr key={exp._id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 whitespace-nowrap">
                      {format(new Date(exp.date), "dd MMM yyyy")}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900">{exp.title}</div>
                      {exp.description && (
                        <div className="text-[11px] text-slate-500">{exp.description}</div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="neutral">{exp.categoryName}</Badge>
                    </td>
                    <td className="px-4 py-3">{exp.paymentMethod}</td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums text-red-600">
                      {formatINR(exp.amount)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-red-600 hover:bg-red-50"
                        onClick={() => setDeleteTarget(exp)}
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

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Business Expense">
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <Label>Expense Title *</Label>
            <Input
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. Godown monthly rent"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Category *</Label>
              <Select
                value={form.categoryName}
                onChange={(e) => setForm({ ...form, categoryName: e.target.value })}
              >
                {EXP_CATS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Amount (INR) *</Label>
              <Input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
              />
            </div>
            <div>
              <Label>Date</Label>
              <Input
                type="date"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
              />
            </div>
            <div>
              <Label>Payment Method</Label>
              <Select
                value={form.paymentMethod}
                onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}
              >
                <option value="CASH">Cash</option>
                <option value="UPI">UPI</option>
                <option value="BANK_TRANSFER">Bank Transfer</option>
                <option value="CHEQUE">Cheque</option>
              </Select>
            </div>
          </div>
          <div>
            <Label>Description</Label>
            <Textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={saving}>
              {saving ? "Saving..." : "Save Expense"}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        message={`Delete expense "${deleteTarget?.title}"?`}
        confirmText="Delete"
      />
    </div>
  );
}
