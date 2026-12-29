"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Package,
  FolderTree,
  Users,
  Truck,
  TrendingUp,
  ShoppingBag,
  Wallet,
  AlertTriangle,
  ArrowUpRight,
  ArrowDownRight,
  Receipt,
  IndianRupee,
  RefreshCw,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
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
import { formatINR } from "@/lib/calculations/money";
import { format } from "date-fns";

const PIE_COLORS = ["#1e40af", "#2563eb", "#0ea5e9", "#14b8a6", "#64748b", "#94a3b8"];

export default function DashboardPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try {
      const res = await fetch("/api/dashboard");
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to load dashboard");
      setData(json);
    } catch (err: any) {
      toast.error(err.message || "Error loading dashboard");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  if (loading && !data) return <LoadingState label="Loading ERP analytics from MongoDB..." />;

  const s = data?.stats || {};
  const monthly = data?.charts?.monthly || [];
  const topProducts = data?.charts?.topProducts || [];
  const categorySales = data?.charts?.categorySales || [];

  const primaryKpis = [
    { label: "Today's Sales", value: formatINR(s.todaySales), icon: TrendingUp, tone: "text-blue-600 bg-blue-50" },
    { label: "Today's Purchases", value: formatINR(s.todayPurchases), icon: ShoppingBag, tone: "text-slate-700 bg-slate-100" },
    { label: "Monthly Sales", value: formatINR(s.monthlySales), icon: IndianRupee, tone: "text-emerald-600 bg-emerald-50" },
    { label: "Monthly Purchases", value: formatINR(s.monthlyPurchases), icon: ShoppingBag, tone: "text-indigo-600 bg-indigo-50" },
    { label: "Inventory Value", value: formatINR(s.inventoryValue), icon: Package, tone: "text-sky-600 bg-sky-50" },
    { label: "Gross Profit (Mo.)", value: formatINR(s.grossProfit), icon: ArrowUpRight, tone: "text-emerald-600 bg-emerald-50" },
    { label: "Total Expenses (Mo.)", value: formatINR(s.totalExpenses), icon: Receipt, tone: "text-amber-600 bg-amber-50" },
    { label: "Net Profit (Mo.)", value: formatINR(s.netProfit), icon: Wallet, tone: s.netProfit >= 0 ? "text-emerald-700 bg-emerald-50" : "text-red-600 bg-red-50" },
  ];

  const secondaryKpis = [
    { label: "Receivables", value: formatINR(s.outstandingReceivables), icon: ArrowDownRight, href: "/customers" },
    { label: "Payables", value: formatINR(s.outstandingPayables), icon: ArrowUpRight, href: "/suppliers" },
    { label: "Low Stock Alerts", value: String(s.lowStockCount || 0), icon: AlertTriangle, href: "/inventory" },
    { label: "Products", value: String(s.totalProducts || 0), icon: Package, href: "/products" },
    { label: "Categories", value: String(s.totalCategories || 0), icon: FolderTree, href: "/categories" },
    { label: "Customers", value: String(s.totalCustomers || 0), icon: Users, href: "/customers" },
    { label: "Suppliers", value: String(s.totalSuppliers || 0), icon: Truck, href: "/suppliers" },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard Overview"
        description="Live wholesale KPIs, cash flow, inventory alerts, and transactions calculated from MongoDB."
        actions={
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={load}>
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </Button>
            <Link href="/sales/new">
              <Button variant="primary" size="sm">
                New Sale Invoice
              </Button>
            </Link>
          </div>
        }
      />

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {primaryKpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Card key={kpi.label}>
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
          );
        })}
      </div>

      {/* Compact Secondary KPI Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        {secondaryKpis.map((k) => {
          const Icon = k.icon;
          return (
            <Link key={k.label} href={k.href}>
              <Card className="hover:border-blue-300 transition-colors h-full">
                <CardContent className="p-3.5">
                  <div className="flex items-center justify-between text-slate-400 mb-1">
                    <span className="text-[11px] font-medium text-slate-500">{k.label}</span>
                    <Icon className="h-3.5 w-3.5" />
                  </div>
                  <div className="text-sm font-semibold text-slate-900 tabular-nums">{k.value}</div>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Monthly Sales vs Purchases</CardTitle>
            <CardDescription>Last 6 months finalized trade volume (INR)</CardDescription>
          </CardHeader>
          <CardContent className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthly}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(val: any) => formatINR(Number(val))} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="sales" name="Sales" fill="#1e40af" radius={[4, 4, 0, 0]} />
                <Bar dataKey="purchases" name="Purchases" fill="#64748b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Revenue, Expenses &amp; Net Profit</CardTitle>
            <CardDescription>Monthly P&amp;L trend excluding GST (INR)</CardDescription>
          </CardHeader>
          <CardContent className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthly}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(val: any) => formatINR(Number(val))} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line type="monotone" dataKey="revenue" name="Revenue" stroke="#2563eb" strokeWidth={2} />
                <Line type="monotone" dataKey="expenses" name="Expenses" stroke="#f59e0b" strokeWidth={2} />
                <Line type="monotone" dataKey="netProfit" name="Net Profit" stroke="#10b981" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Top-Selling Products</CardTitle>
            <CardDescription>Highest revenue SKUs from finalized sales</CardDescription>
          </CardHeader>
          <CardContent className="h-[250px]">
            {topProducts.length === 0 ? (
              <div className="flex items-center justify-center h-full text-xs text-slate-400">
                Finalize sales invoices to see top-selling products.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topProducts} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis type="number" tick={{ fontSize: 11 }} />
                  <YAxis dataKey="name" type="category" width={130} tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(val: any) => formatINR(Number(val))} />
                  <Bar dataKey="revenue" name="Revenue" fill="#112240" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Category-Wise Sales</CardTitle>
            <CardDescription>Revenue share by category</CardDescription>
          </CardHeader>
          <CardContent className="h-[250px]">
            {categorySales.length === 0 ? (
              <div className="flex items-center justify-center h-full text-xs text-slate-400">
                No finalized category sales yet.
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
                    innerRadius={50}
                    outerRadius={82}
                    paddingAngle={2}
                  >
                    {categorySales.map((_: any, idx: number) => (
                      <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(val: any) => formatINR(Number(val))} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Bottom Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Recent Sales Invoices</CardTitle>
              <CardDescription>Latest wholesale billing entries</CardDescription>
            </div>
            <Link href="/sales" className="text-xs text-blue-600 hover:underline">
              View all
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            <TableShell>
              <thead className="bg-slate-50 text-[11px] uppercase text-slate-500 border-y border-slate-100">
                <tr>
                  <th className="px-4 py-2.5">Invoice</th>
                  <th className="px-4 py-2.5">Customer</th>
                  <th className="px-4 py-2.5 text-right">Total</th>
                  <th className="px-4 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {(data?.recentSales || []).length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-6 text-center text-slate-400">
                      No sales recorded yet.
                    </td>
                  </tr>
                ) : (
                  data.recentSales.map((sale: any) => (
                    <tr key={sale._id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-2.5 font-medium text-blue-700">
                        <Link href={`/sales/${sale._id}`}>{sale.invoiceNumber}</Link>
                      </td>
                      <td className="px-4 py-2.5 text-slate-700">
                        {sale.customerId?.shopName || sale.customerId?.name || "—"}
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums font-medium">
                        {formatINR(sale.grandTotal)}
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
                          {sale.status}
                        </Badge>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </TableShell>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Low Stock Alerts</CardTitle>
              <CardDescription>Products at or below minimum threshold</CardDescription>
            </div>
            <Link href="/inventory" className="text-xs text-blue-600 hover:underline">
              Manage stock
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            <TableShell>
              <thead className="bg-slate-50 text-[11px] uppercase text-slate-500 border-y border-slate-100">
                <tr>
                  <th className="px-4 py-2.5">Product</th>
                  <th className="px-4 py-2.5">SKU</th>
                  <th className="px-4 py-2.5 text-right">Stock</th>
                  <th className="px-4 py-2.5 text-right">Min</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {(data?.lowStockProducts || []).length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-6 text-center text-emerald-600">
                      All products are adequately stocked.
                    </td>
                  </tr>
                ) : (
                  data.lowStockProducts.map((p: any) => (
                    <tr key={p._id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-2.5 font-medium text-slate-800">{p.name}</td>
                      <td className="px-4 py-2.5 text-slate-500">{p.sku}</td>
                      <td className="px-4 py-2.5 text-right font-semibold text-red-600 tabular-nums">
                        {p.currentStock} {p.unitName}
                      </td>
                      <td className="px-4 py-2.5 text-right text-slate-500 tabular-nums">
                        {p.minStock}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </TableShell>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activities */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Activities</CardTitle>
          <CardDescription>Audit trail of latest system actions</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y divide-slate-100">
            {(data?.recentActivities || []).length === 0 ? (
              <div className="px-5 py-6 text-xs text-slate-400 text-center">
                No audit activities logged yet.
              </div>
            ) : (
              data.recentActivities.map((act: any) => (
                <div key={act._id} className="px-5 py-3 flex items-center justify-between gap-4 text-xs">
                  <div className="min-w-0">
                    <span className="font-semibold text-slate-800">{act.userName || "System"}</span>{" "}
                    <span className="text-slate-600">{act.details || `${act.action} on ${act.entityType}`}</span>
                  </div>
                  <div className="text-[11px] text-slate-400 whitespace-nowrap">
                    {format(new Date(act.createdAt), "dd MMM, HH:mm")}
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
