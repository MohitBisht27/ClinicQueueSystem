import { Router } from "express";
import {
  loginController,
  logoutController,
  meController,
  registerClinicAdminController,
} from "../controllers/auth.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";
import {
  loginRateLimiter,
  registerRateLimiter,
} from "../middleware/rateLimit.middleware.js";
import { validateBody } from "../middleware/validate.middleware.js";
import { loginSchema, registerSchema } from "../validators/auth.validator.js";

const router = Router();

router.post(
  "/register",
  registerRateLimiter,
  validateBody(registerSchema),
  registerClinicAdminController,
);
router.post(
  "/login",
  loginRateLimiter,
  validateBody(loginSchema),
  loginController,
);
router.get("/me", requireAuth, meController);
router.post("/logout", requireAuth, logoutController);

export default router;
