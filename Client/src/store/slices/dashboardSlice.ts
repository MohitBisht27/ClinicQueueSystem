import { createAsyncThunk, createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { extractApiError } from "@/api/axios";
import { clinicApi } from "@/api/clinic.api";
import { queueApi } from "@/api/queue.api";
import { staffApi } from "@/api/staff.api";
import { forceLogout, logoutUser } from "@/store/slices/authSlice";
import type { ApiErrorPayload, PublicUser } from "@/types/auth.types";
import type {
  ClinicProfile,
  ClinicStaffDirectory,
  CreateStaffPayload,
  CreateStaffTokenPayload,
  DoctorSummary,
  QueueListItem,
  QueueStatus,
  QueueTokenRecord,
  QueueTokensDetail,
} from "@/types/dashboard.types";

interface DashboardState {
  clinic: ClinicProfile | null;
  directory: ClinicStaffDirectory | null;
  doctors: DoctorSummary[];
  queues: QueueListItem[];
  tokensByQueueId: Record<number, QueueTokenRecord[]>;
  selectedQueueId: number | null;
  isLoadingOverview: boolean;
  isMutating: boolean;
  lastSyncedAt: string | null;
  error: ApiErrorPayload | null;
}

const initialState: DashboardState = {
  clinic: null,
  directory: null,
  doctors: [],
  queues: [],
  tokensByQueueId: {},
  selectedQueueId: null,
  isLoadingOverview: false,
  isMutating: false,
  lastSyncedAt: null,
  error: null,
};

export const fetchDashboardOverview = createAsyncThunk<
  {
    clinic: ClinicProfile;
    directory: ClinicStaffDirectory | null;
    doctors: DoctorSummary[];
    queues: QueueListItem[];
    tokensByQueueId: Record<number, QueueTokenRecord[]>;
  },
  void,
  { rejectValue: ApiErrorPayload }
>("dashboard/fetchOverview", async (_, { getState, rejectWithValue }) => {
  try {
    const state = getState() as { auth?: { user?: PublicUser | null } };
    const isAdmin = state.auth?.user?.role === "admin";
    const isDoctor = state.auth?.user?.role === "doctor";
    const userId = state.auth?.user?.id;

    const [clinicRes, dirRes, doctorsRes, queuesRes] = await Promise.all([
      clinicApi.getMyClinic(),
      isAdmin ? clinicApi.getStaffDirectory() : Promise.resolve(null),
      clinicApi.listDoctors(),
      queueApi.listQueues(),
    ]);

    const todayStr = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
    }).format(new Date());

    const ownDoctorIds = new Set(
      doctorsRes.data.doctors
        .filter((d) => d.userId === userId)
        .map((d) => d.id),
    );

    const accessibleTodaysQueues = queuesRes.data.queues.filter(
      (q) =>
        q.queueDate === todayStr && (!isDoctor || ownDoctorIds.has(q.doctorId)),
    );

    const tokenEntries = await Promise.all(
      accessibleTodaysQueues.map(async (q) => {
        const detail = await queueApi.getQueueTokens(q.id);
        return [q.id, detail.data.tokens] as const;
      }),
    );

    const tokensByQueueId: Record<number, QueueTokenRecord[]> = {};
    for (const [id, tokens] of tokenEntries) {
      tokensByQueueId[id] = tokens;
    }

    return {
      clinic: clinicRes.data.clinic,
      directory: dirRes ? dirRes.data : null,
      doctors: doctorsRes.data.doctors,
      queues: queuesRes.data.queues,
      tokensByQueueId,
    };
  } catch (error) {
    return rejectWithValue(extractApiError(error));
  }
});

export const fetchQueueTokens = createAsyncThunk<
  QueueTokensDetail,
  number,
  { rejectValue: ApiErrorPayload }
>("dashboard/fetchQueueTokens", async (queueId, { rejectWithValue }) => {
  try {
    const res = await queueApi.getQueueTokens(queueId);
    return res.data;
  } catch (error) {
    return rejectWithValue(extractApiError(error));
  }
});

export const createStaffMember = createAsyncThunk<
  PublicUser,
  CreateStaffPayload,
  { rejectValue: ApiErrorPayload }
>("dashboard/createStaff", async (payload, { dispatch, rejectWithValue }) => {
  try {
    const res = await staffApi.createStaff(payload);
    void dispatch(fetchDashboardOverview());
    return res.data.user;
  } catch (error) {
    return rejectWithValue(extractApiError(error));
  }
});

export const deactivateStaffMember = createAsyncThunk<
  PublicUser,
  number,
  { rejectValue: ApiErrorPayload }
>(
  "dashboard/deactivateStaff",
  async (staffId, { dispatch, rejectWithValue }) => {
    try {
      const res = await staffApi.deactivateStaff(staffId);
      void dispatch(fetchDashboardOverview());
      return res.data.user;
    } catch (error) {
      return rejectWithValue(extractApiError(error));
    }
  },
);

export const openDoctorQueue = createAsyncThunk<
  number,
  number,
  { rejectValue: ApiErrorPayload }
>("dashboard/openQueue", async (doctorId, { dispatch, rejectWithValue }) => {
  try {
    const res = await queueApi.openQueue({ doctorId });
    await dispatch(fetchDashboardOverview());
    return res.data.id;
  } catch (error) {
    return rejectWithValue(extractApiError(error));
  }
});

export const changeQueueStatus = createAsyncThunk<
  { queueId: number; status: QueueStatus },
  { queueId: number; status: QueueStatus },
  { rejectValue: ApiErrorPayload }
