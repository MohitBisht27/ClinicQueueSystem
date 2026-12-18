import type {
  queueStatusEnum,
  tokenSourceEnum,
  tokenStatusEnum,
} from "../drizzle/schema.js";

export type QueueStatus = (typeof queueStatusEnum.enumValues)[number];
export type TokenStatus = (typeof tokenStatusEnum.enumValues)[number];
export type TokenSource = (typeof tokenSourceEnum.enumValues)[number];

export type CreateQueueInput = {
  doctorId: number;
};

export type UpdateQueueStatusInput = {
  status: QueueStatus;
};

export type JoinQueueInput = {
  patientName: string;
  patientPhone: string;
  patientEmail?: string;
};

export type CreateStaffTokenInput = JoinQueueInput & {
  source: TokenSource;
  isPriority: boolean;
};

export type CreateTokenInput = {
  queueId: number;
  patientName: string;
  patientPhone: string;
  patientEmail?: string;
  source?: TokenSource;
  isPriority?: boolean;
};
