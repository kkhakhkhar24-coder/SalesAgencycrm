import { NextRequest, NextResponse } from "next/server";
import { withTransaction, isValidObjectId } from "@/lib/mongodb";
import { Purchase } from "@/models/Purchase";
import { Product } from "@/models/Product";
import { Supplier } from "@/models/Supplier";
import { Payment } from "@/models/Payment";
import { PaymentAllocation } from "@/models/PaymentAllocation";
import { BusinessSettings } from "@/models/BusinessSettings";
import { requireApiAuth } from "@/lib/auth";
import { applyStockMovement } from "@/services/inventory/stockService";
import { getNextSequence } from "@/lib/utils/sequence";
import { handleApiError, AppError } from "@/lib/utils/api";
import { recordAudit } from "@/lib/utils/audit";
import { round2 } from "@/lib/calculations/money";

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApiAuth("purchases:manage");
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { id } = await params;
    if (!isValidObjectId(id)) throw new AppError("Invalid purchase ID", 400);

    const updated = await withTransaction(async (session) => {
      const purchase = await Purchase.findById(id).session(session);
      if (!purchase) throw new AppError("Purchase not found", 404);
      if (purchase.status === "RECEIVED") {
        return purchase; // Idempotent guard
      }
      if (purchase.status === "CANCELLED") {
        throw new AppError("Cancelled purchases cannot be received.", 400);
      }

      // 1. Increase stock for every item idempotently
      for (const item of purchase.items) {
        await applyStockMovement({
          productId: String(item.productId),
          deltaQty: item.quantity,
          movementType: "PURCHASE_RECEIVED",
          referenceType: "PURCHASE",
          referenceNumber: purchase.purchaseNumber,
          unitCost: item.rate,
          idempotencyKey: `PO_RCV_${purchase._id}_${item.productId}`,
          batchNumber: item.batchNumber,
          reason: `Stock received from PO ${purchase.purchaseNumber}`,
          userId: auth.session.userId,
          session,
        });

        // Update latest purchase price on product
        await Product.findByIdAndUpdate(
          item.productId,
          { purchasePrice: item.rate },
          { session: session ?? undefined }
        );
      }

      // 2. Record initial payment if paidAmount > 0
      if (purchase.paidAmount > 0) {
        const settings = await BusinessSettings.findOne({ key: "DEFAULT" }).session(session);
        const rcpPrefix = settings?.receiptPrefix || "RCP";
        const receiptNumber = await getNextSequence("PAYMENT", rcpPrefix, session);

        const [pmt] = await Payment.create(
          [
            {
              receiptNumber,
              partyType: "SUPPLIER",
              partyId: purchase.supplierId,
              referenceType: "PURCHASE",
              referenceId: purchase._id,
              referenceNumber: purchase.purchaseNumber,
              amount: purchase.paidAmount,
              method: "BANK_TRANSFER",
              date: new Date(),
              notes: `Initial payment on PO ${purchase.purchaseNumber}`,
              idempotencyKey: `PO_INIT_PMT_${purchase._id}`,
              createdBy: auth.session.userId,
            },
          ],
          { session: session ?? undefined }
        );

        await PaymentAllocation.create(
          [
            {
              paymentId: pmt._id,
              targetType: "PURCHASE",
              targetId: purchase._id,
              amount: purchase.paidAmount,
            },
          ],
          { session: session ?? undefined }
        );
      }

      // 3. Update supplier balance (increase payable by dueAmount)
      const dueAmount = round2(Math.max(0, purchase.grandTotal - purchase.paidAmount));
      if (dueAmount > 0) {
        await Supplier.findByIdAndUpdate(
          purchase.supplierId,
          { $inc: { currentBalance: dueAmount } },
          { session: session ?? undefined }
        );
      }

      purchase.status = "RECEIVED";
      purchase.receivedAt = new Date();
      purchase.dueAmount = dueAmount;
      await purchase.save({ session: session ?? undefined });

      await recordAudit(
        auth.session,
        {
          action: "RECEIVE_STOCK",
          entityType: "Purchase",
          entityId: String(purchase._id),
          details: `Received stock for ${purchase.purchaseNumber}. Grand Total: INR ${purchase.grandTotal}, Due: INR ${dueAmount}`,
        },
        session
      );

      return purchase;
    });

    return NextResponse.json({ item: updated });
  } catch (err) {
    return handleApiError(err);
  }
}
