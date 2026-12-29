import mongoose, { Schema, type Document, type Types } from "mongoose";

export interface IPaymentAllocation extends Document {
  paymentId: Types.ObjectId;
  targetType: "SALE" | "PURCHASE";
  targetId: Types.ObjectId;
  amount: number;
  createdAt: Date;
}

const PaymentAllocationSchema = new Schema<IPaymentAllocation>(
  {
    paymentId: { type: Schema.Types.ObjectId, ref: "Payment", required: true, index: true },
    targetType: { type: String, enum: ["SALE", "PURCHASE"], required: true },
    targetId: { type: Schema.Types.ObjectId, required: true, index: true },
    amount: { type: Number, required: true, min: 0.01 },
  },
  { timestamps: true }
);

export const PaymentAllocation =
  mongoose.models.PaymentAllocation ||
  mongoose.model<IPaymentAllocation>("PaymentAllocation", PaymentAllocationSchema);
