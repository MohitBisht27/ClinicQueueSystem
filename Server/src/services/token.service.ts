import { eq, sql } from "drizzle-orm";
import { db } from "../config/db.js";
import { queues, tokenSourceEnum, tokens } from "../drizzle/schema.js";
import { ApiError } from "../utils/ApiError.js";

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
      .update(queues)
      .set({ lastTokenNumber: sql`${queues.lastTokenNumber} + 1` })
      .where(eq(queues.id, queueId))
      .returning({ tokenNumber: queues.lastTokenNumber });

    if (!queue) {
      throw new ApiError(404, "Queue not found");
    }

    const [token] = await tx
      .insert(tokens)
      .values({
        queueId,
        tokenNumber: queue.tokenNumber,
        patientName,
        patientPhone,
        source,
        isPriority,
      })
      .returning();

    return token;
  });

export { createToken };
