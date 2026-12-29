import { NextRequest, NextResponse } from "next/server";
import { connectDB, isValidObjectId } from "@/lib/mongodb";
import { Purchase } from "@/models/Purchase";
import { requireApiAuth } from "@/lib/auth";
import { handleApiError, AppError } from "@/lib/utils/api";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApiAuth();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { id } = await params;
    if (!isValidObjectId(id)) throw new AppError("Invalid purchase ID", 400);
    await connectDB();

    const item = await Purchase.findById(id)
      .populate("supplierId", "name companyName phone email gstin address city state")
      .populate("createdBy", "name")
      .lean();
    if (!item) throw new AppError("Purchase not found", 404);
    return NextResponse.json({ item });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApiAuth("purchases:manage");
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { id } = await params;
    if (!isValidObjectId(id)) throw new AppError("Invalid purchase ID", 400);
    await connectDB();

    const purchase = await Purchase.findById(id);
    if (!purchase) throw new AppError("Purchase not found", 404);
    if (purchase.status !== "DRAFT") {
      throw new AppError("Only draft purchases can be deleted.", 400);
    }

    await purchase.deleteOne();
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
