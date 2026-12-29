import mongoose, { Schema, type Document } from "mongoose";

export interface ISupplier extends Document {
  name: string;
  companyName: string;
  contactPerson?: string;
  phone: string;
  email?: string;
  gstin?: string;
  address?: string;
  city?: string;
  state?: string;
  openingBalance: number;
  currentBalance: number; // Positive = we owe supplier (payable)
  paymentTerms?: string;
  licenseNumber?: string;
  status: "ACTIVE" | "INACTIVE";
  createdAt: Date;
  updatedAt: Date;
}

const SupplierSchema = new Schema<ISupplier>(
  {
    name: { type: String, required: true, trim: true, index: true },
    companyName: { type: String, required: true, trim: true, index: true },
    contactPerson: { type: String, trim: true },
    phone: { type: String, required: true, trim: true, index: true },
    email: { type: String, lowercase: true, trim: true },
    gstin: { type: String, uppercase: true, trim: true },
    address: { type: String, trim: true },
    city: { type: String, trim: true },
    state: { type: String, trim: true, default: "Maharashtra" },
    openingBalance: { type: Number, default: 0 },
    currentBalance: { type: Number, default: 0, index: true },
    paymentTerms: { type: String, trim: true, default: "Net 30" },
    licenseNumber: { type: String, trim: true },
    status: { type: String, enum: ["ACTIVE", "INACTIVE"], default: "ACTIVE", index: true },
  },
  { timestamps: true }
);

SupplierSchema.index({ name: "text", companyName: "text", phone: "text" });

export const Supplier =
  mongoose.models.Supplier || mongoose.model<ISupplier>("Supplier", SupplierSchema);
