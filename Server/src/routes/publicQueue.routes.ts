import { Router } from "express";
import {
  getPublicTokenController,
  joinPublicQueueController,
} from "../controllers/publicQueue.controller.js";
import {
  publicQueueJoinRateLimiter,
  publicTokenStatusRateLimiter,
} from "../middleware/rateLimit.middleware.js";
import {
  validateBody,
  validateParams,
} from "../middleware/validate.middleware.js";
import {
  joinQueueSchema,
  publicIdParamsSchema,
} from "../validators/queue.validator.js";

const router = Router();

router.post(
  "/queues/:publicId/join",
  publicQueueJoinRateLimiter,
  validateParams(publicIdParamsSchema),
  validateBody(joinQueueSchema),
  joinPublicQueueController,
);
router.get(
  "/tokens/:publicId",
  publicTokenStatusRateLimiter,
  validateParams(publicIdParamsSchema),
  getPublicTokenController,
);

export default router;
