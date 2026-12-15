import {
  Activity,
  Pause,
  Play,
  Plus,
  QrCode,
  Square,
  UserPlus,
} from "lucide-react";
import { InitialAvatar } from "@/components/dashboard/InitialAvatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type {
  DoctorSummary,
  QueueListItem,
  QueueStatus,
  QueueTokenRecord,
} from "@/types/dashboard.types";

interface DoctorQueueCardProps {
  doctor: DoctorSummary;
  queue: QueueListItem | undefined;
  tokens: QueueTokenRecord[];
  canManageQueues: boolean;
  isBusy: boolean;
  onOpenQueue: (doctorId: number) => void;
  onChangeStatus: (queue: QueueListItem, status: QueueStatus) => void;
  onShowQr: (queue: QueueListItem) => void;
  onMonitorQueue: (queueId: number) => void;
  onAddPatient?: (queue: QueueListItem) => void;
}

const STATUS_LABELS: Record<QueueStatus, string> = {
  open: "Open",
  paused: "Paused",
  closed: "Closed",
};

export function DoctorQueueCard({
  doctor,
  queue,
  tokens,
  canManageQueues,
  isBusy,
  onOpenQueue,
  onChangeStatus,
  onShowQr,
  onMonitorQueue,
  onAddPatient,
}: DoctorQueueCardProps) {
  const waitingCount = tokens.filter((t) => t.status === "waiting").length;
  const calledToken = tokens.find((t) => t.status === "called");
  const doneCount = tokens.filter((t) => t.status === "done").length;

  return (
    <Card className="border-[#dce7e2] transition-shadow hover:shadow-md">
      <CardContent className="space-y-4 p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <InitialAvatar name={doctor.name} seed={doctor.id} size="md" />
            <div className="min-w-0">
              <h3 className="truncate font-semibold text-[#1e3f35]">
                {doctor.name}
              </h3>
              <p className="truncate text-xs text-muted-foreground">
                {doctor.specialization}
              </p>
            </div>
          </div>

          {queue ? (
            <Badge variant={queue.status}>{STATUS_LABELS[queue.status]}</Badge>
          ) : (
            <Badge variant="outline">No Queue</Badge>
          )}
        </div>

        {/* Summary strip — counts and token numbers only (no patient PII) */}
        {queue ? (
          <div className="grid grid-cols-3 gap-2 rounded-xl bg-[#f4f8f6] p-3 text-center">
            <div>
              <p className="text-[11px] font-medium text-muted-foreground">
                Serving
              </p>
              <p className="text-base font-bold tabular-nums text-[#1e3f35]">
                {calledToken ? `#${calledToken.tokenNumber}` : "—"}
              </p>
            </div>
            <div className="border-x border-[#dce7e2]">
              <p className="text-[11px] font-medium text-muted-foreground">
                Waiting
              </p>
              <p className="text-base font-bold tabular-nums text-[#1e508b]">
                {waitingCount}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-muted-foreground">
                Done
              </p>
              <p className="text-base font-bold tabular-nums text-[#1f5e48]">
                {doneCount}
              </p>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-[#d6e2dc] bg-[#fafcfb] px-3 py-4 text-center text-xs text-muted-foreground">
            Queue has not been opened for today yet.
          </div>
        )}

        {/* Action controls */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          {!queue ? (
            canManageQueues && (
              <Button
                size="sm"
                className="w-full"
                onClick={() => onOpenQueue(doctor.id)}
                disabled={isBusy}
              >
                <Plus className="size-4" />
                Open Today&apos;s Queue
              </Button>
            )
          ) : (
            <>
              {canManageQueues && queue.status === "open" && onAddPatient && (
                <Button
                  size="sm"
                  onClick={() => onAddPatient(queue)}
                  disabled={isBusy}
                  className="flex-1"
                >
                  <UserPlus className="size-4" />
                  Add Patient
                </Button>
              )}
              <Button
                size="sm"
                variant="secondary"
                onClick={() => onMonitorQueue(queue.id)}
                className="flex-1"
              >
                <Activity className="size-4" />
                Monitor
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => onShowQr(queue)}
                title="Show QR code and join link"
              >
                <QrCode className="size-4" />
                QR
              </Button>
              {canManageQueues && queue.status === "open" && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onChangeStatus(queue, "paused")}
                  disabled={isBusy}
                  title="Pause queue"
                >
                  <Pause className="size-4" />
                  Pause
                </Button>
              )}
              {canManageQueues && queue.status === "paused" && (
                <Button
                  size="sm"
                  onClick={() => onChangeStatus(queue, "open")}
                  disabled={isBusy}
                  title="Resume queue"
                >
                  <Play className="size-4" />
                  Resume
                </Button>
              )}
              {canManageQueues && queue.status !== "closed" && (
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                  onClick={() => onChangeStatus(queue, "closed")}
                  disabled={isBusy}
                  title="Close queue permanently"
                >
                  <Square className="size-3.5" />
                  Close
                </Button>
              )}
            </>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
