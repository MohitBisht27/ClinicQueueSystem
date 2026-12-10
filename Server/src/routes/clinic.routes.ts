import { Router } from "express";
import { getCurrentClinicController } from "../controllers/clinic.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";

const router = Router();

router.get("/clinics/me", requireAuth, getCurrentClinicController);

export default router;
