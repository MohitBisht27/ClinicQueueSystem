import { z } from "zod";

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(254, "Email must be at most 254 characters")
  .email("Enter a valid email address");

const registerPasswordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(72, "Password must be at most 72 characters")
  .refine(
    (password) => Buffer.byteLength(password, "utf8") <= 72,
    "Password must be at most 72 bytes",
  );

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
  password: registerPasswordSchema,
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
  clinicPhone: z
    .string()
    .trim()
    .min(5, "Clinic phone must be at least 5 characters")
    .max(30, "Clinic phone must be at most 30 characters"),
});

const loginSchema = z.object({
  email: emailSchema,
  password: loginPasswordSchema,
});

type RegisterInput = z.infer<typeof registerSchema>;
type LoginInput = z.infer<typeof loginSchema>;

export { loginSchema, registerSchema };
export type { LoginInput, RegisterInput };
