"use client";

import React, { useEffect, useState } from "react";
import { Download, Printer } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { PageHeader, LoadingState, TableShell } from "@/components/shared/page-helpers";
import { formatINR } from "@/lib/calculations/money";
import { format } from "date-fns";

type ReportTab = "sales" | "purchases" | "inventory" | "profit-loss";

export default function ReportsPage() {
  const [tab, setTab] = useState<ReportTab>("profit-loss");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  async function load(activeTab = tab) {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (from) qs.set("from", from);
      if (to) qs.set("to", to);
      const res = await fetch(`/api/reports/${activeTab}?${qs.toString()}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setData(json);
    } catch (err: any) {
      toast.error(err.message || "Failed to load report");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load(tab);
  }, [tab]);

  const s = data?.summary || {};

  return (
    <div className="space-y-4">
      <PageHeader
        title="Reports & Analytics"
        description="Real-time MongoDB aggregation reports for sales, purchases, stock valuation, and Profit & Loss."
        actions={
          <div className="flex gap-2 no-print">
            {tab !== "profit-loss" && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  window.location.href = `/api/reports/export?type=${tab}`;
                }}
              >
                <Download className="h-4 w-4" /> Export Excel
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={() => window.print()}>
              <Printer className="h-4 w-4" /> Print / PDF
            </Button>
          </div>
        }
      />

      <Card className="no-print">
        <div className="p-4 flex flex-wrap items-end justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ["profit-loss", "Profit & Loss"],
                ["sales", "Sales Report"],
                ["purchases", "Purchase Report"],
                ["inventory", "Inventory Valuation"],
              ] as const
            ).map(([key, label]) => (
              <Button
                key={key}
                size="sm"
                variant={tab === key ? "default" : "outline"}
                onClick={() => setTab(key)}
              >
                {label}
              </Button>
            ))}
          </div>
          {tab !== "inventory" && (
            <div className="flex items-end gap-2">
              <div>
                <Label>From</Label>
                <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="w-36" />
              </div>
              <div>
                <Label>To</Label>
                <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="w-36" />
              </div>
              <Button variant="primary" size="sm" onClick={() => load(tab)}>
                Apply
              </Button>
            </div>
          )}
        </div>
      </Card>

      <div className="print-area space-y-4">
        {loading ? (
          <LoadingState label="Computing aggregation report..." />
        ) : tab === "profit-loss" ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Income Statement (Profit &amp; Loss)</CardTitle>
                <CardDescription>
                  Revenue is separated from profit using COGS snapshot at sale time
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-600">Gross Sales (Incl. GST)</span>
                  <span className="tabular-nums font-medium">{formatINR(s.grossSales)}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-600">Taxable Revenue (Excl. GST)</span>
                  <span className="tabular-nums font-medium">{formatINR(s.revenue)}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-600">Less: Sales Returns</span>
                  <span className="tabular-nums text-red-600">- {formatINR(s.returns)}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-200 font-semibold">
                  <span>Net Revenue</span>
                  <span className="tabular-nums">{formatINR(s.netRevenue)}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-600">Less: Cost of Goods Sold (COGS)</span>
                  <span className="tabular-nums text-red-600">- {formatINR(s.cogs)}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-200 font-semibold text-emerald-700">
                  <span>Gross Profit ({s.grossMarginPct || 0}% margin)</span>
                  <span className="tabular-nums">{formatINR(s.grossProfit)}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-600">Less: Operating Expenses</span>
                  <span className="tabular-nums text-red-600">- {formatINR(s.operatingExpenses)}</span>
                </div>
                <div className="flex justify-between py-3 text-base font-bold rounded-lg bg-slate-50 px-3">
                  <span>Net Profit ({s.netMarginPct || 0}% margin)</span>
                  <span
                    className={`tabular-nums ${
                      (s.netProfit || 0) >= 0 ? "text-emerald-700" : "text-red-600"
                    }`}
                  >
                    {formatINR(s.netProfit)}
                  </span>
                </div>
              </CardContent>
            </Card>

            <div className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Working Capital</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2.5 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Receivables</span>
                    <span className="font-semibold text-amber-700 tabular-nums">
                      {formatINR(s.receivables)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Payables</span>
                    <span className="font-semibold text-red-600 tabular-nums">
                      {formatINR(s.payables)}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-slate-100 pt-2">
                    <span className="text-slate-500">GST Collected</span>
                    <span className="font-semibold tabular-nums">{formatINR(s.taxCollected)}</span>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Expenses by Category</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-xs">
                  {(data?.expensesByCategory || []).length === 0 ? (
                    <div className="text-slate-400">No expenses in period.</div>
                  ) : (
                    data.expensesByCategory.map((e: any) => (
                      <div key={e._id} className="flex justify-between">
                        <span className="text-slate-600">{e._id}</span>
                        <span className="font-medium tabular-nums">{formatINR(e.total)}</span>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        ) : tab === "inventory" ? (
          <Card>
            <CardHeader>
              <CardTitle>
                Inventory Valuation — {formatINR(s.totalValue)} ({s.totalSkus} SKUs, {s.lowStockCount} Low Stock)
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <TableShell>
                <thead className="bg-slate-50 text-[11px] uppercase text-slate-500 border-y border-slate-100">
                  <tr>
                    <th className="px-4 py-2.5">SKU</th>
                    <th className="px-4 py-2.5">Product</th>
                    <th className="px-4 py-2.5">Category</th>
                    <th className="px-4 py-2.5 text-right">Stock</th>
                    <th className="px-4 py-2.5 text-right">Cost Value</th>
                    <th className="px-4 py-2.5 text-right">Wholesale Value</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {(data?.rows || []).map((r: any) => (
                    <tr key={r._id}>
                      <td className="px-4 py-2.5 text-slate-500">{r.sku}</td>
                      <td className="px-4 py-2.5 font-medium">{r.name}</td>
                      <td className="px-4 py-2.5 text-slate-600">{r.categoryId?.name || "—"}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums">
                        {r.currentStock} {r.unitName}
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums">{formatINR(r.stockValue)}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums font-medium">
                        {formatINR(r.wholesaleValue)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </TableShell>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>
                {tab === "sales" ? "Sales Report" : "Purchase Report"} —{" "}
                {formatINR(s.grandTotal)} ({s.count} records)
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <TableShell>
                <thead className="bg-slate-50 text-[11px] uppercase text-slate-500 border-y border-slate-100">
                  <tr>
                    <th className="px-4 py-2.5">#</th>
                    <th className="px-4 py-2.5">Date</th>
                    <th className="px-4 py-2.5">{tab === "sales" ? "Customer" : "Supplier"}</th>
                    <th className="px-4 py-2.5 text-right">Taxable</th>
                    <th className="px-4 py-2.5 text-right">Tax</th>
                    <th className="px-4 py-2.5 text-right">Grand Total</th>
                    <th className="px-4 py-2.5 text-right">Due</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {(data?.rows || []).map((r: any) => (
                    <tr key={r._id}>
                      <td className="px-4 py-2.5 font-medium">
                        {r.invoiceNumber || r.purchaseNumber}
                      </td>
                      <td className="px-4 py-2.5">
                        {format(new Date(r.invoiceDate || r.purchaseDate), "dd MMM yyyy")}
                      </td>
                      <td className="px-4 py-2.5">
                        {r.customerId?.shopName || r.supplierId?.companyName || "—"}
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums">
                        {formatINR(r.taxableTotal)}
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums">{formatINR(r.taxTotal)}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums font-semibold">
                        {formatINR(r.grandTotal)}
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-amber-700">
                        {formatINR(r.dueAmount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </TableShell>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
