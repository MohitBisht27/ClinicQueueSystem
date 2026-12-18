import { z } from "zod";
import { passwordRequestStatusEnum } from "../drizzle/schema.js";
import type {
  ResetStaffPasswordInput,
  ReviewPasswordRequestInput,
  StaffInput,
  UpdateStaffInput,
} from "../types/index.js";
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

const updateStaffSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Name is required")
    .max(100, "Name must be at most 100 characters"),
  specialization: z
    .string()
    .trim()
    .min(1, "Specialization is required")
    .max(100, "Specialization must be at most 100 characters")
    .optional(),
}) satisfies z.ZodType<UpdateStaffInput>;

const resetStaffPasswordSchema = z.object({
  newPassword: strongPasswordSchema,
}) satisfies z.ZodType<ResetStaffPasswordInput>;

const reviewPasswordRequestSchema = z.object({
  note: z
    .string()
    .trim()
    .max(300, "Note must be at most 300 characters")
    .optional(),
}) satisfies z.ZodType<ReviewPasswordRequestInput>;

const listPasswordRequestsQuerySchema = z.object({
  status: z.enum(passwordRequestStatusEnum.enumValues).optional(),
});

export {
  listPasswordRequestsQuerySchema,
  resetStaffPasswordSchema,
  reviewPasswordRequestSchema,
  staffIdParamsSchema,
  staffSchema,
  updateStaffSchema,
};
