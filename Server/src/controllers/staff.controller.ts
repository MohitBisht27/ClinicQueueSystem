import type { RequestHandler } from "express";
import {
  createStaff,
  deactivateStaff,
  listStaff,
} from "../services/staff.service.js";
import type { StaffInput } from "../types/index.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { parsePositiveIntParam } from "../utils/requestParams.js";

const createStaffController: RequestHandler<
  Record<string, never>,
  unknown,
  StaffInput
> = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new ApiError(401, "Authentication required");
  }

  const user = await createStaff(req.user.clinicId, req.body);
  res
    .status(201)
    .json(new ApiResponse(201, { user }, "Staff member created successfully"));
});

const listStaffController: RequestHandler = asyncHandler(
  async (req, res) => {
    if (!req.user) {
      throw new ApiError(401, "Authentication required");
    }

    const staff = await listStaff(req.user.clinicId);
    res.status(200).json(new ApiResponse(200, { staff }, "Staff retrieved"));
  },
);

const deactivateStaffController: RequestHandler<{ id: string }> = asyncHandler(
  async (req, res) => {
    if (!req.user) {
      throw new ApiError(401, "Authentication required");
    }

    const staff = await deactivateStaff(
      req.user.clinicId,
      parsePositiveIntParam(req.params.id),
    );
    res
      .status(200)
      .json(new ApiResponse(200, { user: staff }, "Staff deactivated"));
  },
);

export {
  createStaffController,
  deactivateStaffController,
  listStaffController,
};
