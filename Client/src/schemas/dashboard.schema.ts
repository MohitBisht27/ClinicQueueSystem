import { z } from "zod";
import {
  emailSchema,
  phoneSchema,
  strongPasswordSchema,
} from "@/schemas/auth.schema";
import type {
  CreateStaffPayload,
  CreateStaffTokenPayload,
  JoinPublicQueuePayload,
} from "@/types/dashboard.types";

export const createStaffFormSchema = z.discriminatedUnion("role", [
  z.object({
    name: z
      .string()
      .trim()
      .min(1, "Name is required")
      .max(100, "Name must be at most 100 characters"),
    email: emailSchema,
    password: strongPasswordSchema,
    role: z.literal("receptionist"),
  }),
  z.object({
    name: z
      .string()
      .trim()
      .min(1, "Name is required")
      .max(100, "Name must be at most 100 characters"),
    email: emailSchema,
    password: strongPasswordSchema,
    role: z.literal("doctor"),
    specialization: z
      .string()
      .trim()
      .min(1, "Specialization is required")
      .max(100, "Specialization must be at most 100 characters"),
  }),
]) satisfies z.ZodType<CreateStaffPayload>;

export type CreateStaffFormValues = z.infer<typeof createStaffFormSchema>;

export const createStaffTokenFormSchema = z.object({
  patientName: z
    .string()
    .trim()
    .min(1, "Patient name is required")
    .max(100, "Patient name must be at most 100 characters"),
  patientPhone: phoneSchema,
  source: z.enum(["walk_in", "appointment"]),
  isPriority: z.boolean(),
}) satisfies z.ZodType<CreateStaffTokenPayload>;

export type CreateStaffTokenFormValues = z.infer<
  typeof createStaffTokenFormSchema
>;

export const joinPublicQueueFormSchema = z.object({
  patientName: z
    .string()
    .trim()
    .min(1, "Patient name is required")
    .max(100, "Patient name must be at most 100 characters"),
  patientPhone: phoneSchema,
}) satisfies z.ZodType<JoinPublicQueuePayload>;

export type JoinPublicQueueFormValues = z.infer<
  typeof joinPublicQueueFormSchema
>;
