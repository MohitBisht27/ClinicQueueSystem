import { useEffect, useState } from "react";
import {
  BellRing,
  ChevronDown,
  ChevronUp,
  Megaphone,
  QrCode,
  UserPlus,
} from "lucide-react";
import { toast } from "sonner";
import { AddTokenModal } from "@/components/dashboard/AddTokenModal";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { LiveWaitingList } from "@/components/dashboard/LiveWaitingList";
import { QrCodeDialog } from "@/components/dashboard/QrCodeDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { getSoundAlertsEnabled, playTurnChime } from "@/lib/alerts";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  callNextQueueToken,
  fetchDashboardOverview,
  fetchQueueTokens,
  performTokenAction,
  setSelectedQueueId,
} from "@/store/slices/dashboardSlice";
import type { QueueListItem } from "@/types/dashboard.types";

const POLL_INTERVAL_MS = 15_000;

export function LiveMonitorPage() {
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const {
    clinic,
    doctors,
    queues,
    tokensByQueueId,
    selectedQueueId,
    isMutating,
  } = useAppSelector((state) => state.dashboard);

  const [addTokenOpen, setAddTokenOpen] = useState(false);
  const [qrQueue, setQrQueue] = useState<QueueListItem | null>(null);
  const [showClosedHistory, setShowClosedHistory] = useState(false);

  useEffect(() => {
    void dispatch(fetchDashboardOverview());
  }, [dispatch]);

  const isDoctor = user?.role === "doctor";
  const ownDoctorIds = new Set(
    doctors.filter((d) => d.userId === user?.id).map((d) => d.id),
  );
  const accessibleQueues = isDoctor
    ? queues.filter((q) => ownDoctorIds.has(q.doctorId))
    : queues;

  const activeQueue =
    accessibleQueues.find((q) => q.id === selectedQueueId) ??
    accessibleQueues[0] ??
    null;
  const activeQueueId = activeQueue?.id ?? null;

  useEffect(() => {
    if (activeQueueId === null) return;
    if (!tokensByQueueId[activeQueueId]) {
      void dispatch(fetchQueueTokens(activeQueueId));
    }
    const timer = window.setInterval(() => {
      void dispatch(fetchQueueTokens(activeQueueId));
    }, POLL_INTERVAL_MS);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch, activeQueueId]);

  const tokens = activeQueueId ? (tokensByQueueId[activeQueueId] ?? []) : [];
  const activeTokens = tokens.filter(
    (t) => t.status === "waiting" || t.status === "called",
  );
  const closedTokens = tokens.filter(
    (t) => t.status !== "waiting" && t.status !== "called",
  );
  const waitingCount = activeTokens.filter((t) => t.status === "waiting").length;
  const calledToken = activeTokens.find((t) => t.status === "called");
  const canIssueTokens =
    user?.role === "admin" || user?.role === "receptionist";
  const canOperateConsultation = user?.role === "doctor";
  const pageTitle = isDoctor
    ? "My Consultation Queue"
    : user?.role === "receptionist"
      ? "Reception Queue Desk"
      : "Live Queue Monitor";
  const pageSubtitle = isDoctor
    ? "Call the next patient, mark notifications, and complete consultations."
    : user?.role === "receptionist"
      ? "Register walk-in or appointment patients and manage the waiting room."
      : "Read-only live view of active tokens in call order, plus desk controls.";

  const handleCallNext = async () => {
    if (!activeQueue) return;
    const result = await dispatch(callNextQueueToken(activeQueue.id));
    if (callNextQueueToken.fulfilled.match(result)) {
      if (getSoundAlertsEnabled()) {
        void playTurnChime();
      }
      toast.success(
        `Called token #${result.payload.token.tokenNumber} (${result.payload.token.patientName})`,
      );
    } else if (result.payload) {
      toast.error(result.payload.message);
    }
  };

  const handleTokenAction = async (
    tokenPublicId: string,
    action: "skip" | "complete" | "cancel" | "no-show" | "notified",
  ) => {
    if (!activeQueue) return;
    const result = await dispatch(
      performTokenAction({
        queueId: activeQueue.id,
        tokenPublicId,
        action,
      }),
    );
    if (performTokenAction.fulfilled.match(result)) {
      if (action === "notified") {
        const delivery = result.payload.delivery;
        if (delivery?.delivered) {
          toast.success("Turn alert email sent to patient");
        } else if (delivery?.channel === "none") {
          toast.success(
            "Patient marked notified on tracker (no email address on file)",
          );
        } else {
          toast.success(
            "Patient marked notified on tracker (email delivery unavailable)",
          );
        }
        return;
      }

      const labelMap = {
        skip: "Token skipped",
        complete: "Token completed",
        cancel: "Token cancelled",
        "no-show": "Marked as no-show",
      } as const;
      toast.success(labelMap[action]);
    } else if (result.payload) {
      toast.error(result.payload.message);
    }
  };

  return (
    <DashboardShell
      title={pageTitle}
      subtitle={pageSubtitle}
      actions={
        activeQueue && (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setQrQueue(activeQueue)}
            >
              <QrCode className="size-4" />
              Queue QR
            </Button>
            {canIssueTokens && (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setAddTokenOpen(true)}
                disabled={activeQueue.status !== "open"}
                title={
                  activeQueue.status !== "open"
                    ? "Queue must be open to add a patient"
                    : "Manually add a patient to this queue"
                }
              >
                <UserPlus className="size-4" />
                Add Patient
              </Button>
            )}
            {canOperateConsultation && (
              <Button
                size="sm"
                onClick={() => void handleCallNext()}
                disabled={
                  isMutating ||
                  activeQueue.status !== "open" ||
                  Boolean(calledToken) ||
                  waitingCount === 0
                }
              >
                <Megaphone className="size-4" />
                Call Next
              </Button>
            )}
          </div>
        )
      }
    >
      {accessibleQueues.length === 0 ? (
        <Card>
          <CardContent className="p-10 text-center text-sm text-muted-foreground">
            {isDoctor
              ? "No queue has been opened for you yet. Ask reception or your clinic admin to open today's queue."
              : "No queues available yet. Open today's queue for a doctor from the Queues tab first."}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-5">
          {/* Queue selector + Waiting room header (inspired by Preview Image 2) */}
          <Card className="border-[#dce7e2]">
            <CardContent className="flex flex-col gap-4 p-5 pt-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="text-lg font-bold text-[#1e3f35]">
                    Waiting room
                  </h2>
                  <Badge variant="priority">{waitingCount} waiting</Badge>
                  {activeQueue && (
                    <Badge variant={activeQueue.status}>
                      {activeQueue.status}
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  Sorted by priority first, then token number · Auto-updates
                  every 15s
                </p>
              </div>

              <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
                {isDoctor && accessibleQueues.length <= 1 ? (
                  activeQueue && (
                    <div className="rounded-xl border border-[#dce7e2] bg-[#f7faf9] px-3.5 py-2 text-xs font-medium text-[#1e3f35]">
                      {activeQueue.doctorName} ({activeQueue.specialization}) ·{" "}
                      {activeQueue.queueDate}
                    </div>
                  )
                ) : (
                  <div className="w-full sm:w-72">
                    <Select
                      aria-label="Select queue to monitor"
                      value={activeQueueId ?? ""}
                      onChange={(e) =>
                        dispatch(setSelectedQueueId(Number(e.target.value)))
                      }
                    >
                      {accessibleQueues.map((q) => (
                        <option key={q.id} value={q.id}>
                          {q.doctorName} ({q.specialization}) — {q.queueDate} [
                          {q.status}]
                        </option>
                      ))}
                    </Select>
                  </div>
                )}
                {activeQueue && canOperateConsultation && (
                  <Button
                    size="sm"
                    onClick={() => void handleCallNext()}
                    disabled={
                      isMutating ||
                      activeQueue.status !== "open" ||
                      Boolean(calledToken) ||
                      waitingCount === 0
                    }
                    className="shrink-0"
                  >
                    <Megaphone className="size-4" />
                    Call Next
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Currently Serving Highlight Strip */}
          {calledToken && (
            <div className="flex flex-col gap-3 rounded-2xl border border-[#b7e268] bg-[#f4fce3] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <span className="inline-flex h-10 items-center rounded-xl bg-[#1d3b14] px-3 text-base font-bold tabular-nums text-white">
                  #{calledToken.tokenNumber}
                </span>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#2f5d1e]">
                    Currently Called
                  </p>
                  <p className="font-semibold text-[#1d3b14]">
                    {calledToken.patientName} · {calledToken.patientPhone}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {canOperateConsultation ? (
                  <>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        void handleTokenAction(calledToken.publicId, "notified")
                      }
                      disabled={isMutating || Boolean(calledToken.notifiedAt)}
                    >
                      <BellRing className="size-3.5" />
                      {calledToken.notifiedAt ? "Notified" : "Mark Notified"}
                    </Button>
                    <Button
                      size="sm"
                      onClick={() =>
                        void handleTokenAction(calledToken.publicId, "complete")
                      }
                      disabled={isMutating}
                    >
                      Complete
                    </Button>
                  </>
                ) : (
                  <Badge variant="called">In consultation with doctor</Badge>
                )}
              </div>
            </div>
          )}

          {/* Active waiting & currently called tokens */}
          <LiveWaitingList
            tokens={activeTokens}
            isMutating={isMutating}
            canOperateConsultation={canOperateConsultation}
            canCancelTokens={canIssueTokens}
            onAction={(pubId, action) => void handleTokenAction(pubId, action)}
            emptyTitle={
              closedTokens.length > 0
                ? "No active patients remaining in the queue"
                : isDoctor
                  ? "No patients waiting yet"
                  : undefined
            }
            emptyDescription={
              closedTokens.length > 0
                ? "All queued patients have been completed or closed. View them in Completed & closed below."
                : isDoctor
                  ? "Patients checked in by reception or via queue QR will appear here."
                  : undefined
            }
          />

          {/* Completed & closed history (kept separate from active Waiting room) */}
          {closedTokens.length > 0 && (
            <div className="space-y-3 pt-1">
              <div className="flex items-center justify-between">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowClosedHistory((prev) => !prev)}
                  className="gap-2 text-muted-foreground hover:text-[#1e3f35]"
                >
                  {showClosedHistory ? (
                    <ChevronUp className="size-4" />
                  ) : (
                    <ChevronDown className="size-4" />
                  )}
                  <span>Completed &amp; closed</span>
                  <Badge variant="outline">{closedTokens.length}</Badge>
                </Button>
              </div>
              {showClosedHistory && (
                <LiveWaitingList
                  tokens={closedTokens}
                  isMutating={isMutating}
                  canOperateConsultation={false}
                  canCancelTokens={false}
                  onAction={(pubId, action) =>
                    void handleTokenAction(pubId, action)
                  }
                />
              )}
            </div>
          )}
        </div>
      )}

      <AddTokenModal
        open={addTokenOpen}
        queueId={activeQueueId}
        doctorName={activeQueue?.doctorName}
        onClose={() => setAddTokenOpen(false)}
      />
      <QrCodeDialog
        queue={qrQueue}
        clinicName={clinic?.name}
        onClose={() => setQrQueue(null)}
      />
    </DashboardShell>
  );
}
