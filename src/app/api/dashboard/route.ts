import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { requireApiAuth } from "@/lib/auth";
import { handleApiError } from "@/lib/utils/api";
import { Product } from "@/models/Product";
import { Category } from "@/models/Category";
import { Customer } from "@/models/Customer";
import { Supplier } from "@/models/Supplier";
import { Sale } from "@/models/Sale";
import { Purchase } from "@/models/Purchase";
import { Payment } from "@/models/Payment";
import { Expense } from "@/models/Expense";
import { AuditLog } from "@/models/AuditLog";
import { round2 } from "@/lib/calculations/money";
import { startOfDay, startOfMonth, subMonths, format } from "date-fns";

export async function GET() {
  const auth = await requireApiAuth("dashboard:view");
  if (auth.errorResponse) return auth.errorResponse;

  try {
    await connectDB();

    const now = new Date();
    const todayStart = startOfDay(now);
    const monthStart = startOfMonth(now);
    const sixMonthsAgo = startOfMonth(subMonths(now, 5));

    const [
      totalProducts,
      totalCategories,
      totalCustomers,
      totalSuppliers,
      allProducts,
      todaySalesAgg,
      todayPurchasesAgg,
      monthSalesAgg,
      monthPurchasesAgg,
      receivablesAgg,
      payablesAgg,
      monthExpensesAgg,
      monthlySalesSeries,
      monthlyPurchasesSeries,
      monthlyExpensesSeries,
      topProductsAgg,
      categorySalesAgg,
      recentSales,
      recentPurchases,
      recentPayments,
      recentActivities,
    ] = await Promise.all([
      Product.countDocuments({ status: "ACTIVE" }),
      Category.countDocuments({ status: "ACTIVE" }),
      Customer.countDocuments({ status: "ACTIVE" }),
      Supplier.countDocuments({ status: "ACTIVE" }),
      Product.find({ status: "ACTIVE" })
        .select("name sku currentStock minStock purchasePrice unitName categoryId")
        .lean(),
      Sale.aggregate([
        { $match: { status: "FINALIZED", invoiceDate: { $gte: todayStart } } },
        { $group: { _id: null, total: { $sum: "$grandTotal" }, count: { $sum: 1 } } },
      ]),
      Purchase.aggregate([
        { $match: { status: "RECEIVED", purchaseDate: { $gte: todayStart } } },
        { $group: { _id: null, total: { $sum: "$grandTotal" }, count: { $sum: 1 } } },
      ]),
      Sale.aggregate([
        { $match: { status: "FINALIZED", invoiceDate: { $gte: monthStart } } },
        {
          $group: {
            _id: null,
            total: { $sum: "$grandTotal" },
            taxable: { $sum: "$taxableTotal" },
            cogs: { $sum: "$cogsTotal" },
            count: { $sum: 1 },
          },
        },
      ]),
      Purchase.aggregate([
        { $match: { status: "RECEIVED", purchaseDate: { $gte: monthStart } } },
        { $group: { _id: null, total: { $sum: "$grandTotal" }, count: { $sum: 1 } } },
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
        { $match: { date: { $gte: monthStart } } },
        { $group: { _id: null, total: { $sum: "$amount" } } },
      ]),
      Sale.aggregate([
        { $match: { status: "FINALIZED", invoiceDate: { $gte: sixMonthsAgo } } },
        {
          $group: {
            _id: { year: { $year: "$invoiceDate" }, month: { $month: "$invoiceDate" } },
            sales: { $sum: "$grandTotal" },
            revenue: { $sum: "$taxableTotal" },
            cogs: { $sum: "$cogsTotal" },
          },
        },
      ]),
      Purchase.aggregate([
        { $match: { status: "RECEIVED", purchaseDate: { $gte: sixMonthsAgo } } },
        {
          $group: {
            _id: { year: { $year: "$purchaseDate" }, month: { $month: "$purchaseDate" } },
            purchases: { $sum: "$grandTotal" },
          },
        },
      ]),
      Expense.aggregate([
        { $match: { date: { $gte: sixMonthsAgo } } },
        {
          $group: {
            _id: { year: { $year: "$date" }, month: { $month: "$date" } },
            expenses: { $sum: "$amount" },
          },
        },
      ]),
      Sale.aggregate([
        { $match: { status: "FINALIZED" } },
        { $unwind: "$items" },
        {
          $group: {
            _id: "$items.productId",
            name: { $first: "$items.productName" },
            sku: { $first: "$items.sku" },
            quantity: { $sum: "$items.quantity" },
            revenue: { $sum: "$items.total" },
          },
        },
        { $sort: { revenue: -1 } },
        { $limit: 6 },
      ]),
      Sale.aggregate([
        { $match: { status: "FINALIZED" } },
        { $unwind: "$items" },
        {
          $lookup: {
            from: "products",
            localField: "items.productId",
            foreignField: "_id",
            as: "product",
          },
        },
        { $unwind: { path: "$product", preserveNullAndEmptyArrays: true } },
        {
          $lookup: {
            from: "categories",
            localField: "product.categoryId",
            foreignField: "_id",
            as: "category",
          },
        },
        { $unwind: { path: "$category", preserveNullAndEmptyArrays: true } },
        {
          $group: {
            _id: "$category._id",
            name: { $first: { $ifNull: ["$category.name", "Uncategorized"] } },
            value: { $sum: "$items.total" },
          },
        },
        { $sort: { value: -1 } },
        { $limit: 6 },
      ]),
      Sale.find()
        .sort({ createdAt: -1 })
        .limit(6)
        .populate("customerId", "name shopName")
        .lean(),
      Purchase.find()
        .sort({ createdAt: -1 })
        .limit(6)
        .populate("supplierId", "name companyName")
        .lean(),
      Payment.find().sort({ date: -1 }).limit(6).lean(),
      AuditLog.find().sort({ createdAt: -1 }).limit(8).lean(),
    ]);

    const inventoryValue = allProducts.reduce(
      (sum, p: any) => sum + Math.max(0, p.currentStock) * (p.purchasePrice || 0),
      0
    );
    const lowStockProducts = allProducts
      .filter((p: any) => p.currentStock <= p.minStock)
      .slice(0, 10);

    const monthRevenue = monthSalesAgg[0]?.taxable ?? 0;
    const monthCogs = monthSalesAgg[0]?.cogs ?? 0;
    const monthExpenses = monthExpensesAgg[0]?.total ?? 0;
    const grossProfit = round2(monthRevenue - monthCogs);
    const netProfit = round2(grossProfit - monthExpenses);

    // Build 6-month continuous chart series
    const chartData = [];
    for (let i = 5; i >= 0; i--) {
      const d = subMonths(now, i);
      const yr = d.getFullYear();
      const mo = d.getMonth() + 1;
      const label = format(d, "MMM yy");

      const s = monthlySalesSeries.find((x: any) => x._id.year === yr && x._id.month === mo);
      const p = monthlyPurchasesSeries.find((x: any) => x._id.year === yr && x._id.month === mo);
      const e = monthlyExpensesSeries.find((x: any) => x._id.year === yr && x._id.month === mo);

      const sales = round2(s?.sales ?? 0);
      const revenue = round2(s?.revenue ?? 0);
      const cogs = round2(s?.cogs ?? 0);
      const purchases = round2(p?.purchases ?? 0);
      const expenses = round2(e?.expenses ?? 0);
      const gProfit = round2(revenue - cogs);
      const nProfit = round2(gProfit - expenses);

      chartData.push({
        month: label,
        sales,
        purchases,
        revenue,
        expenses,
        grossProfit: gProfit,
        netProfit: nProfit,
      });
    }

    return NextResponse.json({
      stats: {
        totalProducts,
        totalCategories,
        totalCustomers,
        totalSuppliers,
        todaySales: round2(todaySalesAgg[0]?.total ?? 0),
        todayPurchases: round2(todayPurchasesAgg[0]?.total ?? 0),
        monthlySales: round2(monthSalesAgg[0]?.total ?? 0),
        monthlyPurchases: round2(monthPurchasesAgg[0]?.total ?? 0),
        inventoryValue: round2(inventoryValue),
        lowStockCount: allProducts.filter((p: any) => p.currentStock <= p.minStock).length,
        outstandingReceivables: round2(receivablesAgg[0]?.total ?? 0),
        outstandingPayables: round2(payablesAgg[0]?.total ?? 0),
        totalExpenses: round2(monthExpenses),
        grossProfit,
        netProfit,
      },
      charts: {
        monthly: chartData,
        topProducts: topProductsAgg,
        categorySales: categorySalesAgg,
      },
      lowStockProducts,
      recentSales,
      recentPurchases,
      recentPayments,
      recentActivities,
    });
  } catch (err) {
    return handleApiError(err, "Failed to load dashboard");
  }
}
