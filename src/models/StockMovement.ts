import mongoose, { Schema, type Document, type Types } from "mongoose";

export type MovementType =
  | "OPENING"
  | "PURCHASE_RECEIVED"
  | "PURCHASE_RETURN"
  | "SALE_FINALIZED"
  | "SALES_RETURN"
  | "ADJUSTMENT_IN"
  | "ADJUSTMENT_OUT"
  | "DAMAGED"
  | "EXPIRED"
  | "SALE_CANCELLED";

export interface IStockMovement extends Document {
  productId: Types.ObjectId;
  warehouseId?: Types.ObjectId | null;
  previousQty: number;
  changedQty: number; // positive for IN, negative for OUT
  newQty: number;
  unitCost: number;
  movementType: MovementType;
  referenceType: string;
  referenceNumber: string;
  idempotencyKey?: string;
  batchNumber?: string;
  reason?: string;
  userId?: Types.ObjectId | null;
  date: Date;
  createdAt: Date;
}

const StockMovementSchema = new Schema<IStockMovement>(
  {
    productId: { type: Schema.Types.ObjectId, ref: "Product", required: true, index: true },
    warehouseId: { type: Schema.Types.ObjectId, ref: "Warehouse", default: null },
    previousQty: { type: Number, required: true },
    changedQty: { type: Number, required: true },
    newQty: { type: Number, required: true },
    unitCost: { type: Number, default: 0 },
    movementType: {
      type: String,
      enum: [
        "OPENING",
        "PURCHASE_RECEIVED",
        "PURCHASE_RETURN",
        "SALE_FINALIZED",
        "SALES_RETURN",
        "ADJUSTMENT_IN",
        "ADJUSTMENT_OUT",
        "DAMAGED",
        "EXPIRED",
        "SALE_CANCELLED",
      ],
      required: true,
      index: true,
    },
    referenceType: { type: String, required: true, trim: true },
    referenceNumber: { type: String, required: true, trim: true, index: true },
    idempotencyKey: { type: String, sparse: true, unique: true },
    batchNumber: { type: String, trim: true },
    reason: { type: String, trim: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", default: null },
    date: { type: Date, default: Date.now, index: true },
  },
  { timestamps: true }
);

StockMovementSchema.index({ productId: 1, date: -1 });

export const StockMovement =
  mongoose.models.StockMovement ||
  mongoose.model<IStockMovement>("StockMovement", StockMovementSchema);
