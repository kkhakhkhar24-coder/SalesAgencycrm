import type mongoose from "mongoose";
import { AuditLog } from "@/models/AuditLog";
import type { SessionPayload } from "@/lib/auth";

export async function recordAudit(
  session: SessionPayload | null,
  params: {
    action: string;
    entityType: string;
    entityId?: string;
    details?: string;
    metadata?: Record<string, any>;
  },
  dbSession?: mongoose.ClientSession | null
) {
  try {
    await AuditLog.create(
      [
        {
          userId: session?.userId ?? null,
          userName: session?.name ?? "System",
          action: params.action,
          entityType: params.entityType,
          entityId: params.entityId,
          details: params.details,
          metadata: params.metadata,
        },
      ],
      { session: dbSession ?? undefined }
    );
  } catch (err) {
    console.error("[AuditLog] Failed to write audit log:", err);
  }
}
