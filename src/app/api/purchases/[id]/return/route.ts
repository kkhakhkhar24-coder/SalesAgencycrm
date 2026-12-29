import { NextRequest, NextResponse } from "next/server";
import { withTransaction, isValidObjectId } from "@/lib/mongodb";
import { Purchase } from "@/models/Purchase";
import { PurchaseReturn } from "@/models/PurchaseReturn";
import { Supplier } from "@/models/Supplier";
import { requireApiAuth } from "@/lib/auth";
import { applyStockMovement } from "@/services/inventory/stockService";
import { getNextSequence } from "@/lib/utils/sequence";
import { handleApiError, AppError } from "@/lib/utils/api";
import { recordAudit } from "@/lib/utils/audit";
import { round2 } from "@/lib/calculations/money";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApiAuth("purchases:manage");
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { id } = await params;
    if (!isValidObjectId(id)) throw new AppError("Invalid purchase ID", 400);
    const body = await req.json();
    const returnItems: Array<{ productId: string; quantity: number }> = body.items || [];
    const reason = String(body.reason || "Supplier purchase return");

    if (!Array.isArray(returnItems) || returnItems.length === 0) {
      throw new AppError("Select at least one item to return.", 400);
    }

    const created = await withTransaction(async (session) => {
      const purchase = await Purchase.findById(id).session(session);
      if (!purchase) throw new AppError("Purchase not found", 404);
      if (purchase.status !== "RECEIVED") {
        throw new AppError("Only received purchases can have returns.", 400);
      }

      const returnNumber = await getNextSequence("PURCH_RET", "PR", session);
      let totalAmount = 0;
      const savedItems = [];

      for (const rItem of returnItems) {
        if (!rItem.quantity || rItem.quantity <= 0) continue;
        const poLine = purchase.items.find(
          (i: any) => String(i.productId) === String(rItem.productId)
        );
        if (!poLine) throw new AppError("Item not found in original purchase.", 400);

        const unitTotal = poLine.total / poLine.quantity;
        const lineTotal = round2(unitTotal * rItem.quantity);
        totalAmount += lineTotal;

        savedItems.push({
          productId: poLine.productId,
          productName: poLine.productName,
          sku: poLine.sku,
          quantity: rItem.quantity,
          rate: poLine.rate,
          taxRate: poLine.taxRate || 0,
          total: lineTotal,
        });

        await applyStockMovement({
          productId: String(poLine.productId),
          deltaQty: -rItem.quantity,
          movementType: "PURCHASE_RETURN",
          referenceType: "PURCHASE_RETURN",
          referenceNumber: returnNumber,
          unitCost: poLine.rate,
          idempotencyKey: `PR_${returnNumber}_${poLine.productId}`,
          reason,
          userId: auth.session.userId,
          session,
        });
      }

      if (savedItems.length === 0) {
        throw new AppError("No valid return quantities provided.", 400);
      }

      totalAmount = round2(totalAmount);

      const [purchaseReturn] = await PurchaseReturn.create(
        [
          {
            returnNumber,
            purchaseId: purchase._id,
            supplierId: purchase.supplierId,
            returnDate: new Date(),
            items: savedItems,
            totalAmount,
            reason,
            status: "PROCESSED",
            createdBy: auth.session.userId,
          },
        ],
        { session: session ?? undefined }
      );

      // Reduce supplier payable balance
      await Supplier.findByIdAndUpdate(
        purchase.supplierId,
        { $inc: { currentBalance: -totalAmount } },
        { session: session ?? undefined }
      );

      await recordAudit(
        auth.session,
        {
          action: "PURCHASE_RETURN",
          entityType: "PurchaseReturn",
          entityId: String(purchaseReturn._id),
          details: `Purchase return ${returnNumber} for ${purchase.purchaseNumber}: INR ${totalAmount}`,
        },
        session
      );

      return purchaseReturn;
    });

    return NextResponse.json({ item: created }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
