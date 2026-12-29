import { NextRequest, NextResponse } from "next/server";
import { withTransaction } from "@/lib/mongodb";
import { requireApiAuth } from "@/lib/auth";
import { stockAdjustmentSchema } from "@/lib/validations";
import { applyStockMovement } from "@/services/inventory/stockService";
import { getNextSequence } from "@/lib/utils/sequence";
import { handleApiError } from "@/lib/utils/api";
import { recordAudit } from "@/lib/utils/audit";

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth("inventory:manage");
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const data = stockAdjustmentSchema.parse(await req.json());
    const deltaQty = data.type === "ADJUSTMENT_IN" ? data.quantity : -data.quantity;

    const movement = await withTransaction(async (session) => {
      const refNo = await getNextSequence("STOCK_ADJ", "ADJ", session);
      const mv = await applyStockMovement({
        productId: data.productId,
        deltaQty,
        movementType: data.type,
        referenceType: "ADJUSTMENT",
        referenceNumber: refNo,
        batchNumber: data.batchNumber,
        reason: data.reason,
        userId: auth.session.userId,
        session,
      });

      await recordAudit(
        auth.session,
        {
          action: "STOCK_ADJUSTMENT",
          entityType: "Inventory",
          entityId: data.productId,
          details: `${data.type} of ${data.quantity} (${refNo}): ${data.reason}`,
        },
        session
      );

      return mv;
    });

    return NextResponse.json({ item: movement }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
