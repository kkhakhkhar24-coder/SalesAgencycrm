import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { AuditLog } from "@/models/AuditLog";
import { requireApiAuth } from "@/lib/auth";
import { handleApiError } from "@/lib/utils/api";

export async function GET() {
  const auth = await requireApiAuth("users:manage");
  if (auth.errorResponse) return auth.errorResponse;

  try {
    await connectDB();
    const items = await AuditLog.find().sort({ createdAt: -1 }).limit(100).lean();
    return NextResponse.json({ items });
  } catch (err) {
    return handleApiError(err);
  }
}
