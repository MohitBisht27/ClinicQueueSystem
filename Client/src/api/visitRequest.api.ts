import apiClient from "@/api/axios";
import type { ApiSuccessResponse } from "@/types/auth.types";
import type {
  AssignVisitRequestPayload,
  QueueTokenRecord,
  StaffVisitRequestRecord,
  VisitRequestStatus,
} from "@/types/dashboard.types";

export const visitRequestApi = {
  async listVisitRequests(
    status?: VisitRequestStatus,
  ): Promise<ApiSuccessResponse<{ visitRequests: StaffVisitRequestRecord[] }>> {
    const { data } = await apiClient.get<
      ApiSuccessResponse<{ visitRequests: StaffVisitRequestRecord[] }>
    >("/visit-requests", { params: status ? { status } : undefined });
    return data;
  },

  async assignVisitRequest(
    id: number,
    payload: AssignVisitRequestPayload,
  ): Promise<
    ApiSuccessResponse<{
      visitRequest: StaffVisitRequestRecord;
      token: QueueTokenRecord;
    }>
  > {
    const { data } = await apiClient.post<
      ApiSuccessResponse<{
        visitRequest: StaffVisitRequestRecord;
        token: QueueTokenRecord;
      }>
    >(`/visit-requests/${id}/assign`, payload);
    return data;
  },

  async cancelVisitRequest(
    id: number,
  ): Promise<ApiSuccessResponse<{ visitRequest: StaffVisitRequestRecord }>> {
    const { data } = await apiClient.patch<
      ApiSuccessResponse<{ visitRequest: StaffVisitRequestRecord }>
    >(`/visit-requests/${id}/cancel`);
    return data;
  },
};
