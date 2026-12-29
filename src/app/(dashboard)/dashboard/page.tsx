"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Package,
  FolderTree,
  TrendingUp,
  ShoppingCart,
  IndianRupee,
  RefreshCw,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, Badge } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PageHeader, LoadingState, TableShell } from "@/components/shared/page-helpers";
import { usePreferences } from "@/components/providers/AppPreferencesProvider";
import { getCached, setCached } from "@/lib/utils/clientCache";
import { formatINR } from "@/lib/calculations/money";
import { format } from "date-fns";

const LIGHT_PIE_COLORS = ["#1e40af", "#2563eb", "#0ea5e9", "#14b8a6", "#64748b", "#94a3b8"];
const DARK_PIE_COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#06b6d4", "#a855f7", "#ec4899"];

export default function DashboardPage() {
  const { theme, t, localize, formatMoney, formatDate, formatDigits } = usePreferences();
  const isDark = theme === "dark";
  const pieColors = isDark ? DARK_PIE_COLORS : LIGHT_PIE_COLORS;
  const gridColor = isDark ? "#334155" : "#e2e8f0";
  const axisColor = isDark ? "#cbd5e1" : "#64748b";
  const tooltipStyle = {
    backgroundColor: isDark ? "#0f172a" : "#ffffff",
    borderColor: isDark ? "#334155" : "#e2e8f0",
    color: isDark ? "#f1f5f9" : "#0f172a",
    borderRadius: "8px",
    fontSize: "12px",
  };

  const cachedDash = getCached<any>("dashboard");
  const [data, setData] = useState<any>(cachedDash ?? null);
  const [loading, setLoading] = useState(!cachedDash);

  async function load(showLoader = false) {
    if (showLoader) setLoading(true);
    try {
      const res = await fetch("/api/dashboard");
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to load dashboard");
      setData(json);
      setCached("dashboard", json);
    } catch (err: any) {
      toast.error(err.message || "Error loading dashboard");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load(!cachedDash);
  }, []);

  if (loading && !data) return <LoadingState label="Loading dashboard..." />;

  const s = data?.stats || {};
  const monthly = data?.charts?.monthly || [];
  const topProducts = (data?.charts?.topProducts || []).map((p: any) => ({
    ...p,
    name: localize(p.name),
  }));
  const categorySales = (data?.charts?.categorySales || []).map((c: any) => ({
    ...c,
    name: localize(c.name),
  }));

  const kpis = [
    { label: t("todaysSales"), value: formatMoney(s.todaySales), icon: TrendingUp, tone: "text-blue-600 bg-blue-50", href: "/sales" },
    { label: t("monthlySales"), value: formatMoney(s.monthlySales), icon: IndianRupee, tone: "text-emerald-600 bg-emerald-50", href: "/sales" },
    { label: t("totalSales"), value: formatDigits(s.totalSalesCount || 0), icon: ShoppingCart, tone: "text-indigo-600 bg-indigo-50", href: "/sales" },
    { label: t("products"), value: formatDigits(s.totalProducts || 0), icon: Package, tone: "text-sky-600 bg-sky-50", href: "/products" },
    { label: t("categories"), value: formatDigits(s.totalCategories || 0), icon: FolderTree, tone: "text-slate-700 bg-slate-100", href: "/categories" },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("dashboard")}
        description={t("dashboardDesc")}
        actions={
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => load(true)}>
              <RefreshCw className="h-3.5 w-3.5" />
              {t("refresh")}
            </Button>
            <Link href="/sales/new">
              <Button variant="primary" size="sm">
                {t("newSaleInvoice")}
              </Button>
            </Link>
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Link key={kpi.label} href={kpi.href}>
              <Card className="hover:border-blue-300 transition-colors h-full">
                <CardContent className="p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wide truncate">
                      {kpi.label}
                    </p>
                    <p className="text-lg font-semibold text-slate-900 mt-1 tabular-nums truncate">
                      {kpi.value}
                    </p>
                  </div>
                  <div className={`h-10 w-10 rounded-lg flex items-center justify-center shrink-0 ${kpi.tone}`}>
                    <Icon className="h-4.5 w-4.5" />
                  </div>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle>{t("monthlySalesTitle")}</CardTitle>
            <CardDescription>{t("monthlySalesDesc")}</CardDescription>
          </CardHeader>
          <CardContent className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthly}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                <XAxis dataKey="month" stroke={axisColor} tick={{ fontSize: 11, fill: axisColor }} />
                <YAxis stroke={axisColor} tick={{ fontSize: 11, fill: axisColor }} />
                <Tooltip
                  contentStyle={tooltipStyle}
                  itemStyle={{ color: isDark ? "#f1f5f9" : "#0f172a" }}
                  labelStyle={{ color: axisColor }}
                  cursor={{ fill: isDark ? "rgba(148, 163, 184, 0.1)" : "rgba(148, 163, 184, 0.15)" }}
                  formatter={(val: any) => formatMoney(Number(val))}
                />
                <Bar
                  dataKey="sales"
                  name="Sales"
                  fill={isDark ? "#3b82f6" : "#1e40af"}
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t("categoryWiseSales")}</CardTitle>
            <CardDescription>{t("categoryWiseSalesDesc")}</CardDescription>
          </CardHeader>
          <CardContent className="h-[280px]">
            {categorySales.length === 0 ? (
              <div className="flex items-center justify-center h-full text-xs text-slate-400">
                {t("noCategorySalesYet")}
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categorySales}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={88}
                    paddingAngle={2}
                    stroke="none"
                  >
                    {categorySales.map((_: any, idx: number) => (
                      <Cell key={idx} fill={pieColors[idx % pieColors.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={tooltipStyle}
                    itemStyle={{ color: isDark ? "#f1f5f9" : "#0f172a" }}
                    formatter={(val: any) => formatMoney(Number(val))}
                  />
                  <Legend wrapperStyle={{ fontSize: 11, color: axisColor }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle>{t("topSellingProducts")}</CardTitle>
            <CardDescription>{t("topSellingProductsDesc")}</CardDescription>
          </CardHeader>
          <CardContent className="h-[250px]">
            {topProducts.length === 0 ? (
              <div className="flex items-center justify-center h-full text-xs text-slate-400">
                {t("finalizeToSeeTop")}
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topProducts} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                  <XAxis type="number" stroke={axisColor} tick={{ fontSize: 11, fill: axisColor }} />
                  <YAxis
                    dataKey="name"
                    type="category"
                    width={130}
                    stroke={axisColor}
                    tick={{ fontSize: 11, fill: axisColor }}
                  />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    itemStyle={{ color: isDark ? "#f1f5f9" : "#0f172a" }}
                    labelStyle={{ color: axisColor }}
                    cursor={{ fill: isDark ? "rgba(148, 163, 184, 0.1)" : "rgba(148, 163, 184, 0.15)" }}
                    formatter={(val: any) => formatMoney(Number(val))}
                  />
                  <Bar
                    dataKey="revenue"
                    name="Sales"
                    fill={isDark ? "#38bdf8" : "#112240"}
                    radius={[0, 4, 4, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>{t("recentSales")}</CardTitle>
              <CardDescription>{t("recentSalesDesc")}</CardDescription>
            </div>
            <Link href="/sales" className="text-xs text-blue-600 hover:underline">
              {t("viewAll")}
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            <TableShell>
              <thead className="bg-slate-50 text-[11px] uppercase text-slate-500 border-y border-slate-100">
                <tr>
                  <th className="px-4 py-2.5">{t("date")}</th>
                  <th className="px-4 py-2.5">{t("products")}</th>
                  <th className="px-4 py-2.5 text-right">{t("total")}</th>
                  <th className="px-4 py-2.5">{t("status")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {(data?.recentSales || []).length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-6 text-center text-slate-400">
                      {t("noSalesYet")}
                    </td>
                  </tr>
                ) : (
                  data.recentSales.map((sale: any) => (
                    <tr key={sale._id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-2.5 whitespace-nowrap">
                        {formatDate(sale.invoiceDate)}
                      </td>
                      <td className="px-4 py-2.5 text-slate-700 truncate max-w-[180px]">
                        {(sale.items || []).map((it: any) => localize(it.productName)).join(", ") || "—"}
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums font-medium">
                        {formatMoney(sale.grandTotal)}
                      </td>
                      <td className="px-4 py-2.5">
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
                    </tr>
                  ))
                )}
              </tbody>
            </TableShell>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
