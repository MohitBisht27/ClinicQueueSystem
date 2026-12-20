import { and, asc, desc, eq, inArray, lt } from "drizzle-orm";
import { db } from "../config/db.js";
import { doctors, queues, tokens } from "../drizzle/schema.js";
import type {
  AuthUser,
  CreateQueueInput,
  CreateStaffTokenInput,
  QueueStatus,
} from "../types/index.js";
import { ApiError } from "../utils/ApiError.js";
import { todayInClinicTimezone } from "../utils/data.js";
import { isUniqueViolation } from "../utils/dbErrors.js";
import { canTransitionQueueStatus } from "../utils/queueRules.js";
import { recordAuditLog } from "./audit.service.js";
import { createToken, toStaffToken } from "./queueToken.service.js";

const queueAccessCondition = (actor: AuthUser, queueId: number) => {
  const clinicConditions = [
    eq(queues.id, queueId),
    eq(queues.clinicId, actor.clinicId),
  ];

  if (actor.role === "doctor") {
    const doctorIds = db
      .select({ id: doctors.id })
      .from(doctors)
      .where(
        and(
          eq(doctors.userId, actor.userId),
          eq(doctors.clinicId, actor.clinicId),
        ),
      );

    return and(...clinicConditions, inArray(queues.doctorId, doctorIds));
  }

  return and(...clinicConditions);
};

const toStaffQueue = (queue: typeof queues.$inferSelect) => ({
  id: queue.id,
  publicId: queue.publicId,
  doctorId: queue.doctorId,
  queueDate: queue.queueDate,
  status: queue.status,
  lastTokenNumber: queue.lastTokenNumber,
});

const createQueue = async (actor: AuthUser, input: CreateQueueInput) => {
  // The doctor must belong to the caller's clinic.
  const [doctor] = await db
    .select({ id: doctors.id, name: doctors.name })
    .from(doctors)
    .where(
      and(
        eq(doctors.id, input.doctorId),
        eq(doctors.clinicId, actor.clinicId),
      ),
    )
    .limit(1);

  if (!doctor) {
    throw new ApiError(404, "Doctor not found");
  }

  try {
    const queue = await db.transaction(async (tx) => {
      const [insertedQueue] = await tx
        .insert(queues)
        .values({
          clinicId: actor.clinicId,
          doctorId: doctor.id,
          queueDate: todayInClinicTimezone(),
        })
        .returning();

      if (!insertedQueue) {
        throw new Error("Queue insert returned no row");
      }

      await recordAuditLog(tx, {
        clinicId: actor.clinicId,
        actorUserId: actor.userId,
        actorRole: actor.role,
        category: "queue",
        action: "queue.opened",
        summary: `Opened ${insertedQueue.queueDate} queue for ${doctor.name}`,
        entityType: "queue",
        entityId: insertedQueue.id,
        metadata: {
          queueId: insertedQueue.id,
          doctorId: doctor.id,
          queueDate: insertedQueue.queueDate,
        },
      });

      return insertedQueue;
    });

    return toStaffQueue(queue);
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new ApiError(409, "A queue already exists for this doctor today");
    }
    throw error;
  }
};

const listQueues = async (actor: AuthUser) => {
  const conditions = [eq(queues.clinicId, actor.clinicId)];

  if (actor.role === "doctor") {
    const doctorIds = db
      .select({ id: doctors.id })
      .from(doctors)
      .where(
        and(
          eq(doctors.userId, actor.userId),
          eq(doctors.clinicId, actor.clinicId),
        ),
      );
    conditions.push(inArray(queues.doctorId, doctorIds));
  }

  return db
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
      and(eq(doctors.id, queues.doctorId), eq(doctors.clinicId, actor.clinicId)),
    )
    .where(and(...conditions))
    .orderBy(desc(queues.queueDate), asc(queues.id));
};

const createQueueToken = async (
  actor: AuthUser,
  queueId: number,
  input: CreateStaffTokenInput,
) => {
  const [queue] = await db
    .select({ id: queues.id })
    .from(queues)
    .where(and(eq(queues.id, queueId), eq(queues.clinicId, actor.clinicId)))
    .limit(1);

  if (!queue) {
    throw new ApiError(404, "Queue not found");
  }

  const token = await createToken({
    queueId: queue.id,
    patientName: input.patientName,
    patientPhone: input.patientPhone,
    patientEmail: input.patientEmail,
    source: input.source,
    isPriority: input.isPriority,
  });

  await recordAuditLog(db, {
    clinicId: actor.clinicId,
    actorUserId: actor.userId,
    actorRole: actor.role,
    category: "token",
    action: "token.created",
    summary: `Issued token #${token.tokenNumber} (${token.source}) in queue #${queue.id}`,
    entityType: "token",
    entityId: token.publicId,
    metadata: {
      queueId: queue.id,
      tokenNumber: token.tokenNumber,
      source: token.source,
      isPriority: token.isPriority,
    },
  });

  return toStaffToken(token);
};

