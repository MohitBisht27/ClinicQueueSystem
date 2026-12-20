import { Router } from "express";
import {
  getPublicQueueController,
  getPublicQueueDisplayController,
  getPublicTokenController,
  joinPublicQueueController,
} from "../controllers/publicQueue.controller.js";
import {
  createPublicVisitRequestController,
  getPublicClinicCheckInController,
  getPublicVisitRequestStatusController,
} from "../controllers/visitRequest.controller.js";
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
import { createPublicVisitRequestSchema } from "../validators/visitRequest.validator.js";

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
router.get(
  "/clinics/:publicId",
  publicTokenStatusRateLimiter,
  validateParams(publicIdParamsSchema),
  getPublicClinicCheckInController,
);
router.post(
  "/clinics/:publicId/visit-requests",
  publicQueueJoinRateLimiter,
  validateParams(publicIdParamsSchema),
  validateBody(createPublicVisitRequestSchema),
  createPublicVisitRequestController,
);
router.get(
  "/visit-requests/:publicId",
  publicTokenStatusRateLimiter,
  validateParams(publicIdParamsSchema),
  getPublicVisitRequestStatusController,
);

export default router;
