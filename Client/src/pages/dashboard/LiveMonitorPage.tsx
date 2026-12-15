import { useEffect, useState } from "react";
import {
  BellRing,
  Megaphone,
  Plus,
  QrCode,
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
  const { clinic, queues, tokensByQueueId, selectedQueueId, isMutating } =
    useAppSelector((state) => state.dashboard);

  const [addTokenOpen, setAddTokenOpen] = useState(false);
  const [qrQueue, setQrQueue] = useState<QueueListItem | null>(null);

  useEffect(() => {
    if (queues.length === 0) {
      void dispatch(fetchDashboardOverview());
    }
  }, [dispatch, queues.length]);

  const activeQueue =
    queues.find((q) => q.id === selectedQueueId) ?? queues[0] ?? null;
  const activeQueueId = activeQueue?.id ?? null;

  useEffect(() => {
    if (activeQueueId === null) return;
    void dispatch(fetchQueueTokens(activeQueueId));
    const timer = window.setInterval(() => {
      void dispatch(fetchQueueTokens(activeQueueId));
    }, POLL_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [dispatch, activeQueueId]);

  const tokens = activeQueueId ? (tokensByQueueId[activeQueueId] ?? []) : [];
  const waitingCount = tokens.filter((t) => t.status === "waiting").length;
  const calledToken = tokens.find((t) => t.status === "called");
  const canIssueTokens =
    user?.role === "admin" || user?.role === "receptionist";

  const handleCallNext = async () => {
    if (!activeQueue) return;
    const result = await dispatch(callNextQueueToken(activeQueue.id));
    if (callNextQueueToken.fulfilled.match(result)) {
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
      const labelMap = {
        skip: "Token skipped",
        complete: "Token completed",
        cancel: "Token cancelled",
        "no-show": "Marked as no-show",
        notified: "Patient marked notified",
      } as const;
      toast.success(labelMap[action]);
    } else if (result.payload) {
      toast.error(result.payload.message);
    }
  };

  return (
    <DashboardShell
      title="Live Queue Monitor"
      subtitle="Inspect tokens in call order (priority first) and intervene when needed."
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
                disabled={activeQueue.status === "closed"}
              >
                <Plus className="size-4" />
                Add Token
              </Button>
            )}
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
          </div>
        )
      }
    >
      {queues.length === 0 ? (
        <Card>
          <CardContent className="p-10 text-center text-sm text-muted-foreground">
            No queues available yet. Open today&apos;s queue for a doctor from
            the Queues tab first.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-5">
          {/* Queue selector + Waiting room header (inspired by Preview Image 2) */}
          <Card className="border-[#dce7e2]">
            <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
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

              <div className="w-full sm:w-80">
                <Select
                  aria-label="Select queue to monitor"
                  value={activeQueueId ?? ""}
                  onChange={(e) =>
                    dispatch(setSelectedQueueId(Number(e.target.value)))
                  }
                >
                  {queues.map((q) => (
                    <option key={q.id} value={q.id}>
                      {q.doctorName} ({q.specialization}) — {q.queueDate} [
                      {q.status}]
                    </option>
                  ))}
                </Select>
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
              </div>
            </div>
          )}

          {/* Token list */}
          <LiveWaitingList
            tokens={tokens}
            isMutating={isMutating}
            onAction={(pubId, action) => void handleTokenAction(pubId, action)}
          />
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
