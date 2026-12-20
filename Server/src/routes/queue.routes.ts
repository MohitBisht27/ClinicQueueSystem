import { Router } from "express";
import {
  cancelQueueTokenController,
  callNextTokenController,
  cleanupStaleQueuesController,
  completeQueueTokenController,
  createQueueController,
  createQueueTokenController,
  listQueuesController,
  listQueueTokensController,
  markQueueTokenNoShowController,
  markQueueTokenNotifiedController,
  skipQueueTokenController,
  updateQueueStatusController,
} from "../controllers/queue.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";
import { requireRole } from "../middleware/role.middleware.js";
import {
  validateBody,
  validateParams,
} from "../middleware/validate.middleware.js";
import {
  createQueueSchema,
  createStaffTokenSchema,
  queueIdParamsSchema,
  queueTokenPublicIdParamsSchema,
  updateQueueStatusSchema,
} from "../validators/queue.validator.js";

const router = Router();

router.post(
  "/",
  requireAuth,
  requireRole("admin", "receptionist"),
  validateBody(createQueueSchema),
  createQueueController,
);
router.get("/", requireAuth, listQueuesController);
router.post(
  "/cleanup-stale",
  requireAuth,
  requireRole("admin", "receptionist"),
  cleanupStaleQueuesController,
);
router.get(
  "/:id/tokens",
  requireAuth,
  validateParams(queueIdParamsSchema),
  listQueueTokensController,
);
router.post(
  "/:id/tokens",
  requireAuth,
  requireRole("admin", "receptionist"),
  validateParams(queueIdParamsSchema),
  validateBody(createStaffTokenSchema),
  createQueueTokenController,
);
router.patch(
  "/:id/status",
  requireAuth,
  requireRole("admin", "receptionist"),
  validateParams(queueIdParamsSchema),
  validateBody(updateQueueStatusSchema),
  updateQueueStatusController,
);
router.post(
  "/:id/next",
  requireAuth,
  requireRole("doctor"),
  validateParams(queueIdParamsSchema),
  callNextTokenController,
);
router.patch(
  "/:id/tokens/:tokenPublicId/skip",
  requireAuth,
  requireRole("doctor"),
  validateParams(queueTokenPublicIdParamsSchema),
  skipQueueTokenController,
);
router.patch(
  "/:id/tokens/:tokenPublicId/complete",
  requireAuth,
  requireRole("doctor"),
  validateParams(queueTokenPublicIdParamsSchema),
  completeQueueTokenController,
);
router.patch(
  "/:id/tokens/:tokenPublicId/cancel",
  requireAuth,
  requireRole("admin", "doctor", "receptionist"),
  validateParams(queueTokenPublicIdParamsSchema),
  cancelQueueTokenController,
);
router.patch(
  "/:id/tokens/:tokenPublicId/no-show",
  requireAuth,
  requireRole("doctor"),
  validateParams(queueTokenPublicIdParamsSchema),
  markQueueTokenNoShowController,
);
router.patch(
  "/:id/tokens/:tokenPublicId/notified",
  requireAuth,
  requireRole("doctor"),
  validateParams(queueTokenPublicIdParamsSchema),
  markQueueTokenNotifiedController,
);

export default router;
