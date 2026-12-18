import type { ReactNode } from "react";
import {
  AlertTriangle,
  BellRing,
  CheckCircle2,
  Info,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type NotificationBannerTone = "turn" | "warning" | "info" | "success";

interface NotificationBannerProps {
  tone?: NotificationBannerTone;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  onDismiss?: () => void;
  rightSlot?: ReactNode;
  className?: string;
}

const TONE_STYLES: Record<
  NotificationBannerTone,
  { container: string; iconBg: string; title: string; desc: string }
> = {
  turn: {
    container: "border-[#9fd95b] bg-[#f3fce5]",
    iconBg: "bg-[#dff5bf] text-[#245412]",
    title: "text-[#193b0d]",
    desc: "text-[#2c5e19]",
  },
  warning: {
    container: "border-[#f3d49b] bg-[#fef9ee]",
    iconBg: "bg-[#fbe9c5] text-[#8a5209]",
    title: "text-[#6c3f06]",
    desc: "text-[#85520f]",
  },
  info: {
    container: "border-[#b8d8f0] bg-[#eef7fc]",
    iconBg: "bg-[#d6ecf9] text-[#17507a]",
    title: "text-[#144061]",
    desc: "text-[#245b82]",
  },
  success: {
    container: "border-[#b9e2cf] bg-[#e9f7f0]",
    iconBg: "bg-[#ccebd9] text-[#1f5e48]",
    title: "text-[#194b39]",
    desc: "text-[#29634e]",
  },
};

const TONE_ICONS = {
  turn: BellRing,
  warning: AlertTriangle,
  info: Info,
  success: CheckCircle2,
} as const;

export function NotificationBanner({
  tone = "info",
  title,
  description,
  actionLabel,
  onAction,
  onDismiss,
  rightSlot,
  className,
}: NotificationBannerProps) {
  const styles = TONE_STYLES[tone];
  const Icon = TONE_ICONS[tone];

  return (
    <div
      role={tone === "turn" || tone === "warning" ? "alert" : "status"}
      className={cn(
        "flex flex-col gap-3 rounded-2xl border px-4 py-3 sm:flex-row sm:items-center sm:justify-between",
        styles.container,
        className,
      )}
    >
      <div className="flex min-w-0 items-start gap-3 sm:items-center">
        <div
          className={cn(
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
            styles.iconBg,
          )}
        >
          <Icon className="size-4" />
        </div>
        <div className="min-w-0 space-y-0.5">
          <p className={cn("text-sm font-semibold", styles.title)}>{title}</p>
          {description && (
            <p className={cn("text-xs", styles.desc)}>{description}</p>
          )}
        </div>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2">
        {rightSlot}
        {actionLabel && onAction && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onAction}
            className="bg-white/80 hover:bg-white"
          >
            {actionLabel}
          </Button>
        )}
        {onDismiss && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onDismiss}
            aria-label="Dismiss notification"
            className="h-8 w-8"
          >
            <X className="size-4" />
          </Button>
        )}
      </div>
    </div>
  );
}
