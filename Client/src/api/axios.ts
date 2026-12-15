import axios, { AxiosError } from "axios";
import type { ApiErrorPayload, ApiErrorResponse } from "@/types/auth.types";

type TokenGetter = () => string | null;
type UnauthorizedHandler = () => void;

let getTokenFromStore: TokenGetter = () => null;
let handleUnauthorized: UnauthorizedHandler | null = null;

export const registerTokenGetter = (getter: TokenGetter): void => {
  getTokenFromStore = getter;
};

export const registerUnauthorizedHandler = (
  handler: UnauthorizedHandler,
): void => {
  handleUnauthorized = handler;
};

const rawApiUrl = import.meta.env.VITE_API_URL?.trim();
const apiBaseUrl = rawApiUrl ? rawApiUrl.replace(/\/+$/, "") : "/api";

const apiClient = axios.create({
  baseURL: apiBaseUrl,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 15000,
});

apiClient.interceptors.request.use((config) => {
  const token = getTokenFromStore();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (error instanceof AxiosError && error.response?.status === 401) {
      const url = error.config?.url ?? "";
      const isAuthEndpoint =
        url.endsWith("/login") ||
        url.endsWith("/register") ||
        url.endsWith("/me");
      if (!isAuthEndpoint) {
        handleUnauthorized?.();
      }
    }
    return Promise.reject(error);
  },
);

export function extractApiError(error: unknown): ApiErrorPayload {
  if (error instanceof AxiosError) {
    const data = error.response?.data as Partial<ApiErrorResponse> | undefined;
    const statusCode = data?.statusCode ?? error.response?.status;

    if (data?.message) {
      return {
        message: data.message,
        errors: Array.isArray(data.errors) ? data.errors : [],
        statusCode,
      };
    }

    if (error.code === "ECONNABORTED") {
      return {
        message: "Request timed out. Please try again.",
        errors: [],
        statusCode,
      };
    }

    if (!error.response) {
      return {
        message: "Unable to reach the server. Please check your connection.",
        errors: [],
      };
    }

    return {
      message: error.message || "Request failed",
      errors: [],
      statusCode,
    };
  }

  if (error instanceof Error) {
    return { message: error.message, errors: [] };
  }

  return { message: "An unexpected error occurred", errors: [] };
}

export default apiClient;
