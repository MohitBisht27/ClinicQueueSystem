import { Router } from "express";
import {
  approvePasswordRequestController,
  createStaffController,
  deactivateStaffController,
  listPasswordRequestsController,
  listStaffController,
  reactivateStaffController,
  rejectPasswordRequestController,
  resetStaffPasswordController,
  updateStaffController,
} from "../controllers/staff.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";
import { requireRole } from "../middleware/role.middleware.js";
import {
  validateBody,
  validateParams,
} from "../middleware/validate.middleware.js";
import {
  resetStaffPasswordSchema,
  reviewPasswordRequestSchema,
  staffIdParamsSchema,
  staffSchema,
  updateStaffSchema,
} from "../validators/staff.validator.js";

const router = Router();

router.post(
  "/staff",
  requireAuth,
  requireRole("admin"),
  validateBody(staffSchema),
  createStaffController,
);
router.get("/staff", requireAuth, requireRole("admin"), listStaffController);
router.get(
  "/staff/password-requests",
  requireAuth,
  requireRole("admin"),
  listPasswordRequestsController,
);
router.patch(
  "/staff/password-requests/:id/approve",
  requireAuth,
  requireRole("admin"),
  validateParams(staffIdParamsSchema),
  validateBody(reviewPasswordRequestSchema),
  approvePasswordRequestController,
);
router.patch(
  "/staff/password-requests/:id/reject",
  requireAuth,
  requireRole("admin"),
  validateParams(staffIdParamsSchema),
  validateBody(reviewPasswordRequestSchema),
  rejectPasswordRequestController,
);
router.patch(
  "/staff/:id",
  requireAuth,
  requireRole("admin"),
  validateParams(staffIdParamsSchema),
  validateBody(updateStaffSchema),
  updateStaffController,
);
router.patch(
  "/staff/:id/deactivate",
  requireAuth,
  requireRole("admin"),
  validateParams(staffIdParamsSchema),
  deactivateStaffController,
);
router.patch(
  "/staff/:id/reactivate",
  requireAuth,
  requireRole("admin"),
  validateParams(staffIdParamsSchema),
  reactivateStaffController,
);
router.patch(
  "/staff/:id/reset-password",
  requireAuth,
  requireRole("admin"),
  validateParams(staffIdParamsSchema),
  validateBody(resetStaffPasswordSchema),
  resetStaffPasswordController,
);

export default router;