const updateQueueStatus = async (
  actor: AuthUser,
  queueId: number,
  status: QueueStatus,
) =>
  db.transaction(async (tx) => {
    const [queue] = await tx
      .select()
      .from(queues)
      .where(and(eq(queues.id, queueId), eq(queues.clinicId, actor.clinicId)))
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
      .where(and(eq(queues.id, queueId), eq(queues.clinicId, actor.clinicId)))
      .returning();

    if (!updatedQueue) {
      throw new Error("Queue status update returned no row");
    }

    await recordAuditLog(tx, {
      clinicId: actor.clinicId,
      actorUserId: actor.userId,
      actorRole: actor.role,
      category: "queue",
      action: "queue.status_changed",
      summary: `Changed queue #${updatedQueue.id} status from ${queue.status} to ${updatedQueue.status}`,
      entityType: "queue",
      entityId: updatedQueue.id,
      metadata: {
        queueId: updatedQueue.id,
        previousStatus: queue.status,
        nextStatus: updatedQueue.status,
      },
    });

    return toStaffQueue(updatedQueue);
  });

const listQueueTokens = async (actor: AuthUser, queueId: number) => {
  const [queue] = await db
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
      and(eq(doctors.id, queues.doctorId), eq(doctors.clinicId, actor.clinicId)),
    )
    .where(queueAccessCondition(actor, queueId))
    .limit(1);

  if (!queue) {
    throw new ApiError(404, "Queue not found");
  }

  const queueTokens = await db
    .select()
    .from(tokens)
    .where(eq(tokens.queueId, queue.id))
    .orderBy(desc(tokens.isPriority), asc(tokens.tokenNumber));

  return {
    queue,
    tokens: queueTokens.map(toStaffToken),
  };
};

const closeStaleQueues = async (clinicId?: number, actor?: AuthUser) =>
  db.transaction(async (tx) => {
    const todayDate = todayInClinicTimezone();
    const conditions = [
      lt(queues.queueDate, todayDate),
      inArray(queues.status, ["open", "paused"]),
    ];
    if (clinicId !== undefined) {
      conditions.push(eq(queues.clinicId, clinicId));
    }

    const staleQueues = await tx
      .select({
        id: queues.id,
        clinicId: queues.clinicId,
      })
      .from(queues)
      .where(and(...conditions))
      .for("update");

    if (staleQueues.length === 0) {
      return {
        closedQueuesCount: 0,
        cancelledTokensCount: 0,
        closedQueueIds: [] as number[],
      };
    }

    const staleQueueIds = staleQueues.map((q) => q.id);

    await tx
      .update(queues)
      .set({ status: "closed" })
      .where(inArray(queues.id, staleQueueIds));

    const cancelledTokens = await tx
      .update(tokens)
      .set({ status: "cancelled" })
      .where(
        and(
          inArray(tokens.queueId, staleQueueIds),
          inArray(tokens.status, ["waiting", "called"]),
        ),
      )
      .returning({ id: tokens.id, queueId: tokens.queueId });

    const countsByClinic = new Map<
      number,
      { queueIds: number[]; cancelledTokensCount: number }
    >();
    const queueClinicMap = new Map(staleQueues.map((q) => [q.id, q.clinicId]));

    for (const q of staleQueues) {
      const existing = countsByClinic.get(q.clinicId) ?? {
        queueIds: [],
        cancelledTokensCount: 0,
      };
      existing.queueIds.push(q.id);
      countsByClinic.set(q.clinicId, existing);
    }

    for (const tok of cancelledTokens) {
      const cId = queueClinicMap.get(tok.queueId);
      if (cId !== undefined) {
        const entry = countsByClinic.get(cId);
        if (entry) {
          entry.cancelledTokensCount += 1;
        }
      }
    }

    for (const [targetClinicId, stats] of countsByClinic.entries()) {
      await recordAuditLog(tx, {
        clinicId: targetClinicId,
        actorUserId: actor?.userId ?? null,
        actorName: actor ? undefined : "System Auto-Cleanup",
        actorRole: actor?.role ?? null,
        category: "queue",
        action: "queue.stale_cleanup",
        summary: `Closed ${stats.queueIds.length} stale previous-day ${stats.queueIds.length === 1 ? "queue" : "queues"} (${stats.cancelledTokensCount} leftover tokens cancelled)`,
        entityType: "queue",
        entityId: stats.queueIds.join(","),
        metadata: {
          closedQueuesCount: stats.queueIds.length,
          cancelledTokensCount: stats.cancelledTokensCount,
          automated: !actor,
        },
      });
    }

    return {
      closedQueuesCount: staleQueues.length,
      cancelledTokensCount: cancelledTokens.length,
      closedQueueIds: staleQueueIds,
    };
  });

const cleanupClinicStaleQueues = (actor: AuthUser) =>
  closeStaleQueues(actor.clinicId, actor);

const cleanupAllStaleQueues = () => closeStaleQueues();

export {
  cleanupAllStaleQueues,
  cleanupClinicStaleQueues,
  createQueue,
  createQueueToken,
  listQueues,
  listQueueTokens,
  queueAccessCondition,
  toStaffQueue,
  updateQueueStatus,
};
