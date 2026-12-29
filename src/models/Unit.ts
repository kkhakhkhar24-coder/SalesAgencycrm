import mongoose, { Schema, type Document } from "mongoose";

export interface IUnit extends Document {
  name: string;
  shortName: string;
  allowDecimal: boolean;
  status: "ACTIVE" | "INACTIVE";
}

const UnitSchema = new Schema<IUnit>(
  {
    name: { type: String, required: true, unique: true, trim: true },
    shortName: { type: String, required: true, unique: true, trim: true },
    allowDecimal: { type: Boolean, default: false },
    status: { type: String, enum: ["ACTIVE", "INACTIVE"], default: "ACTIVE" },
  },
  { timestamps: true }
);

export const Unit = mongoose.models.Unit || mongoose.model<IUnit>("Unit", UnitSchema);
