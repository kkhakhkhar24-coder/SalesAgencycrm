import { NextRequest, NextResponse } from "next/server";
import { connectDB, withTransaction } from "@/lib/mongodb";
import { Purchase } from "@/models/Purchase";
import { Product } from "@/models/Product";
import { Supplier } from "@/models/Supplier";
import { BusinessSettings } from "@/models/BusinessSettings";
import { requireApiAuth } from "@/lib/auth";
import { purchaseSchema } from "@/lib/validations";
import { calculateLineItem, calculateDocumentTotals, round2 } from "@/lib/calculations/money";
import { getNextSequence } from "@/lib/utils/sequence";
import { handleApiError, AppError } from "@/lib/utils/api";
import { recordAudit } from "@/lib/utils/audit";

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    await connectDB();
    const q = req.nextUrl.searchParams.get("q")?.trim();
    const status = req.nextUrl.searchParams.get("status");
    const supplierId = req.nextUrl.searchParams.get("supplierId");

    const filter: Record<string, any> = {};
    if (q) {
      filter.$or = [
        { purchaseNumber: { $regex: q, $options: "i" } },
        { supplierInvoiceNumber: { $regex: q, $options: "i" } },
      ];
    }
    if (status) filter.status = status;
    if (supplierId) filter.supplierId = supplierId;

    const items = await Purchase.find(filter)
      .populate("supplierId", "name companyName phone gstin state")
      .sort({ createdAt: -1 })
      .limit(150)
      .lean();

    return NextResponse.json({ items });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth("purchases:manage");
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const data = purchaseSchema.parse(await req.json());

    const created = await withTransaction(async (session) => {
      const supplier = await Supplier.findById(data.supplierId).session(session);
      if (!supplier) throw new AppError("Supplier not found", 404);

      const settings = await BusinessSettings.findOne({ key: "DEFAULT" }).session(session);
      const prefix = settings?.purchasePrefix || "PO";
      const purchaseNumber = await getNextSequence("PURCHASE", prefix, session);

      const builtItems = [];
      const lineResults = [];

      for (const line of data.items) {
        const product = await Product.findById(line.productId).session(session);
        if (!product) throw new AppError(`Product not found: ${line.productId}`, 404);

        const taxRate = line.taxRate ?? product.taxRate ?? 0;
        const cessRate = line.cessRate ?? product.cessRate ?? 0;
        const calc = calculateLineItem(
          {
            quantity: line.quantity,
            rate: line.rate,
            discountPercent: line.discountPercent ?? 0,
            taxRate,
            cessRate,
          },
          data.isInterState
        );
        lineResults.push(calc);

        builtItems.push({
          productId: product._id,
          productName: product.name,
          sku: product.sku,
          unit: product.unitName || "Packet",
          quantity: line.quantity,
          rate: round2(line.rate),
          discountPercent: line.discountPercent ?? 0,
          discountAmount: calc.discount,
          taxRate,
          cessRate,
          taxableAmount: calc.taxable,
          cgst: calc.cgst,
          sgst: calc.sgst,
          igst: calc.igst,
          cess: calc.cess,
          taxAmount: calc.tax,
          total: calc.total,
          batchNumber: line.batchNumber,
          expiryDate: line.expiryDate ? new Date(line.expiryDate) : undefined,
        });
      }

      const totals = calculateDocumentTotals(lineResults);
      const paidAmount = Math.min(round2(data.paidAmount || 0), totals.grandTotal);
      const dueAmount = round2(Math.max(0, totals.grandTotal - paidAmount));
      const paymentStatus =
        dueAmount === 0 ? "PAID" : paidAmount > 0 ? "PARTIAL" : "UNPAID";

      const [purchase] = await Purchase.create(
        [
          {
            purchaseNumber,
            supplierId: supplier._id,
            supplierInvoiceNumber: data.supplierInvoiceNumber,
            purchaseDate: data.purchaseDate ? new Date(data.purchaseDate) : new Date(),
            items: builtItems,
            subtotal: totals.subtotal,
            discountTotal: totals.discountTotal,
            taxableTotal: totals.taxableTotal,
            cgstTotal: totals.cgstTotal,
            sgstTotal: totals.sgstTotal,
            igstTotal: totals.igstTotal,
            cessTotal: totals.cessTotal,
            taxTotal: totals.taxTotal,
            roundOff: totals.roundOff,
            grandTotal: totals.grandTotal,
            paidAmount,
            dueAmount,
            paymentStatus,
            status: "DRAFT",
            isInterState: data.isInterState,
            notes: data.notes,
            createdBy: auth.session.userId,
          },
        ],
        { session: session ?? undefined }
      );

      await recordAudit(
        auth.session,
        {
          action: "CREATE",
          entityType: "Purchase",
          entityId: String(purchase._id),
          details: `Created draft purchase ${purchase.purchaseNumber} for ${supplier.companyName} (INR ${purchase.grandTotal})`,
        },
        session
      );

      return purchase;
    });

    return NextResponse.json({ item: created }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
