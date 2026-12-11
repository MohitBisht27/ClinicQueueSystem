import bcrypt from "bcrypt";
import { and, asc, eq, inArray, sql } from "drizzle-orm";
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

const listStaff = async (clinicId: number) => {
  const staff = await db
    .select()
    .from(users)
    .where(
      and(
        eq(users.clinicId, clinicId),
        inArray(users.role, ["receptionist", "doctor"]),
      ),
    )
    .orderBy(asc(users.id));

  return staff.map(publicUser);
};

const deactivateStaff = async (clinicId: number, staffId: number) =>
  db.transaction(async (tx) => {
    const [staffUser] = await tx
      .select()
      .from(users)
      .where(
        and(
          eq(users.id, staffId),
          eq(users.clinicId, clinicId),
          inArray(users.role, ["receptionist", "doctor"]),
        ),
      )
      .limit(1)
      .for("update");

    if (!staffUser) {
      throw new ApiError(404, "Staff member not found");
    }

    if (!staffUser.isActive) {
      return publicUser(staffUser);
    }

    const [deactivatedUser] = await tx
      .update(users)
      .set({
        isActive: false,
        tokenVersion: sql`${users.tokenVersion} + 1`,
      })
      .where(eq(users.id, staffId))
      .returning();

    if (!deactivatedUser) {
      throw new Error("Staff deactivation returned no row");
    }

    return publicUser(deactivatedUser);
  });

export { createStaff, deactivateStaff, listStaff };