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
  status: z.enum(["ACTIVE", "INACTIVE"]).optional().default("ACTIVE"),
});

export const brandSchema = z.object({
  name: z.string().min(1, "Brand name is required").max(100),
  logo: z.string().optional().nullable(),
  description: z.string().max(500).optional(),
  status: z.enum(["ACTIVE", "INACTIVE"]).optional().default("ACTIVE"),
});

export const productSchema = z.object({
  name: z.string().min(1, "Product name is required").max(150),
  sku: z.string().min(1, "SKU is required").max(60),
  barcode: z.string().max(60).optional().nullable(),
  image: z.string().optional().nullable(),
  brandId: z.string().optional().nullable(),
  categoryId: z.string().min(1, "Category is required"),
  subcategoryId: z.string().optional().nullable(),
  unitName: z.string().min(1, "Unit is required").default("Packet"),
  purchasePrice: z.coerce.number().min(0, "Purchase price cannot be negative"),
  wholesalePrice: z.coerce.number().min(0, "Wholesale price cannot be negative"),
  mrp: z.coerce.number().min(0).optional().nullable(),
  priceLevels: z
    .array(
      z.object({
        label: z.string().min(1),
        minQty: z.coerce.number().min(1),
        price: z.coerce.number().min(0),
      })
    )
    .optional()
    .default([]),
  currentStock: z.coerce.number().min(0).optional().default(0),
  minStock: z.coerce.number().min(0).default(10),
  supplierId: z.string().optional().nullable(),
  description: z.string().max(1000).optional(),
  status: z.enum(["ACTIVE", "INACTIVE"]).optional().default("ACTIVE"),
  taxRate: z.coerce.number().min(0).max(100).default(18),
  cessRate: z.coerce.number().min(0).max(300).default(0),
  hsnCode: z.string().max(20).optional(),
  isRegulated: z.boolean().optional().default(false),
  complianceNote: z.string().max(500).optional(),
  trackBatch: z.boolean().optional().default(false),
  trackExpiry: z.boolean().optional().default(false),
});

export const customerSchema = z.object({
  name: z.string().min(1, "Customer name is required").max(120),
  shopName: z.string().min(1, "Shop / business name is required").max(150),
  phone: z.string().min(6, "Valid mobile number is required").max(20),
  email: z.string().email().optional().or(z.literal("")),
  gstin: z.string().max(20).optional(),
  billingAddress: z.string().max(400).optional(),
  shippingAddress: z.string().max(400).optional(),
  state: z.string().max(80).optional().default("Maharashtra"),
  city: z.string().max(80).optional(),
  pincode: z.string().max(12).optional(),
  openingBalance: z.coerce.number().optional().default(0),
  creditLimit: z.coerce.number().min(0).optional().default(0),
  paymentTerms: z.string().max(60).optional().default("Net 15"),
  isAuthorizedForRegulated: z.boolean().optional().default(true),
  licenseNumber: z.string().max(80).optional(),
  status: z.enum(["ACTIVE", "INACTIVE"]).optional().default("ACTIVE"),
});

export const supplierSchema = z.object({
  name: z.string().min(1, "Supplier name is required").max(120),
  companyName: z.string().min(1, "Company name is required").max(150),
  contactPerson: z.string().max(120).optional(),
  phone: z.string().min(6, "Valid mobile number is required").max(20),
  email: z.string().email().optional().or(z.literal("")),
  gstin: z.string().max(20).optional(),
  address: z.string().max(400).optional(),
  city: z.string().max(80).optional(),
  state: z.string().max(80).optional().default("Maharashtra"),
  openingBalance: z.coerce.number().optional().default(0),
  paymentTerms: z.string().max(60).optional().default("Net 30"),
  licenseNumber: z.string().max(80).optional(),
  status: z.enum(["ACTIVE", "INACTIVE"]).optional().default("ACTIVE"),
});

export const purchaseLineSchema = z.object({
  productId: z.string().min(1, "Product is required"),
  quantity: z.coerce.number().positive("Quantity must be greater than 0"),
  rate: z.coerce.number().min(0, "Rate cannot be negative"),
  discountPercent: z.coerce.number().min(0).max(100).optional().default(0),
  taxRate: z.coerce.number().min(0).max(100).optional(),
  cessRate: z.coerce.number().min(0).max(300).optional(),
  batchNumber: z.string().optional(),
  expiryDate: z.string().optional().nullable(),
});

