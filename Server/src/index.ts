import app from "./app.js";
import { pool } from "./config/db.js";
import { env } from "./config/env.js";
import { cleanupAllStaleQueues } from "./services/queue.service.js";
import { logger } from "./utils/logger.js";

const STALE_CLEANUP_INTERVAL_MS = 60 * 60 * 1000;

const runScheduledStaleCleanup = (): void => {
  void cleanupAllStaleQueues()
    .then((result) => {
      if (result.closedQueuesCount > 0) {
        logger.info(
          result,
          "Automatic stale previous-day queue cleanup completed",
        );
      }
    })
    .catch((error: unknown) => {
      logger.error({ err: error }, "Automatic stale queue cleanup failed");
    });
};

const server = app.listen(env.PORT, () => {
  logger.info({ port: env.PORT }, `Clinic Queue API listening on port ${env.PORT}`);
  runScheduledStaleCleanup();
});

const staleCleanupTimer = setInterval(
  runScheduledStaleCleanup,
  STALE_CLEANUP_INTERVAL_MS,
);
staleCleanupTimer.unref();

let shutdownStarted = false;

const shutdown = (signal: string): void => {
  if (shutdownStarted) {
    return;
  }

  shutdownStarted = true;
  clearInterval(staleCleanupTimer);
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
