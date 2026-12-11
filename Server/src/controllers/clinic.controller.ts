import type { RequestHandler } from "express";
import {
  getClinic,
  getClinicStaffDirectory,
} from "../services/clinic.service.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const getCurrentClinicController: RequestHandler = asyncHandler(
  async (req, res) => {
    if (!req.user) {
      throw new ApiError(401, "Authentication required");
    }

    const clinic = await getClinic(req.user.clinicId);
    res.status(200).json(new ApiResponse(200, { clinic }, "OK"));
  },
);

const getClinicStaffDirectoryController: RequestHandler = asyncHandler(
  async (req, res) => {
    if (!req.user) {
      throw new ApiError(401, "Authentication required");
    }

    const directory = await getClinicStaffDirectory(req.user.clinicId);
    res
      .status(200)
      .json(
        new ApiResponse(200, directory, "Clinic staff directory retrieved"),
      );
  },
);

export { getClinicStaffDirectoryController, getCurrentClinicController };
