import app from "./app.js";
import { pool } from "./config/db.js";
import { env } from "./config/env.js";

const server = app.listen(env.PORT, () => {
  console.log(`Clinic Queue API listening on port ${env.PORT}`);
});

let shutdownStarted = false;

const shutdown = (signal: string): void => {
  if (shutdownStarted) {
    return;
  }

  shutdownStarted = true;
  console.log(`Received ${signal}; shutting down`);

  const forceExitTimer = setTimeout(() => {
    console.error("Forced shutdown after timeout");
    process.exit(1);
  }, 10_000);
  forceExitTimer.unref();

  server.close((error) => {
    if (error) {
      console.error("Failed to close HTTP server:", error);
      process.exitCode = 1;
    }

    void pool
      .end()
      .catch((poolError: unknown) => {
        console.error("Failed to close PostgreSQL pool:", poolError);
        process.exitCode = 1;
      })
      .finally(() => {
        clearTimeout(forceExitTimer);
      });
  });
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
