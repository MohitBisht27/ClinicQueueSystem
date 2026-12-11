import type { QueueStatus } from "../types/index.js";

const allowedQueueTransitions: Record<QueueStatus, readonly QueueStatus[]> = {
  open: ["paused", "closed"],
  paused: ["open", "closed"],
  closed: [],
};

const canTransitionQueueStatus = (
  current: QueueStatus,
  next: QueueStatus,
): boolean => current === next || allowedQueueTransitions[current].includes(next);

export { canTransitionQueueStatus };
