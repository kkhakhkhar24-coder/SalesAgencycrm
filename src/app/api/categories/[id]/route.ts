import { NextRequest, NextResponse } from "next/server";
import { connectDB, isValidObjectId } from "@/lib/mongodb";
import { Category } from "@/models/Category";
import { Product } from "@/models/Product";
import { requireApiAuth } from "@/lib/auth";
import { categorySchema } from "@/lib/validations";
import { handleApiError, slugify, AppError } from "@/lib/utils/api";
import { recordAudit } from "@/lib/utils/audit";

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApiAuth("products:manage");
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { id } = await params;
    if (!isValidObjectId(id)) throw new AppError("Invalid category ID", 400);
    const data = categorySchema.parse(await req.json());
    await connectDB();

    const updated = await Category.findByIdAndUpdate(
      id,
      { ...data, slug: slugify(data.name), parentId: data.parentId || null },
      { new: true }
    );
    if (!updated) throw new AppError("Category not found", 404);

    await recordAudit(auth.session, {
      action: "UPDATE",
      entityType: "Category",
      entityId: id,
      details: `Updated category ${updated.name}`,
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
    if (!isValidObjectId(id)) throw new AppError("Invalid category ID", 400);
    await connectDB();

    const used = await Product.countDocuments({
      $or: [{ categoryId: id }, { subcategoryId: id }],
    });
    if (used > 0) {
      throw new AppError("Cannot delete category linked to existing products.", 400);
    }

    const deleted = await Category.findByIdAndDelete(id);
    if (!deleted) throw new AppError("Category not found", 404);

    await recordAudit(auth.session, {
      action: "DELETE",
      entityType: "Category",
      entityId: id,
      details: `Deleted category ${deleted.name}`,
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
