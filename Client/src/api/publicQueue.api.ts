import apiClient from "@/api/axios";
import type { ApiSuccessResponse } from "@/types/auth.types";
import type {
  CreatePublicVisitRequestPayload,
  JoinPublicQueuePayload,
  PublicClinicCheckInInfo,
  PublicQueueDetails,
  PublicQueueDisplayBoard,
  PublicTokenStatus,
  PublicVisitRequestDetails,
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

  async getPublicQueueDisplay(
    publicId: string,
  ): Promise<ApiSuccessResponse<PublicQueueDisplayBoard>> {
    const { data } = await apiClient.get<
      ApiSuccessResponse<PublicQueueDisplayBoard>
    >(`/public/queues/${publicId}/display`);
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

  async getPublicClinicCheckIn(
    clinicPublicId: string,
  ): Promise<ApiSuccessResponse<{ clinic: PublicClinicCheckInInfo }>> {
    const { data } = await apiClient.get<
      ApiSuccessResponse<{ clinic: PublicClinicCheckInInfo }>
    >(`/public/clinics/${clinicPublicId}`);
    return data;
  },

  async submitVisitRequest(
    clinicPublicId: string,
    payload: CreatePublicVisitRequestPayload,
  ): Promise<ApiSuccessResponse<{ visitRequest: PublicVisitRequestDetails }>> {
    const { data } = await apiClient.post<
      ApiSuccessResponse<{ visitRequest: PublicVisitRequestDetails }>
    >(`/public/clinics/${clinicPublicId}/visit-requests`, payload);
    return data;
  },

  async getPublicVisitRequest(
    publicId: string,
  ): Promise<ApiSuccessResponse<{ visitRequest: PublicVisitRequestDetails }>> {
    const { data } = await apiClient.get<
      ApiSuccessResponse<{ visitRequest: PublicVisitRequestDetails }>
    >(`/public/visit-requests/${publicId}`);
    return data;
  },
};
