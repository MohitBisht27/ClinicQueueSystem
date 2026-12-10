import { eq } from "drizzle-orm";
import { db } from "../config/db.js";
import { clinics } from "../drizzle/schema.js";
import { ApiError } from "../utils/ApiError.js";

const getClinic = async (clinicId: number) => {
  const [clinic] = await db
    .select()
    .from(clinics)
    .where(eq(clinics.id, clinicId))
    .limit(1);

  if (!clinic) {
    throw new ApiError(404, "Clinic not found");
  }

  return clinic;
};

export { getClinic };
