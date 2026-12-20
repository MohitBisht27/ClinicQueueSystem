import type { TokenSource } from "./queue.types.js";

export type VisitRequestStatus = "pending" | "assigned" | "cancelled";

export type CreatePublicVisitRequestInput = {
  patientName: string;
  patientPhone: string;
  patientEmail?: string;
  reason: string;
  preferredDoctorId?: number;
};

export type AssignVisitRequestInput = {
  queueId: number;
  source: TokenSource;
  isPriority: boolean;
};
