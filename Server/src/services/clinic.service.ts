import { and, asc, eq } from "drizzle-orm";
import { db } from "../config/db.js";
import { clinics, doctors, users } from "../drizzle/schema.js";
import type { UpdateClinicInput } from "../types/index.js";
import { ApiError } from "../utils/ApiError.js";
import { publicUser } from "../utils/publicUser.js";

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

const updateClinic = async (clinicId: number, input: UpdateClinicInput) => {
  const [updatedClinic] = await db
    .update(clinics)
    .set({
      name: input.name,
      address: input.address,
      phone: input.phone,
    })
    .where(eq(clinics.id, clinicId))
    .returning();

  if (!updatedClinic) {
    throw new ApiError(404, "Clinic not found");
  }

  return updatedClinic;
};

export { getClinic, getClinicStaffDirectory, updateClinic };
