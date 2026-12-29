import { NextRequest, NextResponse } from "next/server";
import { connectDB, withTransaction } from "@/lib/mongodb";
import { Sale } from "@/models/Sale";
import { Product } from "@/models/Product";
import { requireApiAuth } from "@/lib/auth";
import { saleSchema } from "@/lib/validations";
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

    const filter: Record<string, any> = {};
    if (q) {
      filter.invoiceNumber = { $regex: q, $options: "i" };
    }
    if (status) filter.status = status;

    const items = await Sale.find(filter)
      .select("invoiceNumber invoiceDate items paymentMethod grandTotal status createdAt")
      .sort({ createdAt: -1 })
      .limit(150)
      .lean();

    return NextResponse.json({ items });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth("sales:manage");
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const data = saleSchema.parse(await req.json());

    const created = await withTransaction(async (session) => {
      const invoiceNumber = await getNextSequence("SALE", "INV", session);

      const builtItems = [];
      const lineResults = [];
      let cogsTotal = 0;

      for (const line of data.items) {
        const product = await Product.findById(line.productId).session(session);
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

      const [sale] = await Sale.create(
        [
          {
            invoiceNumber,
            invoiceDate: data.invoiceDate ? new Date(data.invoiceDate) : new Date(),
            items: builtItems,
            subtotal: totals.subtotal,
            discountTotal: 0,
            taxableTotal: totals.taxableTotal,
            cgstTotal: 0,
            sgstTotal: 0,
            igstTotal: 0,
            cessTotal: 0,
            taxTotal: 0,
            roundOff: totals.roundOff,
            grandTotal: totals.grandTotal,
            cogsTotal: round2(cogsTotal),
            paidAmount: totals.grandTotal,
            dueAmount: 0,
            paymentMethod: data.paymentMethod,
            paymentStatus: "PAID",
            status: "DRAFT",
            isInterState: false,
            createdBy: auth.session.userId,
          },
        ],
        { session: session ?? undefined }
      );

      await recordAudit(
        auth.session,
        {
          action: "CREATE",
          entityType: "Sale",
          entityId: String(sale._id),
          details: `Created draft sale ${sale.invoiceNumber} (INR ${sale.grandTotal})`,
        },
        session
      );

      return sale;
    });

    return NextResponse.json({ item: created }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
