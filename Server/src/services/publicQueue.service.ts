import { eq } from "drizzle-orm";
import { db } from "../config/db.js";
import { queues } from "../drizzle/schema.js";
import { ApiError } from "../utils/ApiError.js";
import type { JoinQueueInput } from "../validators/queue.validator.js";
import { createToken, toPublicToken } from "./queueToken.service.js";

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
    source: "walk_in",
  });

  return toPublicToken(token);
};

export { joinPublicQueue };
