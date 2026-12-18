import type {
  passwordRequestStatusEnum,
  passwordRequestTypeEnum,
  roleEnum,
} from "../drizzle/schema.js";

export type UserRole = (typeof roleEnum.enumValues)[number];
export type PasswordRequestType =
  (typeof passwordRequestTypeEnum.enumValues)[number];
export type PasswordRequestStatus =
  (typeof passwordRequestStatusEnum.enumValues)[number];

export type AuthUser = {
  userId: number;
  clinicId: number;
  role: UserRole;
  tokenVersion: number;
};

export type TokenPayload = AuthUser;

export type RegisterInput = {
  name: string;
  email: string;
  password: string;
  clinicName: string;
  clinicAddress: string;
  clinicPhone: string;
};

export type LoginInput = {
  email: string;
  password: string;
};

export type ChangePasswordInput = {
  currentPassword: string;
  newPassword: string;
};

export type ForgotPasswordInput = {
  email: string;
};

export type ResetPasswordInput = {
  token: string;
  newPassword: string;
};

export type CreatePasswordRequestInput = {
  reason?: string;
};

export type ReviewPasswordRequestInput = {
  note?: string;
};
