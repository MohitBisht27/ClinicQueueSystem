import type { RequestHandler } from "express";
import {
  getDoctorSchedules,
  listDoctors,
  replaceDoctorSchedules,
} from "../services/doctor.service.js";
import type { UpdateDoctorSchedulesInput } from "../types/index.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { parsePositiveIntParam } from "../utils/requestParams.js";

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

const getDoctorSchedulesController: RequestHandler<{ id: string }> =
  asyncHandler(async (req, res) => {
    if (!req.user) {
      throw new ApiError(401, "Authentication required");
    }

    const schedules = await getDoctorSchedules(
      req.user.clinicId,
      parsePositiveIntParam(req.params.id),
    );
    res
      .status(200)
      .json(new ApiResponse(200, { schedules }, "Doctor schedules retrieved"));
  });

const updateDoctorSchedulesController: RequestHandler<
  { id: string },
  unknown,
  UpdateDoctorSchedulesInput
> = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new ApiError(401, "Authentication required");
  }

  const schedules = await replaceDoctorSchedules(
    req.user,
    parsePositiveIntParam(req.params.id),
    req.body.schedules,
  );
  res
    .status(200)
    .json(new ApiResponse(200, { schedules }, "Doctor duty schedule updated"));
});

export {
  getDoctorSchedulesController,
  listDoctorsController,
  updateDoctorSchedulesController,
};
