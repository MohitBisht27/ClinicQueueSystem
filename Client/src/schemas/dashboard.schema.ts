import { z } from "zod";
import {
  emailSchema,
  phoneSchema,
  strongPasswordSchema,
} from "@/schemas/auth.schema";
import type {
  CreatePublicVisitRequestPayload,
  CreateStaffPayload,
  CreateStaffTokenPayload,
  JoinPublicQueuePayload,
  ResetStaffPasswordPayload,
  UpdateClinicPayload,
  UpdateStaffPayload,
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

const optionalPatientEmailSchema = z.union([
  emailSchema,
  z.literal(""),
]).optional();

export const createStaffTokenFormSchema = z.object({
  patientName: z
    .string()
    .trim()
    .min(1, "Patient name is required")
    .max(100, "Patient name must be at most 100 characters"),
  patientPhone: phoneSchema,
  patientEmail: optionalPatientEmailSchema,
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
  patientEmail: optionalPatientEmailSchema,
}) satisfies z.ZodType<JoinPublicQueuePayload>;

export type JoinPublicQueueFormValues = z.infer<
  typeof joinPublicQueueFormSchema
>;

export const createVisitRequestFormSchema = z.object({
  patientName: z
    .string()
    .trim()
    .min(1, "Your name is required")
    .max(100, "Name must be at most 100 characters"),
  patientPhone: phoneSchema,
  patientEmail: optionalPatientEmailSchema,
  reason: z
    .string()
    .trim()
    .min(1, "Please share a brief reason for your visit")
    .max(200, "Reason must be at most 200 characters"),
  preferredDoctorId: z.number().int().positive().optional(),
}) satisfies z.ZodType<CreatePublicVisitRequestPayload>;

export type CreateVisitRequestFormValues = z.infer<
  typeof createVisitRequestFormSchema
>;

export const updateClinicFormSchema = z.object({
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
}) satisfies z.ZodType<UpdateClinicPayload>;

export type UpdateClinicFormValues = z.infer<typeof updateClinicFormSchema>;

export const updateStaffFormSchema = z.object({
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
}) satisfies z.ZodType<UpdateStaffPayload>;

export type UpdateStaffFormValues = z.infer<typeof updateStaffFormSchema>;

export const resetStaffPasswordFormSchema = z
  .object({
    newPassword: strongPasswordSchema,
    confirmPassword: z.string().min(1, "Please confirm the password"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export type ResetStaffPasswordFormValues = z.infer<
  typeof resetStaffPasswordFormSchema
>;

export const toResetStaffPasswordPayload = (
  values: ResetStaffPasswordFormValues,
): ResetStaffPasswordPayload => ({
  newPassword: values.newPassword,
});
