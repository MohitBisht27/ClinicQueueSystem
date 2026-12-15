import {
  BellRing,
  CheckCircle2,
  Clock,
  SkipForward,
  UserX,
  XCircle,
} from "lucide-react";
import { InitialAvatar } from "@/components/dashboard/InitialAvatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatTime, formatWaitDuration } from "@/lib/formatters";
import type { QueueTokenRecord, TokenStatus } from "@/types/dashboard.types";

type TokenInterventionAction =
  | "skip"
  | "complete"
  | "cancel"
  | "no-show"
  | "notified";

interface LiveWaitingListProps {
  tokens: QueueTokenRecord[];
  isMutating: boolean;
  canOperateConsultation: boolean;
  canCancelTokens?: boolean;
  onAction: (tokenPublicId: string, action: TokenInterventionAction) => void;
  emptyTitle?: string;
  emptyDescription?: string;
}

const STATUS_LABELS: Record<TokenStatus, string> = {
  waiting: "Waiting",
  called: "Now Serving",
  done: "Completed",
  skipped: "Skipped",
  cancelled: "Cancelled",
  no_show: "No-Show",
};

export function LiveWaitingList({
  tokens,
  isMutating,
  canOperateConsultation,
  canCancelTokens = false,
  onAction,
  emptyTitle = "No tokens in this queue yet",
  emptyDescription = "Patients can scan the queue QR code or reception can add a walk-in or appointment token.",
}: LiveWaitingListProps) {
  if (tokens.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-[#d6e2dc] bg-[#fafcfb] px-6 py-12 text-center">
        <p className="text-sm font-medium text-[#1e3f35]">{emptyTitle}</p>
        <p className="mt-1 text-xs text-muted-foreground">{emptyDescription}</p>
      </div>
    );
  }

  return (
    <div className="divide-y divide-[#ebf0ed] rounded-2xl border border-[#dce7e2] bg-white">
      {tokens.map((token) => {
        const isActive = token.status === "waiting" || token.status === "called";
        const isCalled = token.status === "called";

        return (
          <div
            key={token.publicId}
            className="flex flex-col gap-3 px-4 py-3.5 transition-colors hover:bg-[#fafcfb] sm:flex-row sm:items-center sm:justify-between sm:px-5"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <InitialAvatar
                name={token.patientName}
                seed={token.tokenNumber}
                size="md"
              />
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex h-6 items-center rounded-md bg-[#1e3f35] px-2 text-xs font-bold tabular-nums text-white">
                    #{token.tokenNumber}
                  </span>
                  <span className="truncate font-semibold text-[#1e3f35]">
                    {token.patientName}
                  </span>
                  {token.isPriority && (
                    <Badge variant="priority">Priority</Badge>
                  )}
                  <Badge variant={token.status}>
                    {STATUS_LABELS[token.status]}
                  </Badge>
                </div>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                  <span>{token.patientPhone}</span>
                  <span>·</span>
                  <span className="capitalize">
                    {token.source.replace("_", "-")}
                  </span>
                  {token.notifiedAt && (
                    <>
                      <span>·</span>
                      <span className="text-[#1f5e48]">
                        Notified at {formatTime(token.notifiedAt)}
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
              {isActive && (
                <div className="flex items-center gap-1.5 text-right">
                  <Clock className="size-3.5 text-muted-foreground" />
                  <div className="text-xs leading-tight">
                    <span className="font-semibold tabular-nums text-[#1e3f35]">
                      {formatWaitDuration(token.createdAt)}
                    </span>{" "}
                    <span className="text-muted-foreground">
                      {isCalled ? "elapsed" : "waiting"}
                    </span>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-1.5">
                {isCalled && canOperateConsultation && (
                  <>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => onAction(token.publicId, "notified")}
                      disabled={isMutating || Boolean(token.notifiedAt)}
                      title="Mark patient notified"
                    >
                      <BellRing className="size-3.5" />
                      {token.notifiedAt ? "Notified" : "Notify"}
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => onAction(token.publicId, "complete")}
                      disabled={isMutating}
                    >
                      <CheckCircle2 className="size-3.5" />
                      Complete
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => onAction(token.publicId, "skip")}
                      disabled={isMutating}
                    >
                      <SkipForward className="size-3.5" />
                      Skip
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => onAction(token.publicId, "no-show")}
                      disabled={isMutating}
                      className="text-destructive hover:text-destructive"
                    >
                      <UserX className="size-3.5" />
                      No-Show
                    </Button>
                  </>
                )}

                {isActive && canCancelTokens && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => onAction(token.publicId, "cancel")}
                    disabled={isMutating}
                    className="text-muted-foreground hover:text-destructive"
                    title="Cancel token"
                  >
                    <XCircle className="size-3.5" />
                    Cancel
                  </Button>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
