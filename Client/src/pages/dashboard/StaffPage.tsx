import { useEffect, useState } from "react";
import { Search, UserMinus, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { AddStaffModal } from "@/components/dashboard/AddStaffModal";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { InitialAvatar } from "@/components/dashboard/InitialAvatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ConfirmDialog } from "@/components/ui/modal";
import { cn } from "@/lib/utils";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  deactivateStaffMember,
  fetchDashboardOverview,
} from "@/store/slices/dashboardSlice";
import type { PublicUser } from "@/types/auth.types";
import type { DoctorDirectoryEntry } from "@/types/dashboard.types";

type StaffFilterTab = "all" | "doctor" | "receptionist";

type StaffRow = (PublicUser | DoctorDirectoryEntry) & {
  specialization?: string | null;
};

export function StaffPage() {
  const dispatch = useAppDispatch();
  const directory = useAppSelector((state) => state.dashboard.directory);
  const isMutating = useAppSelector((state) => state.dashboard.isMutating);

  const [tab, setTab] = useState<StaffFilterTab>("all");
  const [search, setSearch] = useState("");
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [confirmDeactivate, setConfirmDeactivate] = useState<StaffRow | null>(
    null,
  );

  useEffect(() => {
    void dispatch(fetchDashboardOverview());
  }, [dispatch]);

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

  return (
    <DashboardShell
      title="Staff Management"
      subtitle="View doctors and receptionists, onboard new staff, or deactivate access immediately."
      actions={
        <Button size="sm" onClick={() => setAddModalOpen(true)}>
          <UserPlus className="size-4" />
          Add Staff
        </Button>
      }
    >
      <div className="space-y-5">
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
                        Action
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
                            <span className="text-xs text-muted-foreground">
                              Access revoked
                            </span>
                          )}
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
    </DashboardShell>
  );
}