export const purchaseSchema = z.object({
  supplierId: z.string().min(1, "Supplier is required"),
  supplierInvoiceNumber: z.string().max(80).optional(),
  purchaseDate: z.string().optional(),
  isInterState: z.boolean().optional().default(false),
  paidAmount: z.coerce.number().min(0).optional().default(0),
  paymentMethod: z
    .enum(["CASH", "UPI", "BANK_TRANSFER", "CHEQUE", "OTHER"])
    .optional()
    .default("BANK_TRANSFER"),
  notes: z.string().max(1000).optional(),
  items: z.array(purchaseLineSchema).min(1, "Add at least one product item"),
});

export const saleLineSchema = z.object({
  productId: z.string().min(1, "Product is required"),
  quantity: z.coerce.number().positive("Quantity must be greater than 0"),
  rate: z.coerce.number().min(0, "Rate cannot be negative"),
  discountPercent: z.coerce.number().min(0).max(100).optional().default(0),
  taxRate: z.coerce.number().min(0).max(100).optional(),
  cessRate: z.coerce.number().min(0).max(300).optional(),
});

export const saleSchema = z.object({
  customerId: z.string().min(1, "Customer is required"),
  invoiceDate: z.string().optional(),
  dueDate: z.string().optional().nullable(),
  isInterState: z.boolean().optional().default(false),
  paidAmount: z.coerce.number().min(0).optional().default(0),
  paymentMethod: z
    .enum(["CASH", "UPI", "BANK_TRANSFER", "CHEQUE", "OTHER"])
    .optional()
    .default("CASH"),
  notes: z.string().max(1000).optional(),
  items: z.array(saleLineSchema).min(1, "Add at least one product item"),
});

export const paymentSchema = z.object({
  partyType: z.enum(["CUSTOMER", "SUPPLIER"]),
  partyId: z.string().min(1, "Party is required"),
  referenceType: z.enum(["SALE", "PURCHASE", "ADVANCE"]).optional().default("ADVANCE"),
  referenceId: z.string().optional().nullable(),
  amount: z.coerce.number().positive("Payment amount must be greater than 0"),
  method: z
    .enum(["CASH", "UPI", "BANK_TRANSFER", "CHEQUE", "OTHER"])
    .default("CASH"),
  transactionRef: z.string().max(100).optional(),
  date: z.string().optional(),
  notes: z.string().max(500).optional(),
  idempotencyKey: z.string().max(100).optional(),
});

export const expenseSchema = z.object({
  title: z.string().min(1, "Expense title is required").max(150),
  categoryName: z.string().min(1, "Category is required").max(80),
  amount: z.coerce.number().positive("Amount must be greater than 0"),
  date: z.string().optional(),
  paymentMethod: z
    .enum(["CASH", "UPI", "BANK_TRANSFER", "CHEQUE", "OTHER"])
    .default("CASH"),
  description: z.string().max(600).optional(),
});

export const stockAdjustmentSchema = z.object({
  productId: z.string().min(1, "Product is required"),
  type: z.enum(["ADJUSTMENT_IN", "ADJUSTMENT_OUT", "DAMAGED", "EXPIRED"]),
  quantity: z.coerce.number().positive("Quantity must be positive"),
  reason: z.string().min(1, "Reason is required").max(300),
  batchNumber: z.string().optional(),
});

export const userCreateSchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  email: z.string().email("Valid email required"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  phone: z.string().max(20).optional(),
  role: z.enum(["SUPER_ADMIN", "ADMIN", "MANAGER", "ACCOUNTANT", "STAFF"]),
  status: z.enum(["ACTIVE", "DISABLED"]).optional().default("ACTIVE"),
});

export const userUpdateSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  phone: z.string().max(20).optional(),
  role: z.enum(["SUPER_ADMIN", "ADMIN", "MANAGER", "ACCOUNTANT", "STAFF"]).optional(),
  status: z.enum(["ACTIVE", "DISABLED"]).optional(),
  password: z.string().min(6).optional(),
});
