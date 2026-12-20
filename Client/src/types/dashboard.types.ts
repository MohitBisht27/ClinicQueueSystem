import type {
  PasswordRequestRecord,
  PublicUser,
  UserRole,
} from "@/types/auth.types";

export type QueueStatus = "open" | "paused" | "closed";
export type TokenStatus =
  | "waiting"
  | "called"
  | "done"
  | "skipped"
  | "cancelled"
  | "no_show";
export type TokenSource = "walk_in" | "appointment";

export interface ClinicProfile {
  id: number;
  publicId: string;
  name: string;
  address: string;
  phone: string;
  createdAt: string;
}

export interface DoctorDirectoryEntry extends PublicUser {
  doctorId: number | null;
  specialization: string | null;
}

export interface StaffDirectoryCounts {
  total: number;
  admins: number;
  receptionists: number;
  doctors: number;
}

export interface ClinicStaffDirectory {
  counts: StaffDirectoryCounts;
  admins: PublicUser[];
  receptionists: PublicUser[];
  doctors: DoctorDirectoryEntry[];
}

export interface DoctorSummary {
  id: number;
  clinicId: number;
  userId: number;
  name: string;
  specialization: string;
}

export interface QueueListItem {
  id: number;
  publicId: string;
  doctorId: number;
  doctorName: string;
  specialization: string;
  queueDate: string;
  status: QueueStatus;
  lastTokenNumber: number;
}

export interface QueueRecord {
  id: number;
  publicId: string;
  doctorId: number;
  queueDate: string;
  status: QueueStatus;
  lastTokenNumber: number;
}

export interface QueueTokenRecord {
  publicId: string;
  tokenNumber: number;
  patientName: string;
  patientPhone: string;
  patientEmail: string | null;
  status: TokenStatus;
  source: TokenSource;
  isPriority: boolean;
  notifiedAt: string | null;
  calledAt: string | null;
  completedAt: string | null;
  createdAt: string;
}

export interface QueueTokensDetail {
  queue: QueueListItem;
  tokens: QueueTokenRecord[];
}

export type CreateStaffPayload =
  | {
      name: string;
      email: string;
      password: string;
      role: "receptionist";
    }
  | {
      name: string;
      email: string;
      password: string;
      role: "doctor";
      specialization: string;
    };

export interface CreateQueuePayload {
  doctorId: number;
}

export interface UpdateQueueStatusPayload {
  status: QueueStatus;
}

export interface CreateStaffTokenPayload {
  patientName: string;
  patientPhone: string;
  patientEmail?: string;
  source: TokenSource;
  isPriority: boolean;
}

export interface PublicQueueDetails {
  publicId: string;
  queueDate: string;
  status: QueueStatus;
  clinicName: string;
  clinicAddress: string;
  doctorName: string;
  specialization: string;
  waitingCount: number;
  currentTokenNumber: number | null;
}

export interface PublicDisplayNowServing {
  tokenNumber: number;
  isPriority: boolean;
  calledAt: string | null;
  notifiedAt: string | null;
}

export interface PublicDisplayUpNextItem {
  tokenNumber: number;
  isPriority: boolean;
}

export interface PublicQueueDisplayBoard {
  queue: Omit<PublicQueueDetails, "currentTokenNumber">;
  nowServing: PublicDisplayNowServing | null;
  upNext: PublicDisplayUpNextItem[];
}

export interface PublicTokenStatus {
  publicId: string;
  tokenNumber: number;
  status: TokenStatus;
  calledAt?: string | null;
  notifiedAt?: string | null;
  createdAt: string;
  position?: number | null;
  clinicName?: string;
  doctorName?: string;
  specialization?: string;
  queueStatus?: QueueStatus;
}

export interface NotificationDelivery {
  channel: "email" | "none";
  delivered: boolean;
  reason?: string;
}

export interface JoinPublicQueuePayload {
  patientName: string;
  patientPhone: string;
  patientEmail?: string;
}

export interface UpdateClinicPayload {
  name: string;
  address: string;
  phone: string;
}

