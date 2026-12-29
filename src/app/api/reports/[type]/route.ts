import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { Sale } from "@/models/Sale";
import { Purchase } from "@/models/Purchase";
import { Product } from "@/models/Product";
import { Expense } from "@/models/Expense";
import { Customer } from "@/models/Customer";
import { Supplier } from "@/models/Supplier";
import { SalesReturn } from "@/models/SalesReturn";
import { requireApiAuth } from "@/lib/auth";
import { handleApiError } from "@/lib/utils/api";
import { round2 } from "@/lib/calculations/money";

export async function GET(req: NextRequest, { params }: { params: Promise<{ type: string }> }) {
  const auth = await requireApiAuth("reports:view");
  if (auth.errorResponse) return auth.errorResponse;

  try {
    await connectDB();
    const { type } = await params;
    const sp = req.nextUrl.searchParams;
    const fromStr = sp.get("from");
    const toStr = sp.get("to");

    const dateFilter: Record<string, any> = {};
    if (fromStr) dateFilter.$gte = new Date(fromStr);
    if (toStr) {
      const to = new Date(toStr);
      to.setHours(23, 59, 59, 999);
      dateFilter.$lte = to;
    }

    if (type === "sales") {
      const match: Record<string, any> = { status: "FINALIZED" };
      if (Object.keys(dateFilter).length) match.invoiceDate = dateFilter;

      const sales = await Sale.find(match)
        .populate("customerId", "name shopName")
        .sort({ invoiceDate: -1 })
        .lean();

      const summary = sales.reduce(
        (acc, s: any) => ({
          count: acc.count + 1,
          taxable: round2(acc.taxable + (s.taxableTotal || 0)),
          tax: round2(acc.tax + (s.taxTotal || 0)),
          grandTotal: round2(acc.grandTotal + (s.grandTotal || 0)),
          paid: round2(acc.paid + (s.paidAmount || 0)),
          due: round2(acc.due + (s.dueAmount || 0)),
        }),
        { count: 0, taxable: 0, tax: 0, grandTotal: 0, paid: 0, due: 0 }
      );

      return NextResponse.json({ rows: sales, summary });
    }

    if (type === "purchases") {
      const match: Record<string, any> = { status: "RECEIVED" };
      if (Object.keys(dateFilter).length) match.purchaseDate = dateFilter;

      const purchases = await Purchase.find(match)
        .populate("supplierId", "name companyName")
        .sort({ purchaseDate: -1 })
        .lean();

      const summary = purchases.reduce(
        (acc, p: any) => ({
          count: acc.count + 1,
          taxable: round2(acc.taxable + (p.taxableTotal || 0)),
          tax: round2(acc.tax + (p.taxTotal || 0)),
          grandTotal: round2(acc.grandTotal + (p.grandTotal || 0)),
          paid: round2(acc.paid + (p.paidAmount || 0)),
          due: round2(acc.due + (p.dueAmount || 0)),
        }),
        { count: 0, taxable: 0, tax: 0, grandTotal: 0, paid: 0, due: 0 }
      );

      return NextResponse.json({ rows: purchases, summary });
    }

    if (type === "inventory") {
      const products = await Product.find()
        .populate("categoryId", "name")
        .populate("brandId", "name")
        .sort({ name: 1 })
        .lean();

      let totalValue = 0;
      let totalRetailValue = 0;
      let lowStockCount = 0;

      const rows = products.map((p: any) => {
        const val = round2(Math.max(0, p.currentStock) * (p.purchasePrice || 0));
        const rVal = round2(Math.max(0, p.currentStock) * (p.wholesalePrice || 0));
        totalValue += val;
        totalRetailValue += rVal;
        if (p.currentStock <= p.minStock) lowStockCount++;
        return { ...p, stockValue: val, wholesaleValue: rVal };
      });

      return NextResponse.json({
        rows,
        summary: {
          totalSkus: rows.length,
          totalValue: round2(totalValue),
          potentialRevenue: round2(totalRetailValue),
          lowStockCount,
        },
      });
    }

    if (type === "profit-loss") {
      const saleMatch: Record<string, any> = { status: "FINALIZED" };
      const retMatch: Record<string, any> = { status: "APPROVED" };
      const expMatch: Record<string, any> = {};
      if (Object.keys(dateFilter).length) {
        saleMatch.invoiceDate = dateFilter;
        retMatch.returnDate = dateFilter;
        expMatch.date = dateFilter;
      }

      const [salesAgg, retAgg, expAgg, recAgg, payAgg, expByCat] = await Promise.all([
        Sale.aggregate([
          { $match: saleMatch },
          {
            $group: {
              _id: null,
              revenue: { $sum: "$taxableTotal" },
              grossSales: { $sum: "$grandTotal" },
              discounts: { $sum: "$discountTotal" },
              taxCollected: { $sum: "$taxTotal" },
              cogs: { $sum: "$cogsTotal" },
            },
          },
        ]),
        SalesReturn.aggregate([
          { $match: retMatch },
          {
            $group: {
              _id: null,
              returns: { $sum: "$totalAmount" },
              cogsReversed: { $sum: "$cogsReversed" },
            },
          },
        ]),
        Expense.aggregate([
          { $match: expMatch },
          { $group: { _id: null, total: { $sum: "$amount" } } },
        ]),
        Customer.aggregate([
          { $match: { currentBalance: { $gt: 0 } } },
          { $group: { _id: null, total: { $sum: "$currentBalance" } } },
        ]),
        Supplier.aggregate([
          { $match: { currentBalance: { $gt: 0 } } },
          { $group: { _id: null, total: { $sum: "$currentBalance" } } },
        ]),
        Expense.aggregate([
          { $match: expMatch },
          { $group: { _id: "$categoryName", total: { $sum: "$amount" } } },
          { $sort: { total: -1 } },
        ]),
      ]);

      const revenue = round2(salesAgg[0]?.revenue ?? 0);
      const returns = round2(retAgg[0]?.returns ?? 0);
      const netRevenue = round2(revenue - returns);
      const cogs = round2((salesAgg[0]?.cogs ?? 0) - (retAgg[0]?.cogsReversed ?? 0));
      const grossProfit = round2(netRevenue - cogs);
      const operatingExpenses = round2(expAgg[0]?.total ?? 0);
      const netProfit = round2(grossProfit - operatingExpenses);

      return NextResponse.json({
        summary: {
          grossSales: round2(salesAgg[0]?.grossSales ?? 0),
          revenue,
          returns,
          netRevenue,
          discounts: round2(salesAgg[0]?.discounts ?? 0),
          taxCollected: round2(salesAgg[0]?.taxCollected ?? 0),
          cogs,
          grossProfit,
          grossMarginPct: netRevenue > 0 ? round2((grossProfit / netRevenue) * 100) : 0,
          operatingExpenses,
          netProfit,
          netMarginPct: netRevenue > 0 ? round2((netProfit / netRevenue) * 100) : 0,
          receivables: round2(recAgg[0]?.total ?? 0),
          payables: round2(payAgg[0]?.total ?? 0),
        },
        expensesByCategory: expByCat,
      });
    }

    return NextResponse.json({ error: "Unknown report type" }, { status: 400 });
  } catch (err) {
    return handleApiError(err);
  }
}
