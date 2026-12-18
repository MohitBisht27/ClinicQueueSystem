import type { RequestHandler } from "express";
import {
  changePassword,
  createStaffPasswordRequest,
  getCurrentUser,
  listMyPasswordRequests,
  login,
  logout,
  registerClinicAdmin,
  requestPasswordReset,
  resetPasswordWithToken,
} from "../services/auth.service.js";
import type {
  ChangePasswordInput,
  CreatePasswordRequestInput,
  ForgotPasswordInput,
  LoginInput,
  RegisterInput,
  ResetPasswordInput,
} from "../types/index.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
  clearAuthCookie,
  extractAuthToken,
  setAuthCookie,
} from "../utils/authCookie.js";

const registerClinicAdminController: RequestHandler<
  Record<string, never>,
  unknown,
  RegisterInput
> = asyncHandler(async (req, res) => {
  const result = await registerClinicAdmin(req.body);
  setAuthCookie(res, result.token);
  res
    .status(201)
    .json(
      new ApiResponse(
        201,
        result,
        "Clinic administrator registered successfully",
      ),
    );
});

const loginController: RequestHandler<
  Record<string, never>,
  unknown,
  LoginInput
> = asyncHandler(async (req, res) => {
  const result = await login(req.body);
  setAuthCookie(res, result.token);
  res.status(200).json(new ApiResponse(200, result, "Login successful"));
});

const meController: RequestHandler = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new ApiError(401, "Authentication required");
  }

  const user = await getCurrentUser(req.user.userId);
  const token = extractAuthToken(req);
  res.status(200).json(new ApiResponse(200, { user, token }, "OK"));
});

const logoutController: RequestHandler = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new ApiError(401, "Authentication required");
  }

  await logout(req.user.userId);
  clearAuthCookie(res);
  res.status(200).json(new ApiResponse(200, null, "Logged out successfully"));
});

const changePasswordController: RequestHandler<
  Record<string, never>,
  unknown,
  ChangePasswordInput
> = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new ApiError(401, "Authentication required");
  }

  const result = await changePassword(req.user.userId, req.body);
  setAuthCookie(res, result.token);
  res
    .status(200)
    .json(new ApiResponse(200, result, "Password updated successfully"));
});

const forgotPasswordController: RequestHandler<
  Record<string, never>,
  unknown,
  ForgotPasswordInput
> = asyncHandler(async (req, res) => {
  await requestPasswordReset(req.body);
  res
    .status(200)
    .json(
      new ApiResponse(
        200,
        null,
        "If an active account exists for that email, your password reset request has been processed.",
      ),
    );
});

const createPasswordRequestController: RequestHandler<
  Record<string, never>,
  unknown,
  CreatePasswordRequestInput
> = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new ApiError(401, "Authentication required");
  }

  const request = await createStaffPasswordRequest(req.user, req.body);
  res
    .status(201)
    .json(
      new ApiResponse(
        201,
        { request },
        "Password change request sent to clinic admin",
      ),
    );
});

const listMyPasswordRequestsController: RequestHandler = asyncHandler(
  async (req, res) => {
    if (!req.user) {
      throw new ApiError(401, "Authentication required");
    }

    const requests = await listMyPasswordRequests(req.user.userId);
    res
      .status(200)
      .json(new ApiResponse(200, { requests }, "Password requests retrieved"));
  },
);

const resetPasswordController: RequestHandler<
  Record<string, never>,
  unknown,
  ResetPasswordInput
> = asyncHandler(async (req, res) => {
  await resetPasswordWithToken(req.body);
  clearAuthCookie(res);
  res
    .status(200)
    .json(
      new ApiResponse(
        200,
        null,
        "Password has been reset successfully. Please log in with your new password.",
      ),
    );
});

export {
  changePasswordController,
  createPasswordRequestController,
  forgotPasswordController,
  listMyPasswordRequestsController,
  loginController,
  logoutController,
  meController,
  registerClinicAdminController,
  resetPasswordController,
};
