export type UserRole = "admin" | "receptionist" | "doctor";
export type PasswordRequestType = "change_permission" | "forgot_password";
export type PasswordRequestStatus =
  | "pending"
  | "approved"
  | "completed"
  | "rejected";

export interface PublicUser {
  id: number;
  clinicId: number;
  name: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  clinicName: string;
  clinicAddress: string;
  clinicPhone: string;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
}

export interface ForgotPasswordPayload {
  email: string;
}

export interface ResetPasswordPayload {
  token: string;
  newPassword: string;
}

export interface CreatePasswordRequestPayload {
  reason?: string;
}

export interface PasswordRequestRecord {
  id: number;
  requestType: PasswordRequestType;
  status: PasswordRequestStatus;
  reason: string | null;
  reviewNote: string | null;
  approvedExpiresAt: string | null;
  reviewedAt: string | null;
  completedAt: string | null;
  createdAt: string;
}

export interface AuthSessionData {
  token: string;
  user: PublicUser;
}

export interface CurrentUserData {
  user: PublicUser;
  token: string | null;
}

export interface ApiSuccessResponse<T> {
  statusCode: number;
  data: T;
  message: string;
  success: true;
}

export interface ApiErrorResponse {
  statusCode: number;
  data: null;
  success: false;
  message: string;
  errors?: string[];
}

export interface ApiErrorPayload {
  message: string;
  errors: string[];
  statusCode?: number;
}
