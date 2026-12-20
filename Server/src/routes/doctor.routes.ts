import { Router } from "express";
import {
  getDoctorSchedulesController,
  listDoctorsController,
  updateDoctorSchedulesController,
} from "../controllers/doctor.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";
import { requireRole } from "../middleware/role.middleware.js";
import {
  validateBody,
  validateParams,
} from "../middleware/validate.middleware.js";
import {
  doctorIdParamsSchema,
  updateDoctorSchedulesSchema,
} from "../validators/doctor.validator.js";

const router = Router();

router.get("/doctors", requireAuth, listDoctorsController);
router.get(
  "/doctors/:id/schedules",
  requireAuth,
  validateParams(doctorIdParamsSchema),
  getDoctorSchedulesController,
);
router.put(
  "/doctors/:id/schedules",
  requireAuth,
  requireRole("admin"),
  validateParams(doctorIdParamsSchema),
  validateBody(updateDoctorSchedulesSchema),
  updateDoctorSchedulesController,
);

export default router;
