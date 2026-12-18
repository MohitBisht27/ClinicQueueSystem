import bcrypt from "bcrypt";
import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "../config/db.js";
import { doctors, passwordChangeRequests, users } from "../drizzle/schema.js";
import { ApiError } from "../utils/ApiError.js";
import { isUniqueViolation } from "../utils/dbErrors.js";
import { publicUser } from "../utils/publicUser.js";
import type {
  PasswordRequestStatus,
  ResetStaffPasswordInput,
  ReviewPasswordRequestInput,
  StaffInput,
  UpdateStaffInput,
} from "../types/index.js";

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

const reactivateStaff = async (clinicId: number, staffId: number) =>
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

    if (staffUser.isActive) {
      return publicUser(staffUser);
    }

    const [reactivatedUser] = await tx
      .update(users)
      .set({ isActive: true })
      .where(eq(users.id, staffId))
      .returning();

    if (!reactivatedUser) {
      throw new Error("Staff reactivation returned no row");
    }

    return publicUser(reactivatedUser);
  });

const updateStaff = async (
  clinicId: number,
  staffId: number,
  input: UpdateStaffInput,
) =>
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

    if (staffUser.role === "receptionist" && input.specialization !== undefined) {
      throw new ApiError(400, "Specialization can only be set for doctors");
    }

    const [updatedUser] = await tx
      .update(users)
      .set({ name: input.name })
      .where(eq(users.id, staffId))
      .returning();

    if (!updatedUser) {
      throw new Error("Staff update returned no row");
    }

    let updatedSpecialization: string | null = null;
    if (updatedUser.role === "doctor") {
      const doctorUpdate: { name: string; specialization?: string } = {
        name: input.name,
      };
      if (input.specialization !== undefined) {
        doctorUpdate.specialization = input.specialization;
      }

      const [updatedDoctor] = await tx
        .update(doctors)
        .set(doctorUpdate)
        .where(
          and(eq(doctors.userId, staffId), eq(doctors.clinicId, clinicId)),
        )
        .returning({ specialization: doctors.specialization });

      updatedSpecialization = updatedDoctor?.specialization ?? null;
    }

    return {
      ...publicUser(updatedUser),
      specialization: updatedSpecialization,
    };
  });

const PASSWORD_PERMISSION_WINDOW_MS = 24 * 60 * 60 * 1000;

const resetStaffPassword = async (
  adminUserId: number,
  clinicId: number,
  staffId: number,
  input: ResetStaffPasswordInput,
) => {
  const passwordHash = await bcrypt.hash(input.newPassword, SALT_ROUNDS);
  const now = new Date();

  return db.transaction(async (tx) => {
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

    const [updatedUser] = await tx
      .update(users)
      .set({
        passwordHash,
        tokenVersion: sql`${users.tokenVersion} + 1`,
      })
      .where(eq(users.id, staffId))
      .returning();

    if (!updatedUser) {
      throw new Error("Staff password reset returned no row");
    }

    await tx
      .update(passwordChangeRequests)
      .set({
        status: "completed",
        reviewedByUserId: adminUserId,
        reviewedAt: now,
        completedAt: now,
      })
      .where(
        and(
          eq(passwordChangeRequests.clinicId, clinicId),
          eq(passwordChangeRequests.userId, staffId),
          inArray(passwordChangeRequests.status, ["pending", "approved"]),
        ),
      );

    return publicUser(updatedUser);
  });
};

const listPasswordRequests = async (
  clinicId: number,
  status?: PasswordRequestStatus,
) => {
  const conditions = [eq(passwordChangeRequests.clinicId, clinicId)];
  if (status) {
    conditions.push(eq(passwordChangeRequests.status, status));
  }

  return db
    .select({
      id: passwordChangeRequests.id,
      userId: passwordChangeRequests.userId,
      staffName: users.name,
      staffEmail: users.email,
      staffRole: users.role,
      requestType: passwordChangeRequests.requestType,
      status: passwordChangeRequests.status,
      reason: passwordChangeRequests.reason,
      reviewNote: passwordChangeRequests.reviewNote,
      approvedExpiresAt: passwordChangeRequests.approvedExpiresAt,
      reviewedAt: passwordChangeRequests.reviewedAt,
      completedAt: passwordChangeRequests.completedAt,
      createdAt: passwordChangeRequests.createdAt,
    })
    .from(passwordChangeRequests)
    .innerJoin(
      users,
      and(
        eq(users.id, passwordChangeRequests.userId),
        eq(users.clinicId, clinicId),
      ),
    )
    .where(and(...conditions))
    .orderBy(
      desc(passwordChangeRequests.createdAt),
      desc(passwordChangeRequests.id),
    );
};

const approvePasswordRequest = async (
  adminUserId: number,
  clinicId: number,
  requestId: number,
  input: ReviewPasswordRequestInput,
) =>
  db.transaction(async (tx) => {
    const [requestRow] = await tx
      .select()
      .from(passwordChangeRequests)
      .where(
        and(
          eq(passwordChangeRequests.id, requestId),
          eq(passwordChangeRequests.clinicId, clinicId),
        ),
      )
      .limit(1)
      .for("update");

    if (!requestRow) {
      throw new ApiError(404, "Password request not found");
    }

    if (requestRow.requestType !== "change_permission") {
      throw new ApiError(
        400,
        "Forgot-password requests cannot be self-changed; use staff password reset instead",
      );
    }

    if (requestRow.status !== "pending") {
      throw new ApiError(409, "Only pending requests can be approved");
    }

    const now = new Date();
    const [updated] = await tx
      .update(passwordChangeRequests)
      .set({
        status: "approved",
        reviewedByUserId: adminUserId,
        reviewNote: input.note ?? null,
        reviewedAt: now,
        approvedExpiresAt: new Date(now.getTime() + PASSWORD_PERMISSION_WINDOW_MS),
      })
      .where(eq(passwordChangeRequests.id, requestId))
      .returning();

    if (!updated) {
      throw new Error("Password request approval returned no row");
    }

    return updated;
  });

const rejectPasswordRequest = async (
  adminUserId: number,
  clinicId: number,
  requestId: number,
  input: ReviewPasswordRequestInput,
) =>
  db.transaction(async (tx) => {
    const [requestRow] = await tx
      .select()
      .from(passwordChangeRequests)
      .where(
        and(
          eq(passwordChangeRequests.id, requestId),
          eq(passwordChangeRequests.clinicId, clinicId),
        ),
      )
      .limit(1)
      .for("update");

    if (!requestRow) {
      throw new ApiError(404, "Password request not found");
    }

    if (requestRow.status !== "pending" && requestRow.status !== "approved") {
      throw new ApiError(
        409,
        "Only pending or approved requests can be rejected",
      );
    }

    const [updated] = await tx
      .update(passwordChangeRequests)
      .set({
        status: "rejected",
        reviewedByUserId: adminUserId,
        reviewNote: input.note ?? null,
        reviewedAt: new Date(),
      })
      .where(eq(passwordChangeRequests.id, requestId))
      .returning();

    if (!updated) {
      throw new Error("Password request rejection returned no row");
    }

    return updated;
  });

export {
  approvePasswordRequest,
  createStaff,
  deactivateStaff,
  listPasswordRequests,
  listStaff,
  reactivateStaff,
  rejectPasswordRequest,
  resetStaffPassword,
  updateStaff,
};