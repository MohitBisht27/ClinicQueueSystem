import { z } from "zod";

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(254, "Email must be at most 254 characters")
  .email("Enter a valid email address");

const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(72, "Password must be at most 72 characters")
  .refine(
    (password) => Buffer.byteLength(password, "utf8") <= 72,
    "Password must be at most 72 bytes",
  );

const staffFields = {
  name: z
    .string()
    .trim()
    .min(1, "Name is required")
    .max(100, "Name must be at most 100 characters"),
  email: emailSchema,
  password: passwordSchema,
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
]);

type StaffInput = z.infer<typeof staffSchema>;

export { staffSchema };
export type { StaffInput };
