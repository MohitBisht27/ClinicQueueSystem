import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  CalendarClock,
  Check,
  KeyRound,
  Pencil,
  Search,
  ShieldAlert,
  UserCheck,
  UserMinus,
  UserPlus,
  X,
} from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { AddStaffModal } from "@/components/dashboard/AddStaffModal";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { DoctorScheduleModal } from "@/components/dashboard/DoctorScheduleModal";
import { InitialAvatar } from "@/components/dashboard/InitialAvatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, PasswordInput } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ConfirmDialog, Modal } from "@/components/ui/modal";
import { formatTime } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import {
  resetStaffPasswordFormSchema,
  toResetStaffPasswordPayload,
  updateStaffFormSchema,
  type ResetStaffPasswordFormValues,
  type UpdateStaffFormValues,
} from "@/schemas/dashboard.schema";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  approveStaffPasswordRequest,
  deactivateStaffMember,
  fetchDashboardOverview,
  reactivateStaffMember,
  rejectStaffPasswordRequest,
  resetStaffPassword,
  updateStaffMember,
} from "@/store/slices/dashboardSlice";
import type { PasswordRequestStatus, PublicUser } from "@/types/auth.types";
import type {
  AdminPasswordRequestRecord,
  DoctorDirectoryEntry,
} from "@/types/dashboard.types";

type StaffFilterTab = "all" | "doctor" | "receptionist";

type StaffRow = (PublicUser | DoctorDirectoryEntry) & {
  specialization?: string | null;
};

const REQUEST_BADGE_MAP: Record<
  PasswordRequestStatus,
  {
    variant: "paused" | "open" | "done" | "inactive";
    label: string;
  }
> = {
  pending: { variant: "paused", label: "Pending" },
  approved: { variant: "open", label: "Approved" },
  completed: { variant: "done", label: "Completed" },
  rejected: { variant: "inactive", label: "Rejected" },
};