export interface UpdateStaffPayload {
  name: string;
  specialization?: string;
}

export interface ResetStaffPasswordPayload {
  newPassword: string;
}

export interface ReviewPasswordRequestPayload {
  note?: string;
}

export interface AdminPasswordRequestRecord extends PasswordRequestRecord {
  userId: number;
  staffName: string;
  staffEmail: string;
  staffRole: UserRole;
}

export type AnalyticsRange = "today" | "7d" | "30d";

export interface AnalyticsPeakHourSummary {
  hour: number;
  label: string;
  count: number;
}

export interface ClinicAnalyticsSummary {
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
}

export interface DailyAnalyticsPoint {
  date: string;
  total: number;
  completed: number;
  cancelledOrNoShow: number;
  active: number;
  avgWaitMinutes: number | null;
}

export interface PeakHourPoint {
  hour: number;
  label: string;
  count: number;
}

export interface DoctorAnalyticsRow {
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
}

export interface ClinicAnalyticsReport {
  range: AnalyticsRange;
  startDate: string;
  endDate: string;
  timezone: "Asia/Kolkata";
  summary: ClinicAnalyticsSummary;
  daily: DailyAnalyticsPoint[];
  peakHours: PeakHourPoint[];
  doctors: DoctorAnalyticsRow[];
}

export type AuditCategory =
  | "clinic"
  | "staff"
  | "password"
  | "queue"
  | "token"
  | "schedule"
  | "visit_request";

export interface AuditLogEntry {
  id: number;
  clinicId: number;
  actorUserId: number | null;
  actorName: string;
  actorRole: UserRole | null;
  category: AuditCategory;
  action: string;
  summary: string;
  entityType: string;
  entityId: string;
  metadata: Record<string, string | number | boolean | null>;
  createdAt: string;
}

export interface AuditLogsPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface AuditLogsPageResult {
  logs: AuditLogEntry[];
  pagination: AuditLogsPagination;
}

export interface ListAuditLogsParams {
  category?: AuditCategory;
  page?: number;
  limit?: number;
}

export interface StaleCleanupResult {
  closedQueuesCount: number;
  cancelledTokensCount: number;
  closedQueueIds: number[];
}

export interface DoctorScheduleEntry {
  id: number;
  clinicId: number;
  doctorId: number;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  isActive: boolean;
}

export interface UpdateDoctorScheduleItem {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  isActive: boolean;
}

export type VisitRequestStatus = "pending" | "assigned" | "cancelled";

export interface PublicClinicCheckInInfo {
  publicId: string;
  name: string;
  address: string;
  openQueuesCount: number;
  doctors: Array<{
    id: number;
    name: string;
    specialization: string;
  }>;
}

export interface CreatePublicVisitRequestPayload {
  patientName: string;
  patientPhone: string;
  patientEmail?: string;
  reason: string;
  preferredDoctorId?: number;
}

export interface PublicVisitRequestDetails {
  publicId: string;
  status: VisitRequestStatus;
  clinicName: string;
  clinicAddress?: string;
  pendingPosition?: number | null;
  assignedDoctorName?: string | null;
  assignedSpecialization?: string | null;
  assignedTokenPublicId?: string | null;
  assignedTokenNumber?: number | null;
  assignedAt?: string | null;
  createdAt: string;
}

export interface StaffVisitRequestRecord {
  id: number;
  publicId: string;
  clinicId: number;
  patientName: string;
  patientPhone: string;
  patientEmail: string | null;
  reason: string;
  preferredDoctorId: number | null;
  preferredDoctorName: string | null;
  status: VisitRequestStatus;
  assignedDoctorId: number | null;
  assignedDoctorName: string | null;
  assignedSpecialization: string | null;
  assignedQueueId: number | null;
  assignedTokenPublicId: string | null;
  assignedTokenNumber: number | null;
  assignedAt: string | null;
  createdAt: string;
}

export interface AssignVisitRequestPayload {
  queueId: number;
  source: TokenSource;
  isPriority: boolean;
}
