import { prisma } from "./prisma";

type ActivityInput = {
  userId?: string | null;
  actorEmail: string;
  action: string; // e.g. "link.created"
  entityType: string; // e.g. "link"
  entityId?: string | null;
  meta?: Record<string, unknown>;
};

/** Append one row to the audit trail. Never throws: a failed log must not break
 *  the request that triggered it. */
export async function logActivity(input: ActivityInput): Promise<void> {
  try {
    await prisma.activityLog.create({
      data: {
        userId: input.userId ?? null,
        actorEmail: input.actorEmail,
        action: input.action,
        entityType: input.entityType,
        entityId: input.entityId ?? null,
        meta: (input.meta ?? {}) as object,
      },
    });
  } catch (error) {
    console.error("[activity] could not write log:", error);
  }
}
