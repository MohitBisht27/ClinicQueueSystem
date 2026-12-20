import { and, asc, eq } from "drizzle-orm";
import { db } from "../config/db.js";
import { doctorSchedules, doctors } from "../drizzle/schema.js";
import type {
  AuthUser,
  DoctorScheduleEntry,
  UpdateDoctorScheduleItem,
} from "../types/index.js";
import { ApiError } from "../utils/ApiError.js";
import { recordAuditLog } from "./audit.service.js";

const listDoctors = async (clinicId: number) =>
  db.select().from(doctors).where(eq(doctors.clinicId, clinicId));

const listClinicSchedules = async (
  clinicId: number,
): Promise<DoctorScheduleEntry[]> =>
  db
    .select({
      id: doctorSchedules.id,
      clinicId: doctorSchedules.clinicId,
      doctorId: doctorSchedules.doctorId,
      dayOfWeek: doctorSchedules.dayOfWeek,
      startTime: doctorSchedules.startTime,
      endTime: doctorSchedules.endTime,
      isActive: doctorSchedules.isActive,
    })
    .from(doctorSchedules)
    .where(eq(doctorSchedules.clinicId, clinicId))
    .orderBy(asc(doctorSchedules.doctorId), asc(doctorSchedules.dayOfWeek));

const getDoctorSchedules = async (
  clinicId: number,
  doctorId: number,
): Promise<DoctorScheduleEntry[]> => {
  const [doctor] = await db
    .select({ id: doctors.id })
    .from(doctors)
    .where(and(eq(doctors.id, doctorId), eq(doctors.clinicId, clinicId)))
    .limit(1);

  if (!doctor) {
    throw new ApiError(404, "Doctor not found");
  }

  return db
    .select({
      id: doctorSchedules.id,
      clinicId: doctorSchedules.clinicId,
      doctorId: doctorSchedules.doctorId,
      dayOfWeek: doctorSchedules.dayOfWeek,
      startTime: doctorSchedules.startTime,
      endTime: doctorSchedules.endTime,
      isActive: doctorSchedules.isActive,
    })
    .from(doctorSchedules)
    .where(
      and(
        eq(doctorSchedules.clinicId, clinicId),
        eq(doctorSchedules.doctorId, doctorId),
      ),
    )
    .orderBy(asc(doctorSchedules.dayOfWeek));
};

const replaceDoctorSchedules = async (
  actor: AuthUser,
  doctorId: number,
  items: UpdateDoctorScheduleItem[],
): Promise<DoctorScheduleEntry[]> =>
  db.transaction(async (tx) => {
    const [doctor] = await tx
      .select({ id: doctors.id, name: doctors.name })
      .from(doctors)
      .where(and(eq(doctors.id, doctorId), eq(doctors.clinicId, actor.clinicId)))
      .limit(1)
      .for("update");

    if (!doctor) {
      throw new ApiError(404, "Doctor not found");
    }

    await tx
      .delete(doctorSchedules)
      .where(
        and(
          eq(doctorSchedules.clinicId, actor.clinicId),
          eq(doctorSchedules.doctorId, doctorId),
        ),
      );

    let inserted: DoctorScheduleEntry[] = [];
    if (items.length > 0) {
      const sorted = [...items].sort((a, b) => a.dayOfWeek - b.dayOfWeek);
      inserted = await tx
        .insert(doctorSchedules)
        .values(
          sorted.map((item) => ({
            clinicId: actor.clinicId,
            doctorId,
            dayOfWeek: item.dayOfWeek,
            startTime: item.startTime,
            endTime: item.endTime,
            isActive: item.isActive,
          })),
        )
        .returning({
          id: doctorSchedules.id,
          clinicId: doctorSchedules.clinicId,
          doctorId: doctorSchedules.doctorId,
          dayOfWeek: doctorSchedules.dayOfWeek,
          startTime: doctorSchedules.startTime,
          endTime: doctorSchedules.endTime,
          isActive: doctorSchedules.isActive,
        });
    }

    const activeDaysCount = inserted.filter((s) => s.isActive).length;
    await recordAuditLog(tx, {
      clinicId: actor.clinicId,
      actorUserId: actor.userId,
      actorRole: actor.role,
      category: "schedule",
      action: "schedule.updated",
      summary: `Updated duty schedule for ${doctor.name} (${activeDaysCount} active ${activeDaysCount === 1 ? "day" : "days"}/week)`,
      entityType: "doctor",
      entityId: doctor.id,
      metadata: {
        doctorId: doctor.id,
        activeDaysCount,
      },
    });

    return inserted;
  });

export {
  getDoctorSchedules,
  listClinicSchedules,
  listDoctors,
  replaceDoctorSchedules,
};
