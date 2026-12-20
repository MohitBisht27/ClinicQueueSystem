import type { RequestHandler } from "express";
import {
  exportClinicAnalyticsCsv,
  getClinicAnalytics,
} from "../services/analytics.service.js";
import {
  exportAuditLogsCsv,
  listAuditLogs,
} from "../services/audit.service.js";
import {
  getClinic,
  getClinicStaffDirectory,
  updateClinic,
} from "../services/clinic.service.js";
import { listClinicSchedules } from "../services/doctor.service.js";
import type { UpdateClinicInput } from "../types/index.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
  analyticsQuerySchema,
  auditLogsQuerySchema,
} from "../validators/clinic.validator.js";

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

const updateCurrentClinicController: RequestHandler<
  Record<string, never>,
  unknown,
  UpdateClinicInput
> = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new ApiError(401, "Authentication required");
  }

  const clinic = await updateClinic(req.user, req.body);
  res
    .status(200)
    .json(new ApiResponse(200, { clinic }, "Clinic details updated"));
});

const getClinicAnalyticsController: RequestHandler = asyncHandler(
  async (req, res) => {
    if (!req.user) {
      throw new ApiError(401, "Authentication required");
    }

    const parsed = analyticsQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      throw new ApiError(
        400,
        "Request validation failed",
        parsed.error.issues.map(
          (issue) => `${issue.path.join(".")}: ${issue.message}`,
        ),
      );
    }

    const analytics = await getClinicAnalytics(
      req.user.clinicId,
      parsed.data.range,
    );
    res
      .status(200)
      .json(new ApiResponse(200, analytics, "Clinic analytics retrieved"));
  },
);

const getClinicAuditLogsController: RequestHandler = asyncHandler(
  async (req, res) => {
    if (!req.user) {
      throw new ApiError(401, "Authentication required");
    }

    const parsed = auditLogsQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      throw new ApiError(
        400,
        "Request validation failed",
        parsed.error.issues.map(
          (issue) => `${issue.path.join(".")}: ${issue.message}`,
        ),
      );
    }

    const result = await listAuditLogs(req.user.clinicId, parsed.data);
    res
      .status(200)
      .json(new ApiResponse(200, result, "Audit logs retrieved"));
  },
);

const exportClinicAnalyticsCsvController: RequestHandler = asyncHandler(
  async (req, res) => {
    if (!req.user) {
      throw new ApiError(401, "Authentication required");
    }

    const parsed = analyticsQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      throw new ApiError(
        400,
        "Request validation failed",
        parsed.error.issues.map(
          (issue) => `${issue.path.join(".")}: ${issue.message}`,
        ),
      );
    }

    const { filename, csv } = await exportClinicAnalyticsCsv(
      req.user.clinicId,
      parsed.data.range,
    );
    res
      .status(200)
      .setHeader("Content-Type", "text/csv; charset=utf-8")
      .setHeader("Content-Disposition", `attachment; filename="${filename}"`)
      .send(csv);
  },
);

const exportClinicAuditLogsCsvController: RequestHandler = asyncHandler(
  async (req, res) => {
    if (!req.user) {
      throw new ApiError(401, "Authentication required");
    }

    const parsed = auditLogsQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      throw new ApiError(
        400,
        "Request validation failed",
        parsed.error.issues.map(
          (issue) => `${issue.path.join(".")}: ${issue.message}`,
        ),
      );
    }

    const { filename, csv } = await exportAuditLogsCsv(
      req.user.clinicId,
      parsed.data.category,
    );
    res
      .status(200)
      .setHeader("Content-Type", "text/csv; charset=utf-8")
      .setHeader("Content-Disposition", `attachment; filename="${filename}"`)
      .send(csv);
  },
);

const listClinicSchedulesController: RequestHandler = asyncHandler(
  async (req, res) => {
    if (!req.user) {
      throw new ApiError(401, "Authentication required");
    }

    const schedules = await listClinicSchedules(req.user.clinicId);
    res
      .status(200)
      .json(new ApiResponse(200, { schedules }, "Clinic schedules retrieved"));
  },
);

export {
  exportClinicAnalyticsCsvController,
  exportClinicAuditLogsCsvController,
  getClinicAnalyticsController,
  getClinicAuditLogsController,
  getClinicStaffDirectoryController,
  getCurrentClinicController,
  listClinicSchedulesController,
  updateCurrentClinicController,
};
