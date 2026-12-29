import mongoose, { Schema, type Document, type Types } from "mongoose";

export interface IExpense extends Document {
  title: string;
  categoryId?: Types.ObjectId | null;
  categoryName: string;
  amount: number;
  date: Date;
  paymentMethod: "CASH" | "UPI" | "BANK_TRANSFER" | "CHEQUE" | "OTHER";
  description?: string;
  receiptUrl?: string;
  createdBy?: Types.ObjectId;
  createdAt: Date;
}

const ExpenseSchema = new Schema<IExpense>(
  {
    title: { type: String, required: true, trim: true },
    categoryId: { type: Schema.Types.ObjectId, ref: "ExpenseCategory", default: null },
    categoryName: { type: String, required: true, trim: true, index: true },
    amount: { type: Number, required: true, min: 0.01 },
    date: { type: Date, required: true, default: Date.now, index: true },
    paymentMethod: {
      type: String,
      enum: ["CASH", "UPI", "BANK_TRANSFER", "CHEQUE", "OTHER"],
      default: "CASH",
    },
    description: { type: String, trim: true },
    receiptUrl: { type: String, trim: true },
    createdBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

export const Expense =
  mongoose.models.Expense || mongoose.model<IExpense>("Expense", ExpenseSchema);
