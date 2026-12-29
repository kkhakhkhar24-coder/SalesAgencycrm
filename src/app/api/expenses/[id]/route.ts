import { NextRequest, NextResponse } from "next/server";
import { connectDB, isValidObjectId } from "@/lib/mongodb";
import { Expense } from "@/models/Expense";
import { requireApiAuth } from "@/lib/auth";
import { handleApiError, AppError } from "@/lib/utils/api";
import { recordAudit } from "@/lib/utils/audit";

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApiAuth("expenses:manage");
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { id } = await params;
    if (!isValidObjectId(id)) throw new AppError("Invalid expense ID", 400);
    await connectDB();

    const deleted = await Expense.findByIdAndDelete(id);
    if (!deleted) throw new AppError("Expense not found", 404);

    await recordAudit(auth.session, {
      action: "DELETE",
      entityType: "Expense",
      entityId: id,
      details: `Deleted expense "${deleted.title}" (INR ${deleted.amount})`,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
