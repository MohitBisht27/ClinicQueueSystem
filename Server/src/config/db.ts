import pg from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import * as schema from "../drizzle/schema.js";
import { env } from "./env.js";

const { Pool } = pg;

const pool = new Pool({
  connectionString: env.DATABASE_URL,
  ssl: env.DB_SSL === "true" ? { rejectUnauthorized: false } : undefined,
  connectionTimeoutMillis: 5000,
  idleTimeoutMillis: 30000,
  statement_timeout: 15000,
  idle_in_transaction_session_timeout: 15000,
});

pool.on("connect", () => {
  console.log("Connection pool established with Database");
});

pool.on("error", (error) => {
  console.error("Unexpected PostgreSQL pool error:", error);
});

const db = drizzle(pool, { schema, casing: "snake_case" });

export { db, pool };