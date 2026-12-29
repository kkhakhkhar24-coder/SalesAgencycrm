import mongoose, { Schema, type Document, type Types } from "mongoose";

export interface IStockBatch extends Document {
  productId: Types.ObjectId;
  batchNumber: string;
  manufacturingDate?: Date;
  expiryDate?: Date;
  quantity: number;
  purchasePrice: number;
  referenceNumber?: string;
  status: "ACTIVE" | "EXPIRED" | "DEPLETED";
}

const StockBatchSchema = new Schema<IStockBatch>(
  {
    productId: { type: Schema.Types.ObjectId, ref: "Product", required: true, index: true },
    batchNumber: { type: String, required: true, trim: true },
    manufacturingDate: { type: Date },
    expiryDate: { type: Date, index: true },
    quantity: { type: Number, required: true, default: 0 },
    purchasePrice: { type: Number, default: 0, min: 0 },
    referenceNumber: { type: String, trim: true },
    status: { type: String, enum: ["ACTIVE", "EXPIRED", "DEPLETED"], default: "ACTIVE" },
  },
  { timestamps: true }
);

StockBatchSchema.index({ productId: 1, batchNumber: 1 }, { unique: true });

export const StockBatch =
  mongoose.models.StockBatch || mongoose.model<IStockBatch>("StockBatch", StockBatchSchema);
