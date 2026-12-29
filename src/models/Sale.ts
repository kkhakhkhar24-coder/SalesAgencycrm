import mongoose, { Schema, type Document, type Types } from "mongoose";

export interface ISaleItem {
  productId: Types.ObjectId;
  productName: string;
  sku: string;
  hsnCode?: string;
  unit: string;
  quantity: number;
  rate: number;
  costPrice: number; // COGS snapshot at time of sale
  discountPercent: number;
  discountAmount: number;
  taxRate: number;
  cessRate: number;
  taxableAmount: number;
  cgst: number;
  sgst: number;
  igst: number;
  cess: number;
  taxAmount: number;
  total: number;
}

export interface ISale extends Document {
  invoiceNumber: string;
  customerId?: Types.ObjectId | null;
  invoiceDate: Date;
  dueDate?: Date;
  items: ISaleItem[];
  subtotal: number;
  discountTotal: number;
  taxableTotal: number;
  cgstTotal: number;
  sgstTotal: number;
  igstTotal: number;
  cessTotal: number;
  taxTotal: number;
  roundOff: number;
  grandTotal: number;
  cogsTotal: number;
  paidAmount: number;
  dueAmount: number;
  paymentMethod?: string;
  paymentStatus: "UNPAID" | "PARTIAL" | "PAID";
  status: "DRAFT" | "FINALIZED" | "CANCELLED";
  isInterState: boolean;
  finalizedAt?: Date;
  cancelledAt?: Date;
  cancelReason?: string;
  notes?: string;
  createdBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const SaleItemSchema = new Schema<ISaleItem>(
  {
    productId: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    productName: { type: String, required: true },
    sku: { type: String, required: true },
    hsnCode: { type: String },
    unit: { type: String, default: "Packet" },
    quantity: { type: Number, required: true, min: 0.01 },
    rate: { type: Number, required: true, min: 0 },
    costPrice: { type: Number, default: 0 },
    discountPercent: { type: Number, default: 0 },
    discountAmount: { type: Number, default: 0 },
    taxRate: { type: Number, default: 0 },
    cessRate: { type: Number, default: 0 },
    taxableAmount: { type: Number, default: 0 },
    cgst: { type: Number, default: 0 },
    sgst: { type: Number, default: 0 },
    igst: { type: Number, default: 0 },
    cess: { type: Number, default: 0 },
    taxAmount: { type: Number, default: 0 },
    total: { type: Number, required: true },
  },
  { _id: false }
);

const SaleSchema = new Schema<ISale>(
  {
    invoiceNumber: { type: String, required: true, unique: true, index: true },
    customerId: { type: Schema.Types.ObjectId, ref: "Customer", default: null, index: true },
    invoiceDate: { type: Date, required: true, default: Date.now, index: true },
    dueDate: { type: Date },
    items: { type: [SaleItemSchema], required: true },
    subtotal: { type: Number, required: true, default: 0 },
    discountTotal: { type: Number, default: 0 },
    taxableTotal: { type: Number, default: 0 },
    cgstTotal: { type: Number, default: 0 },
    sgstTotal: { type: Number, default: 0 },
    igstTotal: { type: Number, default: 0 },
    cessTotal: { type: Number, default: 0 },
    taxTotal: { type: Number, default: 0 },
    roundOff: { type: Number, default: 0 },
    grandTotal: { type: Number, required: true, default: 0 },
    cogsTotal: { type: Number, default: 0 },
    paidAmount: { type: Number, default: 0 },
    dueAmount: { type: Number, default: 0 },
    paymentMethod: { type: String, default: "CASH" },
    paymentStatus: {
      type: String,
      enum: ["UNPAID", "PARTIAL", "PAID"],
      default: "UNPAID",
      index: true,
    },
    status: {
      type: String,
      enum: ["DRAFT", "FINALIZED", "CANCELLED"],
      default: "DRAFT",
      index: true,
    },
    isInterState: { type: Boolean, default: false },
    finalizedAt: { type: Date },
    cancelledAt: { type: Date },
    cancelReason: { type: String, trim: true },
    notes: { type: String, trim: true },
    createdBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

if (mongoose.models.Sale?.schema.path("customerId")?.isRequired) {
  delete mongoose.models.Sale;
}

export const Sale = mongoose.models.Sale || mongoose.model<ISale>("Sale", SaleSchema);
