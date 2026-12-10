import type { RequestHandler } from "express";
import { listDoctors } from "../services/doctor.service.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const listDoctorsController: RequestHandler = asyncHandler(
  async (req, res) => {
    if (!req.user) {
      throw new ApiError(401, "Authentication required");
    }

    const doctors = await listDoctors(req.user.clinicId);
    res
      .status(200)
      .json(new ApiResponse(200, { doctors }, "Doctors retrieved successfully"));
  },
);

export { listDoctorsController };
