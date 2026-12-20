export type AnalyticsRange = "today" | "7d" | "30d";

export type AnalyticsPeakHourSummary = {
  hour: number;
  label: string;
  count: number;
};

export type ClinicAnalyticsSummary = {
  totalTokens: number;
  completedCount: number;
  waitingCount: number;
  calledCount: number;
  skippedCount: number;
  cancelledCount: number;
  noShowCount: number;
  walkInCount: number;
  appointmentCount: number;
  priorityCount: number;
  completionRate: number;
  noShowRate: number;
  avgWaitMinutes: number | null;
  avgConsultationMinutes: number | null;
  peakHour: AnalyticsPeakHourSummary | null;
};

export type DailyAnalyticsPoint = {
  date: string;
  total: number;
  completed: number;
  cancelledOrNoShow: number;
  active: number;
  avgWaitMinutes: number | null;
};

export type PeakHourPoint = {
  hour: number;
  label: string;
  count: number;
};

export type DoctorAnalyticsRow = {
  doctorId: number;
  doctorName: string;
  specialization: string;
  queuesOpened: number;
  totalTokens: number;
  completedCount: number;
  noShowCount: number;
  cancelledCount: number;
  waitingCount: number;
  noShowRate: number;
  avgWaitMinutes: number | null;
  avgConsultationMinutes: number | null;
};

export type ClinicAnalyticsReport = {
  range: AnalyticsRange;
  startDate: string;
  endDate: string;
  timezone: "Asia/Kolkata";
  summary: ClinicAnalyticsSummary;
  daily: DailyAnalyticsPoint[];
  peakHours: PeakHourPoint[];
  doctors: DoctorAnalyticsRow[];
};

export type DoctorScheduleEntry = {
  id: number;
  clinicId: number;
  doctorId: number;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  isActive: boolean;
};

export type UpdateDoctorScheduleItem = {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  isActive: boolean;
};

export type UpdateDoctorSchedulesInput = {
  schedules: UpdateDoctorScheduleItem[];
};
