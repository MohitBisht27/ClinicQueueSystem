import { Router } from "express";
import {
  getPublicQueueController,
  getPublicQueueDisplayController,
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

router.get(
  "/queues/:publicId",
  publicTokenStatusRateLimiter,
  validateParams(publicIdParamsSchema),
  getPublicQueueController,
);
router.get(
  "/queues/:publicId/display",
  publicTokenStatusRateLimiter,
  validateParams(publicIdParamsSchema),
  getPublicQueueDisplayController,
);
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
