import { useMemo, useState } from "react";
import { Stethoscope } from "lucide-react";
import { InitialAvatar } from "@/components/dashboard/InitialAvatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  formatMinutesMetric,
  formatShortDate,
} from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type {
  DailyAnalyticsPoint,
  DoctorAnalyticsRow,
  PeakHourPoint,
} from "@/types/dashboard.types";

const formatHour12 = (hour: number): string => {
  if (hour === 0) return "12 AM";
  if (hour < 12) return `${hour} AM`;
  if (hour === 12) return "12 PM";
  return `${hour - 12} PM`;
};

export function DailyVolumeChart({
  daily,
  timezone,
}: {
  daily: DailyAnalyticsPoint[];
  timezone: string;
}) {
  const [hoveredDate, setHoveredDate] = useState<string | null>(null);

  const maxTotal = useMemo(
    () => Math.max(1, ...daily.map((point) => point.total)),
    [daily],
  );

  const selectedPoint = useMemo(() => {
    if (daily.length === 0) return null;
    if (hoveredDate) {
      const match = daily.find((point) => point.date === hoveredDate);
      if (match) return match;
    }
    return daily[daily.length - 1] ?? null;
  }, [daily, hoveredDate]);

  const showEveryNth = daily.length > 14 ? 5 : daily.length > 7 ? 2 : 1;

  return (
    <Card className="min-w-0 overflow-hidden border-[#dce7e2]">
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <CardTitle className="text-base text-[#1e3f35]">
            Patients Per Day
          </CardTitle>
          <p className="text-xs text-muted-foreground">
            Daily check-ins split by completed, active, and missed tokens (
            {timezone}).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#1f5e48]" />
            Completed
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#6bb89b]" />
            Active
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#e07b67]" />
            No-Show / Cancelled
          </span>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {selectedPoint && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#e6edea] bg-[#f8fbfa] px-3.5 py-2 text-xs">
            <span className="font-semibold text-[#1e3f35]">
              {formatShortDate(selectedPoint.date)}
            </span>
            <div className="flex flex-wrap items-center gap-3 text-muted-foreground">
              <span>
                Total:{" "}
                <strong className="text-[#1e3f35]">
                  {selectedPoint.total}
                </strong>
              </span>
              <span>
                Completed:{" "}
                <strong className="text-[#1f5e48]">
                  {selectedPoint.completed}
                </strong>
              </span>
              <span>
                Missed:{" "}
                <strong className="text-[#b84a36]">
                  {selectedPoint.cancelledOrNoShow}
                </strong>
              </span>
              <span>
                Avg Wait:{" "}
                <strong className="text-[#1e3f35]">
                  {formatMinutesMetric(selectedPoint.avgWaitMinutes)}
                </strong>
              </span>
            </div>
          </div>
        )}

        <div
          className={cn(
            "flex h-52 w-full min-w-0 items-end px-2.5 pt-2",
            daily.length > 14 ? "gap-0.5 sm:gap-1" : "gap-1.5",
          )}
        >
          {daily.map((point, index) => {
            const totalHeightPct =
              point.total === 0 ? 0 : Math.max(8, (point.total / maxTotal) * 100);
            const completedShare =
              point.total > 0 ? (point.completed / point.total) * 100 : 0;
            const activeShare =
              point.total > 0 ? (point.active / point.total) * 100 : 0;
            const missedShare =
              point.total > 0
                ? (point.cancelledOrNoShow / point.total) * 100
                : 0;
            const otherShare = Math.max(
              0,
              100 - completedShare - activeShare - missedShare,
            );

            const isLabelVisible =
              index === 0 ||
              index === daily.length - 1 ||
              (index % showEveryNth === 0 && index < daily.length - 2);
            const isSelected = selectedPoint?.date === point.date;

            return (
              <button
                key={point.date}
                type="button"
                onMouseEnter={() => setHoveredDate(point.date)}
                onFocus={() => setHoveredDate(point.date)}
                title={`${formatShortDate(point.date)}: ${point.total} patients (${point.completed} done, ${point.cancelledOrNoShow} missed)`}
                className="group flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5 focus:outline-none"
              >
                <div className="flex h-40 w-full items-end justify-center">
                  {point.total === 0 ? (
                    <div
                      className={cn(
                        "h-1 w-full max-w-8 rounded-full transition-colors",
                        isSelected ? "bg-[#9ebdb0]" : "bg-[#e6edea]",
                      )}
                    />
                  ) : (
                    <div
                      style={{ height: `${totalHeightPct}%` }}
                      className={cn(
                        "flex w-full max-w-8 flex-col-reverse overflow-hidden rounded-t-md transition-all",
                        isSelected
                          ? "ring-2 ring-[#1f5e48]/30 ring-offset-1"
                          : "opacity-90 group-hover:opacity-100",
                      )}
                    >
                      {completedShare > 0 && (
                        <div
                          style={{ height: `${completedShare}%` }}
                          className="w-full bg-[#1f5e48]"
                        />
                      )}
                      {activeShare > 0 && (
                        <div
                          style={{ height: `${activeShare}%` }}
                          className="w-full bg-[#6bb89b]"
                        />
                      )}
                      {otherShare > 0 && (
                        <div
                          style={{ height: `${otherShare}%` }}
                          className="w-full bg-[#cbd5d1]"
                        />
                      )}
                      {missedShare > 0 && (
                        <div
                          style={{ height: `${missedShare}%` }}
                          className="w-full bg-[#e07b67]"
                        />
                      )}
                    </div>
                  )}
                </div>

                <span
                  className={cn(
                    "flex h-4 w-0 justify-center overflow-visible whitespace-nowrap text-[10px] tabular-nums",
                    index === 0 && daily.length > 7 && "justify-start",
                    index === daily.length - 1 &&
                      daily.length > 7 &&
                      "justify-end",
                    isSelected
                      ? "font-semibold text-[#1e3f35]"
                      : "text-muted-foreground",
                    !isLabelVisible && "invisible",
                  )}
                >
                  {formatShortDate(point.date)}
                </span>
              </button>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

export function PeakHoursChart({
  peakHours,
  timezone,
}: {
  peakHours: PeakHourPoint[];
  timezone: string;
}) {
  const [hoveredHour, setHoveredHour] = useState<number | null>(null);

  const visibleHours = useMemo(() => {
    const activeHours = peakHours.filter((point) => point.count > 0);
    const minHour =
      activeHours.length > 0
        ? Math.min(8, ...activeHours.map((point) => point.hour))
        : 8;
    const maxHour =
      activeHours.length > 0
        ? Math.max(20, ...activeHours.map((point) => point.hour))
        : 20;
    return peakHours.filter(
      (point) => point.hour >= minHour && point.hour <= maxHour,
    );
  }, [peakHours]);

  const maxHourCount = useMemo(
    () => Math.max(1, ...visibleHours.map((point) => point.count)),
    [visibleHours],
  );

  const hasAnyCheckins = useMemo(
    () => visibleHours.some((point) => point.count > 0),
    [visibleHours],
  );

  const selectedHour = useMemo(() => {
    if (hoveredHour !== null) {
      return visibleHours.find((point) => point.hour === hoveredHour) ?? null;
    }
    return visibleHours.reduce<PeakHourPoint | null>((best, current) => {
      if (current.count === 0) return best;
      if (!best || current.count > best.count) return current;
      return best;
    }, null);
  }, [hoveredHour, visibleHours]);

  return (
    <Card className="min-w-0 overflow-hidden border-[#dce7e2]">
      <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <CardTitle className="text-base text-[#1e3f35]">
            Peak Check-In Hours
          </CardTitle>
          <p className="text-xs text-muted-foreground">
            Hourly arrival volume based on token creation time ({timezone}).
          </p>
        </div>
        {selectedHour && (
          <Badge variant="open" className="self-start">
            {formatHour12(selectedHour.hour)} · {selectedHour.count} visits
          </Badge>
        )}
      </CardHeader>

      <CardContent>
        {!hasAnyCheckins ? (
          <div className="flex h-52 items-center justify-center rounded-xl border border-dashed border-[#dce7e2] bg-[#f8fbfa] text-sm text-muted-foreground">
            No patient arrivals recorded in this date window yet.
          </div>
        ) : (
          <div className="flex h-52 w-full min-w-0 items-end gap-1 px-2.5 pt-4">
            {visibleHours.map((point, index) => {
              const heightPct =
                point.count === 0
                  ? 0
                  : Math.max(10, (point.count / maxHourCount) * 100);
              const isPeak = point.count > 0 && point.count === maxHourCount;
              const isSelected = selectedHour?.hour === point.hour;
              const labelStep = visibleHours.length > 14 ? 3 : 2;
              const showLabel =
                index === 0 ||
                index === visibleHours.length - 1 ||
                (index % labelStep === 0 && index < visibleHours.length - 2);

              return (
                <button
                  key={point.hour}
                  type="button"
                  onMouseEnter={() => setHoveredHour(point.hour)}
                  onFocus={() => setHoveredHour(point.hour)}
                  title={`${formatHour12(point.hour)}: ${point.count} check-ins`}
                  className="group flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5 focus:outline-none"
                >
                  <div className="flex h-40 w-full items-end justify-center">
                    {point.count === 0 ? (
                      <div className="h-1 w-full max-w-6 rounded-full bg-[#e6edea]" />
                    ) : (
                      <div
                        style={{ height: `${heightPct}%` }}
                        className={cn(
                          "w-full max-w-6 rounded-t-md transition-all",
                          isPeak
                            ? "bg-[#1f5e48]"
                            : "bg-[#7dc2a8] group-hover:bg-[#4b9b7e]",
                          isSelected && "ring-2 ring-[#1f5e48]/30 ring-offset-1",
                        )}
                      />
                    )}
                  </div>
                  <span
                    className={cn(
                      "flex h-4 w-0 justify-center overflow-visible whitespace-nowrap text-[10px] tabular-nums",
                      index === 0 && "justify-start",
                      index === visibleHours.length - 1 && "justify-end",
                      isSelected
                        ? "font-semibold text-[#1e3f35]"
                        : "text-muted-foreground",
                      !showLabel && "invisible",
                    )}
                  >
                    {formatHour12(point.hour)}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function DoctorBreakdownTable({
  doctors,
}: {
  doctors: DoctorAnalyticsRow[];
}) {
  return (
    <Card className="border-[#dce7e2]">
      <CardHeader className="flex flex-row items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Stethoscope className="size-4 text-primary" />
            <CardTitle className="text-base text-[#1e3f35]">
              Per-Doctor Performance
            </CardTitle>
          </div>
          <p className="text-xs text-muted-foreground">
            Aggregate visit counts, completion, no-show rates, and average queue
            durations per doctor.
          </p>
        </div>
        <Badge variant="outline">
          {doctors.length} {doctors.length === 1 ? "doctor" : "doctors"}
        </Badge>
      </CardHeader>

      <CardContent>
        {doctors.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#dce7e2] bg-[#f8fbfa] p-6 text-center text-sm text-muted-foreground">
            No doctors found in this clinic yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead>
                <tr className="border-b border-[#e6edea] text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  <th className="pb-3 pr-4">Doctor</th>
                  <th className="px-3 pb-3 text-right">Queues</th>
                  <th className="px-3 pb-3 text-right">Total</th>
                  <th className="px-3 pb-3 text-right">Completed</th>
                  <th className="px-3 pb-3 text-right">Active</th>
                  <th className="px-3 pb-3 text-right">No-Show</th>
                  <th className="px-3 pb-3 text-right">Avg Wait</th>
                  <th className="pl-3 pb-3 text-right">Avg Consult</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eff4f1]">
                {doctors.map((doctor) => (
                  <tr
                    key={doctor.doctorId}
                    className="transition-colors hover:bg-[#f8fbfa]"
                  >
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-3">
                        <InitialAvatar
                          name={doctor.doctorName}
                          seed={doctor.doctorId}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <p className="truncate font-medium text-[#1e3f35]">
                            {doctor.doctorName}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">
                            {doctor.specialization}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums text-muted-foreground">
                      {doctor.queuesOpened}
                    </td>
                    <td className="px-3 py-3 text-right font-semibold tabular-nums text-[#1e3f35]">
                      {doctor.totalTokens}
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums text-[#1f5e48]">
                      {doctor.completedCount}
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums text-muted-foreground">
                      {doctor.waitingCount}
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums">
                      <span className="mr-1.5 text-muted-foreground">
                        {doctor.noShowCount}
                      </span>
                      <Badge
                        variant={doctor.noShowRate >= 20 ? "paused" : "outline"}
                        className="text-[11px]"
                      >
                        {doctor.noShowRate}%
                      </Badge>
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums text-[#1e3f35]">
                      {formatMinutesMetric(doctor.avgWaitMinutes)}
                    </td>
                    <td className="pl-3 py-3 text-right tabular-nums text-[#1e3f35]">
                      {formatMinutesMetric(doctor.avgConsultationMinutes)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
