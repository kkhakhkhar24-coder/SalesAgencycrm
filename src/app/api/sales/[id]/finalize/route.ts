import { NextRequest, NextResponse } from "next/server";
import { withTransaction, isValidObjectId } from "@/lib/mongodb";
import { Sale } from "@/models/Sale";
import { Customer } from "@/models/Customer";
import { Invoice } from "@/models/Invoice";
import { Payment } from "@/models/Payment";
import { PaymentAllocation } from "@/models/PaymentAllocation";
import { BusinessSettings } from "@/models/BusinessSettings";
import { requireApiAuth } from "@/lib/auth";
import { applyStockMovement } from "@/services/inventory/stockService";
import { getNextSequence } from "@/lib/utils/sequence";
import { amountToWordsINR, round2 } from "@/lib/calculations/money";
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
      if (sale.status === "FINALIZED") return sale; // Idempotent
      if (sale.status === "CANCELLED") {
        throw new AppError("Cancelled sales cannot be finalized.", 400);
      }

      const settings = await BusinessSettings.findOne({ key: "DEFAULT" }).session(session);
      const allowNegativeStock = settings?.allowNegativeStock ?? false;

      // 1. Reduce inventory atomically
      for (const item of sale.items) {
        await applyStockMovement({
          productId: String(item.productId),
          deltaQty: -item.quantity,
          movementType: "SALE_FINALIZED",
          referenceType: "SALE",
          referenceNumber: sale.invoiceNumber,
          unitCost: item.costPrice,
          idempotencyKey: `SALE_FIN_${sale._id}_${item.productId}`,
          reason: `Stock sold via Invoice ${sale.invoiceNumber}`,
          userId: auth.session.userId,
          allowNegativeStock,
          session,
        });
      }

      // 2. Record initial payment if paidAmount > 0
      if (sale.paidAmount > 0) {
        const rcpPrefix = settings?.receiptPrefix || "RCP";
        const receiptNumber = await getNextSequence("PAYMENT", rcpPrefix, session);

        const [pmt] = await Payment.create(
          [
            {
              receiptNumber,
              partyType: "CUSTOMER",
              partyId: sale.customerId,
              referenceType: "SALE",
              referenceId: sale._id,
              referenceNumber: sale.invoiceNumber,
              amount: sale.paidAmount,
              method: sale.paymentMethod || "CASH",
              date: new Date(),
              notes: `Initial payment for Invoice ${sale.invoiceNumber}`,
              idempotencyKey: `SALE_INIT_PMT_${sale._id}`,
              createdBy: auth.session.userId,
            },
          ],
          { session: session ?? undefined }
        );

        await PaymentAllocation.create(
          [
            {
              paymentId: pmt._id,
              targetType: "SALE",
              targetId: sale._id,
              amount: sale.paidAmount,
            },
          ],
          { session: session ?? undefined }
        );
      }

      // 3. Update customer outstanding balance (increase receivable by dueAmount)
      const dueAmount = round2(Math.max(0, sale.grandTotal - sale.paidAmount));
      if (dueAmount > 0) {
        await Customer.findByIdAndUpdate(
          sale.customerId,
          { $inc: { currentBalance: dueAmount } },
          { session: session ?? undefined }
        );
      }

      // 4. Create GST Invoice record
      const invStatus = dueAmount === 0 ? "PAID" : sale.paidAmount > 0 ? "PARTIAL" : "ISSUED";
      await Invoice.findOneAndUpdate(
        { saleId: sale._id },
        {
          invoiceNumber: sale.invoiceNumber,
          saleId: sale._id,
          customerId: sale.customerId,
          invoiceDate: sale.invoiceDate,
          dueDate: sale.dueDate,
          grandTotal: sale.grandTotal,
          paidAmount: sale.paidAmount,
          dueAmount,
          status: invStatus,
          amountInWords: amountToWordsINR(sale.grandTotal),
          businessSnapshot: {
            name: settings?.businessName || "Shree Wholesale Distributors",
            address: settings?.address || "",
            phone: settings?.phone || "",
            email: settings?.email || "",
            gstin: settings?.gstin || "",
            state: settings?.state || "Maharashtra",
          },
          terms: settings?.invoiceTerms || "",
        },
        { upsert: true, new: true, session: session ?? undefined }
      );

      sale.status = "FINALIZED";
      sale.finalizedAt = new Date();
      sale.dueAmount = dueAmount;
      await sale.save({ session: session ?? undefined });

      await recordAudit(
        auth.session,
        {
          action: "FINALIZE_SALE",
          entityType: "Sale",
          entityId: String(sale._id),
          details: `Finalized invoice ${sale.invoiceNumber}. Total: INR ${sale.grandTotal}, Due: INR ${dueAmount}`,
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
