import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { Supplier } from "@/models/Supplier";
import { requireApiAuth } from "@/lib/auth";
import { supplierSchema } from "@/lib/validations";
import { handleApiError } from "@/lib/utils/api";
import { recordAudit } from "@/lib/utils/audit";

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    await connectDB();
    const sp = req.nextUrl.searchParams;
    const q = sp.get("q")?.trim();
    const status = sp.get("status");
    const page = Math.max(1, Number(sp.get("page") || 1));
    const limit = Math.min(200, Math.max(1, Number(sp.get("limit") || 50)));

    const filter: Record<string, any> = {};
    if (q) {
      filter.$or = [
        { name: { $regex: q, $options: "i" } },
        { companyName: { $regex: q, $options: "i" } },
        { phone: { $regex: q, $options: "i" } },
      ];
    }
    if (status) filter.status = status;

    const [items, total] = await Promise.all([
      Supplier.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Supplier.countDocuments(filter),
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
  const auth = await requireApiAuth("suppliers:manage");
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const data = supplierSchema.parse(await req.json());
    await connectDB();

    const created = await Supplier.create({
      ...data,
      email: data.email || undefined,
      currentBalance: data.openingBalance || 0,
    });

    await recordAudit(auth.session, {
      action: "CREATE",
      entityType: "Supplier",
      entityId: String(created._id),
      details: `Created supplier ${created.companyName} (${created.name})`,
    });

    return NextResponse.json({ item: created }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
