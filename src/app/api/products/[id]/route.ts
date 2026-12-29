import { NextRequest, NextResponse } from "next/server";
import { connectDB, isValidObjectId } from "@/lib/mongodb";
import { Product } from "@/models/Product";
import { StockMovement } from "@/models/StockMovement";
import { requireApiAuth } from "@/lib/auth";
import { productSchema } from "@/lib/validations";
import { handleApiError, AppError } from "@/lib/utils/api";
import { recordAudit } from "@/lib/utils/audit";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApiAuth();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { id } = await params;
    if (!isValidObjectId(id)) throw new AppError("Invalid product ID", 400);
    await connectDB();

    const item = await Product.findById(id)
      .populate("categoryId", "name isRegulated")
      .populate("brandId", "name")
      .populate("supplierId", "name companyName")
      .lean();
    if (!item) throw new AppError("Product not found", 404);

    const movements = await StockMovement.find({ productId: id })
      .sort({ date: -1 })
      .limit(30)
      .lean();

    return NextResponse.json({ item, movements });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApiAuth("products:manage");
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { id } = await params;
    if (!isValidObjectId(id)) throw new AppError("Invalid product ID", 400);
    const data = productSchema.partial().parse(await req.json());
    await connectDB();

    // Prevent direct stock manipulation via edit; use inventory adjustments
    const updateData: Record<string, any> = { ...data };
    delete updateData.currentStock;
    if (updateData.sku) updateData.sku = updateData.sku.toUpperCase().trim();
    if (updateData.brandId === "") updateData.brandId = null;
    if (updateData.subcategoryId === "") updateData.subcategoryId = null;
    if (updateData.supplierId === "") updateData.supplierId = null;

    const updated = await Product.findByIdAndUpdate(id, updateData, { new: true });
    if (!updated) throw new AppError("Product not found", 404);

    await recordAudit(auth.session, {
      action: "UPDATE",
      entityType: "Product",
      entityId: id,
      details: `Updated product ${updated.name} (${updated.sku})`,
    });

    return NextResponse.json({ item: updated });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApiAuth("products:manage");
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { id } = await params;
    if (!isValidObjectId(id)) throw new AppError("Invalid product ID", 400);
    await connectDB();

    const deleted = await Product.findByIdAndDelete(id);
    if (!deleted) throw new AppError("Product not found", 404);

    await recordAudit(auth.session, {
      action: "DELETE",
      entityType: "Product",
      entityId: id,
      details: `Deleted product ${deleted.name} (${deleted.sku})`,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
