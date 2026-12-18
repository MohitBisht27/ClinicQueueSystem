import apiClient from "@/api/axios";
import type {
  ApiSuccessResponse,
  PasswordRequestStatus,
  PublicUser,
} from "@/types/auth.types";
import type {
  AdminPasswordRequestRecord,
  CreateStaffPayload,
  ResetStaffPasswordPayload,
  ReviewPasswordRequestPayload,
  UpdateStaffPayload,
} from "@/types/dashboard.types";

export const staffApi = {
  async createStaff(
    payload: CreateStaffPayload,
  ): Promise<ApiSuccessResponse<{ user: PublicUser }>> {
    const { data } = await apiClient.post<
      ApiSuccessResponse<{ user: PublicUser }>
    >("/staff", payload);
    return data;
  },

  async listStaff(): Promise<ApiSuccessResponse<{ staff: PublicUser[] }>> {
    const { data } = await apiClient.get<
      ApiSuccessResponse<{ staff: PublicUser[] }>
    >("/staff");
    return data;
  },

  async updateStaff(
    staffId: number,
    payload: UpdateStaffPayload,
  ): Promise<
    ApiSuccessResponse<{ user: PublicUser & { specialization?: string | null } }>
  > {
    const { data } = await apiClient.patch<
      ApiSuccessResponse<{
        user: PublicUser & { specialization?: string | null };
      }>
    >(`/staff/${staffId}`, payload);
    return data;
  },

  async deactivateStaff(
    staffId: number,
  ): Promise<ApiSuccessResponse<{ user: PublicUser }>> {
    const { data } = await apiClient.patch<
      ApiSuccessResponse<{ user: PublicUser }>
    >(`/staff/${staffId}/deactivate`);
    return data;
  },

  async reactivateStaff(
    staffId: number,
  ): Promise<ApiSuccessResponse<{ user: PublicUser }>> {
    const { data } = await apiClient.patch<
      ApiSuccessResponse<{ user: PublicUser }>
    >(`/staff/${staffId}/reactivate`);
    return data;
  },

  async resetStaffPassword(
    staffId: number,
    payload: ResetStaffPasswordPayload,
  ): Promise<ApiSuccessResponse<{ user: PublicUser }>> {
    const { data } = await apiClient.patch<
      ApiSuccessResponse<{ user: PublicUser }>
    >(`/staff/${staffId}/reset-password`, payload);
    return data;
  },

  async listPasswordRequests(
    status?: PasswordRequestStatus,
  ): Promise<ApiSuccessResponse<{ requests: AdminPasswordRequestRecord[] }>> {
    const { data } = await apiClient.get<
      ApiSuccessResponse<{ requests: AdminPasswordRequestRecord[] }>
    >("/staff/password-requests", {
      params: status ? { status } : undefined,
    });
    return data;
  },

  async approvePasswordRequest(
    requestId: number,
    payload: ReviewPasswordRequestPayload = {},
  ): Promise<ApiSuccessResponse<{ request: AdminPasswordRequestRecord }>> {
    const { data } = await apiClient.patch<
      ApiSuccessResponse<{ request: AdminPasswordRequestRecord }>
    >(`/staff/password-requests/${requestId}/approve`, payload);
    return data;
  },

  async rejectPasswordRequest(
    requestId: number,
    payload: ReviewPasswordRequestPayload = {},
  ): Promise<ApiSuccessResponse<{ request: AdminPasswordRequestRecord }>> {
    const { data } = await apiClient.patch<
      ApiSuccessResponse<{ request: AdminPasswordRequestRecord }>
    >(`/staff/password-requests/${requestId}/reject`, payload);
    return data;
  },
};
