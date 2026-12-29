import mongoose, { Schema, type Document, type Types } from "mongoose";

export interface IPriceLevel {
  label: string;
  minQty: number;
  price: number; // INR
}

export interface IProduct extends Document {
  name: string;
  sku: string;
  barcode?: string;
  image?: string;
  brandId?: Types.ObjectId | null;
  categoryId: Types.ObjectId;
  subcategoryId?: Types.ObjectId | null;
  unitId?: Types.ObjectId | null;
  unitName: string;
  purchasePrice: number; // INR (converted/validated via paise math)
  wholesalePrice: number; // INR
  mrp?: number;
  priceLevels: IPriceLevel[];
  currentStock: number;
  minStock: number;
  supplierId?: Types.ObjectId | null;
  description?: string;
  status: "IN-STOCK" | "OUT-OF-STOCK";
  taxRate: number; // GST %
  cessRate: number; // Compensation Cess % (e.g. for tobacco/pan masala where applicable)
  hsnCode?: string;
  isRegulated: boolean;
  complianceNote?: string;
  trackBatch: boolean;
  trackExpiry: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const PriceLevelSchema = new Schema<IPriceLevel>(
  {
    label: { type: String, required: true, trim: true },
    minQty: { type: Number, required: true, min: 1 },
    price: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const ProductSchema = new Schema<IProduct>(
  {
    name: { type: String, required: true, trim: true, index: true },
    sku: { type: String, required: true, unique: true, uppercase: true, trim: true, index: true },
    barcode: { type: String, trim: true, sparse: true, index: true },
    image: { type: String, trim: true },
    brandId: { type: Schema.Types.ObjectId, ref: "Brand", default: null, index: true },
    categoryId: { type: Schema.Types.ObjectId, ref: "Category", required: true, index: true },
    subcategoryId: { type: Schema.Types.ObjectId, ref: "Category", default: null },
    unitId: { type: Schema.Types.ObjectId, ref: "Unit", default: null },
    unitName: { type: String, required: true, default: "Packet", trim: true },
    purchasePrice: { type: Number, required: true, min: 0, default: 0 },
    wholesalePrice: { type: Number, required: true, min: 0, default: 0 },
    mrp: { type: Number, min: 0 },
    priceLevels: { type: [PriceLevelSchema], default: [] },
    currentStock: { type: Number, required: true, default: 0 },
    minStock: { type: Number, required: true, min: 0, default: 10 },
    supplierId: { type: Schema.Types.ObjectId, ref: "Supplier", default: null, index: true },
    description: { type: String, trim: true },
    status: { type: String, enum: ["IN-STOCK", "OUT-OF-STOCK"], default: "IN-STOCK", index: true },
    taxRate: { type: Number, required: true, min: 0, max: 100, default: 18 },
    cessRate: { type: Number, min: 0, max: 300, default: 0 },
    hsnCode: { type: String, trim: true },
    isRegulated: { type: Boolean, default: false },
    complianceNote: { type: String, trim: true },
    trackBatch: { type: Boolean, default: false },
    trackExpiry: { type: Boolean, default: false },
  },
  { timestamps: true }
);

ProductSchema.index({ name: "text", sku: "text", barcode: "text" });

const cachedStatusEnum = (mongoose.models.Product?.schema.path("status") as any)?.enumValues;
if (cachedStatusEnum?.includes("ACTIVE")) {
  delete mongoose.models.Product;
}

export const Product =
  mongoose.models.Product || mongoose.model<IProduct>("Product", ProductSchema);
