import { NextRequest, NextResponse } from "next/server";
import { connectDB, isValidObjectId } from "@/lib/mongodb";
import { Supplier } from "@/models/Supplier";
import { Purchase } from "@/models/Purchase";
import { Payment } from "@/models/Payment";
import { PurchaseReturn } from "@/models/PurchaseReturn";
import { requireApiAuth } from "@/lib/auth";
import { supplierSchema } from "@/lib/validations";
import { handleApiError, AppError } from "@/lib/utils/api";
import { round2 } from "@/lib/calculations/money";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApiAuth();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { id } = await params;
    if (!isValidObjectId(id)) throw new AppError("Invalid supplier ID", 400);
    await connectDB();

    const supplier = await Supplier.findById(id).lean();
    if (!supplier) throw new AppError("Supplier not found", 404);

    const [purchases, payments, returns] = await Promise.all([
      Purchase.find({ supplierId: id }).sort({ purchaseDate: -1 }).lean(),
      Payment.find({ partyType: "SUPPLIER", partyId: id }).sort({ date: -1 }).lean(),
      PurchaseReturn.find({ supplierId: id }).sort({ returnDate: -1 }).lean(),
    ]);

    const rawEvents: Array<{
      date: Date;
      type: string;
      reference: string;
      description: string;
      debit: number;
      credit: number;
    }> = [];

    for (const po of purchases) {
      if (po.status === "RECEIVED") {
        rawEvents.push({
          date: new Date(po.purchaseDate),
          type: "PURCHASE",
          reference: po.purchaseNumber,
          description: `Purchase Received (${po.items?.length || 0} items)`,
          debit: 0,
          credit: po.grandTotal,
        });
      }
    }
    for (const p of payments) {
      rawEvents.push({
        date: new Date(p.date),
        type: "PAYMENT",
        reference: p.receiptNumber,
        description: `Payment made via ${p.method}${p.referenceNumber ? ` (${p.referenceNumber})` : ""}`,
        debit: p.amount,
        credit: 0,
      });
    }
    for (const r of returns) {
      if (r.status === "PROCESSED") {
        rawEvents.push({
          date: new Date(r.returnDate),
          type: "RETURN",
          reference: r.returnNumber,
          description: `Purchase Return${r.reason ? ` - ${r.reason}` : ""}`,
          debit: r.totalAmount,
          credit: 0,
        });
      }
    }

    rawEvents.sort((a, b) => a.date.getTime() - b.date.getTime());
    let running = (supplier as any).openingBalance || 0;
    const ledger = rawEvents.map((ev) => {
      running = round2(running + ev.credit - ev.debit);
      return { ...ev, balance: running };
    });

    return NextResponse.json({ supplier, purchases, payments, returns, ledger });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApiAuth("suppliers:manage");
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { id } = await params;
    if (!isValidObjectId(id)) throw new AppError("Invalid supplier ID", 400);
    const data = supplierSchema.partial().parse(await req.json());
    await connectDB();

    const update: Record<string, any> = { ...data };
    delete update.currentBalance;
    if (update.email === "") update.email = undefined;

    const updated = await Supplier.findByIdAndUpdate(id, update, { new: true });
    if (!updated) throw new AppError("Supplier not found", 404);
    return NextResponse.json({ item: updated });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApiAuth("suppliers:manage");
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { id } = await params;
    if (!isValidObjectId(id)) throw new AppError("Invalid supplier ID", 400);
    await connectDB();

    const hasPurchases = await Purchase.countDocuments({ supplierId: id });
    if (hasPurchases > 0) {
      throw new AppError("Cannot delete supplier with existing purchase records.", 400);
    }

    const deleted = await Supplier.findByIdAndDelete(id);
    if (!deleted) throw new AppError("Supplier not found", 404);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
