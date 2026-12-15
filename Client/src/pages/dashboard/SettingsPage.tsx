import { useEffect } from "react";
import {
  Building2,
  Calendar,
  LogOut,
  Mail,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { ClinicIdentityCard } from "@/components/dashboard/ClinicIdentityCard";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { InitialAvatar } from "@/components/dashboard/InitialAvatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { logoutUser } from "@/store/slices/authSlice";
import { fetchDashboardOverview } from "@/store/slices/dashboardSlice";

const formatMemberDate = (isoDate: string): string =>
  new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(isoDate));

export function SettingsPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const user = useAppSelector((state) => state.auth.user);
  const status = useAppSelector((state) => state.auth.status);
  const clinic = useAppSelector((state) => state.dashboard.clinic);

  useEffect(() => {
    if (!clinic) {
      void dispatch(fetchDashboardOverview());
    }
  }, [dispatch, clinic]);

  const handleLogout = async () => {
    await dispatch(logoutUser());
    toast.success("Logged out successfully");
    navigate("/login", { replace: true });
  };

  return (
    <DashboardShell
      title="Account & Settings"
      subtitle="View your clinic profile, signed-in account details, and session controls."
    >
      <div className="grid gap-5 lg:grid-cols-12 lg:items-start">
        <div className="lg:col-span-7">
          {clinic ? (
            <ClinicIdentityCard clinic={clinic} />
          ) : (
            <Skeleton className="h-44 w-full" />
          )}
        </div>

        <div className="lg:col-span-5">
          {user ? (
            <Card className="border-[#dce7e2]">
              <CardContent className="space-y-4 p-5 pt-5">
                <div className="flex items-center gap-3.5">
                  <InitialAvatar name={user.name} seed={user.id} size="lg" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="truncate text-base font-bold text-[#1e3f35]">
                        {user.name}
                      </h2>
                      <Badge variant={user.isActive ? "open" : "inactive"}>
                        <UserCheck className="size-3" />
                        {user.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </div>
                    <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-muted-foreground">
                      <Mail className="size-3.5 shrink-0" />
                      <span className="truncate">{user.email}</span>
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 text-sm">
                  <div className="rounded-xl bg-[#f4f8f6] p-3">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                      Role
                    </p>
                    <p className="mt-1 flex items-center gap-1.5 font-semibold capitalize text-[#1e3f35]">
                      <ShieldCheck className="size-4 text-primary" />
                      {user.role}
                    </p>
                  </div>

                  <div className="rounded-xl bg-[#f4f8f6] p-3">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                      Clinic ID
                    </p>
                    <p className="mt-1 flex items-center gap-1.5 font-semibold tabular-nums text-[#1e3f35]">
                      <Building2 className="size-4 text-primary" />#{user.clinicId}
                    </p>
                  </div>

                  <div className="col-span-2 rounded-xl bg-[#f4f8f6] p-3">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                      Member Since
                    </p>
                    <p className="mt-1 flex items-center gap-1.5 font-semibold text-[#1e3f35]">
                      <Calendar className="size-4 text-primary" />
                      {formatMemberDate(user.createdAt)}
                    </p>
                  </div>
                </div>

                <Button
                  variant="destructive"
                  size="sm"
                  className="w-full"
                  onClick={() => void handleLogout()}
                  disabled={status === "loading"}
                >
                  <LogOut className="size-4" />
                  Log Out
                </Button>
              </CardContent>
            </Card>
          ) : (
            <Skeleton className="h-64 w-full" />
          )}
        </div>
      </div>
    </DashboardShell>
  );
}
