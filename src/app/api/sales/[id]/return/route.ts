import { NextRequest, NextResponse } from "next/server";
import { withTransaction, isValidObjectId } from "@/lib/mongodb";
import { Sale } from "@/models/Sale";
import { SalesReturn } from "@/models/SalesReturn";
import { Customer } from "@/models/Customer";
import { requireApiAuth } from "@/lib/auth";
import { applyStockMovement } from "@/services/inventory/stockService";
import { getNextSequence } from "@/lib/utils/sequence";
import { handleApiError, AppError } from "@/lib/utils/api";
import { recordAudit } from "@/lib/utils/audit";
import { round2 } from "@/lib/calculations/money";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApiAuth("sales:manage");
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { id } = await params;
    if (!isValidObjectId(id)) throw new AppError("Invalid sale ID", 400);
    const body = await req.json();
    const returnItems: Array<{ productId: string; quantity: number }> = body.items || [];
    const reason = String(body.reason || "Customer sales return");

    if (!Array.isArray(returnItems) || returnItems.length === 0) {
      throw new AppError("Select at least one item to return.", 400);
    }

    const created = await withTransaction(async (session) => {
      const sale = await Sale.findById(id).session(session);
      if (!sale) throw new AppError("Sale not found", 404);
      if (sale.status !== "FINALIZED") {
        throw new AppError("Only finalized sales can have returns.", 400);
      }

      const returnNumber = await getNextSequence("SALES_RET", "SR", session);
      let totalAmount = 0;
      let cogsReversed = 0;
      const savedItems = [];

      for (const rItem of returnItems) {
        if (!rItem.quantity || rItem.quantity <= 0) continue;
        const saleLine = sale.items.find(
          (i: any) => String(i.productId) === String(rItem.productId)
        );
        if (!saleLine) throw new AppError("Item not found in original sale.", 400);
        if (rItem.quantity > saleLine.quantity) {
          throw new AppError(
            `Return quantity for ${saleLine.productName} exceeds sold quantity (${saleLine.quantity}).`,
            400
          );
        }

        const unitTotal = saleLine.total / saleLine.quantity;
        const lineTotal = round2(unitTotal * rItem.quantity);
        totalAmount += lineTotal;
        cogsReversed += round2((saleLine.costPrice || 0) * rItem.quantity);

        savedItems.push({
          productId: saleLine.productId,
          productName: saleLine.productName,
          sku: saleLine.sku,
          quantity: rItem.quantity,
          rate: saleLine.rate,
          costPrice: saleLine.costPrice || 0,
          taxRate: saleLine.taxRate || 0,
          total: lineTotal,
        });

        await applyStockMovement({
          productId: String(saleLine.productId),
          deltaQty: rItem.quantity,
          movementType: "SALES_RETURN",
          referenceType: "SALES_RETURN",
          referenceNumber: returnNumber,
          unitCost: saleLine.costPrice || 0,
          idempotencyKey: `SR_${returnNumber}_${saleLine.productId}`,
          reason,
          userId: auth.session.userId,
          session,
        });
      }

      if (savedItems.length === 0) {
        throw new AppError("No valid return quantities provided.", 400);
      }

      totalAmount = round2(totalAmount);
      cogsReversed = round2(cogsReversed);

      const [salesReturn] = await SalesReturn.create(
        [
          {
            returnNumber,
            saleId: sale._id,
            customerId: sale.customerId,
            returnDate: new Date(),
            items: savedItems,
            totalAmount,
            cogsReversed,
            reason,
            status: "APPROVED",
            createdBy: auth.session.userId,
          },
        ],
        { session: session ?? undefined }
      );

      // Reduce customer balance
      await Customer.findByIdAndUpdate(
        sale.customerId,
        { $inc: { currentBalance: -totalAmount } },
        { session: session ?? undefined }
      );

      await recordAudit(
        auth.session,
        {
          action: "SALES_RETURN",
          entityType: "SalesReturn",
          entityId: String(salesReturn._id),
          details: `Sales return ${returnNumber} for ${sale.invoiceNumber}: INR ${totalAmount}`,
        },
        session
      );

      return salesReturn;
    });

    return NextResponse.json({ item: created }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
