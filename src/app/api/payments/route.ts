import { NextRequest, NextResponse } from "next/server";
import { connectDB, withTransaction } from "@/lib/mongodb";
import { Payment } from "@/models/Payment";
import { PaymentAllocation } from "@/models/PaymentAllocation";
import { Customer } from "@/models/Customer";
import { Supplier } from "@/models/Supplier";
import { Sale } from "@/models/Sale";
import { Invoice } from "@/models/Invoice";
import { Purchase } from "@/models/Purchase";
import { BusinessSettings } from "@/models/BusinessSettings";
import { requireApiAuth } from "@/lib/auth";
import { paymentSchema } from "@/lib/validations";
import { getNextSequence } from "@/lib/utils/sequence";
import { handleApiError, AppError } from "@/lib/utils/api";
import { recordAudit } from "@/lib/utils/audit";
import { round2 } from "@/lib/calculations/money";

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    await connectDB();
    const partyType = req.nextUrl.searchParams.get("partyType");
    const method = req.nextUrl.searchParams.get("method");

    const filter: Record<string, any> = {};
    if (partyType) filter.partyType = partyType;
    if (method) filter.method = method;

    const [items, customers, suppliers] = await Promise.all([
      Payment.find(filter).sort({ date: -1, createdAt: -1 }).limit(150).lean(),
      Customer.find().select("name shopName").lean(),
      Supplier.find().select("name companyName").lean(),
    ]);

    const custMap = new Map(customers.map((c: any) => [String(c._id), c.shopName || c.name]));
    const suppMap = new Map(suppliers.map((s: any) => [String(s._id), s.companyName || s.name]));

    const enriched = items.map((p: any) => ({
      ...p,
      partyName:
        p.partyType === "CUSTOMER"
          ? custMap.get(String(p.partyId)) || "Customer"
          : suppMap.get(String(p.partyId)) || "Supplier",
    }));

    return NextResponse.json({ items: enriched });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth("payments:manage");
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const data = paymentSchema.parse(await req.json());

    const created = await withTransaction(async (session) => {
      if (data.idempotencyKey) {
        const existing = await Payment.findOne({ idempotencyKey: data.idempotencyKey }).session(
          session
        );
        if (existing) return existing;
      }

      const settings = await BusinessSettings.findOne({ key: "DEFAULT" }).session(session);
      const prefix = settings?.receiptPrefix || "RCP";
      const receiptNumber = await getNextSequence("PAYMENT", prefix, session);

      const amount = round2(data.amount);
      let referenceNumber = "";

      if (data.partyType === "CUSTOMER") {
        const customer = await Customer.findById(data.partyId).session(session);
        if (!customer) throw new AppError("Customer not found", 404);

        if (data.referenceType === "SALE" && data.referenceId) {
          const sale = await Sale.findById(data.referenceId).session(session);
          if (!sale) throw new AppError("Sale invoice not found", 404);
          referenceNumber = sale.invoiceNumber;

          sale.paidAmount = round2(sale.paidAmount + amount);
          sale.dueAmount = round2(Math.max(0, sale.grandTotal - sale.paidAmount));
          sale.paymentStatus =
            sale.dueAmount === 0 ? "PAID" : sale.paidAmount > 0 ? "PARTIAL" : "UNPAID";
          await sale.save({ session: session ?? undefined });

          await Invoice.findOneAndUpdate(
            { saleId: sale._id },
            {
              paidAmount: sale.paidAmount,
              dueAmount: sale.dueAmount,
              status: sale.dueAmount === 0 ? "PAID" : "PARTIAL",
            },
            { session: session ?? undefined }
          );
        }

        // Decrease customer receivable balance
        await Customer.findByIdAndUpdate(
          data.partyId,
          { $inc: { currentBalance: -amount } },
          { session: session ?? undefined }
        );
      } else {
        const supplier = await Supplier.findById(data.partyId).session(session);
        if (!supplier) throw new AppError("Supplier not found", 404);

        if (data.referenceType === "PURCHASE" && data.referenceId) {
          const purchase = await Purchase.findById(data.referenceId).session(session);
          if (!purchase) throw new AppError("Purchase order not found", 404);
          referenceNumber = purchase.purchaseNumber;

          purchase.paidAmount = round2(purchase.paidAmount + amount);
          purchase.dueAmount = round2(Math.max(0, purchase.grandTotal - purchase.paidAmount));
          purchase.paymentStatus =
            purchase.dueAmount === 0 ? "PAID" : purchase.paidAmount > 0 ? "PARTIAL" : "UNPAID";
          await purchase.save({ session: session ?? undefined });
        }

        // Decrease supplier payable balance
        await Supplier.findByIdAndUpdate(
          data.partyId,
          { $inc: { currentBalance: -amount } },
          { session: session ?? undefined }
        );
      }

      const [pmt] = await Payment.create(
        [
          {
            receiptNumber,
            partyType: data.partyType,
            partyId: data.partyId,
            referenceType: data.referenceType || "ADVANCE",
            referenceId: data.referenceId || null,
            referenceNumber,
            amount,
            method: data.method,
            transactionRef: data.transactionRef,
            date: data.date ? new Date(data.date) : new Date(),
            notes: data.notes,
            idempotencyKey: data.idempotencyKey || undefined,
            createdBy: auth.session.userId,
          },
        ],
        { session: session ?? undefined }
      );

      if (data.referenceId && (data.referenceType === "SALE" || data.referenceType === "PURCHASE")) {
        await PaymentAllocation.create(
          [
            {
              paymentId: pmt._id,
              targetType: data.referenceType,
              targetId: data.referenceId,
              amount,
            },
          ],
          { session: session ?? undefined }
        );
      }

      await recordAudit(
        auth.session,
        {
          action: "RECORD_PAYMENT",
          entityType: "Payment",
          entityId: String(pmt._id),
          details: `Recorded ${data.partyType} payment ${receiptNumber}: INR ${amount} via ${data.method}`,
        },
        session
      );

      return pmt;
    });

    return NextResponse.json({ item: created }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
