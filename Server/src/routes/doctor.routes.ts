import { Router } from "express";
import { listDoctorsController } from "../controllers/doctor.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";

const router = Router();

router.get("/doctors", requireAuth, listDoctorsController);

export default router;
