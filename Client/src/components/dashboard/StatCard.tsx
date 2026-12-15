import type { LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface StatCardProps {
  label: string;
  value: number | string;
  helper?: string;
  icon: LucideIcon;
  toneClass?: string;
}

export function StatCard({
  label,
  value,
  helper,
  icon: Icon,
  toneClass = "bg-[#e5f5ed] text-[#1f5e48]",
}: StatCardProps) {
  return (
    <Card className="border-[#dce7e2]">
      <CardContent className="flex items-center justify-between gap-4 p-5">
        <div className="space-y-1">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            {label}
          </p>
          <p className="text-2xl font-bold tabular-nums text-[#1e3f35]">
            {value}
          </p>
          {helper && (
            <p className="text-xs text-muted-foreground">{helper}</p>
          )}
        </div>
        <div
          className={cn(
            "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl",
            toneClass,
          )}
        >
          <Icon className="size-5" />
        </div>
      </CardContent>
    </Card>
  );
}
