import type { UserRole } from "./auth.types.js";

export type AuditCategory =
  | "clinic"
  | "staff"
  | "password"
  | "queue"
  | "token"
  | "schedule"
  | "visit_request";

export type AuditMetadata = Record<string, string | number | boolean | null>;

export type RecordAuditLogInput = {
  clinicId: number;
  actorUserId?: number | null;
  actorName?: string;
  actorRole?: UserRole | null;
  category: AuditCategory;
  action: string;
  summary: string;
  entityType: string;
  entityId: string | number;
  metadata?: AuditMetadata;
};

export type ListAuditLogsQuery = {
  category?: AuditCategory;
  page?: number;
  limit?: number;
};

export type AuditLogEntry = {
  id: number;
  clinicId: number;
  actorUserId: number | null;
  actorName: string;
  actorRole: UserRole | null;
  category: AuditCategory;
  action: string;
  summary: string;
  entityType: string;
  entityId: string;
  metadata: AuditMetadata;
  createdAt: Date;
};

export type AuditLogsPageResult = {
  logs: AuditLogEntry[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};
