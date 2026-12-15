import { useEffect } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import {
  AdminOnlyRoute,
  ProtectedRoute,
  PublicOnlyRoute,
} from "@/components/auth/RouteGuards";
import { AnalyticsPage } from "@/pages/dashboard/AnalyticsPage";
import { LiveMonitorPage } from "@/pages/dashboard/LiveMonitorPage";
import { OverviewPage } from "@/pages/dashboard/OverviewPage";
import { QueuesPage } from "@/pages/dashboard/QueuesPage";
import { SettingsPage } from "@/pages/dashboard/SettingsPage";
import { StaffPage } from "@/pages/dashboard/StaffPage";
import { LoginPage } from "@/pages/LoginPage";
import {
  PublicQueueJoinPage,
  PublicTokenTrackerPage,
} from "@/pages/PublicQueuePages";
import { RegisterPage } from "@/pages/RegisterPage";
import { useAppDispatch } from "@/store/hooks";
import { fetchCurrentUser } from "@/store/slices/authSlice";

export function App() {
  const dispatch = useAppDispatch();

  useEffect(() => {
    void dispatch(fetchCurrentUser());
  }, [dispatch]);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/q/:publicId" element={<PublicQueueJoinPage />} />
        <Route path="/t/:publicId" element={<PublicTokenTrackerPage />} />

        <Route element={<PublicOnlyRoute />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>

        <Route element={<ProtectedRoute />}>
          <Route path="/" element={<OverviewPage />} />
          <Route path="/queues" element={<QueuesPage />} />
          <Route path="/monitor" element={<LiveMonitorPage />} />
          <Route path="/settings" element={<SettingsPage />} />

          <Route element={<AdminOnlyRoute />}>
            <Route path="/staff" element={<StaffPage />} />
            <Route path="/analytics" element={<AnalyticsPage />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
