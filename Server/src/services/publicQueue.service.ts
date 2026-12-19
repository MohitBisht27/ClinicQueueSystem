import { and, asc, count, desc, eq } from "drizzle-orm";
import { db } from "../config/db.js";
import { clinics, doctors, queues, tokens } from "../drizzle/schema.js";
import { ApiError } from "../utils/ApiError.js";
import type { JoinQueueInput } from "../types/index.js";
import { createToken, toPublicToken } from "./queueToken.service.js";

const getPublicQueue = async (publicId: string) => {
  const [queue] = await db
    .select({
      id: queues.id,
      publicId: queues.publicId,
      queueDate: queues.queueDate,
      status: queues.status,
      clinicName: clinics.name,
      clinicAddress: clinics.address,
      doctorName: doctors.name,
      specialization: doctors.specialization,
    })
    .from(queues)
    .innerJoin(clinics, eq(clinics.id, queues.clinicId))
    .innerJoin(doctors, eq(doctors.id, queues.doctorId))
    .where(eq(queues.publicId, publicId))
    .limit(1);

  if (!queue) {
    throw new ApiError(404, "Queue not found");
  }

  const [waitingResult] = await db
    .select({ waitingCount: count() })
    .from(tokens)
    .where(and(eq(tokens.queueId, queue.id), eq(tokens.status, "waiting")));

  const [calledToken] = await db
    .select({ tokenNumber: tokens.tokenNumber })
    .from(tokens)
    .where(and(eq(tokens.queueId, queue.id), eq(tokens.status, "called")))
    .limit(1);

  return {
    publicId: queue.publicId,
    queueDate: queue.queueDate,
    status: queue.status,
    clinicName: queue.clinicName,
    clinicAddress: queue.clinicAddress,
    doctorName: queue.doctorName,
    specialization: queue.specialization,
    waitingCount: waitingResult?.waitingCount ?? 0,
    currentTokenNumber: calledToken?.tokenNumber ?? null,
  };
};

const joinPublicQueue = async (publicId: string, input: JoinQueueInput) => {
  const [queue] = await db
    .select({ id: queues.id })
    .from(queues)
    .where(eq(queues.publicId, publicId))
    .limit(1);

  if (!queue) {
    throw new ApiError(404, "Queue not found");
  }

  const token = await createToken({
    queueId: queue.id,
    patientName: input.patientName,
    patientPhone: input.patientPhone,
    patientEmail: input.patientEmail,
    source: "walk_in",
  });

  return toPublicToken(token);
};

const getPublicQueueDisplay = async (publicId: string) => {
  const [queue] = await db
    .select({
      id: queues.id,
      publicId: queues.publicId,
      queueDate: queues.queueDate,
      status: queues.status,
      clinicName: clinics.name,
      clinicAddress: clinics.address,
      doctorName: doctors.name,
      specialization: doctors.specialization,
    })
    .from(queues)
    .innerJoin(clinics, eq(clinics.id, queues.clinicId))
    .innerJoin(doctors, eq(doctors.id, queues.doctorId))
    .where(eq(queues.publicId, publicId))
    .limit(1);

  if (!queue) {
    throw new ApiError(404, "Queue not found");
  }

  const [waitingResult] = await db
    .select({ waitingCount: count() })
    .from(tokens)
    .where(and(eq(tokens.queueId, queue.id), eq(tokens.status, "waiting")));

  const [calledToken] = await db
    .select({
      tokenNumber: tokens.tokenNumber,
      isPriority: tokens.isPriority,
      calledAt: tokens.calledAt,
      notifiedAt: tokens.notifiedAt,
    })
    .from(tokens)
    .where(and(eq(tokens.queueId, queue.id), eq(tokens.status, "called")))
    .limit(1);

  const upNext = await db
    .select({
      tokenNumber: tokens.tokenNumber,
      isPriority: tokens.isPriority,
    })
    .from(tokens)
    .where(and(eq(tokens.queueId, queue.id), eq(tokens.status, "waiting")))
    .orderBy(desc(tokens.isPriority), asc(tokens.tokenNumber))
    .limit(6);

  return {
    queue: {
      publicId: queue.publicId,
      queueDate: queue.queueDate,
      status: queue.status,
      clinicName: queue.clinicName,
      clinicAddress: queue.clinicAddress,
      doctorName: queue.doctorName,
      specialization: queue.specialization,
      waitingCount: waitingResult?.waitingCount ?? 0,
    },
    nowServing: calledToken ?? null,
    upNext,
  };
};

export { getPublicQueue, getPublicQueueDisplay, joinPublicQueue };
