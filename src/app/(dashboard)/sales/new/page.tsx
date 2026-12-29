"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Plus, Trash2, ArrowLeft, Printer } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { LocalizedDatePicker } from "@/components/ui/date-picker";
import { PageHeader, LoadingState } from "@/components/shared/page-helpers";
import { usePreferences } from "@/components/providers/AppPreferencesProvider";
import { getCached, setCached, invalidateCache } from "@/lib/utils/clientCache";
import { calculateLineItem, calculateDocumentTotals, formatINR } from "@/lib/calculations/money";
import { printBill } from "@/lib/utils/printBill";

interface Line {
  productId: string;
  quantity: number;
  qtyInput: string;
  rate: number;
  rateInput: string;
  discountPercent: number;
  taxRate: number;
  cessRate: number;
}

export default function NewSalePage() {
  const { t, localize, formatMoney, formatDigits, language } = usePreferences();
  const router = useRouter();
  const cachedProds = getCached<any[]>("products:all") || [];
  const [products, setProducts] = useState<any[]>(cachedProds);
  const [loading, setLoading] = useState(cachedProds.length === 0);
  const [saving, setSaving] = useState(false);

  const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().slice(0, 10));
  const [paymentMethod, setPaymentMethod] = useState("CASH");
  const [lines, setLines] = useState<Line[]>(() => {
    const p = cachedProds[0];
    if (!p) return [];
    const initRate = p.wholesalePrice > 0 ? Number(p.wholesalePrice) : 1;
    return [
      {
        productId: p._id,
        quantity: 1,
        qtyInput: "1",
        rate: initRate,
        rateInput: String(initRate),
        discountPercent: 0,
        taxRate: 0,
        cessRate: 0,
      },
    ];
  });

  useEffect(() => {
    async function load() {
      try {
        const pRes = await fetch("/api/products?limit=200");
        const pData = await pRes.json();
        const nextProds = pData.items || [];
        setProducts(nextProds);
        setCached("products:all", nextProds);
        if (nextProds[0]) {
          setLines((prev) => {
            if (prev.length > 0) return prev;
            const p = nextProds[0];
            const initRate = p.wholesalePrice > 0 ? Number(p.wholesalePrice) : 1;
            return [
              {
                productId: p._id,
                quantity: 1,
                qtyInput: "1",
                rate: initRate,
                rateInput: String(initRate),
                discountPercent: 0,
                taxRate: 0,
                cessRate: 0,
              },
            ];
          });
        }
      } catch {
        toast.error("Failed to load products");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  function addLine() {
    const p = products[0];
    if (!p) return;
    const initRate = p.wholesalePrice > 0 ? Number(p.wholesalePrice) : 1;
    setLines([
      ...lines,
      {
        productId: p._id,
        quantity: 1,
        qtyInput: "1",
        rate: initRate,
        rateInput: String(initRate),
        discountPercent: 0,
        taxRate: 0,
        cessRate: 0,
      },
    ]);
  }

  function updateLine(idx: number, patch: Partial<Line>) {
    setLines(
      lines.map((l, i) => {
        if (i !== idx) return l;
        const next = { ...l, ...patch };
        if (patch.productId) {
          const p = products.find((x) => x._id === patch.productId);
          if (p) {
            const initRate = p.wholesalePrice > 0 ? Number(p.wholesalePrice) : 1;
            next.rate = initRate;
            next.rateInput = String(initRate);
            next.taxRate = 0;
            next.cessRate = 0;
          }
        }
        return next;
      })
    );
  }

  const calcs = lines.map((l) => calculateLineItem(l, false));
  const totals = calculateDocumentTotals(calcs, 0, false);

  function validateForm(): boolean {
    if (!invoiceDate || !paymentMethod || lines.length === 0) {
      toast.error("Please fill all fields before proceeding.");
      return false;
    }
    const invalidLine = lines.some(
      (l) =>
        !l.productId ||
        !l.qtyInput ||
        !Number.isInteger(l.quantity) ||
        l.quantity < 1 ||
        !l.rateInput ||
        !Number.isFinite(l.rate) ||
        l.rate <= 0
    );
    if (invalidLine) {
      toast.error("Please fill all fields (Product, Qty >= 1, and Rate > 0) before proceeding.");
      return false;
    }
    return true;
  }

  function handlePrintBill() {
    if (!validateForm()) return;
    printBill({
      date: invoiceDate,
      paymentMethod,
      grandTotal: totals.grandTotal,
      language,
      items: lines.map((l, idx) => {
        const prod = products.find((p) => p._id === l.productId);
        return {
          productName: localize(prod?.name) || "Product",
          quantity: l.quantity,
          rate: l.rate,
          total: calcs[idx]?.total || 0,
        };
      }),
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validateForm()) return;
    setSaving(true);
    try {
      const res = await fetch("/api/sales", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerId: null,
          invoiceDate,
          dueDate: null,
          isInterState: false,
          paidAmount: 0,
          paymentMethod,
          items: lines,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create sale");
      toast.success("Sales invoice saved");
      invalidateCache("sales:");
      invalidateCache("dashboard");
      router.push("/sales");
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <LoadingState />;

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <PageHeader
        title={t("newSalesInvoiceTitle")}
        description={t("newSalesInvoiceDesc")}
        actions={
          <Link href="/sales">
            <Button type="button" variant="outline">
              <ArrowLeft className="h-4 w-4" /> {t("back")}
            </Button>
          </Link>
        }
      />

      <Card>
        <CardContent className="p-5">
          <div className="max-w-xs">
            <Label>{t("date")}</Label>
            <LocalizedDatePicker value={invoiceDate} onChange={setInvoiceDate} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>{t("invoiceLineItems")}</CardTitle>
          <Button type="button" size="sm" variant="outline" onClick={addLine}>
            <Plus className="h-3.5 w-3.5" /> {t("addProduct")}
          </Button>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full min-w-[560px] text-xs">
            <thead className="bg-slate-50 text-[11px] uppercase text-slate-500 border-y border-slate-100">
              <tr>
                <th className="px-3 py-2.5 text-left min-w-[230px]">{t("products")}</th>
                <th className="px-2 py-2.5 w-24">{t("qty")}</th>
                <th className="px-2 py-2.5 w-28">{t("rateInr")}</th>
                <th className="px-3 py-2.5 text-right w-28">{t("total")}</th>
                <th className="px-2 py-2.5 w-10"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {lines.map((line, idx) => (
                <tr key={idx}>
                  <td className="px-3 py-2">
                    <Select
                      value={line.productId}
                      onChange={(e) => updateLine(idx, { productId: e.target.value })}
                    >
                      {products.map((p) => (
                        <option key={p._id} value={p._id}>
                          {localize(p.name)}
                        </option>
                      ))}
                    </Select>
                  </td>
                  <td className="px-2 py-2">
                    <Input
                      type="text"
                      inputMode="numeric"
                      value={formatDigits(line.qtyInput)}
                      onChange={(e) => {
                        const normalized = e.target.value.replace(/[૦-૯]/g, (d) =>
                          String("૦૧૨૩૪૫૬૭૮૯".indexOf(d))
                        );
                        const digits = normalized.replace(/[^0-9]/g, "");
                        if (digits === "") {
                          updateLine(idx, { qtyInput: "", quantity: 0 });
                          return;
                        }
                        const num = parseInt(digits, 10);
                        updateLine(idx, {
                          qtyInput: num === 0 ? "1" : String(num),
                          quantity: num < 1 ? 1 : num,
                        });
                      }}
                      onBlur={() => {
                        if (!line.qtyInput || line.quantity < 1) {
                          updateLine(idx, { qtyInput: "1", quantity: 1 });
                        }
                      }}
                    />
                  </td>
                  <td className="px-2 py-2">
                    <Input
                      type="text"
                      inputMode="decimal"
                      required
                      value={formatDigits(line.rateInput)}
                      onChange={(e) => {
                        const normalized = e.target.value.replace(/[૦-૯]/g, (d) =>
                          String("૦૧૨૩૪૫૬૭૮૯".indexOf(d))
                        );
                        const raw = normalized.replace(/[^0-9.]/g, "");
                        const parts = raw.split(".");
                        const clean =
                          parts.length > 2 ? `${parts[0]}.${parts.slice(1).join("")}` : raw;
                        const parsed = parseFloat(clean);
                        updateLine(idx, {
                          rateInput: clean,
                          rate: Number.isFinite(parsed) ? parsed : 0,
                        });
                      }}
                    />
                  </td>
                  <td className="px-3 py-2 text-right font-semibold tabular-nums">
                    {formatMoney(calcs[idx]?.total || 0)}
                  </td>
                  <td className="px-2 py-2">
                    {lines.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="text-red-500"
                        onClick={() => setLines(lines.filter((_, i) => i !== idx))}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardContent className="p-5">
            <div className="max-w-xs">
              <Label>{t("paymentMethod")}</Label>
              <Select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
              >
                <option value="CASH">{t("cash")}</option>
                <option value="UPI">{t("upi")}</option>
              </Select>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 space-y-2 text-sm">
            <div className="flex justify-between font-bold text-base">
              <span>{t("total")}</span>
              <span className="tabular-nums">{formatMoney(totals.grandTotal)}</span>
            </div>
            <div className="pt-3 flex flex-wrap justify-end gap-2">
              <Button type="button" variant="outline" size="lg" onClick={handlePrintBill}>
                <Printer className="h-4 w-4" />
                {t("printBill")}
              </Button>
              <Button type="submit" variant="primary" size="lg" disabled={saving}>
                {saving ? t("saving") : t("saveDraftInvoice")}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </form>
  );
}
