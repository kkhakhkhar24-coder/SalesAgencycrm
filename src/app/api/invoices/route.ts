import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { Invoice } from "@/models/Invoice";
import { requireApiAuth } from "@/lib/auth";
import { handleApiError } from "@/lib/utils/api";

export async function GET() {
  const auth = await requireApiAuth();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    await connectDB();
    const items = await Invoice.find()
      .populate("customerId", "name shopName phone gstin")
      .populate("saleId", "invoiceNumber items status paymentStatus")
      .sort({ createdAt: -1 })
      .limit(150)
      .lean();
    return NextResponse.json({ items });
  } catch (err) {
    return handleApiError(err);
  }
}
