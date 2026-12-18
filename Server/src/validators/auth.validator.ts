import { z } from "zod";
import type {
  ChangePasswordInput,
  CreatePasswordRequestInput,
  ForgotPasswordInput,
  LoginInput,
  RegisterInput,
  ResetPasswordInput,
} from "../types/index.js";
import {
  emailSchema,
  phoneSchema,
  strongPasswordSchema,
} from "./common.validator.js";

const loginPasswordSchema = z
  .string()
  .min(1, "Password is required")
  .max(72, "Password must be at most 72 characters")
  .refine(
    (password) => Buffer.byteLength(password, "utf8") <= 72,
    "Password must be at most 72 bytes",
  );

const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Name is required")
    .max(100, "Name must be at most 100 characters"),
  email: emailSchema,
  password: strongPasswordSchema,
  clinicName: z
    .string()
    .trim()
    .min(1, "Clinic name is required")
    .max(150, "Clinic name must be at most 150 characters"),
  clinicAddress: z
    .string()
    .trim()
    .min(1, "Clinic address is required")
    .max(300, "Clinic address must be at most 300 characters"),
  clinicPhone: phoneSchema,
}) satisfies z.ZodType<RegisterInput>;

const loginSchema = z.object({
  email: emailSchema,
  password: loginPasswordSchema,
}) satisfies z.ZodType<LoginInput>;

const changePasswordSchema = z.object({
  currentPassword: loginPasswordSchema,
  newPassword: strongPasswordSchema,
}) satisfies z.ZodType<ChangePasswordInput>;

const forgotPasswordSchema = z.object({
  email: emailSchema,
}) satisfies z.ZodType<ForgotPasswordInput>;

const resetPasswordSchema = z.object({
  token: z
    .string()
    .trim()
    .regex(/^[a-f0-9]{64}$/i, "Invalid or malformed password reset token"),
  newPassword: strongPasswordSchema,
}) satisfies z.ZodType<ResetPasswordInput>;

const createPasswordRequestSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(1, "Reason cannot be empty")
    .max(300, "Reason must be at most 300 characters")
    .optional(),
}) satisfies z.ZodType<CreatePasswordRequestInput>;

export {
  changePasswordSchema,
  createPasswordRequestSchema,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
};
