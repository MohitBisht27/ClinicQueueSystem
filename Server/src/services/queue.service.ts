import { and, asc, desc, eq } from "drizzle-orm";
import { db } from "../config/db.js";
import { doctors, queues } from "../drizzle/schema.js";
import { ApiError } from "../utils/ApiError.js";
import { todayInClinicTimezone } from "../utils/data.js";
import { isUniqueViolation } from "../utils/dbErrors.js";
import {
  canTransitionQueueStatus,
  type QueueStatus,
} from "../utils/queueRules.js";
import type {
  CreateQueueInput,
  CreateStaffTokenInput,
} from "../validators/queue.validator.js";
import { createToken, toStaffToken } from "./queueToken.service.js";

const toStaffQueue = (queue: typeof queues.$inferSelect) => ({
  id: queue.id,
  publicId: queue.publicId,
  doctorId: queue.doctorId,
  queueDate: queue.queueDate,
  status: queue.status,
  lastTokenNumber: queue.lastTokenNumber,
});

const createQueue = async (clinicId: number, input: CreateQueueInput) => {
  // The doctor must belong to the caller's clinic.
  const [doctor] = await db
    .select({ id: doctors.id })
    .from(doctors)
    .where(and(eq(doctors.id, input.doctorId), eq(doctors.clinicId, clinicId)))
    .limit(1);

  if (!doctor) {
    throw new ApiError(404, "Doctor not found");
  }

  try {
    const [queue] = await db
      .insert(queues)
      .values({
        clinicId,
        doctorId: doctor.id,
        queueDate: todayInClinicTimezone(),
      })
      .returning();

    if (!queue) {
      throw new Error("Queue insert returned no row");
    }

    return toStaffQueue(queue);
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new ApiError(409, "A queue already exists for this doctor today");
    }
    throw error;
  }
};

const listQueues = async (clinicId: number) =>
  db
    .select({
      id: queues.id,
      publicId: queues.publicId,
      doctorId: queues.doctorId,
      doctorName: doctors.name,
      specialization: doctors.specialization,
      queueDate: queues.queueDate,
      status: queues.status,
      lastTokenNumber: queues.lastTokenNumber,
    })
    .from(queues)
    .innerJoin(
      doctors,
      and(eq(doctors.id, queues.doctorId), eq(doctors.clinicId, clinicId)),
    )
    .where(eq(queues.clinicId, clinicId))
    .orderBy(desc(queues.queueDate), asc(queues.id));

const createQueueToken = async (
  clinicId: number,
  queueId: number,
  input: CreateStaffTokenInput,
) => {
  const [queue] = await db
    .select({ id: queues.id })
    .from(queues)
    .where(and(eq(queues.id, queueId), eq(queues.clinicId, clinicId)))
    .limit(1);

  if (!queue) {
    throw new ApiError(404, "Queue not found");
  }

  const token = await createToken({
    queueId: queue.id,
    patientName: input.patientName,
    patientPhone: input.patientPhone,
    source: input.source,
    isPriority: input.isPriority,
  });

  return toStaffToken(token);
};

const updateQueueStatus = async (
  clinicId: number,
  queueId: number,
  status: QueueStatus,
) =>
  db.transaction(async (tx) => {
    const [queue] = await tx
      .select()
      .from(queues)
      .where(and(eq(queues.id, queueId), eq(queues.clinicId, clinicId)))
      .limit(1)
      .for("update");

    if (!queue) {
      throw new ApiError(404, "Queue not found");
    }

    if (!canTransitionQueueStatus(queue.status, status)) {
      throw new ApiError(
        409,
        `Cannot change queue status from ${queue.status} to ${status}`,
      );
    }

    if (queue.status === status) {
      return toStaffQueue(queue);
    }

    const [updatedQueue] = await tx
      .update(queues)
      .set({ status })
      .where(and(eq(queues.id, queueId), eq(queues.clinicId, clinicId)))
      .returning();

    if (!updatedQueue) {
      throw new Error("Queue status update returned no row");
    }

    return toStaffQueue(updatedQueue);
  });

export {
  createQueue,
  createQueueToken,
  listQueues,
  toStaffQueue,
  updateQueueStatus,
};
