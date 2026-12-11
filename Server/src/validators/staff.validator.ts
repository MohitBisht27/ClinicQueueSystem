import { z } from "zod";
import type { StaffInput } from "../types/index.js";
import {
  emailSchema,
  strongPasswordSchema,
} from "./common.validator.js";

const staffFields = {
  name: z
    .string()
    .trim()
    .min(1, "Name is required")
    .max(100, "Name must be at most 100 characters"),
  email: emailSchema,
  password: strongPasswordSchema,
};

const staffSchema = z.discriminatedUnion("role", [
  z.object({
    ...staffFields,
    role: z.literal("receptionist"),
  }),
  z.object({
    ...staffFields,
    role: z.literal("doctor"),
    specialization: z
      .string()
      .trim()
      .min(1, "Specialization is required")
      .max(100, "Specialization must be at most 100 characters"),
  }),
]) satisfies z.ZodType<StaffInput>;

const staffIdParamsSchema = z.object({
  id: z
    .string()
    .regex(/^[1-9]\d*$/)
    .refine((value) => Number.isSafeInteger(Number(value))),
});

export { staffIdParamsSchema, staffSchema };
