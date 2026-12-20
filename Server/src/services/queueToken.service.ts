import { and, count, eq, inArray, lte, or, sql } from "drizzle-orm";
import { db } from "../config/db.js";
import { clinics, doctors, queues, tokens } from "../drizzle/schema.js";
import type { CreateTokenInput } from "../types/index.js";
import { ApiError } from "../utils/ApiError.js";
import { normalizePhone } from "../utils/phone.js";

type DbTransaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

const createTokenInTransaction = async (
  tx: DbTransaction,
  {
    queueId,
    patientName,
    patientPhone,
    patientEmail,
    source,
    isPriority,
  }: CreateTokenInput,
) => {
  const [queue] = await tx
    .select()
    .from(queues)
    .where(eq(queues.id, queueId))
    .limit(1)
    .for("update");

  if (!queue) {
    throw new ApiError(404, "Queue not found");
  }

  if (queue.status === "closed") {
    throw new ApiError(409, "This queue is closed");
  }

  if (queue.status === "paused") {
    throw new ApiError(409, "This queue is paused");
  }

  const normalizedPhone = normalizePhone(patientPhone);
  const activeTokens = await tx
    .select({ patientPhone: tokens.patientPhone })
    .from(tokens)
    .where(
      and(
        eq(tokens.queueId, queueId),
        inArray(tokens.status, ["waiting", "called"]),
      ),
    );

  if (
    activeTokens.some(
      (token) => normalizePhone(token.patientPhone) === normalizedPhone,
    )
  ) {
    throw new ApiError(
      409,
      "An active token already exists for this phone number in this queue",
    );
  }

  const [updatedQueue] = await tx
    .update(queues)
    .set({ lastTokenNumber: sql`${queues.lastTokenNumber} + 1` })
    .where(eq(queues.id, queueId))
    .returning({ tokenNumber: queues.lastTokenNumber });

  if (!updatedQueue) {
    throw new Error("Queue token counter update returned no row");
  }

  const [token] = await tx
    .insert(tokens)
    .values({
      queueId,
      tokenNumber: updatedQueue.tokenNumber,
      patientName,
      patientPhone: normalizedPhone,
      patientEmail: patientEmail ?? null,
      source,
      isPriority,
    })
    .returning();

  if (!token) {
    throw new Error("Token insert returned no row");
  }

  return token;
};

const createToken = async (input: CreateTokenInput) =>
  db.transaction((tx) => createTokenInTransaction(tx, input));

const toPublicToken = (token: typeof tokens.$inferSelect) => ({
  publicId: token.publicId,
  tokenNumber: token.tokenNumber,
  status: token.status,
  calledAt: token.calledAt,
  notifiedAt: token.notifiedAt,
  createdAt: token.createdAt,
});

const toStaffToken = (token: typeof tokens.$inferSelect) => ({
  publicId: token.publicId,
  tokenNumber: token.tokenNumber,
  patientName: token.patientName,
  patientPhone: token.patientPhone,
  patientEmail: token.patientEmail,
  status: token.status,
  source: token.source,
  isPriority: token.isPriority,
  notifiedAt: token.notifiedAt,
  calledAt: token.calledAt,
  completedAt: token.completedAt,
  createdAt: token.createdAt,
});

const getPublicToken = async (publicId: string) => {
  const [row] = await db
    .select({
      token: tokens,
      clinicName: clinics.name,
      doctorName: doctors.name,
      specialization: doctors.specialization,
      queueStatus: queues.status,
    })
    .from(tokens)
    .innerJoin(queues, eq(queues.id, tokens.queueId))
    .innerJoin(clinics, eq(clinics.id, queues.clinicId))
    .innerJoin(doctors, eq(doctors.id, queues.doctorId))
    .where(eq(tokens.publicId, publicId))
    .limit(1);

  if (!row) {
    throw new ApiError(404, "Token not found");
  }

  const { token, clinicName, doctorName, specialization, queueStatus } = row;

  let position: number | null = null;
  if (token.status === "called") {
    position = 0;
  } else if (token.status === "waiting") {
    const waitingAheadCondition = token.isPriority
      ? and(
          eq(tokens.queueId, token.queueId),
          eq(tokens.status, "waiting"),
          eq(tokens.isPriority, true),
          lte(tokens.tokenNumber, token.tokenNumber),
        )
      : and(
          eq(tokens.queueId, token.queueId),
          eq(tokens.status, "waiting"),
          or(
            eq(tokens.isPriority, true),
            lte(tokens.tokenNumber, token.tokenNumber),
          ),
        );

    const [result] = await db
      .select({ position: count() })
      .from(tokens)
      .where(waitingAheadCondition);
    position = result?.position ?? 0;
  }

  return {
    ...toPublicToken(token),
    position,
    clinicName,
    doctorName,
    specialization,
    queueStatus,
  };
};

export {
  createToken,
  createTokenInTransaction,
  getPublicToken,
  toPublicToken,
  toStaffToken,
};
