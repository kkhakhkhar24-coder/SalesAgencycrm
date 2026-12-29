import mongoose, { Schema, type Document, type Types } from "mongoose";

export interface IUnitConversion extends Document {
  productId?: Types.ObjectId | null;
  fromUnitId: Types.ObjectId;
  toUnitId: Types.ObjectId;
  factor: number; // 1 fromUnit = factor * toUnit
  createdAt: Date;
  updatedAt: Date;
}

const UnitConversionSchema = new Schema<IUnitConversion>(
  {
    productId: { type: Schema.Types.ObjectId, ref: "Product", default: null, index: true },
    fromUnitId: { type: Schema.Types.ObjectId, ref: "Unit", required: true },
    toUnitId: { type: Schema.Types.ObjectId, ref: "Unit", required: true },
    factor: { type: Number, required: true, min: 0.0001 },
  },
  { timestamps: true }
);

UnitConversionSchema.index({ productId: 1, fromUnitId: 1, toUnitId: 1 }, { unique: true });

export const UnitConversion =
  mongoose.models.UnitConversion ||
  mongoose.model<IUnitConversion>("UnitConversion", UnitConversionSchema);
