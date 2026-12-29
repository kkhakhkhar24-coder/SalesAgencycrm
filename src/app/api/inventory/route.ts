import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { Product } from "@/models/Product";
import { Inventory } from "@/models/Inventory";
import { requireApiAuth } from "@/lib/auth";
import { handleApiError } from "@/lib/utils/api";
import { round2 } from "@/lib/calculations/money";

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    await connectDB();
    const q = req.nextUrl.searchParams.get("q")?.trim();
    const lowOnly = req.nextUrl.searchParams.get("lowOnly") === "true";

    const filter: Record<string, any> = {};
    if (q) {
      filter.$or = [
        { name: { $regex: q, $options: "i" } },
        { sku: { $regex: q, $options: "i" } },
      ];
    }
    if (lowOnly) {
      filter.$expr = { $lte: ["$currentStock", "$minStock"] };
    }

    const [products, invDocs] = await Promise.all([
      Product.find(filter)
        .populate("categoryId", "name")
        .populate("brandId", "name")
        .sort({ name: 1 })
        .lean(),
      Inventory.find().lean(),
    ]);

    const invMap = new Map<string, any>();
    for (const inv of invDocs) {
      invMap.set(String(inv.productId), inv);
    }

    let totalValue = 0;
    let totalUnits = 0;
    let lowStockCount = 0;

    const items = products.map((p: any) => {
      const inv = invMap.get(String(p._id));
      const avgCost = inv?.averageCost || p.purchasePrice || 0;
      const stockValue = round2(Math.max(0, p.currentStock) * avgCost);
      totalValue += stockValue;
      totalUnits += Math.max(0, p.currentStock);
      const isLow = p.currentStock <= p.minStock;
      if (isLow) lowStockCount++;

      return {
        ...p,
        averageCost: avgCost,
        stockValue,
        damagedQuantity: inv?.damagedQuantity || 0,
        expiredQuantity: inv?.expiredQuantity || 0,
        isLow,
      };
    });

    return NextResponse.json({
      items,
      summary: {
        totalSkus: items.length,
        totalUnits: round2(totalUnits),
        totalValue: round2(totalValue),
        lowStockCount,
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
