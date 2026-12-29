import mongoose, { Schema, type Document } from "mongoose";

export interface IExpenseCategory extends Document {
  name: string;
  description?: string;
  status: "ACTIVE" | "INACTIVE";
}

const ExpenseCategorySchema = new Schema<IExpenseCategory>(
  {
    name: { type: String, required: true, unique: true, trim: true },
    description: { type: String, trim: true },
    status: { type: String, enum: ["ACTIVE", "INACTIVE"], default: "ACTIVE" },
  },
  { timestamps: true }
);

export const ExpenseCategory =
  mongoose.models.ExpenseCategory ||
  mongoose.model<IExpenseCategory>("ExpenseCategory", ExpenseCategorySchema);
