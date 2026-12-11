import type { RequestHandler } from "express";
import {
  getCurrentUser,
  login,
  logout,
  registerClinicAdmin,
} from "../services/auth.service.js";
import type { LoginInput, RegisterInput } from "../types/index.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const registerClinicAdminController: RequestHandler<
  Record<string, never>,
  unknown,
  RegisterInput
> = asyncHandler(async (req, res) => {
  const result = await registerClinicAdmin(req.body);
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
  res.status(200).json(new ApiResponse(200, result, "Login successful"));
});

const meController: RequestHandler = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new ApiError(401, "Authentication required");
  }

  const user = await getCurrentUser(req.user.userId);
  res.status(200).json(new ApiResponse(200, { user }, "OK"));
});

const logoutController: RequestHandler = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new ApiError(401, "Authentication required");
  }

  await logout(req.user.userId);
  res.status(200).json(new ApiResponse(200, null, "Logged out successfully"));
});

export {
  loginController,
  logoutController,
  meController,
  registerClinicAdminController,
};
