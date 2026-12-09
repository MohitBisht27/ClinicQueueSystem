import pg from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import * as schema from "../drizzle/schema.js";
import { env } from "./env.js";

const { Pool } = pg;

const pool = new Pool({ connectionString: env.DATABASE_URL });

pool.on("connect", () => {
  console.log("Connection pool established with Database");
});

const db = drizzle(pool, { schema, casing: "snake_case" });

export { db, pool };