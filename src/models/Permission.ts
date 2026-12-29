import mongoose, { Schema, type Document } from "mongoose";

export interface IPermission extends Document {
  code: string;
  module: string;
  description?: string;
}

const PermissionSchema = new Schema<IPermission>(
  {
    code: { type: String, required: true, unique: true, trim: true },
    module: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
  },
  { timestamps: true }
);

export const PermissionModel =
  mongoose.models.Permission || mongoose.model<IPermission>("Permission", PermissionSchema);
