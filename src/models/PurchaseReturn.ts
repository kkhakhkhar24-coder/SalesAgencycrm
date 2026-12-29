import mongoose, { Schema, type Document, type Types } from "mongoose";

export interface IReturnItem {
  productId: Types.ObjectId;
  productName: string;
  sku: string;
  quantity: number;
  rate: number;
  taxRate: number;
  total: number;
}

export interface IPurchaseReturn extends Document {
  returnNumber: string;
  purchaseId: Types.ObjectId;
  supplierId: Types.ObjectId;
  returnDate: Date;
  items: IReturnItem[];
  totalAmount: number;
  reason?: string;
  status: "PROCESSED" | "CANCELLED";
  createdBy?: Types.ObjectId;
}

const ReturnItemSchema = new Schema<IReturnItem>(
  {
    productId: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    productName: { type: String, required: true },
    sku: { type: String, required: true },
    quantity: { type: Number, required: true, min: 0.01 },
    rate: { type: Number, required: true, min: 0 },
    taxRate: { type: Number, default: 0 },
    total: { type: Number, required: true },
  },
  { _id: false }
);

const PurchaseReturnSchema = new Schema<IPurchaseReturn>(
  {
    returnNumber: { type: String, required: true, unique: true, index: true },
    purchaseId: { type: Schema.Types.ObjectId, ref: "Purchase", required: true, index: true },
    supplierId: { type: Schema.Types.ObjectId, ref: "Supplier", required: true, index: true },
    returnDate: { type: Date, default: Date.now, index: true },
    items: { type: [ReturnItemSchema], required: true },
    totalAmount: { type: Number, required: true, default: 0 },
    reason: { type: String, trim: true },
    status: { type: String, enum: ["PROCESSED", "CANCELLED"], default: "PROCESSED" },
    createdBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

export const PurchaseReturn =
  mongoose.models.PurchaseReturn ||
  mongoose.model<IPurchaseReturn>("PurchaseReturn", PurchaseReturnSchema);
