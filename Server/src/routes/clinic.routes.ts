import { Router } from "express";
import {
  exportClinicAnalyticsCsvController,
  exportClinicAuditLogsCsvController,
  getClinicAnalyticsController,
  getClinicAuditLogsController,
  getClinicStaffDirectoryController,
  getCurrentClinicController,
  listClinicSchedulesController,
  updateCurrentClinicController,
} from "../controllers/clinic.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";
import { requireRole } from "../middleware/role.middleware.js";
import { validateBody } from "../middleware/validate.middleware.js";
import { updateClinicSchema } from "../validators/clinic.validator.js";

const router = Router();

router.get("/clinics/me", requireAuth, getCurrentClinicController);
router.patch(
  "/clinics/me",
  requireAuth,
  requireRole("admin"),
  validateBody(updateClinicSchema),
  updateCurrentClinicController,
);
router.get(
  "/clinics/me/staff",
  requireAuth,
  requireRole("admin"),
  getClinicStaffDirectoryController,
);
router.get(
  "/clinics/me/analytics",
  requireAuth,
  requireRole("admin"),
  getClinicAnalyticsController,
);
router.get(
  "/clinics/me/analytics/export",
  requireAuth,
  requireRole("admin"),
  exportClinicAnalyticsCsvController,
);
router.get(
  "/clinics/me/audit-logs",
  requireAuth,
  requireRole("admin"),
  getClinicAuditLogsController,
);
router.get(
  "/clinics/me/audit-logs/export",
  requireAuth,
  requireRole("admin"),
  exportClinicAuditLogsCsvController,
);
router.get(
  "/clinics/me/schedules",
  requireAuth,
  listClinicSchedulesController,
);

export default router;
