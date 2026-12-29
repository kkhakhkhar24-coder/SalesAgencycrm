import type mongoose from "mongoose";
import { Product } from "@/models/Product";
import { Inventory } from "@/models/Inventory";
import { StockMovement, type MovementType } from "@/models/StockMovement";
import { AppError } from "@/lib/utils/api";
import { round2 } from "@/lib/calculations/money";

export interface AdjustStockParams {
  productId: string;
  deltaQty: number; // positive = IN, negative = OUT
  movementType: MovementType;
  referenceType: string;
  referenceNumber: string;
  unitCost?: number;
  idempotencyKey?: string;
  batchNumber?: string;
  reason?: string;
  userId?: string | null;
  allowNegativeStock?: boolean;
  session?: mongoose.ClientSession | null;
}

/**
 * Atomically adjusts product stock and records an immutable StockMovement entry.
 * Idempotent when idempotencyKey is provided.
 */
export async function applyStockMovement(params: AdjustStockParams) {
  const {
    productId,
    deltaQty,
    movementType,
    referenceType,
    referenceNumber,
    unitCost,
    idempotencyKey,
    batchNumber,
    reason,
    userId,
    allowNegativeStock = false,
    session = null,
  } = params;

  if (idempotencyKey) {
    const existing = await StockMovement.findOne({ idempotencyKey }).session(session);
    if (existing) {
      return existing;
    }
  }

  const query: Record<string, any> = { _id: productId };
  if (deltaQty < 0 && !allowNegativeStock) {
    query.currentStock = { $gte: Math.abs(deltaQty) };
  }

  const currentProduct = await Product.findById(productId).session(session);
  if (!currentProduct) {
    throw new AppError("Product not found for stock update.", 404);
  }

  const previousQty = currentProduct.currentStock;
  if (deltaQty < 0 && !allowNegativeStock && previousQty + deltaQty < 0) {
    throw new AppError(
      `Insufficient stock for ${currentProduct.name} (${currentProduct.sku}). Available: ${previousQty}, Required: ${Math.abs(deltaQty)}.`,
      400
    );
  }

  const updatedProduct = await Product.findOneAndUpdate(
    query,
    { $inc: { currentStock: deltaQty } },
    { new: true, session: session ?? undefined }
  );

  if (!updatedProduct) {
    throw new AppError(
      `Insufficient stock for ${currentProduct.name} (${currentProduct.sku}).`,
      400
    );
  }

  const newQty = updatedProduct.currentStock;
  const cost = unitCost ?? currentProduct.purchasePrice ?? 0;

  // Update Inventory summary & weighted-average cost on stock-in
  let inv = await Inventory.findOne({ productId, warehouseId: null }).session(session);
  if (!inv) {
    inv = new Inventory({
      productId,
      warehouseId: null,
      quantity: previousQty,
      averageCost: currentProduct.purchasePrice ?? 0,
    });
  }

  if (deltaQty > 0 && cost > 0 && (movementType === "PURCHASE_RECEIVED" || movementType === "OPENING")) {
    const oldVal = Math.max(0, previousQty) * (inv.averageCost || currentProduct.purchasePrice || 0);
    const addedVal = deltaQty * cost;
    const totalQty = Math.max(1, Math.max(0, previousQty) + deltaQty);
    inv.averageCost = round2((oldVal + addedVal) / totalQty);
  }

  inv.quantity = newQty;
  if (movementType === "DAMAGED" && deltaQty < 0) {
    inv.damagedQuantity = (inv.damagedQuantity || 0) + Math.abs(deltaQty);
  }
  if (movementType === "EXPIRED" && deltaQty < 0) {
    inv.expiredQuantity = (inv.expiredQuantity || 0) + Math.abs(deltaQty);
  }
  await inv.save({ session: session ?? undefined });

  const [movement] = await StockMovement.create(
    [
      {
        productId,
        warehouseId: null,
        previousQty,
        changedQty: deltaQty,
        newQty,
        unitCost: cost,
        movementType,
        referenceType,
        referenceNumber,
        idempotencyKey,
        batchNumber,
        reason,
        userId: userId ?? null,
        date: new Date(),
      },
    ],
    { session: session ?? undefined }
  );

  return movement;
}