>(
  "dashboard/changeQueueStatus",
  async ({ queueId, status }, { dispatch, rejectWithValue }) => {
    try {
      await queueApi.updateQueueStatus(queueId, status);
      await dispatch(fetchDashboardOverview());
      return { queueId, status };
    } catch (error) {
      return rejectWithValue(extractApiError(error));
    }
  },
);

export const issueStaffToken = createAsyncThunk<
  { queueId: number; token: QueueTokenRecord },
  { queueId: number; payload: CreateStaffTokenPayload },
  { rejectValue: ApiErrorPayload }
>(
  "dashboard/issueStaffToken",
  async ({ queueId, payload }, { dispatch, rejectWithValue }) => {
    try {
      const res = await queueApi.createStaffToken(queueId, payload);
      await dispatch(fetchQueueTokens(queueId));
      return { queueId, token: res.data.token };
    } catch (error) {
      return rejectWithValue(extractApiError(error));
    }
  },
);

export const callNextQueueToken = createAsyncThunk<
  { queueId: number; token: QueueTokenRecord },
  number,
  { rejectValue: ApiErrorPayload }
>(
  "dashboard/callNextToken",
  async (queueId, { dispatch, rejectWithValue }) => {
    try {
      const res = await queueApi.callNextToken(queueId);
      await dispatch(fetchQueueTokens(queueId));
      return { queueId, token: res.data.token };
    } catch (error) {
      return rejectWithValue(extractApiError(error));
    }
  },
);

export const performTokenAction = createAsyncThunk<
  { queueId: number; token: QueueTokenRecord },
  {
    queueId: number;
    tokenPublicId: string;
    action: "skip" | "complete" | "cancel" | "no-show" | "notified";
  },
  { rejectValue: ApiErrorPayload }
>(
  "dashboard/performTokenAction",
  async ({ queueId, tokenPublicId, action }, { dispatch, rejectWithValue }) => {
    try {
      const actionMap = {
        skip: queueApi.skipToken,
        complete: queueApi.completeToken,
        cancel: queueApi.cancelToken,
        "no-show": queueApi.noShowToken,
        notified: queueApi.notifyToken,
      } as const;
      const res = await actionMap[action](queueId, tokenPublicId);
      await dispatch(fetchQueueTokens(queueId));
      return { queueId, token: res.data.token };
    } catch (error) {
      return rejectWithValue(extractApiError(error));
    }
  },
);

const dashboardSlice = createSlice({
  name: "dashboard",
  initialState,
  reducers: {
    setSelectedQueueId(state, action: PayloadAction<number | null>) {
      state.selectedQueueId = action.payload;
    },
    clearDashboardError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchDashboardOverview.pending, (state) => {
        state.isLoadingOverview = true;
        state.error = null;
      })
      .addCase(fetchDashboardOverview.fulfilled, (state, action) => {
        state.isLoadingOverview = false;
        state.clinic = action.payload.clinic;
        state.directory = action.payload.directory;
        state.doctors = action.payload.doctors;
        state.queues = action.payload.queues;
        state.tokensByQueueId = {
          ...state.tokensByQueueId,
          ...action.payload.tokensByQueueId,
        };
        state.lastSyncedAt = new Date().toISOString();
        if (
          state.selectedQueueId === null &&
          action.payload.queues.length > 0
        ) {
          state.selectedQueueId = action.payload.queues[0]?.id ?? null;
        }
      })
      .addCase(fetchDashboardOverview.rejected, (state, action) => {
        state.isLoadingOverview = false;
        state.error = action.payload ?? {
          message: "Failed to load dashboard data",
          errors: [],
        };
      })
      .addCase(fetchQueueTokens.fulfilled, (state, action) => {
        state.tokensByQueueId[action.payload.queue.id] = action.payload.tokens;
        const idx = state.queues.findIndex(
          (q) => q.id === action.payload.queue.id,
        );
        if (idx !== -1) {
          state.queues[idx] = action.payload.queue;
        }
        state.lastSyncedAt = new Date().toISOString();
      })
      .addCase(forceLogout, () => initialState)
      .addCase(logoutUser.fulfilled, () => initialState)
      .addCase(logoutUser.rejected, () => initialState)
      .addMatcher(
        (action) =>
          action.type.startsWith("dashboard/") &&
          action.type.endsWith("/pending") &&
          action.type !== fetchDashboardOverview.pending.type &&
          action.type !== fetchQueueTokens.pending.type,
        (state) => {
          state.isMutating = true;
          state.error = null;
        },
      )
      .addMatcher(
        (action) =>
          action.type.startsWith("dashboard/") &&
          action.type.endsWith("/fulfilled") &&
          action.type !== fetchDashboardOverview.fulfilled.type &&
          action.type !== fetchQueueTokens.fulfilled.type,
        (state) => {
          state.isMutating = false;
        },
      )
      .addMatcher(
        (action): action is PayloadAction<ApiErrorPayload | undefined> =>
          action.type.startsWith("dashboard/") &&
          action.type.endsWith("/rejected") &&
          action.type !== fetchDashboardOverview.rejected.type,
        (state, action) => {
          state.isMutating = false;
          state.error = action.payload ?? {
            message: "Operation failed",
            errors: [],
          };
        },
      );
  },
});

export const { clearDashboardError, setSelectedQueueId } =
  dashboardSlice.actions;
export default dashboardSlice.reducer;
