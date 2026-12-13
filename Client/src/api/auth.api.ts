import apiClient from "@/api/axios";
import type {
  ApiSuccessResponse,
  AuthSessionData,
  CurrentUserData,
  LoginPayload,
  RegisterPayload,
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
};
