import { NextRequest, NextResponse } from "next/server";
import { connectDB, isValidObjectId } from "@/lib/mongodb";
import { Sale } from "@/models/Sale";
import { BusinessSettings } from "@/models/BusinessSettings";
import { requireApiAuth } from "@/lib/auth";
import { handleApiError, AppError } from "@/lib/utils/api";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApiAuth();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { id } = await params;
    if (!isValidObjectId(id)) throw new AppError("Invalid sale ID", 400);
    await connectDB();

    const [item, settings] = await Promise.all([
      Sale.findById(id)
        .populate("customerId", "name shopName phone email gstin billingAddress shippingAddress city state pincode")
        .populate("createdBy", "name")
        .lean(),
      BusinessSettings.findOne({ key: "DEFAULT" }).lean(),
    ]);
    if (!item) throw new AppError("Sale not found", 404);
    return NextResponse.json({ item, settings });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApiAuth("sales:manage");
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { id } = await params;
    if (!isValidObjectId(id)) throw new AppError("Invalid sale ID", 400);
    await connectDB();

    const sale = await Sale.findById(id);
    if (!sale) throw new AppError("Sale not found", 404);
    if (sale.status !== "DRAFT") {
      throw new AppError("Only draft sales can be deleted.", 400);
    }

    await sale.deleteOne();
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
