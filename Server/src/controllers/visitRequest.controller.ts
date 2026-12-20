import type { RequestHandler } from "express";
import {
  assignVisitRequest,
  cancelVisitRequest,
  createPublicVisitRequest,
  getPublicClinicCheckInInfo,
  getPublicVisitRequestStatus,
  listClinicVisitRequests,
} from "../services/visitRequest.service.js";
import type {
  AssignVisitRequestInput,
  CreatePublicVisitRequestInput,
} from "../types/index.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { getParamString, parsePositiveIntParam } from "../utils/requestParams.js";
import { listVisitRequestsQuerySchema } from "../validators/visitRequest.validator.js";

const getPublicClinicCheckInController: RequestHandler<{ publicId: string }> =
  asyncHandler(async (req, res) => {
    const clinic = await getPublicClinicCheckInInfo(
      getParamString(req.params.publicId),
    );
    res
      .status(200)
      .json(new ApiResponse(200, { clinic }, "Clinic check-in info retrieved"));
  });

const createPublicVisitRequestController: RequestHandler<
  { publicId: string },
  unknown,
  CreatePublicVisitRequestInput
> = asyncHandler(async (req, res) => {
  const visitRequest = await createPublicVisitRequest(
    getParamString(req.params.publicId),
    req.body,
  );
  res
    .status(201)
    .json(
      new ApiResponse(201, { visitRequest }, "Visit request submitted cleanly"),
    );
});

const getPublicVisitRequestStatusController: RequestHandler<{
  publicId: string;
}> = asyncHandler(async (req, res) => {
  const visitRequest = await getPublicVisitRequestStatus(
    getParamString(req.params.publicId),
  );
  res
    .status(200)
    .json(
      new ApiResponse(200, { visitRequest }, "Visit request status retrieved"),
    );
});

const listClinicVisitRequestsController: RequestHandler = asyncHandler(
  async (req, res) => {
    if (!req.user) {
      throw new ApiError(401, "Authentication required");
    }

    const parsed = listVisitRequestsQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      throw new ApiError(
        400,
        "Request validation failed",
        parsed.error.issues.map(
          (issue) => `${issue.path.join(".")}: ${issue.message}`,
        ),
      );
    }

    const visitRequests = await listClinicVisitRequests(
      req.user.clinicId,
      parsed.data.status,
    );
    res
      .status(200)
      .json(
        new ApiResponse(200, { visitRequests }, "Visit requests retrieved"),
      );
  },
);

const assignVisitRequestController: RequestHandler<
  { id: string },
  unknown,
  AssignVisitRequestInput
> = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new ApiError(401, "Authentication required");
  }

  const result = await assignVisitRequest(
    req.user,
    parsePositiveIntParam(req.params.id),
    req.body,
  );
  res
    .status(200)
    .json(new ApiResponse(200, result, "Patient assigned to doctor queue"));
});

const cancelVisitRequestController: RequestHandler<{ id: string }> =
  asyncHandler(async (req, res) => {
    if (!req.user) {
      throw new ApiError(401, "Authentication required");
    }

    const visitRequest = await cancelVisitRequest(
      req.user,
      parsePositiveIntParam(req.params.id),
    );
    res
      .status(200)
      .json(new ApiResponse(200, { visitRequest }, "Visit request cancelled"));
  });

export {
  assignVisitRequestController,
  cancelVisitRequestController,
  createPublicVisitRequestController,
  getPublicClinicCheckInController,
  getPublicVisitRequestStatusController,
  listClinicVisitRequestsController,
};
