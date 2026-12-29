import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { Category } from "@/models/Category";
import { requireApiAuth } from "@/lib/auth";
import { categorySchema } from "@/lib/validations";
import { handleApiError, slugify } from "@/lib/utils/api";
import { recordAudit } from "@/lib/utils/audit";

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    await connectDB();
    const q = req.nextUrl.searchParams.get("q")?.trim();
    const filter: Record<string, any> = {};
    if (q) {
      filter.name = { $regex: q, $options: "i" };
    }
    const items = await Category.find(filter)
      .populate("parentId", "name")
      .sort({ parentId: 1, name: 1 })
      .lean();
    return NextResponse.json({ items });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth("products:manage");
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await req.json();
    const data = categorySchema.parse(body);
    await connectDB();

    const slug = slugify(data.name);
    const created = await Category.create({
      ...data,
      slug,
      parentId: data.parentId || null,
    });

    await recordAudit(auth.session, {
      action: "CREATE",
      entityType: "Category",
      entityId: String(created._id),
      details: `Created category ${created.name}`,
    });

    return NextResponse.json({ item: created }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
