import mongoose, { Schema, type Document, type Types } from "mongoose";

export interface IInventory extends Document {
  productId: Types.ObjectId;
  warehouseId?: Types.ObjectId | null;
  quantity: number;
  reservedQuantity: number;
  damagedQuantity: number;
  expiredQuantity: number;
  averageCost: number;
  updatedAt: Date;
}

const InventorySchema = new Schema<IInventory>(
  {
    productId: { type: Schema.Types.ObjectId, ref: "Product", required: true, index: true },
    warehouseId: { type: Schema.Types.ObjectId, ref: "Warehouse", default: null, index: true },
    quantity: { type: Number, required: true, default: 0 },
    reservedQuantity: { type: Number, default: 0 },
    damagedQuantity: { type: Number, default: 0 },
    expiredQuantity: { type: Number, default: 0 },
    averageCost: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

InventorySchema.index({ productId: 1, warehouseId: 1 }, { unique: true });

export const Inventory =
  mongoose.models.Inventory || mongoose.model<IInventory>("Inventory", InventorySchema);
