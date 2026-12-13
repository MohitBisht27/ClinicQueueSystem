import type { RequestHandler } from "express";
import { and, eq } from "drizzle-orm";
import { db } from "../config/db.js";
import { users } from "../drizzle/schema.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { extractAuthToken } from "../utils/authCookie.js";
import { verifyToken } from "../utils/jwt.js";

const requireAuth: RequestHandler = asyncHandler(async (req, _res, next) => {
  const token = extractAuthToken(req);

  if (!token) {
    throw new ApiError(401, "Authentication required");
  }

  const payload = verifyToken(token);
  const [user] = await db
    .select({
      userId: users.id,
      clinicId: users.clinicId,
      role: users.role,
      isActive: users.isActive,
      tokenVersion: users.tokenVersion,
    })
    .from(users)
    .where(
      and(eq(users.id, payload.userId), eq(users.clinicId, payload.clinicId)),
    )
    .limit(1);

  if (
    !user ||
    !user.isActive ||
    user.role !== payload.role ||
    user.tokenVersion !== payload.tokenVersion
  ) {
    throw new ApiError(401, "Account is inactive or session has been revoked");
  }

  req.user = {
    userId: user.userId,
    clinicId: user.clinicId,
    role: user.role,
    tokenVersion: user.tokenVersion,
  };
  next();
});

export { requireAuth };
