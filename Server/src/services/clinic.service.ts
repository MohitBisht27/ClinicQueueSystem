import { and, asc, eq } from "drizzle-orm";
import { db } from "../config/db.js";
import { clinics, doctors, users } from "../drizzle/schema.js";
import type { AuthUser, UpdateClinicInput } from "../types/index.js";
import { ApiError } from "../utils/ApiError.js";
import { publicUser } from "../utils/publicUser.js";
import { recordAuditLog } from "./audit.service.js";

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

const getClinicStaffDirectory = async (clinicId: number) => {
  const rows = await db
    .select({
      user: users,
      doctorId: doctors.id,
      specialization: doctors.specialization,
    })
    .from(users)
    .leftJoin(
      doctors,
      and(eq(doctors.userId, users.id), eq(doctors.clinicId, clinicId)),
    )
    .where(eq(users.clinicId, clinicId))
    .orderBy(asc(users.id));

  const admins: ReturnType<typeof publicUser>[] = [];
  const receptionists: ReturnType<typeof publicUser>[] = [];
  const doctorMembers: Array<
    ReturnType<typeof publicUser> & {
      doctorId: number | null;
      specialization: string | null;
    }
  > = [];

  for (const row of rows) {
    const safeUser = publicUser(row.user);
    if (safeUser.role === "admin") {
      admins.push(safeUser);
    } else if (safeUser.role === "receptionist") {
      receptionists.push(safeUser);
    } else {
      doctorMembers.push({
        ...safeUser,
        doctorId: row.doctorId ?? null,
        specialization: row.specialization ?? null,
      });
    }
  }

  return {
    counts: {
      total: rows.length,
      admins: admins.length,
      receptionists: receptionists.length,
      doctors: doctorMembers.length,
    },
    admins,
    receptionists,
    doctors: doctorMembers,
  };
};

const updateClinic = async (actor: AuthUser, input: UpdateClinicInput) =>
  db.transaction(async (tx) => {
    const [updatedClinic] = await tx
      .update(clinics)
      .set({
        name: input.name,
        address: input.address,
        phone: input.phone,
      })
      .where(eq(clinics.id, actor.clinicId))
      .returning();

    if (!updatedClinic) {
      throw new ApiError(404, "Clinic not found");
    }

    await recordAuditLog(tx, {
      clinicId: actor.clinicId,
      actorUserId: actor.userId,
      actorRole: actor.role,
      category: "clinic",
      action: "clinic.updated",
      summary: `Updated clinic details (${updatedClinic.name})`,
      entityType: "clinic",
      entityId: updatedClinic.id,
      metadata: { name: updatedClinic.name },
    });

    return updatedClinic;
  });

export { getClinic, getClinicStaffDirectory, updateClinic };
