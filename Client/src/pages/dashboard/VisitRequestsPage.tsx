import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Clock,
  Copy,
  ExternalLink,
  Inbox,
  QrCode,
  UserCheck,
  XCircle,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { extractApiError } from "@/api/axios";
import { visitRequestApi } from "@/api/visitRequest.api";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { InitialAvatar } from "@/components/dashboard/InitialAvatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  formatTime,
  formatWaitDuration,
  getTodayClinicDate,
} from "@/lib/formatters";
import { cn } from "@/lib/utils";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  fetchDashboardOverview,
  setSelectedQueueId,
} from "@/store/slices/dashboardSlice";
import type {
  StaffVisitRequestRecord,
  TokenSource,
  VisitRequestStatus,
} from "@/types/dashboard.types";

type VisitFilter = "pending" | "assigned" | "cancelled";

export function VisitRequestsPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { clinic, queues, schedules } = useAppSelector(
    (state) => state.dashboard,
  );

  const [tab, setTab] = useState<VisitFilter>("pending");
  const [requests, setRequests] = useState<StaffVisitRequestRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isWorking, setIsWorking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  const [qrOpen, setQrOpen] = useState(false);
  const [selectedQueueByReq, setSelectedQueueByReq] = useState<
    Record<number, number>
  >({});
  const [priorityByReq, setPriorityByReq] = useState<Record<number, boolean>>(
    {},
  );
  const [sourceByReq, setSourceByReq] = useState<Record<number, TokenSource>>(
    {},
  );

  const today = getTodayClinicDate();
  const openTodaysQueues = useMemo(
    () =>
      queues.filter((q) => q.queueDate === today && q.status === "open"),
    [queues, today],
  );

  const todayDow = new Date(
    new Date().toLocaleString("en-US", { timeZone: "Asia/Kolkata" }),
  ).getDay();
  const todayScheduleByDoctorId = useMemo(
    () =>
      new Map(
        schedules
          .filter((s) => s.dayOfWeek === todayDow)
          .map((s) => [s.doctorId, s]),
      ),
    [schedules, todayDow],
  );

  const loadRequests = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await visitRequestApi.listVisitRequests(tab);
      setRequests(res.data.visitRequests);
    } catch (err) {
      setError(extractApiError(err).message);
    } finally {
      setIsLoading(false);
    }
  }, [tab]);

  useEffect(() => {
    void dispatch(fetchDashboardOverview());
  }, [dispatch]);

  useEffect(() => {
    void loadRequests();
  }, [loadRequests, refreshTick]);

  const handleRefresh = useCallback(() => {
    setRefreshTick((prev) => prev + 1);
  }, []);

  const resolveQueueIdForRequest = (reqItem: StaffVisitRequestRecord): number | null => {
    const chosen = selectedQueueByReq[reqItem.id];
    if (chosen && openTodaysQueues.some((q) => q.id === chosen)) {
      return chosen;
    }
    if (reqItem.preferredDoctorId) {
      const prefQueue = openTodaysQueues.find(
        (q) => q.doctorId === reqItem.preferredDoctorId,
      );
      if (prefQueue) return prefQueue.id;
    }
    return openTodaysQueues[0]?.id ?? null;
  };

  const handleAssign = async (reqItem: StaffVisitRequestRecord) => {
    const targetQueueId = resolveQueueIdForRequest(reqItem);
    if (!targetQueueId) {
      toast.error("Open at least one doctor queue for today first");
      return;
    }

    setIsWorking(true);
    try {
      const res = await visitRequestApi.assignVisitRequest(reqItem.id, {
        queueId: targetQueueId,
        source: sourceByReq[reqItem.id] ?? "walk_in",
        isPriority: priorityByReq[reqItem.id] ?? false,
      });
      toast.success(
        `Assigned ${reqItem.patientName} to ${res.data.visitRequest.assignedDoctorName} as Token #${res.data.token.tokenNumber}`,
      );
      await dispatch(fetchDashboardOverview({ force: true }));
      setRefreshTick((prev) => prev + 1);
    } catch (err) {
      toast.error(extractApiError(err).message);
    } finally {
      setIsWorking(false);
    }
  };

  const handleCancel = async (reqItem: StaffVisitRequestRecord) => {
    setIsWorking(true);
    try {
      await visitRequestApi.cancelVisitRequest(reqItem.id);
      toast.success(`Cancelled visit request from ${reqItem.patientName}`);
      await dispatch(fetchDashboardOverview({ force: true }));
      setRefreshTick((prev) => prev + 1);
    } catch (err) {
      toast.error(extractApiError(err).message);
    } finally {
      setIsWorking(false);
    }
  };

  const checkInUrl = clinic?.publicId
    ? `${window.location.origin}/v/clinic/${clinic.publicId}`
    : "";

  const copyCheckInUrl = async () => {
    if (!checkInUrl) return;
    try {
      await navigator.clipboard.writeText(checkInUrl);
      toast.success("Shared clinic check-in link copied");
    } catch {
      toast.error("Unable to copy check-in link");
    }
  };

  const statusBadgeVariant: Record<
    VisitRequestStatus,
    "paused" | "open" | "inactive"
  > = {
    pending: "paused",
    assigned: "open",
    cancelled: "inactive",
  };

  return (
    <DashboardShell
      title="Visit Requests"
      subtitle="Shared multi-doctor reception desk — patients check in once and reception assigns the right doctor queue."
      onRefresh={handleRefresh}
      isRefreshing={isLoading}
      actions={
        checkInUrl && (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void copyCheckInUrl()}
            >
              <Copy className="size-4" />
              Copy Desk Link
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => setQrOpen(true)}
            >
              <QrCode className="size-4" />
              Clinic Check-In QR
            </Button>
          </div>
        )
      }
    >
      <div className="space-y-6">
        {openTodaysQueues.length === 0 && (
          <Card className="border-[#e7be73] bg-[#fef9ee]">
            <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm text-[#7a4b0b]">
              <span>
                No doctor queues are open right now. Open a doctor&apos;s queue
                under Queues before assigning pending visit requests.
              </span>
              <Button
                size="sm"
                variant="outline"
                onClick={() => navigate("/queues")}
              >
                Open Queues
              </Button>
            </CardContent>
          </Card>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Visit request status filter"
            className="inline-flex rounded-xl border border-[#dce7e2] bg-white p-1"
          >
            {(
              [
                { value: "pending", label: "Pending Triage" },
                { value: "assigned", label: "Assigned" },
                { value: "cancelled", label: "Cancelled" },
              ] as const
            ).map((item) => (
              <button
                key={item.value}
                type="button"
                role="tab"
                aria-selected={tab === item.value}
                onClick={() => setTab(item.value)}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-xs font-medium transition-colors",
                  tab === item.value
                    ? "bg-[#1f5e48] text-white"
                    : "text-[#355449] hover:bg-[#eff6f3]",
                )}
              >
                {item.label}
              </button>
            ))}
          </div>

          <Badge variant="outline">
            {requests.length}{" "}
            {requests.length === 1 ? "request" : "requests"}
          </Badge>
        </div>

        {error && !isLoading ? (
          <Card className="border-destructive/30">
            <CardContent className="flex items-center justify-between p-6">
              <p className="text-sm text-destructive">{error}</p>
              <Button variant="outline" size="sm" onClick={handleRefresh}>
                Retry
              </Button>
            </CardContent>
          </Card>
        ) : isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, idx) => (
              <Skeleton key={idx} className="h-24 w-full" />
            ))}
          </div>
        ) : requests.length === 0 ? (
          <Card className="border-[#dce7e2]">
            <CardContent className="flex flex-col items-center justify-center gap-2 p-10 text-center">
              <Inbox className="size-8 text-muted-foreground" />
              <p className="text-sm font-semibold text-[#1e3f35]">
                No {tab} visit requests
              </p>
              <p className="max-w-md text-xs text-muted-foreground">
                Share the Clinic Check-In QR at reception so walk-in patients can
                submit their visit request without picking a specific doctor.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {requests.map((reqItem) => {
              const targetQueueId = resolveQueueIdForRequest(reqItem);
              const isPriority = priorityByReq[reqItem.id] ?? false;
              const source = sourceByReq[reqItem.id] ?? "walk_in";

              return (
                <Card key={reqItem.id} className="border-[#dce7e2]">
                  <CardHeader className="pb-3">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <InitialAvatar
                          name={reqItem.patientName}
                          seed={reqItem.id}
                          size="md"
                        />
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <CardTitle className="text-base text-[#1e3f35]">
                              {reqItem.patientName}
                            </CardTitle>
                            <Badge variant={statusBadgeVariant[reqItem.status]}>
                              {reqItem.status}
                            </Badge>
                            {reqItem.preferredDoctorName && (
                              <Badge variant="outline">
                                Prefers {reqItem.preferredDoctorName}
                              </Badge>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {reqItem.patientPhone}
                            {reqItem.patientEmail
                              ? ` · ${reqItem.patientEmail}`
                              : ""}{" "}
                            ·{" "}
                            <span className="inline-flex items-center gap-1">
                              <Clock className="size-3" />
                              {formatWaitDuration(reqItem.createdAt)} ago (
                              {formatTime(reqItem.createdAt)})
                            </span>
                          </p>
                        </div>
                      </div>

                      {reqItem.status === "assigned" &&
                        reqItem.assignedQueueId && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              dispatch(
                                setSelectedQueueId(reqItem.assignedQueueId!),
                              );
                              navigate("/monitor");
                            }}
                          >
                            Token #{reqItem.assignedTokenNumber} · View Queue
                            <ArrowRight className="size-3.5" />
                          </Button>
                        )}
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-4">
                    <div className="rounded-xl bg-[#f7faf9] px-3.5 py-2.5 text-sm text-[#244b3e]">
                      <span className="font-semibold text-[#1e3f35]">
                        Visit Reason:{" "}
                      </span>
                      {reqItem.reason}
                    </div>

                    {reqItem.status === "pending" && (
                      <div className="flex flex-col gap-3 border-t border-[#eff4f1] pt-3 lg:flex-row lg:items-center lg:justify-between">
                        <div className="flex flex-1 flex-wrap items-center gap-2.5">
                          <Select
                            aria-label={`Assign doctor queue for ${reqItem.patientName}`}
                            value={targetQueueId ?? ""}
                            onChange={(e) =>
                              setSelectedQueueByReq((prev) => ({
                                ...prev,
                                [reqItem.id]: Number(e.target.value),
                              }))
                            }
                            className="max-w-xs"
                            disabled={openTodaysQueues.length === 0 || isWorking}
                          >
                            {openTodaysQueues.length === 0 ? (
                              <option value="">No open doctor queues</option>
                            ) : (
                              openTodaysQueues.map((q) => {
                                const sched = todayScheduleByDoctorId.get(
                                  q.doctorId,
                                );
                                const dutySuffix = sched
                                  ? sched.isActive
                                    ? ` · ${sched.startTime}–${sched.endTime}`
                                    : " · Off duty"
                                  : "";
                                return (
                                  <option key={q.id} value={q.id}>
                                    {q.doctorName} ({q.specialization}
                                    {dutySuffix})
                                  </option>
                                );
                              })
                            )}
                          </Select>

                          <Select
                            aria-label="Token source"
                            value={source}
                            onChange={(e) =>
                              setSourceByReq((prev) => ({
                                ...prev,
                                [reqItem.id]: e.target.value as TokenSource,
                              }))
                            }
                            className="w-36"
                            disabled={isWorking}
                          >
                            <option value="walk_in">Walk-in</option>
                            <option value="appointment">Appointment</option>
                          </Select>

                          <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-[#1e3f35]">
                            <input
                              type="checkbox"
                              checked={isPriority}
                              onChange={(e) =>
                                setPriorityByReq((prev) => ({
                                  ...prev,
                                  [reqItem.id]: e.target.checked,
                                }))
                              }
                              className="h-4 w-4 rounded border-border accent-primary"
                              disabled={isWorking}
                            />
                            Priority
                          </label>
                        </div>

                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                            onClick={() => void handleCancel(reqItem)}
                            disabled={isWorking}
                          >
                            <XCircle className="size-4" />
                            Cancel
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => void handleAssign(reqItem)}
                            disabled={!targetQueueId || isWorking}
                          >
                            <UserCheck className="size-4" />
                            Assign &amp; Issue Token
                          </Button>
                        </div>
                      </div>
                    )}

                    {reqItem.status === "assigned" &&
                      reqItem.assignedDoctorName && (
                        <p className="text-xs text-muted-foreground">
                          Assigned to{" "}
                          <strong className="text-[#1e3f35]">
                            {reqItem.assignedDoctorName}
                          </strong>{" "}
                          ({reqItem.assignedSpecialization}) as Token #
                          {reqItem.assignedTokenNumber} at{" "}
                          {formatTime(reqItem.assignedAt)}
                        </p>
                      )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      <Modal
        open={qrOpen && Boolean(checkInUrl)}
        onClose={() => setQrOpen(false)}
        title="Clinic Shared Check-In QR"
        description="Patients scanning this QR submit a visit request without picking a doctor; reception assigns them from the Visit Requests desk."
        maxWidthClass="max-w-md"
      >
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="rounded-2xl border border-[#dce7e2] bg-white p-5">
            <QRCodeSVG
              value={checkInUrl}
              size={200}
              level="M"
              fgColor="#1e3f35"
              bgColor="#ffffff"
            />
          </div>
          <div className="w-full rounded-xl border border-border bg-[#f4f8f6] px-3 py-2 text-left text-xs break-all text-[#244b3e]">
            {checkInUrl}
          </div>
          <div className="flex w-full gap-2">
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => void copyCheckInUrl()}
            >
              <Copy className="size-4" />
              Copy Link
            </Button>
            <Button asChild className="flex-1">
              <a href={checkInUrl} target="_blank" rel="noreferrer">
                <ExternalLink className="size-4" />
                Open Check-In Page
              </a>
            </Button>
          </div>
        </div>
      </Modal>
    </DashboardShell>
  );
}
