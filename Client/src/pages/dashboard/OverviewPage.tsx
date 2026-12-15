import { useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  CalendarPlus,
  CheckCircle2,
  Clock,
  PauseCircle,
  Stethoscope,
  UserPlus,
  Users,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { AddStaffModal } from "@/components/dashboard/AddStaffModal";
import { AddTokenModal } from "@/components/dashboard/AddTokenModal";
import { ClinicIdentityCard } from "@/components/dashboard/ClinicIdentityCard";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { DoctorQueueCard } from "@/components/dashboard/DoctorQueueCard";
import { QrCodeDialog } from "@/components/dashboard/QrCodeDialog";
import { StatCard } from "@/components/dashboard/StatCard";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/modal";
import { Skeleton } from "@/components/ui/skeleton";
import { getTodayClinicDate } from "@/lib/formatters";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  changeQueueStatus,
  fetchDashboardOverview,
  openDoctorQueue,
  setSelectedQueueId,
} from "@/store/slices/dashboardSlice";
import type { QueueListItem, QueueStatus } from "@/types/dashboard.types";

export function OverviewPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const user = useAppSelector((state) => state.auth.user);
  const { clinic, directory, doctors, queues, tokensByQueueId, isLoadingOverview, isMutating } =
    useAppSelector((state) => state.dashboard);

  const [addStaffOpen, setAddStaffOpen] = useState(false);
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
  const isAdmin = user?.role === "admin";
  const isReceptionist = user?.role === "receptionist";
  const isDoctor = user?.role === "doctor";
  const today = getTodayClinicDate();

  const visibleDoctors = isDoctor
    ? doctors.filter((d) => d.userId === user?.id)
    : doctors;
  const visibleDoctorIds = new Set(visibleDoctors.map((d) => d.id));
  const todaysQueues = queues.filter(
    (q) => q.queueDate === today && (!isDoctor || visibleDoctorIds.has(q.doctorId)),
  );
  const openTodaysQueues = todaysQueues.filter((q) => q.status === "open");
  const queueByDoctorId = new Map(todaysQueues.map((q) => [q.doctorId, q]));

  const doctorsWithoutQueue = visibleDoctors.filter(
    (d) => !queueByDoctorId.has(d.id),
  );
  const pausedQueues = todaysQueues.filter((q) => q.status === "paused");

  const totalWaitingToday = todaysQueues.reduce((sum, q) => {
    const tokens = tokensByQueueId[q.id] ?? [];
    return sum + tokens.filter((t) => t.status === "waiting").length;
  }, 0);
  const totalDoneToday = todaysQueues.reduce((sum, q) => {
    const tokens = tokensByQueueId[q.id] ?? [];
    return sum + tokens.filter((t) => t.status === "done").length;
  }, 0);

  const ownDoctor = visibleDoctors[0];
  const ownQueue = ownDoctor ? queueByDoctorId.get(ownDoctor.id) : undefined;
  const ownTokens = ownQueue ? (tokensByQueueId[ownQueue.id] ?? []) : [];
  const ownCalledToken = ownTokens.find((t) => t.status === "called");
  const ownWaitingCount = ownTokens.filter((t) => t.status === "waiting").length;
  const ownDoneCount = ownTokens.filter((t) => t.status === "done").length;

  const pageTitle = isDoctor
    ? "Doctor Dashboard"
    : isReceptionist
      ? "Front Desk Overview"
      : "Clinic Overview";
  const pageSubtitle = isDoctor
    ? `Your consultation queue · ${today}`
    : isReceptionist
      ? `Daily patient intake & queue desk · ${today}`
      : `Daily operational snapshot · ${today}`;

  const handleOpenQueue = async (doctorId: number) => {
    const result = await dispatch(openDoctorQueue(doctorId));
    if (openDoctorQueue.fulfilled.match(result)) {
      toast.success("Today's queue opened");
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
      toast.success(
        status === "paused" ? "Queue paused" : "Queue resumed",
      );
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
      toast.success("Queue closed for today");
      setCloseConfirmQueue(null);
    } else if (result.payload) {
      toast.error(result.payload.message);
    }
  };

  const handleMonitorQueue = (queueId: number) => {
    dispatch(setSelectedQueueId(queueId));
    navigate("/monitor");
  };

  return (
    <DashboardShell
      title={pageTitle}
      subtitle={pageSubtitle}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          {isReceptionist && (
            <Button
              size="sm"
              variant="secondary"
              disabled={openTodaysQueues.length === 0}
              onClick={() => {
                setAddPatientQueue(null);
                setAddPatientOpen(true);
              }}
              title={
                openTodaysQueues.length === 0
                  ? "Open a doctor's queue first"
                  : "Manually add a walk-in or appointment patient"
              }
            >
              <UserPlus className="size-4" />
              Add Patient
            </Button>
          )}
          {isAdmin && (
            <Button size="sm" variant="outline" onClick={() => setAddStaffOpen(true)}>
              <UserPlus className="size-4" />
              Add Staff
            </Button>
          )}
          <Button size="sm" onClick={() => navigate("/monitor")}>
            <Activity className="size-4" />
            {isDoctor ? "Open My Queue" : "Live Monitor"}
          </Button>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Clinic Identity Card */}
        {clinic ? (
          <ClinicIdentityCard clinic={clinic} />
        ) : (
          <Skeleton className="h-36 w-full" />
        )}

        {/* Alerts for unopened or paused queues */}
        {(doctorsWithoutQueue.length > 0 || pausedQueues.length > 0) && (
          <section className="space-y-2.5" aria-label="Operational alerts">
            {doctorsWithoutQueue.length > 0 && (
              <div className="flex flex-col gap-3 rounded-2xl border border-[#f3d49b] bg-[#fef9ee] px-4 py-3.5 text-sm text-[#7a4b0b] sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="mt-0.5 size-4 shrink-0 text-[#b4690e]" />
                  <div>
                    {isDoctor ? (
                      <>
                        <span className="font-semibold">
                          Your queue has not been opened today yet.
                        </span>{" "}
                        <span>
                          Please ask reception or your clinic admin to open it.
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="font-semibold">
                          {doctorsWithoutQueue.length} doctor
                          {doctorsWithoutQueue.length > 1 ? "s have" : " has"}{" "}
                          no queue opened today:
                        </span>{" "}
                        <span>
                          {doctorsWithoutQueue.map((d) => d.name).join(", ")}
                        </span>
                      </>
                    )}
                  </div>
                </div>
                {canManageQueues && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="shrink-0 border-[#e7be73] bg-white hover:bg-[#fffaf0]"
                    onClick={() => navigate("/queues")}
                  >
                    <CalendarPlus className="size-4" />
                    Open Queue
                  </Button>
                )}
              </div>
            )}

            {pausedQueues.length > 0 && (
              <div className="flex flex-col gap-3 rounded-2xl border border-[#f5c2c7] bg-[#fff5f6] px-4 py-3.5 text-sm text-[#842029] sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-2.5">
                  <PauseCircle className="mt-0.5 size-4 shrink-0 text-[#b02a37]" />
                  <div>
                    {isDoctor ? (
                      <span className="font-semibold">
                        Your queue is currently paused by reception.
                      </span>
                    ) : (
                      <>
                        <span className="font-semibold">
                          {pausedQueues.length} queue
                          {pausedQueues.length > 1 ? "s are" : " is"} currently
                          paused:
                        </span>{" "}
                        <span>
                          {pausedQueues.map((q) => q.doctorName).join(", ")}
                        </span>
                      </>
                    )}
                  </div>
                </div>
                {canManageQueues && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="shrink-0 border-[#f1aeb5] bg-white hover:bg-[#fff8f8]"
                    onClick={() => navigate("/queues")}
                  >
                    Manage Queues
                  </Button>
                )}
              </div>
            )}
          </section>
        )}

        {/* Role-specific KPI Strip (counts only, zero PII) */}
        {isDoctor ? (
          <section
            className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
            aria-label="Doctor queue metrics"
          >
            <StatCard
              label="Queue Status"
              value={
                ownQueue
                  ? ownQueue.status.charAt(0).toUpperCase() +
                    ownQueue.status.slice(1)
                  : "Not Opened"
              }
              helper={ownDoctor ? ownDoctor.specialization : "Your room"}
              icon={Stethoscope}
              toneClass="bg-[#e5f5ed] text-[#1f5e48]"
            />
            <StatCard
              label="Now Serving"
              value={ownCalledToken ? `#${ownCalledToken.tokenNumber}` : "—"}
              helper="Current active token"
              icon={Activity}
              toneClass="bg-[#dff3fb] text-[#1c5e7a]"
            />
            <StatCard
              label="Waiting For You"
              value={ownWaitingCount}
              helper="Patients in waiting room"
              icon={Clock}
              toneClass="bg-[#fce8dc] text-[#8a4320]"
            />
            <StatCard
              label="Completed Today"
              value={ownDoneCount}
              helper="Finished consultations"
              icon={CheckCircle2}
              toneClass="bg-[#e6e4fb] text-[#4a3e94]"
            />
          </section>
        ) : isReceptionist ? (
          <section
            className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
            aria-label="Front desk metrics"
          >
            <StatCard
              label="Doctors"
              value={doctors.length}
              helper="Registered in clinic"
              icon={Stethoscope}
              toneClass="bg-[#e5f5ed] text-[#1f5e48]"
            />
            <StatCard
              label="Queues Open"
              value={openTodaysQueues.length}
              helper={`${todaysQueues.length} opened today`}
              icon={CalendarPlus}
              toneClass="bg-[#dff3fb] text-[#1c5e7a]"
            />
            <StatCard
              label="Waiting Now"
              value={totalWaitingToday}
              helper="Across today's active queues"
              icon={Clock}
              toneClass="bg-[#fce8dc] text-[#8a4320]"
            />
            <StatCard
              label="Completed Today"
              value={totalDoneToday}
              helper="Visits finished today"
              icon={CheckCircle2}
              toneClass="bg-[#e6e4fb] text-[#4a3e94]"
            />
          </section>
        ) : (
          <section
            className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
            aria-label="Clinic summary metrics"
          >
            <StatCard
              label="Doctors"
              value={directory?.counts.doctors ?? doctors.length}
              helper={`${todaysQueues.length} queue${todaysQueues.length === 1 ? "" : "s"} opened today`}
              icon={Stethoscope}
              toneClass="bg-[#e5f5ed] text-[#1f5e48]"
            />
            <StatCard
              label="Receptionists"
              value={directory?.counts.receptionists ?? "—"}
              helper="Front desk staff"
              icon={Users}
              toneClass="bg-[#dff3fb] text-[#1c5e7a]"
            />
            <StatCard
              label="Admins"
              value={directory?.counts.admins ?? "—"}
              helper="Clinic administrators"
              icon={UserPlus}
              toneClass="bg-[#e6e4fb] text-[#4a3e94]"
            />
            <StatCard
              label="Waiting Now"
              value={totalWaitingToday}
              helper="Across today's active queues"
              icon={Activity}
              toneClass="bg-[#fce8dc] text-[#8a4320]"
            />
          </section>
        )}

        {/* Today's Doctor Queues Grid */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-[#1e3f35]">
                {isDoctor ? "My Today's Queue" : "Today's Doctor Queues"}
              </h2>
              <p className="text-xs text-muted-foreground">
                {isDoctor
                  ? "Your current consultation queue status and quick access."
                  : "One card per registered doctor with current status, serving token, and waiting count."}
              </p>
            </div>
          </div>

          {isLoadingOverview && visibleDoctors.length === 0 ? (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              <Skeleton className="h-48" />
              <Skeleton className="h-48" />
              <Skeleton className="h-48" />
            </div>
          ) : visibleDoctors.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#d6e2dc] bg-white p-10 text-center">
              <p className="font-semibold text-[#1e3f35]">
                No doctors registered yet
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Add a doctor from Staff Management to open today&apos;s first
                queue.
              </p>
              {isAdmin && (
                <Button
                  size="sm"
                  className="mt-4"
                  onClick={() => setAddStaffOpen(true)}
                >
                  <UserPlus className="size-4" />
                  Add First Doctor
                </Button>
              )}
            </div>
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
      </div>

      <AddStaffModal
        open={addStaffOpen}
        onClose={() => setAddStaffOpen(false)}
      />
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
            ? `Closing ${closeConfirmQueue.doctorName}'s queue stops new patients from joining and cannot be reopened today.`
            : ""
        }
        confirmLabel="Close Queue"
        destructive
        isLoading={isMutating}
      />
    </DashboardShell>
  );
}
