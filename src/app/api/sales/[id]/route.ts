import { NextRequest, NextResponse } from "next/server";
import { connectDB, isValidObjectId } from "@/lib/mongodb";
import { Sale } from "@/models/Sale";
import { Product } from "@/models/Product";
import { requireApiAuth } from "@/lib/auth";
import { saleSchema } from "@/lib/validations";
import { calculateLineItem, calculateDocumentTotals, round2 } from "@/lib/calculations/money";
import { handleApiError, AppError } from "@/lib/utils/api";
import { recordAudit } from "@/lib/utils/audit";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApiAuth();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { id } = await params;
    if (!isValidObjectId(id)) throw new AppError("Invalid sale ID", 400);
    await connectDB();

    const item = await Sale.findById(id).lean();
    if (!item) throw new AppError("Sale not found", 404);
    return NextResponse.json({ item });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApiAuth("sales:manage");
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { id } = await params;
    if (!isValidObjectId(id)) throw new AppError("Invalid sale ID", 400);
    const data = saleSchema.parse(await req.json());
    await connectDB();

    const sale = await Sale.findById(id);
    if (!sale) throw new AppError("Sale not found", 404);
    if (sale.status !== "DRAFT") {
      throw new AppError("Only draft sales can be edited.", 400);
    }

    const builtItems = [];
    const lineResults = [];
    let cogsTotal = 0;

    for (const line of data.items) {
      const product = await Product.findById(line.productId);
      if (!product) throw new AppError(`Product not found: ${line.productId}`, 404);

      const costPrice = product.purchasePrice || 0;
      cogsTotal += line.quantity * costPrice;

      const calc = calculateLineItem(
        {
          quantity: line.quantity,
          rate: line.rate,
          discountPercent: 0,
          taxRate: 0,
          cessRate: 0,
        },
        false
      );
      lineResults.push(calc);

      builtItems.push({
        productId: product._id,
        productName: product.name,
        sku: product.sku,
        unit: product.unitName || "Packet",
        quantity: line.quantity,
        rate: round2(line.rate),
        costPrice: round2(costPrice),
        discountPercent: 0,
        discountAmount: 0,
        taxRate: 0,
        cessRate: 0,
        taxableAmount: calc.taxable,
        cgst: 0,
        sgst: 0,
        igst: 0,
        cess: 0,
        taxAmount: 0,
        total: calc.total,
      });
    }

    const totals = calculateDocumentTotals(lineResults, 0, false);

    sale.invoiceDate = data.invoiceDate ? new Date(data.invoiceDate) : sale.invoiceDate;
    sale.paymentMethod = data.paymentMethod;
    sale.items = builtItems as any;
    sale.subtotal = totals.subtotal;
    sale.taxableTotal = totals.taxableTotal;
    sale.roundOff = totals.roundOff;
    sale.grandTotal = totals.grandTotal;
    sale.cogsTotal = round2(cogsTotal);
    sale.paidAmount = totals.grandTotal;
    sale.dueAmount = 0;

    await sale.save();

    await recordAudit(auth.session, {
      action: "UPDATE",
      entityType: "Sale",
      entityId: String(sale._id),
      details: `Updated draft sale ${sale.invoiceNumber} (INR ${sale.grandTotal})`,
    });

    return NextResponse.json({ item: sale });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApiAuth("sales:manage");
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { id } = await params;
    if (!isValidObjectId(id)) throw new AppError("Invalid sale ID", 400);
    await connectDB();

    const sale = await Sale.findById(id);
    if (!sale) throw new AppError("Sale not found", 404);
    if (sale.status !== "DRAFT") {
      throw new AppError("Only draft sales can be deleted.", 400);
    }

    await sale.deleteOne();
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
