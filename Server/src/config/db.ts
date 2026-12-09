import "dotenv/config";
import pg from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import * as schema from "../drizzle/schema.js";

const { Pool } = pg;

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL must be set to connect to the database");
}

const pool = new Pool({ connectionString: databaseUrl });

pool.on("connect", () => {
  console.log("Connection pool established with Database");
});

const db = drizzle(pool, { schema, casing: "snake_case" });

export { db, pool };