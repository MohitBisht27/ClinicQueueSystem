import { createAsyncThunk, createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { extractApiError } from "@/api/axios";
import { clinicApi } from "@/api/clinic.api";
import { queueApi } from "@/api/queue.api";
import { staffApi } from "@/api/staff.api";
import { visitRequestApi } from "@/api/visitRequest.api";
import { forceLogout, logoutUser } from "@/store/slices/authSlice";
import type { ApiErrorPayload, PublicUser } from "@/types/auth.types";
import type {
  AdminPasswordRequestRecord,
  ClinicProfile,
  ClinicStaffDirectory,
  CreateStaffPayload,
  CreateStaffTokenPayload,
  DoctorScheduleEntry,
  DoctorSummary,
  NotificationDelivery,
  QueueListItem,
  QueueStatus,
  QueueTokenRecord,
  QueueTokensDetail,
  ResetStaffPasswordPayload,
  StaleCleanupResult,
  UpdateClinicPayload,
  UpdateDoctorScheduleItem,
  UpdateStaffPayload,
} from "@/types/dashboard.types";

const OVERVIEW_STALE_MS = 10_000;

interface DashboardState {
  clinic: ClinicProfile | null;
  directory: ClinicStaffDirectory | null;
  passwordRequests: AdminPasswordRequestRecord[];
  schedules: DoctorScheduleEntry[];
  pendingVisitRequestsCount: number;
  doctors: DoctorSummary[];
  queues: QueueListItem[];
  tokensByQueueId: Record<number, QueueTokenRecord[]>;
  selectedQueueId: number | null;
  loadingTokensQueueId: number | null;
  isLoadingOverview: boolean;
  isMutating: boolean;
  lastSyncedAt: string | null;
  error: ApiErrorPayload | null;
}

const initialState: DashboardState = {
  clinic: null,
  directory: null,
  passwordRequests: [],
  schedules: [],
  pendingVisitRequestsCount: 0,
  doctors: [],
  queues: [],
  tokensByQueueId: {},
  selectedQueueId: null,
  loadingTokensQueueId: null,
  isLoadingOverview: false,
  isMutating: false,
  lastSyncedAt: null,
  error: null,
};

export const fetchDashboardOverview = createAsyncThunk<
  {
    clinic: ClinicProfile;
    directory: ClinicStaffDirectory | null;
    passwordRequests: AdminPasswordRequestRecord[];
    schedules: DoctorScheduleEntry[];
    pendingVisitRequestsCount: number;
    doctors: DoctorSummary[];
    queues: QueueListItem[];
    tokensByQueueId: Record<number, QueueTokenRecord[]>;
    defaultQueueId: number | null;
  },
  { force?: boolean } | undefined,
  { rejectValue: ApiErrorPayload }
>(
  "dashboard/fetchOverview",
  async (_, { getState, rejectWithValue }) => {
    try {
      const state = getState() as {
        auth?: { user?: PublicUser | null };
        dashboard?: DashboardState;
      };
      const isAdmin = state.auth?.user?.role === "admin";
      const isDoctor = state.auth?.user?.role === "doctor";
      const canDesk = isAdmin || state.auth?.user?.role === "receptionist";
      const userId = state.auth?.user?.id;
      const selectedId = state.dashboard?.selectedQueueId ?? null;

      const [
        clinicRes,
        dirRes,
        pwReqRes,
        schedulesRes,
        visitReqRes,
        doctorsRes,
        queuesRes,
      ] = await Promise.all([
        clinicApi.getMyClinic(),
        isAdmin ? clinicApi.getStaffDirectory() : Promise.resolve(null),
        isAdmin ? staffApi.listPasswordRequests() : Promise.resolve(null),
        clinicApi.listSchedules(),
        canDesk
          ? visitRequestApi.listVisitRequests("pending")
          : Promise.resolve(null),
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

      const accessibleQueues = queuesRes.data.queues.filter(
        (q) => !isDoctor || ownDoctorIds.has(q.doctorId),
      );
      const accessibleTodaysQueues = accessibleQueues.filter(
        (q) => q.queueDate === todayStr,
      );
      const queuesToRefresh = accessibleQueues.filter(
        (q) => q.queueDate === todayStr || q.id === selectedId,
      );

      const tokenEntries = await Promise.all(
        queuesToRefresh.map(async (q) => {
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
        passwordRequests: pwReqRes ? pwReqRes.data.requests : [],
        schedules: schedulesRes.data.schedules,
        pendingVisitRequestsCount: visitReqRes
          ? visitReqRes.data.visitRequests.length
          : 0,
        doctors: doctorsRes.data.doctors,
        queues: queuesRes.data.queues,
        tokensByQueueId,
        defaultQueueId:
          accessibleTodaysQueues[0]?.id ?? accessibleQueues[0]?.id ?? null,
      };
    } catch (error) {
      return rejectWithValue(extractApiError(error));
    }
  },
  {
    condition: (arg, { getState }) => {
      const state = getState() as { dashboard: DashboardState };
      if (state.dashboard.isLoadingOverview) {
        return false;
      }
      if (arg?.force) {
        return true;
      }
      if (state.dashboard.clinic && state.dashboard.lastSyncedAt) {
        const ageMs =
          Date.now() - new Date(state.dashboard.lastSyncedAt).getTime();
        if (ageMs < OVERVIEW_STALE_MS) {
          return false;
        }
      }
      return true;
    },
  },
);

export const fetchQueueTokens = createAsyncThunk<
  QueueTokensDetail,
  number,
  { rejectValue: ApiErrorPayload }
>(
  "dashboard/fetchQueueTokens",
  async (queueId, { rejectWithValue }) => {
    try {
      const res = await queueApi.getQueueTokens(queueId);
      return res.data;
    } catch (error) {
      return rejectWithValue(extractApiError(error));
    }
  },
  {
    condition: (queueId, { getState }) => {
      const state = getState() as { dashboard: DashboardState };
      return state.dashboard.loadingTokensQueueId !== queueId;
    },
  },
);

export const createStaffMember = createAsyncThunk<
  PublicUser,
  CreateStaffPayload,
  { rejectValue: ApiErrorPayload }
>("dashboard/createStaff", async (payload, { dispatch, rejectWithValue }) => {
  try {
    const res = await staffApi.createStaff(payload);
    await dispatch(fetchDashboardOverview({ force: true }));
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
      await dispatch(fetchDashboardOverview({ force: true }));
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
    await dispatch(fetchDashboardOverview({ force: true }));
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
      await dispatch(fetchDashboardOverview({ force: true }));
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
  { queueId: number; token: QueueTokenRecord; delivery?: NotificationDelivery },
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
      return {
        queueId,
        token: res.data.token,
        delivery: res.data.delivery,
      };
    } catch (error) {
      return rejectWithValue(extractApiError(error));
    }
  },
);

export const updateClinicDetails = createAsyncThunk<
  ClinicProfile,
  UpdateClinicPayload,
  { rejectValue: ApiErrorPayload }
>("dashboard/updateClinic", async (payload, { dispatch, rejectWithValue }) => {
  try {
    const res = await clinicApi.updateMyClinic(payload);
    await dispatch(fetchDashboardOverview({ force: true }));
    return res.data.clinic;
  } catch (error) {
    return rejectWithValue(extractApiError(error));
  }
});

export const updateStaffMember = createAsyncThunk<
  PublicUser,
  { staffId: number; payload: UpdateStaffPayload },
  { rejectValue: ApiErrorPayload }
>(
  "dashboard/updateStaff",
  async ({ staffId, payload }, { dispatch, rejectWithValue }) => {
    try {
      const res = await staffApi.updateStaff(staffId, payload);
      await dispatch(fetchDashboardOverview({ force: true }));
      return res.data.user;
    } catch (error) {
      return rejectWithValue(extractApiError(error));
    }
  },
);

export const reactivateStaffMember = createAsyncThunk<
  PublicUser,
  number,
  { rejectValue: ApiErrorPayload }
>(
  "dashboard/reactivateStaff",
  async (staffId, { dispatch, rejectWithValue }) => {
    try {
      const res = await staffApi.reactivateStaff(staffId);
      await dispatch(fetchDashboardOverview({ force: true }));
      return res.data.user;
    } catch (error) {
      return rejectWithValue(extractApiError(error));
    }
  },
);

export const resetStaffPassword = createAsyncThunk<
  PublicUser,
  { staffId: number; payload: ResetStaffPasswordPayload },
  { rejectValue: ApiErrorPayload }
>(
  "dashboard/resetStaffPassword",
  async ({ staffId, payload }, { dispatch, rejectWithValue }) => {
    try {
      const res = await staffApi.resetStaffPassword(staffId, payload);
      await dispatch(fetchDashboardOverview({ force: true }));
      return res.data.user;
    } catch (error) {
      return rejectWithValue(extractApiError(error));
    }
  },
);

export const approveStaffPasswordRequest = createAsyncThunk<
  AdminPasswordRequestRecord,
  { requestId: number; note?: string },
  { rejectValue: ApiErrorPayload }
>(
  "dashboard/approvePasswordRequest",
  async ({ requestId, note }, { dispatch, rejectWithValue }) => {
    try {
      const res = await staffApi.approvePasswordRequest(requestId, { note });
      await dispatch(fetchDashboardOverview({ force: true }));
      return res.data.request;
    } catch (error) {
      return rejectWithValue(extractApiError(error));
    }
  },
);

export const rejectStaffPasswordRequest = createAsyncThunk<
  AdminPasswordRequestRecord,
  { requestId: number; note?: string },
  { rejectValue: ApiErrorPayload }
>(
  "dashboard/rejectPasswordRequest",
  async ({ requestId, note }, { dispatch, rejectWithValue }) => {
    try {
      const res = await staffApi.rejectPasswordRequest(requestId, { note });
      await dispatch(fetchDashboardOverview({ force: true }));
      return res.data.request;
    } catch (error) {
      return rejectWithValue(extractApiError(error));
    }
  },
);

export const cleanupStaleQueues = createAsyncThunk<
  StaleCleanupResult,
  void,
  { rejectValue: ApiErrorPayload }
>("dashboard/cleanupStaleQueues", async (_, { dispatch, rejectWithValue }) => {
  try {
    const res = await queueApi.cleanupStaleQueues();
    await dispatch(fetchDashboardOverview({ force: true }));
    return res.data;
  } catch (error) {
    return rejectWithValue(extractApiError(error));
  }
});

export const saveDoctorSchedules = createAsyncThunk<
  DoctorScheduleEntry[],
  { doctorId: number; schedules: UpdateDoctorScheduleItem[] },
  { rejectValue: ApiErrorPayload }
>(
  "dashboard/saveDoctorSchedules",
  async ({ doctorId, schedules }, { dispatch, rejectWithValue }) => {
    try {
      const res = await clinicApi.updateDoctorSchedules(doctorId, schedules);
      await dispatch(fetchDashboardOverview({ force: true }));
      return res.data.schedules;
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
        state.passwordRequests = action.payload.passwordRequests;
        state.schedules = action.payload.schedules;
        state.pendingVisitRequestsCount =
          action.payload.pendingVisitRequestsCount;
        state.doctors = action.payload.doctors;
        state.queues = action.payload.queues;
        state.tokensByQueueId = {
          ...state.tokensByQueueId,
          ...action.payload.tokensByQueueId,
        };
        state.lastSyncedAt = new Date().toISOString();
        if (state.selectedQueueId === null) {
          state.selectedQueueId = action.payload.defaultQueueId;
        }
      })
      .addCase(fetchDashboardOverview.rejected, (state, action) => {
        state.isLoadingOverview = false;
        state.error = action.payload ?? {
          message: "Failed to load dashboard data",
          errors: [],
        };
      })
      .addCase(fetchQueueTokens.pending, (state, action) => {
        state.loadingTokensQueueId = action.meta.arg;
      })
      .addCase(fetchQueueTokens.fulfilled, (state, action) => {
        state.loadingTokensQueueId = null;
        state.tokensByQueueId[action.payload.queue.id] = action.payload.tokens;
        const idx = state.queues.findIndex(
          (q) => q.id === action.payload.queue.id,
        );
        if (idx !== -1) {
          state.queues[idx] = action.payload.queue;
        }
        state.lastSyncedAt = new Date().toISOString();
      })
      .addCase(fetchQueueTokens.rejected, (state) => {
        state.loadingTokensQueueId = null;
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
          action.type !== fetchDashboardOverview.rejected.type &&
          action.type !== fetchQueueTokens.rejected.type,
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
