import { useCallback, useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  Save,
  Send,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { authApi } from "@/api/auth.api";
import { extractApiError } from "@/api/axios";
import { ClinicIdentityCard } from "@/components/dashboard/ClinicIdentityCard";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { InitialAvatar } from "@/components/dashboard/InitialAvatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, PasswordInput } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  changePasswordFormSchema,
  createPasswordRequestFormSchema,
  type ChangePasswordFormValues,
  type CreatePasswordRequestFormValues,
} from "@/schemas/auth.schema";
import {
  updateClinicFormSchema,
  type UpdateClinicFormValues,
} from "@/schemas/dashboard.schema";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { changeUserPassword, logoutUser } from "@/store/slices/authSlice";
import {
  fetchDashboardOverview,
  updateClinicDetails,
} from "@/store/slices/dashboardSlice";
import type {
  PasswordRequestRecord,
  PasswordRequestStatus,
} from "@/types/auth.types";

const formatMemberDate = (isoDate: string): string =>
  new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(isoDate));

const REQUEST_STATUS_BADGE: Record<
  PasswordRequestStatus,
  {
    variant: "paused" | "open" | "done" | "inactive";
    label: string;
  }
> = {
  pending: { variant: "paused", label: "Pending Approval" },
  approved: { variant: "open", label: "Approved" },
  completed: { variant: "done", label: "Completed" },
  rejected: { variant: "inactive", label: "Rejected" },
};

