import apiClient from "@/api/axios";
import type { ApiSuccessResponse } from "@/types/auth.types";
import type {
  AnalyticsRange,
  AuditLogsPageResult,
  ClinicAnalyticsReport,
  ClinicProfile,
  ClinicStaffDirectory,
  DoctorSummary,
  ListAuditLogsParams,
  UpdateClinicPayload,
} from "@/types/dashboard.types";

export const clinicApi = {
  async getMyClinic(): Promise<ApiSuccessResponse<{ clinic: ClinicProfile }>> {
    const { data } = await apiClient.get<
      ApiSuccessResponse<{ clinic: ClinicProfile }>
    >("/clinics/me");
    return data;
  },

  async updateMyClinic(
    payload: UpdateClinicPayload,
  ): Promise<ApiSuccessResponse<{ clinic: ClinicProfile }>> {
    const { data } = await apiClient.patch<
      ApiSuccessResponse<{ clinic: ClinicProfile }>
    >("/clinics/me", payload);
    return data;
  },

  async getStaffDirectory(): Promise<ApiSuccessResponse<ClinicStaffDirectory>> {
    const { data } =
      await apiClient.get<ApiSuccessResponse<ClinicStaffDirectory>>(
        "/clinics/me/staff",
      );
    return data;
  },

  async listDoctors(): Promise<
    ApiSuccessResponse<{ doctors: DoctorSummary[] }>
  > {
    const { data } = await apiClient.get<
      ApiSuccessResponse<{ doctors: DoctorSummary[] }>
    >("/doctors");
    return data;
  },

  async getAnalytics(
    range: AnalyticsRange,
  ): Promise<ApiSuccessResponse<ClinicAnalyticsReport>> {
    const { data } = await apiClient.get<
      ApiSuccessResponse<ClinicAnalyticsReport>
    >("/clinics/me/analytics", { params: { range } });
    return data;
  },

  async getAuditLogs(
    params?: ListAuditLogsParams,
  ): Promise<ApiSuccessResponse<AuditLogsPageResult>> {
    const { data } = await apiClient.get<
      ApiSuccessResponse<AuditLogsPageResult>
    >("/clinics/me/audit-logs", { params });
    return data;
  },
};
