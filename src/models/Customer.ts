import mongoose, { Schema, type Document } from "mongoose";

export interface ICustomer extends Document {
  name: string;
  shopName: string;
  phone: string;
  email?: string;
  gstin?: string;
  billingAddress?: string;
  shippingAddress?: string;
  state?: string;
  city?: string;
  pincode?: string;
  openingBalance: number;
  currentBalance: number; // Positive = customer owes us (receivable)
  creditLimit: number;
  paymentTerms?: string;
  isAuthorizedForRegulated: boolean;
  licenseNumber?: string;
  status: "ACTIVE" | "INACTIVE";
  createdAt: Date;
  updatedAt: Date;
}

const CustomerSchema = new Schema<ICustomer>(
  {
    name: { type: String, required: true, trim: true, index: true },
    shopName: { type: String, required: true, trim: true, index: true },
    phone: { type: String, required: true, trim: true, index: true },
    email: { type: String, lowercase: true, trim: true },
    gstin: { type: String, uppercase: true, trim: true },
    billingAddress: { type: String, trim: true },
    shippingAddress: { type: String, trim: true },
    state: { type: String, trim: true, default: "Maharashtra" },
    city: { type: String, trim: true },
    pincode: { type: String, trim: true },
    openingBalance: { type: Number, default: 0 },
    currentBalance: { type: Number, default: 0, index: true },
    creditLimit: { type: Number, min: 0, default: 0 },
    paymentTerms: { type: String, trim: true, default: "Net 15" },
    isAuthorizedForRegulated: { type: Boolean, default: true },
    licenseNumber: { type: String, trim: true },
    status: { type: String, enum: ["ACTIVE", "INACTIVE"], default: "ACTIVE", index: true },
  },
  { timestamps: true }
);

CustomerSchema.index({ name: "text", shopName: "text", phone: "text" });

export const Customer =
  mongoose.models.Customer || mongoose.model<ICustomer>("Customer", CustomerSchema);
