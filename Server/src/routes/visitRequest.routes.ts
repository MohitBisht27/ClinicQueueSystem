import { Router } from "express";
import {
  assignVisitRequestController,
  cancelVisitRequestController,
  listClinicVisitRequestsController,
} from "../controllers/visitRequest.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";
import { requireRole } from "../middleware/role.middleware.js";
import {
  validateBody,
  validateParams,
} from "../middleware/validate.middleware.js";
import {
  assignVisitRequestSchema,
  visitRequestIdParamsSchema,
} from "../validators/visitRequest.validator.js";

const router = Router();

router.get(
  "/",
  requireAuth,
  requireRole("admin", "receptionist"),
  listClinicVisitRequestsController,
);
router.post(
  "/:id/assign",
  requireAuth,
  requireRole("admin", "receptionist"),
  validateParams(visitRequestIdParamsSchema),
  validateBody(assignVisitRequestSchema),
  assignVisitRequestController,
);
router.patch(
  "/:id/cancel",
  requireAuth,
  requireRole("admin", "receptionist"),
  validateParams(visitRequestIdParamsSchema),
  cancelVisitRequestController,
);

export default router;
