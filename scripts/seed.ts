import fs from "node:fs";
import path from "node:path";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { User } from "../src/models/User";
import { Category } from "../src/models/Category";
import { Brand } from "../src/models/Brand";
import { Product } from "../src/models/Product";
import { Supplier } from "../src/models/Supplier";
import { Customer } from "../src/models/Customer";
import { Inventory } from "../src/models/Inventory";
import { BusinessSettings } from "../src/models/BusinessSettings";
import { DEFAULT_ROLE_PERMISSIONS } from "../src/lib/permissions";

// Auto-load .env.local if MONGODB_URI is not already in process.env
if (!process.env.MONGODB_URI) {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (fs.existsSync(envPath)) {
    const content = fs.readFileSync(envPath, "utf8");
    for (const line of content.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eqIdx = trimmed.indexOf("=");
      if (eqIdx === -1) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      const val = trimmed.slice(eqIdx + 1).trim();
      if (!process.env[key]) {
        process.env[key] = val;
      }
    }
  }
}

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI || MONGODB_URI.includes("<username>")) {
  console.error("ERROR: Please set your real MongoDB URI in .env.local (MONGODB_URI=...)");
  process.exit(1);
}

async function seed() {
  await mongoose.connect(MONGODB_URI!);
  console.log("Connected to MongoDB...");

  // 1. Business Settings
  await BusinessSettings.findOneAndUpdate(
    { key: "DEFAULT" },
    { $setOnInsert: { key: "DEFAULT" } },
    { upsert: true, new: true }
  );

  // 2. Super Admin User
  const adminEmail = "admin@wholesaleerp.in";
  const existingAdmin = await User.findOne({ email: adminEmail });
  if (!existingAdmin) {
    const passwordHash = await bcrypt.hash("Admin@1234", 10);
    await User.create({
      name: "Super Admin",
      email: adminEmail,
      passwordHash,
      role: "SUPER_ADMIN",
      permissions: DEFAULT_ROLE_PERMISSIONS.SUPER_ADMIN,
      status: "ACTIVE",
    });
    console.log("Created Super Admin -> admin@wholesaleerp.in / Admin@1234");
  } else {
    console.log("Super Admin already exists.");
  }

  // 3. Default Categories
  const categorySeed = [
    { name: "Tobacco Products", slug: "tobacco-products", isRegulated: true, description: "Legally permitted wholesale tobacco items" },
    { name: "Paan Products", slug: "paan-products", isRegulated: true, description: "Paan masala, supari, and mouth fresheners" },
    { name: "Bidi Products", slug: "bidi-products", isRegulated: true, description: "Standard wholesale bidi bundles and cartons" },
    { name: "General Shop Products", slug: "general-shop-products", isRegulated: false, description: "FMCG, matchboxes, lighters, and retail essentials" },
    { name: "Other Products", slug: "other-products", isRegulated: false, description: "Miscellaneous wholesale trade goods" },
  ];

  const catMap = new Map<string, any>();
  for (const c of categorySeed) {
    const doc = await Category.findOneAndUpdate({ slug: c.slug }, c, { upsert: true, new: true });
    catMap.set(c.slug, doc);
  }

  // 4. Default Brands
  const brandNames = ["Classic Trade", "Shahi Paan", "Deccan Gold", "Sunrise FMCG"];
  const brandDocs = [];
  for (const name of brandNames) {
    const slug = name.toLowerCase().replace(/\s+/g, "-");
    const doc = await Brand.findOneAndUpdate({ slug }, { name, slug }, { upsert: true, new: true });
    brandDocs.push(doc);
  }

  // 5. Sample Supplier
  const supplier = await Supplier.findOneAndUpdate(
    { companyName: "National Agro & Trade Distributors" },
    {
      name: "Rajesh Kulkarni",
      companyName: "National Agro & Trade Distributors",
      phone: "9822001122",
      city: "Pune",
      state: "Maharashtra",
      gstin: "27AABCN1234F1Z5",
      paymentTerms: "Net 30",
      status: "ACTIVE",
    },
    { upsert: true, new: true }
  );

  // 6. Sample Customer
  await Customer.findOneAndUpdate(
    { shopName: "Ganesh General & Paan Corner" },
    {
      name: "Mahesh Patil",
      shopName: "Ganesh General & Paan Corner",
      phone: "9850011223",
      city: "Pune",
      state: "Maharashtra",
      creditLimit: 50000,
      paymentTerms: "Net 15",
      isAuthorizedForRegulated: true,
      status: "ACTIVE",
    },
    { upsert: true, new: true }
  );

  // 7. Sample Products
  const sampleProducts = [
    { name: "Shahi Paan Masala (Box of 50)", sku: "PM-1001", categoryId: catMap.get("paan-products")._id, brandId: brandDocs[1]._id, unitName: "Box", purchasePrice: 180, wholesalePrice: 215, minStock: 15, currentStock: 40, taxRate: 28, cessRate: 0, hsnCode: "2106", isRegulated: true },
    { name: "Deccan Bidi Bundle (Pack of 25)", sku: "BD-2001", categoryId: catMap.get("bidi-products")._id, brandId: brandDocs[2]._id, unitName: "Bundle", purchasePrice: 320, wholesalePrice: 375, minStock: 20, currentStock: 60, taxRate: 28, cessRate: 0, hsnCode: "2403", isRegulated: true },
    { name: "Classic Matchbox Carton (600 pcs)", sku: "GS-3001", categoryId: catMap.get("general-shop-products")._id, brandId: brandDocs[3]._id, unitName: "Carton", purchasePrice: 410, wholesalePrice: 490, minStock: 10, currentStock: 25, taxRate: 12, cessRate: 0, hsnCode: "3605", isRegulated: false },
    { name: "Pocket Gas Lighter Tray (50 pcs)", sku: "GS-3002", categoryId: catMap.get("general-shop-products")._id, brandId: brandDocs[3]._id, unitName: "Box", purchasePrice: 250, wholesalePrice: 310, minStock: 12, currentStock: 8, taxRate: 18, cessRate: 0, hsnCode: "9613", isRegulated: false },
  ];

  for (const p of sampleProducts) {
    const existing = await Product.findOne({ sku: p.sku });
    if (!existing) {
      const created = await Product.create({ ...p, supplierId: supplier._id });
      await Inventory.create({
        productId: created._id,
        warehouseId: null,
        quantity: p.currentStock,
        averageCost: p.purchasePrice,
      });
    }
  }

  console.log("Seed completed successfully!");
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error("Seed error:", err);
  process.exit(1);
});
