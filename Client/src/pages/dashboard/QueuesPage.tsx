import { useEffect, useState } from "react";
import {
  Activity,
  Copy,
  Pause,
  Play,
  Plus,
  QrCode,
  Square,
  Tv,
  UserPlus,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { AddTokenModal } from "@/components/dashboard/AddTokenModal";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { DoctorQueueCard } from "@/components/dashboard/DoctorQueueCard";
import { InitialAvatar } from "@/components/dashboard/InitialAvatar";
import { QrCodeDialog } from "@/components/dashboard/QrCodeDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/modal";
import { getTodayClinicDate } from "@/lib/formatters";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  changeQueueStatus,
  fetchDashboardOverview,
  openDoctorQueue,
  setSelectedQueueId,
} from "@/store/slices/dashboardSlice";
import type { QueueListItem, QueueStatus } from "@/types/dashboard.types";

export function QueuesPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const user = useAppSelector((state) => state.auth.user);
  const { clinic, doctors, queues, tokensByQueueId, isMutating } =
    useAppSelector((state) => state.dashboard);

  const [addPatientOpen, setAddPatientOpen] = useState(false);
  const [addPatientQueue, setAddPatientQueue] =
    useState<QueueListItem | null>(null);
  const [qrQueue, setQrQueue] = useState<QueueListItem | null>(null);
  const [closeConfirmQueue, setCloseConfirmQueue] =
    useState<QueueListItem | null>(null);

  useEffect(() => {
    void dispatch(fetchDashboardOverview());
  }, [dispatch]);

  const canManageQueues =
    user?.role === "admin" || user?.role === "receptionist";
  const isDoctor = user?.role === "doctor";
  const today = getTodayClinicDate();

  const visibleDoctors = isDoctor
    ? doctors.filter((d) => d.userId === user?.id)
    : doctors;
  const visibleDoctorIds = new Set(visibleDoctors.map((d) => d.id));
  const accessibleQueues = queues.filter(
    (q) => !isDoctor || visibleDoctorIds.has(q.doctorId),
  );
  const todaysQueues = accessibleQueues.filter((q) => q.queueDate === today);
  const openTodaysQueues = todaysQueues.filter((q) => q.status === "open");
  const pastQueues = accessibleQueues.filter((q) => q.queueDate !== today);
  const queueByDoctorId = new Map(todaysQueues.map((q) => [q.doctorId, q]));

  const handleOpenQueue = async (doctorId: number) => {
    const result = await dispatch(openDoctorQueue(doctorId));
    if (openDoctorQueue.fulfilled.match(result)) {
      toast.success("Queue opened for today");
    } else if (result.payload) {
      toast.error(result.payload.message);
    }
  };

  const handleChangeStatus = async (
    queue: QueueListItem,
    status: QueueStatus,
  ) => {
    if (status === "closed") {
      setCloseConfirmQueue(queue);
      return;
    }
    const result = await dispatch(
      changeQueueStatus({ queueId: queue.id, status }),
    );
    if (changeQueueStatus.fulfilled.match(result)) {
      toast.success(status === "paused" ? "Queue paused" : "Queue resumed");
    } else if (result.payload) {
      toast.error(result.payload.message);
    }
  };

  const handleConfirmClose = async () => {
    if (!closeConfirmQueue) return;
    const result = await dispatch(
      changeQueueStatus({ queueId: closeConfirmQueue.id, status: "closed" }),
    );
    if (changeQueueStatus.fulfilled.match(result)) {
      toast.success("Queue closed permanently");
      setCloseConfirmQueue(null);
    } else if (result.payload) {
      toast.error(result.payload.message);
    }
  };

  const copyJoinLink = async (queue: QueueListItem) => {
    const link = `${window.location.origin}/q/${queue.publicId}`;
    try {
      await navigator.clipboard.writeText(link);
      toast.success(`Join link copied for ${queue.doctorName}`);
    } catch {
      toast.error("Could not copy join link");
    }
  };

  const handleMonitorQueue = (queueId: number) => {
    dispatch(setSelectedQueueId(queueId));
    navigate("/monitor");
  };

  return (
    <DashboardShell
      title="Queue Management"
      subtitle="Open daily doctor queues, pause/resume walk-ins, and share QR join links."
      actions={
        canManageQueues && (
          <Button
            size="sm"
            disabled={openTodaysQueues.length === 0}
            onClick={() => {
              setAddPatientQueue(null);
              setAddPatientOpen(true);
            }}
            title={
              openTodaysQueues.length === 0
                ? "Open a doctor's queue first"
                : "Manually add a patient to an open queue"
            }
          >
            <UserPlus className="size-4" />
            Add Patient
          </Button>
        )
      }
    >
      <div className="space-y-6">
        {/* Doctor Cards for Today */}
        <section className="space-y-3">
          <h2 className="text-base font-bold text-[#1e3f35]">
            Doctors &amp; Today&apos;s Queues ({today})
          </h2>
          {visibleDoctors.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center text-sm text-muted-foreground">
                No doctors found in this clinic yet.
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {visibleDoctors.map((doctor) => {
                const queue = queueByDoctorId.get(doctor.id);
                const tokens = queue ? (tokensByQueueId[queue.id] ?? []) : [];
                return (
                  <DoctorQueueCard
                    key={doctor.id}
                    doctor={doctor}
                    queue={queue}
                    tokens={tokens}
                    canManageQueues={canManageQueues}
                    isBusy={isMutating}
                    onOpenQueue={(docId) => void handleOpenQueue(docId)}
                    onChangeStatus={(q, st) => void handleChangeStatus(q, st)}
                    onShowQr={setQrQueue}
                    onMonitorQueue={handleMonitorQueue}
                    onAddPatient={(q) => {
                      setAddPatientQueue(q);
                      setAddPatientOpen(true);
                    }}
                  />
                );
              })}
            </div>
          )}
        </section>

        {/* Detailed Today's Queue Table (with copy link & QR) */}
        <Card className="border-[#dce7e2]">
          <CardHeader>
            <CardTitle className="text-base text-[#1e3f35]">
              Today&apos;s Queue Links &amp; Controls
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-y border-[#e6edea] bg-[#f7faf9] text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="px-5 py-3 font-medium">Doctor</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Tokens Issued</th>
                    <th className="px-4 py-3 font-medium">Join Link</th>
                    <th className="px-5 py-3 text-right font-medium">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ebf0ed]">
                  {visibleDoctors.map((doctor) => {
                    const queue = queueByDoctorId.get(doctor.id);
                    return (
                      <tr key={doctor.id} className="hover:bg-[#fafcfb]">
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <InitialAvatar
                              name={doctor.name}
                              seed={doctor.id}
                              size="sm"
                            />
                            <div>
                              <p className="font-semibold text-[#1e3f35]">
                                {doctor.name}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {doctor.specialization}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          {queue ? (
                            <Badge variant={queue.status}>
                              {queue.status}
                            </Badge>
                          ) : (
                            <Badge variant="outline">Not opened</Badge>
                          )}
                        </td>
                        <td className="px-4 py-3.5 tabular-nums font-medium text-[#1e3f35]">
                          {queue ? queue.lastTokenNumber : 0}
                        </td>
                        <td className="px-4 py-3.5">
                          {queue ? (
                            <div className="flex items-center gap-1.5">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => void copyJoinLink(queue)}
                              >
                                <Copy className="size-3.5" />
                                Copy URL
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => setQrQueue(queue)}
                              >
                                <QrCode className="size-3.5" />
                                QR
                              </Button>
                              <Button asChild size="sm" variant="ghost">
                                <a
                                  href={`/display/${queue.publicId}`}
                                  target="_blank"
                                  rel="noreferrer"
                                >
                                  <Tv className="size-3.5" />
                                  TV
                                </a>
                              </Button>
                            </div>
                          ) : (
                            <span className="text-xs text-muted-foreground">
                              Open queue to generate link
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          {!queue ? (
                            canManageQueues && (
                              <Button
                                size="sm"
                                onClick={() => void handleOpenQueue(doctor.id)}
                                disabled={isMutating}
                              >
                                <Plus className="size-3.5" />
                                Open Today
                              </Button>
                            )
                          ) : (
                            <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                              {canManageQueues && queue.status === "open" && (
                                <Button
                                  size="sm"
                                  onClick={() => {
                                    setAddPatientQueue(queue);
                                    setAddPatientOpen(true);
                                  }}
                                >
                                  <UserPlus className="size-3.5" />
                                  Add Patient
                                </Button>
                              )}
                              <Button
                                size="sm"
                                variant="secondary"
                                onClick={() => handleMonitorQueue(queue.id)}
                              >
                                <Activity className="size-3.5" />
                                Monitor
                              </Button>
                              {canManageQueues && queue.status === "open" && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() =>
                                    void handleChangeStatus(queue, "paused")
                                  }
                                  disabled={isMutating}
                                >
                                  <Pause className="size-3.5" />
                                  Pause
                                </Button>
                              )}
                              {canManageQueues && queue.status === "paused" && (
                                <Button
                                  size="sm"
                                  onClick={() =>
                                    void handleChangeStatus(queue, "open")
                                  }
                                  disabled={isMutating}
                                >
                                  <Play className="size-3.5" />
                                  Resume
                                </Button>
                              )}
                              {canManageQueues && queue.status !== "closed" && (
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                                  onClick={() =>
                                    void handleChangeStatus(queue, "closed")
                                  }
                                  disabled={isMutating}
                                >
                                  <Square className="size-3.5" />
                                  Close
                                </Button>
                              )}
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* Recent Past Queues */}
        {pastQueues.length > 0 && (
          <Card className="border-[#dce7e2]">
            <CardHeader>
              <CardTitle className="text-base text-[#1e3f35]">
                Previous Days&apos; Queues
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-y border-[#e6edea] bg-[#f7faf9] text-xs uppercase text-muted-foreground">
                    <tr>
                      <th className="px-5 py-3 font-medium">Date</th>
                      <th className="px-4 py-3 font-medium">Doctor</th>
                      <th className="px-4 py-3 font-medium">Status</th>
                      <th className="px-4 py-3 font-medium">Total Tokens</th>
                      <th className="px-5 py-3 text-right font-medium">
                        Inspect
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ebf0ed]">
                    {pastQueues.slice(0, 10).map((q) => (
                      <tr key={q.id} className="hover:bg-[#fafcfb]">
                        <td className="px-5 py-3 tabular-nums">{q.queueDate}</td>
                        <td className="px-4 py-3 font-medium text-[#1e3f35]">
                          {q.doctorName}
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant={q.status}>{q.status}</Badge>
                        </td>
                        <td className="px-4 py-3 tabular-nums">
                          {q.lastTokenNumber}
                        </td>
                        <td className="px-5 py-3 text-right">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleMonitorQueue(q.id)}
                          >
                            View
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      <AddTokenModal
        open={addPatientOpen}
        queueId={addPatientQueue?.id ?? null}
        queues={todaysQueues}
        doctorName={addPatientQueue?.doctorName}
        onClose={() => {
          setAddPatientOpen(false);
          setAddPatientQueue(null);
        }}
      />
      <QrCodeDialog
        queue={qrQueue}
        clinicName={clinic?.name}
        onClose={() => setQrQueue(null)}
      />
      <ConfirmDialog
        open={Boolean(closeConfirmQueue)}
        onClose={() => setCloseConfirmQueue(null)}
        onConfirm={handleConfirmClose}
        title="Close Queue Permanently?"
        description={
          closeConfirmQueue
            ? `Once closed, ${closeConfirmQueue.doctorName}'s queue for ${closeConfirmQueue.queueDate} cannot be reopened.`
            : ""
        }
        confirmLabel="Close Queue"
        destructive
        isLoading={isMutating}
      />
    </DashboardShell>
  );
}
