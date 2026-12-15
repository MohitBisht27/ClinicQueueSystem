import apiClient from "@/api/axios";
import type { ApiSuccessResponse, PublicUser } from "@/types/auth.types";
import type { CreateStaffPayload } from "@/types/dashboard.types";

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

  async deactivateStaff(
    staffId: number,
  ): Promise<ApiSuccessResponse<{ user: PublicUser }>> {
    const { data } = await apiClient.patch<
      ApiSuccessResponse<{ user: PublicUser }>
    >(`/staff/${staffId}/deactivate`);
    return data;
  },
};
