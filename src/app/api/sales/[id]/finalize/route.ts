import { NextRequest, NextResponse } from "next/server";
import { withTransaction, isValidObjectId } from "@/lib/mongodb";
import { Sale } from "@/models/Sale";
import { requireApiAuth } from "@/lib/auth";
import { handleApiError, AppError } from "@/lib/utils/api";
import { recordAudit } from "@/lib/utils/audit";

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApiAuth("sales:manage");
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { id } = await params;
    if (!isValidObjectId(id)) throw new AppError("Invalid sale ID", 400);

    const result = await withTransaction(async (session) => {
      const sale = await Sale.findById(id).session(session);
      if (!sale) throw new AppError("Sale not found", 404);
      if (sale.status === "FINALIZED") return sale;
      if (sale.status === "CANCELLED") {
        throw new AppError("Cancelled sales cannot be finalized.", 400);
      }

      sale.status = "FINALIZED";
      sale.finalizedAt = new Date();
      await sale.save({ session: session ?? undefined });

      await recordAudit(
        auth.session,
        {
          action: "FINALIZE_SALE",
          entityType: "Sale",
          entityId: String(sale._id),
          details: `Finalized sale ${sale.invoiceNumber}. Total: INR ${sale.grandTotal}`,
        },
        session
      );

      return sale;
    });

    return NextResponse.json({ item: result });
  } catch (err) {
    return handleApiError(err);
  }
}
