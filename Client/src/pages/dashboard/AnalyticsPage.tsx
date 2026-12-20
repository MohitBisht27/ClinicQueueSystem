import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  Clock,
  Download,
  ShieldCheck,
  Timer,
  UserX,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { clinicApi } from "@/api/clinic.api";
import { extractApiError } from "@/api/axios";
import {
  DailyVolumeChart,
  DoctorBreakdownTable,
  PeakHoursChart,
} from "@/components/dashboard/AnalyticsCharts";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { StatCard } from "@/components/dashboard/StatCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { triggerBlobDownload } from "@/lib/download";
import { formatMinutesMetric, formatShortDate } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type {
  AnalyticsRange,
  ClinicAnalyticsReport,
} from "@/types/dashboard.types";

const RANGE_OPTIONS: ReadonlyArray<{ value: AnalyticsRange; label: string }> = [
  { value: "today", label: "Today" },
  { value: "7d", label: "7 Days" },
  { value: "30d", label: "30 Days" },
];

export function AnalyticsPage() {
  const [range, setRange] = useState<AnalyticsRange>("7d");
  const [report, setReport] = useState<ClinicAnalyticsReport | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);
  const [isExporting, setIsExporting] = useState(false);

  const handleRefresh = useCallback(() => {
    setRefreshTick((prev) => prev + 1);
  }, []);

  const handleExportCsv = async () => {
    setIsExporting(true);
    try {
      const blob = await clinicApi.downloadAnalyticsCsv(range);
      triggerBlobDownload(
        blob,
        `clinic-analytics-${range}-${report?.endDate ?? "report"}.csv`,
      );
      toast.success("Analytics CSV downloaded");
    } catch (err) {
      toast.error(extractApiError(err).message);
    } finally {
      setIsExporting(false);
    }
  };

  useEffect(() => {
    let isCancelled = false;

    const loadAnalytics = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const res = await clinicApi.getAnalytics(range);
        if (!isCancelled) {
          setReport(res.data);
        }
      } catch (err) {
        if (!isCancelled) {
          setError(extractApiError(err).message);
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    };

    void loadAnalytics();
    return () => {
      isCancelled = true;
    };
  }, [range, refreshTick]);

  const headerActions = (
    <div className="flex flex-wrap items-center gap-2">
      <div
        role="group"
        aria-label="Analytics date range"
        className="inline-flex rounded-xl border border-[#dce7e2] bg-white p-1"
      >
        {RANGE_OPTIONS.map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() => setRange(option.value)}
            className={cn(
              "rounded-lg px-3 py-1.5 text-xs font-medium transition-colors",
              range === option.value
                ? "bg-[#1f5e48] text-white shadow-xs"
                : "text-[#355449] hover:bg-[#eff6f3]",
            )}
          >
            {option.label}
          </button>
        ))}
      </div>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => void handleExportCsv()}
        disabled={isExporting || isLoading}
      >
        <Download className="size-4" />
        <span className="hidden sm:inline">
          {isExporting ? "Exporting..." : "Export CSV"}
        </span>
      </Button>
    </div>
  );

  const subtitle = report
    ? `${formatShortDate(report.startDate)} – ${formatShortDate(report.endDate)} · Clinic operational metrics (${report.timezone})`
    : "Operational trends, queue wait times, and doctor throughput";

  return (
    <DashboardShell
      title="Analytics"
      subtitle={subtitle}
      actions={headerActions}
      onRefresh={handleRefresh}
      isRefreshing={isLoading}
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#dce7e2] bg-[#f8fbfa] px-4 py-2.5 text-xs text-[#355449]">
          <div className="flex items-center gap-2">
            <ShieldCheck className="size-4 shrink-0 text-[#1f5e48]" />
            <span>
              Aggregate counts and elapsed durations only — patient names,
              phone numbers, and medical records are excluded.
            </span>
          </div>
          {report?.summary.peakHour && (
            <Badge variant="open">
              Peak: {report.summary.peakHour.label} (
              {report.summary.peakHour.count} visits)
            </Badge>
          )}
        </div>

        {error && !isLoading ? (
          <Card className="border-destructive/30">
            <CardContent className="flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
              <div className="space-y-1">
                <p className="text-sm font-semibold text-destructive">
                  Unable to load clinic analytics
                </p>
                <p className="text-xs text-muted-foreground">{error}</p>
              </div>
              <Button variant="outline" size="sm" onClick={handleRefresh}>
                Try again
              </Button>
            </CardContent>
          </Card>
        ) : isLoading && !report ? (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {Array.from({ length: 4 }).map((_, idx) => (
                <Skeleton key={idx} className="h-28 w-full" />
              ))}
            </div>
            <div className="grid gap-6 lg:grid-cols-2 [&>*]:min-w-0">
              <Skeleton className="h-80 w-full" />
              <Skeleton className="h-80 w-full" />
            </div>
            <Skeleton className="h-64 w-full" />
          </div>
        ) : report ? (
          <>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                label="Total Patients"
                value={report.summary.totalTokens}
                helper={`${report.summary.walkInCount} walk-in · ${report.summary.appointmentCount} appointment · ${report.summary.priorityCount} priority`}
                icon={Users}
              />
              <StatCard
                label="Avg Wait Time"
                value={formatMinutesMetric(report.summary.avgWaitMinutes)}
                helper="Check-in to called time"
                icon={Clock}
                toneClass="bg-[#dff3fb] text-[#1c5e7a]"
              />
              <StatCard
                label="Avg Consultation"
                value={formatMinutesMetric(
                  report.summary.avgConsultationMinutes,
                )}
                helper={`${report.summary.completedCount} completed (${report.summary.completionRate}%)`}
                icon={Timer}
                toneClass="bg-[#e6e4fb] text-[#4a3e94]"
              />
              <StatCard
                label="No-Show Rate"
                value={`${report.summary.noShowRate}%`}
                helper={`${report.summary.noShowCount} no-show · ${report.summary.cancelledCount} cancelled`}
                icon={UserX}
                toneClass="bg-[#fce8dc] text-[#8a4320]"
              />
            </div>

            <Card className="border-[#dce7e2]">
              <CardHeader className="pb-3">
                <div className="flex items-center gap-2">
                  <Activity className="size-4 text-primary" />
                  <CardTitle className="text-sm font-semibold text-[#1e3f35]">
                    Status & Check-In Mix
                  </CardTitle>
                </div>
              </CardHeader>
              <CardContent className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#1e3f35]">
                      Walk-In vs. Appointment
                    </span>
                    <span className="text-muted-foreground tabular-nums">
                      {report.summary.walkInCount} walk-in ·{" "}
                      {report.summary.appointmentCount} appointment
                    </span>
                  </div>
                  <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[#e6edea]">
                    {report.summary.totalTokens > 0 && (
                      <>
                        <div
                          style={{
                            width: `${(report.summary.walkInCount / report.summary.totalTokens) * 100}%`,
                          }}
                          className="bg-[#1f5e48]"
                        />
                        <div
                          style={{
                            width: `${(report.summary.appointmentCount / report.summary.totalTokens) * 100}%`,
                          }}
                          className="bg-[#7dc2a8]"
                        />
                      </>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <Badge variant="open">
                    Done: {report.summary.completedCount}
                  </Badge>
                  <Badge variant="outline">
                    Waiting: {report.summary.waitingCount}
                  </Badge>
                  <Badge variant="outline">
                    Called: {report.summary.calledCount}
                  </Badge>
                  <Badge variant="paused">
                    Skipped: {report.summary.skippedCount}
                  </Badge>
                  <Badge variant="outline">
                    Cancelled: {report.summary.cancelledCount}
                  </Badge>
                  <Badge variant="outline">
                    No-Show: {report.summary.noShowCount}
                  </Badge>
                </div>
              </CardContent>
            </Card>

            <div className="grid gap-6 lg:grid-cols-2 [&>*]:min-w-0">
              <DailyVolumeChart
                daily={report.daily}
                timezone={report.timezone}
              />
              <PeakHoursChart
                peakHours={report.peakHours}
                timezone={report.timezone}
              />
            </div>

            <DoctorBreakdownTable doctors={report.doctors} />
          </>
        ) : null}
      </div>
    </DashboardShell>
  );
}
