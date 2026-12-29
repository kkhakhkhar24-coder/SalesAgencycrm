import { NextRequest, NextResponse } from "next/server";
import { connectDB, withTransaction } from "@/lib/mongodb";
import { Sale } from "@/models/Sale";
import { Product } from "@/models/Product";
import { Customer } from "@/models/Customer";
import { Inventory } from "@/models/Inventory";
import { BusinessSettings } from "@/models/BusinessSettings";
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
    const customerId = req.nextUrl.searchParams.get("customerId");

    const filter: Record<string, any> = {};
    if (q) {
      filter.invoiceNumber = { $regex: q, $options: "i" };
    }
    if (status) filter.status = status;
    if (customerId) filter.customerId = customerId;

    const items = await Sale.find(filter)
      .populate("customerId", "name shopName phone gstin state")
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
      const customer = await Customer.findById(data.customerId).session(session);
      if (!customer) throw new AppError("Customer not found", 404);

      const settings = await BusinessSettings.findOne({ key: "DEFAULT" }).session(session);
      const prefix = settings?.invoicePrefix || "INV";
      const invoiceNumber = await getNextSequence("SALE", prefix, session);

      const builtItems = [];
      const lineResults = [];
      let cogsTotal = 0;

      for (const line of data.items) {
        const product = await Product.findById(line.productId).session(session);
        if (!product) throw new AppError(`Product not found: ${line.productId}`, 404);

        if (
          settings?.requireCustomerLicenseForRegulated &&
          product.isRegulated &&
          !customer.isAuthorizedForRegulated
        ) {
          throw new AppError(
            `Customer ${customer.shopName} is not authorized for regulated product ${product.name}.`,
            403
          );
        }

        const inv = await Inventory.findOne({ productId: product._id, warehouseId: null }).session(
          session
        );
        const costPrice = inv?.averageCost || product.purchasePrice || 0;
        cogsTotal += line.quantity * costPrice;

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
          hsnCode: product.hsnCode,
          unit: product.unitName || "Packet",
          quantity: line.quantity,
          rate: round2(line.rate),
          costPrice: round2(costPrice),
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
        });
      }

      const totals = calculateDocumentTotals(lineResults);
      const paidAmount = Math.min(round2(data.paidAmount || 0), totals.grandTotal);
      const dueAmount = round2(Math.max(0, totals.grandTotal - paidAmount));
      const paymentStatus =
        dueAmount === 0 ? "PAID" : paidAmount > 0 ? "PARTIAL" : "UNPAID";

      const [sale] = await Sale.create(
        [
          {
            invoiceNumber,
            customerId: customer._id,
            invoiceDate: data.invoiceDate ? new Date(data.invoiceDate) : new Date(),
            dueDate: data.dueDate ? new Date(data.dueDate) : undefined,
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
            cogsTotal: round2(cogsTotal),
            paidAmount,
            dueAmount,
            paymentMethod: data.paymentMethod,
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
          entityType: "Sale",
          entityId: String(sale._id),
          details: `Created draft sale ${sale.invoiceNumber} for ${customer.shopName} (INR ${sale.grandTotal})`,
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
