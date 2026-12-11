import type { RequestHandler } from "express";
import { getPublicToken } from "../services/queueToken.service.js";
import { joinPublicQueue } from "../services/publicQueue.service.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const getPublicId = (value: string | string[] | undefined): string => {
  if (typeof value !== "string") {
    throw new ApiError(400, "Invalid public ID");
  }
  return value;
};

const joinPublicQueueController: RequestHandler = asyncHandler(
  async (req, res) => {
    const token = await joinPublicQueue(
      getPublicId(req.params.publicId),
      req.body,
    );
    res
      .status(201)
      .json(new ApiResponse(201, { token }, "Queue joined successfully"));
  },
);

const getPublicTokenController: RequestHandler = asyncHandler(
  async (req, res) => {
    const token = await getPublicToken(getPublicId(req.params.publicId));
    res
      .status(200)
      .json(new ApiResponse(200, { token }, "Token status retrieved"));
  },
);

export { getPublicTokenController, joinPublicQueueController };
