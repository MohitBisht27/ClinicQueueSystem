import app from "./app.js";
import { pool } from "./config/db.js";
import { env } from "./config/env.js";
import { logger } from "./utils/logger.js";

const server = app.listen(env.PORT, () => {
  logger.info({ port: env.PORT }, `Clinic Queue API listening on port ${env.PORT}`);
});

let shutdownStarted = false;

const shutdown = (signal: string): void => {
  if (shutdownStarted) {
    return;
  }

  shutdownStarted = true;
  logger.info({ signal }, `Received ${signal}; shutting down`);

  const forceExitTimer = setTimeout(() => {
    logger.error("Forced shutdown after timeout");
    process.exit(1);
  }, 10_000);
  forceExitTimer.unref();

  server.close((error) => {
    if (error) {
      logger.error({ err: error }, "Failed to close HTTP server");
      process.exitCode = 1;
    }

    void pool
      .end()
      .catch((poolError: unknown) => {
        logger.error({ err: poolError }, "Failed to close PostgreSQL pool");
        process.exitCode = 1;
      })
      .finally(() => {
        clearTimeout(forceExitTimer);
      });
  });
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
