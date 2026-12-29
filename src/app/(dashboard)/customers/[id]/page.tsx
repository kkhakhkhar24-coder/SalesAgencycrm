"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Printer } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle, Badge } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PageHeader, LoadingState, TableShell } from "@/components/shared/page-helpers";
import { formatINR } from "@/lib/calculations/money";
import { format } from "date-fns";

export default function CustomerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(`/api/customers/${id}`);
        const json = await res.json();
        if (!res.ok) throw new Error(json.error);
        setData(json);
      } catch (err: any) {
        toast.error(err.message || "Failed to load customer ledger");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id]);

  if (loading) return <LoadingState />;
  if (!data?.customer) return <div className="text-sm text-slate-500">Customer not found.</div>;

  const { customer, ledger = [] } = data;

  return (
    <div className="space-y-4">
      <PageHeader
        title={customer.shopName}
        description={`Contact: ${customer.name} • ${customer.phone}${customer.gstin ? ` • GSTIN ${customer.gstin}` : ""}`}
        actions={
          <div className="flex gap-2 no-print">
            <Link href="/customers">
              <Button variant="outline" size="sm">
                <ArrowLeft className="h-4 w-4" /> Back
              </Button>
            </Link>
            <Button variant="primary" size="sm" onClick={() => window.print()}>
              <Printer className="h-4 w-4" /> Print Statement
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
        <Card>
          <CardContent className="p-4">
            <div className="text-[11px] text-slate-500">Opening Balance</div>
            <div className="text-base font-semibold mt-1">{formatINR(customer.openingBalance)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-[11px] text-slate-500">Closing Receivable</div>
            <div className="text-base font-semibold text-amber-700 mt-1">
              {formatINR(customer.currentBalance)}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-[11px] text-slate-500">Credit Limit</div>
            <div className="text-base font-semibold mt-1">{formatINR(customer.creditLimit)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-[11px] text-slate-500">Payment Terms</div>
            <div className="text-base font-semibold mt-1">{customer.paymentTerms || "—"}</div>
          </CardContent>
        </Card>
      </div>

      <Card className="print-area">
        <CardHeader>
          <CardTitle>Customer Ledger Statement</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <TableShell>
            <thead className="bg-slate-50 text-[11px] uppercase text-slate-500 border-y border-slate-100">
              <tr>
                <th className="px-4 py-2.5">Date</th>
                <th className="px-4 py-2.5">Type</th>
                <th className="px-4 py-2.5">Reference</th>
                <th className="px-4 py-2.5">Description</th>
                <th className="px-4 py-2.5 text-right">Debit (Sale)</th>
                <th className="px-4 py-2.5 text-right">Credit (Paid/Ret)</th>
                <th className="px-4 py-2.5 text-right">Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              <tr className="bg-slate-50/40">
                <td colSpan={6} className="px-4 py-2.5 font-medium text-slate-600">
                  Opening Balance
                </td>
                <td className="px-4 py-2.5 text-right font-semibold tabular-nums">
                  {formatINR(customer.openingBalance)}
                </td>
              </tr>
              {ledger.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-center text-slate-400">
                    No finalized ledger transactions yet.
                  </td>
                </tr>
              ) : (
                ledger.map((row: any, idx: number) => (
                  <tr key={idx} className="hover:bg-slate-50/60">
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      {format(new Date(row.date), "dd MMM yyyy")}
                    </td>
                    <td className="px-4 py-2.5">
                      <Badge
                        variant={
                          row.type === "SALE"
                            ? "info"
                            : row.type === "PAYMENT"
                            ? "success"
                            : "warning"
                        }
                      >
                        {row.type}
                      </Badge>
                    </td>
                    <td className="px-4 py-2.5 font-medium text-slate-800">{row.reference}</td>
                    <td className="px-4 py-2.5 text-slate-600">{row.description}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums">
                      {row.debit > 0 ? formatINR(row.debit) : "—"}
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums text-emerald-700">
                      {row.credit > 0 ? formatINR(row.credit) : "—"}
                    </td>
                    <td className="px-4 py-2.5 text-right font-semibold tabular-nums">
                      {formatINR(row.balance)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </TableShell>
        </CardContent>
      </Card>
    </div>
  );
}
