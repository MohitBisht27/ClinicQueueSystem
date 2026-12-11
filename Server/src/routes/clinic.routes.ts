import { Router } from "express";
import {
  getClinicStaffDirectoryController,
  getCurrentClinicController,
} from "../controllers/clinic.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";
import { requireRole } from "../middleware/role.middleware.js";

const router = Router();

router.get("/clinics/me", requireAuth, getCurrentClinicController);
router.get(
  "/clinics/me/staff",
  requireAuth,
  requireRole("admin"),
  getClinicStaffDirectoryController,
);

export default router;
