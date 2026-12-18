import { randomUUID } from "node:crypto";
import pino from "pino";
import { pinoHttp } from "pino-http";
import { env } from "../config/env.js";

const logger = pino({
  level:
    env.NODE_ENV === "test"
      ? "silent"
      : env.NODE_ENV === "production"
        ? "info"
        : "debug",
  base: { service: "clinic-queue-api" },
  timestamp: pino.stdTimeFunctions.isoTime,
  redact: {
    paths: [
      "req.headers.authorization",
      "req.headers.cookie",
      'res.headers["set-cookie"]',
      "*.password",
      "*.currentPassword",
      "*.newPassword",
      "*.token",
      "*.resetToken",
      "*.patientPhone",
      "*.patientEmail",
      "*.clinicPhone",
      "*.phone",
    ],
    censor: "[REDACTED]",
  },
});

const httpLogger = pinoHttp({
  logger,
  genReqId: (req, res) => {
    const incomingId = req.headers["x-request-id"];
    const reqId =
      typeof incomingId === "string" && incomingId.trim().length > 0
        ? incomingId.trim()
        : randomUUID();
    res.setHeader("X-Request-Id", reqId);
    return reqId;
  },
  autoLogging: {
    ignore: (req) => req.url === "/health",
  },
});

export { logger, httpLogger };
