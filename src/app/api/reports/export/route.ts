import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { Sale } from "@/models/Sale";
import { Purchase } from "@/models/Purchase";
import { Product } from "@/models/Product";
import { requireApiAuth } from "@/lib/auth";
import ExcelJS from "exceljs";

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth("reports:view");
  if (auth.errorResponse) return auth.errorResponse;

  try {
    await connectDB();
    const type = req.nextUrl.searchParams.get("type") || "sales";

    const workbook = new ExcelJS.Workbook();
    workbook.creator = "Wholesale ERP";
    const sheet = workbook.addWorksheet(type.toUpperCase());

    if (type === "sales") {
      sheet.columns = [
        { header: "Invoice #", key: "invoiceNumber", width: 18 },
        { header: "Date", key: "date", width: 14 },
        { header: "Customer", key: "customer", width: 26 },
        { header: "Taxable (INR)", key: "taxable", width: 15 },
        { header: "Tax (INR)", key: "tax", width: 13 },
        { header: "Grand Total (INR)", key: "total", width: 18 },
        { header: "Paid (INR)", key: "paid", width: 14 },
        { header: "Due (INR)", key: "due", width: 14 },
        { header: "Status", key: "status", width: 13 },
      ];
      const rows = await Sale.find().populate("customerId", "shopName name").sort({ invoiceDate: -1 }).lean();
      for (const r of rows as any[]) {
        sheet.addRow({
          invoiceNumber: r.invoiceNumber,
          date: new Date(r.invoiceDate).toISOString().slice(0, 10),
          customer: r.customerId?.shopName || r.customerId?.name || "",
          taxable: r.taxableTotal,
          tax: r.taxTotal,
          total: r.grandTotal,
          paid: r.paidAmount,
          due: r.dueAmount,
          status: r.status,
        });
      }
    } else if (type === "purchases") {
      sheet.columns = [
        { header: "PO #", key: "purchaseNumber", width: 18 },
        { header: "Date", key: "date", width: 14 },
        { header: "Supplier", key: "supplier", width: 26 },
        { header: "Taxable (INR)", key: "taxable", width: 15 },
        { header: "Tax (INR)", key: "tax", width: 13 },
        { header: "Grand Total (INR)", key: "total", width: 18 },
        { header: "Paid (INR)", key: "paid", width: 14 },
        { header: "Due (INR)", key: "due", width: 14 },
        { header: "Status", key: "status", width: 13 },
      ];
      const rows = await Purchase.find().populate("supplierId", "companyName name").sort({ purchaseDate: -1 }).lean();
      for (const r of rows as any[]) {
        sheet.addRow({
          purchaseNumber: r.purchaseNumber,
          date: new Date(r.purchaseDate).toISOString().slice(0, 10),
          supplier: r.supplierId?.companyName || r.supplierId?.name || "",
          taxable: r.taxableTotal,
          tax: r.taxTotal,
          total: r.grandTotal,
          paid: r.paidAmount,
          due: r.dueAmount,
          status: r.status,
        });
      }
    } else {
      sheet.columns = [
        { header: "SKU", key: "sku", width: 16 },
        { header: "Product Name", key: "name", width: 30 },
        { header: "Category", key: "category", width: 20 },
        { header: "Unit", key: "unit", width: 12 },
        { header: "Stock", key: "stock", width: 12 },
        { header: "Min Stock", key: "minStock", width: 12 },
        { header: "Purchase Price", key: "purchasePrice", width: 15 },
        { header: "Wholesale Price", key: "wholesalePrice", width: 15 },
        { header: "GST %", key: "taxRate", width: 10 },
      ];
      const rows = await Product.find().populate("categoryId", "name").sort({ name: 1 }).lean();
      for (const p of rows as any[]) {
        sheet.addRow({
          sku: p.sku,
          name: p.name,
          category: p.categoryId?.name || "",
          unit: p.unitName,
          stock: p.currentStock,
          minStock: p.minStock,
          purchasePrice: p.purchasePrice,
          wholesalePrice: p.wholesalePrice,
          taxRate: p.taxRate,
        });
      }
    }

    sheet.getRow(1).font = { bold: true };
    const buffer = await workbook.xlsx.writeBuffer();

    return new NextResponse(Buffer.from(buffer), {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${type}-report.xlsx"`,
      },
    });
  } catch (err) {
    console.error("[Excel Export]", err);
    return NextResponse.json({ error: "Failed to generate Excel export" }, { status: 500 });
  }
}
