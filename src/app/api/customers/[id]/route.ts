import { NextRequest, NextResponse } from "next/server";
import { connectDB, isValidObjectId } from "@/lib/mongodb";
import { Customer } from "@/models/Customer";
import { Sale } from "@/models/Sale";
import { Payment } from "@/models/Payment";
import { SalesReturn } from "@/models/SalesReturn";
import { requireApiAuth } from "@/lib/auth";
import { customerSchema } from "@/lib/validations";
import { handleApiError, AppError } from "@/lib/utils/api";
import { round2 } from "@/lib/calculations/money";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApiAuth();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { id } = await params;
    if (!isValidObjectId(id)) throw new AppError("Invalid customer ID", 400);
    await connectDB();

    const customer = await Customer.findById(id).lean();
    if (!customer) throw new AppError("Customer not found", 404);

    const [sales, payments, returns] = await Promise.all([
      Sale.find({ customerId: id }).sort({ invoiceDate: -1 }).lean(),
      Payment.find({ partyType: "CUSTOMER", partyId: id }).sort({ date: -1 }).lean(),
      SalesReturn.find({ customerId: id }).sort({ returnDate: -1 }).lean(),
    ]);

    // Build chronological ledger entries
    const ledgerEvents: Array<{
      date: Date;
      type: string;
      reference: string;
      description: string;
      debit: number;
      credit: number;
      balance: number;
    }> = [];

    const rawEvents: Array<{
      date: Date;
      type: string;
      reference: string;
      description: string;
      debit: number;
      credit: number;
    }> = [];

    for (const s of sales) {
      if (s.status === "FINALIZED") {
        rawEvents.push({
          date: new Date(s.invoiceDate),
          type: "SALE",
          reference: s.invoiceNumber,
          description: `Sales Invoice (${s.items?.length || 0} items)`,
          debit: s.grandTotal,
          credit: 0,
        });
      }
    }
    for (const p of payments) {
      rawEvents.push({
        date: new Date(p.date),
        type: "PAYMENT",
        reference: p.receiptNumber,
        description: `Payment received via ${p.method}${p.referenceNumber ? ` (${p.referenceNumber})` : ""}`,
        debit: 0,
        credit: p.amount,
      });
    }
    for (const r of returns) {
      if (r.status === "APPROVED") {
        rawEvents.push({
          date: new Date(r.returnDate),
          type: "RETURN",
          reference: r.returnNumber,
          description: `Sales Return${r.reason ? ` - ${r.reason}` : ""}`,
          debit: 0,
          credit: r.totalAmount,
        });
      }
    }

    rawEvents.sort((a, b) => a.date.getTime() - b.date.getTime());
    let running = (customer as any).openingBalance || 0;
    for (const ev of rawEvents) {
      running = round2(running + ev.debit - ev.credit);
      ledgerEvents.push({ ...ev, balance: running });
    }

    return NextResponse.json({
      customer,
      sales,
      payments,
      returns,
      ledger: ledgerEvents,
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApiAuth("customers:manage");
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { id } = await params;
    if (!isValidObjectId(id)) throw new AppError("Invalid customer ID", 400);
    const data = customerSchema.partial().parse(await req.json());
    await connectDB();

    const update: Record<string, any> = { ...data };
    delete update.currentBalance;
    if (update.email === "") update.email = undefined;

    const updated = await Customer.findByIdAndUpdate(id, update, { new: true });
    if (!updated) throw new AppError("Customer not found", 404);
    return NextResponse.json({ item: updated });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApiAuth("customers:manage");
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { id } = await params;
    if (!isValidObjectId(id)) throw new AppError("Invalid customer ID", 400);
    await connectDB();

    const hasSales = await Sale.countDocuments({ customerId: id });
    if (hasSales > 0) {
      throw new AppError("Cannot delete customer with existing sales records.", 400);
    }

    const deleted = await Customer.findByIdAndDelete(id);
    if (!deleted) throw new AppError("Customer not found", 404);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
