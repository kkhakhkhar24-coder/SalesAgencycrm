import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { Expense } from "@/models/Expense";
import { requireApiAuth } from "@/lib/auth";
import { expenseSchema } from "@/lib/validations";
import { handleApiError } from "@/lib/utils/api";
import { recordAudit } from "@/lib/utils/audit";
import { round2 } from "@/lib/calculations/money";

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    await connectDB();
    const category = req.nextUrl.searchParams.get("category");
    const filter: Record<string, any> = {};
    if (category) filter.categoryName = category;

    const items = await Expense.find(filter).sort({ date: -1, createdAt: -1 }).limit(200).lean();
    const total = round2(items.reduce((s: number, e: any) => s + (e.amount || 0), 0));
    return NextResponse.json({ items, total });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth("expenses:manage");
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const data = expenseSchema.parse(await req.json());
    await connectDB();

    const created = await Expense.create({
      ...data,
      amount: round2(data.amount),
      date: data.date ? new Date(data.date) : new Date(),
      createdBy: auth.session.userId,
    });

    await recordAudit(auth.session, {
      action: "CREATE",
      entityType: "Expense",
      entityId: String(created._id),
      details: `Added expense "${created.title}" (${created.categoryName}): INR ${created.amount}`,
    });

    return NextResponse.json({ item: created }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
