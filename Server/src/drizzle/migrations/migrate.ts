import { migrate } from "drizzle-orm/node-postgres/migrator";
import { resolve } from "node:path";
import { db, pool } from "../../config/db.js";

async function runMigrations(): Promise<void> {
  try {
    await migrate(db, {
      migrationsFolder: resolve(process.cwd(), "src/drizzle/migrations"),
    });
    console.log("Database migrations applied successfully");
  } finally {
    await pool.end();
  }
}

runMigrations().catch((error: unknown) => {
  console.error("Failed to apply database migrations", error);
  process.exitCode = 1;
});
