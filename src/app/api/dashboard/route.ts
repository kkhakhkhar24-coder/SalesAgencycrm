import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { requireApiAuth } from "@/lib/auth";
import { handleApiError } from "@/lib/utils/api";
import { Product } from "@/models/Product";
import { Category } from "@/models/Category";
import { Sale } from "@/models/Sale";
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
      totalSalesCount,
      todaySalesAgg,
      monthSalesAgg,
      monthlySalesSeries,
      topProductsAgg,
      categorySalesAgg,
      recentSales,
    ] = await Promise.all([
      Product.countDocuments({}),
      Category.countDocuments({}),
      Sale.countDocuments({ status: "FINALIZED" }),
      Sale.aggregate([
        { $match: { status: "FINALIZED", invoiceDate: { $gte: todayStart } } },
        { $group: { _id: null, total: { $sum: "$grandTotal" }, count: { $sum: 1 } } },
      ]),
      Sale.aggregate([
        { $match: { status: "FINALIZED", invoiceDate: { $gte: monthStart } } },
        { $group: { _id: null, total: { $sum: "$grandTotal" }, count: { $sum: 1 } } },
      ]),
      Sale.aggregate([
        { $match: { status: "FINALIZED", invoiceDate: { $gte: sixMonthsAgo } } },
        {
          $group: {
            _id: { year: { $year: "$invoiceDate" }, month: { $month: "$invoiceDate" } },
            sales: { $sum: "$grandTotal" },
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
        .select("invoiceDate items grandTotal status")
        .sort({ createdAt: -1 })
        .limit(6)
        .lean(),
    ]);

    const chartData = [];
    for (let i = 5; i >= 0; i--) {
      const d = subMonths(now, i);
      const yr = d.getFullYear();
      const mo = d.getMonth() + 1;
      const label = format(d, "MMM yy");

      const s = monthlySalesSeries.find((x: any) => x._id.year === yr && x._id.month === mo);
      chartData.push({
        month: label,
        sales: round2(s?.sales ?? 0),
      });
    }

    return NextResponse.json({
      stats: {
        totalProducts,
        totalCategories,
        totalSalesCount,
        todaySales: round2(todaySalesAgg[0]?.total ?? 0),
        monthlySales: round2(monthSalesAgg[0]?.total ?? 0),
      },
      charts: {
        monthly: chartData,
        topProducts: topProductsAgg,
        categorySales: categorySalesAgg,
      },
      recentSales,
    });
  } catch (err) {
    return handleApiError(err, "Failed to load dashboard");
  }
}
