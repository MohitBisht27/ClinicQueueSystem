import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export const roleEnum = pgEnum("role", ["admin", "receptionist", "doctor"]);
export const passwordRequestTypeEnum = pgEnum("password_request_type", [
  "change_permission",
  "forgot_password",
]);
export const passwordRequestStatusEnum = pgEnum("password_request_status", [
  "pending",
  "approved",
  "completed",
  "rejected",
]);
export const auditCategoryEnum = pgEnum("audit_category", [
  "clinic",
  "staff",
  "password",
  "queue",
  "token",
  "schedule",
  "visit_request",
]);
export const visitRequestStatusEnum = pgEnum("visit_request_status", [
  "pending",
  "assigned",
  "cancelled",
]);
export const queueStatusEnum = pgEnum("queue_status", [
  "open",
  "paused",
  "closed",
]);
export const tokenStatusEnum = pgEnum("token_status", [
  "waiting",
  "called",
  "done",
  "skipped",
  "cancelled",
  "no_show",
]);
export const tokenSourceEnum = pgEnum("token_source", [
  "walk_in",
  "appointment",
]);

export const clinics = pgTable("clinics", {
  id: serial().primaryKey(),
  publicId: uuid().notNull().defaultRandom().unique(),
  name: text().notNull(),
  address: text().notNull(),
  phone: text().notNull(),
  createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
});

export const users = pgTable(
  "users",
  {
    id: serial().primaryKey(),
    clinicId: integer()
      .notNull()
      .references(() => clinics.id),
    name: text().notNull(),
    email: text().notNull(),
    passwordHash: text().notNull(),
    role: roleEnum().notNull(),
    isActive: boolean().notNull().default(true),
    tokenVersion: integer().notNull().default(0),
    createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("users_clinic_id_idx").on(table.clinicId),
    uniqueIndex("users_email_lower_unique").on(sql`lower(${table.email})`),
  ],
);

export const doctors = pgTable(
  "doctors",
  {
    id: serial().primaryKey(),
    clinicId: integer()
      .notNull()
      .references(() => clinics.id),
    userId: integer()
      .notNull()
      .unique()
      .references(() => users.id),
    name: text().notNull(),
    specialization: text().notNull(),
  },
  (table) => [index("doctors_clinic_id_idx").on(table.clinicId)],
);

export const queues = pgTable(
  "queues",
  {
    id: serial().primaryKey(),
    publicId: uuid().notNull().defaultRandom().unique(),
    clinicId: integer()
      .notNull()
      .references(() => clinics.id),
    doctorId: integer()
      .notNull()
      .references(() => doctors.id),
    queueDate: date().notNull(),
    status: queueStatusEnum().notNull().default("open"),
    lastTokenNumber: integer().notNull().default(0),
  },
  (table) => [
    unique("queues_doctor_id_queue_date_unique").on(
      table.doctorId,
      table.queueDate,
    ),
    index("queues_clinic_id_idx").on(table.clinicId),
  ],
);

export const tokens = pgTable(
  "tokens",
  {
    id: serial().primaryKey(),
    publicId: uuid().notNull().defaultRandom().unique(),
    queueId: integer()
      .notNull()
      .references(() => queues.id),
    tokenNumber: integer().notNull(),
    patientName: text().notNull(),
    patientPhone: text().notNull(),
    patientEmail: text(),
    status: tokenStatusEnum().notNull().default("waiting"),
    source: tokenSourceEnum().notNull().default("walk_in"),
    isPriority: boolean().notNull().default(false),
    notifiedAt: timestamp({ withTimezone: true }),
    calledAt: timestamp({ withTimezone: true }),
    completedAt: timestamp({ withTimezone: true }),
    createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    unique("tokens_queue_id_token_number_unique").on(
      table.queueId,
      table.tokenNumber,
    ),
    check("tokens_token_number_positive_check", sql`${table.tokenNumber} > 0`),
    index("tokens_queue_status_number_idx").on(
      table.queueId,
      table.status,
      table.tokenNumber,
    ),
  ],
);

