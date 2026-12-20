import apiClient from "@/api/axios";
import type { ApiSuccessResponse } from "@/types/auth.types";
import type {
  CreateQueuePayload,
  CreateStaffTokenPayload,
  NotificationDelivery,
  QueueListItem,
  QueueRecord,
  QueueStatus,
  QueueTokenRecord,
  QueueTokensDetail,
  StaleCleanupResult,
} from "@/types/dashboard.types";

type TokenAction =
  | "skip"
  | "complete"
  | "cancel"
  | "no-show"
  | "notified";

const mutateToken = async (
  queueId: number,
  tokenPublicId: string,
  action: TokenAction,
): Promise<
  ApiSuccessResponse<{
    token: QueueTokenRecord;
    delivery?: NotificationDelivery;
  }>
> => {
  const { data } = await apiClient.patch<
    ApiSuccessResponse<{
      token: QueueTokenRecord;
      delivery?: NotificationDelivery;
    }>
  >(`/queues/${queueId}/tokens/${tokenPublicId}/${action}`);
  return data;
};

export const queueApi = {
  async listQueues(): Promise<
    ApiSuccessResponse<{ queues: QueueListItem[] }>
  > {
    const { data } = await apiClient.get<
      ApiSuccessResponse<{ queues: QueueListItem[] }>
    >("/queues");
    return data;
  },

  async openQueue(
    payload: CreateQueuePayload,
  ): Promise<ApiSuccessResponse<QueueRecord>> {
    const { data } = await apiClient.post<ApiSuccessResponse<QueueRecord>>(
      "/queues",
      payload,
    );
    return data;
  },

  async updateQueueStatus(
    queueId: number,
    status: QueueStatus,
  ): Promise<ApiSuccessResponse<QueueRecord>> {
    const { data } = await apiClient.patch<ApiSuccessResponse<QueueRecord>>(
      `/queues/${queueId}/status`,
      { status },
    );
    return data;
  },

  async getQueueTokens(
    queueId: number,
  ): Promise<ApiSuccessResponse<QueueTokensDetail>> {
    const { data } = await apiClient.get<ApiSuccessResponse<QueueTokensDetail>>(
      `/queues/${queueId}/tokens`,
    );
    return data;
  },

  async createStaffToken(
    queueId: number,
    payload: CreateStaffTokenPayload,
  ): Promise<ApiSuccessResponse<{ token: QueueTokenRecord }>> {
    const { data } = await apiClient.post<
      ApiSuccessResponse<{ token: QueueTokenRecord }>
    >(`/queues/${queueId}/tokens`, payload);
    return data;
  },

  async callNextToken(
    queueId: number,
  ): Promise<ApiSuccessResponse<{ token: QueueTokenRecord }>> {
    const { data } = await apiClient.post<
      ApiSuccessResponse<{ token: QueueTokenRecord }>
    >(`/queues/${queueId}/next`);
    return data;
  },

  skipToken: (queueId: number, tokenPublicId: string) =>
    mutateToken(queueId, tokenPublicId, "skip"),

  completeToken: (queueId: number, tokenPublicId: string) =>
    mutateToken(queueId, tokenPublicId, "complete"),

  cancelToken: (queueId: number, tokenPublicId: string) =>
    mutateToken(queueId, tokenPublicId, "cancel"),

  noShowToken: (queueId: number, tokenPublicId: string) =>
    mutateToken(queueId, tokenPublicId, "no-show"),

  notifyToken: (queueId: number, tokenPublicId: string) =>
    mutateToken(queueId, tokenPublicId, "notified"),

  async cleanupStaleQueues(): Promise<ApiSuccessResponse<StaleCleanupResult>> {
    const { data } = await apiClient.post<
      ApiSuccessResponse<StaleCleanupResult>
    >("/queues/cleanup-stale");
    return data;
  },
};
