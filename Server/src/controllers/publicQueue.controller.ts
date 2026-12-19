import type { RequestHandler } from "express";
import { getPublicToken } from "../services/queueToken.service.js";
import {
  getPublicQueue,
  getPublicQueueDisplay,
  joinPublicQueue,
} from "../services/publicQueue.service.js";
import type { JoinQueueInput } from "../types/index.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { getParamString } from "../utils/requestParams.js";

const getPublicQueueController: RequestHandler<{ publicId: string }> =
  asyncHandler(async (req, res) => {
    const queue = await getPublicQueue(getParamString(req.params.publicId));
    res
      .status(200)
      .json(new ApiResponse(200, { queue }, "Queue details retrieved"));
  });

const joinPublicQueueController: RequestHandler<
  { publicId: string },
  unknown,
  JoinQueueInput
> = asyncHandler(async (req, res) => {
  const token = await joinPublicQueue(
    getParamString(req.params.publicId),
    req.body,
  );
  res
    .status(201)
    .json(new ApiResponse(201, { token }, "Queue joined successfully"));
});

const getPublicTokenController: RequestHandler<{ publicId: string }> =
  asyncHandler(async (req, res) => {
    const token = await getPublicToken(getParamString(req.params.publicId));
    res
      .status(200)
      .json(new ApiResponse(200, { token }, "Token status retrieved"));
  });

const getPublicQueueDisplayController: RequestHandler<{ publicId: string }> =
  asyncHandler(async (req, res) => {
    const display = await getPublicQueueDisplay(
      getParamString(req.params.publicId),
    );
    res
      .status(200)
      .json(new ApiResponse(200, display, "Display board retrieved"));
  });

export {
  getPublicQueueController,
  getPublicQueueDisplayController,
  getPublicTokenController,
  joinPublicQueueController,
};
