import { and, count, eq, inArray, lte, sql } from "drizzle-orm";
import { db } from "../config/db.js";
import { queues, tokenSourceEnum, tokens } from "../drizzle/schema.js";
import { ApiError } from "../utils/ApiError.js";
import { normalizePhone } from "../utils/phone.js";

type TokenSource = (typeof tokenSourceEnum.enumValues)[number];

type CreateTokenInput = {
  queueId: number;
  patientName: string;
  patientPhone: string;
  source?: TokenSource;
  isPriority?: boolean;
};

const createToken = async ({
  queueId,
  patientName,
  patientPhone,
  source,
  isPriority,
}: CreateTokenInput) =>
  db.transaction(async (tx) => {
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
        source,
        isPriority,
      })
      .returning();

    if (!token) {
      throw new Error("Token insert returned no row");
    }

    return token;
  });

const toPublicToken = (token: typeof tokens.$inferSelect) => ({
  publicId: token.publicId,
  tokenNumber: token.tokenNumber,
  status: token.status,
  createdAt: token.createdAt,
});

const toStaffToken = (token: typeof tokens.$inferSelect) => ({
  publicId: token.publicId,
  tokenNumber: token.tokenNumber,
  patientName: token.patientName,
  patientPhone: token.patientPhone,
  status: token.status,
  source: token.source,
  isPriority: token.isPriority,
  notifiedAt: token.notifiedAt,
  calledAt: token.calledAt,
  completedAt: token.completedAt,
  createdAt: token.createdAt,
});

const getPublicToken = async (publicId: string) => {
  const [token] = await db
    .select()
    .from(tokens)
    .where(eq(tokens.publicId, publicId))
    .limit(1);

  if (!token) {
    throw new ApiError(404, "Token not found");
  }

  let position: number | null = null;
  if (token.status === "called") {
    position = 0;
  } else if (token.status === "waiting") {
    const [result] = await db
      .select({ position: count() })
      .from(tokens)
      .where(
        and(
          eq(tokens.queueId, token.queueId),
          eq(tokens.status, "waiting"),
          lte(tokens.tokenNumber, token.tokenNumber),
        ),
      );
    position = result?.position ?? 0;
  }

  return { ...toPublicToken(token), position };
};

export { createToken, getPublicToken, toPublicToken, toStaffToken };
