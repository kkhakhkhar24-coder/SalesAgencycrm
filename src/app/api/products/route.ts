import { NextRequest, NextResponse } from "next/server";
import { connectDB, withTransaction } from "@/lib/mongodb";
import { Product } from "@/models/Product";
import "@/models/Category";
import { requireApiAuth } from "@/lib/auth";
import { productSchema } from "@/lib/validations";
import { handleApiError } from "@/lib/utils/api";
import { recordAudit } from "@/lib/utils/audit";
import { getNextSequence } from "@/lib/utils/sequence";

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    await connectDB();
    const sp = req.nextUrl.searchParams;
    const q = sp.get("q")?.trim();
    const categoryId = sp.get("categoryId");
    const brandId = sp.get("brandId");
    const status = sp.get("status");
    const lowStock = sp.get("lowStock") === "true";
    const page = Math.max(1, Number(sp.get("page") || 1));
    const limit = Math.min(100, Math.max(1, Number(sp.get("limit") || 20)));

    const filter: Record<string, any> = {};
    if (q) {
      filter.$or = [
        { name: { $regex: q, $options: "i" } },
        { sku: { $regex: q, $options: "i" } },
        { barcode: { $regex: q, $options: "i" } },
      ];
    }
    if (categoryId) filter.categoryId = categoryId;
    if (brandId) filter.brandId = brandId;
    if (status) filter.status = status;
    if (lowStock) filter.$expr = { $lte: ["$currentStock", "$minStock"] };

    const [items, total] = await Promise.all([
      Product.find(filter)
        .select("name categoryId purchasePrice wholesalePrice mrp status createdAt")
        .populate("categoryId", "name")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Product.countDocuments(filter),
    ]);

    return NextResponse.json({
      items,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth("products:manage");
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const data = productSchema.parse(await req.json());

    const created = await withTransaction(async (session) => {
      const sku = data.sku?.trim()
        ? data.sku.toUpperCase().trim()
        : await getNextSequence("PRODUCT", "PRD", session);

      const [product] = await Product.create(
        [
          {
            ...data,
            sku,
            mrp: data.mrp ?? undefined,
          },
        ],
        { session: session ?? undefined }
      );

      await recordAudit(
        auth.session,
        {
          action: "CREATE",
          entityType: "Product",
          entityId: String(product._id),
          details: `Created product ${product.name} (${product.sku})`,
        },
        session
      );

      return product;
    });

    return NextResponse.json({ item: created }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