export const passwordResetTokens = pgTable(
  "password_reset_tokens",
  {
    id: serial().primaryKey(),
    userId: integer()
      .notNull()
      .references(() => users.id),
    tokenHash: text().notNull().unique(),
    expiresAt: timestamp({ withTimezone: true }).notNull(),
    usedAt: timestamp({ withTimezone: true }),
    createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("password_reset_tokens_user_idx").on(table.userId),
    index("password_reset_tokens_expires_idx").on(table.expiresAt),
  ],
);

export const passwordChangeRequests = pgTable(
  "password_change_requests",
  {
    id: serial().primaryKey(),
    clinicId: integer()
      .notNull()
      .references(() => clinics.id),
    userId: integer()
      .notNull()
      .references(() => users.id),
    requestType: passwordRequestTypeEnum().notNull(),
    status: passwordRequestStatusEnum().notNull().default("pending"),
    reason: text(),
    reviewedByUserId: integer().references(() => users.id),
    reviewNote: text(),
    approvedExpiresAt: timestamp({ withTimezone: true }),
    reviewedAt: timestamp({ withTimezone: true }),
    completedAt: timestamp({ withTimezone: true }),
    createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("password_change_requests_clinic_status_idx").on(
      table.clinicId,
      table.status,
    ),
    index("password_change_requests_user_status_idx").on(
      table.userId,
      table.status,
    ),
  ],
);

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: serial().primaryKey(),
    clinicId: integer()
      .notNull()
      .references(() => clinics.id),
    actorUserId: integer().references(() => users.id),
    actorName: text().notNull(),
    actorRole: roleEnum(),
    category: auditCategoryEnum().notNull(),
    action: text().notNull(),
    summary: text().notNull(),
    entityType: text().notNull(),
    entityId: text().notNull(),
    metadata: jsonb()
      .$type<Record<string, string | number | boolean | null>>()
      .notNull()
      .default({}),
    createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("audit_logs_clinic_created_idx").on(table.clinicId, table.createdAt),
    index("audit_logs_clinic_category_idx").on(
      table.clinicId,
      table.category,
      table.createdAt,
    ),
  ],
);

export const doctorSchedules = pgTable(
  "doctor_schedules",
  {
    id: serial().primaryKey(),
    clinicId: integer()
      .notNull()
      .references(() => clinics.id),
    doctorId: integer()
      .notNull()
      .references(() => doctors.id),
    dayOfWeek: integer().notNull(),
    startTime: text().notNull(),
    endTime: text().notNull(),
    isActive: boolean().notNull().default(true),
    createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    unique("doctor_schedules_doctor_day_unique").on(
      table.doctorId,
      table.dayOfWeek,
    ),
    check(
      "doctor_schedules_day_check",
      sql`${table.dayOfWeek} >= 0 and ${table.dayOfWeek} <= 6`,
    ),
    index("doctor_schedules_clinic_idx").on(table.clinicId),
  ],
);

export const visitRequests = pgTable(
  "visit_requests",
  {
    id: serial().primaryKey(),
    publicId: uuid().notNull().defaultRandom().unique(),
    clinicId: integer()
      .notNull()
      .references(() => clinics.id),
    patientName: text().notNull(),
    patientPhone: text().notNull(),
    patientEmail: text(),
    reason: text().notNull(),
    preferredDoctorId: integer().references(() => doctors.id),
    status: visitRequestStatusEnum().notNull().default("pending"),
    assignedDoctorId: integer().references(() => doctors.id),
    assignedQueueId: integer().references(() => queues.id),
    assignedTokenPublicId: uuid(),
    assignedTokenNumber: integer(),
    assignedByUserId: integer().references(() => users.id),
    assignedAt: timestamp({ withTimezone: true }),
    createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("visit_requests_clinic_status_idx").on(
      table.clinicId,
      table.status,
      table.createdAt,
    ),
  ],
);
