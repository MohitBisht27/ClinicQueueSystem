import { z } from "zod";
import { tokenSourceEnum, visitRequestStatusEnum } from "../drizzle/schema.js";
import type {
  AssignVisitRequestInput,
  CreatePublicVisitRequestInput,
} from "../types/index.js";
import { emailSchema, phoneSchema } from "./common.validator.js";
import { positiveIdParamSchema } from "./queue.validator.js";

const optionalPatientEmailSchema = z
  .union([emailSchema, z.literal("")])
  .optional()
  .transform((value) => (value && value.length > 0 ? value : undefined));

const createPublicVisitRequestSchema = z.object({
  patientName: z
    .string()
    .trim()
    .min(1, "Patient name is required")
    .max(100, "Patient name must be at most 100 characters"),
  patientPhone: phoneSchema,
  patientEmail: optionalPatientEmailSchema,
  reason: z
    .string()
    .trim()
    .min(1, "Reason for visit is required")
    .max(200, "Reason must be at most 200 characters"),
  preferredDoctorId: z.number().int().positive().optional(),
}) satisfies z.ZodType<CreatePublicVisitRequestInput, unknown>;

const assignVisitRequestSchema = z.object({
  queueId: z.number().int().positive(),
  source: z.enum(tokenSourceEnum.enumValues).default("walk_in"),
  isPriority: z.boolean().default(false),
}) satisfies z.ZodType<AssignVisitRequestInput, unknown>;

const listVisitRequestsQuerySchema = z.object({
  status: z.enum(visitRequestStatusEnum.enumValues).optional(),
});

const visitRequestIdParamsSchema = z.object({
  id: positiveIdParamSchema,
});

export {
  assignVisitRequestSchema,
  createPublicVisitRequestSchema,
  listVisitRequestsQuerySchema,
  visitRequestIdParamsSchema,
};
