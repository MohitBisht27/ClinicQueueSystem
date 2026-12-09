import type { RequestHandler } from "express";
import type { AuthUser } from "../types/express.d.js";
import { ApiError } from "../utils/ApiError.js";

const requireRole =
  (...roles: AuthUser["role"][]): RequestHandler =>
  (req, _res, next) => {
    if (!req.user) {
      return next(new ApiError(401, "Authentication required"));
    }

    if (!roles.includes(req.user.role)) {
      return next(new ApiError(403, "You do not have permission"));
    }

    next();
  };

export { requireRole };
