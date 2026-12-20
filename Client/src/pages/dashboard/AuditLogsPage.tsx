import { useCallback, useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Download,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { extractApiError } from "@/api/axios";
import { clinicApi } from "@/api/clinic.api";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { InitialAvatar } from "@/components/dashboard/InitialAvatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { triggerBlobDownload } from "@/lib/download";
import { formatDateTime } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type {
  AuditCategory,
  AuditLogsPageResult,
} from "@/types/dashboard.types";

type CategoryFilter = "all" | AuditCategory;

const CATEGORY_FILTERS: ReadonlyArray<{
  value: CategoryFilter;
  label: string;
}> = [
  { value: "all", label: "All Activity" },
  { value: "clinic", label: "Clinic" },
  { value: "staff", label: "Staff" },
  { value: "schedule", label: "Schedules" },
  { value: "password", label: "Passwords" },
  { value: "queue", label: "Queues" },
  { value: "token", label: "Tokens" },
  { value: "visit_request", label: "Visit Requests" },
];

const CATEGORY_BADGE_STYLES: Record<AuditCategory, string> = {
  clinic: "border-[#b8d8f0] bg-[#e9f4fc] text-[#17507a]",
  staff: "border-[#c7d2fe] bg-[#eef2ff] text-[#3730a3]",
  schedule: "border-[#d8c8f5] bg-[#f3effc] text-[#55328f]",
  password: "border-[#f3d49b] bg-[#fef6e6] text-[#945a0c]",
  queue: "border-[#bce3d2] bg-[#e6f5ee] text-[#1c5c44]",
  token: "border-[#e6d1c6] bg-[#fcf2ec] text-[#8a4320]",
  visit_request: "border-[#b5e4db] bg-[#e6f7f4] text-[#135c50]",
};

const PAGE_LIMIT = 20;

export function AuditLogsPage() {
  const [category, setCategory] = useState<CategoryFilter>("all");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<AuditLogsPageResult | null>(null);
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
      const selectedCategory = category === "all" ? undefined : category;
      const blob = await clinicApi.downloadAuditLogsCsv(selectedCategory);
      triggerBlobDownload(
        blob,
        `clinic-audit-logs-${selectedCategory ?? "all"}.csv`,
      );
      toast.success("Audit log CSV downloaded");
    } catch (err) {
      toast.error(extractApiError(err).message);
    } finally {
      setIsExporting(false);
    }
  };

  const handleCategoryChange = (nextCategory: CategoryFilter) => {
    setCategory(nextCategory);
    setPage(1);
  };

  useEffect(() => {
    let isCancelled = false;

    const loadLogs = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const res = await clinicApi.getAuditLogs({
          category: category === "all" ? undefined : category,
          page,
          limit: PAGE_LIMIT,
        });
        if (!isCancelled) {
          setData(res.data);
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

    void loadLogs();
    return () => {
      isCancelled = true;
    };
  }, [category, page, refreshTick]);

  const pagination = data?.pagination;

  return (
    <DashboardShell
      title="Audit Log"
      subtitle="Chronological record of clinic, staff, password, queue, and token activity"
      onRefresh={handleRefresh}
      isRefreshing={isLoading}
      actions={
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
      }
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#dce7e2] bg-[#f8fbfa] px-4 py-2.5 text-xs text-[#355449]">
          <div className="flex items-center gap-2">
            <ShieldCheck className="size-4 shrink-0 text-[#1f5e48]" />
            <span>
              Security-safe audit trail — passwords, auth tokens, and patient
              personal details are never stored in audit records.
            </span>
          </div>
          {pagination && (
            <Badge variant="outline">
              {pagination.total} {pagination.total === 1 ? "event" : "events"}
            </Badge>
          )}
        </div>

        <div
          role="group"
          aria-label="Filter audit events by category"
          className="flex flex-wrap items-center gap-2"
        >
          {CATEGORY_FILTERS.map((filter) => (
            <button
              key={filter.value}
              type="button"
              onClick={() => handleCategoryChange(filter.value)}
              className={cn(
                "rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors",
                category === filter.value
                  ? "border-[#1f5e48] bg-[#1f5e48] text-white"
                  : "border-[#dce7e2] bg-white text-[#355449] hover:bg-[#eff6f3]",
              )}
            >
              {filter.label}
            </button>
          ))}
        </div>

        {error && !isLoading ? (
          <Card className="border-destructive/30">
            <CardContent className="flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
              <div className="space-y-1">
                <p className="text-sm font-semibold text-destructive">
                  Unable to load audit logs
                </p>
                <p className="text-xs text-muted-foreground">{error}</p>
              </div>
              <Button variant="outline" size="sm" onClick={handleRefresh}>
                Try again
              </Button>
            </CardContent>
          </Card>
        ) : (
          <Card className="border-[#dce7e2]">
            <CardHeader className="flex flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <ClipboardList className="size-4 text-primary" />
                <CardTitle className="text-base text-[#1e3f35]">
                  Activity History
                </CardTitle>
              </div>
              {pagination && pagination.total > 0 && (
                <span className="text-xs text-muted-foreground tabular-nums">
                  Page {pagination.page} of {pagination.totalPages}
                </span>
              )}
            </CardHeader>

            <CardContent className="space-y-4">
              {isLoading && !data ? (
                <div className="space-y-3">
                  {Array.from({ length: 6 }).map((_, idx) => (
                    <Skeleton key={idx} className="h-14 w-full" />
                  ))}
                </div>
              ) : !data || data.logs.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#dce7e2] bg-[#f8fbfa] p-8 text-center text-sm text-muted-foreground">
                  No audit events match this category yet.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[680px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-[#e6edea] text-xs font-medium uppercase tracking-wider text-muted-foreground">
                        <th className="pb-3 pr-4">When (IST)</th>
                        <th className="px-3 pb-3">Actor</th>
                        <th className="px-3 pb-3">Category</th>
                        <th className="pl-3 pb-3">Action Summary</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#eff4f1]">
                      {data.logs.map((entry) => (
                        <tr
                          key={entry.id}
                          className="transition-colors hover:bg-[#f8fbfa]"
                        >
                          <td className="whitespace-nowrap py-3 pr-4 text-xs tabular-nums text-muted-foreground">
                            {formatDateTime(entry.createdAt)}
                          </td>
                          <td className="px-3 py-3">
                            <div className="flex items-center gap-2.5">
                              <InitialAvatar
                                name={entry.actorName}
                                seed={entry.actorUserId ?? entry.actorName}
                                size="sm"
                              />
                              <div className="min-w-0">
                                <p className="truncate font-medium text-[#1e3f35]">
                                  {entry.actorName}
                                </p>
                                {entry.actorRole && (
                                  <p className="truncate text-xs capitalize text-muted-foreground">
                                    {entry.actorRole}
                                  </p>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="px-3 py-3">
                            <span
                              className={cn(
                                "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium capitalize",
                                CATEGORY_BADGE_STYLES[entry.category],
                              )}
                            >
                              {entry.category}
                            </span>
                          </td>
                          <td className="pl-3 py-3">
                            <p className="text-[#1e3f35]">{entry.summary}</p>
                            <p className="font-mono text-[11px] text-muted-foreground">
                              {entry.action}
                            </p>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {pagination && pagination.totalPages > 1 && (
                <div className="flex items-center justify-between border-t border-[#eff4f1] pt-4">
                  <p className="text-xs text-muted-foreground tabular-nums">
                    Showing page {pagination.page} of {pagination.totalPages} (
                    {pagination.total} total)
                  </p>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page <= 1 || isLoading}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                    >
                      <ChevronLeft className="size-4" />
                      Previous
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page >= pagination.totalPages || isLoading}
                      onClick={() =>
                        setPage((p) => Math.min(pagination.totalPages, p + 1))
                      }
                    >
                      Next
                      <ChevronRight className="size-4" />
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardShell>
  );
}
