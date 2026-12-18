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

export interface PublicTokenStatus {
  publicId: string;
  tokenNumber: number;
  status: TokenStatus;
  createdAt: string;
  position?: number | null;
}

export interface JoinPublicQueuePayload {
  patientName: string;
  patientPhone: string;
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
