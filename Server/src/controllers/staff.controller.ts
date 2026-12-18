import type { RequestHandler } from "express";
import {
  approvePasswordRequest,
  createStaff,
  deactivateStaff,
  listPasswordRequests,
  listStaff,
  reactivateStaff,
  rejectPasswordRequest,
  resetStaffPassword,
  updateStaff,
} from "../services/staff.service.js";
import type {
  ResetStaffPasswordInput,
  ReviewPasswordRequestInput,
  StaffInput,
  UpdateStaffInput,
} from "../types/index.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { parsePositiveIntParam } from "../utils/requestParams.js";
import { listPasswordRequestsQuerySchema } from "../validators/staff.validator.js";

const createStaffController: RequestHandler<
  Record<string, never>,
  unknown,
  StaffInput
> = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new ApiError(401, "Authentication required");
  }

  const user = await createStaff(req.user.userId, req.user.clinicId, req.body);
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
      req.user.userId,
      req.user.clinicId,
      parsePositiveIntParam(req.params.id),
    );
    res
      .status(200)
      .json(new ApiResponse(200, { user: staff }, "Staff deactivated"));
  },
);

const reactivateStaffController: RequestHandler<{ id: string }> = asyncHandler(
  async (req, res) => {
    if (!req.user) {
      throw new ApiError(401, "Authentication required");
    }

    const staff = await reactivateStaff(
      req.user.userId,
      req.user.clinicId,
      parsePositiveIntParam(req.params.id),
    );
    res
      .status(200)
      .json(new ApiResponse(200, { user: staff }, "Staff reactivated"));
  },
);

const updateStaffController: RequestHandler<
  { id: string },
  unknown,
  UpdateStaffInput
> = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new ApiError(401, "Authentication required");
  }

  const staff = await updateStaff(
    req.user.userId,
    req.user.clinicId,
    parsePositiveIntParam(req.params.id),
    req.body,
  );
  res.status(200).json(new ApiResponse(200, { user: staff }, "Staff updated"));
});

const resetStaffPasswordController: RequestHandler<
  { id: string },
  unknown,
  ResetStaffPasswordInput
> = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new ApiError(401, "Authentication required");
  }

  const staff = await resetStaffPassword(
    req.user.userId,
    req.user.clinicId,
    parsePositiveIntParam(req.params.id),
    req.body,
  );
  res
    .status(200)
    .json(new ApiResponse(200, { user: staff }, "Staff password reset"));
});

const listPasswordRequestsController: RequestHandler = asyncHandler(
  async (req, res) => {
    if (!req.user) {
      throw new ApiError(401, "Authentication required");
    }

    const parsed = listPasswordRequestsQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      throw new ApiError(
        400,
        "Request validation failed",
        parsed.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`),
      );
    }

    const requests = await listPasswordRequests(
      req.user.clinicId,
      parsed.data.status,
    );
    res
      .status(200)
      .json(
        new ApiResponse(200, { requests }, "Password requests retrieved"),
      );
  },
);

const approvePasswordRequestController: RequestHandler<
  { id: string },
  unknown,
  ReviewPasswordRequestInput
> = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new ApiError(401, "Authentication required");
  }

  const request = await approvePasswordRequest(
    req.user.userId,
    req.user.clinicId,
    parsePositiveIntParam(req.params.id),
    req.body,
  );
  res
    .status(200)
    .json(new ApiResponse(200, { request }, "Password change request approved"));
});

const rejectPasswordRequestController: RequestHandler<
  { id: string },
  unknown,
  ReviewPasswordRequestInput
> = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new ApiError(401, "Authentication required");
  }

  const request = await rejectPasswordRequest(
    req.user.userId,
    req.user.clinicId,
    parsePositiveIntParam(req.params.id),
    req.body,
  );
  res
    .status(200)
    .json(new ApiResponse(200, { request }, "Password change request rejected"));
});

export {
  approvePasswordRequestController,
  createStaffController,
  deactivateStaffController,
  listPasswordRequestsController,
  listStaffController,
  reactivateStaffController,
  rejectPasswordRequestController,
  resetStaffPasswordController,
  updateStaffController,
};
