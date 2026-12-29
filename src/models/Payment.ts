import mongoose, { Schema, type Document, type Types } from "mongoose";

export interface IPayment extends Document {
  receiptNumber: string;
  partyType: "CUSTOMER" | "SUPPLIER";
  partyId: Types.ObjectId;
  referenceType?: "SALE" | "PURCHASE" | "ADVANCE";
  referenceId?: Types.ObjectId | null;
  referenceNumber?: string;
  amount: number;
  method: "CASH" | "UPI" | "BANK_TRANSFER" | "CHEQUE" | "OTHER";
  transactionRef?: string;
  date: Date;
  notes?: string;
  idempotencyKey?: string;
  createdBy?: Types.ObjectId;
  createdAt: Date;
}

const PaymentSchema = new Schema<IPayment>(
  {
    receiptNumber: { type: String, required: true, unique: true, index: true },
    partyType: { type: String, enum: ["CUSTOMER", "SUPPLIER"], required: true, index: true },
    partyId: { type: Schema.Types.ObjectId, required: true, index: true },
    referenceType: {
      type: String,
      enum: ["SALE", "PURCHASE", "ADVANCE"],
      default: "ADVANCE",
    },
    referenceId: { type: Schema.Types.ObjectId, default: null, index: true },
    referenceNumber: { type: String, trim: true },
    amount: { type: Number, required: true, min: 0.01 },
    method: {
      type: String,
      enum: ["CASH", "UPI", "BANK_TRANSFER", "CHEQUE", "OTHER"],
      default: "CASH",
    },
    transactionRef: { type: String, trim: true },
    date: { type: Date, default: Date.now, index: true },
    notes: { type: String, trim: true },
    idempotencyKey: { type: String, sparse: true, unique: true },
    createdBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

export const Payment =
  mongoose.models.Payment || mongoose.model<IPayment>("Payment", PaymentSchema);
