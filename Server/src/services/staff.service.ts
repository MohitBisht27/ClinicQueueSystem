import bcrypt from "bcrypt";
import { db } from "../config/db.js";
import { doctors, users } from "../drizzle/schema.js";
import { ApiError } from "../utils/ApiError.js";
import { isUniqueViolation } from "../utils/dbErrors.js";
import { publicUser } from "../utils/publicUser.js";
import type { StaffInput } from "../validators/staff.validator.js";

const SALT_ROUNDS = 12;

const createStaff = async (clinicId: number, input: StaffInput) => {
  const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);

  try {
    const user = await db.transaction(async (tx) => {
      const [staffUser] = await tx
        .insert(users)
        .values({
          clinicId,
          name: input.name,
          email: input.email,
          passwordHash,
          role: input.role,
        })
        .returning();

      if (!staffUser) {
        throw new Error("Staff user insert returned no row");
      }

      if (input.role === "doctor") {
        await tx.insert(doctors).values({
          clinicId,
          userId: staffUser.id,
          name: input.name,
          specialization: input.specialization,
        });
      }

      return staffUser;
    });

    return publicUser(user);
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new ApiError(409, "An account with this email already exists");
    }
    throw error;
  }
};

export { createStaff };