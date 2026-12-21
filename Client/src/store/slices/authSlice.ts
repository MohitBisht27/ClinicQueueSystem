import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { authApi } from "@/api/auth.api";
import { extractApiError } from "@/api/axios";
import type {
  ApiErrorPayload,
  AuthSessionData,
  ChangePasswordPayload,
  CurrentUserData,
  LoginPayload,
  PublicUser,
  RegisterPayload,
} from "@/types/auth.types";

interface AuthState {
  user: PublicUser | null;
  token: string | null;
  status: "idle" | "loading" | "succeeded" | "failed";
  isBootstrapping: boolean;
  error: ApiErrorPayload | null;
}

const initialState: AuthState = {
  user: null,
  token: null,
  status: "idle",
  isBootstrapping: true,
  error: null,
};

export const loginUser = createAsyncThunk<
  AuthSessionData,
  LoginPayload,
  { rejectValue: ApiErrorPayload }
>("auth/login", async (payload, { rejectWithValue }) => {
  try {
    const response = await authApi.login(payload);
    return response.data;
  } catch (error) {
    return rejectWithValue(extractApiError(error));
  }
});

export const registerClinicAdmin = createAsyncThunk<
  AuthSessionData,
  RegisterPayload,
  { rejectValue: ApiErrorPayload }
>("auth/register", async (payload, { rejectWithValue }) => {
  try {
    const response = await authApi.register(payload);
    return response.data;
  } catch (error) {
    return rejectWithValue(extractApiError(error));
  }
});

export const fetchCurrentUser = createAsyncThunk<
  CurrentUserData,
  void,
  { rejectValue: ApiErrorPayload }
>("auth/me", async (_, { rejectWithValue }) => {
  try {
    const response = await authApi.me();
    if (!response?.data?.user || !response?.data?.token) {
      return rejectWithValue({
        message: "Invalid session response from server",
        errors: [],
      });
    }
    return response.data;
  } catch (error) {
    return rejectWithValue(extractApiError(error));
  }
});

export const logoutUser = createAsyncThunk<void, void>(
  "auth/logout",
  async () => {
    try {
      await authApi.logout();
    } catch {
      // Clear in-memory session even if server session already expired
    }
  },
);

export const changeUserPassword = createAsyncThunk<
  AuthSessionData,
  ChangePasswordPayload,
  { rejectValue: ApiErrorPayload }
>("auth/changePassword", async (payload, { rejectWithValue }) => {
  try {
    const response = await authApi.changePassword(payload);
    return response.data;
  } catch (error) {
    return rejectWithValue(extractApiError(error));
  }
});

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    clearAuthError(state) {
      state.error = null;
    },
    forceLogout(state) {
      state.user = null;
      state.token = null;
      state.status = "idle";
      state.isBootstrapping = false;
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Login
      .addCase(loginUser.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.token = action.payload.token;
        state.user = action.payload.user;
        state.isBootstrapping = false;
        state.error = null;
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload ?? {
          message: "Login failed",
          errors: [],
        };
      })
      // Register
      .addCase(registerClinicAdmin.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(registerClinicAdmin.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.token = action.payload.token;
        state.user = action.payload.user;
        state.isBootstrapping = false;
        state.error = null;
      })
      .addCase(registerClinicAdmin.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload ?? {
          message: "Registration failed",
          errors: [],
        };
      })
      // Fetch current user (/me) via HttpOnly session cookie
      .addCase(fetchCurrentUser.pending, (state) => {
        state.isBootstrapping = true;
      })
      .addCase(fetchCurrentUser.fulfilled, (state, action) => {
        state.user = action.payload?.user ?? null;
        state.token = action.payload?.token ?? null;
        state.isBootstrapping = false;
        state.error = null;
      })
      .addCase(fetchCurrentUser.rejected, (state) => {
        state.user = null;
        state.token = null;
        state.isBootstrapping = false;
      })
      // Logout
      .addCase(logoutUser.pending, (state) => {
        state.status = "loading";
      })
      .addCase(logoutUser.fulfilled, (state) => {
        state.user = null;
        state.token = null;
        state.status = "idle";
        state.isBootstrapping = false;
        state.error = null;
      })
      .addCase(logoutUser.rejected, (state) => {
        state.user = null;
        state.token = null;
        state.status = "idle";
        state.isBootstrapping = false;
        state.error = null;
      })
      .addCase(changeUserPassword.fulfilled, (state, action) => {
        state.token = action.payload.token;
        state.user = action.payload.user;
      });
  },
});

export const { clearAuthError, forceLogout } = authSlice.actions;
export default authSlice.reducer;
