import { migrate } from "drizzle-orm/node-postgres/migrator";
import { resolve } from "node:path";
import { db, pool } from "../../config/db.js";
import { logger } from "../../utils/logger.js";

async function runMigrations(): Promise<void> {
  try {
    await migrate(db, {
      migrationsFolder: resolve(process.cwd(), "src/drizzle/migrations"),
    });
    logger.info("Database migrations applied successfully");
  } finally {
    await pool.end();
  }
}

runMigrations().catch((error: unknown) => {
  logger.error({ err: error }, "Failed to apply database migrations");
  process.exitCode = 1;
});
