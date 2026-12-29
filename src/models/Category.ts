import mongoose, { Schema, type Document, type Types } from "mongoose";

export interface ICategory extends Document {
  name: string;
  slug: string;
  parentId?: Types.ObjectId | null;
  image?: string;
  description?: string;
  isRegulated: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const CategorySchema = new Schema<ICategory>(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    parentId: { type: Schema.Types.ObjectId, ref: "Category", default: null, index: true },
    image: { type: String, trim: true },
    description: { type: String, trim: true },
    isRegulated: { type: Boolean, default: false },
  },
  { timestamps: true }
);

if (mongoose.models.Category?.schema.path("status")) {
  delete mongoose.models.Category;
}

export const Category =
  mongoose.models.Category || mongoose.model<ICategory>("Category", CategorySchema);