export function SettingsPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const user = useAppSelector((state) => state.auth.user);
  const status = useAppSelector((state) => state.auth.status);
  const clinic = useAppSelector((state) => state.dashboard.clinic);
  const isMutating = useAppSelector((state) => state.dashboard.isMutating);

  const [changingPassword, setChangingPassword] = useState(false);
  const [myRequests, setMyRequests] = useState<PasswordRequestRecord[]>([]);
  const [loadingRequests, setLoadingRequests] = useState(false);

  const isAdmin = user?.role === "admin";

  const loadMyRequests = useCallback(async () => {
    if (!user || user.role === "admin") return;
    setLoadingRequests(true);
    try {
      const res = await authApi.listMyPasswordRequests();
      setMyRequests(res.data.requests);
    } catch {
      // Non-blocking
    } finally {
      setLoadingRequests(false);
    }
  }, [user]);

  useEffect(() => {
    if (!clinic) {
      void dispatch(fetchDashboardOverview());
    }
  }, [dispatch, clinic]);

  useEffect(() => {
    void loadMyRequests();
  }, [loadMyRequests]);

  const clinicForm = useForm<UpdateClinicFormValues>({
    resolver: zodResolver(updateClinicFormSchema),
    defaultValues: {
      name: clinic?.name ?? "",
      address: clinic?.address ?? "",
      phone: clinic?.phone ?? "",
    },
  });

  useEffect(() => {
    if (clinic) {
      clinicForm.reset({
        name: clinic.name,
        address: clinic.address,
        phone: clinic.phone,
      });
    }
  }, [clinic, clinicForm]);

  const passwordForm = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordFormSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  const requestForm = useForm<CreatePasswordRequestFormValues>({
    resolver: zodResolver(createPasswordRequestFormSchema),
    defaultValues: { reason: "" },
  });

  const activeApproval = myRequests.find(
    (r) =>
      r.requestType === "change_permission" &&
      r.status === "approved" &&
      !r.completedAt &&
      r.approvedExpiresAt &&
      new Date(r.approvedExpiresAt).getTime() > Date.now(),
  );

  const hasPendingPermission = myRequests.some(
    (r) => r.requestType === "change_permission" && r.status === "pending",
  );

  const canChangePasswordNow = isAdmin || Boolean(activeApproval);

  const handleSaveClinic = async (values: UpdateClinicFormValues) => {
    const result = await dispatch(updateClinicDetails(values));
    if (updateClinicDetails.fulfilled.match(result)) {
      toast.success("Clinic details updated");
    } else if (result.payload) {
      toast.error(result.payload.message);
    }
  };

  const handleChangePassword = async (values: ChangePasswordFormValues) => {
    setChangingPassword(true);
    try {
      const result = await dispatch(
        changeUserPassword({
          currentPassword: values.currentPassword,
          newPassword: values.newPassword,
        }),
      );
      if (changeUserPassword.fulfilled.match(result)) {
        toast.success("Password updated successfully");
        passwordForm.reset();
        if (!isAdmin) {
          await loadMyRequests();
        }
      } else if (result.payload) {
        toast.error(result.payload.message);
      }
    } finally {
      setChangingPassword(false);
    }
  };

  const handleRequestPermission = async (
    values: CreatePasswordRequestFormValues,
  ) => {
    try {
      await authApi.createPasswordRequest({
        reason: values.reason?.trim() ? values.reason.trim() : undefined,
      });
      toast.success("Password change request sent to Clinic Admin");
      requestForm.reset();
      await loadMyRequests();
    } catch (err) {
      toast.error(extractApiError(err).message);
    }
  };

  const handleLogout = async () => {
    await dispatch(logoutUser());
    toast.success("Logged out successfully");
    navigate("/login", { replace: true });
  };

  return (
    <DashboardShell
      title="Account & Settings"
      subtitle="Manage clinic details, password permissions, and session controls."
    >
      <div className="grid gap-5 lg:grid-cols-12 lg:items-start">
        <div className="space-y-5 lg:col-span-7">
          {clinic ? (
            <ClinicIdentityCard clinic={clinic} />
          ) : (
            <Skeleton className="h-44 w-full" />
          )}

          {isAdmin && clinic && (
            <Card className="border-[#dce7e2]">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base text-[#1e3f35]">
                  <Building2 className="size-4 text-primary" />
                  Edit Clinic Details
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form
                  onSubmit={(e) =>
                    void clinicForm.handleSubmit(handleSaveClinic)(e)
                  }
                  className="space-y-4"
                >
                  <div className="space-y-1.5">
                    <Label htmlFor="clinic-name-input">Clinic Name</Label>
                    <Input
                      id="clinic-name-input"
                      {...clinicForm.register("name")}
                    />
                    {clinicForm.formState.errors.name && (
                      <p className="text-xs text-destructive">
                        {clinicForm.formState.errors.name.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="clinic-address-input">Clinic Address</Label>
                    <Input
                      id="clinic-address-input"
                      {...clinicForm.register("address")}
                    />
                    {clinicForm.formState.errors.address && (
                      <p className="text-xs text-destructive">
                        {clinicForm.formState.errors.address.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="clinic-phone-input">Clinic Phone</Label>
                    <Input
                      id="clinic-phone-input"
                      {...clinicForm.register("phone")}
                    />
                    {clinicForm.formState.errors.phone && (
                      <p className="text-xs text-destructive">
                        {clinicForm.formState.errors.phone.message}
                      </p>
                    )}
                  </div>

                  <div className="flex justify-end">
                    <Button
                      type="submit"
                      size="sm"
                      disabled={isMutating || !clinicForm.formState.isDirty}
                    >
                      <Save className="size-4" />
                      Save Clinic Details
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}

          {!isAdmin && user && (
            <Card className="border-[#dce7e2]">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base text-[#1e3f35]">
                  <KeyRound className="size-4 text-primary" />
                  Request Password Change Permission
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-xs text-muted-foreground">
                  Only the Clinic Admin can reset or approve staff password
                  changes. Submit a request below if you want permission to
                  update your password.
                </p>

                {!hasPendingPermission && !activeApproval && (
                  <form
                    onSubmit={(e) =>
                      void requestForm.handleSubmit(handleRequestPermission)(e)
                    }
                    className="space-y-3"
                  >
                    <div className="space-y-1.5">
                      <Label htmlFor="pw-request-reason">
                        Reason (optional)
                      </Label>
                      <Input
                        id="pw-request-reason"
                        placeholder="e.g., Scheduled password update"
                        {...requestForm.register("reason")}
                      />
                      {requestForm.formState.errors.reason && (
                        <p className="text-xs text-destructive">
                          {requestForm.formState.errors.reason.message}
                        </p>
                      )}
                    </div>
                    <Button
                      type="submit"
                      size="sm"
                      disabled={requestForm.formState.isSubmitting}
                    >
                      <Send className="size-3.5" />
                      {requestForm.formState.isSubmitting
                        ? "Sending..."
                        : "Request Admin Permission"}
                    </Button>
                  </form>
                )}

                {loadingRequests ? (
                  <Skeleton className="h-16 w-full" />
                ) : (
                  myRequests.length > 0 && (
                    <div className="space-y-2 border-t border-border pt-3">
                      <p className="text-xs font-semibold text-[#1e3f35]">
                        Your Recent Requests
                      </p>
                      {myRequests.slice(0, 5).map((reqItem) => {
                        const badgeInfo = REQUEST_STATUS_BADGE[reqItem.status];
                        return (
                          <div
                            key={reqItem.id}
                            className="flex flex-col gap-1 rounded-xl border border-[#e6edea] bg-[#f8fbfa] px-3.5 py-2.5 text-xs"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-semibold capitalize text-[#1e3f35]">
                                {reqItem.requestType.replace("_", " ")}
                              </span>
                              <Badge variant={badgeInfo.variant}>
                                {badgeInfo.label}
                              </Badge>
                            </div>
                            {reqItem.reason && (
                              <p className="text-muted-foreground">
                                Reason: {reqItem.reason}
                              </p>
                            )}
                            {reqItem.reviewNote && (
                              <p className="text-[#1f5e48]">
                                Admin note: {reqItem.reviewNote}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )
                )}
              </CardContent>
            </Card>
          )}
        </div>

        <div className="space-y-5 lg:col-span-5">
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

          <Card className="border-[#dce7e2]">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base text-[#1e3f35]">
                <KeyRound className="size-4 text-primary" />
                Change Password
              </CardTitle>
            </CardHeader>
            <CardContent>
              {canChangePasswordNow ? (
                <form
                  onSubmit={(e) =>
                    void passwordForm.handleSubmit(handleChangePassword)(e)
                  }
                  className="space-y-3.5"
                >
                  {activeApproval && (
                    <div className="flex items-start gap-2 rounded-xl border border-[#b9e2cf] bg-[#e5f5ed] p-3 text-xs text-[#1f5e48]">
                      <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
                      <span>
                        Admin approval active (single-use
                        {activeApproval.approvedExpiresAt
                          ? `, expires ${formatMemberDate(activeApproval.approvedExpiresAt)}`
                          : ""}
                        ).
                      </span>
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <Label htmlFor="current-password">Current Password</Label>
                    <PasswordInput
                      id="current-password"
                      autoComplete="current-password"
                      {...passwordForm.register("currentPassword")}
                    />
                    {passwordForm.formState.errors.currentPassword && (
                      <p className="text-xs text-destructive">
                        {passwordForm.formState.errors.currentPassword.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="new-password">New Password</Label>
                    <PasswordInput
                      id="new-password"
                      autoComplete="new-password"
                      {...passwordForm.register("newPassword")}
                    />
                    {passwordForm.formState.errors.newPassword && (
                      <p className="text-xs text-destructive">
                        {passwordForm.formState.errors.newPassword.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="confirm-new-password">
                      Confirm Password
                    </Label>
                    <PasswordInput
                      id="confirm-new-password"
                      autoComplete="new-password"
                      {...passwordForm.register("confirmPassword")}
                    />
                    {passwordForm.formState.errors.confirmPassword && (
                      <p className="text-xs text-destructive">
                        {passwordForm.formState.errors.confirmPassword.message}
                      </p>
                    )}
                  </div>

                  <Button
                    type="submit"
                    size="sm"
                    className="w-full"
                    disabled={changingPassword}
                  >
                    <KeyRound className="size-4" />
                    {changingPassword ? "Updating..." : "Update Password"}
                  </Button>
                </form>
              ) : (
                <div className="space-y-2 rounded-xl border border-[#f3d49b] bg-[#fef9ee] p-4 text-xs text-[#7a4b0b]">
                  <p className="flex items-center gap-1.5 font-semibold">
                    {hasPendingPermission ? (
                      <Clock className="size-4 shrink-0" />
                    ) : (
                      <Lock className="size-4 shrink-0" />
                    )}
                    {hasPendingPermission
                      ? "Waiting for Admin Approval"
                      : "Admin Permission Required"}
                  </p>
                  <p>
                    {hasPendingPermission
                      ? "Your password change request is pending review by your Clinic Admin."
                      : "Doctors and receptionists cannot change their password directly. Use the request form to ask your Clinic Admin for permission."}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardShell>
  );
}
