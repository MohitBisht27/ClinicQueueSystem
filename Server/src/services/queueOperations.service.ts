import { and, asc, desc, eq } from "drizzle-orm";
import { db } from "../config/db.js";
import { env } from "../config/env.js";
import { clinics, doctors, queues, tokens } from "../drizzle/schema.js";
import { ApiError } from "../utils/ApiError.js";
import { sendPatientTurnEmail } from "../utils/mailer.js";
import type { AuthUser, TokenStatus } from "../types/index.js";
import { recordAuditLog } from "./audit.service.js";
import { queueAccessCondition } from "./queue.service.js";
import { toStaffToken } from "./queueToken.service.js";

const TOKEN_TRANSITION_AUDIT_ACTIONS: Record<
  Exclude<TokenStatus, "waiting" | "called">,
  { action: string; verb: string }
> = {
  done: { action: "token.completed", verb: "Completed" },
  skipped: { action: "token.skipped", verb: "Skipped" },
  cancelled: { action: "token.cancelled", verb: "Cancelled" },
  no_show: { action: "token.no_show", verb: "Marked no-show for" },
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

    await recordAuditLog(tx, {
      clinicId: actor.clinicId,
      actorUserId: actor.userId,
      actorRole: actor.role,
      category: "token",
      action: "token.called",
      summary: `Called token #${calledToken.tokenNumber} in queue #${queueId}`,
      entityType: "token",
      entityId: calledToken.publicId,
      metadata: {
        queueId,
        tokenNumber: calledToken.tokenNumber,
      },
    });

    return toStaffToken(calledToken);
  });

const transitionQueueToken = async (
  actor: AuthUser,
  queueId: number,
  tokenPublicId: string,
  status: Exclude<TokenStatus, "waiting" | "called">,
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

    const auditMeta = TOKEN_TRANSITION_AUDIT_ACTIONS[status];
    await recordAuditLog(tx, {
      clinicId: actor.clinicId,
      actorUserId: actor.userId,
      actorRole: actor.role,
      category: "token",
      action: auditMeta.action,
      summary: `${auditMeta.verb} token #${updatedToken.tokenNumber} in queue #${queueId}`,
      entityType: "token",
      entityId: updatedToken.publicId,
      metadata: {
        queueId,
        tokenNumber: updatedToken.tokenNumber,
        previousStatus: token.status,
        nextStatus: status,
      },
    });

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
) => {
  const txResult = await db.transaction(async (tx) => {
    const [queue] = await tx
      .select({
        id: queues.id,
        clinicName: clinics.name,
        doctorName: doctors.name,
      })
      .from(queues)
      .innerJoin(clinics, eq(clinics.id, queues.clinicId))
      .innerJoin(doctors, eq(doctors.id, queues.doctorId))
      .where(queueAccessCondition(actor, queueId))
      .limit(1)
      .for("update", { of: queues });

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
      return {
        token,
        clinicName: queue.clinicName,
        doctorName: queue.doctorName,
        newlyNotified: false,
      };
    }

    const [updatedToken] = await tx
      .update(tokens)
      .set({ notifiedAt: new Date() })
      .where(eq(tokens.id, token.id))
      .returning();

    if (!updatedToken) {
      throw new Error("Token notification update returned no row");
    }

    await recordAuditLog(tx, {
      clinicId: actor.clinicId,
      actorUserId: actor.userId,
      actorRole: actor.role,
      category: "token",
      action: "token.notified",
      summary: `Notified token #${updatedToken.tokenNumber} in queue #${queueId}`,
      entityType: "token",
      entityId: updatedToken.publicId,
      metadata: {
        queueId,
        tokenNumber: updatedToken.tokenNumber,
      },
    });

    return {
      token: updatedToken,
      clinicName: queue.clinicName,
      doctorName: queue.doctorName,
      newlyNotified: true,
    };
  });

  let delivery: {
    channel: "email" | "none";
    delivered: boolean;
    reason?: string;
  };

  if (!txResult.newlyNotified) {
    delivery = {
      channel: "none",
      delivered: false,
      reason: "Already notified earlier",
    };
  } else if (!txResult.token.patientEmail) {
    delivery = {
      channel: "none",
      delivered: false,
      reason: "No patient email provided",
    };
  } else {
    delivery = await sendPatientTurnEmail({
      toEmail: txResult.token.patientEmail,
      clinicName: txResult.clinicName,
      doctorName: txResult.doctorName,
      tokenNumber: txResult.token.tokenNumber,
      trackerUrl: `${env.CLIENT_URL}/t/${txResult.token.publicId}`,
    });
  }

  return {
    token: toStaffToken(txResult.token),
    delivery,
  };
};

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
