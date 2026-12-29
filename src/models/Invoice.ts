import mongoose, { Schema, type Document, type Types } from "mongoose";

export interface IInvoice extends Document {
  invoiceNumber: string;
  saleId: Types.ObjectId;
  customerId: Types.ObjectId;
  invoiceDate: Date;
  dueDate?: Date;
  grandTotal: number;
  paidAmount: number;
  dueAmount: number;
  status: "ISSUED" | "PARTIAL" | "PAID" | "CANCELLED";
  amountInWords: string;
  businessSnapshot?: {
    name?: string;
    address?: string;
    phone?: string;
    email?: string;
    gstin?: string;
    state?: string;
  };
  terms?: string;
  createdAt: Date;
}

const InvoiceSchema = new Schema<IInvoice>(
  {
    invoiceNumber: { type: String, required: true, unique: true, index: true },
    saleId: { type: Schema.Types.ObjectId, ref: "Sale", required: true, unique: true },
    customerId: { type: Schema.Types.ObjectId, ref: "Customer", required: true, index: true },
    invoiceDate: { type: Date, required: true, default: Date.now },
    dueDate: { type: Date },
    grandTotal: { type: Number, required: true },
    paidAmount: { type: Number, default: 0 },
    dueAmount: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ["ISSUED", "PARTIAL", "PAID", "CANCELLED"],
      default: "ISSUED",
      index: true,
    },
    amountInWords: { type: String, required: true },
    businessSnapshot: {
      name: String,
      address: String,
      phone: String,
      email: String,
      gstin: String,
      state: String,
    },
    terms: { type: String },
  },
  { timestamps: true }
);

export const Invoice =
  mongoose.models.Invoice || mongoose.model<IInvoice>("Invoice", InvoiceSchema);
