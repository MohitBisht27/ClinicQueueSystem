import { BarChart3, Clock, TrendingUp, Users } from "lucide-react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const PLANNED_METRICS = [
  {
    title: "Patients Per Day",
    description:
      "Daily completed vs. cancelled token counts across clinic doctors.",
    icon: Users,
  },
  {
    title: "Average Wait & Consult Time",
    description:
      "Time elapsed from token creation to calledAt and completedAt (counts & durations only).",
    icon: Clock,
  },
  {
    title: "No-Show Rate & Peak Hours",
    description:
      "Hourly arrival trends and no-show percentage with Today / 7d / 30d date filters.",
    icon: TrendingUp,
  },
] as const;

export function AnalyticsPage() {
  return (
    <DashboardShell
      title="Analytics"
      subtitle="Operational trends and queue performance (Phase 2)"
    >
      <div className="space-y-6">
        <Card className="border-[#dce7e2]">
          <CardHeader className="flex flex-row items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <BarChart3 className="size-5 text-primary" />
                <CardTitle className="text-base text-[#1e3f35]">
                  Phase 2 Backend Work Required
                </CardTitle>
              </div>
              <p className="text-xs text-muted-foreground">
                Aggregate counts and wait durations only — patient names, phone
                numbers, and medical details are excluded by design.
              </p>
            </div>
            <Badge variant="paused">Planned</Badge>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-3">
            {PLANNED_METRICS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-xl border border-[#e6edea] bg-[#f8fbfa] p-4 space-y-2"
                >
                  <Icon className="size-5 text-primary" />
                  <h3 className="text-sm font-semibold text-[#1e3f35]">
                    {item.title}
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>
    </DashboardShell>
  );
}
