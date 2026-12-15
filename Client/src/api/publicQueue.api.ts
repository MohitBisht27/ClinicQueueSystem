import apiClient from "@/api/axios";
import type { ApiSuccessResponse } from "@/types/auth.types";
import type {
  JoinPublicQueuePayload,
  PublicQueueDetails,
  PublicTokenStatus,
} from "@/types/dashboard.types";

export const publicQueueApi = {
  async getPublicQueue(
    publicId: string,
  ): Promise<ApiSuccessResponse<{ queue: PublicQueueDetails }>> {
    const { data } = await apiClient.get<
      ApiSuccessResponse<{ queue: PublicQueueDetails }>
    >(`/public/queues/${publicId}`);
    return data;
  },

  async joinPublicQueue(
    publicId: string,
    payload: JoinPublicQueuePayload,
  ): Promise<ApiSuccessResponse<{ token: PublicTokenStatus }>> {
    const { data } = await apiClient.post<
      ApiSuccessResponse<{ token: PublicTokenStatus }>
    >(`/public/queues/${publicId}/join`, payload);
    return data;
  },

  async getPublicToken(
    publicId: string,
  ): Promise<ApiSuccessResponse<{ token: PublicTokenStatus }>> {
    const { data } = await apiClient.get<
      ApiSuccessResponse<{ token: PublicTokenStatus }>
    >(`/public/tokens/${publicId}`);
    return data;
  },
};
