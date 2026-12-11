import type { ErrorRequestHandler } from "express";
import { ApiError } from "../utils/ApiError.js";

const isMalformedJsonError = (error: unknown): boolean =>
  error instanceof SyntaxError && "status" in error && error.status === 400;

const errorMiddleware: ErrorRequestHandler = (error, _req, res, _next) => {
  const apiError =
    error instanceof ApiError
      ? error
      : isMalformedJsonError(error)
        ? new ApiError(400, "Invalid JSON payload")
        : null;

  if (!apiError) {
    console.error("Unhandled request error:", error);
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
