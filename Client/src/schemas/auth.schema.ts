import { z } from "zod";
import type { LoginPayload, RegisterPayload } from "@/types/auth.types";

const getUtf8ByteLength = (value: string): number =>
  new TextEncoder().encode(value).length;

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, "Email is required")
  .max(254, "Email must be at most 254 characters")
  .email("Enter a valid email address");

const loginPasswordSchema = z
  .string()
  .min(1, "Password is required")
  .max(72, "Password must be at most 72 characters")
  .refine(
    (password) => getUtf8ByteLength(password) <= 72,
    "Password must be at most 72 bytes",
  );

export const strongPasswordSchema = z
  .string()
  .min(12, "Password must be at least 12 characters")
  .max(72, "Password must be at most 72 characters")
  .refine(
    (password) => getUtf8ByteLength(password) <= 72,
    "Password must be at most 72 bytes",
  )
  .regex(/[a-z]/, "Password must include a lowercase letter")
  .regex(/[A-Z]/, "Password must include an uppercase letter")
  .regex(/[0-9]/, "Password must include a number")
  .regex(/[^A-Za-z0-9]/, "Password must include a symbol");

export const phoneSchema = z
  .string()
  .trim()
  .regex(
    /^\+?[1-9]\d{9,14}$/,
    "Enter 10 to 15 digits, optionally prefixed with +",
  );

export const loginFormSchema = z.object({
  email: emailSchema,
  password: loginPasswordSchema,
}) satisfies z.ZodType<LoginPayload>;

export const registerFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Full name is required")
      .max(100, "Name must be at most 100 characters"),
    email: emailSchema,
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
    password: strongPasswordSchema,
    confirmPassword: z.string().min(1, "Please confirm your password"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export type LoginFormValues = z.infer<typeof loginFormSchema>;
export type RegisterFormValues = z.infer<typeof registerFormSchema>;

export const toRegisterPayload = (
  values: RegisterFormValues,
): RegisterPayload => ({
  name: values.name,
  email: values.email,
  password: values.password,
  clinicName: values.clinicName,
  clinicAddress: values.clinicAddress,
  clinicPhone: values.clinicPhone,
});
