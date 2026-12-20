import apiClient from "@/api/axios";
import type { ApiSuccessResponse } from "@/types/auth.types";
import type {
  AnalyticsRange,
  AuditCategory,
  AuditLogsPageResult,
  ClinicAnalyticsReport,
  ClinicProfile,
  ClinicStaffDirectory,
  DoctorScheduleEntry,
  DoctorSummary,
  ListAuditLogsParams,
  UpdateClinicPayload,
  UpdateDoctorScheduleItem,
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

  async downloadAnalyticsCsv(range: AnalyticsRange): Promise<Blob> {
    const { data } = await apiClient.get<Blob>(
      "/clinics/me/analytics/export",
      {
        params: { range },
        responseType: "blob",
      },
    );
    return data;
  },

  async downloadAuditLogsCsv(category?: AuditCategory): Promise<Blob> {
    const { data } = await apiClient.get<Blob>(
      "/clinics/me/audit-logs/export",
      {
        params: category ? { category } : undefined,
        responseType: "blob",
      },
    );
    return data;
  },

  async listSchedules(): Promise<
    ApiSuccessResponse<{ schedules: DoctorScheduleEntry[] }>
  > {
    const { data } = await apiClient.get<
      ApiSuccessResponse<{ schedules: DoctorScheduleEntry[] }>
    >("/clinics/me/schedules");
    return data;
  },

  async getDoctorSchedules(
    doctorId: number,
  ): Promise<ApiSuccessResponse<{ schedules: DoctorScheduleEntry[] }>> {
    const { data } = await apiClient.get<
      ApiSuccessResponse<{ schedules: DoctorScheduleEntry[] }>
    >(`/doctors/${doctorId}/schedules`);
    return data;
  },

  async updateDoctorSchedules(
    doctorId: number,
    schedules: UpdateDoctorScheduleItem[],
  ): Promise<ApiSuccessResponse<{ schedules: DoctorScheduleEntry[] }>> {
    const { data } = await apiClient.put<
      ApiSuccessResponse<{ schedules: DoctorScheduleEntry[] }>
    >(`/doctors/${doctorId}/schedules`, { schedules });
    return data;
  },
};
