import apiClient from "@/api/axios";
import type {
  ApiSuccessResponse,
  AuthSessionData,
  ChangePasswordPayload,
  CreatePasswordRequestPayload,
  CurrentUserData,
  ForgotPasswordPayload,
  LoginPayload,
  PasswordRequestRecord,
  RegisterPayload,
  ResetPasswordPayload,
} from "@/types/auth.types";

export const authApi = {
  async login(payload: LoginPayload): Promise<ApiSuccessResponse<AuthSessionData>> {
    const { data } = await apiClient.post<ApiSuccessResponse<AuthSessionData>>(
      "/login",
      payload,
    );
    return data;
  },

  async register(
    payload: RegisterPayload,
  ): Promise<ApiSuccessResponse<AuthSessionData>> {
    const { data } = await apiClient.post<ApiSuccessResponse<AuthSessionData>>(
      "/register",
      payload,
    );
    return data;
  },

  async me(): Promise<ApiSuccessResponse<CurrentUserData>> {
    const { data } = await apiClient.get<ApiSuccessResponse<CurrentUserData>>("/me");
    return data;
  },

  async logout(): Promise<ApiSuccessResponse<null>> {
    const { data } = await apiClient.post<ApiSuccessResponse<null>>("/logout");
    return data;
  },

  async changePassword(
    payload: ChangePasswordPayload,
  ): Promise<ApiSuccessResponse<AuthSessionData>> {
    const { data } = await apiClient.patch<ApiSuccessResponse<AuthSessionData>>(
      "/me/password",
      payload,
    );
    return data;
  },

  async forgotPassword(
    payload: ForgotPasswordPayload,
  ): Promise<ApiSuccessResponse<null>> {
    const { data } = await apiClient.post<ApiSuccessResponse<null>>(
      "/forgot-password",
      payload,
    );
    return data;
  },

  async resetPassword(
    payload: ResetPasswordPayload,
  ): Promise<ApiSuccessResponse<null>> {
    const { data } = await apiClient.post<ApiSuccessResponse<null>>(
      "/reset-password",
      payload,
    );
    return data;
  },

  async createPasswordRequest(
    payload: CreatePasswordRequestPayload,
  ): Promise<ApiSuccessResponse<{ request: PasswordRequestRecord }>> {
    const { data } = await apiClient.post<
      ApiSuccessResponse<{ request: PasswordRequestRecord }>
    >("/me/password-request", payload);
    return data;
  },

  async listMyPasswordRequests(): Promise<
    ApiSuccessResponse<{ requests: PasswordRequestRecord[] }>
  > {
    const { data } = await apiClient.get<
      ApiSuccessResponse<{ requests: PasswordRequestRecord[] }>
    >("/me/password-requests");
    return data;
  },
};
