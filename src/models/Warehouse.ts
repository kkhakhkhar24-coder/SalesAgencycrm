import mongoose, { Schema, type Document } from "mongoose";

export interface IWarehouse extends Document {
  name: string;
  code: string;
  address?: string;
  city?: string;
  state?: string;
  isDefault: boolean;
  status: "ACTIVE" | "INACTIVE";
}

const WarehouseSchema = new Schema<IWarehouse>(
  {
    name: { type: String, required: true, trim: true },
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    address: { type: String, trim: true },
    city: { type: String, trim: true },
    state: { type: String, trim: true },
    isDefault: { type: Boolean, default: false },
    status: { type: String, enum: ["ACTIVE", "INACTIVE"], default: "ACTIVE" },
  },
  { timestamps: true }
);

export const Warehouse =
  mongoose.models.Warehouse || mongoose.model<IWarehouse>("Warehouse", WarehouseSchema);
