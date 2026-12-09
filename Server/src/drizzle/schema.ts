import {
  boolean,
  date,
  index,
  integer,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";

export const roleEnum = pgEnum("role", ["admin", "receptionist", "doctor"]);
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

export const clinics = pgTable("clinics", {
  id: serial().primaryKey(),
  name: text().notNull(),
  address: text().notNull(),
  phone: text().notNull(),
  createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
});

export const users = pgTable("users", {
  id: serial().primaryKey(),
  clinicId: integer()
    .notNull()
    .references(() => clinics.id),
  name: text().notNull(),
  email: text().notNull().unique(),
  passwordHash: text().notNull(),
  role: roleEnum().notNull(),
  createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
});

export const doctors = pgTable("doctors", {
  id: serial().primaryKey(),
  clinicId: integer()
    .notNull()
    .references(() => clinics.id),
  userId: integer()
    .notNull()
    .references(() => users.id),
  name: text().notNull(),
  specialization: text().notNull(),
});

export const queues = pgTable(
  "queues",
  {
    id: serial().primaryKey(),
    clinicId: integer()
      .notNull()
      .references(() => clinics.id),
    doctorId: integer()
      .notNull()
      .references(() => doctors.id),
    queueDate: date().notNull(),
    status: queueStatusEnum().notNull().default("open"),
  },
  (table) => [
    unique("queues_doctor_id_queue_date_unique").on(
      table.doctorId,
      table.queueDate,
    ),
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
    status: tokenStatusEnum().notNull().default("waiting"),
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
    index("tokens_queue_status_number_idx").on(
      table.queueId,
      table.status,
      table.tokenNumber,
    ),
  ],
);
