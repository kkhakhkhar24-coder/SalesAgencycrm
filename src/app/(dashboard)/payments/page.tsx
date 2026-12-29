"use client";

import React, { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, Badge } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { PageHeader, LoadingState, EmptyState, TableShell } from "@/components/shared/page-helpers";
import { formatINR } from "@/lib/calculations/money";
import { format } from "date-fns";

export default function PaymentsPage() {
  const [items, setItems] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    partyType: "CUSTOMER",
    partyId: "",
    amount: "",
    method: "UPI",
    transactionRef: "",
    date: new Date().toISOString().slice(0, 10),
    notes: "",
  });

  async function load() {
    setLoading(true);
    try {
      const [pRes, cRes, sRes] = await Promise.all([
        fetch("/api/payments"),
        fetch("/api/customers?limit=200"),
        fetch("/api/suppliers?limit=200"),
      ]);
      const [pData, cData, sData] = await Promise.all([pRes.json(), cRes.json(), sRes.json()]);
      setItems(pData.items || []);
      setCustomers(cData.items || []);
      setSuppliers(sData.items || []);
    } catch {
      toast.error("Failed to load payments");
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
      const res = await fetch("/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          amount: Number(form.amount),
          referenceType: "ADVANCE",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      toast.success(`Receipt ${data.item.receiptNumber} recorded!`);
      setModalOpen(false);
      setForm({ ...form, amount: "", transactionRef: "", notes: "" });
      load();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  const partyOptions = form.partyType === "CUSTOMER" ? customers : suppliers;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Payments & Receipts"
        description="Track customer receipts and supplier payouts via Cash, UPI, Bank Transfer, or Cheque."
        actions={
          <Button
            variant="primary"
            onClick={() => {
              setForm({
                ...form,
                partyType: "CUSTOMER",
                partyId: customers[0]?._id || "",
              });
              setModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Record Payment
          </Button>
        }
      />

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <LoadingState />
          ) : items.length === 0 ? (
            <EmptyState
              title="No payments recorded yet"
              description="Record customer collections or supplier payouts to update ledger balances."
            />
          ) : (
            <TableShell>
              <thead className="bg-slate-50 text-[11px] uppercase text-slate-500 border-b border-slate-100">
                <tr>
                  <th className="px-4 py-3">Receipt #</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Party Type</th>
                  <th className="px-4 py-3">Party Name</th>
                  <th className="px-4 py-3">Method</th>
                  <th className="px-4 py-3">Ref</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {items.map((p) => (
                  <tr key={p._id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-semibold text-blue-700">{p.receiptNumber}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {format(new Date(p.date), "dd MMM yyyy")}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={p.partyType === "CUSTOMER" ? "success" : "warning"}>
                        {p.partyType === "CUSTOMER" ? "Received" : "Paid Out"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-800">{p.partyName}</td>
                    <td className="px-4 py-3">{p.method}</td>
                    <td className="px-4 py-3 text-slate-500">
                      {p.referenceNumber || p.transactionRef || "—"}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums">
                      {formatINR(p.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </TableShell>
          )}
        </CardContent>
      </Card>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Record Payment">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Payment Direction *</Label>
              <Select
                value={form.partyType}
                onChange={(e) => {
                  const pt = e.target.value;
                  setForm({
                    ...form,
                    partyType: pt,
                    partyId: pt === "CUSTOMER" ? customers[0]?._id || "" : suppliers[0]?._id || "",
                  });
                }}
              >
                <option value="CUSTOMER">From Customer (In)</option>
                <option value="SUPPLIER">To Supplier (Out)</option>
              </Select>
            </div>
            <div>
              <Label>Method *</Label>
              <Select
                value={form.method}
                onChange={(e) => setForm({ ...form, method: e.target.value })}
              >
                <option value="CASH">Cash</option>
                <option value="UPI">UPI</option>
                <option value="BANK_TRANSFER">Bank Transfer</option>
                <option value="CHEQUE">Cheque</option>
              </Select>
            </div>
          </div>
          <div>
            <Label>{form.partyType === "CUSTOMER" ? "Customer *" : "Supplier *"}</Label>
            <Select
              required
              value={form.partyId}
              onChange={(e) => setForm({ ...form, partyId: e.target.value })}
            >
              <option value="">Select party</option>
              {partyOptions.map((o: any) => (
                <option key={o._id} value={o._id}>
                  {o.shopName || o.companyName} — Balance: {formatINR(o.currentBalance)}
                </option>
              ))}
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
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
          </div>
          <div>
            <Label>Transaction Ref / UTR</Label>
            <Input
              value={form.transactionRef}
              onChange={(e) => setForm({ ...form, transactionRef: e.target.value })}
            />
          </div>
          <div>
            <Label>Notes</Label>
            <Textarea
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={saving}>
              {saving ? "Saving..." : "Save Payment"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
