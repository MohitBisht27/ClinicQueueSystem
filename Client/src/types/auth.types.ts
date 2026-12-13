export type UserRole = "admin" | "receptionist" | "doctor";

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
