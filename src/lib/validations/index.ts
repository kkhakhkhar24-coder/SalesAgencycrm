import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(4, "Password is required"),
});

export const categorySchema = z.object({
  name: z.string().min(1, "Category name is required").max(100),
  parentId: z.string().optional().nullable(),
  image: z.string().optional().nullable(),
  description: z.string().max(500).optional(),
  isRegulated: z.boolean().optional().default(false),
});

export const productSchema = z.object({
  name: z.string().min(1, "Product name is required").max(150),
  sku: z.string().max(60).optional(),
  categoryId: z.string().min(1, "Category is required"),
  unitName: z.string().min(1, "Unit is required").optional().default("Packet"),
  purchasePrice: z.coerce.number().positive("Purchase price must be greater than 0"),
  wholesalePrice: z.coerce.number().positive("Sell price must be greater than 0"),
  mrp: z.coerce.number().positive("MRP must be greater than 0").optional().nullable(),
  status: z.enum(["IN-STOCK", "OUT-OF-STOCK"]).optional().default("IN-STOCK"),
});

export const saleLineSchema = z.object({
  productId: z.string().min(1, "Product is required"),
  quantity: z.coerce.number().int("Qty must be an integer").min(1, "Qty must be at least 1"),
  rate: z.coerce.number().positive("Rate must be greater than 0"),
  discountPercent: z.coerce.number().min(0).max(100).optional().default(0),
  taxRate: z.coerce.number().min(0).max(100).optional(),
  cessRate: z.coerce.number().min(0).max(300).optional(),
});

export const saleSchema = z.object({
  customerId: z.string().optional().nullable(),
  invoiceDate: z.string().min(1, "Date is required"),
  dueDate: z.string().optional().nullable(),
  isInterState: z.boolean().optional().default(false),
  paidAmount: z.coerce.number().min(0).optional().default(0),
  paymentMethod: z.enum(["CASH", "UPI"]),
  items: z.array(saleLineSchema).min(1, "Add at least one product item"),
});
