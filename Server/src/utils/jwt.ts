import jwt from "jsonwebtoken";
import { z } from "zod";
import { env } from "../config/env.js";
import { roleEnum } from "../drizzle/schema.js";
import type { TokenPayload } from "../types/index.js";
import { ApiError } from "./ApiError.js";

const tokenPayloadSchema = z.object({
  userId: z.number().int().positive(),
  clinicId: z.number().int().positive(),
  role: z.enum(roleEnum.enumValues),
  tokenVersion: z.number().int().nonnegative(),
}) satisfies z.ZodType<TokenPayload>;

const JWT_ISSUER = "clinic-queue-system";
const JWT_AUDIENCE = "clinic-queue-system-api";

const signToken = (payload: TokenPayload): string =>
  jwt.sign(payload, env.JWT_SECRET, {
    algorithm: "HS256",
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE,
    expiresIn: env.JWT_EXPIRES_IN,
  });

const verifyToken = (token: string): TokenPayload => {
  let decoded: string | jwt.JwtPayload;

  try {
    decoded = jwt.verify(token, env.JWT_SECRET, {
      algorithms: ["HS256"],
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    });
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      throw new ApiError(401, "Invalid or expired token");
    }
    throw error;
  }

  if (typeof decoded !== "object" || decoded === null) {
    throw new ApiError(401, "Invalid token payload");
  }

  const result = tokenPayloadSchema.safeParse(decoded);
  if (!result.success) {
    throw new ApiError(
      401,
      "Invalid token payload",
      result.error.issues.map(
        (issue) => `${issue.path.join(".")}: ${issue.message}`,
      ),
    );
  }

  return result.data;
};

export { signToken, verifyToken };
