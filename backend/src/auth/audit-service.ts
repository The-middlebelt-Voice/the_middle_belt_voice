import type { Transaction } from "sequelize";
import { AuditLog } from "../models/audit-log.js";

interface AuditEvent {
  actorId: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  metadata?: Record<string, unknown>;
  requestId?: string | null;
  transaction?: Transaction;
}

export async function recordAuditEvent(event: AuditEvent): Promise<void> {
  await AuditLog.create(
    {
      actorId: event.actorId,
      action: event.action,
      entityType: event.entityType,
      entityId: event.entityId ?? null,
      metadata: event.metadata ?? {},
      requestId: event.requestId ?? null,
    },
    { transaction: event.transaction },
  );
}
