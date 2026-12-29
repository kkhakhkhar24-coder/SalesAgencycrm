import type mongoose from "mongoose";
import { Counter } from "@/models/Counter";

export async function getNextSequence(
  key: string,
  prefix: string,
  session?: mongoose.ClientSession | null
): Promise<string> {
  const year = new Date().getFullYear();
  const fullKey = `${key}_${year}`;
  const doc = await Counter.findOneAndUpdate(
    { key: fullKey },
    { $inc: { seq: 1 } },
    { new: true, upsert: true, session: session ?? undefined }
  );
  const seqStr = String(doc.seq).padStart(4, "0");
  return `${prefix}-${year}-${seqStr}`;
}
