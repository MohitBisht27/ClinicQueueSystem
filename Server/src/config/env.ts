import "dotenv/config";
import { z } from "zod";

const jwtExpiresInSchema = z
  .string()
  .trim()
  .regex(/^[1-9]\d*(?:s|m|h|d)?$/, "must be a positive duration such as 15m or 1d")
  .default("1h")
  .transform((value) => {
    const match = /^([1-9]\d*)(s|m|h|d)?$/.exec(value);
    if (!match) {
      return Number.NaN;
    }

    const multipliers: Record<string, number> = {
      s: 1,
      m: 60,
      h: 60 * 60,
      d: 24 * 60 * 60,
    };

    const unit = match[2] ?? "s";
    const multiplier = multipliers[unit];
    if (multiplier === undefined) {
      return Number.NaN;
    }

    return Number(match[1]) * multiplier;
  })
  .refine(Number.isSafeInteger, "duration is too large");

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  DATABASE_URL: z
    .string()
    .url()
    .refine((value) => {
      const protocol = new URL(value).protocol;
      return protocol === "postgres:" || protocol === "postgresql:";
    }, "must be a PostgreSQL connection URL"),
  JWT_SECRET: z.string().min(32, "must be at least 32 characters"),
  JWT_EXPIRES_IN: jwtExpiresInSchema,
  CLIENT_URL: z
    .string()
    .url()
    .refine((value) => {
      const url = new URL(value);
      return (
        (url.protocol === "http:" || url.protocol === "https:") &&
        url.pathname === "/" &&
        !url.search &&
        !url.hash
      );
    }, "must be an HTTP(S) origin without a path")
    .transform((value) => new URL(value).origin),
  DB_SSL: z.enum(["true", "false"]).optional(),
  COOKIE_SAME_SITE: z.enum(["lax", "strict", "none"]).default("lax"),
  RESET_TOKEN_TTL_MINUTES: z.coerce.number().int().min(5).max(60).default(15),
  MAIL_FROM: z
    .string()
    .trim()
    .optional()
    .transform((value) => (value ? value : undefined)),
  RESEND_API_KEY: z
    .string()
    .trim()
    .optional()
    .transform((value) => (value ? value : undefined)),
  BREVO_API_KEY: z
    .string()
    .trim()
    .optional()
    .transform((value) => (value ? value : undefined)),
}).refine(
  (data) =>
    data.COOKIE_SAME_SITE !== "none" || data.NODE_ENV === "production",
  {
    message: "requires NODE_ENV=production when set to none",
    path: ["COOKIE_SAME_SITE"],
  },
);

const result = envSchema.safeParse(process.env);

if (!result.success) {
  const issues = result.error.issues
    .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
    .join("\n");
  throw new Error(`Invalid environment configuration:\n${issues}`);
}

const env = result.data;

export { env };
