import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { db } from "../config/db.js";
import { doctors, queues, tokens } from "../drizzle/schema.js";
import { ApiError } from "../utils/ApiError.js";
import type { AuthUser } from "../types/express.d.js";
import { toStaffToken } from "./queueToken.service.js";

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

const callNextToken = async (actor: AuthUser, queueId: number) =>
  db.transaction(async (tx) => {
    const [queue] = await tx
      .select()
      .from(queues)
      .where(queueAccessCondition(actor, queueId))
      .limit(1)
      .for("update");

    if (!queue) {
      throw new ApiError(404, "Queue not found");
    }

    if (queue.status !== "open") {
      throw new ApiError(409, "Queue is not open");
    }

    const [activeToken] = await tx
      .select({ id: tokens.id })
      .from(tokens)
      .where(and(eq(tokens.queueId, queueId), eq(tokens.status, "called")))
      .limit(1);

    if (activeToken) {
      throw new ApiError(409, "Complete or skip the called token first");
    }

    const [nextToken] = await tx
      .select()
      .from(tokens)
      .where(and(eq(tokens.queueId, queueId), eq(tokens.status, "waiting")))
      .orderBy(desc(tokens.isPriority), asc(tokens.tokenNumber))
      .limit(1)
      .for("update");

    if (!nextToken) {
      throw new ApiError(404, "No waiting tokens in this queue");
    }

    const [calledToken] = await tx
      .update(tokens)
      .set({ status: "called", calledAt: new Date() })
      .where(eq(tokens.id, nextToken.id))
      .returning();

    if (!calledToken) {
      throw new Error("Token status update returned no row");
    }

    return toStaffToken(calledToken);
  });

const transitionQueueToken = async (
  actor: AuthUser,
  queueId: number,
  tokenPublicId: string,
  status: "skipped" | "done" | "cancelled" | "no_show",
) =>
  db.transaction(async (tx) => {
    const [queue] = await tx
      .select({ id: queues.id })
      .from(queues)
      .where(queueAccessCondition(actor, queueId))
      .limit(1)
      .for("update");

    if (!queue) {
      throw new ApiError(404, "Queue not found");
    }

    const [token] = await tx
      .select()
      .from(tokens)
      .where(
        and(
          eq(tokens.publicId, tokenPublicId),
          eq(tokens.queueId, queueId),
        ),
      )
      .limit(1)
      .for("update");

    if (!token) {
      throw new ApiError(404, "Token not found in this queue");
    }

    const allowedStatus =
      status === "cancelled"
        ? token.status === "waiting" || token.status === "called"
        : token.status === "called";

    if (!allowedStatus) {
      throw new ApiError(
        409,
        status === "cancelled"
          ? "Only a waiting or called token can be cancelled"
          : "Only a called token can be transitioned to this status",
      );
    }

    const [updatedToken] = await tx
      .update(tokens)
      .set(
        status === "done"
          ? { status, completedAt: new Date() }
          : { status },
      )
      .where(
        and(
          eq(tokens.publicId, tokenPublicId),
          eq(tokens.queueId, queueId),
          eq(tokens.status, token.status),
        ),
      )
      .returning();

    if (!updatedToken) {
      throw new Error("Token status update returned no row");
    }

    return toStaffToken(updatedToken);
  });

const skipQueueToken = (
  actor: AuthUser,
  queueId: number,
  tokenPublicId: string,
) => transitionQueueToken(actor, queueId, tokenPublicId, "skipped");

const completeQueueToken = (
  actor: AuthUser,
  queueId: number,
  tokenPublicId: string,
) => transitionQueueToken(actor, queueId, tokenPublicId, "done");

const cancelQueueToken = (
  actor: AuthUser,
  queueId: number,
  tokenPublicId: string,
) => transitionQueueToken(actor, queueId, tokenPublicId, "cancelled");

const markQueueTokenNotified = async (
  actor: AuthUser,
  queueId: number,
  tokenPublicId: string,
) =>
  db.transaction(async (tx) => {
    const [queue] = await tx
      .select({ id: queues.id })
      .from(queues)
      .where(queueAccessCondition(actor, queueId))
      .limit(1)
      .for("update");

    if (!queue) {
      throw new ApiError(404, "Queue not found");
    }

    const [token] = await tx
      .select()
      .from(tokens)
      .where(
        and(
          eq(tokens.publicId, tokenPublicId),
          eq(tokens.queueId, queueId),
        ),
      )
      .limit(1)
      .for("update");

    if (!token) {
      throw new ApiError(404, "Token not found in this queue");
    }

    if (token.status !== "called") {
      throw new ApiError(409, "Only a called token can be marked notified");
    }

    if (token.notifiedAt) {
      return toStaffToken(token);
    }

    const [updatedToken] = await tx
      .update(tokens)
      .set({ notifiedAt: new Date() })
      .where(eq(tokens.id, token.id))
      .returning();

    if (!updatedToken) {
      throw new Error("Token notification update returned no row");
    }

    return toStaffToken(updatedToken);
  });

const markQueueTokenNoShow = (
  actor: AuthUser,
  queueId: number,
  tokenPublicId: string,
) => transitionQueueToken(actor, queueId, tokenPublicId, "no_show");

export {
  cancelQueueToken,
  callNextToken,
  completeQueueToken,
  markQueueTokenNoShow,
  markQueueTokenNotified,
  skipQueueToken,
};
