import type { RequestHandler } from "express";
import {
  cleanupClinicStaleQueues,
  createQueue,
  createQueueToken,
  listQueues,
  listQueueTokens,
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
import type {
  AuthUser,
  CreateQueueInput,
  CreateStaffTokenInput,
  UpdateQueueStatusInput,
} from "../types/index.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { getParamString, parsePositiveIntParam } from "../utils/requestParams.js";

const getAuthUser = (req: { user?: AuthUser }): AuthUser => {
  if (!req.user) {
    throw new ApiError(401, "Authentication required");
  }
  return req.user;
};

const getClinicId = (req: { user?: AuthUser }): number =>
  getAuthUser(req).clinicId;

const createQueueController: RequestHandler<
  Record<string, never>,
  unknown,
  CreateQueueInput
> = asyncHandler(async (req, res) => {
  const queue = await createQueue(getAuthUser(req), req.body);
  res.status(201).json(new ApiResponse(201, queue, "Queue opened"));
});

const createQueueTokenController: RequestHandler<
  { id: string },
  unknown,
  CreateStaffTokenInput
> = asyncHandler(async (req, res) => {
  const token = await createQueueToken(
    getAuthUser(req),
    parsePositiveIntParam(req.params.id),
    req.body,
  );
  res.status(201).json(new ApiResponse(201, { token }, "Token created"));
});

const listQueuesController: RequestHandler = asyncHandler(async (req, res) => {
  const queues = await listQueues(getAuthUser(req));
  res.status(200).json(new ApiResponse(200, { queues }, "Queues retrieved"));
});

const listQueueTokensController: RequestHandler<{ id: string }> = asyncHandler(
  async (req, res) => {
    const result = await listQueueTokens(
      getAuthUser(req),
      parsePositiveIntParam(req.params.id),
    );
    res
      .status(200)
      .json(new ApiResponse(200, result, "Queue tokens retrieved"));
  },
);

const updateQueueStatusController: RequestHandler<
  { id: string },
  unknown,
  UpdateQueueStatusInput
> = asyncHandler(async (req, res) => {
  const queue = await updateQueueStatus(
    getAuthUser(req),
    parsePositiveIntParam(req.params.id),
    req.body.status,
  );
  res.status(200).json(new ApiResponse(200, queue, "Queue status updated"));
});

const callNextTokenController: RequestHandler<{ id: string }> = asyncHandler(
  async (req, res) => {
    const token = await callNextToken(
      getAuthUser(req),
      parsePositiveIntParam(req.params.id),
    );
    res.status(200).json(new ApiResponse(200, { token }, "Next token called"));
  },
);

const skipQueueTokenController: RequestHandler<{
  id: string;
  tokenPublicId: string;
}> = asyncHandler(async (req, res) => {
  const token = await skipQueueToken(
    getAuthUser(req),
    parsePositiveIntParam(req.params.id),
    getParamString(req.params.tokenPublicId),
  );
  res.status(200).json(new ApiResponse(200, { token }, "Token skipped"));
});

const completeQueueTokenController: RequestHandler<{
  id: string;
  tokenPublicId: string;
}> = asyncHandler(async (req, res) => {
  const token = await completeQueueToken(
    getAuthUser(req),
    parsePositiveIntParam(req.params.id),
    getParamString(req.params.tokenPublicId),
  );
  res.status(200).json(new ApiResponse(200, { token }, "Token completed"));
});

const cancelQueueTokenController: RequestHandler<{
  id: string;
  tokenPublicId: string;
}> = asyncHandler(async (req, res) => {
  const token = await cancelQueueToken(
    getAuthUser(req),
    parsePositiveIntParam(req.params.id),
    getParamString(req.params.tokenPublicId),
  );
  res.status(200).json(new ApiResponse(200, { token }, "Token cancelled"));
});

const markQueueTokenNotifiedController: RequestHandler<{
  id: string;
  tokenPublicId: string;
}> = asyncHandler(async (req, res) => {
  const { token, delivery } = await markQueueTokenNotified(
    getAuthUser(req),
    parsePositiveIntParam(req.params.id),
    getParamString(req.params.tokenPublicId),
  );
  res
    .status(200)
    .json(new ApiResponse(200, { token, delivery }, "Token marked notified"));
});

const markQueueTokenNoShowController: RequestHandler<{
  id: string;
  tokenPublicId: string;
}> = asyncHandler(async (req, res) => {
  const token = await markQueueTokenNoShow(
    getAuthUser(req),
    parsePositiveIntParam(req.params.id),
    getParamString(req.params.tokenPublicId),
  );
  res
    .status(200)
    .json(new ApiResponse(200, { token }, "Token marked no-show"));
});

const cleanupStaleQueuesController: RequestHandler = asyncHandler(
  async (req, res) => {
    const result = await cleanupClinicStaleQueues(getAuthUser(req));
    res
      .status(200)
      .json(
        new ApiResponse(
          200,
          result,
          result.closedQueuesCount > 0
            ? `Closed ${result.closedQueuesCount} stale queue(s)`
            : "No stale queues found",
        ),
      );
  },
);

export {
  cancelQueueTokenController,
  callNextTokenController,
  cleanupStaleQueuesController,
  completeQueueTokenController,
  createQueueController,
  createQueueTokenController,
  listQueuesController,
  listQueueTokensController,
  markQueueTokenNoShowController,
  markQueueTokenNotifiedController,
  skipQueueTokenController,
  updateQueueStatusController,
};
