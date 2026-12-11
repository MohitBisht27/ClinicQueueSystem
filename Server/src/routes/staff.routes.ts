import { Router } from "express";
import {
  createStaffController,
  deactivateStaffController,
  listStaffController,
} from "../controllers/staff.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";
import { requireRole } from "../middleware/role.middleware.js";
import {
  validateBody,
  validateParams,
} from "../middleware/validate.middleware.js";
import {
  staffIdParamsSchema,
  staffSchema,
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
router.patch(
  "/staff/:id/deactivate",
  requireAuth,
  requireRole("admin"),
  validateParams(staffIdParamsSchema),
  deactivateStaffController,
);

export default router;
