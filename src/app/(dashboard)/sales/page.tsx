"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Eye, CheckCircle2, Trash2, Printer, Pencil } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, Badge } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/modal";
import { PageHeader, LoadingState, EmptyState, TableShell } from "@/components/shared/page-helpers";
import { usePreferences } from "@/components/providers/AppPreferencesProvider";
import { getCached, setCached, invalidateCache } from "@/lib/utils/clientCache";
import { formatINR } from "@/lib/calculations/money";
import { printBill } from "@/lib/utils/printBill";
import { format } from "date-fns";

export default function SalesPage() {
  const { t, localize, formatMoney, formatDate, formatDigits } = usePreferences();
  const cachedSales = getCached<any[]>("sales:all") || [];
  const [items, setItems] = useState<any[]>(cachedSales);
  const [loading, setLoading] = useState(cachedSales.length === 0);
  const [deleteTarget, setDeleteTarget] = useState<any>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function load(silent = false) {
    if (!silent && items.length === 0) setLoading(true);
    try {
      const res = await fetch("/api/sales");
      const data = await res.json();
      const next = data.items || [];
      setItems(next);
      setCached("sales:all", next);
    } catch {
      toast.error("Failed to load sales");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load(cachedSales.length > 0);
  }, []);

  async function handleFinalize(id: string) {
    setBusyId(id);
    try {
      const res = await fetch(`/api/sales/${id}/finalize`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to finalize sale");
      toast.success("Sale finalized! Stock reduced & GST invoice generated.");
      invalidateCache("sales:");
      invalidateCache("dashboard");
      load(true);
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
      invalidateCache("sales:");
      invalidateCache("dashboard");
      setDeleteTarget(null);
      load(true);
    } catch (err: any) {
      toast.error(err.message);
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title={t("salesTitle")}
        description={t("salesDesc")}
        actions={
          <Link href="/sales/new">
            <Button variant="primary">
              <Plus className="h-4 w-4" />
              {t("newSaleInvoice")}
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
              title={t("noSalesTitle")}
              description={t("noSalesDesc")}
              action={
                <Link href="/sales/new">
                  <Button>{t("newSaleInvoice")}</Button>
                </Link>
              }
            />
          ) : (
            <TableShell>
              <thead className="bg-slate-50 text-[11px] uppercase text-slate-500 border-b border-slate-100">
                <tr>
                  <th className="px-4 py-3">{t("date")}</th>
                  <th className="px-4 py-3">{t("products")}</th>
                  <th className="px-4 py-3 text-right">{t("qty")}</th>
                  <th className="px-4 py-3 text-right">{t("rate")}</th>
                  <th className="px-4 py-3">{t("paymentMethod")}</th>
                  <th className="px-4 py-3 text-right">{t("total")}</th>
                  <th className="px-4 py-3">{t("status")}</th>
                  <th className="px-4 py-3 text-right">{t("actions")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {items.map((sale) => (
                  <tr key={sale._id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 whitespace-nowrap">
                      {formatDate(sale.invoiceDate)}
                    </td>
                    <td className="px-4 py-3 text-slate-900 font-medium">
                      <div className="space-y-0.5">
                        {(sale.items || []).map((it: any, idx: number) => (
                          <div key={idx}>{localize(it.productName)}</div>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-slate-700">
                      <div className="space-y-0.5">
                        {(sale.items || []).map((it: any, idx: number) => (
                          <div key={idx}>{formatDigits(it.quantity)}</div>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-slate-700">
                      <div className="space-y-0.5">
                        {(sale.items || []).map((it: any, idx: number) => (
                          <div key={idx}>{formatMoney(it.rate)}</div>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="neutral">
                        {sale.paymentMethod === "UPI" ? t("upi") : t("cash")}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums">
                      {formatMoney(sale.grandTotal)}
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
                        {sale.status === "FINALIZED"
                          ? t("finalized")
                          : sale.status === "CANCELLED"
                          ? t("cancelled")
                          : t("draft")}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right space-x-1 whitespace-nowrap">
                      {sale.status === "DRAFT" && (
                        <>
                          <Button
                            size="sm"
                            variant="primary"
                            disabled={busyId === sale._id}
                            onClick={() => handleFinalize(sale._id)}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            {t("finalize")}
                          </Button>
                          <Link href={`/sales/${sale._id}/edit`}>
                            <Button variant="ghost" size="icon" title="Edit Draft">
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                          </Link>
                        </>
                      )}
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Print Bill"
                        onClick={() =>
                          printBill({
                            date: sale.invoiceDate,
                            paymentMethod: sale.paymentMethod || "CASH",
                            grandTotal: sale.grandTotal,
                            language: (localStorage.getItem("erp_lang") as "en" | "gu") || "en",
                            items: (sale.items || []).map((it: any) => ({
                              productName: localize(it.productName),
                              quantity: it.quantity,
                              rate: it.rate,
                              total: it.total,
                            })),
                          })
                        }
                      >
                        <Printer className="h-3.5 w-3.5" />
                      </Button>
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
        message={t("deleteSaleConfirm")}
        confirmText={t("delete")}
      />
    </div>
  );
}
