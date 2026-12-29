"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Printer, Pencil } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, Badge } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PageHeader, LoadingState } from "@/components/shared/page-helpers";
import { usePreferences } from "@/components/providers/AppPreferencesProvider";
import { formatINR } from "@/lib/calculations/money";
import { printBill } from "@/lib/utils/printBill";
import { format } from "date-fns";

export default function SaleDetailPage() {
  const { t, localize, formatMoney, formatDate, language } = usePreferences();
  const { id } = useParams<{ id: string }>();
  const [sale, setSale] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const res = await fetch(`/api/sales/${id}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setSale(data.item);
    } catch (err: any) {
      toast.error(err.message || "Failed to load sale");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [id]);

  async function handleFinalize() {
    setBusy(true);
    try {
      const res = await fetch(`/api/sales/${id}/finalize`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      toast.success("Sale finalized!");
      load();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <LoadingState />;
  if (!sale) return <div className="p-6 text-sm text-red-600">Sale not found.</div>;

  return (
    <div className="space-y-4">
      <PageHeader
        title={t("saleDetailsTitle")}
        description={`${t("date")}: ${formatDate(sale.invoiceDate)} • ${t("paymentMethod")}: ${sale.paymentMethod === "UPI" ? t("upi") : t("cash")}`}
        actions={
          <div className="flex flex-wrap gap-2">
            <Link href="/sales">
              <Button variant="outline">
                <ArrowLeft className="h-4 w-4" /> {t("back")}
              </Button>
            </Link>
            {sale.status === "DRAFT" && (
              <>
                <Link href={`/sales/${sale._id}/edit`}>
                  <Button variant="outline">
                    <Pencil className="h-4 w-4" /> {t("edit")}
                  </Button>
                </Link>
                <Button variant="primary" disabled={busy} onClick={handleFinalize}>
                  <CheckCircle2 className="h-4 w-4" />
                  {t("finalize")}
                </Button>
              </>
            )}
            <Button
              variant="outline"
              onClick={() =>
                printBill({
                  date: sale.invoiceDate,
                  paymentMethod: sale.paymentMethod || "CASH",
                  grandTotal: sale.grandTotal,
                  language,
                  items: (sale.items || []).map((it: any) => ({
                    productName: localize(it.productName),
                    quantity: it.quantity,
                    rate: it.rate,
                    total: it.total,
                  })),
                })
              }
            >
              <Printer className="h-4 w-4" /> {t("print")}
            </Button>
          </div>
        }
      />

      <Card>
        <CardContent className="p-6 space-y-6">
          <div className="flex flex-wrap justify-between gap-4 border-b border-slate-200 pb-4">
            <div className="text-xs text-slate-600 space-y-1">
              <div>
                <span className="font-semibold text-slate-900">{t("date")}:</span>{" "}
                {formatDate(sale.invoiceDate)}
              </div>
              <div>
                <span className="font-semibold text-slate-900">{t("paymentMethod")}:</span>{" "}
                {sale.paymentMethod === "UPI" ? t("upi") : t("cash")}
              </div>
            </div>
            <div>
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
            </div>
          </div>

          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-y border-slate-200 text-slate-600 uppercase text-[11px]">
                <th className="py-2.5 px-3 text-left">#</th>
                <th className="py-2.5 px-3 text-left">{t("products")}</th>
                <th className="py-2.5 px-3 text-right">{t("qty")}</th>
                <th className="py-2.5 px-3 text-right">{t("rate")}</th>
                <th className="py-2.5 px-3 text-right">{t("total")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(sale.items || []).map((it: any, idx: number) => (
                <tr key={idx}>
                  <td className="py-2.5 px-3">{idx + 1}</td>
                  <td className="py-2.5 px-3 font-medium text-slate-900">{localize(it.productName)}</td>
                  <td className="py-2.5 px-3 text-right tabular-nums">{it.quantity}</td>
                  <td className="py-2.5 px-3 text-right tabular-nums">{formatMoney(it.rate)}</td>
                  <td className="py-2.5 px-3 text-right font-semibold tabular-nums">
                    {formatMoney(it.total)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="flex justify-end">
            <div className="w-64 flex justify-between font-bold text-base border-t border-slate-200 pt-3">
              <span>{t("total")}</span>
              <span className="tabular-nums">{formatMoney(sale.grandTotal)}</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
