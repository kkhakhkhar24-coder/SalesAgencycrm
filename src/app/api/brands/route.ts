import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { Brand } from "@/models/Brand";
import { requireApiAuth } from "@/lib/auth";
import { brandSchema } from "@/lib/validations";
import { handleApiError, slugify } from "@/lib/utils/api";
import { recordAudit } from "@/lib/utils/audit";

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    await connectDB();
    const q = req.nextUrl.searchParams.get("q")?.trim();
    const filter: Record<string, any> = {};
    if (q) filter.name = { $regex: q, $options: "i" };
    const items = await Brand.find(filter).sort({ name: 1 }).lean();
    return NextResponse.json({ items });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth("products:manage");
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const data = brandSchema.parse(await req.json());
    await connectDB();
    const created = await Brand.create({ ...data, slug: slugify(data.name) });
    await recordAudit(auth.session, {
      action: "CREATE",
      entityType: "Brand",
      entityId: String(created._id),
      details: `Created brand ${created.name}`,
    });
    return NextResponse.json({ item: created }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
