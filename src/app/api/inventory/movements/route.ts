import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { StockMovement } from "@/models/StockMovement";
import { requireApiAuth } from "@/lib/auth";
import { handleApiError } from "@/lib/utils/api";

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    await connectDB();
    const productId = req.nextUrl.searchParams.get("productId");
    const type = req.nextUrl.searchParams.get("type");
    const limit = Math.min(200, Number(req.nextUrl.searchParams.get("limit") || 100));

    const filter: Record<string, any> = {};
    if (productId) filter.productId = productId;
    if (type) filter.movementType = type;

    const items = await StockMovement.find(filter)
      .populate("productId", "name sku unitName")
      .populate("userId", "name")
      .sort({ date: -1, createdAt: -1 })
      .limit(limit)
      .lean();

    return NextResponse.json({ items });
  } catch (err) {
    return handleApiError(err);
  }
}
