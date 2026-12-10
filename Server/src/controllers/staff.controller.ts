import type { RequestHandler } from "express";
import { createStaff } from "../services/staff.service.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const createStaffController: RequestHandler = asyncHandler(
  async (req, res) => {
    if (!req.user) {
      throw new ApiError(401, "Authentication required");
    }

    const user = await createStaff(req.user.clinicId, req.body);
    res
      .status(201)
      .json(new ApiResponse(201, { user }, "Staff member created successfully"));
  },
);

export { createStaffController };
