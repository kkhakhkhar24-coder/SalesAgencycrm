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

export default function PurchasesPage() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<any>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    try {
      const res = await fetch("/api/purchases");
      const data = await res.json();
      setItems(data.items || []);
    } catch {
      toast.error("Failed to load purchases");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleReceive(id: string) {
    setBusyId(id);
    try {
      const res = await fetch(`/api/purchases/${id}/receive`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to receive stock");
      toast.success("Stock received & supplier balance updated!");
      load();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setBusyId(deleteTarget._id);
    try {
      const res = await fetch(`/api/purchases/${deleteTarget._id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Delete failed");
      toast.success("Draft purchase deleted");
      setDeleteTarget(null);
      load();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Purchases"
        description="Manage supplier purchase orders. Stock increases only when marked Received."
        actions={
          <Link href="/purchases/new">
            <Button variant="primary">
              <Plus className="h-4 w-4" />
              New Purchase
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
              title="No purchase orders yet"
              description="Create your first purchase order to restock inventory."
              action={
                <Link href="/purchases/new">
                  <Button>New Purchase</Button>
                </Link>
              }
            />
          ) : (
            <TableShell>
              <thead className="bg-slate-50 text-[11px] uppercase text-slate-500 border-b border-slate-100">
                <tr>
                  <th className="px-4 py-3">PO #</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Supplier</th>
                  <th className="px-4 py-3 text-right">Grand Total</th>
                  <th className="px-4 py-3 text-right">Paid</th>
                  <th className="px-4 py-3 text-right">Due</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {items.map((po) => (
                  <tr key={po._id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-semibold text-blue-700">
                      <Link href={`/purchases/${po._id}`}>{po.purchaseNumber}</Link>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {format(new Date(po.purchaseDate), "dd MMM yyyy")}
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {po.supplierId?.companyName || po.supplierId?.name || "—"}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums">
                      {formatINR(po.grandTotal)}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-emerald-700">
                      {formatINR(po.paidAmount)}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-amber-700">
                      {formatINR(po.dueAmount)}
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        variant={
                          po.status === "RECEIVED"
                            ? "success"
                            : po.status === "CANCELLED"
                            ? "danger"
                            : "warning"
                        }
                      >
                        {po.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right space-x-1 whitespace-nowrap">
                      {po.status === "DRAFT" && (
                        <Button
                          size="sm"
                          variant="primary"
                          disabled={busyId === po._id}
                          onClick={() => handleReceive(po._id)}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Receive
                        </Button>
                      )}
                      <Link href={`/purchases/${po._id}`}>
                        <Button variant="ghost" size="icon">
                          <Eye className="h-3.5 w-3.5" />
                        </Button>
                      </Link>
                      {po.status === "DRAFT" && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-red-600 hover:bg-red-50"
                          onClick={() => setDeleteTarget(po)}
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
        message={`Delete draft purchase order "${deleteTarget?.purchaseNumber}"?`}
        confirmText="Delete"
      />
    </div>
  );
}
