import { configureStore } from "@reduxjs/toolkit";
import {
  registerTokenGetter,
  registerUnauthorizedHandler,
} from "@/api/axios";
import authReducer, { forceLogout } from "@/store/slices/authSlice";
import dashboardReducer from "@/store/slices/dashboardSlice";

export const store = configureStore({
  reducer: {
    auth: authReducer,
    dashboard: dashboardReducer,
  },
});

registerTokenGetter(() => store.getState().auth.token);
registerUnauthorizedHandler(() => {
  store.dispatch(forceLogout());
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
