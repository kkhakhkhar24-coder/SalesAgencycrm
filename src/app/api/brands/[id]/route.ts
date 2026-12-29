import { NextRequest, NextResponse } from "next/server";
import { connectDB, isValidObjectId } from "@/lib/mongodb";
import { Brand } from "@/models/Brand";
import { requireApiAuth } from "@/lib/auth";
import { brandSchema } from "@/lib/validations";
import { handleApiError, slugify, AppError } from "@/lib/utils/api";

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApiAuth("products:manage");
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const { id } = await params;
    if (!isValidObjectId(id)) throw new AppError("Invalid brand ID", 400);
    const data = brandSchema.parse(await req.json());
    await connectDB();
    const updated = await Brand.findByIdAndUpdate(
      id,
      { ...data, slug: slugify(data.name) },
      { new: true }
    );
    if (!updated) throw new AppError("Brand not found", 404);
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
    if (!isValidObjectId(id)) throw new AppError("Invalid brand ID", 400);
    await connectDB();
    const deleted = await Brand.findByIdAndDelete(id);
    if (!deleted) throw new AppError("Brand not found", 404);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
