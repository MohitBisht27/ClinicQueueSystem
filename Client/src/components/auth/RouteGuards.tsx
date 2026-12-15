import { Loader2 } from "lucide-react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAppSelector } from "@/store/hooks";

function AuthBootstrapLoader() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-white">
      <Loader2 className="size-8 animate-spin text-primary" />
    </div>
  );
}

export function ProtectedRoute() {
  const location = useLocation();
  const { token, user, isBootstrapping } = useAppSelector((state) => state.auth);

  if (isBootstrapping) {
    return <AuthBootstrapLoader />;
  }

  if (!token || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <Outlet />;
}

export function AdminOnlyRoute() {
  const { user, isBootstrapping } = useAppSelector((state) => state.auth);

  if (isBootstrapping) {
    return <AuthBootstrapLoader />;
  }

  if (!user || user.role !== "admin") {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}

export function DeskOrAdminRoute() {
  const { user, isBootstrapping } = useAppSelector((state) => state.auth);

  if (isBootstrapping) {
    return <AuthBootstrapLoader />;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role === "doctor") {
    return <Navigate to="/monitor" replace />;
  }

  return <Outlet />;
}

export function PublicOnlyRoute() {
  const { token, user, isBootstrapping } = useAppSelector((state) => state.auth);

  if (isBootstrapping) {
    return <AuthBootstrapLoader />;
  }

  if (token && user) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