export function StaffPage() {
  const dispatch = useAppDispatch();
  const directory = useAppSelector((state) => state.dashboard.directory);
  const passwordRequests = useAppSelector(
    (state) => state.dashboard.passwordRequests,
  );
  const isMutating = useAppSelector((state) => state.dashboard.isMutating);

  const [tab, setTab] = useState<StaffFilterTab>("all");
  const [search, setSearch] = useState("");
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [confirmDeactivate, setConfirmDeactivate] = useState<StaffRow | null>(
    null,
  );
  const [editingStaff, setEditingStaff] = useState<StaffRow | null>(null);
  const [resetTarget, setResetTarget] = useState<{
    id: number;
    name: string;
    email: string;
  } | null>(null);
  const [scheduleDoctor, setScheduleDoctor] = useState<{
    doctorId: number;
    name: string;
    specialization: string | null;
  } | null>(null);
  const [reviewTarget, setReviewTarget] = useState<{
    request: AdminPasswordRequestRecord;
    decision: "approve" | "reject";
  } | null>(null);
  const [reviewNote, setReviewNote] = useState("");

  useEffect(() => {
    void dispatch(fetchDashboardOverview());
  }, [dispatch]);

  const editForm = useForm<UpdateStaffFormValues>({
    resolver: zodResolver(updateStaffFormSchema),
    defaultValues: { name: "", specialization: undefined },
  });

  useEffect(() => {
    if (editingStaff) {
      editForm.reset({
        name: editingStaff.name,
        specialization:
          editingStaff.role === "doctor"
            ? (editingStaff.specialization ?? "")
            : undefined,
      });
    }
  }, [editingStaff, editForm]);

  const resetForm = useForm<ResetStaffPasswordFormValues>({
    resolver: zodResolver(resetStaffPasswordFormSchema),
    defaultValues: { newPassword: "", confirmPassword: "" },
  });

  const combinedStaff: StaffRow[] = [
    ...(directory?.doctors ?? []),
    ...(directory?.receptionists ?? []),
  ].sort((a, b) => a.id - b.id);

  const filteredStaff = combinedStaff.filter((member) => {
    if (tab !== "all" && member.role !== tab) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      member.name.toLowerCase().includes(q) ||
      member.email.toLowerCase().includes(q) ||
      (member.specialization?.toLowerCase().includes(q) ?? false)
    );
  });

  const pendingRequests = passwordRequests.filter(
    (r) => r.status === "pending",
  );

  const handleConfirmDeactivate = async () => {
    if (!confirmDeactivate) return;
    const result = await dispatch(deactivateStaffMember(confirmDeactivate.id));
    if (deactivateStaffMember.fulfilled.match(result)) {
      toast.success(
        `${confirmDeactivate.name} deactivated and signed out immediately`,
      );
      setConfirmDeactivate(null);
    } else if (result.payload) {
      toast.error(result.payload.message);
    }
  };

  const handleReactivate = async (member: StaffRow) => {
    const result = await dispatch(reactivateStaffMember(member.id));
    if (reactivateStaffMember.fulfilled.match(result)) {
      toast.success(`${member.name} reactivated`);
    } else if (result.payload) {
      toast.error(result.payload.message);
    }
  };

  const handleEditSubmit = async (values: UpdateStaffFormValues) => {
    if (!editingStaff) return;
    const payload =
      editingStaff.role === "doctor"
        ? {
            name: values.name,
            specialization: values.specialization?.trim() || undefined,
          }
        : { name: values.name };

    const result = await dispatch(
      updateStaffMember({ staffId: editingStaff.id, payload }),
    );
    if (updateStaffMember.fulfilled.match(result)) {
      toast.success(`Updated ${values.name}`);
      setEditingStaff(null);
    } else if (result.payload) {
      toast.error(result.payload.message);
    }
  };

  const handleResetPasswordSubmit = async (
    values: ResetStaffPasswordFormValues,
  ) => {
    if (!resetTarget) return;
    const result = await dispatch(
      resetStaffPassword({
        staffId: resetTarget.id,
        payload: toResetStaffPasswordPayload(values),
      }),
    );
    if (resetStaffPassword.fulfilled.match(result)) {
      toast.success(
        `Password reset for ${resetTarget.name}. Active sessions revoked.`,
      );
      resetForm.reset();
      setResetTarget(null);
    } else if (result.payload) {
      toast.error(result.payload.message);
    }
  };

  const handleConfirmReview = async () => {
    if (!reviewTarget) return;
    const trimmedNote = reviewNote.trim() || undefined;
    if (reviewTarget.decision === "approve") {
      const result = await dispatch(
        approveStaffPasswordRequest({
          requestId: reviewTarget.request.id,
          note: trimmedNote,
        }),
      );
      if (approveStaffPasswordRequest.fulfilled.match(result)) {
        toast.success(
          `Approved password change permission for ${reviewTarget.request.staffName}`,
        );
        setReviewTarget(null);
        setReviewNote("");
      } else if (result.payload) {
        toast.error(result.payload.message);
      }
    } else {
      const result = await dispatch(
        rejectStaffPasswordRequest({
          requestId: reviewTarget.request.id,
          note: trimmedNote,
        }),
      );
      if (rejectStaffPasswordRequest.fulfilled.match(result)) {
        toast.success(
          `Rejected password request for ${reviewTarget.request.staffName}`,
        );
        setReviewTarget(null);
        setReviewNote("");
      } else if (result.payload) {
        toast.error(result.payload.message);
      }
    }
  };

  return (
    <DashboardShell
      title="Staff Management"
      subtitle="Onboard staff, edit profiles, toggle access, and review password change or reset requests."
      actions={
        <Button size="sm" onClick={() => setAddModalOpen(true)}>
          <UserPlus className="size-4" />
          Add Staff
        </Button>
      }
    >
      <div className="space-y-6">
        {/* Staff Password Requests Panel */}
        {passwordRequests.length > 0 && (
          <Card
            className={cn(
              "border-[#dce7e2]",
              pendingRequests.length > 0 && "border-[#e7be73]",
            )}
          >
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 pb-3">
              <div className="flex items-center gap-2">
                <ShieldAlert className="size-4 text-[#b4690e]" />
                <CardTitle className="text-base text-[#1e3f35]">
                  Staff Password Requests
                </CardTitle>
                {pendingRequests.length > 0 && (
                  <Badge variant="paused">
                    {pendingRequests.length} pending
                  </Badge>
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                Approve permission requests or reset forgotten staff passwords
              </p>
            </CardHeader>
            <CardContent className="divide-y divide-[#ebf0ed] p-0">
              {passwordRequests.slice(0, 10).map((reqItem) => {
                const badgeInfo = REQUEST_BADGE_MAP[reqItem.status];
                const isPending = reqItem.status === "pending";
                const isForgot = reqItem.requestType === "forgot_password";
                return (
                  <div
                    key={reqItem.id}
                    className="flex flex-col gap-3 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-[#1e3f35]">
                          {reqItem.staffName}
                        </span>
                        <Badge variant="secondary" className="capitalize">
                          {reqItem.staffRole}
                        </Badge>
                        <Badge variant={isForgot ? "priority" : "outline"}>
                          {isForgot ? "Forgot Password" : "Change Permission"}
                        </Badge>
                        <Badge variant={badgeInfo.variant}>
                          {badgeInfo.label}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {reqItem.staffEmail} ·{" "}
                        {new Date(reqItem.createdAt).toLocaleDateString("en-IN")}{" "}
                        {formatTime(reqItem.createdAt)}
                        {reqItem.reason ? ` · "${reqItem.reason}"` : ""}
                      </p>
                      {reqItem.reviewNote && (
                        <p className="text-xs text-[#1f5e48]">
                          Note: {reqItem.reviewNote}
                        </p>
                      )}
                    </div>

                    {isPending && (
                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        {isForgot ? (
                          <Button
                            size="sm"
                            onClick={() => {
                              resetForm.reset();
                              setResetTarget({
                                id: reqItem.userId,
                                name: reqItem.staffName,
                                email: reqItem.staffEmail,
                              });
                            }}
                            disabled={isMutating}
                          >
                            <KeyRound className="size-3.5" />
                            Reset Password
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            onClick={() => {
                              setReviewNote("");
                              setReviewTarget({
                                request: reqItem,
                                decision: "approve",
                              });
                            }}
                            disabled={isMutating}
                          >
                            <Check className="size-3.5" />
                            Approve
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                          onClick={() => {
                            setReviewNote("");
                            setReviewTarget({
                              request: reqItem,
                              decision: "reject",
                            });
                          }}
                          disabled={isMutating}
                        >
                          <X className="size-3.5" />
                          Reject
                        </Button>
                      </div>
                    )}
                  </div>
                );
              })}
            </CardContent>
          </Card>
        )}

        {/* Filter tabs & search */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="inline-flex rounded-xl border border-border bg-white p-1">
            {(
              [
                { id: "all", label: `All (${combinedStaff.length})` },
                {
                  id: "doctor",
                  label: `Doctors (${directory?.counts.doctors ?? 0})`,
                },
                {
                  id: "receptionist",
                  label: `Receptionists (${directory?.counts.receptionists ?? 0})`,
                },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                  tab === item.id
                    ? "bg-[#e5efe9] text-[#1e3f35]"
                    : "text-muted-foreground hover:text-[#1e3f35]",
                )}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, specialty..."
              className="h-10 bg-white pl-9"
            />
          </div>
        </div>

        {/* Staff Table */}
        <Card className="border-[#dce7e2]">
          <CardContent className="p-0">
            {filteredStaff.length === 0 ? (
              <div className="p-10 text-center text-sm text-muted-foreground">
                No matching staff members found.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[#e6edea] bg-[#f7faf9] text-xs uppercase text-muted-foreground">
                    <tr>
                      <th className="px-5 py-3 font-medium">Staff Member</th>
                      <th className="px-4 py-3 font-medium">Role</th>
                      <th className="px-4 py-3 font-medium">Specialization</th>
                      <th className="px-4 py-3 font-medium">Status</th>
                      <th className="px-5 py-3 text-right font-medium">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ebf0ed]">
                    {filteredStaff.map((member) => (
                      <tr key={member.id} className="hover:bg-[#fafcfb]">
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <InitialAvatar
                              name={member.name}
                              seed={member.id}
                              size="sm"
                            />
                            <div>
                              <p className="font-semibold text-[#1e3f35]">
                                {member.name}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {member.email}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <Badge variant="secondary" className="capitalize">
                            {member.role}
                          </Badge>
                        </td>
                        <td className="px-4 py-3.5 text-muted-foreground">
                          {member.specialization ?? "—"}
                        </td>
                        <td className="px-4 py-3.5">
                          <Badge
                            variant={member.isActive ? "open" : "inactive"}
                          >
                            {member.isActive ? "Active" : "Inactive"}
                          </Badge>
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setEditingStaff(member)}
                              disabled={isMutating}
                            >
                              <Pencil className="size-3.5" />
                              Edit
                            </Button>
                            {member.role === "doctor" &&
                              "doctorId" in member &&
                              member.doctorId !== null && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() =>
                                    setScheduleDoctor({
                                      doctorId: member.doctorId!,
                                      name: member.name,
                                      specialization:
                                        member.specialization ?? null,
                                    })
                                  }
                                  disabled={isMutating}
                                >
                                  <CalendarClock className="size-3.5" />
                                  Schedule
                                </Button>
                              )}
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                resetForm.reset();
                                setResetTarget({
                                  id: member.id,
                                  name: member.name,
                                  email: member.email,
                                });
                              }}
                              disabled={isMutating}
                            >
                              <KeyRound className="size-3.5" />
                              Reset Password
                            </Button>
                            {member.isActive ? (
                              <Button
                                size="sm"
                                variant="outline"
                                className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                                onClick={() => setConfirmDeactivate(member)}
                                disabled={isMutating}
                              >
                                <UserMinus className="size-3.5" />
                                Deactivate
                              </Button>
                            ) : (
                              <Button
                                size="sm"
                                variant="secondary"
                                onClick={() => void handleReactivate(member)}
                                disabled={isMutating}
                              >
                                <UserCheck className="size-3.5" />
                                Reactivate
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <AddStaffModal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
      />

      {/* Edit Staff Modal */}
      <Modal
        open={Boolean(editingStaff)}
        onClose={() => setEditingStaff(null)}
        title={`Edit ${editingStaff?.role === "doctor" ? "Doctor" : "Receptionist"}`}
        description={editingStaff?.email}
        maxWidthClass="max-w-md"
      >
        <form
          onSubmit={(e) => void editForm.handleSubmit(handleEditSubmit)(e)}
          className="space-y-4"
        >
          <div className="space-y-1.5">
            <Label htmlFor="edit-staff-name">Full Name</Label>
            <Input id="edit-staff-name" {...editForm.register("name")} />
            {editForm.formState.errors.name && (
              <p className="text-xs text-destructive">
                {editForm.formState.errors.name.message}
              </p>
            )}
          </div>

          {editingStaff?.role === "doctor" && (
            <div className="space-y-1.5">
              <Label htmlFor="edit-staff-spec">Specialization</Label>
              <Input
                id="edit-staff-spec"
                {...editForm.register("specialization")}
              />
              {editForm.formState.errors.specialization && (
                <p className="text-xs text-destructive">
                  {editForm.formState.errors.specialization.message}
                </p>
              )}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setEditingStaff(null)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isMutating}>
              Save Changes
            </Button>
          </div>
        </form>
      </Modal>

      {/* Reset Staff Password Modal */}
      <Modal
        open={Boolean(resetTarget)}
        onClose={() => setResetTarget(null)}
        title={`Reset Password — ${resetTarget?.name ?? ""}`}
        description="Minimum 12 characters with upper, lower, number, and symbol. Logs out active sessions."
        maxWidthClass="max-w-md"
      >
        <form
          onSubmit={(e) =>
            void resetForm.handleSubmit(handleResetPasswordSubmit)(e)
          }
          className="space-y-4"
        >
          <div className="space-y-1.5">
            <Label htmlFor="reset-staff-password">New Password</Label>
            <PasswordInput
              id="reset-staff-password"
              autoComplete="new-password"
              {...resetForm.register("newPassword")}
            />
            {resetForm.formState.errors.newPassword && (
              <p className="text-xs text-destructive">
                {resetForm.formState.errors.newPassword.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="reset-staff-confirm">Confirm Password</Label>
            <PasswordInput
              id="reset-staff-confirm"
              autoComplete="new-password"
              {...resetForm.register("confirmPassword")}
            />
            {resetForm.formState.errors.confirmPassword && (
              <p className="text-xs text-destructive">
                {resetForm.formState.errors.confirmPassword.message}
              </p>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setResetTarget(null)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isMutating}>
              Reset Password
            </Button>
          </div>
        </form>
      </Modal>

      {/* Approve / Reject Password Request Modal */}
      <Modal
        open={Boolean(reviewTarget)}
        onClose={() => setReviewTarget(null)}
        title={
          reviewTarget?.decision === "approve"
            ? `Approve Password Change — ${reviewTarget.request.staffName}`
            : `Reject Request — ${reviewTarget?.request.staffName ?? ""}`
        }
        description={
          reviewTarget?.decision === "approve"
            ? "Grants single-use permission for 24 hours so this staff member can update their password."
            : "Staff member will remain blocked from changing their password directly."
        }
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="review-request-note">Note (optional)</Label>
            <Input
              id="review-request-note"
              value={reviewNote}
              onChange={(e) => setReviewNote(e.target.value)}
              placeholder="Optional note visible to staff member"
              maxLength={300}
            />
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              onClick={() => setReviewTarget(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant={
                reviewTarget?.decision === "reject" ? "destructive" : "default"
              }
              onClick={() => void handleConfirmReview()}
              disabled={isMutating}
            >
              {reviewTarget?.decision === "approve"
                ? "Confirm Approval"
                : "Reject Request"}
            </Button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmDeactivate)}
        onClose={() => setConfirmDeactivate(null)}
        onConfirm={handleConfirmDeactivate}
        title="Deactivate Staff Member?"
        description={
          confirmDeactivate
            ? `Deactivating ${confirmDeactivate.name} (${confirmDeactivate.email}) will revoke their active JWT sessions and log them out immediately.`
            : ""
        }
        confirmLabel="Deactivate & Log Out"
        destructive
        isLoading={isMutating}
      />

      <DoctorScheduleModal
        doctor={scheduleDoctor}
        onClose={() => setScheduleDoctor(null)}
      />
    </DashboardShell>
  );
}
