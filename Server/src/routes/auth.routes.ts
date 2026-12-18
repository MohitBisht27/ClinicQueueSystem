import { Router } from "express";
import {
  changePasswordController,
  createPasswordRequestController,
  forgotPasswordController,
  listMyPasswordRequestsController,
  loginController,
  logoutController,
  meController,
  registerClinicAdminController,
  resetPasswordController,
} from "../controllers/auth.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";
import { requireRole } from "../middleware/role.middleware.js";
import {
  forgotPasswordRateLimiter,
  loginRateLimiter,
  registerRateLimiter,
  resetPasswordRateLimiter,
} from "../middleware/rateLimit.middleware.js";
import { validateBody } from "../middleware/validate.middleware.js";
import {
  changePasswordSchema,
  createPasswordRequestSchema,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from "../validators/auth.validator.js";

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
router.post(
  "/forgot-password",
  forgotPasswordRateLimiter,
  validateBody(forgotPasswordSchema),
  forgotPasswordController,
);
router.post(
  "/reset-password",
  resetPasswordRateLimiter,
  validateBody(resetPasswordSchema),
  resetPasswordController,
);
router.get("/me", requireAuth, meController);
router.patch(
  "/me/password",
  requireAuth,
  validateBody(changePasswordSchema),
  changePasswordController,
);
router.post(
  "/me/password-request",
  requireAuth,
  requireRole("doctor", "receptionist"),
  validateBody(createPasswordRequestSchema),
  createPasswordRequestController,
);
router.get(
  "/me/password-requests",
  requireAuth,
  requireRole("doctor", "receptionist"),
  listMyPasswordRequestsController,
);
router.post("/logout", requireAuth, logoutController);

export default router;
