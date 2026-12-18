import type { ErrorRequestHandler } from "express";
import { ApiError } from "../utils/ApiError.js";
import { logger } from "../utils/logger.js";

const isMalformedJsonError = (error: unknown): boolean =>
  error instanceof SyntaxError && "status" in error && error.status === 400;

const errorMiddleware: ErrorRequestHandler = (error, req, res, _next) => {
  const apiError =
    error instanceof ApiError
      ? error
      : isMalformedJsonError(error)
        ? new ApiError(400, "Invalid JSON payload")
        : null;

  if (!apiError) {
    logger.error(
      { err: error, requestId: req.id, method: req.method, path: req.originalUrl },
      "Unhandled request error",
    );
  }

  const statusCode = apiError?.statusCode ?? 500;
  res.status(statusCode).json({
    statusCode,
    data: null,
    success: false,
    message: apiError?.message ?? "Internal server error",
    errors: apiError?.errors ?? [],
  });
};

export { errorMiddleware };
