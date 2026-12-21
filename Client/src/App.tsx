import { useEffect } from "react";
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";
import {
  AdminOnlyRoute,
  DeskOrAdminRoute,
  ProtectedRoute,
  PublicOnlyRoute,
} from "@/components/auth/RouteGuards";
import { AnalyticsPage } from "@/pages/dashboard/AnalyticsPage";
import { AuditLogsPage } from "@/pages/dashboard/AuditLogsPage";
import { LiveMonitorPage } from "@/pages/dashboard/LiveMonitorPage";
import { OverviewPage } from "@/pages/dashboard/OverviewPage";
import { QueuesPage } from "@/pages/dashboard/QueuesPage";
import { SettingsPage } from "@/pages/dashboard/SettingsPage";
import { StaffPage } from "@/pages/dashboard/StaffPage";
import { VisitRequestsPage } from "@/pages/dashboard/VisitRequestsPage";
import { ForgotPasswordPage } from "@/pages/ForgotPasswordPage";
import { LoginPage } from "@/pages/LoginPage";
import { PublicDisplayPage } from "@/pages/PublicDisplayPage";
import {
  PublicQueueJoinPage,
  PublicTokenTrackerPage,
} from "@/pages/PublicQueuePages";
import {
  PublicClinicVisitRequestPage,
  PublicVisitRequestStatusPage,
} from "@/pages/PublicVisitRequestPages";
import { RegisterPage } from "@/pages/RegisterPage";
import { ResetPasswordPage } from "@/pages/ResetPasswordPage";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { fetchCurrentUser } from "@/store/slices/authSlice";

function AppRoutes() {
  const dispatch = useAppDispatch();
  const { pathname, search } = useLocation();
  const isBootstrapping = useAppSelector((state) => state.auth.isBootstrapping);
  const normalizedPathname = pathname.replace(/\/{2,}/g, "/");

  useEffect(() => {
    const isPublicPatientRoute =
      normalizedPathname.startsWith("/q/") ||
      normalizedPathname.startsWith("/t/") ||
      normalizedPathname.startsWith("/v/") ||
      normalizedPathname.startsWith("/display/");
    if (isBootstrapping && !isPublicPatientRoute) {
      void dispatch(fetchCurrentUser());
    }
  }, [dispatch, isBootstrapping, normalizedPathname]);

  if (normalizedPathname !== pathname) {
    return <Navigate to={`${normalizedPathname}${search}`} replace />;
  }

  return (
    <Routes>
      <Route path="/q/:publicId" element={<PublicQueueJoinPage />} />
      <Route path="/t/:publicId" element={<PublicTokenTrackerPage />} />
      <Route
        path="/v/clinic/:clinicPublicId"
        element={<PublicClinicVisitRequestPage />}
      />
      <Route path="/v/:publicId" element={<PublicVisitRequestStatusPage />} />
      <Route path="/display/:publicId" element={<PublicDisplayPage />} />

      <Route element={<PublicOnlyRoute />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route path="/" element={<OverviewPage />} />
        <Route path="/monitor" element={<LiveMonitorPage />} />
        <Route path="/settings" element={<SettingsPage />} />

        <Route element={<DeskOrAdminRoute />}>
          <Route path="/queues" element={<QueuesPage />} />
          <Route path="/visit-requests" element={<VisitRequestsPage />} />
        </Route>

        <Route element={<AdminOnlyRoute />}>
          <Route path="/staff" element={<StaffPage />} />
          <Route path="/analytics" element={<AnalyticsPage />} />
          <Route path="/audit-logs" element={<AuditLogsPage />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}

export default App;
