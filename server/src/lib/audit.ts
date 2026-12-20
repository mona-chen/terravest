import { Prisma } from '@prisma/client';

type AuditClient = Pick<Prisma.TransactionClient, 'auditLog'>;

export interface AuditEntry {
  actorId: string | null;
  action: string;
  entityType: string;
  entityId: string;
  details?: Prisma.InputJsonValue;
}

/** Records an admin action. Pass the transaction client so the entry commits with the change. */
export function recordAudit(client: AuditClient, entry: AuditEntry) {
  return client.auditLog.create({
    data: {
      actorId: entry.actorId,
      action: entry.action,
      entityType: entry.entityType,
      entityId: entry.entityId,
      details: entry.details ?? {},
    },
  });
}
