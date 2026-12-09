import "dotenv/config";
import pg from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import * as schema from "../drizzle/schema.js";

const { Pool } = pg;

const dbPort = Number(process.env.DBPORT ?? 5432);

if (!Number.isInteger(dbPort) || dbPort < 1 || dbPort > 65535) {
  throw new Error("DBPORT must be a valid port number");
}

const pool = new Pool({
  user: process.env.USER,
  host: process.env.HOST,
  database: process.env.DATABASE,
  password: process.env.PASSWORD,
  port: dbPort,
});

pool.on("connect", () => {
  console.log("Connection pool established with Database");
});

const db = drizzle(pool, { schema });

export { db, pool };