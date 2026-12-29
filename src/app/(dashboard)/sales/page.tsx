"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Eye, CheckCircle2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, Badge } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/modal";
import { PageHeader, LoadingState, EmptyState, TableShell } from "@/components/shared/page-helpers";
import { formatINR } from "@/lib/calculations/money";
import { format } from "date-fns";

export default function SalesPage() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<any>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    try {
      const res = await fetch("/api/sales");
      const data = await res.json();
      setItems(data.items || []);
    } catch {
      toast.error("Failed to load sales");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleFinalize(id: string) {
    setBusyId(id);
    try {
      const res = await fetch(`/api/sales/${id}/finalize`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to finalize sale");
      toast.success("Sale finalized! Stock reduced & GST invoice generated.");
      load();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    try {
      const res = await fetch(`/api/sales/${deleteTarget._id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      toast.success("Draft sale deleted");
      setDeleteTarget(null);
      load();
    } catch (err: any) {
      toast.error(err.message);
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Sales & Billing"
        description="Wholesale sales orders & GST invoices. Stock reduces atomically upon finalization."
        actions={
          <Link href="/sales/new">
            <Button variant="primary">
              <Plus className="h-4 w-4" />
              New Sale Invoice
            </Button>
          </Link>
        }
      />

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <LoadingState />
          ) : items.length === 0 ? (
            <EmptyState
              title="No sales invoices yet"
              description="Create a wholesale sales invoice to bill customers and track receivables."
              action={
                <Link href="/sales/new">
                  <Button>New Sale Invoice</Button>
                </Link>
              }
            />
          ) : (
            <TableShell>
              <thead className="bg-slate-50 text-[11px] uppercase text-slate-500 border-b border-slate-100">
                <tr>
                  <th className="px-4 py-3">Invoice #</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3 text-right">Total</th>
                  <th className="px-4 py-3 text-right">Paid</th>
                  <th className="px-4 py-3 text-right">Due</th>
                  <th className="px-4 py-3">Payment</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {items.map((sale) => (
                  <tr key={sale._id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-semibold text-blue-700">
                      <Link href={`/sales/${sale._id}`}>{sale.invoiceNumber}</Link>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {format(new Date(sale.invoiceDate), "dd MMM yyyy")}
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {sale.customerId?.shopName || sale.customerId?.name || "—"}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums">
                      {formatINR(sale.grandTotal)}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-emerald-700">
                      {formatINR(sale.paidAmount)}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-amber-700">
                      {formatINR(sale.dueAmount)}
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        variant={
                          sale.paymentStatus === "PAID"
                            ? "success"
                            : sale.paymentStatus === "PARTIAL"
                            ? "info"
                            : "neutral"
                        }
                      >
                        {sale.paymentStatus}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        variant={
                          sale.status === "FINALIZED"
                            ? "success"
                            : sale.status === "CANCELLED"
                            ? "danger"
                            : "warning"
                        }
                      >
                        {sale.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right space-x-1 whitespace-nowrap">
                      {sale.status === "DRAFT" && (
                        <Button
                          size="sm"
                          variant="primary"
                          disabled={busyId === sale._id}
                          onClick={() => handleFinalize(sale._id)}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Finalize
                        </Button>
                      )}
                      <Link href={`/sales/${sale._id}`}>
                        <Button variant="ghost" size="icon">
                          <Eye className="h-3.5 w-3.5" />
                        </Button>
                      </Link>
                      {sale.status === "DRAFT" && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-red-600 hover:bg-red-50"
                          onClick={() => setDeleteTarget(sale)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </TableShell>
          )}
        </CardContent>
      </Card>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        message={`Delete draft invoice "${deleteTarget?.invoiceNumber}"?`}
        confirmText="Delete"
      />
    </div>
  );
}
