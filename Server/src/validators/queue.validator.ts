import { z } from "zod";
import { queueStatusEnum, tokenSourceEnum } from "../drizzle/schema.js";
import type {
  CreateQueueInput,
  CreateStaffTokenInput,
  JoinQueueInput,
  UpdateQueueStatusInput,
} from "../types/index.js";
import { emailSchema, phoneSchema } from "./common.validator.js";

const createQueueSchema = z.object({
  doctorId: z.number().int().positive(),
}) satisfies z.ZodType<CreateQueueInput>;

const positiveIdParamSchema = z
  .string()
  .regex(/^[1-9]\d*$/)
  .refine((value) => Number.isSafeInteger(Number(value)));

const queueIdParamsSchema = z.object({
  id: positiveIdParamSchema,
});

const queueTokenPublicIdParamsSchema = z.object({
  id: positiveIdParamSchema,
  tokenPublicId: z.string().uuid(),
});

const publicIdParamsSchema = z.object({
  publicId: z.string().uuid(),
});

const updateQueueStatusSchema = z.object({
  status: z.enum(queueStatusEnum.enumValues),
}) satisfies z.ZodType<UpdateQueueStatusInput>;

const optionalPatientEmailSchema = z
  .union([emailSchema, z.literal("")])
  .optional()
  .transform((value) => (value && value.length > 0 ? value : undefined));

const joinQueueSchema = z.object({
  patientName: z
    .string()
    .trim()
    .min(1, "Patient name is required")
    .max(100, "Patient name must be at most 100 characters"),
  patientPhone: phoneSchema,
  patientEmail: optionalPatientEmailSchema,
}) satisfies z.ZodType<JoinQueueInput, unknown>;

const createStaffTokenSchema = joinQueueSchema.extend({
  source: z.enum(tokenSourceEnum.enumValues).default("walk_in"),
  isPriority: z.boolean().default(false),
}) satisfies z.ZodType<CreateStaffTokenInput, unknown>;

export {
  createQueueSchema,
  createStaffTokenSchema,
  joinQueueSchema,
  positiveIdParamSchema,
  publicIdParamsSchema,
  queueIdParamsSchema,
  queueTokenPublicIdParamsSchema,
  updateQueueStatusSchema,
};
