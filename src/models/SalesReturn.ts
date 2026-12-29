import mongoose, { Schema, type Document, type Types } from "mongoose";

export interface ISalesReturnItem {
  productId: Types.ObjectId;
  productName: string;
  sku: string;
  quantity: number;
  rate: number;
  costPrice: number;
  taxRate: number;
  total: number;
}

export interface ISalesReturn extends Document {
  returnNumber: string;
  saleId: Types.ObjectId;
  customerId: Types.ObjectId;
  returnDate: Date;
  items: ISalesReturnItem[];
  totalAmount: number;
  cogsReversed: number;
  reason?: string;
  status: "APPROVED" | "CANCELLED";
  createdBy?: Types.ObjectId;
}

const SalesReturnItemSchema = new Schema<ISalesReturnItem>(
  {
    productId: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    productName: { type: String, required: true },
    sku: { type: String, required: true },
    quantity: { type: Number, required: true, min: 0.01 },
    rate: { type: Number, required: true, min: 0 },
    costPrice: { type: Number, default: 0 },
    taxRate: { type: Number, default: 0 },
    total: { type: Number, required: true },
  },
  { _id: false }
);

const SalesReturnSchema = new Schema<ISalesReturn>(
  {
    returnNumber: { type: String, required: true, unique: true, index: true },
    saleId: { type: Schema.Types.ObjectId, ref: "Sale", required: true, index: true },
    customerId: { type: Schema.Types.ObjectId, ref: "Customer", required: true, index: true },
    returnDate: { type: Date, default: Date.now, index: true },
    items: { type: [SalesReturnItemSchema], required: true },
    totalAmount: { type: Number, required: true, default: 0 },
    cogsReversed: { type: Number, default: 0 },
    reason: { type: String, trim: true },
    status: { type: String, enum: ["APPROVED", "CANCELLED"], default: "APPROVED" },
    createdBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

export const SalesReturn =
  mongoose.models.SalesReturn || mongoose.model<ISalesReturn>("SalesReturn", SalesReturnSchema);
