import { Router } from "express";
import { createStaffController } from "../controllers/staff.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";
import { requireRole } from "../middleware/role.middleware.js";
import { validateBody } from "../middleware/validate.middleware.js";
import { staffSchema } from "../validators/staff.validator.js";

const router = Router();

router.post(
  "/staff",
  requireAuth,
  requireRole("admin"),
  validateBody(staffSchema),
  createStaffController,
);

export default router;
