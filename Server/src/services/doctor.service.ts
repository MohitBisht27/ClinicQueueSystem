
import { eq } from "drizzle-orm";
import { db } from "../config/db.js";
import { doctors } from "../drizzle/schema.js";

const listDoctors = async (clinicId: number) =>
  db.select().from(doctors).where(eq(doctors.clinicId, clinicId));

export { listDoctors };
