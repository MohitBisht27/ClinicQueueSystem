import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "../config/db.js";
import { auditLogs, users } from "../drizzle/schema.js";
import type {
  AuditLogsPageResult,
  ListAuditLogsQuery,
  RecordAuditLogInput,
  UserRole,
} from "../types/index.js";

type AuditDbExecutor = Pick<typeof db, "select" | "insert">;

const DEFAULT_AUDIT_LIMIT = 25;
const MAX_AUDIT_LIMIT = 100;

const recordAuditLog = async (
  executor: AuditDbExecutor,
  input: RecordAuditLogInput,
): Promise<void> => {
  let actorName = input.actorName;
  let actorRole: UserRole | null = input.actorRole ?? null;

  if ((!actorName || actorRole === null) && input.actorUserId) {
    const [actorRow] = await executor
      .select({ name: users.name, role: users.role })
      .from(users)
      .where(eq(users.id, input.actorUserId))
      .limit(1);

    if (actorRow) {
      actorName ??= actorRow.name;
      actorRole ??= actorRow.role;
    }
  }

  await executor.insert(auditLogs).values({
    clinicId: input.clinicId,
    actorUserId: input.actorUserId ?? null,
    actorName: actorName ?? "System",
    actorRole,
    category: input.category,
    action: input.action,
    summary: input.summary,
    entityType: input.entityType,
    entityId: String(input.entityId),
    metadata: input.metadata ?? {},
  });
};

const listAuditLogs = async (
  clinicId: number,
  query: ListAuditLogsQuery = {},
): Promise<AuditLogsPageResult> => {
  const page = Math.max(1, query.page ?? 1);
  const limit = Math.min(
    MAX_AUDIT_LIMIT,
    Math.max(1, query.limit ?? DEFAULT_AUDIT_LIMIT),
  );
  const offset = (page - 1) * limit;

  const conditions = [eq(auditLogs.clinicId, clinicId)];
  if (query.category) {
    conditions.push(eq(auditLogs.category, query.category));
  }
  const whereClause = and(...conditions);

  const [countRow] = await db
    .select({ total: sql<number>`count(${auditLogs.id})::int` })
    .from(auditLogs)
    .where(whereClause);

  const total = countRow?.total ?? 0;
  const totalPages = total === 0 ? 1 : Math.ceil(total / limit);

  const logs = await db
    .select()
    .from(auditLogs)
    .where(whereClause)
    .orderBy(desc(auditLogs.createdAt), desc(auditLogs.id))
    .limit(limit)
    .offset(offset);

  return {
    logs,
    pagination: {
      page,
      limit,
      total,
      totalPages,
    },
  };
};

export { listAuditLogs, recordAuditLog };
