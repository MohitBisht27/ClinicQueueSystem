import { z } from "zod";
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
});

const loginSchema = z.object({
  email: emailSchema,
  password: loginPasswordSchema,
});

type RegisterInput = z.infer<typeof registerSchema>;
type LoginInput = z.infer<typeof loginSchema>;

export { loginSchema, registerSchema };
export type { LoginInput, RegisterInput };
