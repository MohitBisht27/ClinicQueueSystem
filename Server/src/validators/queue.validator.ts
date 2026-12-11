import { z } from "zod";
import { queueStatusEnum } from "../drizzle/schema.js";
import { tokenSourceEnum } from "../drizzle/schema.js";
import { phoneSchema } from "./common.validator.js";

const createQueueSchema = z.object({
  doctorId: z.number().int().positive(),
});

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
});

const joinQueueSchema = z.object({
  patientName: z
    .string()
    .trim()
    .min(1, "Patient name is required")
    .max(100, "Patient name must be at most 100 characters"),
  patientPhone: phoneSchema,
});

const createStaffTokenSchema = joinQueueSchema.extend({
  source: z.enum(tokenSourceEnum.enumValues).default("walk_in"),
  isPriority: z.boolean().default(false),
});

type CreateQueueInput = z.infer<typeof createQueueSchema>;
type JoinQueueInput = z.infer<typeof joinQueueSchema>;
type CreateStaffTokenInput = z.infer<typeof createStaffTokenSchema>;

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
export type { CreateQueueInput, CreateStaffTokenInput, JoinQueueInput };
