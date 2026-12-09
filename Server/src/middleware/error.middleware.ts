import type { ErrorRequestHandler } from "express";
import { ApiError } from "../utils/ApiError.js";

const errorMiddleware: ErrorRequestHandler = (error, _req, res, _next) => {
  const apiError = error instanceof ApiError ? error : null;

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
