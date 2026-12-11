import type { RequestHandler } from "express";
import {
  createQueue,
  createQueueToken,
  listQueues,
  updateQueueStatus,
} from "../services/queue.service.js";
import {
  cancelQueueToken,
  callNextToken,
  completeQueueToken,
  markQueueTokenNoShow,
  markQueueTokenNotified,
  skipQueueToken,
} from "../services/queueOperations.service.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import type { AuthUser } from "../types/express.d.js";

const getParamString = (value: string | string[] | undefined): string => {
  if (typeof value !== "string") {
    throw new ApiError(400, "Invalid route parameter");
  }
  return value;
};

const getClinicId = (req: Parameters<RequestHandler>[0]): number => {
  if (!req.user) {
    throw new ApiError(401, "Authentication required");
  }
  return req.user.clinicId;
};

const getAuthUser = (req: Parameters<RequestHandler>[0]): AuthUser => {
  if (!req.user) {
    throw new ApiError(401, "Authentication required");
  }
  return req.user;
};

const createQueueController: RequestHandler = asyncHandler(async (req, res) => {
  const queue = await createQueue(getClinicId(req), req.body);
  res.status(201).json(new ApiResponse(201, queue, "Queue opened"));
});

const createQueueTokenController: RequestHandler = asyncHandler(
  async (req, res) => {
    const token = await createQueueToken(
      getClinicId(req),
      Number(req.params.id),
      req.body,
    );
    res.status(201).json(new ApiResponse(201, { token }, "Token created"));
  },
);

const listQueuesController: RequestHandler = asyncHandler(async (req, res) => {
  const queues = await listQueues(getClinicId(req));
  res.status(200).json(new ApiResponse(200, { queues }, "Queues retrieved"));
});

const updateQueueStatusController: RequestHandler = asyncHandler(
  async (req, res) => {
    const queue = await updateQueueStatus(
      getClinicId(req),
      Number(req.params.id),
      req.body.status,
    );
    res
      .status(200)
      .json(new ApiResponse(200, queue, "Queue status updated"));
  },
);

const callNextTokenController: RequestHandler = asyncHandler(
  async (req, res) => {
    const token = await callNextToken(
      getAuthUser(req),
      Number(req.params.id),
    );
    res.status(200).json(new ApiResponse(200, { token }, "Next token called"));
  },
);

const skipQueueTokenController: RequestHandler = asyncHandler(
  async (req, res) => {
    const token = await skipQueueToken(
      getAuthUser(req),
      Number(req.params.id),
      getParamString(req.params.tokenPublicId),
    );
    res.status(200).json(new ApiResponse(200, { token }, "Token skipped"));
  },
);

const completeQueueTokenController: RequestHandler = asyncHandler(
  async (req, res) => {
    const token = await completeQueueToken(
      getAuthUser(req),
      Number(req.params.id),
      getParamString(req.params.tokenPublicId),
    );
    res.status(200).json(new ApiResponse(200, { token }, "Token completed"));
  },
);

const cancelQueueTokenController: RequestHandler = asyncHandler(
  async (req, res) => {
    const token = await cancelQueueToken(
      getAuthUser(req),
      Number(req.params.id),
      getParamString(req.params.tokenPublicId),
    );
    res.status(200).json(new ApiResponse(200, { token }, "Token cancelled"));
  },
);

const markQueueTokenNotifiedController: RequestHandler = asyncHandler(
  async (req, res) => {
    const token = await markQueueTokenNotified(
      getAuthUser(req),
      Number(req.params.id),
      getParamString(req.params.tokenPublicId),
    );
    res.status(200).json(new ApiResponse(200, { token }, "Token marked notified"));
  },
);

const markQueueTokenNoShowController: RequestHandler = asyncHandler(
  async (req, res) => {
    const token = await markQueueTokenNoShow(
      getAuthUser(req),
      Number(req.params.id),
      getParamString(req.params.tokenPublicId),
    );
    res.status(200).json(new ApiResponse(200, { token }, "Token marked no-show"));
  },
);

export {
  cancelQueueTokenController,
  callNextTokenController,
  completeQueueTokenController,
  createQueueController,
  createQueueTokenController,
  listQueuesController,
  markQueueTokenNoShowController,
  markQueueTokenNotifiedController,
  skipQueueTokenController,
  updateQueueStatusController,
};
