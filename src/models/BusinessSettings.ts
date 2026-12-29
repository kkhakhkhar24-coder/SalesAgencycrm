import mongoose, { Schema, type Document } from "mongoose";

export interface IBusinessSettings extends Document {
  key: string;
  businessName: string;
  logo?: string;
  address?: string;
  city?: string;
  state: string;
  pincode?: string;
  phone?: string;
  email?: string;
  gstin?: string;
  currency: string;
  financialYear: string;
  invoicePrefix: string;
  purchasePrefix: string;
  receiptPrefix: string;
  invoiceTerms: string;
  invoiceFooter: string;
  defaultUnit: string;
  defaultMinStock: number;
  allowNegativeStock: boolean;
  valuationMethod: "WEIGHTED_AVERAGE" | "FIFO";
  gstRates: number[];
  licenseNumber?: string;
  complianceDisclaimer: string;
  requireCustomerLicenseForRegulated: boolean;
  updatedAt: Date;
}

const BusinessSettingsSchema = new Schema<IBusinessSettings>(
  {
    key: { type: String, required: true, unique: true, default: "DEFAULT" },
    businessName: { type: String, required: true, default: "Shree Wholesale Distributors" },
    logo: { type: String, trim: true },
    address: { type: String, default: "Plot 42, Wholesale Market Yard" },
    city: { type: String, default: "Pune" },
    state: { type: String, default: "Maharashtra" },
    pincode: { type: String, default: "411037" },
    phone: { type: String, default: "+91 98765 43210" },
    email: { type: String, default: "billing@shreewholesale.in" },
    gstin: { type: String, default: "27AABCS1429B1ZB" },
    currency: { type: String, default: "INR" },
    financialYear: { type: String, default: "2026-27" },
    invoicePrefix: { type: String, default: "INV" },
    purchasePrefix: { type: String, default: "PO" },
    receiptPrefix: { type: String, default: "RCP" },
    invoiceTerms: {
      type: String,
      default:
        "1. Goods once sold will only be returned with prior approval.\n2. Subject to local jurisdiction.\n3. Please make payments within agreed credit terms.",
    },
    invoiceFooter: {
      type: String,
      default: "Thank you for your wholesale business! Authorized Signatory.",
    },
    defaultUnit: { type: String, default: "Packet" },
    defaultMinStock: { type: Number, default: 10 },
    allowNegativeStock: { type: Boolean, default: false },
    valuationMethod: {
      type: String,
      enum: ["WEIGHTED_AVERAGE", "FIFO"],
      default: "WEIGHTED_AVERAGE",
    },
    gstRates: { type: [Number], default: [0, 5, 12, 18, 28] },
    licenseNumber: { type: String, default: "MH-TRD-2026-009841" },
    complianceDisclaimer: {
      type: String,
      default:
        "Regulated tobacco, paan, and bidi products are sold strictly to authorized trade buyers in compliance with applicable Indian laws.",
    },
    requireCustomerLicenseForRegulated: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const BusinessSettings =
  mongoose.models.BusinessSettings ||
  mongoose.model<IBusinessSettings>("BusinessSettings", BusinessSettingsSchema);
