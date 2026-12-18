import { z } from "zod";
import { auditCategoryEnum } from "../drizzle/schema.js";
import type { AnalyticsRange, UpdateClinicInput } from "../types/index.js";
import { phoneSchema } from "./common.validator.js";

const updateClinicSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Clinic name is required")
    .max(150, "Clinic name must be at most 150 characters"),
  address: z
    .string()
    .trim()
    .min(1, "Clinic address is required")
    .max(300, "Clinic address must be at most 300 characters"),
  phone: phoneSchema,
}) satisfies z.ZodType<UpdateClinicInput>;

const analyticsQuerySchema = z.object({
  range: z.enum(["today", "7d", "30d"]).default("7d") satisfies z.ZodType<
    AnalyticsRange,
    unknown
  >,
});

const auditLogsQuerySchema = z.object({
  category: z.enum(auditCategoryEnum.enumValues).optional(),
  page: z.coerce.number().int().min(1).max(1000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
});

export { analyticsQuerySchema, auditLogsQuerySchema, updateClinicSchema };

