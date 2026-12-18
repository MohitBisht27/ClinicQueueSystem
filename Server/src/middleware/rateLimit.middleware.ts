import { rateLimit } from "express-rate-limit";
import type { RateLimiterConfig } from "../types/index.js";
import { ApiError } from "../utils/ApiError.js";

const FIFTEEN_MINUTES_MS = 15 * 60 * 1000;
const ONE_HOUR_MS = 60 * 60 * 1000;
const ONE_MINUTE_MS = 60 * 1000;

const createRateLimiter = ({ windowMs, limit, message }: RateLimiterConfig) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    handler: (_req, _res, next) => {
      next(new ApiError(429, message));
    },
  });

const apiRateLimiter = createRateLimiter({
  windowMs: FIFTEEN_MINUTES_MS,
  limit: 300,
  message: "Too many requests, please try again later",
});

const loginRateLimiter = createRateLimiter({
  windowMs: FIFTEEN_MINUTES_MS,
  limit: 10,
  message: "Too many login attempts, please try again later",
});

const registerRateLimiter = createRateLimiter({
  windowMs: ONE_HOUR_MS,
  limit: 5,
  message: "Too many registration attempts, please try again later",
});

const publicQueueJoinRateLimiter = createRateLimiter({
  windowMs: FIFTEEN_MINUTES_MS,
  limit: 15,
  message: "Too many queue join attempts, please try again later",
});

const publicTokenStatusRateLimiter = createRateLimiter({
  windowMs: ONE_MINUTE_MS,
  limit: 60,
  message: "Too many token status requests, please slow down",
});

const forgotPasswordRateLimiter = createRateLimiter({
  windowMs: FIFTEEN_MINUTES_MS,
  limit: 5,
  message: "Too many password reset requests, please try again later",
});

const resetPasswordRateLimiter = createRateLimiter({
  windowMs: FIFTEEN_MINUTES_MS,
  limit: 10,
  message: "Too many password reset attempts, please try again later",
});

export {
  apiRateLimiter,
  forgotPasswordRateLimiter,
  loginRateLimiter,
  publicQueueJoinRateLimiter,
  publicTokenStatusRateLimiter,
  registerRateLimiter,
  resetPasswordRateLimiter,
};
