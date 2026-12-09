import "dotenv/config";
import app from "./app.js";
import { pool } from "./config/db.js";

const port = Number(process.env.PORT ?? 3000);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT must be a valid port number");
}

const server = app.listen(port, () => {
  console.log(`Clinic Queue API listening on port ${port}`);
});

let shutdownStarted = false;

const shutdown = (signal: string): void => {
  if (shutdownStarted) {
    return;
  }

  shutdownStarted = true;
  console.log(`Received ${signal}; shutting down`);

  server.close((error) => {
    if (error) {
      console.error("Failed to close HTTP server:", error);
      process.exitCode = 1;
    }

    void pool.end().catch((poolError: unknown) => {
      console.error("Failed to close PostgreSQL pool:", poolError);
      process.exitCode = 1;
    });
  });
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
